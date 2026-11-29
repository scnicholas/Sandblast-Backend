"use strict";
/**
 * privateOperatorBoundaryLock.js
 * Phase 2 Private Marion / Operator Boundary Lock.
 *
 * Purpose:
 * - Public Sandblast.channel users speak with Nyx only.
 * - Private/admin operator sessions may speak with Marion and may preserve Mac-specific
 *   personalization only after the server-side admin route/auth layer has already
 *   marked the turn as allowed.
 * - Body-supplied claims such as operatorPersonalization, allowPersonalName, or
 *   authenticatedOperator are not enough by themselves when the request is public.
 */

const VERSION = "nyx.privateOperatorBoundaryLock/2.2-request-scoped-boundary";
const OPERATOR_NAME = "Mac";
const OPERATOR_AGENT = "Marion";
const PUBLIC_AGENT = "Nyx";
const REPLY_KEYS = new Set([
  "reply", "text", "answer", "response", "message", "output", "spokenText", "speechText",
  "displayReply", "publicReply", "visibleReply", "finalReply", "authoritativeReply", "adminReply",
  "marionReply", "privateReply"
]);
const PRIVATE_MARKER_KEYS = /^(?:authenticatedOperator|operatorAuthenticated|operatorPersonalization|allowPersonalName|operatorName|privateAdminConversation|marionAdminConversation|adminConversationAllowed|adminVerified|sessionVerified|serverSideAdminAuth|trustedServerAuth|ownerVerified|adminVoiceVerified|adminVoiceDeliveryAllowed|adminVoiceRuntimeApproval)$/i;
const PUBLIC_SOURCE_RE = /(?:sandblast_channel_widget|cosmos-widget|nyx-widget|public_interface|webflow|sandblast\.channel)/i;
const ADMIN_SOURCE_RE = /(?:marion_admin_conversation|admin_text|admin|marion-admin-interface|protected admin route)/i;
const ADMIN_ROUTE_RE = /(?:\/(?:api\/)?private\/marion\/(?:admin\/)?(?:conversation|runtime)|\/(?:api\/)?marion\/admin\/(?:conversation|runtime))/i;
const { AsyncLocalStorage } = require('node:async_hooks');
const operatorTurnStorage = new AsyncLocalStorage();
const CONTEXT_MARKER = Symbol("nyx.privateOperatorBoundaryLock.context");

function isObj(value) { return !!value && typeof value === "object" && !Array.isArray(value); }
function safeObj(value) { return isObj(value) ? value : {}; }
function safeStr(value) { try { return typeof value !== "string" ? "" : value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim(); } catch (_) { return ""; } }
function own(value,key) { try { const d=Object.getOwnPropertyDescriptor(value,key); return d && Object.hasOwn(d,'value') ? d.value : undefined; } catch (_) { return undefined; } }
function safeEntries(value) { try { return Object.keys(value).filter(k=>! /^(?:__proto__|constructor|prototype)$/i.test(k)).flatMap(k=>{const d=Object.getOwnPropertyDescriptor(value,k);return d&&Object.hasOwn(d,'value')?[[k,d.value]]:[];}); } catch (_) { return []; } }
function validId(v) { return typeof v==='string' && /^[a-zA-Z0-9_.:-]{1,160}$/.test(v); }
// Server-only API: called by the Gateway after its existing admission checks.
// Async context is not serialized into a response or reconstructed from body flags.
function withVerifiedGatewayTurn(principal, turnId, callback) {
  if (typeof callback!=='function' || !isObj(principal) || own(principal,'verified')!==true ||
      own(principal,'sessionVerified')!==true || own(principal,'verifiedBy')!=='server_middleware' ||
      !['owner','admin','administrator'].includes(own(principal,'role')) || !validId(own(principal,'sessionId')) || !validId(turnId) ||
      (own(principal,'turnId')!==undefined && own(principal,'turnId')!==turnId)) throw new Error('MARION_VERIFIED_TURN_REQUIRED');
  const existing=activeOperatorScope();
  if(existing && (existing.sessionId!==own(principal,'sessionId') || existing.turnId!==turnId)) throw new Error('MARION_SCOPE_CONFLICT');
  if(existing)return callback();
  const scope={sessionId:own(principal,'sessionId'),turnId,active:true};
  return operatorTurnStorage.run(scope,()=>{
    try {const result=callback();if(result&&typeof result.then==='function')return Promise.resolve(result).finally(()=>{scope.active=false;});scope.active=false;return result;}
    catch(error){scope.active=false;throw error;}
  });
}
function activeOperatorScope(){const scope=operatorTurnStorage.getStore();return scope&&scope.active===true?scope:null;}
function requestOnly(input) {
  const src=safeObj(input), body=safeObj(own(src,'body'));
  const omit=/^(?:payload|response|result|packet|data|finalEnvelope|__proto__|constructor|prototype)$/i;
  const b=Object.fromEntries(safeEntries(body).filter(([k])=>!omit.test(k)&&! /^(?:req|request)$/i.test(k)));
  return {...Object.fromEntries(safeEntries(src).filter(([k])=>!omit.test(k))),body:b};
}
function packetNodes(value) {
  const out=[], seen=new WeakSet();
  function walk(v,d){if(!isObj(v)||seen.has(v)||d>6)return;seen.add(v);out.push(v);for(const k of ['finalEnvelope','payload','result','packet','data','envelope','response'])walk(own(v,k),d+1);}
  walk(value,0);return out;
}
function isDeniedPacket(value) {return packetNodes(value).some(v=>own(v,'ok')===false||own(v,'blocked')===true||own(v,'requiresRetry')===true||own(v,'canEmit')===false||own(v,'recoverySuggested')===true||own(v,'suppressUserFacingReply')===true);}
function isSignedPacket(value) {return packetNodes(value).some(v=>own(v,'signature')==='MARION_FINAL_AUTHORITY'||typeof own(v,'marionFinalSignature')==='string'&&!!own(v,'marionFinalSignature'));}
function isPrivatePacket(value) {return packetNodes(value).some(v=>['privateAdminConversation','marionAdminConversation','authenticatedOperator','privateControlPlane','directMarionAdminInterface','privateTextDelivery','privateVoiceDelivery','privateDelivery'].some(k=>own(v,k)===true)||/^(?:private_admin|operator|owner|admin)$/i.test(firstText(own(v,'scope'),own(v,'audience')))||/^(?:private:admin:|operator:)/.test(firstText(own(v,'partitionKey'),own(v,'memoryPartition'),own(v,'sessionPartitionKey'))));}
function blockedBoundary(reason,value,preservePolicy=false) {
  const d=safeObj(safeObj(value).diagnostics), f=safeObj(safeObj(value).finalEnvelope), trust=safeObj(f.adaptiveTrustVerification), completion=safeObj(f.completionStatus);
  const allowed=new Set(['confidence_below_emit_floor','clarifier_required_upstream','domain_concierge_fail_closed','reply_missing','diagnostic_or_telemetry_leak','soft_recovery_reply','hard_failure_marker_present','final_reply_validation_failed','explicit_denial','completion_incomplete','reply_contract_invalid','upstream_blocked','upstream_retry','upstream_fatal']);
  const codeList=v=>Array.isArray(v)?v.filter(x=>typeof x==='string'&&allowed.has(x)).slice(0,16):[];
  const evidence=preservePolicy?{preTerminalTrust:{allowEmit:false,reasons:[...new Set([...codeList(trust.reasons),...codeList(safeObj(d.preTerminalTrust).reasons)])]},preTerminalCompletion:{complete:false,reason:allowed.has(completion.reason)?completion.reason:'unknown'}}:{};
  return {ok:false,final:false,marionFinal:false,canEmit:false,blocked:true,requiresRetry:true,reply:'',text:'',answer:'',displayReply:'',visibleReply:'',finalReply:'',authoritativeReply:'',directReply:'',spokenText:'',speechText:'',publicReply:'',message:'',output:'',response:'',publicUsersCanAddressMarion:false,diagnostics:{...evidence,partitionValidationReason:reason},finalEnvelope:{ok:false,final:false,marionFinal:false,canEmit:false,blocked:true,requiresRetry:true,reply:'',spokenText:'',adaptiveTrustVerification:{allowEmit:false,reasons:evidence.preTerminalTrust?.reasons||[]},completionStatus:{complete:false,reason:evidence.preTerminalCompletion?.reason||'unknown'}}};}
function bindingFor(input) {
  const c=requestOnly(input), b=safeObj(c.body), m=safeObj(c.meta), bm=safeObj(b.meta), req=safeObj(c.req||c.request), proof=safeObj(own(req,'auth')), scope=activeOperatorScope();
  const session=scope?.sessionId||own(proof,'sessionId')||firstText(c.sessionId,b.sessionId,m.sessionId,bm.sessionId);
  const turn=scope?.turnId||own(proof,'turnId')||firstText(c.turnId,b.turnId,m.turnId,bm.turnId);
  const sessionValues=[c.sessionId,b.sessionId,m.sessionId,bm.sessionId,own(proof,'sessionId')].filter(v=>v!==undefined&&v!==null&&v!=='');
  const turnValues=[c.turnId,b.turnId,m.turnId,bm.turnId,own(proof,'turnId')].filter(v=>v!==undefined&&v!==null&&v!=='');
  return {session,turn,conflict:sessionValues.some(v=>v!==session)||turnValues.some(v=>v!==turn)};
}
function matchesBoundPacket(value,context) {
  const b=bindingFor(context);if(b.conflict||!validId(b.session)||!validId(b.turn))return false;
  const nodes=packetNodes(value), signed=nodes.filter(v=>own(v,'signature')==='MARION_FINAL_AUTHORITY'||!!own(v,'marionFinalSignature'));
  // Payload aliases may repeat signature markers but omit binding fields. Require
  // the actual canonical envelope (or bare envelope) to carry both bindings.
  const canonical=isObj(value.finalEnvelope)?value.finalEnvelope:value;
  if(!signed.includes(canonical)||canonical.sessionId!==b.session||firstText(canonical.turnId,safeObj(canonical.meta).turnId)!==b.turn)return false;
  return nodes.every(v=>[v.sessionId,safeObj(v.meta).sessionId].every(x=>x===undefined||x===b.session)&&[v.turnId,safeObj(v.meta).turnId].every(x=>x===undefined||x===b.turn));
}
// Result-aware authorization is never used: only request proof or Gateway scope.
function terminalProjection(value,context) {
  if(!isObj(value))return null;
  const privateTurn=isVerifiedOperatorContext(context), signed=isSignedPacket(value);
  if(isDeniedPacket(value))return blockedBoundary('upstream_denial',value,privateTurn&&(!signed||matchesBoundPacket(value,context)));
  if(!privateTurn && (isPrivatePacket(value)||isPrivatePacket(requestOnly(context))||isPrivatePacket(requestOnly(context).body)))return blockedBoundary('private_context_unverified');
  if(!privateTurn&&signed) {
    const c=requestOnly(context), collected=collectContext(c);
    if(!hasPublicSurfaceMarkers(collected)||!matchesBoundPacket(value,c))return blockedBoundary('public_canonical_binding_unverified');
  }
  if(privateTurn && signed) return matchesBoundPacket(value,context)?value:blockedBoundary('canonical_binding_mismatch');
  if(privateTurn) {
    const b=bindingFor(context);
    if(b.conflict||packetNodes(value).some(v=>[v.sessionId,safeObj(v.meta).sessionId].some(x=>x!==undefined&&x!==b.session)||[v.turnId,safeObj(v.meta).turnId].some(x=>x!==undefined&&x!==b.turn)))return blockedBoundary('request_binding_conflict');
  }
  return null;
}
function lower(value) { return safeStr(value).toLowerCase(); }
function headerValue(headers, key) {
  const h = safeObj(headers);
  return safeStr(h[key] || h[key.toLowerCase()] || h[key.toUpperCase()] || "");
}
function boolish(value) {
  if (value === true) return true;
  if (typeof value === "string") return /^(?:1|true|yes|on|verified|allowed|operator|admin)$/i.test(value.trim());
  return false;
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
  const auth = safeObj(src.auth || src.authorization || body.auth || body.authorization || payload.auth || payload.authorization || meta.auth || meta.authorization);
  const headers = safeObj(src.headers || body.headers || req.headers);
  const route = firstText(src.route, body.route, payload.route, req.path, req.originalUrl, req.url, headerValue(headers, "x-sb-route"));
  const source = firstText(src.source, body.source, payload.source, src.inputChannel, body.inputChannel, payload.inputChannel, meta.source, headerValue(headers, "x-sb-source"));
  const audience = firstText(src.audience, body.audience, payload.audience, ui.audience, meta.audience, headerValue(headers, "x-sb-audience"));
  const surfaceAgent = firstText(src.surfaceAgent, body.surfaceAgent, payload.surfaceAgent, ui.surfaceAgent, meta.surfaceAgent, payload.publicAgent, headerValue(headers, "x-sb-public-surface"));
  const site = firstText(client.site, safeObj(body.client).site, safeObj(payload.client).site);
  const context = { src, req, body, payload, meta, ui, client, auth, headers, route, source, audience, surfaceAgent, site };
  try { Object.defineProperty(context, CONTEXT_MARKER, { value: true, enumerable: false }); } catch (_) {}
  return context;
}
function contextOf(input) {
  try { if (input && input[CONTEXT_MARKER] === true) return input; } catch (_) {}
  return collectContext(input);
}
function hasPublicSurfaceMarkers(ctx) {
  const c = contextOf(ctx);
  return c.src.publicSurfaceOnly === true || c.body.publicSurfaceOnly === true || c.payload.publicSurfaceOnly === true || c.ui.publicSurfaceOnly === true ||
    c.src.publicIdentityLock === true || c.body.publicIdentityLock === true || c.payload.publicIdentityLock === true ||
    lower(c.audience) === "public" || lower(c.surfaceAgent) === "nyx" || PUBLIC_SOURCE_RE.test(c.source) || PUBLIC_SOURCE_RE.test(c.site) || !!headerValue(c.headers, "x-nyx-client-version");
}
function hasAdminSurfaceMarkers(ctx) {
  const c = contextOf(ctx);
  return ADMIN_ROUTE_RE.test(c.route) || ADMIN_SOURCE_RE.test(c.source) ||
    c.src.privateAdminConversation === true || c.body.privateAdminConversation === true || c.payload.privateAdminConversation === true ||
    c.src.marionAdminConversation === true || c.body.marionAdminConversation === true || c.payload.marionAdminConversation === true ||
    lower(c.audience) === "operator" || lower(c.audience) === "admin" || lower(c.surfaceAgent) === "marion";
}
function hasServerVerifiedAuth(ctx) {
  const c = contextOf(ctx);
  // Client input, body, meta, headers and voice-delivery hints are never proof.
  // Only a server-installed request auth record may grant private personalization.
  const proof = safeObj(own(c.req,'auth'));
  return own(proof,'verifiedBy') === "server_middleware" &&
    own(proof,'verified') === true && own(proof,'sessionVerified') === true &&
    (own(proof,'adminVerified') === true || own(proof,'ownerVerified') === true) &&
    validId(own(proof,'sessionId')) &&
    ["owner", "admin", "administrator"].includes(lower(own(proof,'role') || own(proof,'sessionRole')));
}
function isVerifiedOperatorContext(input) {
  // Private routing must originate from the actual server request, not a
  // user-supplied route, source, payload, or metadata field.
  const request=requestOnly(input);
  const clean=collectContext(request);
  if (hasPublicSurfaceMarkers(clean)) return false;
  const binding=bindingFor(request);
  if(binding.conflict) return false;
  if(activeOperatorScope()) return true;
  const actualRoute = firstText(clean.req.originalUrl, clean.req.path, clean.req.url).split('?')[0];
  if (!/^\/(?:api\/)?(?:private\/marion\/(?:admin\/)?|marion\/admin\/)(?:conversation|runtime)\/?$/i.test(actualRoute)) return false;
  return hasServerVerifiedAuth(clean);
}
function operatorNameFrom(input) {
  const c = contextOf(input);
  return OPERATOR_NAME;
}
function sanitizeOperatorReply(value) {
  const text = safeStr(value);
  return text;
}
function projectPrivateOperatorFields(value, context, depth, seen) {
  const d = Number(depth || 0);
  if (d===0) { const terminal=terminalProjection(value,context); if(terminal)return terminal; if(!isVerifiedOperatorContext(context))return blockedBoundary('private_context_unverified'); }
  if (d > 8) return undefined;
  if (typeof value === "string") return value;
  const visited = seen instanceof WeakSet ? seen : new WeakSet();
  if (value && typeof value === "object") {
    try { if (visited.has(value)) return "[Circular]"; visited.add(value); } catch (_) {}
  }
  if (Array.isArray(value)) return value.map((item) => projectPrivateOperatorFields(item, context, d + 1, visited));
  if (!isObj(value)) return value;
  const name = operatorNameFrom(context || value);
  const out = {};
  for (const [key, child] of safeEntries(value)) {
    if (/^(?:req|request|headers|auth|serverVerifiedAuth|authorization)$/i.test(key)||/(?:password|cookie|credential|secret|token|api[_-]?key|private[_-]?key)/i.test(key))continue;
    if (REPLY_KEYS.has(key) && typeof child==="string") { out[key] = sanitizeOperatorReply(child); continue; }
    if (d===0&&/^audience$/i.test(key)) { out[key] = "operator"; continue; }
    if (d===0&&/^(?:surfaceAgent|publicAgent|userFacingAgent|authority)$/i.test(key)) { out[key] = OPERATOR_AGENT; continue; }
    out[key] = projectPrivateOperatorFields(child, context, d + 1, visited);
  }
  if(d>0)return out;
  out.privateOperatorBoundaryLock = true;
  out.publicSurfaceOnly = false;
  out.publicSurfaceIdentityLock = false;
  out.audience = "operator";
  out.surfaceAgent = "marion";
  out.publicAgent = OPERATOR_AGENT;
  out.userFacingAgent = OPERATOR_AGENT;
  out.authority = OPERATOR_AGENT;
  out.privateAdminConversation = true;
  out.marionAdminConversation = true;
  out.authenticatedOperator = true;
  out.operatorPersonalization = true;
  out.allowPersonalName = true;
  out.operatorName = name;
  out.publicUsersMayAddressMarion = false;
  out.publicUsersSpeakThrough = PUBLIC_AGENT;
  out.meta = Object.assign({}, safeObj(out.meta), {
    privateOperatorBoundaryLock: true,
    audience: "operator",
    surfaceAgent: "marion",
    operatorPersonalization: true,
    allowPersonalName: true,
    operatorName: name,
    publicSurfaceOnly: false,
    publicUsersMayAddressMarion: false,
    publicUsersSpeakThrough: PUBLIC_AGENT,
    diagnosticsRedacted: true,
    version: VERSION
  });
  return out;
}
function stripUnverifiedOperatorClaims(value, depth, seen) {
  const d = Number(depth || 0);
  if (d > 8) return undefined;
  const visited = seen instanceof WeakSet ? seen : new WeakSet();
  if (value && typeof value === "object") {
    try { if (visited.has(value)) return "[Circular]"; visited.add(value); } catch (_) {}
  }
  if (Array.isArray(value)) return value.map((item) => stripUnverifiedOperatorClaims(item, d + 1, visited));
  if (!isObj(value)) return value;
  const out = {};
  for (const [key, child] of safeEntries(value)) {
    if (/^(?:operatorName|req|request|headers|auth|serverVerifiedAuth|authorization)$/i.test(key)||/(?:password|cookie|credential|secret|token|api[_-]?key|private[_-]?key|privateMemory|operatorMemory|guardianMemory|marionMemory)/i.test(key)) continue;
    if (PRIVATE_MARKER_KEYS.test(key)) {
      out[key] = false;
      continue;
    }
    out[key] = stripUnverifiedOperatorClaims(child, d + 1, visited);
  }
  return out;
}
function projectRuntimeContext(packet, context) {
  if (!isObj(packet)) return packet;
  const terminal=terminalProjection(packet,context);if(terminal)return terminal;
  if (isVerifiedOperatorContext(context)) return projectPrivateOperatorFields(packet, context);
  return stripUnverifiedOperatorClaims(packet);
}
function buildOperatorContextPatch(input) {
  const verified = isVerifiedOperatorContext(input);
  return {
    version: VERSION,
    verified,
    audience: verified ? "operator" : "public",
    surfaceAgent: verified ? "marion" : "nyx",
    privateAdminConversation: verified,
    marionAdminConversation: verified,
    authenticatedOperator: verified,
    operatorPersonalization: verified,
    allowPersonalName: verified,
    operatorName: verified ? operatorNameFrom(input) : "",
    publicSurfaceOnly: !verified,
    publicUsersMayAddressMarion: false,
    publicUsersSpeakThrough: PUBLIC_AGENT
  };
}
module.exports = {
  VERSION,
  withVerifiedGatewayTurn, requestOnly, bindingFor, terminalProjection, isDeniedPacket, isSignedPacket, isPrivatePacket, blockedBoundary, matchesBoundPacket,
  OPERATOR_NAME,
  OPERATOR_AGENT,
  PUBLIC_AGENT,
  collectContext,
  hasPublicSurfaceMarkers,
  hasAdminSurfaceMarkers,
  hasServerVerifiedAuth,
  isVerifiedOperatorContext,
  operatorNameFrom,
  sanitizeOperatorReply,
  projectPrivateOperatorFields,
  stripUnverifiedOperatorClaims,
  projectRuntimeContext,
  buildOperatorContextPatch
};


/* PHASE3D_VOICE_TEXT_PARITY_IDENTITY_DRIFT_HARDLOCK_START */
(function(){
  "use strict";
  try {
    const V="nyx.marion.phase3d.voiceTextParityIdentityDrift.runtimeWrapper/1.1-circular-safe-lazy";
    const api=module.exports&&typeof module.exports==="object"?module.exports:null;
    if(!api)return;
    let resolved=false,lock=null,loadError="";
    function ownCallable(value,key){
      if(!value||!Object.prototype.hasOwnProperty.call(value,key))return null;
      try{const d=Object.getOwnPropertyDescriptor(value,key);return d&&typeof d.value==="function"?d.value:null;}catch(_){return null;}
    }
    function resolveLock(){
      if(lock)return lock;
      resolved=true;
      try{
        const candidate=require("./voiceTextParityIdentityDriftHardlock.js");
        if(candidate&&candidate!==api&&ownCallable(candidate,"projectResult"))lock=candidate;
      }catch(error){loadError=safeStr(error&&(error.code||error.message||error.name));}
      return lock;
    }
    api.phase3dVoiceTextParityProject=function(value,context){
      const active=resolveLock(),project=ownCallable(active,"projectResult");
      if(!project)return value;
      try{return project(value,context);}catch(_){return value;}
    };
    api.phase3dVoiceTextParityCompare=function(){
      const active=resolveLock(),compare=ownCallable(active,"compareVoiceTextParity");
      return compare?compare.apply(active,arguments):{ok:false,available:false,reason:loadError||"phase3d_lock_unavailable"};
    };
    api.getPhase3dVoiceTextParityStatus=function(){
      const active=resolveLock();
      return{version:V,available:!!active,lazy:true,circularSafe:true,error:loadError};
    };
    api.PHASE3D_VOICE_TEXT_PARITY_IDENTITY_DRIFT_HARDLOCK_VERSION=V;
  } catch (_) {}
})();
/* PHASE3D_VOICE_TEXT_PARITY_IDENTITY_DRIFT_HARDLOCK_END */
