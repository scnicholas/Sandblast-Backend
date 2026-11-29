
"use strict";
/**
 * liveConversationPartitionValidator.js
 * Phase 3 — Live Conversation Stability / Memory Partition Validation.
 *
 * Purpose:
 * - Keep public Nyx visitor memory anonymous and public-only.
 * - Keep private Marion/operator memory authenticated and operator-only.
 * - Prevent Mac/operator identity, Marion/private route markers, admin state,
 *   and runtime diagnostics from crossing into the public surface.
 * - Preserve warm Nyx public language while allowing verified Marion sessions
 *   to address Mac privately.
 */
const VERSION = "nyx.marion.phase3.liveConversationPartition/1.2-request-scoped-boundary";
let publicLock = null;
let privateLock = null;
let identityRefinement = null;
try { publicLock = require("./publicSurfaceIdentityLock.js"); } catch (_err) { publicLock = null; }
try { privateLock = require("./privateOperatorBoundaryLock.js"); } catch (_err) { privateLock = null; }
try { identityRefinement = require("./publicIdentityQuestionRefinement.js"); } catch (_err) { identityRefinement = null; }

const REPLY_KEYS = new Set([
  "reply", "text", "answer", "response", "message", "output", "spokenText", "speechText",
  "displayReply", "publicReply", "visibleReply", "finalReply", "authoritativeReply",
  "adminReply", "marionReply", "privateReply", "directReply"
]);
const PRIVATE_KEY_RE = /(?:operatorName|authenticatedOperator|operatorAuthenticated|operatorPersonalization|allowPersonalName|privateAdmin|privateMemory|privateContext|privateOperator|marionAdmin|marionAdminConversation|adminConversationAllowed|serverSideAdminAuth|trustedServerAuth|ownerVerified|sessionVerified|adminVerified|adminVoiceVerified|adminVoiceDeliveryAllowed|adminVoiceRuntimeApproval|macSpecific|operatorMemory|guardianMemory|marionMemory)/i;
const PUBLIC_KEY_RE = /(?:publicSurfaceOnly|publicIdentityLock|publicLoopFallbackSurfacePurge|publicUsersMayAddressMarion|publicUsersCanAddressMarion|publicUsersSpeakThrough)/i;
const PUBLIC_SOURCE_RE = /(?:sandblast_channel_widget|nyx-widget|cosmos-widget|public_interface|webflow|sandblast\.channel)/i;
const ADMIN_ROUTE_RE = /(?:\/api\/marion\/admin\/conversation|\/marion\/admin\/conversation)/i;
const INTERNAL_LEAK_RE = /\b(?:state spine|session patch|reply authority|final envelope|runtimeTelemetry|finalRenderTelemetry|diagnostic packet|greeting lane|testing the greeting lane|loop detected|fallback|operator personalization|admin route|private operator|serverSideAdminAuth|trustedServerAuth)\b/i;

function isObj(value) { return !!value && typeof value === "object" && !Array.isArray(value); }
function safeObj(value) { return isObj(value) ? value : {}; }
function safeStr(value) { return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : ""; }
function lower(value) { return safeStr(value).toLowerCase(); }
function headerValue(headers, key) {
  const h = safeObj(headers);
  return safeStr(h[key] || h[key.toLowerCase()] || h[key.toUpperCase()] || "");
}
function firstText() {
  for (let i = 0; i < arguments.length; i += 1) {
    const v = safeStr(arguments[i]);
    if (v) return v;
  }
  return "";
}
function collectContext(input) {
  const src = safeObj(input);
  const req = safeObj(src.req || src.request);
  const body = safeObj(src.body || req.body);
  const payload = safeObj(src.payload || src.response || src.result || src.packet || src.data);
  const meta = safeObj(src.meta || body.meta || payload.meta);
  const ui = safeObj(src.ui || body.ui || payload.ui);
  const client = safeObj(src.client || body.client || payload.client);
  const auth = safeObj(src.auth || src.authorization || body.auth || payload.auth || meta.auth);
  const headers = safeObj(src.headers || body.headers || req.headers);
  const route = firstText(src.route, body.route, payload.route, req.path, req.originalUrl, req.url, headerValue(headers, "x-sb-route"));
  const source = firstText(src.source, body.source, payload.source, src.inputChannel, body.inputChannel, payload.inputChannel, meta.source, headerValue(headers, "x-sb-source"));
  const audience = firstText(src.audience, body.audience, payload.audience, ui.audience, meta.audience, headerValue(headers, "x-sb-audience"));
  const surfaceAgent = firstText(src.surfaceAgent, body.surfaceAgent, payload.surfaceAgent, ui.surfaceAgent, meta.surfaceAgent, payload.publicAgent, headerValue(headers, "x-sb-public-surface"));
  const site = firstText(client.site, safeObj(body.client).site, safeObj(payload.client).site);
  const sessionId = firstText(src.sessionId, body.sessionId, payload.sessionId, meta.sessionId, headerValue(headers, "x-sb-session-id"), headerValue(headers, "x-nyx-session-id"));
  const turnId = firstText(src.turnId, body.turnId, payload.turnId, meta.turnId, headerValue(headers, "x-sb-turn-id"));
  return { src, req, body, payload, meta, ui, client, auth, headers, route, source, audience, surfaceAgent, site, sessionId, turnId };
}
// The result/payload is never an authentication source. This module consumes
// trusted server-side request context; privateLock remains the authority.
function requestContext(input) {
  const src = safeObj(input), body = safeObj(src.body);
  const clean = (obj) => {
    const out = {};
    for (const key of Object.keys(obj)) {
      if (/^(?:__proto__|prototype|constructor|payload|response|result|packet|data|finalEnvelope)$/i.test(key)) continue;
      const d = Object.getOwnPropertyDescriptor(obj, key);
      if (d && Object.prototype.hasOwnProperty.call(d, "value") && d.value !== undefined) out[key] = d.value;
    }
    return out;
  };
  const b = clean(body), top = clean(src);
  // Flatten the internal Finalizer wrapper's first argument, without
  // promoting any fields from the returned packet.
  // Do not promote request objects or authentication fields from body.
  delete b.req; delete b.request;
  return { ...b, ...top, req:top.req, request:top.request, body: b };
}
function explicitPublic(input) {
  const c = collectContext(requestContext(input));
  return [c.src,c.body].some(x => x.publicSurfaceOnly === true || x.publicIdentityLock === true ||
    lower(x.audience) === "public" || PUBLIC_SOURCE_RE.test(safeStr(x.source))) ||
    PUBLIC_SOURCE_RE.test(c.site) || !!headerValue(c.headers,"x-nyx-client-version");
}
function isVerifiedOperatorContext(input) {
  try {
    if (!input || explicitPublic(input) || !privateLock || typeof privateLock.isVerifiedOperatorContext !== "function") return false;
    return privateLock.isVerifiedOperatorContext(requestContext(input)) === true;
  } catch (_err) { return false; }
}
function isPublicContext(input) { return !isVerifiedOperatorContext(input); }
function partitionKind(input) { return isVerifiedOperatorContext(input) ? "operator" : "public"; }
function requestBinding(input) {
  if(privateLock && typeof privateLock.bindingFor === "function") return privateLock.bindingFor(requestContext(input));
  const c = collectContext(requestContext(input));
  const a = safeObj(c.src.serverVerifiedAuth || c.src.auth || c.body.serverVerifiedAuth || c.body.auth);
  const session = firstText(a.sessionId,c.src.sessionId,c.body.sessionId);
  const turn = firstText(c.src.turnId,c.body.turnId,safeObj(c.src.meta).turnId,safeObj(c.body.meta).turnId);
  const sessions = [a.sessionId,c.src.sessionId,c.body.sessionId,safeObj(c.src.meta).sessionId,safeObj(c.body.meta).sessionId].filter(x=>typeof x==="string"&&x.length);
  const turns = [c.src.turnId,c.body.turnId,safeObj(c.src.meta).turnId,safeObj(c.body.meta).turnId].filter(x=>typeof x==="string"&&x.length);
  return { session, turn, conflict: sessions.some(x=>x!==session)||turns.some(x=>x!==turn) };
}
function sessionPartitionKey(input) {
  const c = collectContext(requestContext(input));
  const kind = partitionKind(input), b = requestBinding(input);
  const id = kind === "operator" ? b.session : c.sessionId || c.turnId;
  // Never truncate or normalize two distinct identifiers into one partition.
  if (b.conflict || !id || !/^[a-zA-Z0-9_.:-]{1,160}$/.test(id)) return `${kind}:anonymous`;
  return `${kind}:${id}`;
}
function hasReplyKey(value) {
  if (!isObj(value)) return false;
  return Object.keys(value).some((k) => REPLY_KEYS.has(k));
}
function identityPromptFromContext(context) {
  if (identityRefinement && identityRefinement.extractPrompt) {
    try { return identityRefinement.extractPrompt(context); } catch (_err) {}
  }
  const c = collectContext(context || {});
  return firstText(c.src.prompt, c.src.message, c.src.text, c.src.query, c.body.prompt, c.body.message, c.body.text, c.body.query, c.src.rawUserText, c.body.rawUserText, c.src.userText, c.body.userText);
}
function sanitizePublicText(text, context) {
  const prompt = identityPromptFromContext(context || {});
  try {
    if (identityRefinement && identityRefinement.isPublicIdentityQuestionPrompt && identityRefinement.isPublicIdentityQuestionPrompt(prompt)) text = identityRefinement.cleanPublicIdentityReply(prompt);
  } catch (_) {}
  let out = safeStr(text);
  if (!out) return out;
  if (publicLock && publicLock.sanitizePublicReply) {
    try { out = publicLock.sanitizePublicReply(out, prompt); } catch (_err) {}
  }
  if (identityRefinement && identityRefinement.resolvePublicReply) {
    try { out = identityRefinement.resolvePublicReply(prompt, out); } catch (_err) {}
  }
  out = out
    .replace(/\bMac\b/gi, "")
    .replace(/\bMarion\b/gi, "Nyx")
    .replace(/\boperator\s+session\b/gi, "session")
    .replace(/\bprivate\s+(?:admin|operator)\b/gi, "private")
    .replace(/\bserverSideAdminAuth\b/g, "")
    .replace(/\btrustedServerAuth\b/g, "")
    .replace(/\s+/g, " ").trim();
  if (!out || INTERNAL_LEAK_RE.test(out)) {
    return "I’m here. You can ask about Sandblast, radio, TV, media, AI, or business tools.";
  }
  return out;
}
function sanitizeOperatorText(text, context) {
  if (!isVerifiedOperatorContext(context)) return "";
  if (typeof text !== "string" || !text.trim()) return "";
  if (privateLock && typeof privateLock.sanitizeOperatorReply === "function") {
    try { const result = privateLock.sanitizeOperatorReply(text, requestContext(context)); return typeof result === "string" ? result : ""; } catch (_) { return ""; }
  }
  return text;
}
function denied(value) {
  if(privateLock && typeof privateLock.isDeniedPacket === "function")return privateLock.isDeniedPacket(value);
  return [value,safeObj(value).finalEnvelope,safeObj(value).payload].some(x=>isObj(x) &&
    (x.ok===false||x.blocked===true||x.requiresRetry===true||x.canEmit===false||x.recoverySuggested===true));
}
function privateIntent(value) {
  if(privateLock && typeof privateLock.isPrivatePacket === "function")return privateLock.isPrivatePacket(value)||privateLock.isPrivatePacket(safeObj(value).body);
  const p=safeObj(value), e=safeObj(p.finalEnvelope), b=safeObj(p.body), q=safeObj(p.payload);
  return [p,e,b,q,safeObj(q.finalEnvelope)].some(x=>x.privateAdminConversation===true||x.marionAdminConversation===true||
    x.authenticatedOperator===true||x.privateControlPlane===true||x.directMarionAdminInterface===true||
    /^(?:private_admin|operator|owner)$/i.test(firstText(x.scope,x.audience)));
}
function blockedProjection(reason) {
  return {ok:false,final:false,marionFinal:false,canEmit:false,blocked:true,requiresRetry:true,
    reply:"",text:"",spokenText:"",publicUsersCanAddressMarion:false,
    diagnostics:{partitionValidationReason:reason},finalEnvelope:{ok:false,final:false,marionFinal:false,canEmit:false,blocked:true,requiresRetry:true}};
}
function signedCandidate(value) {
  if(privateLock && typeof privateLock.isSignedPacket === "function")return privateLock.isSignedPacket(value);
  const p=safeObj(value), e=safeObj(p.finalEnvelope);
  return p.signature==="MARION_FINAL_AUTHORITY" || e.signature==="MARION_FINAL_AUTHORITY" ||
    !!e.marionFinalSignature || !!p.marionFinalSignature;
}
function boundCandidate(value,context) {
  const p=safeObj(value), e=Object.keys(safeObj(p.finalEnvelope)).length?safeObj(p.finalEnvelope):p;
  const b=requestBinding(context), m=safeObj(e.meta), outer=safeObj(p.meta);
  return !b.conflict && !!b.session && !!b.turn && sessionPartitionKey(context)!=="operator:anonymous" &&
    e.sessionId===b.session && m.turnId===b.turn &&
    [p.sessionId,m.sessionId,outer.sessionId].every(x=>x===undefined||x===b.session) &&
    [p.turnId,e.turnId,outer.turnId].every(x=>x===undefined||x===b.turn);
}
const SECRET_KEY_RE=/(?:authorization|credential|password|secret|token|cookie|api[_-]?key|private[_-]?key|serverVerifiedAuth|^auth$|^headers$|^req$|^request$)/i;
const PUBLIC_INTERNAL_RE=/(?:fallback|loop|diagnostic|telemetry|finalEnvelope|replyAuthority|sessionPatch|stateSpine|greetingLane|signature|partitionKey|privateRuntime|memoryPatch|^memory$)/i;
function stripPublicPrivateLeaks(value, context, depth=0) {
  const operator=isVerifiedOperatorContext(context);
  if(isObj(value)&&privateLock&&typeof privateLock.terminalProjection==='function') {
    const terminal=privateLock.terminalProjection(value,requestContext(context));if(terminal)return terminal;
  }
  if(denied(value))return blockedProjection('upstream_denial');
  if (isObj(value) && (privateIntent(value)||privateIntent(context)) && !operator) return blockedProjection("private_context_unverified");
  // Certification is not this module's job. Preserve the entire already-built
  // packet only in a verified, bound operator lane; never regenerate a signature.
  if (operator && signedCandidate(value)) {
    if (!boundCandidate(value,context)) return blockedProjection("canonical_binding_mismatch");
    return value;
  }
  const seen=new WeakSet();
  function walk(v,d,key) {
    if (d>8) return undefined;
    if (typeof v==="string") return operator ? (REPLY_KEYS.has(key)?sanitizeOperatorText(v,context):v) : (/^(?:sessionId|turnId|version|contractVersion)$/i.test(key)&&/^[a-zA-Z0-9_.:-]{1,160}$/.test(v)&&!/mac|marion|private|operator/i.test(v)?v:sanitizePublicText(v,context));
    if (v===null||typeof v==="boolean"||(typeof v==="number"&&Number.isFinite(v))) return v;
    if (!v||typeof v!=="object") return undefined;
    if (seen.has(v)) return undefined;
    seen.add(v);
    try {
      if (Array.isArray(v)) return v.map(x=>walk(x,d+1,key)).filter(x=>x!==undefined);
      const out={};
      for(const k of Object.keys(v)) {
        if (/^(?:__proto__|prototype|constructor)$/i.test(k)||SECRET_KEY_RE.test(k)) continue;
        if (!operator&&(PRIVATE_KEY_RE.test(k)||PUBLIC_INTERNAL_RE.test(k))) continue;
        if (/^publicUsers(?:May|Can)AddressMarion$/i.test(k)) {out[k]=false;continue;}
        const desc=Object.getOwnPropertyDescriptor(v,k);
        if(!desc||!Object.prototype.hasOwnProperty.call(desc,"value"))continue;
        const child=walk(desc.value,d+1,k);if(child!==undefined)out[k]=child;
      }
      return out;
    } finally {seen.delete(v);}
  }
  const out=walk(value,depth,"");
  if(!isObj(out))return out;
  const kind=operator?"operator":"public";
  Object.assign(out,{liveConversationPartitionValidation:true,memoryPartitionValidation:true,
    partitionKind:kind,sessionPartitionKey:sessionPartitionKey(context),publicSurfaceOnly:!operator,
    audience:operator?"operator":"public",surfaceAgent:operator?"marion":"nyx",
    publicAgent:operator?"Marion":"Nyx",userFacingAgent:operator?"Marion":"Nyx",
    authenticatedOperator:operator,operatorPersonalization:operator,allowPersonalName:operator,
    publicUsersCanAddressMarion:false});
  if(!operator) {
    out.revealBackendAgent=false;
    // A public delivery projection cannot advertise a stripped internal envelope as canonical.
    if(signedCandidate(value)){out.final=false;out.marionFinal=false;out.canEmit=false;}
  }
  out.meta={...safeObj(out.meta),liveConversationPartitionValidation:true,memoryPartitionValidation:true,
    partitionKind:kind,sessionPartitionKey:out.sessionPartitionKey,publicSurfaceOnly:!operator,
    surfaceAgent:out.surfaceAgent,audience:out.audience,diagnosticsRedacted:true};
  return out;
}
function projectPacket(value, context) {
  // No result-derived context fallback. Evaluate only the supplied request.
  const c=requestContext(context);
  if(privateLock&&typeof privateLock.terminalProjection==='function') {const terminal=privateLock.terminalProjection(value,c);if(terminal)return terminal;}
  if ((privateIntent(c)||privateIntent(value))&&!isVerifiedOperatorContext(c)) return blockedProjection("private_context_unverified");
  // Do not run legacy decorators over signed or explicitly rejected packets.
  if (isVerifiedOperatorContext(c)&&signedCandidate(value)) return stripPublicPrivateLeaks(value,c);
  if (denied(value)) return stripPublicPrivateLeaks(value,c);
  return stripPublicPrivateLeaks(value,c);
}
function projectResult(value, context) { return projectPacket(value, context); }
function buildPartitionPatch(input) {
  const kind = partitionKind(input);
  return {
    version: VERSION,
    liveConversationPartitionValidation: true,
    memoryPartitionValidation: true,
    partitionKind: kind,
    sessionPartitionKey: sessionPartitionKey(input),
    publicSurfaceOnly: kind === "public",
    audience: kind === "operator" ? "operator" : "public",
    surfaceAgent: kind === "operator" ? "marion" : "nyx",
    operatorPersonalization: kind === "operator",
    allowPersonalName: kind === "operator",
    authenticatedOperator: kind === "operator",
    publicUsersCanAddressMarion: false,
    noCrossSessionMemoryCarry: true,
    noPublicPrivateMemoryBleed: true,
    noUserFacingDiagnostics: true
  };
}
function validateNoCrossPartitionLeak(value, context) {
  const projected = projectPacket(value, context);
  const text = JSON.stringify(projected) || "";
  const kind = partitionKind(context);
  return {
    ok: !denied(projected) && (kind === "operator" ? !/publicUsersCanAddressMarion\s*[:=]\s*true/i.test(text) : !/("operatorName"\s*:\s*"Mac"|"authenticatedOperator"\s*:\s*true|"operatorPersonalization"\s*:\s*true|Marion is connected behind the response path|greeting lane|session patch|reply authority)/i.test(text)),
    version: VERSION,
    partitionKind: kind,
    sessionPartitionKey: sessionPartitionKey(context),
    projected
  };
}
module.exports = {
  VERSION,
  collectContext,
  isVerifiedOperatorContext,
  isPublicContext,
  partitionKind,
  sessionPartitionKey,
  sanitizePublicText,
  sanitizeOperatorText,
  stripPublicPrivateLeaks,
  projectPacket,
  projectResult,
  buildPartitionPatch,
  validateNoCrossPartitionLeak
};


/* Compatibility exports: parity remains a separate stage, never an auth authority. */
module.exports.PHASE3D_VOICE_TEXT_PARITY_IDENTITY_DRIFT_HARDLOCK_VERSION = "nyx.marion.phase3d.voiceTextParityIdentityDrift.runtimeWrapper/1.1";
module.exports.PHASE3D_LIVE_PARTITION_VOICE_TEXT_SESSION_KEY_LOCK_VERSION = "nyx.marion.phase3d.livePartitionVoiceTextSessionKey/1.1";
module.exports.phase3dVoiceTextParityProject = projectResult;
module.exports.phase3dVoiceTextParityCompare = function (...args) {
  const lock = require("./voiceTextParityIdentityDriftHardlock.js");
  return lock.compareVoiceTextParity(...args);
};
