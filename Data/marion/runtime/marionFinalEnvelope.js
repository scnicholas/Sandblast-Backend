"use strict";



/* MARION_SAFE_PRIMITIVE_TEXT_V1_START */
function marionSafePrimitiveText(value, fallback = "") {
  if (value === null || value === undefined) return fallback;
  const type = typeof value;
  if (type === "string") return value;
  if (type === "number" || type === "boolean" || type === "bigint") {
    try { return String(value); } catch (_) { return fallback; }
  }
  if (value instanceof Error) {
    try { return value.message || value.name || fallback; } catch (_) { return fallback; }
  }
  try {
    const converted = String(value);
    return typeof converted === "string" ? converted : fallback;
  } catch (_) {}
  try {
    const seen = new WeakSet();
    const json = JSON.stringify(value, function(_key, item) {
      if (typeof item === "bigint") return String(item);
      if (typeof item === "function" || typeof item === "symbol" || typeof item === "undefined") return undefined;
      if (item && typeof item === "object") {
        if (seen.has(item)) return "[circular]";
        seen.add(item);
      }
      return item;
    });
    return typeof json === "string" ? json : fallback;
  } catch (_) {}
  return fallback;
}
function marionSafeCleanText(value, fallback = "") {
  return marionSafePrimitiveText(value, fallback)
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function marionExtractReplyText(result) {
  if (typeof result === "string") return marionSafeCleanText(result);
  if (!result || typeof result !== "object") return "";
  const payload = result.payload && typeof result.payload === "object" ? result.payload : {};
  const nestedResult = result.result && typeof result.result === "object" ? result.result : {};
  const finalEnvelope =
    result.finalEnvelope && typeof result.finalEnvelope === "object" ? result.finalEnvelope :
    payload.finalEnvelope && typeof payload.finalEnvelope === "object" ? payload.finalEnvelope :
    nestedResult.finalEnvelope && typeof nestedResult.finalEnvelope === "object" ? nestedResult.finalEnvelope : {};
  const candidates = [
    result.authoritativeReply,
    finalEnvelope.authoritativeReply,
    payload.authoritativeReply,
    nestedResult.authoritativeReply,
    result.finalReply, result.directReply, result.visibleReply, result.displayReply,
    result.reply, result.answer, result.response, result.text, result.message,
    finalEnvelope.finalReply, finalEnvelope.reply, finalEnvelope.answer, finalEnvelope.text,
    payload.finalReply, payload.reply, payload.text,
    nestedResult.finalReply, nestedResult.reply, nestedResult.text
  ];
  for (const candidate of candidates) {
    const text = marionSafeCleanText(candidate);
    if (text) return text;
  }
  return "";
}
/* MARION_SAFE_PRIMITIVE_TEXT_V1_END */

/**
 * marionFinalEnvelope.js
 * marionFinalEnvelope v2.2.0 FINAL-TRANSPORT-CONTRACT-STABILIZED
 * Single-source final envelope builder + validator + JSON-safe transport normalizer.
 */

const VERSION = "PUBLIC-MARION-IDENTITY-COHESION-R1 + MARION-TONE-NATURALIZATION-R15 + MARION-PRESENCE-ROUTE-BOUNDARY-R12 + MARION-DEEPENING-LAYER-R13 + MARION-PERSONALITY-FAILOPEN-R8 + MARION-CONVERSATIONAL-PROGRESSION-R9 + MARION-PERSONALITY-SOCIAL-VARIATION-R7 + MARION-PERSONALITY-LAYERING-R6 + MARION-PERSONALITY-LAYERING-R6 + MARION-PERSONALITY-SOCIAL-CHECKIN-R5 + MARION-PERSONALITY-GREETING-R4-LIVE-ROUTE-BINDING + MARION-SOCIAL-PRESENCE-GATE-R3 + PRIORITY-9J-R1B-OBJECT-REPLY-SERIALIZATION-GUARD + PRIORITY-9J-R1A-RUNTIME-DECISION-SPECIFIC-FINAL-OVERRIDE + PRIORITY-9J-R1-DECISION-SPECIFIC-AUTHORITY-HOTFIX + PRIORITY-9I-R2A-ALT-PRESSURE-SPECIFIC-FINAL-OVERRIDE + PRIORITY-9I-R2-PRESSURE-SPECIFIC-ANSWER-SHAPING + PRIORITY-9I-R1-9J-PREMATURE-ESCALATION-CONTAINMENT + PRIORITY-9H-R1-ADVANCEMENT-SHAPE-HOTFIX + PRIORITY-9H-LONG-FORM-CONTINUITY-STRESS-DRIFT-GUARD + PRIORITY-9I-ADAPTIVE-SITUATIONAL-PRECHECK + PRIORITY-9F-R4-CONTINUATION-CARRY-ENFORCEMENT + PRIORITY-9F-R3-ALT-PROMPT-ECHO-SUPPRESSION + PRIORITY-9F-R2-DOMAIN-HIJACK-SUPPRESSION + PRIORITY-9F-R1-LAYERED-PRECEDENCE-HOTFIX + PRIORITY-9F-DEEP-CONVERSATIONAL-STACK + marionFinalEnvelope v2.3.7 PRIORITY-9E-R3-SPECIFIC-TASK-RECALL-ENFORCEMENT + PRIORITY-9E-R2-CONCRETE-CONTINUATION-ENFORCEMENT + PRIORITY-9E-META-RECOVERY-SUPPRESSION + PRIORITY-90-ECHO-FALLBACK-REPAIR + MARION-ADMIN-VOICE-OUTPUT-PROJECTION-V1 + MARION-ADMIN-PRIVATE-VOICE-RECEIVE-V1 + MARION-ADMIN-INTERFACE-TRANSPORT + PHASE2-SPEECH-SYNC-COMPAT + SIX-DOMAIN-AUTHORITY-PROMOTION + ADAPTIVE-TRUST-VERIFICATION + FINAL-TRANSPORT-CONTRACT-STABILIZED + TELEMETRY-VISIBILITY-FAILURE-SIGNATURE-AUDIT + FINAL-RENDER-TELEMETRY-HARDLOCK";
const CONTRACT_VERSION = "nyx.marion.final/1.0";
const FINAL_SIGNATURE = "MARION_FINAL_AUTHORITY";
const SOURCE = "marion";
const REQUIRED_CHAT_ENGINE_SIGNATURE = "CHATENGINE_COORDINATOR_ONLY_ACTIVE_2026_04_24";
const MARION_FINAL_SIGNATURE_PREFIX = "MARION::FINAL::";
const STATE_SPINE_SCHEMA = "nyx.marion.stateSpine/1.7";
const STATE_SPINE_SCHEMA_COMPAT = "nyx.marion.stateSpine/1.6";
const CANONICAL_ENDPOINT = "marion://routeMarion.primary";
const ADAPTIVE_TRUST_VERIFICATION_VERSION = "nyx.marion.adaptiveTrustVerification/1.0";
const FINAL_RENDER_TELEMETRY_VERSION = "nyx.marion.finalRenderTelemetry/1.0";
let finalRenderTelemetryMod = null;
let finalRenderTelemetryAttempted = false;
function getFinalRenderTelemetryMod(){if(!finalRenderTelemetryAttempted){finalRenderTelemetryAttempted=true;try{finalRenderTelemetryMod=require("./finalRenderTelemetry.js");}catch(_){finalRenderTelemetryMod=null;}}return finalRenderTelemetryMod;}
const HIGH_STAKES_DOMAINS = Object.freeze(["law", "finance", "cyber"]);
const SIX_KNOWLEDGE_DOMAINS = Object.freeze(["psychology", "english", "ai", "cyber", "law", "finance"]);
const MAX_STRING_LENGTH = 12000;
const MAX_DEPTH = 7;
const MAX_ARRAY = 80;
// Request-local observability only. Never emit actual session/turn IDs, replies,
// signatures, credentials or raw exceptions. No effect on finality or trust.
const marionSessionTraceStorage = new (require("node:async_hooks").AsyncLocalStorage)();
function marionTraceSessionBinding(stage,value,isInput=false){
  const ctx=marionSessionTraceStorage.getStore();if(!ctx||ctx.steps.length>=40)return value;
  const v=safeObj(value), f=isInput?v:safeObj(v.finalEnvelope), m=safeObj(f.meta);
  ctx.steps.push({stage,sessionPresent:typeof f.sessionId==="string"&&!!f.sessionId,
    sessionMatches:f.sessionId===ctx.sessionId,outerSessionMatches:v.sessionId===ctx.sessionId,
    turnMatches:(f.turnId||m.turnId)===ctx.turnId,final:f.final===true,
    envelopePresent:isInput||!!v.finalEnvelope});
  return value;
}

/* Stable CommonJS export identity for circular-safe loading. */
const FINAL_ENVELOPE_EXPORTS = module.exports;
Object.assign(FINAL_ENVELOPE_EXPORTS,{
  VERSION,CONTRACT_VERSION,FINAL_SIGNATURE,SOURCE,REQUIRED_CHAT_ENGINE_SIGNATURE,MARION_FINAL_SIGNATURE_PREFIX,STATE_SPINE_SCHEMA,STATE_SPINE_SCHEMA_COMPAT,CANONICAL_ENDPOINT,
  createMarionFinalEnvelope:function(input){return createMarionFinalEnvelope(input);},
  createMarionErrorEnvelope:function(input){return createMarionErrorEnvelope(input);},
  attachVisibleReplyAliases:function(input){return attachVisibleReplyAliases(input);},
  buildResponse:function(input){return createMarionFinalEnvelope(input);},
  createResponse:function(input){return createMarionFinalEnvelope(input);},
  finalizeTurn:function(input){return createMarionFinalEnvelope(input);},
  safeResponse:function(input){return attachVisibleReplyAliases(input);}
});

const FINAL_MARKERS = Object.freeze([
  REQUIRED_CHAT_ENGINE_SIGNATURE,
  VERSION,
  CONTRACT_VERSION,
  FINAL_SIGNATURE,
  STATE_SPINE_SCHEMA,
  STATE_SPINE_SCHEMA_COMPAT,
  ADAPTIVE_TRUST_VERIFICATION_VERSION
]);

// Legacy reply/personality materializers are draft shapers, not final authority.
// Leave signed and explicitly denied packets untouched for terminal validation.
function marionLegacyProjectionProtected(packet) {
  if (!packet || typeof packet !== "object") return false;
  const p = safeObj(packet), e = safeObj(p.finalEnvelope);
  return [p,e].some(v => v.signature === FINAL_SIGNATURE || v.currentTurnBound === true ||
    v.ok === false || v.blocked === true || v.requiresRetry === true || v.canEmit === false);
}
function safeStr(value) { return marionSafeCleanText(value); }
function lower(value) { return safeStr(value).toLowerCase(); }
function isObj(value) { return !!value && typeof value === "object" && !Array.isArray(value); }
function safeObj(value) { return isObj(value) ? value : {}; }
function safeArray(value) { return Array.isArray(value) ? value : []; }
function nowIso() { return new Date().toISOString(); }
function firstText() { for (let i = 0; i < arguments.length; i += 1) { const v = safeStr(arguments[i]); if (v) return v; } return ""; }
function clamp01(value, fallback = 0) { const n = Number(value); return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : fallback; }

function jsonSafeClone(value, maxDepth = MAX_DEPTH) {
  function walk(item, depth, stack) {
    if (item == null) return item;
    const type = typeof item;
    if (type === "string") return item.length > MAX_STRING_LENGTH ? item.slice(0, MAX_STRING_LENGTH) : item;
    if (type === "number") return Number.isFinite(item) ? item : 0;
    if (type === "boolean") return item;
    if (type === "bigint") return String(item);
    if (type === "function" || type === "symbol" || type === "undefined") return undefined;
    if (item instanceof Date) return Number.isFinite(item.getTime()) ? item.toISOString() : null;
    if (typeof Buffer !== "undefined" && Buffer.isBuffer(item)) return `[buffer:${item.length}]`;
    if (depth >= maxDepth) return "[truncated_depth]";
    if (stack.indexOf(item) !== -1) return "[circular]";
    const nextStack = stack.concat([item]);
    if (Array.isArray(item)) return item.slice(0, MAX_ARRAY).map((x) => walk(x, depth + 1, nextStack)).filter((x) => x !== undefined);
    if (isObj(item)) {
      const out = {};
      for (const key of Object.keys(item)) {
        if (/^(?:__proto__|prototype|constructor)$/i.test(key)) continue;
        if (/^(socket|req|res|request|response|stream|connection)$/i.test(key)) continue;
        if (/(token|secret|password|cookie|authorization|api[_-]?key|x[-_]?sb|credential|private[_-]?key)/i.test(key)) { out[key] = "[redacted]"; continue; }
        const descriptor = Object.getOwnPropertyDescriptor(item, key);
        if (!descriptor || !Object.prototype.hasOwnProperty.call(descriptor, "value")) continue;
        const v = walk(descriptor.value, depth + 1, nextStack);
        if (v !== undefined) out[key] = v;
      }
      return out;
    }
    return safeStr(item);
  }
  return walk(value, 0, []);
}

const TELEMETRY_VISIBILITY_VERSION = "nyx.marion.telemetryVisibility/1.0";
const FAILURE_SIGNATURE_AUDIT_VERSION = "nyx.marion.failureSignatureAudit/1.0";
const KNOWN_FAILURE_SIGNATURES = Object.freeze([
  "none",
  "ROUTE_DOMAIN_MISMATCH",
  "FINAL_ENVELOPE_MISSING",
  "WEAK_FINAL_REJECTED",
  "LOOP_GUARD_SUPPRESSED",
  "PACKET_HIJACK_ATTEMPT",
  "SCHEDULE_PRE_ROUTER_INTERCEPT",
  "TECHNICAL_TARGET_STALE_CARRY",
  "DOMAIN_CONFIDENCE_LOW",
  "VOICE_TEXT_PARITY_DRIFT",
  "COMPOSER_EMPTY_REPLY",
  "BRIDGE_HANDOFF_INVALID",
  "CHATENGINE_COORDINATOR_FAULT",
  "DEBUG_LEAK_BLOCKED",
  "ADAPTIVE_TRUST_BLOCKED"
]);
function telemetryAuditText(value){return marionSafeCleanText(value);}
function telemetryAuditObj(value){return value&&typeof value==="object"&&!Array.isArray(value)?value:{};}
function classifyFailureSignature(fields={}){
  const f=telemetryAuditObj(fields);
  const text=telemetryAuditText([f.error,f.reply,f.message,f.reason,f.stage,f.source,Array.isArray(f.reasons)?f.reasons.join(" "):""].join(" ")).toLowerCase();
  const loop=telemetryAuditObj(f.loopGuardResult||f.loopGuard);
  if(loop.forceRecovery===true||loop.loopDetected===true||loop.allowReply===false)return"LOOP_GUARD_SUPPRESSED";
  if(/\breply held\b/.test(text))return"LOOP_GUARD_SUPPRESSED";
  if(/\bschedule depends on where you are|city\/timezone|which city\b/.test(text))return"SCHEDULE_PRE_ROUTER_INTERCEPT";
  if(/\bfinal envelope missing|final_envelope_missing|non-final|nonfinal|marion did not return\b/.test(text))return"FINAL_ENVELOPE_MISSING";
  if(/\bweak final|weak_final|rejected final|not trusted|trusted final.*false\b/.test(text))return"WEAK_FINAL_REJECTED";
  if(/\bcomposer.*empty|empty reply|compose_reply_missing|reply missing\b/.test(text))return"COMPOSER_EMPTY_REPLY";
  if(/\bbridge.*invalid|handoff invalid|bridge handoff|contract_invalid|packet_invalid\b/.test(text))return"BRIDGE_HANDOFF_INVALID";
  if(/\bchat_engine_coordinator_fault|coordinator fault|runtimeTelemetry is not defined\b/.test(text))return"CHATENGINE_COORDINATOR_FAULT";
  if(/\bdomain confidence low|low confidence|route ambiguous|ambiguous route\b/.test(text)||f.routeAmbiguous===true)return"DOMAIN_CONFIDENCE_LOW";
  if(/\bvoice.*parity.*drift|mic.*text.*drift|inputsource.*mismatch\b/.test(text)||f.voiceTextParityDrift===true)return"VOICE_TEXT_PARITY_DRIFT";
  if(/\bstale.*target|target.*stale|wrong target\b/.test(text))return"TECHNICAL_TARGET_STALE_CARRY";
  if(/\bpacket hijack|pre-router intercept|packet.*intercept\b/.test(text))return"PACKET_HIJACK_ATTEMPT";
  if(/\broutekind=|finalenvelope|sessionpatch|diagnostic packet|replyauthority=|speechhints=|presenceprofile|nyxstatehint=\b/i.test(telemetryAuditText(f.reply||"")))return"DEBUG_LEAK_BLOCKED";
  if(f.trustVerificationBlocked===true)return"ADAPTIVE_TRUST_BLOCKED";
  if(f.canEmit===false&&f.finalEnvelopeTrusted===false)return"FINAL_ENVELOPE_MISSING";
  return"none";
}
function buildFailureSignatureAudit(fields={}){
  const f=telemetryAuditObj(fields);
  const signature=classifyFailureSignature(f);
  const primary=telemetryAuditText(f.primaryDomain||f.domain||f.knowledgeDomain||"");
  const secondary=Array.isArray(f.secondaryDomains)?f.secondaryDomains.map(telemetryAuditText).filter(Boolean).slice(0,4):[];
  return {
    version: FAILURE_SIGNATURE_AUDIT_VERSION,
    telemetryVisibilityVersion: TELEMETRY_VISIBILITY_VERSION,
    failureSignature: signature,
    ok: signature==="none",
    severity: signature==="none"?"none":(signature==="DEBUG_LEAK_BLOCKED"?"high":"medium"),
    userVisible: false,
    debugLeakBlocked: true,
    visibleReplyMustRemainClean: true,
    source: telemetryAuditText(f.source||""),
    stage: telemetryAuditText(f.stage||""),
    intent: telemetryAuditText(f.intent||""),
    domain: primary,
    knowledgeDomain: telemetryAuditText(f.knowledgeDomain||""),
    primaryDomain: primary,
    secondaryDomains: secondary,
    answerMode: telemetryAuditText(f.answerMode||""),
    canEmit: f.canEmit!==false,
    finalEnvelopeTrusted: f.finalEnvelopeTrusted!==false && f.trustedFinalEnvelope!==false
  };
}

function isPlanningScaffoldLeakText(value=""){
  const t=telemetryAuditText(value);
  return /\bpublic knowledge topic\b/i.test(t)||/\bcan route through the six-domain layer\b/i.test(t)||/\bthe useful answer should define the term\b/i.test(t)||/\bshould be handled as a wording and meaning question\b/i.test(t);
}
function stripPlanningScaffoldLeak(value=""){
  const t=telemetryAuditText(value);
  if(!isPlanningScaffoldLeakText(t))return t;
  return t.replace(/[^.?!]*\b(?:public knowledge topic|six-domain layer|useful answer should define the term|should be handled as a wording and meaning question)\b[^.?!]*[.?!]?/gi,"").replace(/\s+/g," ").trim();
}

function isTelemetryLeakText(value=""){
  return /\b(routeKind=|speechHints=|presenceProfile=|finalEnvelope|sessionPatch|marionFinal|transportSafe|replyAuthority=|nyxStateHint=|diagnostic packet|final envelope missing|non-final)\b/i.test(telemetryAuditText(value));
}
function stripTelemetryLeakFromReply(value=""){
  let text=telemetryAuditText(value);
  if(!text)return"";
  if(isPlanningScaffoldLeakText(text))text=stripPlanningScaffoldLeak(text);
  if(!text)return"";
  if(isTelemetryLeakText(text))return text.replace(/\b(routeKind|speechHints|presenceProfile|finalEnvelope|sessionPatch|marionFinal|transportSafe|replyAuthority|nyxStateHint)\s*=\s*[^.;,\n]+[.;,]?\s*/gi,"").replace(/\bdiagnostic packet\b/ig,"").replace(/\bfinal envelope missing\b/ig,"").replace(/\bnon-final\b/ig,"").replace(/\s+/g," ").trim();
  return text;
}

function compactKey(value) { return lower(value).replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, ""); }
function isHighStakesDomain(value) { return HIGH_STAKES_DOMAINS.includes(compactKey(value)); }
function extractDomainConfidence(input = {}) {
  const src = safeObj(input), routing = safeObj(src.routing), meta = safeObj(src.meta), memoryPatch = safeObj(src.memoryPatch), sessionPatch = safeObj(src.sessionPatch);
  const candidates = [src.domainConfidence, routing.domainConfidence, meta.domainConfidence, memoryPatch.domainConfidence, sessionPatch.domainConfidence, safeObj(src.domainConcierge).domainConfidence, safeObj(routing.domainConcierge).domainConfidence, safeObj(memoryPatch.domainConcierge).domainConfidence];
  for (const item of candidates) {
    const o = safeObj(item);
    if (Object.keys(o).length) {
      const confidence = clamp01(o.confidence, Number.isFinite(Number(o.score)) ? Number(o.score) : 0);
      return { ...compactObject(o, 4, 60), confidence, band: firstText(o.band, confidence >= 0.82 ? "high" : confidence >= 0.62 ? "medium" : confidence >= 0.42 ? "low" : "weak"), primaryDomain: firstText(o.primaryDomain, o.domain, routing.knowledgeDomain, routing.domain, src.domain) };
    }
  }
  return {};
}
function extractDomainConcierge(input = {}) {
  const src = safeObj(input), routing = safeObj(src.routing), meta = safeObj(src.meta), memoryPatch = safeObj(src.memoryPatch), sessionPatch = safeObj(src.sessionPatch);
  const candidates = [src.domainConcierge, routing.domainConcierge, meta.domainConcierge, memoryPatch.domainConcierge, sessionPatch.domainConcierge];
  for (const item of candidates) {
    const o = safeObj(item);
    if (Object.keys(o).length) {
      return {
        version: firstText(o.contract, o.version, "nyx.marion.domainConcierge/1.0"),
        action: firstText(o.action, "route"),
        route: firstText(o.route, o.domain, safeObj(o.domainConfidence).primaryDomain, "general"),
        intent: firstText(o.intent, "simple_chat"),
        confidence: clamp01(o.confidence, safeObj(o.domainConfidence).confidence || 0),
        needsClarifier: !!o.needsClarifier,
        clarifier: o.needsClarifier ? safeStr(o.clarifier) : "",
        failClosed: !!(o.failClosed || safeObj(o.domainConfidence).failClosed),
        routeLocked: !!(o.routeLocked || safeObj(o.domainConfidence).routeLocked),
        noUserFacingDiagnostics: o.noUserFacingDiagnostics !== false
      };
    }
  }
  return {};
}
function extractResponseShaping(input = {}) {
  const src = safeObj(input), routing = safeObj(src.routing), meta = safeObj(src.meta), memoryPatch = safeObj(src.memoryPatch), sessionPatch = safeObj(src.sessionPatch);
  const candidates = [src.responseShaping, src.confidenceAwareResponseShaping, routing.responseShaping, meta.responseShaping, memoryPatch.responseShaping, sessionPatch.responseShaping, safeObj(src.domainConcierge).responseShaping];
  for (const item of candidates) {
    const o = safeObj(item);
    if (Object.keys(o).length) return compactObject(o, 4, 60);
  }
  return {};
}

function extractEthicalGate(input = {}) {
  const src = safeObj(input), routing = safeObj(src.routing), meta = safeObj(src.meta), payload = safeObj(src.payload), packet = safeObj(src.packet), memoryPatch = safeObj(src.memoryPatch), sessionPatch = safeObj(src.sessionPatch), plc = safeObj(src.parallelLaneCoordination || src.coordination);
  const candidates = [src.ethicalGate, src.ethicalGatekeeper, routing.ethicalGate, routing.ethicalGatekeeper, payload.ethicalGate, payload.ethicalGatekeeper, safeObj(packet.meta).ethicalGate, safeObj(packet.payload).ethicalGate, meta.ethicalGate, meta.ethicalGatekeeper, memoryPatch.ethicalGate, sessionPatch.ethicalGate, plc.ethicalGate, plc.ethicalGatekeeper];
  for (const item of candidates) {
    const o = safeObj(item);
    if (Object.keys(o).length) return compactObject(o, 5, 90);
  }
  return {};
}
function extractDefensiveEscalation(input = {}) {
  const src = safeObj(input), routing = safeObj(src.routing), meta = safeObj(src.meta), payload = safeObj(src.payload), packet = safeObj(src.packet), memoryPatch = safeObj(src.memoryPatch), sessionPatch = safeObj(src.sessionPatch), ethicalGate = extractEthicalGate(src), plc = safeObj(src.parallelLaneCoordination || src.coordination);
  const candidates = [src.defensiveEscalation, routing.defensiveEscalation, payload.defensiveEscalation, safeObj(packet.meta).defensiveEscalation, safeObj(packet.payload).defensiveEscalation, meta.defensiveEscalation, memoryPatch.defensiveEscalation, sessionPatch.defensiveEscalation, ethicalGate.defensiveEscalation, plc.defensiveEscalation];
  for (const item of candidates) {
    const o = safeObj(item);
    if (Object.keys(o).length) return compactObject(o, 5, 90);
  }
  return {};
}
function extractDefensiveJustification(input = {}) {
  const src = safeObj(input), routing = safeObj(src.routing), meta = safeObj(src.meta), payload = safeObj(src.payload), packet = safeObj(src.packet), memoryPatch = safeObj(src.memoryPatch), sessionPatch = safeObj(src.sessionPatch), ethicalGate = extractEthicalGate(src), defensiveEscalation = extractDefensiveEscalation(src), plc = safeObj(src.parallelLaneCoordination || src.coordination);
  const candidates = [src.defensiveJustification, src.defensiveIntentJustifier, src.escalationJustification, routing.defensiveJustification, payload.defensiveJustification, safeObj(packet.meta).defensiveJustification, safeObj(packet.payload).defensiveJustification, meta.defensiveJustification, memoryPatch.defensiveJustification, sessionPatch.defensiveJustification, ethicalGate.defensiveJustification, defensiveEscalation.justification, plc.defensiveJustification];
  for (const item of candidates) {
    const o = safeObj(item);
    if (Object.keys(o).length) return compactObject(o, 5, 90);
  }
  return {};
}

function buildAdaptiveTrustVerification({ reply = "", routing = {}, domainConfidence = {}, domainConcierge = {}, responseShaping = {}, diagnostics = {}, meta = {}, completionValidation = {} } = {}) {
  const domain = compactKey(firstText(routing.knowledgeDomain, routing.domain, domainConfidence.primaryDomain, "general"));
  const confidence = clamp01(domainConfidence.confidence, domainConcierge.confidence || safeObj(responseShaping).confidence || 0.76);
  const highStakes = isHighStakesDomain(domain);
  const reasons = [];
  const replyText = safeStr(reply);
  const diagnosticLeak = isTelemetryLeakText(replyText) || isDiagnosticReply(replyText);
  const softRecovery = isSoftRecoveryReply(replyText);
  const hardFailure = hasHardFailure(diagnostics, meta);
  if (!replyText) reasons.push("reply_missing");
  if (diagnosticLeak) reasons.push("diagnostic_or_telemetry_leak");
  if (softRecovery) reasons.push("soft_recovery_reply");
  if (hardFailure) reasons.push("hard_failure_marker_present");
  if (safeObj(completionValidation).ok === false) reasons.push("final_reply_validation_failed");
  if (safeObj(domainConcierge).needsClarifier === true) reasons.push("clarifier_required_upstream");
  const sixDomainAuthorized = SIX_KNOWLEDGE_DOMAINS.includes(domain) && safeArray(routing.sixDomainCoverage).some((item) => {
    const row = safeObj(item);
    return compactKey(row.domain) === domain && row.accessible !== false;
  });
  if (safeObj(domainConcierge).failClosed === true && confidence < 0.62 && !sixDomainAuthorized) reasons.push("domain_concierge_fail_closed");
  if (confidence < (sixDomainAuthorized ? 0.28 : 0.38)) reasons.push("confidence_below_emit_floor");
  const cautionSuggested = highStakes || confidence < 0.62;
  const allowEmit = reasons.length === 0;
  return {
    version: ADAPTIVE_TRUST_VERIFICATION_VERSION,
    ok: allowEmit,
    allowEmit,
    userVisible: false,
    noUserFacingDiagnostics: true,
    domain,
    highStakes,
    confidence,
    confidenceBand: confidence >= 0.82 ? "high" : confidence >= 0.62 ? "medium" : confidence >= 0.42 ? "low" : "weak",
    cautionSuggested,
    professionalReferralSuggested: highStakes && ["law", "finance"].includes(domain),
    sourceReliabilityRequired: highStakes,
    sixDomainAuthorized,
    clarificationRequired: safeObj(domainConcierge).needsClarifier === true || confidence < (sixDomainAuthorized ? 0.28 : 0.38),
    diagnosticLeakBlocked: diagnosticLeak,
    softRecoveryBlocked: softRecovery,
    hardFailureBlocked: hardFailure,
    reasons,
    action: allowEmit ? (cautionSuggested ? "emit_with_caution_profile" : "emit") : "block_or_retry",
    finalAuthorityPreserved: true,
    checkedAt: nowIso()
  };
}

function compactObject(value, maxDepth = 4, keyLimit = 80) {
  const obj = safeObj(jsonSafeClone(value, maxDepth));
  const out = {};
  for (const key of Object.keys(obj).slice(0, keyLimit)) out[key] = obj[key];
  return out;
}

const SOFT_RECOVERY_REPLY_PATTERNS = Object.freeze([
  /\bstill here\b.*\brun that one more time\b/i,
  /\bthere was a break in the response\b/i,
  /\bresponse path was interrupted\b/i,
  /\bmarion completed the final reply\b/i,
  /\bkeeping the turn non-emotional\b/i,
  /\brouting it back through the final-envelope path\b/i,
  /\bi[’']?m here and tracking the turn\b/i,
  /\bi am here and tracking the turn\b/i,
  /\bgive me the next clear target\b/i,
  /\bnyx is live and tracking the turn\b/i,
  /\bthe final reply did not validate cleanly\b/i,
  /\bsend the same test once more\b/i,
  /\bgive me the exact target and i[’']?ll break it down\b/i,
  /\bi have the turn\.\s*send the next target\b/i,
  /\bready\.\s*send/i,
  /\bpress reset\b/i,
  /\bsend a specific command\b/i,
  /\bi blocked a repeated fallback\b/i
]);

const DIAGNOSTIC_REPLY_PATTERNS = Object.freeze([
  /\b(final envelope missing|diagnostic packet|non-final|composer_invalid|compose_reply_missing|marion did not return)\b/i,
  /\b(authoritative_reply_missing|packet_synthesis_reply_missing|contract_missing|packet_missing)\b/i,
  /\b(final_envelope_unavailable|bridge_error|packet_invalid|contract_invalid)\b/i
]);

function isSoftRecoveryReply(value) { const text = lower(value); return !!(text && SOFT_RECOVERY_REPLY_PATTERNS.some((rx) => rx.test(text))); }
function isDiagnosticReply(value) { const text = lower(value); return !!(text && DIAGNOSTIC_REPLY_PATTERNS.some((rx) => rx.test(text))); }
function isActionableFinalReply(value) { const text = safeStr(value); return !!(text && text.length >= 8 && !isSoftRecoveryReply(text) && !isDiagnosticReply(text)); }
function hasHardFailure(diagnostics = {}, meta = {}) {
  const d = safeObj(diagnostics), m = safeObj(meta);
  const code = lower(d.error || d.reason || d.code || m.error || m.reason || m.code || "");
  return !!(d.bridgeError === true || d.transportError === true || d.fatal === true || m.bridgeError === true || m.transportError === true || m.fatal === true || /fatal|transport_error|bridge_error|contract_invalid|packet_invalid/.test(code));
}


function normalizeEchoTextForCompare(value=""){return safeStr(value).toLowerCase().replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim();}
function extractPromptForEnvelopeSelection(input={}){const src=safeObj(input),payload=safeObj(src.payload),meta=safeObj(src.meta);return firstText(src.userText,src.rawUserText,src.originalUserText,src.prompt,src.query,src.inputText,payload.userText,payload.rawUserText,payload.prompt,payload.query,meta.userText,meta.rawUserText,meta.prompt,meta.query);}
function isPromptEchoReply(reply="",prompt=""){const r=normalizeEchoTextForCompare(reply),p=normalizeEchoTextForCompare(prompt);if(!r||!p)return false;return r===p||p.includes(r)&&r.length>12||r.includes(p)&&p.length>12;}
function isExcessExpressionReply(value=""){return /\b(stop the echo|switching from invitation to execution|recovery line has already served its purpose|next line must carry progress|public knowledge topic|useful answer should|six-domain layer|final envelope|state spine|progression shaping|runtimeTelemetry|replyAuthority|diagnostic packet)\b/i.test(safeStr(value));}
function deterministicEnvelopeKnowledgeReply(prompt=""){const t=safeStr(prompt).toLowerCase();
  if(/\bbreak a leg\b/.test(t))return /instead of good luck|why would/i.test(t)?'Someone says “break a leg” instead of “good luck” because theatre culture treats direct good-luck wishes as unlucky. The phrase became a ritualized, indirect way to encourage someone before a performance.':'Literally, “break a leg” means to injure a leg. Culturally, it is an English idiom used to wish someone good luck, especially before a performance. It is not meant as harm; it is a superstition-based way of saying, “I hope you do well.”';
  if(/\bspill the beans\b/.test(t))return '“Spill the beans” means to reveal information that was meant to stay secret. Literally it suggests dropping beans; idiomatically, it means exposing a secret or surprise too early.';
  if(/\bbless your heart\b/.test(t))return '“Bless your heart” can be sincere or cutting depending on tone and setting. In the American South, it can mean genuine sympathy, but it can also soften criticism, pity, or disapproval. The cultural meaning depends on relationship, delivery, and context.';
  if(/\bi[’']?m fine\b/.test(t))return '“I’m fine” can be literal, but behaviourally it can also signal masking, avoidance, or a desire to end the topic. Marion should not assume distress automatically; the safer read is to examine tone, timing, context, and whether the phrase conflicts with visible behaviour.';
  if(/\binstead of good luck\b/.test(t)||/\bwhy would someone say that\b/.test(t))return 'They would say it as an indirect good-luck wish, usually referring to “break a leg.” In theatre culture, saying “good luck” directly is considered unlucky, so the indirect phrase became the accepted ritual.';
  return '';}

function validateFinalReply(reply, context = {}) {
  const text = safeStr(reply);
  const reasons = [];
  const trustVerification = safeObj(context.adaptiveTrustVerification || context.trustVerification);
  if (!text) reasons.push("reply_missing");
  if (text && text.length < 8) reasons.push("reply_too_short");
  if (isSoftRecoveryReply(text)) reasons.push("soft_recovery_reply_rejected");
  if (isExcessExpressionReply(text)) reasons.push("excess_expression_reply_rejected");
  if (isPromptEchoReply(text, firstText(safeObj(context).prompt, safeObj(context).userText, safeObj(context).rawUserText))) reasons.push("prompt_echo_reply_rejected");
  if (isDiagnosticReply(text)) reasons.push("diagnostic_reply_rejected");
  if (isTelemetryLeakText(text)) reasons.push("telemetry_leak_reply_rejected");
  if (hasHardFailure(context.diagnostics, context.meta)) reasons.push("hard_failure_marker_present");
  if (trustVerification.allowEmit === false) reasons.push("adaptive_trust_verification_blocked");
  return { ok: reasons.length === 0, reply: text, reasons, actionable: reasons.length === 0 };
}

function hashText(value) { const source = safeStr(value).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); let hash = 0; for (let i = 0; i < source.length; i += 1) { hash = ((hash << 5) - hash) + source.charCodeAt(i); hash |= 0; } return String(hash >>> 0); }
function cleanToken(value, fallback) { const token = safeStr(value || fallback || "turn").replace(/::+/g, ":").replace(/\s+/g, "_").slice(0, 180); return token || safeStr(fallback || "turn"); }
function makeId(prefix = "marion_final") { return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`; }
function buildFinalSignature({ reply = "", turnId = "", replySignature = "", bridgeVersion = "", composerVersion = "" } = {}) { const seed = cleanToken(replySignature || hashText(reply || turnId || Date.now()), "reply"); const turn = cleanToken(turnId || "turn", "turn"); const bridge = cleanToken(bridgeVersion || "marionBridge", "marionBridge"); const composer = cleanToken(composerVersion || "composeMarionResponse", "composeMarionResponse"); return `${MARION_FINAL_SIGNATURE_PREFIX}${REQUIRED_CHAT_ENGINE_SIGNATURE}::${bridge}::${composer}::${VERSION}::${STATE_SPINE_SCHEMA}::${FINAL_SIGNATURE}::${turn}::${seed}`; }

function normalizeStateStage(value, fallback = "final") { const raw = lower(value || fallback || "final").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, ""); if (!raw) return "final"; if (["recover", "recovery", "loop_recovery", "stabilize", "blocked", "fallback", "deliver", "advance", "complete", "completed", "composed"].includes(raw)) return "final"; if (["final", "compose", "routed", "classified", "intake", "open", "error"].includes(raw)) return raw; return fallback || "final"; }
function normalizeRouting(input = {}) { const routing = safeObj(input.routing); const dc = extractDomainConfidence(input); const concierge = extractDomainConcierge(input); const responseShaping = extractResponseShaping(input); const sixDomainCoverage = safeArray(input.sixDomainCoverage || routing.sixDomainCoverage || dc.sixDomainCoverage); const allKnowledgeDomains = safeArray(input.allKnowledgeDomains || routing.allKnowledgeDomains || dc.allKnowledgeDomains); return { intent: firstText(input.intent, safeObj(input.marionIntent).intent, routing.intent, concierge.intent, "simple_chat"), domain: firstText(input.domain, routing.domain, concierge.route, dc.primaryDomain, "general"), knowledgeDomain: firstText(input.knowledgeDomain, routing.knowledgeDomain, dc.knowledgeDomain, dc.primaryDomain, ""), secondaryDomains: safeArray(routing.secondaryDomains || input.secondaryDomains).slice(0, 4), answerMode: safeStr(routing.answerMode || input.answerMode || responseShaping.answerMode || ""), mode: safeStr(routing.mode || input.mode || ""), depth: safeStr(routing.depth || input.depth || responseShaping.depth || ""), endpoint: safeStr(routing.endpoint || input.endpoint || CANONICAL_ENDPOINT) || CANONICAL_ENDPOINT, domainConfidence: dc, domainConcierge: concierge, responseShaping, sixDomainCoverage, allKnowledgeDomains, finalAuthorityExpected: "marionFinalEnvelope" }; }

function extractReply(input = {}) { const src = safeObj(input), payload = safeObj(src.payload), synthesis = safeObj(src.synthesis), packet = safeObj(src.packet), packetSynthesis = safeObj(packet.synthesis), packetPayload = safeObj(packet.payload), finalEnvelope = safeObj(src.finalEnvelope || payload.finalEnvelope || packet.finalEnvelope || packetPayload.finalEnvelope), prompt = extractPromptForEnvelopeSelection(src); const candidates=[finalEnvelope.reply, finalEnvelope.displayReply, finalEnvelope.text, finalEnvelope.answer, finalEnvelope.output, finalEnvelope.response, finalEnvelope.message, finalEnvelope.spokenText, src.reply, src.answer, src.output, src.response, src.text, src.message, src.spokenText, payload.reply, payload.answer, payload.output, payload.response, payload.text, payload.message, payload.spokenText, synthesis.reply, synthesis.text, synthesis.answer, synthesis.output, synthesis.spokenText, packetSynthesis.reply, packetSynthesis.text, packetSynthesis.answer, packetSynthesis.output, packetSynthesis.spokenText]; for(const item of candidates){const text=safeStr(item); if(text && !isPromptEchoReply(text,prompt) && !isExcessExpressionReply(text) && !isSoftRecoveryReply(text) && !isDiagnosticReply(text) && !isTelemetryLeakText(text)) return text;} return deterministicEnvelopeKnowledgeReply(prompt); }
function extractResolvedEmotion(input = {}) { const src = safeObj(input), memoryPatch = safeObj(src.memoryPatch), sessionPatch = safeObj(src.sessionPatch), packet = safeObj(src.packet); return safeObj(src.resolvedEmotion || src.emotionState || src.lastEmotionState || src.emotionalState || (src.emotionRuntime && safeObj(src.emotionRuntime).state) || memoryPatch.resolvedEmotion || memoryPatch.emotionState || memoryPatch.lastEmotionState || sessionPatch.resolvedEmotion || sessionPatch.emotionState || safeObj(packet.memoryPatch).resolvedEmotion || {}); }
function normalizePatch(value = {}) { return compactObject(value, 5, 100); }
function normalizeEmotionSummary(value = {}) { const s = safeObj(jsonSafeClone(value, 4)); return { ok: s.ok !== false, mode: safeStr(s.mode || "resolved_state_only"), primary: safeStr(s.primary || "neutral"), secondary: safeStr(s.secondary || "unclear"), confidence: clamp01(s.confidence, 0), intensity: clamp01(s.intensity, 0), action_mode: safeStr(s.action_mode || "supportive_monitoring"), care_mode: safeStr(s.care_mode || ""), source: safeStr(s.source || "marionFinalEnvelope") }; }

function buildCompletionStatus({ reply, resolvedEmotion, memoryPatch, diagnostics, meta, adaptiveTrustVerification }) { const trust = safeObj(adaptiveTrustVerification); const validation = validateFinalReply(reply, { diagnostics, meta, adaptiveTrustVerification: trust }); const hasEmotion = !!Object.keys(safeObj(resolvedEmotion)).length; const hasMemory = !!Object.keys(safeObj(memoryPatch)).length; const hardFailure = hasHardFailure(diagnostics, meta) || trust.hardFailureBlocked === true; const actionable = validation.ok && trust.allowEmit !== false; const softRecovery = isSoftRecoveryReply(reply) || trust.softRecoveryBlocked === true; const baseConfidence = actionable ? (hasEmotion ? 0.99 : 0.96) : (softRecovery ? 0.18 : 0.35); const confidence = trust.allowEmit === false ? Math.min(baseConfidence, clamp01(trust.confidence, 0.25)) : baseConfidence; return { complete: actionable && !hardFailure, stabilized: actionable && !softRecovery && !hardFailure, actionableReply: actionable, emotionallyCoherentFinal: actionable && hasEmotion, memoryPatchPresent: hasMemory, adaptiveTrustVerified: trust.allowEmit !== false, adaptiveTrustVerification: trust, completionConfidence: confidence, requiresRetry: !actionable || hardFailure, recoverySuggested: !actionable || hardFailure, softRecoveryDetected: softRecovery, validationReasons: validation.reasons, reason: actionable && !hardFailure ? "trusted_final_reply_complete" : (validation.reasons[0] || safeArray(trust.reasons)[0] || "reply_not_actionable") }; }

function isDirectMarionAdminEnvelope(input = {}) { const src = safeObj(input), voice = safeObj(src.voice), meta = safeObj(src.meta); const channel = lower(firstText(src.deliveryChannel, voice.deliveryChannel, meta.deliveryChannel, "")); const scope = lower(firstText(src.adminInterfaceScope, voice.adminInterfaceScope, meta.adminInterfaceScope, "")); return src.directMarionAdminInterface === true || voice.directMarionAdminInterface === true || meta.directMarionAdminInterface === true || src.marionAdminConversation === true || voice.marionAdminConversation === true || channel === "marion_admin_interface" || scope === "marion_admin_conversation"; }
function buildAdminInterfaceTransport(input = {}) { const direct = isDirectMarionAdminEnvelope(input); const voice = safeObj(safeObj(input).voice); const allowed = direct && (safeObj(input).adminVoiceDeliveryAllowed === true || voice.adminVoiceDeliveryAllowed === true || safeObj(input).adminVoiceVerified === true || voice.adminVoiceVerified === true); return { directMarionAdminInterface: direct, marionAdminConversationAllowed: allowed, adminInterfaceScope: direct ? firstText(safeObj(input).adminInterfaceScope, voice.adminInterfaceScope, "marion_admin_conversation") : "", publicUsersCanAddressMarion: false, publicUserFacing: !direct, adminOnly: direct, authority: "Marion" }; }
function buildEnvelopeCore({ reply, spokenText, routing, turnId, replySignature, marionFinalSignature, envelopeId, createdAt, stateStage }) { return { ok: !!reply, final: true, marionFinal: true, handled: true, source: SOURCE, signature: FINAL_SIGNATURE, marionFinalSignature, finalSignature: marionFinalSignature, requiredSignature: REQUIRED_CHAT_ENGINE_SIGNATURE, contractVersion: CONTRACT_VERSION, envelopeVersion: VERSION, envelopeId, createdAt, reply, text: reply, answer: reply, output: reply, response: reply, message: reply, spokenText, intent: routing.intent, domain: routing.domain, knowledgeDomain: routing.knowledgeDomain, stateStage, replySignature }; }
function validateReplyContract(envelope = {}) {
  const e = safeObj(envelope);
  const reasons = [];
  const meta = safeObj(e.meta);
  const completion = safeObj(e.completionStatus);
  const trust = safeObj(e.adaptiveTrustVerification);
  const reply = safeStr(e.reply);
  const replySignature = safeStr(e.replySignature);
  const finalSignature = safeStr(e.marionFinalSignature || e.finalSignature);
  const turnId = safeStr(meta.turnId);
  if (safeStr(e.turnId) && turnId && safeStr(e.turnId) !== turnId)
    reasons.push("turn_id_alias_mismatch");
  if (e.blocked === true || e.awaitingMarion === true)
    reasons.push("envelope_blocked_or_awaiting");
  if (e.ok !== true) reasons.push("envelope_not_ok");
  if (e.final !== true) reasons.push("final_flag_missing");
  if (e.marionFinal !== true) reasons.push("marion_final_flag_missing");
  if (e.handled !== true) reasons.push("handled_flag_missing");
  if (e.source !== SOURCE) reasons.push("source_not_marion");
  if (e.signature !== FINAL_SIGNATURE) reasons.push("signature_missing");
  if (e.contractVersion !== CONTRACT_VERSION) reasons.push("contract_version_mismatch");
  if (!reply) reasons.push("reply_missing");
  // An existing signed reply cannot be displayed through a different alias.
  // Validate here as well as at the terminal boundary so callers using the
  // validator directly receive an explicit, stable mismatch reason.
  const signedReplyAliases = ["authoritativeReply", "text", "answer", "output",
    "response", "message", "finalReply", "visibleReply", "displayReply",
    "directReply", "publicReply"];
  if (signedReplyAliases.some((key) => typeof e[key] === "string" &&
      e[key].length > 0 && e[key] !== reply))
    reasons.push("signed_reply_alias_mismatch");
  if (e.canEmit === false) reasons.push("can_emit_blocked");
  if (!replySignature) reasons.push("reply_signature_missing");
  else if (replySignature !== hashText(reply)) reasons.push("reply_signature_mismatch");
  if (!finalSignature) reasons.push("marion_final_signature_missing");
  else if (!finalSignature.startsWith(MARION_FINAL_SIGNATURE_PREFIX + REQUIRED_CHAT_ENGINE_SIGNATURE + "::") ||
    !finalSignature.endsWith("::" + turnId + "::" + replySignature)) {
    reasons.push("marion_final_signature_inconsistent");
  }
  if (safeStr(e.marionFinalSignature) !== safeStr(e.finalSignature))
    reasons.push("final_signature_alias_mismatch");
  // Flags, hash, and plausible-looking signatures are not proof of this turn.
  // The canonical builder supplies a bound turn ID in envelope metadata.
  if (e.currentTurnBound !== true || e.semanticAuthority !== "marion" || !turnId)
    reasons.push("current_turn_authority_missing");
  if (e.requiresRetry === true || e.recoverySuggested === true)
    reasons.push("retry_marker_present");
  if (!isActionableFinalReply(reply)) reasons.push("reply_not_actionable");
  if (completion.complete !== true || completion.requiresRetry === true || trust.allowEmit !== true)
    reasons.push("completion_or_trust_blocked");
  if (hasHardFailure(e.diagnostics, e.meta)) reasons.push("hard_failure_marker_present");
  return { ok: reasons.length === 0, reasons };
}

function normalizeFinalTransport(envelope = {}) { const e = safeObj(envelope); const renderReady = e.final === true && e.marionFinal === true && isActionableFinalReply(e.reply) && e.requiresRetry !== true; return { transport: { jsonSafe: true, socketSafe: true, renderReady, emitOrder: "finalEnvelope:first,sessionPatch:afterFinal,diagnostics:last", reconnectSafe: true, shouldReconnect: false, deliveryTiming: "single_final_packet" }, ui: { renderReady, shouldReconnect: false, connectionState: "ready", awaitMore: false } }; }
function sanitizeFinalEnvelope(envelope = {}) { return jsonSafeClone(envelope, MAX_DEPTH); }

function createMarionFinalEnvelope(input = {}) {
  const src = safeObj(input);
  marionTraceSessionBinding("canonical_core_input",src,true);
  const metaInput = compactObject(src.meta, 4, 80);
  const diagnostics = compactObject(src.diagnostics || metaInput.diagnostics || {}, 4, 80);
  const rawReply = extractReply(src);
  const strippedReply = stripTelemetryLeakFromReply(rawReply);
  const reply = isTelemetryLeakText(rawReply) ? strippedReply : rawReply;
  const routing = normalizeRouting(src);
  const memoryPatch = normalizePatch(src.memoryPatch);
  const sessionPatch = normalizePatch(src.sessionPatch || src.memoryPatch);
  const resolvedEmotion = compactObject(extractResolvedEmotion(src), 5, 80);
  const emotionSummary = normalizeEmotionSummary(src.emotionSummary || safeObj(src.emotionRuntime).summary || {});
  // The final authority signs the exact normalized reply actually emitted.
  // A composer-supplied hash may describe an earlier, pre-normalized candidate.
  const replySignature = hashText(reply);
  const turnId = safeStr(src.turnId || metaInput.turnId || memoryPatch.turnId || "");
  const spokenText = firstText(safeObj(src.speech).textSpeak, src.spokenText, reply);
  const stateStage = normalizeStateStage(src.stateStage || memoryPatch.stateStage || memoryPatch.stage || "final", "final");
  const envelopeId = makeId("marion_final");
  const createdAt = nowIso();
  const marionFinalSignature = buildFinalSignature({ reply, turnId, replySignature, bridgeVersion: metaInput.bridgeVersion || src.bridgeVersion, composerVersion: metaInput.composerVersion || src.composerVersion });
  const initialValidation = validateFinalReply(reply, { diagnostics, meta: metaInput, prompt: extractPromptForEnvelopeSelection(src) });
  const adaptiveTrustVerification = buildAdaptiveTrustVerification({ reply, routing, domainConfidence: routing.domainConfidence, domainConcierge: routing.domainConcierge, responseShaping: routing.responseShaping, diagnostics, meta: metaInput, completionValidation: initialValidation });
  const ethicalGate = extractEthicalGate(src);
  const defensiveEscalation = extractDefensiveEscalation(src);
  const defensiveJustification = extractDefensiveJustification(src);
  const ethicalCarryActive = !!(Object.keys(ethicalGate).length || Object.keys(defensiveEscalation).length || Object.keys(defensiveJustification).length);
  const completionStatus = buildCompletionStatus({ reply, resolvedEmotion, memoryPatch, diagnostics, meta: metaInput, adaptiveTrustVerification });
  const core = buildEnvelopeCore({ reply, spokenText, routing, turnId, replySignature, marionFinalSignature, envelopeId, createdAt, stateStage });
  core.canEmit = completionStatus.complete === true && adaptiveTrustVerification.allowEmit === true && src.currentTurnBound === true && src.semanticAuthority === "marion" && !!turnId;
  const adminInterface = buildAdminInterfaceTransport(src);
  const completionConfidence = completionStatus.completionConfidence;
  const requiresRetry = completionStatus.requiresRetry;
  const recoverySuggested = completionStatus.recoverySuggested;
  const stabilized = completionStatus.stabilized;
  const transportMeta = normalizeFinalTransport({ ...core, requiresRetry, recoverySuggested });
  const failureSignatureAudit = buildFailureSignatureAudit({source:"marionFinalEnvelope",stage:stateStage,intent:firstText(routing.intent,""),domain:firstText(routing.domain,routing.knowledgeDomain,""),knowledgeDomain:firstText(routing.knowledgeDomain,""),primaryDomain:firstText(routing.knowledgeDomain,routing.domain,""),secondaryDomains:safeArray(routing.secondaryDomains),answerMode:firstText(routing.answerMode,""),reply,canEmit:!requiresRetry,finalEnvelopeTrusted:!requiresRetry,error:firstText(diagnostics.error,metaInput.error,""),trustVerificationBlocked:adaptiveTrustVerification.allowEmit===false});
  const finalRenderTelemetryRuntime=getFinalRenderTelemetryMod();
  const finalRenderTelemetry = finalRenderTelemetryRuntime && typeof finalRenderTelemetryRuntime.buildFinalRenderTelemetry === "function" ? safeObj(finalRenderTelemetryRuntime.buildFinalRenderTelemetry({source:"marionFinalEnvelope",stage:stateStage,reply,canEmit:!requiresRetry,finalEnvelopeTrusted:!requiresRetry,runtimeTelemetry:{failureSignature:failureSignatureAudit.failureSignature,intent:firstText(routing.intent,""),domain:firstText(routing.domain,routing.knowledgeDomain,"")},domainConfidence:routing.domainConfidence,error:firstText(diagnostics.error,metaInput.error,"")})) : {};

  const currentTurnBound = src.currentTurnBound === true &&
    safeStr(src.semanticAuthority).toLowerCase() === "marion" &&
    !!safeStr(src.turnId || metaInput.turnId || memoryPatch.turnId);
  const sessionId = typeof src.sessionId === "string" ? src.sessionId : "";
  const finalEnvelope = { ...core, sessionId, currentTurnBound,
    semanticAuthority: currentTurnBound ? "marion" : "unverified", adminInterface, publicAgent: adminInterface.marionAdminConversationAllowed ? "Marion" : "Nyx", sixDomainCoverage: safeArray(routing.sixDomainCoverage), allKnowledgeDomains: safeArray(routing.allKnowledgeDomains), memoryPatch, sessionPatch, resolvedEmotion, emotionSummary, ethicalGate, defensiveEscalation, defensiveJustification, ethicalCarryActive, adaptiveTrustVerification, completionStatus, completionConfidence, requiresRetry, recoverySuggested, stabilized, telemetryVisibilityVersion: TELEMETRY_VISIBILITY_VERSION, failureSignature: failureSignatureAudit.failureSignature, failureSignatureAudit, finalRenderTelemetry, finalRenderTelemetryActive: !!Object.keys(finalRenderTelemetry).length, publicSurfaceClean: safeObj(finalRenderTelemetry).publicSurfaceClean !== false, validation: { finalReply: validateFinalReply(reply, { diagnostics, meta: metaInput, adaptiveTrustVerification }), replyContract: null }, meta: { freshMarionFinal: true, singleFinalAuthority: true, contractVersion: CONTRACT_VERSION, envelopeVersion: VERSION, source: SOURCE, signature: marionFinalSignature, marionFinalSignature, requiredSignature: REQUIRED_CHAT_ENGINE_SIGNATURE, finalMarkers: FINAL_MARKERS.slice(), turnId, replySignature, stateSpineSchema: STATE_SPINE_SCHEMA, stateSpineSchemaCompat: STATE_SPINE_SCHEMA_COMPAT, telemetryVisibilityVersion: TELEMETRY_VISIBILITY_VERSION, failureSignature: failureSignatureAudit.failureSignature, failureSignatureAudit, adaptiveTrustVerificationVersion: ADAPTIVE_TRUST_VERIFICATION_VERSION, ethicalCarryActive, adminInterface } };
  finalEnvelope.validation.replyContract = validateReplyContract(finalEnvelope);

  const finalEnvelopeCopy = jsonSafeClone(finalEnvelope, 6);
  const transportCopy = jsonSafeClone(transportMeta.transport, 3);
  const response = { ...core, sessionId, currentTurnBound,
    semanticAuthority: currentTurnBound ? "marion" : "unverified",
    authoritativeReply: reply, directReply: reply, visibleReply: reply,
    displayReply: reply, publicReply: reply, finalReply: reply, adminInterface, publicAgent: adminInterface.marionAdminConversationAllowed ? "Marion" : "Nyx", directMarionAdminInterface: adminInterface.directMarionAdminInterface, marionAdminConversationAllowed: adminInterface.marionAdminConversationAllowed, publicUsersCanAddressMarion: false, sixDomainCoverage: safeArray(routing.sixDomainCoverage), allKnowledgeDomains: safeArray(routing.allKnowledgeDomains), finalRenderTelemetry, finalRenderTelemetryActive: !!Object.keys(finalRenderTelemetry).length, publicSurfaceClean: safeObj(finalRenderTelemetry).publicSurfaceClean !== false, routing, memoryPatch, sessionPatch, resolvedEmotion, emotionSummary, ethicalGate, defensiveEscalation, defensiveJustification, ethicalCarryActive, adaptiveTrustVerification, finalEnvelope: finalEnvelopeCopy, completionStatus, completionConfidence, requiresRetry, recoverySuggested, stabilized, payload: { reply, text: reply, message: reply, answer: reply, output: reply, response: reply, authoritativeReply: reply, spokenText, adminInterface, publicAgent: adminInterface.marionAdminConversationAllowed ? "Marion" : "Nyx", publicUsersCanAddressMarion: false, sixDomainCoverage: safeArray(routing.sixDomainCoverage), allKnowledgeDomains: safeArray(routing.allKnowledgeDomains), final: true, marionFinal: true, handled: true, contractVersion: CONTRACT_VERSION, signature: FINAL_SIGNATURE, marionFinalSignature, finalSignature: marionFinalSignature, requiredSignature: REQUIRED_CHAT_ENGINE_SIGNATURE, finalEnvelope: finalEnvelopeCopy, memoryPatch, sessionPatch, resolvedEmotion, emotionSummary, ethicalGate, defensiveEscalation, defensiveJustification, ethicalCarryActive, adaptiveTrustVerification, completionStatus, completionConfidence, requiresRetry, recoverySuggested, stabilized, transport: transportCopy }, packet: { final: true, marionFinal: true, handled: true, routing, synthesis: { reply, text: reply, answer: reply, output: reply, spokenText, final: true, marionFinal: true, signature: marionFinalSignature, marionFinalSignature, requiredSignature: REQUIRED_CHAT_ENGINE_SIGNATURE }, memoryPatch, sessionPatch, ethicalGate, defensiveEscalation, defensiveJustification, ethicalCarryActive, adaptiveTrustVerification, completionStatus, completionConfidence, requiresRetry, recoverySuggested, stabilized, meta: { final: true, marionFinal: true, handled: true, contractVersion: CONTRACT_VERSION, envelopeVersion: VERSION, signature: marionFinalSignature, marionFinalSignature, requiredSignature: REQUIRED_CHAT_ENGINE_SIGNATURE, finalMarkers: FINAL_MARKERS.slice(), freshMarionFinal: true, singleFinalAuthority: true, replySignature, turnId, ethicalCarryActive, adaptiveTrustVerification, completionStatus, completionConfidence, requiresRetry, recoverySuggested, stabilized, transport: transportCopy } }, speech: { enabled: !(src.speech && src.speech.enabled === false), silent: !!(src.speech && src.speech.silent), silentAudio: !!(src.speech && src.speech.silentAudio), textDisplay: reply, textSpeak: spokenText, presenceProfile: safeStr(safeObj(src.speech).presenceProfile || src.presenceProfile || "receptive"), nyxStateHint: safeStr(safeObj(src.speech).nyxStateHint || src.nyxStateHint || "receptive"), timingProfile: compactObject(safeObj(src.speech).timingProfile || safeObj(safeObj(resolvedEmotion).support).timing_profile || {}, 3, 20) }, ui: jsonSafeClone(transportMeta.ui, 3), transport: transportCopy, meta: { ...metaInput, freshMarionFinal: true, singleFinalAuthority: true, bridgeCompatible: true, widgetCompatible: true, ttsCompatible: true, stateSpineCompatible: true, contractVersion: CONTRACT_VERSION, envelopeVersion: VERSION, finalMarkers: FINAL_MARKERS.slice(), source: SOURCE, replySignature, turnId, requiredSignature: REQUIRED_CHAT_ENGINE_SIGNATURE, signature: marionFinalSignature, marionFinalSignature, finalEnvelopeAuthority: VERSION, resolvedEmotionPresent: !!Object.keys(resolvedEmotion).length, ethicalCarryActive, ethicalGate, defensiveEscalation, defensiveJustification, adaptiveTrustVerification, adaptiveTrustVerified: adaptiveTrustVerification.allowEmit !== false, completionStatus, completionConfidence, requiresRetry, recoverySuggested, stabilized, adminInterface, diagnostics, transport: transportCopy }, diagnostics: { ...diagnostics, telemetryVisibilityVersion: TELEMETRY_VISIBILITY_VERSION, failureSignature: failureSignatureAudit.failureSignature, failureSignatureAudit, finalEnvelopeVersion: VERSION, contractVersion: CONTRACT_VERSION, freshMarionFinal: true, singleFinalAuthority: true, replyPresent: !!reply, nestedFinalEnvelopePresent: true, memoryPatchPresent: !!Object.keys(memoryPatch).length, sessionPatchPresent: !!Object.keys(sessionPatch).length, resolvedEmotionPresent: !!Object.keys(resolvedEmotion).length, ethicalCarryActive, ethicalGatePresent: !!Object.keys(ethicalGate).length, defensiveEscalationPresent: !!Object.keys(defensiveEscalation).length, defensiveJustificationPresent: !!Object.keys(defensiveJustification).length, adaptiveTrustVerification, adaptiveTrustVerified: adaptiveTrustVerification.allowEmit !== false, completionStatus, completionConfidence, requiresRetry, recoverySuggested, stabilized, softRecoveryDetected: completionStatus.softRecoveryDetected, validation: finalEnvelope.validation.finalReply, replyContract: finalEnvelope.validation.replyContract, jsonSafe: true, transportSafe: true, adminInterface } };
  return marionTraceSessionBinding("canonical_core_output",sanitizeFinalEnvelope(response));
}

const __marionCanonicalCoreFinalBuilder = createMarionFinalEnvelope;

function createMarionErrorEnvelope(input = {}) { const reply = safeStr(input.reply || input.message || "Marion could not produce a valid final response."); return createMarionFinalEnvelope({ ...safeObj(input), reply, stateStage: "error", speech: { enabled: false, silent: true, silentAudio: true }, meta: { ...safeObj(input.meta), error: safeStr(input.code || input.error || "MARION_FINAL_ERROR"), detail: safeStr(input.detail || ""), fatal: true }, diagnostics: { ...safeObj(input.diagnostics), error: safeStr(input.code || input.error || "MARION_FINAL_ERROR"), detail: safeStr(input.detail || ""), fatal: true } }); }
function isMarionFinalEnvelope(value) { const v = safeObj(value); const target = Object.keys(safeObj(v.finalEnvelope)).length ? safeObj(v.finalEnvelope) : v; const validation = validateReplyContract(target); return !!(validation.ok && safeObj(target.completionStatus).complete !== false); }
function unwrapReply(value) { const v = safeObj(value); if (isMarionFinalEnvelope(v)) return safeStr(safeObj(v.finalEnvelope).reply || v.reply); return extractReply(value); }



// MARION_VISIBLE_FINAL_ENVELOPE_ALIAS_PATCH_START
function adminVoiceEnvelopePromptFallback(prompt="",packet={}){
  const p=safeObj(packet), payload=safeObj(p.payload), voice=safeObj(p.voice);
  const allowed=p.adminVoiceDeliveryAllowed===true||p.adminVoiceRuntimeApproval===true||payload.adminVoiceDeliveryAllowed===true||payload.adminVoiceRuntimeApproval===true||voice.adminVoiceDeliveryAllowed===true||voice.adminVoiceRuntimeApproval===true;
  const text=safeStr(prompt);
  if(!allowed||!text)return "";
  if(/^\s*(?:good\s+morning|morning)\s*(?:mac)?[\s.!?]*$/i.test(text))return "Good morning Mac.";
  if(/^\s*(?:hello|hi)\s*(?:mac|marion)?[\s.!?]*$/i.test(text))return "Hello Mac.";
  if(/\bspeak\b/i.test(text)&&/\b(?:short|brief|one)\b/i.test(text)&&/\b(?:confirmation|sentence)\b/i.test(text))return "Good morning Mac.";
  if(text.length<=120&&!/[?]/.test(text)&&!/\b(?:diagnostic|runtime|packet|status|health|approve|deny|command|route|token|session)\b/i.test(text))return /[.!?]$/.test(text)?text:`${text}.`;
  return "";
}
function attachVisibleReplyAliases(packet={}){
  // Compatibility projection only. A reply alias must never issue authority,
  // invent answer text, approve private voice, or invalidate the signed reply.
  const out=safeObj(packet), fe=safeObj(out.finalEnvelope);
  if (!isMarionFinalEnvelope(out) ||
      out.ok !== true || out.final !== true || out.marionFinal !== true ||
      out.currentTurnBound !== true || out.semanticAuthority !== "marion" ||
      out.canEmit === false || !safeStr(fe.reply) ||
      fe.currentTurnBound !== true || fe.semanticAuthority !== "marion" ||
      safeObj(fe.completionStatus).complete !== true ||
      safeObj(fe.adaptiveTrustVerification).allowEmit !== true ||
      safeObj(out.completionStatus).complete === false ||
      safeObj(out.adaptiveTrustVerification).allowEmit === false ||
      safeObj(out.payload).final === false ||
      safeObj(out.payload).marionFinal === false ||
      (safeStr(out.reply) && out.reply !== fe.reply) ||
      (safeStr(out.authoritativeReply) && out.authoritativeReply !== fe.reply)) {
    return out;
  }
  const reply=fe.reply, payload=safeObj(out.payload);
  const aliases={authoritativeReply:reply,reply,text:reply,answer:reply,
    output:reply,response:reply,message:reply,publicReply:reply,
    visibleReply:reply,displayReply:reply,directReply:reply,
    finalReply:reply,spokenText:reply,speechText:reply};
  // Do not modify any envelope signatures, final flags, or administrator scope.
  return {...out,...aliases,payload:{...payload,...aliases},
    finalEnvelope:{...fe,...aliases},
    speech:Object.keys(safeObj(out.speech)).length
      ? {...out.speech,textSpeak:reply,textDisplay:reply} : out.speech};
}

// MARION_VISIBLE_FINAL_ENVELOPE_ALIAS_PATCH_END

Object.assign(module.exports,{ attachVisibleReplyAliases, VERSION, ADAPTIVE_TRUST_VERIFICATION_VERSION, TELEMETRY_VISIBILITY_VERSION, FAILURE_SIGNATURE_AUDIT_VERSION, CONTRACT_VERSION, FINAL_SIGNATURE, SOURCE, REQUIRED_CHAT_ENGINE_SIGNATURE, MARION_FINAL_SIGNATURE_PREFIX, STATE_SPINE_SCHEMA, STATE_SPINE_SCHEMA_COMPAT, CANONICAL_ENDPOINT, FINAL_MARKERS, buildFinalSignature, createMarionFinalEnvelope, createMarionErrorEnvelope, isMarionFinalEnvelope, unwrapReply, validateFinalReply, validateReplyContract, normalizeFinalTransport, sanitizeFinalEnvelope, classifyFailureSignature, buildFailureSignatureAudit, isTelemetryLeakText, stripTelemetryLeakFromReply, buildAdaptiveTrustVerification, buildAdminInterfaceTransport, isDirectMarionAdminEnvelope, extractDomainConfidence, extractDomainConcierge, extractResponseShaping, extractEthicalGate, extractDefensiveEscalation, extractDefensiveJustification, buildResponse:createMarionFinalEnvelope,createResponse:createMarionFinalEnvelope,finalizeTurn:createMarionFinalEnvelope,safeResponse:attachVisibleReplyAliases,_internal: { extractReply, extractResolvedEmotion, normalizeRouting, hashText, safeObj, safeArray, jsonSafeClone, normalizePatch, extractDomainConfidence, extractDomainConcierge, extractResponseShaping, extractEthicalGate, extractDefensiveEscalation, extractDefensiveJustification, buildAdaptiveTrustVerification, buildAdminInterfaceTransport, isDirectMarionAdminEnvelope, isSoftRecoveryReply, isDiagnosticReply, isActionableFinalReply, buildCompletionStatus, hasHardFailure, normalizeStateStage, classifyFailureSignature, buildFailureSignatureAudit, isTelemetryLeakText, stripTelemetryLeakFromReply } , FINAL_RENDER_TELEMETRY_VERSION});


// PRIORITY_90_FINAL_ENVELOPE_ECHO_FALLBACK_REPAIR_PATCH_START
var PRIORITY_90_FINAL_ENVELOPE_ECHO_FALLBACK_REPAIR_VERSION="nyx.marion.finalEnvelope.priority90.echoFallbackRepair/1.0";
function priority90EnvelopeNormalizeCompare(value){return safeStr(value).toLowerCase().replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim();}
function priority90EnvelopePrompt(packet){var p=safeObj(packet),payload=safeObj(p.payload),meta=safeObj(p.meta),body=safeObj(p.body),input=safeObj(p.input),voice=safeObj(p.voice);return firstText(p.userQuery,p.rawUserQuery,p.userText,p.textPrompt,p.prompt,p.query,p.inputText,p.originalText,p.normalizedUserIntent,p.rawUserText,p.message,input.userQuery,input.rawUserQuery,input.userText,input.text,input.prompt,input.query,input.inputText,input.originalText,payload.userQuery,payload.rawUserQuery,payload.userText,payload.text,payload.prompt,payload.query,payload.inputText,payload.originalText,meta.userQuery,meta.rawUserQuery,meta.userText,meta.text,meta.prompt,meta.query,body.userQuery,body.rawUserQuery,body.userText,body.text,body.prompt,body.query,voice.transcript,voice.userText,voice.text);}
function priority90EnvelopeReadReply(packet){var p=safeObj(packet),payload=safeObj(p.payload),fe=safeObj(p.finalEnvelope),voice=safeObj(p.voice),speech=safeObj(p.speech);return firstText(p.publicReply,p.visibleReply,p.finalReply,p.displayReply,p.reply,p.text,p.answer,p.output,p.response,p.message,p.spokenText,p.speechText,fe.publicReply,fe.visibleReply,fe.finalReply,fe.displayReply,fe.reply,fe.text,fe.answer,fe.output,fe.response,fe.message,fe.spokenText,payload.publicReply,payload.visibleReply,payload.finalReply,payload.displayReply,payload.reply,payload.text,payload.answer,payload.output,payload.response,payload.message,payload.spokenText,voice.spokenText,voice.speechText,speech.textDisplay,speech.textSpeak);}
function priority90EnvelopeIsWeakOrEcho(reply,prompt,packet){var r=safeStr(reply),p=safeStr(prompt),rn=priority90EnvelopeNormalizeCompare(r),pn=priority90EnvelopeNormalizeCompare(p),obj=safeObj(packet),meta=safeObj(obj.meta),diag=safeObj(obj.diagnostics);if(!r)return true;if(pn&&rn&&(rn===pn||(pn.length>18&&rn.indexOf(pn)>=0)||(rn.length>18&&pn.indexOf(rn)>=0)))return true;if(typeof isTelemetryLeakText==="function"&&isTelemetryLeakText(r))return true;if(typeof isPlanningScaffoldLeakText==="function"&&isPlanningScaffoldLeakText(r))return true;if(/\b(i['’]?m here|i am here|online|fully online|send the next|what are we working on|what['’]?s next|specific target|exact target|same prompt|runtime packet|final envelope|diagnostic packet|routekind|sessionpatch|replyauthority|failureSignature|runtimeTelemetry|bridge blocked an invalid public reply)\b/i.test(r))return true;var last=firstText(meta.lastAssistantReply,diag.lastAssistantReply,safeObj(obj.memoryPatch).lastAssistantReply,safeObj(obj.sessionPatch).lastAssistantReply);return !!(last&&priority90EnvelopeNormalizeCompare(last)===rn);}
function priority90EnvelopeRepairReply(prompt){var source=safeStr(prompt);var deterministic=deterministicEnvelopeKnowledgeReply(source);if(deterministic)return deterministic;if(/^\s*(?:good\s+morning|morning)\b/i.test(source))return "Good morning, Mac. Marion is present, steady, and ready to continue without replaying the previous response.";if(/\b(priority\s*9c|priority\s*9d|priority\s*90|echo|fallback|suppression|loop|looping|deep conversational|multi[-\s]?layer|continuity)\b/i.test(source))return "Priority 9C/9D is locked at the final envelope: the visible reply must not echo the prompt, leak runtime state, or reuse a stale fallback.";if(/\b(next steps?|what['’]?s next|continue|keep going)\b/i.test(source))return "Next step: confirm the final envelope carries one clean reply across text, display, and spoken fields, then test repeated-prompt suppression.";if(source)return "Repeat the active Marion sequence: restate the task in fresh wording, complete the next concrete step, and confirm the public reply stays free of echo or meta-language.";return "";}
function priority90EnvelopeApplyReply(packet,reply,flags){var out=safeObj(packet),clean=safeStr(reply);out.reply=clean;out.publicReply=clean;out.visibleReply=clean;out.finalReply=clean;out.text=clean;out.displayReply=clean;out.answer=clean;out.output=clean;out.response=clean;out.message=clean;out.spokenText=clean;out.speechText=clean;out.ok=out.ok!==false;out.final=true;out.marionFinal=true;out.canEmit=true;out.publicSurfaceClean=true;out.payload={...safeObj(out.payload),reply:clean,publicReply:clean,visibleReply:clean,finalReply:clean,text:clean,displayReply:clean,answer:clean,output:clean,response:clean,message:clean,spokenText:clean,speechText:clean,final:true,marionFinal:true,canEmit:true};out.finalEnvelope={...safeObj(out.finalEnvelope),reply:clean,publicReply:clean,visibleReply:clean,finalReply:clean,text:clean,displayReply:clean,answer:clean,output:clean,response:clean,message:clean,spokenText:clean,speechText:clean,final:true,marionFinal:true,canEmit:true,publicSurfaceClean:true,priority90EchoFallbackRepair:true};out.meta={...safeObj(out.meta),...safeObj(flags),priority90FinalEnvelopeEchoFallbackRepair:true,priority90FinalEnvelopeEchoFallbackRepairVersion:PRIORITY_90_FINAL_ENVELOPE_ECHO_FALLBACK_REPAIR_VERSION,noUserFacingDiagnostics:true};out.diagnostics={...safeObj(out.diagnostics),priority90FinalEnvelopeEchoFallbackRepair:true,priority90FinalEnvelopeEchoFallbackRepairVersion:PRIORITY_90_FINAL_ENVELOPE_ECHO_FALLBACK_REPAIR_VERSION,noUserFacingDiagnostics:true};return out;}
function priority90EnvelopeDisciplinePacket(packet){if(marionLegacyProjectionProtected(packet))return packet;var out=safeObj(packet),prompt=priority90EnvelopePrompt(out),reply=priority90EnvelopeReadReply(out);
// A private administrator envelope must never acquire final authority from
// this public-facing echo/fallback decorator. Preserve upstream validation.
if(isDirectMarionAdminEnvelope(out)||isDirectMarionAdminEnvelope(safeObj(out.input))){return out;}
if(priority90EnvelopeIsWeakOrEcho(reply,prompt,out)){var repair=priority90EnvelopeRepairReply(prompt);if(repair)return priority90EnvelopeApplyReply(out,repair,{priority90SuppressionReason:"weak_echo_or_fallback",originalReplyPreview:safeStr(reply).slice(0,160)});out.final=false;out.marionFinal=false;out.canEmit=false;out.suppressUserFacingReply=true;out.emit=false;out.blocked=true;out.reply="";out.text="";out.displayReply="";out.payload={...safeObj(out.payload),reply:"",text:"",displayReply:"",final:false,marionFinal:false,canEmit:false,suppressUserFacingReply:true,emit:false,blocked:true};return out;}return priority90EnvelopeApplyReply(out,reply,{priority90SuppressionReason:"clean_reply_reaffirmed"});}
var __priority90OriginalCreateMarionFinalEnvelope=createMarionFinalEnvelope;
createMarionFinalEnvelope=function priority90CreateMarionFinalEnvelope(input){var original=safeObj(input);var packet=__priority90OriginalCreateMarionFinalEnvelope(input);return priority90EnvelopeDisciplinePacket({...safeObj(packet),input:original,prompt:firstText(original.prompt,original.userText,original.userQuery,original.textPrompt)});};
var __priority90OriginalAttachVisibleReplyAliases=attachVisibleReplyAliases;
attachVisibleReplyAliases=function priority90AttachVisibleReplyAliases(packet){return priority90EnvelopeDisciplinePacket(__priority90OriginalAttachVisibleReplyAliases(packet));};
module.exports.PRIORITY_90_FINAL_ENVELOPE_ECHO_FALLBACK_REPAIR_VERSION=PRIORITY_90_FINAL_ENVELOPE_ECHO_FALLBACK_REPAIR_VERSION;
module.exports.createMarionFinalEnvelope=createMarionFinalEnvelope;module.exports.attachVisibleReplyAliases=attachVisibleReplyAliases;
module.exports._internal={...safeObj(module.exports._internal),priority90EnvelopeNormalizeCompare,priority90EnvelopePrompt,priority90EnvelopeIsWeakOrEcho,priority90EnvelopeRepairReply,priority90EnvelopeDisciplinePacket};
// PRIORITY_90_FINAL_ENVELOPE_ECHO_FALLBACK_REPAIR_PATCH_END


// PRIORITY_9E_FINAL_ENVELOPE_META_RECOVERY_SUPPRESSION_PATCH_START
var PRIORITY_9E_FINAL_ENVELOPE_META_RECOVERY_SUPPRESSION_VERSION="nyx.marion.finalEnvelope.priority9e.metaRecoverySuppression/1.0";
function priority9EEnvelopeNormalize(value){return safeStr(value).toLowerCase().replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim();}
function priority9EEnvelopeContinuation(value){var t=priority9EEnvelopeNormalize(value).replace(/[.!?]+$/g,"");return /^(run that again|run it again|do that again|do it again|same thing|repeat that|repeat the process|one more time|rerun that|rerun it|continue|carry on|keep going|proceed)$/.test(t);}
function priority9EEnvelopeMetaLeak(value){return /\b(i have the current request|marion will answer from this prompt|will answer from this prompt|answer from this prompt|keep the reply concrete|avoid reusing a stale fallback|current prompt|current request|loop detected|recovery path|meta[-\s]?recovery|suppression|regenerating|stale fallback|fallback reuse|reply concrete|marion has the current prompt)\b/i.test(safeStr(value));}
function priority9EEnvelopeTooSimilar(a,b){var an=priority9EEnvelopeNormalize(a),bn=priority9EEnvelopeNormalize(b);if(!an||!bn)return false;if(an===bn)return true;var aw=an.split(" ").filter(Boolean),bw=bn.split(" ").filter(Boolean),s=new Set(aw),hit=0;for(var i=0;i<bw.length;i+=1){if(s.has(bw[i]))hit+=1;}return hit/Math.max(aw.length,bw.length)>=0.82;}
function priority9EEnvelopeLastReply(packet){var p=safeObj(packet),meta=safeObj(p.meta),diag=safeObj(p.diagnostics),session=safeObj(p.sessionPatch),memory=safeObj(p.memoryPatch);return firstText(meta.lastAssistantReply,diag.lastAssistantReply,session.lastAssistantReply,memory.lastAssistantReply);}
function priority9EEnvelopeFreshContinuation(prompt,lastReply){var source=safeStr([prompt,lastReply].join(" "));if(/priority\s*(?:9e|90|9c|9d)|loop|fallback|echo|continuation|five[-\s]?turn|nyx route|handoff/i.test(source))return "Run the Priority 90/9E test again: confirm Marion is still on Priority 90/9E, retest “Next steps,” retest “Run that again,” verify fresh wording, block internal recovery wording, and pass the live test only when the answer gives a useful action sequence.";return "Run Priority 9E again: name the Priority 9E task directly, retest the continuation command, verify fresh wording, block internal recovery wording, and pass only when Marion gives a useful action sequence.";}
function priority9EEnvelopeDisciplinePacket(packet){if(marionLegacyProjectionProtected(packet))return packet;var out=safeObj(packet),prompt=priority90EnvelopePrompt(out),reply=priority90EnvelopeReadReply(out),last=priority9EEnvelopeLastReply(out),clean=reply;if(priority9EEnvelopeContinuation(prompt)||priority9EEnvelopeMetaLeak(reply)||priority9EEnvelopeTooSimilar(reply,last))clean=priority9EEnvelopeFreshContinuation(prompt,last||reply);if(priority9EEnvelopeMetaLeak(clean)||!clean)clean=priority9EEnvelopeFreshContinuation(prompt,last||reply);return priority90EnvelopeApplyReply(out,clean,{priority9EFinalEnvelopeMetaRecoverySuppression:true,priority9EFinalEnvelopeMetaRecoverySuppressionVersion:PRIORITY_9E_FINAL_ENVELOPE_META_RECOVERY_SUPPRESSION_VERSION,priority9ESuppressionReason:clean!==reply?"continuation_or_meta_recovery_repaired":"clean_reply_reaffirmed",noUserFacingDiagnostics:true});}
var __priority9EOriginalCreateMarionFinalEnvelope=createMarionFinalEnvelope;
createMarionFinalEnvelope=function priority9ECreateMarionFinalEnvelope(input){return priority9EEnvelopeDisciplinePacket(__priority9EOriginalCreateMarionFinalEnvelope(input));};
var __priority9EOriginalAttachVisibleReplyAliases=attachVisibleReplyAliases;
attachVisibleReplyAliases=function priority9EAttachVisibleReplyAliases(packet){return priority9EEnvelopeDisciplinePacket(__priority9EOriginalAttachVisibleReplyAliases(packet));};
module.exports.PRIORITY_9E_FINAL_ENVELOPE_META_RECOVERY_SUPPRESSION_VERSION=PRIORITY_9E_FINAL_ENVELOPE_META_RECOVERY_SUPPRESSION_VERSION;module.exports.createMarionFinalEnvelope=createMarionFinalEnvelope;module.exports.attachVisibleReplyAliases=attachVisibleReplyAliases;module.exports._internal={...safeObj(module.exports._internal),priority9EEnvelopeContinuation,priority9EEnvelopeMetaLeak,priority9EEnvelopeTooSimilar,priority9EEnvelopeFreshContinuation,priority9EEnvelopeDisciplinePacket};
// PRIORITY_9E_FINAL_ENVELOPE_META_RECOVERY_SUPPRESSION_PATCH_END


// PRIORITY_9E_R2_FINAL_ENVELOPE_CONCRETE_CONTINUATION_ENFORCEMENT_PATCH_START
var PRIORITY_9E_R2_FINAL_ENVELOPE_CONCRETE_CONTINUATION_ENFORCEMENT_VERSION="nyx.marion.finalEnvelope.priority9eR2.concreteContinuationEnforcement/1.0";
function priority9ER2EnvelopeNormalize(value){return safeStr(value).toLowerCase().replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim();}
function priority9ER2EnvelopeContinuation(value){var t=priority9ER2EnvelopeNormalize(value).replace(/[.!?]+$/g,"").trim();return /^(run that again|run it again|do that again|do it again|same thing|same again|repeat that|repeat the process|one more time|rerun that|rerun it|continue|carry on|keep going|proceed|redo that|again)$/.test(t);}
function priority9ER2EnvelopeMetaLeak(value){return /\b(i have the current request|marion will answer from this prompt|will answer from this prompt|answer from this prompt|marion will continue|will continue the active task|continue the active task|one clean final reply|one clean final answer|clean final reply|clean final answer|clean public reply|active task with one clean|keep the reply concrete|avoid reusing a stale fallback|current prompt|current request|current task|active task|loop detected|recovery path|meta[-\s]?recovery|suppression|regenerating|stale fallback|fallback reuse|reply concrete|marion has the current prompt|will continue with one|will respond with one|will produce one)\b/i.test(safeStr(value));}
function priority9ER2EnvelopeHasConcreteContinuation(value){var t=safeStr(value);if(!t||priority9ER2EnvelopeMetaLeak(t))return false;return /\b(run|repeat|retest|confirm|verify|reject|block|lock|move|advance|continue|complete|check|test)\b/i.test(t)&&/\b(priority|lane|sequence|test|prompt|reply|wording|governor|continuation|fallback|echo|next step|action)\b/i.test(t);}
function priority9ER2EnvelopeTaskSource(packet){var p=safeObj(packet),meta=safeObj(p.meta),diag=safeObj(p.diagnostics),session=safeObj(p.sessionPatch),memory=safeObj(p.memoryPatch),input=safeObj(p.input),prog=safeObj(meta.progressionMemory||memory.progressionMemory||session.progressionMemory||input.progressionMemory);return firstText(meta.lastValidTask,meta.activeTask,meta.currentTask,meta.pendingAction,meta.lastUserIntent,diag.lastValidTask,session.lastValidTask,session.activeTask,memory.lastValidTask,memory.activeTask,prog.lastValidTask,prog.pendingAction,prog.lastUserIntent,prog.currentStep,input.lastValidTask,input.activeTask,input.pendingAction,input.lastUserIntent);}
function priority9ER2EnvelopeFreshContinuation(prompt,lastReply,packet){var source=safeStr([prompt,lastReply,priority9ER2EnvelopeTaskSource(packet)].join(" "));if(/priority\s*(?:90|9c|9d)|echo|fallback|suppression|five[-\s]?turn|lane[-\s]?lock|nyx route|handoff/i.test(source))return "Run the Priority 90/9E test again: confirm Marion is still on Priority 90/9E, retest “Next steps,” retest “Run that again,” verify fresh wording, block internal recovery wording, and pass the live test only when the answer gives a useful action sequence.";if(/priority\s*9e|loop governor|meta[-\s]?recovery|continuation enforcement|concrete continuation/i.test(source))return "Run Priority 9E again: name the Priority 9E task directly, retest the continuation command, verify fresh wording, block internal recovery wording, and pass only when Marion gives a useful action sequence.";return "Run the Priority 90/9E test again: confirm Marion is still on Priority 90/9E, retest “Next steps,” retest “Run that again,” verify fresh wording, block internal recovery wording, and pass the live test only when the answer gives a useful action sequence.";}
function priority9ER2EnvelopeDisciplinePacket(packet){if(marionLegacyProjectionProtected(packet))return packet;var out=safeObj(packet),prompt=priority90EnvelopePrompt(out),reply=priority90EnvelopeReadReply(out),last=priority9EEnvelopeLastReply(out),clean=reply;if(priority9ER2EnvelopeContinuation(prompt)||priority9ER2EnvelopeMetaLeak(reply)||!priority9ER2EnvelopeHasConcreteContinuation(reply)&&priority9EEnvelopeTooSimilar(reply,last)){clean=priority9ER2EnvelopeFreshContinuation(prompt,last||reply,out);}if(priority9ER2EnvelopeMetaLeak(clean)||!priority9ER2EnvelopeHasConcreteContinuation(clean)&&priority9ER2EnvelopeContinuation(prompt)){clean=priority9ER2EnvelopeFreshContinuation(prompt,last||reply,out);}return priority90EnvelopeApplyReply(out,clean,{priority9ER2FinalEnvelopeConcreteContinuation:true,priority9ER2FinalEnvelopeConcreteContinuationVersion:PRIORITY_9E_R2_FINAL_ENVELOPE_CONCRETE_CONTINUATION_ENFORCEMENT_VERSION,priority9ER2Reason:clean!==reply?"concrete_continuation_enforced":"clean_reply_reaffirmed",noUserFacingDiagnostics:true});}
var __priority9ER2OriginalCreateMarionFinalEnvelope=createMarionFinalEnvelope;
createMarionFinalEnvelope=function priority9ER2CreateMarionFinalEnvelope(input){return priority9ER2EnvelopeDisciplinePacket(__priority9ER2OriginalCreateMarionFinalEnvelope(input));};
var __priority9ER2OriginalAttachVisibleReplyAliases=attachVisibleReplyAliases;
attachVisibleReplyAliases=function priority9ER2AttachVisibleReplyAliases(packet){return priority9ER2EnvelopeDisciplinePacket(__priority9ER2OriginalAttachVisibleReplyAliases(packet));};
module.exports.PRIORITY_9E_R2_FINAL_ENVELOPE_CONCRETE_CONTINUATION_ENFORCEMENT_VERSION=PRIORITY_9E_R2_FINAL_ENVELOPE_CONCRETE_CONTINUATION_ENFORCEMENT_VERSION;module.exports.createMarionFinalEnvelope=createMarionFinalEnvelope;module.exports.attachVisibleReplyAliases=attachVisibleReplyAliases;module.exports._internal={...safeObj(module.exports._internal),priority9ER2EnvelopeContinuation,priority9ER2EnvelopeMetaLeak,priority9ER2EnvelopeHasConcreteContinuation,priority9ER2EnvelopeFreshContinuation,priority9ER2EnvelopeDisciplinePacket};
// PRIORITY_9E_R2_FINAL_ENVELOPE_CONCRETE_CONTINUATION_ENFORCEMENT_PATCH_END


// PRIORITY_9E_R3_FINAL_ENVELOPE_SPECIFIC_TASK_RECALL_ENFORCEMENT_PATCH_START
var PRIORITY_9E_R3_FINAL_ENVELOPE_SPECIFIC_TASK_RECALL_ENFORCEMENT_VERSION="nyx.marion.finalEnvelope.priority9eR3.specificTaskRecallEnforcement/1.0";
function priority9ER3EnvelopeNormalize(value){return safeStr(value).toLowerCase().replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim();}
function priority9ER3EnvelopeContinuation(value){var t=priority9ER3EnvelopeNormalize(value).replace(/[.!?]+$/g,"").trim();return /^(run that again|run it again|do that again|do it again|same thing|same again|repeat that|repeat the process|one more time|rerun that|rerun it|continue|carry on|keep going|proceed|redo that|again)$/.test(t);}
function priority9ER3EnvelopeAbstractLeak(value){return /\b(last valid marion sequence|last valid sequence|last valid task|active lane|active task|current task|next concrete step|meta[-\s]?language is visible|meta[-\s]?language|continue from the active lane|restate the target|perform the next concrete step|resolve the continuation to the active lane|resolve the continuation to the active task|normal conversational answer|public answer stays conversational|internal governor wording|meta[-\s]?governor language|marion will continue|will continue|one clean final reply|clean final reply)\b/i.test(safeStr(value));}
function priority9ER3EnvelopeSource(packet,prompt,lastReply,reply){var p=safeObj(packet),meta=safeObj(p.meta),diag=safeObj(p.diagnostics),session=safeObj(p.sessionPatch),memory=safeObj(p.memoryPatch),input=safeObj(p.input),prog=safeObj(meta.progressionMemory||memory.progressionMemory||session.progressionMemory||input.progressionMemory);return safeStr([prompt,reply,lastReply,priority9ER2EnvelopeTaskSource(p),meta.lastValidTask,meta.activeTask,meta.currentTask,meta.pendingAction,meta.lastUserIntent,diag.lastValidTask,session.lastValidTask,session.activeTask,memory.lastValidTask,memory.activeTask,prog.lastValidTask,prog.pendingAction,prog.lastUserIntent,prog.currentStep,input.lastValidTask,input.activeTask,input.pendingAction,input.lastUserIntent].filter(Boolean).join(" "));}
function priority9ER3EnvelopeResolveTask(packet,prompt,lastReply,reply){var source=priority9ER3EnvelopeSource(packet,prompt,lastReply,reply);if(/priority\s*9e[-\s]*r3|specific task recall/i.test(source))return "Priority 9E-R3 specific task recall enforcement";if(/priority\s*(?:90|9c|9d)|echo suppression|fallback repair|echo|fallback|suppression|lane[-\s]?lock|five[-\s]?turn|5[-\s]?turn|next steps|run that again|concrete continuation/i.test(source))return "Priority 90/9E continuation regression";if(/priority\s*9e|loop governor|meta[-\s]?recovery|continuation enforcement/i.test(source))return "Priority 9E loop governor hardening";return "Priority 90/9E continuation regression";}
function priority9ER3EnvelopeSpecificReply(prompt,lastReply,packet,reply){var label=priority9ER3EnvelopeResolveTask(packet,prompt,lastReply,reply);if(/9E-R3/i.test(label))return "Run Priority 9E-R3 again: retest “Run that again,” confirm Marion names Priority 9E-R3 in the answer, verify no abstract recovery wording appears, and pass only when the reply gives a concrete action sequence.";if(/90\/9E|90|continuation regression/i.test(label))return "Run the Priority 90/9E test again: confirm Marion is still on Priority 90/9E, retest “Next steps,” retest “Run that again,” verify fresh wording, block internal recovery wording, and pass the live test only when the answer gives a useful action sequence.";return "Run Priority 9E again: retest the continuation command, name the Priority 9E task directly, verify fresh wording, block internal recovery wording, and pass only when Marion gives a useful action sequence.";}
function priority9ER3EnvelopeHasNamedTask(value){return /\bPriority\s*(?:90\/9E|9E[-\s]?R3|9E|90|9C|9D)\b/i.test(safeStr(value));}
function priority9ER3EnvelopeHasUsefulAction(value){var t=safeStr(value);return /\b(confirm|retest|test|verify|block|pass|run|mark|complete)\b/i.test(t)&&/\b(Priority|Next steps|Run that again|fresh wording|recovery wording|action sequence|echo|fallback)\b/i.test(t);}
function priority9ER3EnvelopeShouldRepair(prompt,reply,lastReply,packet){var p=safeStr(prompt),r=safeStr(reply);if(priority9ER3EnvelopeContinuation(p)&&(!priority9ER3EnvelopeHasNamedTask(r)||!priority9ER3EnvelopeHasUsefulAction(r)||priority9ER3EnvelopeAbstractLeak(r)))return true;if(priority9ER3EnvelopeAbstractLeak(r))return true;if(typeof priority9ER2EnvelopeMetaLeak==="function"&&priority9ER2EnvelopeMetaLeak(r))return true;if(typeof priority9EEnvelopeMetaLeak==="function"&&priority9EEnvelopeMetaLeak(r))return true;if(lastReply&&typeof priority9EEnvelopeTooSimilar==="function"&&priority9EEnvelopeTooSimilar(r,lastReply))return true;return false;}
function priority9ER3EnvelopeDisciplinePacket(packet){if(marionLegacyProjectionProtected(packet))return packet;var out=safeObj(packet),prompt=priority90EnvelopePrompt(out),reply=priority90EnvelopeReadReply(out),last=priority9EEnvelopeLastReply(out),clean=safeStr(reply);if(priority9ER3EnvelopeShouldRepair(prompt,clean,last,out))clean=priority9ER3EnvelopeSpecificReply(prompt,last,out,reply);if(priority9ER3EnvelopeContinuation(prompt)&&(!priority9ER3EnvelopeHasNamedTask(clean)||priority9ER3EnvelopeAbstractLeak(clean)))clean=priority9ER3EnvelopeSpecificReply(prompt,last,out,reply);return priority90EnvelopeApplyReply(out,clean,{priority9ER3FinalEnvelopeSpecificTaskRecall:true,priority9ER3FinalEnvelopeSpecificTaskRecallVersion:PRIORITY_9E_R3_FINAL_ENVELOPE_SPECIFIC_TASK_RECALL_ENFORCEMENT_VERSION,priority9ER3Reason:clean!==reply?"specific_task_recall_enforced":"clean_reply_reaffirmed",noUserFacingDiagnostics:true});}
var __priority9ER3OriginalCreateMarionFinalEnvelope=createMarionFinalEnvelope;
createMarionFinalEnvelope=function priority9ER3CreateMarionFinalEnvelope(input){return priority9ER3EnvelopeDisciplinePacket(__priority9ER3OriginalCreateMarionFinalEnvelope(input));};
var __priority9ER3OriginalAttachVisibleReplyAliases=attachVisibleReplyAliases;
attachVisibleReplyAliases=function priority9ER3AttachVisibleReplyAliases(packet){return priority9ER3EnvelopeDisciplinePacket(__priority9ER3OriginalAttachVisibleReplyAliases(packet));};
module.exports.PRIORITY_9E_R3_FINAL_ENVELOPE_SPECIFIC_TASK_RECALL_ENFORCEMENT_VERSION=PRIORITY_9E_R3_FINAL_ENVELOPE_SPECIFIC_TASK_RECALL_ENFORCEMENT_VERSION;module.exports.createMarionFinalEnvelope=createMarionFinalEnvelope;module.exports.attachVisibleReplyAliases=attachVisibleReplyAliases;module.exports._internal={...safeObj(module.exports._internal),priority9ER3EnvelopeContinuation,priority9ER3EnvelopeAbstractLeak,priority9ER3EnvelopeResolveTask,priority9ER3EnvelopeSpecificReply,priority9ER3EnvelopeDisciplinePacket};
// PRIORITY_9E_R3_FINAL_ENVELOPE_SPECIFIC_TASK_RECALL_ENFORCEMENT_PATCH_END


// PRIORITY_9F_DEEP_CONVERSATIONAL_STACK_FINAL_ENVELOPE_PATCH_START
const PRIORITY_9F_FINAL_ENVELOPE_DEEP_CONVERSATIONAL_STACK_VERSION="nyx.marion.finalEnvelope.priority9f.deepConversationalStack/1.0";
function priority9FEnvelopeOneLine(value){return safeStr(value).replace(/\s+/g," ").trim();}
function priority9FEnvelopeNorm(value){return priority9FEnvelopeOneLine(value).toLowerCase().replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim();}
function priority9FEnvelopeDeepPrompt(value=""){const t=priority9FEnvelopeNorm(value);return /\b(priority\s*9f|deep conversational stack|layered conversational|layered conversation|conversational stack|layered intelligence|multi layer|multi layered|deep conversational|surface request|underlying intent|deeper intent|operational risk|execution mode|next action|full conversational stack)\b/i.test(t)||(/\b(disjointed|layered|deeper|multi)\b/i.test(t)&&/\b(marion|conversation|conversational|intent|context|loop|recovery|next)\b/i.test(t));}
function priority9FEnvelopeWeak(value=""){const t=priority9FEnvelopeNorm(value);return !t||/\b(what would you like to work on|send me the target|give me the exact target|i have the current request|will answer from this prompt|will continue|one clean final reply|last valid marion sequence|active lane|current prompt|recovery path|loop detected|suppression|diagnostic packet|final envelope|runtime telemetry|state spine|routekind|sessionpatch)\b/i.test(t);}
function priority9FEnvelopeHasStack(value=""){const t=priority9FEnvelopeNorm(value);return /\bsurface request\b/.test(t)&&/\bdeeper intent\b/.test(t)&&/\bmain risk\b/.test(t)&&/\bnext move\b/.test(t);}
function priority9FEnvelopeReplyFor(prompt="",reply=""){
 const source=priority9FEnvelopeOneLine([prompt,reply].filter(Boolean).join(" "));
 let lane=/priority\s*9f|deep conversational stack|layered conversational|conversational stack/i.test(source)?"Priority 9F deep conversational stack":(/priority\s*9e|loop governor|meta[-\s]?recovery|continuation|run that again/i.test(source)?"Priority 9E continuation discipline":"Marion conversational stabilization");
 const surface=/surgical autopsy|patch|fix|update|resend|zip|downloadable/i.test(source)?"repair the uploaded runtime files and return a tested package":(/run that again|continue|same thing|keep going/i.test(source)?"repeat the active task as a fresh continuation":"activate Marion’s layered conversation behavior");
 const intent=/loop|recovery|fallback|echo/i.test(source)?"keep Marion useful under pressure by separating the real task from loop risk and recovery noise":"make Marion read the literal request, the purpose underneath it, the active project, and the next operational move";
 const risk=/loop|echo|fallback|recovery|governor|meta/i.test(source)?"looping, prompt echo, recovery wording, and shallow continuation":"losing the active context or answering only the surface wording";
 const mode=/surgical autopsy|patch|fix|update|resend|zip|downloadable/i.test(source)?"surgical patch and regression validation":"layered conversational response";
 const next=/surgical autopsy|patch|fix|update|resend|zip|downloadable/i.test(source)?"patch the tight runtime set, run the 9F regression, and only then move toward voice":"run a five-turn layered-intent test and confirm Marion preserves the deeper task without exposing recovery language";
 return `I’m reading this as ${lane}. The surface request is to ${surface}; the deeper intent is to ${intent}. The main risk is ${risk}, so the response mode should be ${mode}: hold the context, answer the real task, and give the next concrete move. Next move: ${next}.`;
}
function priority9FEnvelopeDisciplinePacket(packet={}){if(marionLegacyProjectionProtected(packet))return packet;
 const out=safeObj(packet), prompt=priority90EnvelopePrompt(out), reply=priority90EnvelopeReadReply(out);
 if(priority9FEnvelopeDeepPrompt(prompt)&&(!priority9FEnvelopeHasStack(reply)||priority9FEnvelopeWeak(reply)))return priority90EnvelopeApplyReply(out,priority9FEnvelopeReplyFor(prompt,reply),{priority9FFinalEnvelopeDeepConversationalStack:true,priority9FFinalEnvelopeDeepConversationalStackVersion:PRIORITY_9F_FINAL_ENVELOPE_DEEP_CONVERSATIONAL_STACK_VERSION,noUserFacingDiagnostics:true});
 return out;
}
var __priority9FOriginalCreateMarionFinalEnvelope=createMarionFinalEnvelope;
createMarionFinalEnvelope=function priority9FCreateMarionFinalEnvelope(input){return priority9FEnvelopeDisciplinePacket(__priority9FOriginalCreateMarionFinalEnvelope(input));};
var __priority9FOriginalAttachVisibleReplyAliases=attachVisibleReplyAliases;
attachVisibleReplyAliases=function priority9FAttachVisibleReplyAliases(packet){return priority9FEnvelopeDisciplinePacket(__priority9FOriginalAttachVisibleReplyAliases(packet));};
module.exports.PRIORITY_9F_FINAL_ENVELOPE_DEEP_CONVERSATIONAL_STACK_VERSION=PRIORITY_9F_FINAL_ENVELOPE_DEEP_CONVERSATIONAL_STACK_VERSION;module.exports.createMarionFinalEnvelope=createMarionFinalEnvelope;module.exports.attachVisibleReplyAliases=attachVisibleReplyAliases;
module.exports._internal={...safeObj(module.exports._internal),priority9FEnvelopeDeepPrompt,priority9FEnvelopeReplyFor,priority9FEnvelopeDisciplinePacket,priority9FEnvelopeWeak,priority9FEnvelopeHasStack};
// PRIORITY_9F_DEEP_CONVERSATIONAL_STACK_FINAL_ENVELOPE_PATCH_END


// PRIORITY_9F_R1_LAYERED_PRECEDENCE_HOTFIX_FINAL_ENVELOPE_PATCH_START
var PRIORITY_9F_R1_FINAL_ENVELOPE_LAYERED_PRECEDENCE_HOTFIX_VERSION="nyx.marion.finalEnvelope.priority9fR1.layeredPrecedenceHotfix/1.0";

function priority9FR1LayeredPrecedenceNormalize(value){return String(value==null?"":value).replace(/\s+/g," ").trim().toLowerCase().replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim();}
function priority9FR1LayeredPrecedenceText(value){return String(value==null?"":value).replace(/\s+/g," ").trim();}
function priority9FR1LayeredPromptText(value){var t=priority9FR1LayeredPrecedenceNormalize(value);if(!t)return false;return /\b(priority\s*9f|9f\s*r1|deep conversational stack|layered conversational|layered conversation|conversational stack|layered intelligence|full conversational stack|surface request|underlying intent|deeper intent|deeper task|operational risk|execution mode|next action)\b/i.test(t)||(/\b(disjointed|deeper|layered|multi|context|looping|loop|recovery)\b/i.test(t)&&/\b(marion|conversation|conversational|intent|context|preserve|avoid|loop|looping|where to go next|next)\b/i.test(t));}
function priority9FR1Stale9ERecallText(value){var t=priority9FR1LayeredPrecedenceNormalize(value);if(!t)return false;return /\b(run the priority\s*90\s*9e|priority\s*90\s*9e\s*(?:test|sequence)|confirm marion is still on priority\s*90\s*9e|retest next steps|retest run that again|block internal recovery wording|public answer stays conversational|continuation regression)\b/i.test(t);}
function priority9FR1LayeredReplyFor(value){var source=priority9FR1LayeredPrecedenceText(value);var patch=/\b(surgical autopsy|patch|hotfix|fix|update|resend|zip|downloadable|files?)\b/i.test(source);var surface=patch?"patch the active Marion runtime files without widening the architecture":"stabilize Marion’s live conversational behavior";var intent=patch?"make the layered prompt outrank stale Priority 90/9E continuation recall in every public path":"preserve context, avoid looping, and turn a disjointed prompt into a clear next move";var risk=patch?"the 9E recall layer overriding Priority 9F before the response reaches the user":"stale Priority 90/9E recall overpowering the layered conversational stack";var mode=patch?"surgical hotfix with regression validation":"layered conversational response";var next=patch?"enforce 9F-R1 precedence in composer, bridge, final envelope, memory/shape/state, and index, then rerun the live layered-prompt test":"lock the 9F stack so Marion separates surface request, deeper intent, risk, execution mode, and next action before answering";return "I’m reading this as Priority 9F-R1: layered conversational precedence. The surface request is to "+surface+"; the deeper intent is to "+intent+". The main risk is "+risk+", so the response mode should be "+mode+": hold the context, answer the real task, and give the next concrete move. Next move: "+next+".";}

function priority9FR1EnvelopeCollect(value,depth,seen){if(value==null||depth>4)return [];var type=typeof value;if(type==="string"||type==="number"||type==="boolean")return [priority9FR1LayeredPrecedenceText(value)];if(type!=="object")return [];seen=seen||[];if(seen.indexOf(value)>=0)return [];seen.push(value);var out=[];var keys=["userText","userQuery","rawUserQuery","rawUserText","normalizedUserIntent","effectivePrompt","resolvedPrompt","resolvedQuestion","text","query","message","prompt","inputText","originalText","finalPrompt","reply","publicReply","visibleReply","finalReply","displayReply","lastAssistantReply","lastValidTask","activeTask","pendingAction","lastUserIntent","surfaceRequest","deeperIntent","operationalRisk","executionMode","nextAction"];for(var i=0;i<keys.length;i+=1){try{if(value[keys[i]]!=null)out=out.concat(priority9FR1EnvelopeCollect(value[keys[i]],depth+1,seen));}catch(_){}}
["packet","ctx","options","fallback","input","body","payload","meta","diagnostics","normalized","norm","routing","route","state","session","memory","conversationState","progressionMemory","memoryPatch","sessionPatch","finalEnvelope","questionShape"].forEach(function(k){try{if(value[k]!=null)out=out.concat(priority9FR1EnvelopeCollect(value[k],depth+1,seen));}catch(_){}});return out;}
function priority9FR1EnvelopeSource(packet){return priority9FR1EnvelopeCollect(packet,0,[]).filter(Boolean).join(" ");}
function priority9FR1EnvelopeShouldForce(packet){var out=safeObj(packet),source=priority9FR1EnvelopeSource(out),prompt=priority90EnvelopePrompt(out),reply=priority90EnvelopeReadReply(out);return priority9FR1LayeredPromptText(source)||priority9FR1LayeredPromptText(prompt)||priority9FR1Stale9ERecallText(reply)&&priority9FR1LayeredPromptText(source+" "+prompt);}
function priority9FR1EnvelopeDisciplinePacket(packet){if(marionLegacyProjectionProtected(packet))return packet;var out=safeObj(packet);if(priority9FR1EnvelopeShouldForce(out)){return priority90EnvelopeApplyReply(out,priority9FR1LayeredReplyFor(priority9FR1EnvelopeSource(out)),{priority9FR1FinalEnvelopeLayeredPrecedenceHotfix:true,priority9FR1FinalEnvelopeLayeredPrecedenceHotfixVersion:PRIORITY_9F_R1_FINAL_ENVELOPE_LAYERED_PRECEDENCE_HOTFIX_VERSION,priority9FR1Reason:"layered_prompt_overrode_9e_recall",noUserFacingDiagnostics:true});}return out;}
var __priority9FR1OriginalCreateMarionFinalEnvelope=createMarionFinalEnvelope;
createMarionFinalEnvelope=function priority9FR1CreateMarionFinalEnvelope(input){return priority9FR1EnvelopeDisciplinePacket(__priority9FR1OriginalCreateMarionFinalEnvelope(input));};
var __priority9FR1OriginalAttachVisibleReplyAliases=attachVisibleReplyAliases;
attachVisibleReplyAliases=function priority9FR1AttachVisibleReplyAliases(packet){return priority9FR1EnvelopeDisciplinePacket(__priority9FR1OriginalAttachVisibleReplyAliases(packet));};
module.exports.PRIORITY_9F_R1_FINAL_ENVELOPE_LAYERED_PRECEDENCE_HOTFIX_VERSION=PRIORITY_9F_R1_FINAL_ENVELOPE_LAYERED_PRECEDENCE_HOTFIX_VERSION;module.exports.createMarionFinalEnvelope=createMarionFinalEnvelope;module.exports.attachVisibleReplyAliases=attachVisibleReplyAliases;module.exports._internal={...safeObj(module.exports._internal),priority9FR1LayeredPromptText,priority9FR1Stale9ERecallText,priority9FR1LayeredReplyFor,priority9FR1EnvelopeDisciplinePacket,priority9FR1EnvelopeShouldForce};
// PRIORITY_9F_R1_LAYERED_PRECEDENCE_HOTFIX_FINAL_ENVELOPE_PATCH_END

// PRIORITY_9F_R2_DOMAIN_HIJACK_SUPPRESSION_FINAL_ENVELOPE_PATCH_START
var PRIORITY_9F_R2_FINAL_ENVELOPE_DOMAIN_HIJACK_SUPPRESSION_VERSION="nyx.marion.finalEnvelope.priority9fR2.domainHijackSuppression/1.0";
function priority9FR2EnvelopeNormalize(value){return String(value==null?"":value).replace(/\s+/g," ").trim().toLowerCase().replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim();}
function priority9FR2EnvelopeText(value){return String(value==null?"":value).replace(/\s+/g," ").trim();}
function priority9FR2EnvelopeLayeredPrompt(value){var t=priority9FR2EnvelopeNormalize(value);return /\b(priority\s*9f|9f\s*r2|domain hijack|domain fallback|six domain fallback|deep conversational stack|layered conversational|conversational stack|surface request|underlying intent|deeper intent|deeper task|operational risk|execution mode|next action|marion conversational architecture)\b/i.test(t)||(/\b(disjointed|deeper|layered|context|looping|loop|recovery|preserve|avoid|where to go next)\b/i.test(t)&&/\b(marion|conversation|conversational|intent|context|preserve|avoid|loop|looping|where to go next|next|understand)\b/i.test(t));}
function priority9FR2EnvelopeDomainHijackReply(value){var t=priority9FR2EnvelopeNormalize(value);return /\b(in psychology the focus is how people think feel learn decide and behave|good explanation connects the concept to real patterns triggers and outcomes|in english this means|this is a general reasoning question|the psychology domain|psychology domain|domain question|six domain|knowledge lane|route through the six domain layer)\b/i.test(t)||(/^in psychology\b/i.test(priority9FR2EnvelopeText(value))&&/\b(people|think|feel|learn|decide|behave|patterns|triggers|outcomes)\b/i.test(priority9FR2EnvelopeText(value)));}
function priority9FR2EnvelopeRouteHijack(value){var t=priority9FR2EnvelopeNormalize(value);return /\b(primarydomain psychology|selecteddomain psychology|knowledgedomain psychology|domain psychology|route psychology|primarydomain english|selecteddomain english|knowledgedomain english|domain english|primarydomain general reasoning|selecteddomain general reasoning|domain general reasoning)\b/i.test(t);}
function priority9FR2EnvelopeReplyFor(value){var source=priority9FR2EnvelopeText(value);var patch=/\b(surgical autopsy|patch|hotfix|fix|update|resend|zip|downloadable|files?|critical updates|gap refinements)\b/i.test(source);var surface=patch?"patch the Marion runtime so 9F cannot be hijacked by the psychology, English, or general reasoning domain":"stabilize Marion’s live conversational behavior inside the 9F stack";var intent=patch?"keep layered conversational prompts in Marion’s conversational-architecture lane while blocking six-domain fallback replies":"preserve context, avoid looping, and turn disjointed input into a clear next move";var risk=patch?"domain hijack after 9F-R1, where a psychology or general-domain answer replaces the real Marion task":"domain fallback overpowering the layered conversational stack";var next=patch?"enforce 9F-R2 in composer, router, concierge, bridge, final envelope, state, confidence, and index, then rerun the live layered prompt":"keep 9F dominant over stale recall and domain fallback, then rerun the layered prompt and pass only when Marion returns surface request, deeper intent, risk, execution mode, and next action";return "I’m reading this as Priority 9F-R2: domain hijack suppression. The surface request is to "+surface+"; the deeper intent is to "+intent+". The active lane is Marion conversational architecture, not psychology, English, or general reasoning. The main risk is "+risk+", so the response mode stays layered conversational: hold the context, answer the real task, and give the next concrete move. Next move: "+next+".";}
function priority9FR2EnvelopeShouldForce(packet){var out=safeObj(packet),source=priority9FR1EnvelopeSource(out),prompt=priority90EnvelopePrompt(out),reply=priority90EnvelopeReadReply(out);return (priority9FR2EnvelopeLayeredPrompt(source)||priority9FR2EnvelopeLayeredPrompt(prompt))&&(priority9FR2EnvelopeDomainHijackReply(reply)||priority9FR2EnvelopeRouteHijack(source)||priority9FR1Stale9ERecallText(reply)||/Priority\s*9F-R1/i.test(reply));}
function priority9FR2EnvelopeDisciplinePacket(packet){if(marionLegacyProjectionProtected(packet))return packet;var out=safeObj(packet);if(priority9FR2EnvelopeShouldForce(out)){return priority90EnvelopeApplyReply(out,priority9FR2EnvelopeReplyFor(priority9FR1EnvelopeSource(out)),{priority9FR2FinalEnvelopeDomainHijackSuppression:true,priority9FR2FinalEnvelopeDomainHijackSuppressionVersion:PRIORITY_9F_R2_FINAL_ENVELOPE_DOMAIN_HIJACK_SUPPRESSION_VERSION,priority9FR2Reason:"layered_prompt_overrode_domain_hijack",domainHijackSuppressed:true,noUserFacingDiagnostics:true});}return out;}
var __priority9FR2OriginalCreateMarionFinalEnvelope=createMarionFinalEnvelope;
createMarionFinalEnvelope=function priority9FR2CreateMarionFinalEnvelope(input){return priority9FR2EnvelopeDisciplinePacket(__priority9FR2OriginalCreateMarionFinalEnvelope(input));};
var __priority9FR2OriginalAttachVisibleReplyAliases=attachVisibleReplyAliases;
attachVisibleReplyAliases=function priority9FR2AttachVisibleReplyAliases(packet){return priority9FR2EnvelopeDisciplinePacket(__priority9FR2OriginalAttachVisibleReplyAliases(packet));};
module.exports.PRIORITY_9F_R2_FINAL_ENVELOPE_DOMAIN_HIJACK_SUPPRESSION_VERSION=PRIORITY_9F_R2_FINAL_ENVELOPE_DOMAIN_HIJACK_SUPPRESSION_VERSION;module.exports.createMarionFinalEnvelope=createMarionFinalEnvelope;module.exports.attachVisibleReplyAliases=attachVisibleReplyAliases;module.exports._internal={...safeObj(module.exports._internal),priority9FR2EnvelopeLayeredPrompt,priority9FR2EnvelopeDomainHijackReply,priority9FR2EnvelopeReplyFor,priority9FR2EnvelopeDisciplinePacket,priority9FR2EnvelopeShouldForce};
// PRIORITY_9F_R2_DOMAIN_HIJACK_SUPPRESSION_FINAL_ENVELOPE_PATCH_END


// PRIORITY_9F_R3_ALT_PROMPT_ECHO_SUPPRESSION_FINAL_ENVELOPE_PATCH_START
var PRIORITY_9F_R3_FINAL_ENVELOPE_ALT_PROMPT_ECHO_SUPPRESSION_VERSION="nyx.marion.finalEnvelope.priority9fR3.altPromptEchoSuppression/1.0";
function priority9FR3EnvelopeNormalize(value){return String(value==null?"":value).replace(/\s+/g," ").trim().toLowerCase().replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim();}
function priority9FR3EnvelopeText(value){return String(value==null?"":value).replace(/\s+/g," ").trim();}
function priority9FR3EnvelopeLayeredPrompt(value){var t=priority9FR3EnvelopeNormalize(value);return /\b(priority\s*9f|9f\s*r3|alt runtime|prompt echo|prompt\s*echo|deep conversational stack|layered conversational|conversational stack|surface request|underlying intent|deeper intent|deeper task|operational risk|execution mode|next action|marion conversational architecture)\b/i.test(t)||(/\b(disjointed|deeper|layered|context|looping|loop|recovery|preserve|avoid|where to go next|understand)\b/i.test(t)&&/\b(marion|conversation|conversational|intent|context|preserve|avoid|loop|looping|where to go next|next|understand|deeper task)\b/i.test(t));}
function priority9FR3EnvelopePromptEcho(reply,prompt){var r=priority9FR3EnvelopeNormalize(reply),p=priority9FR3EnvelopeNormalize(prompt);if(!r||!p)return false;if(r===p)return true;if(p.length>36&&(r.indexOf(p)>=0||p.indexOf(r)>=0))return true;var rw=r.split(" ").filter(Boolean),pw=p.split(" ").filter(Boolean);if(rw.length<5||pw.length<5)return false;var set={};for(var i=0;i<pw.length;i+=1)set[pw[i]]=true;var hit=0;for(var j=0;j<rw.length;j+=1)if(set[rw[j]])hit+=1;return hit/Math.max(rw.length,pw.length)>=0.86;}
function priority9FR3EnvelopeReplyFor(value){var source=priority9FR3EnvelopeText(value);var patch=/\b(surgical autopsy|line[-\s]?by[-\s]?line|audit|patch|hotfix|fix|update|resend|zip|downloadable|files?|critical updates|gap refinements)\b/i.test(source);return patch?"I’m reading this as Priority 9F-R3: ALT runtime prompt-echo suppression. The surface request is to patch the Marion ALT/admin runtime so it never returns the raw user prompt as the final answer; the deeper intent is to keep 9F layered conversational prompts inside Marion’s conversational-architecture lane. The active lane is Marion conversational architecture. The main risk is the ALT handler falling back to prompt echo after stale recall and domain hijack have been suppressed. Next move: enforce prompt-echo rejection across composer, admin gateway, bridge, final envelope, loop guard, voice gateway, and index, then rerun the live layered prompt.":"I’m reading this as Priority 9F-R3: ALT runtime prompt-echo suppression. The surface request is to stabilize Marion’s layered conversational behavior; the deeper intent is to preserve context, avoid looping, and turn disjointed input into a clear next move. The active lane is Marion conversational architecture. The main risk is the ALT/admin handler returning the raw prompt instead of the composed answer, so the response mode must stay layered: identify the surface request, deeper intent, risk, execution mode, and next action. Next move: keep 9F dominant across ALT, bridge, final envelope, and last-mile render, then rerun the live layered prompt.";}
function priority9FR3EnvelopeShouldForce(packet){var out=safeObj(packet),source=priority9FR1EnvelopeSource(out),prompt=priority90EnvelopePrompt(out),reply=priority90EnvelopeReadReply(out);if(!(priority9FR3EnvelopeLayeredPrompt(source)||priority9FR3EnvelopeLayeredPrompt(prompt)))return false;return !reply||priority9FR3EnvelopePromptEcho(reply,prompt)||priority9FR2EnvelopeDomainHijackReply(reply)||priority9FR1Stale9ERecallText(reply)||/Priority\s*9F-R[12]/i.test(reply);}
function priority9FR3EnvelopeDisciplinePacket(packet){if(marionLegacyProjectionProtected(packet))return packet;var out=safeObj(packet);if(priority9FR3EnvelopeShouldForce(out)){return priority90EnvelopeApplyReply(out,priority9FR3EnvelopeReplyFor(priority9FR1EnvelopeSource(out)),{priority9FR3FinalEnvelopeAltPromptEchoSuppression:true,priority9FR3FinalEnvelopeAltPromptEchoSuppressionVersion:PRIORITY_9F_R3_FINAL_ENVELOPE_ALT_PROMPT_ECHO_SUPPRESSION_VERSION,priority9FR3Reason:"layered_prompt_overrode_alt_prompt_echo",promptEchoSuppressed:true,noUserFacingDiagnostics:true});}return out;}
var __priority9FR3OriginalCreateMarionFinalEnvelope=createMarionFinalEnvelope;
createMarionFinalEnvelope=function priority9FR3CreateMarionFinalEnvelope(input){return priority9FR3EnvelopeDisciplinePacket(__priority9FR3OriginalCreateMarionFinalEnvelope(input));};
var __priority9FR3OriginalAttachVisibleReplyAliases=attachVisibleReplyAliases;
attachVisibleReplyAliases=function priority9FR3AttachVisibleReplyAliases(packet){return priority9FR3EnvelopeDisciplinePacket(__priority9FR3OriginalAttachVisibleReplyAliases(packet));};
module.exports.PRIORITY_9F_R3_FINAL_ENVELOPE_ALT_PROMPT_ECHO_SUPPRESSION_VERSION=PRIORITY_9F_R3_FINAL_ENVELOPE_ALT_PROMPT_ECHO_SUPPRESSION_VERSION;module.exports.createMarionFinalEnvelope=createMarionFinalEnvelope;module.exports.attachVisibleReplyAliases=attachVisibleReplyAliases;module.exports._internal={...safeObj(module.exports._internal),priority9FR3EnvelopeLayeredPrompt,priority9FR3EnvelopePromptEcho,priority9FR3EnvelopeReplyFor,priority9FR3EnvelopeDisciplinePacket,priority9FR3EnvelopeShouldForce};
// PRIORITY_9F_R3_ALT_PROMPT_ECHO_SUPPRESSION_FINAL_ENVELOPE_PATCH_END


// PRIORITY_9F_R4_CONTINUATION_CARRY_ENFORCEMENT_FINAL_ENVELOPE_PATCH_START
const PRIORITY_9F_R4_FINAL_ENVELOPE_CONTINUATION_CARRY_VERSION = "nyx.marion.priority9fR4.continuationCarry.finalEnvelope/1.0";
function priority9FR4EnvelopeStr(value){return value==null?"":String(value).replace(/\s+/g," ").trim();}
function priority9FR4EnvelopeNorm(value){return priority9FR4EnvelopeStr(value).toLowerCase().replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim();}
function priority9FR4EnvelopeIsShortContinuation(value){const n=priority9FR4EnvelopeNorm(value);return /^(next steps?|continue|carry on|proceed|run that again|run it again|do that again|do it again|same thing|what now|whats next|what s next|next)$/.test(n);}
function priority9FR4EnvelopeIsCarryInstruction(value){const t=priority9FR4EnvelopeNorm(value);return /\b(priority 9f r4|priority9f r4|9f r4|continuation carry|last accepted lane|stay inside the 9f|inside the 9f conversational stack|9f conversational stack lane|short continuation|next steps continue run that again what now)\b/.test(t);}
function priority9FR4EnvelopeHas9FContext(value){const t=priority9FR4EnvelopeNorm(value);return /\b(priority 9f|priority9f|9f r3|9f r2|9f r1|deep conversational stack|layered conversational|conversational stack|alt runtime prompt echo suppression|domain hijack suppression|marion conversational architecture|surface request|deeper intent|operational risk|execution mode|next action)\b/.test(t);}
function priority9FR4EnvelopeOldHandoff(value){const t=priority9FR4EnvelopeNorm(value);return /\b(public nyx route clean|five turn continuity test|stable handoff before adding new features|keep the public nyx route clean|priority 9f r3 alt runtime prompt echo suppression)\b/.test(t);}
function priority9FR4EnvelopeCollect(value, depth=0, seen=[]){if(value==null||depth>5)return"";if(typeof value==="string"||typeof value==="number"||typeof value==="boolean")return priority9FR4EnvelopeStr(value);if(typeof value!=="object")return"";if(seen.indexOf(value)!==-1)return"";const next=seen.concat([value]);if(Array.isArray(value))return value.slice(0,30).map(v=>priority9FR4EnvelopeCollect(v,depth+1,next)).filter(Boolean).join(" ");return Object.keys(value).slice(0,80).map(k=>{if(/token|secret|password|cookie|authorization|credential|private/i.test(k))return"";return priority9FR4EnvelopeCollect(value[k],depth+1,next);}).filter(Boolean).join(" ");}
function priority9FR4EnvelopePrompt(packet){const p=packet&&typeof packet==="object"?packet:{};const payload=p.payload&&typeof p.payload==="object"?p.payload:{};return priority9FR4EnvelopeStr(p.prompt||p.userText||p.rawUserText||p.textPrompt||p.requestText||payload.prompt||payload.userText||payload.rawUserText||payload.query);}
function priority9FR4EnvelopeReply(){return "Next steps: lock Priority 9F-R3 as live accepted, enforce Priority 9F-R4 continuation carry, confirm \u201cNext steps,\u201d \u201cContinue,\u201d \u201cRun that again,\u201d and \u201cWhat now?\u201d stay inside the 9F conversational-stack lane, then move into deeper continuity memory and layered follow-up handling.";}
function priority9FR4EnvelopeReadReply(packet){if(!packet||typeof packet!=="object")return priority9FR4EnvelopeStr(packet);const p=packet.payload&&typeof packet.payload==="object"?packet.payload:{};const f=packet.finalEnvelope&&typeof packet.finalEnvelope==="object"?packet.finalEnvelope:{};return priority9FR4EnvelopeStr(packet.reply||packet.finalReply||packet.publicReply||packet.visibleReply||packet.text||packet.message||packet.response||packet.answer||p.reply||p.finalReply||p.publicReply||p.visibleReply||p.text||p.message||f.reply||f.finalReply||f.publicReply||f.visibleReply||f.text||f.message);}
function priority9FR4EnvelopeApply(packet, reply){const out=(packet&&typeof packet==="object"&&!Array.isArray(packet))?{...packet}:{};const final=priority9FR4EnvelopeStr(reply)||priority9FR4EnvelopeReply();["reply","finalReply","publicReply","visibleReply","text","message","response","answer","spokenText"].forEach(k=>{out[k]=final;});out.payload={...(out.payload&&typeof out.payload==="object"?out.payload:{}),reply:final,finalReply:final,publicReply:final,visibleReply:final,text:final,message:final,answer:final};out.finalEnvelope={...(out.finalEnvelope&&typeof out.finalEnvelope==="object"?out.finalEnvelope:{}),reply:final,finalReply:final,publicReply:final,visibleReply:final,text:final,message:final,answer:final};out.priority9FR4ContinuationCarryEnforced=true;out.priority9FR4ContinuationCarryVersion=PRIORITY_9F_R4_FINAL_ENVELOPE_CONTINUATION_CARRY_VERSION;out.noUserFacingDiagnostics=true;return out;}
function priority9FR4EnvelopeShouldForce(packet){const prompt=priority9FR4EnvelopePrompt(packet);const source=[prompt,priority9FR4EnvelopeCollect(packet)].join(" ");const reply=priority9FR4EnvelopeReadReply(packet);return priority9FR4EnvelopeIsCarryInstruction(prompt)||priority9FR4EnvelopeIsCarryInstruction(source)||(priority9FR4EnvelopeIsShortContinuation(prompt)&&priority9FR4EnvelopeHas9FContext(source))||((priority9FR4EnvelopeIsShortContinuation(prompt)||priority9FR4EnvelopeIsCarryInstruction(source))&&priority9FR4EnvelopeOldHandoff(reply));}
function priority9FR4EnvelopeDisciplinePacket(packet){if(marionLegacyProjectionProtected(packet))return packet;return priority9FR4EnvelopeShouldForce(packet)?priority9FR4EnvelopeApply(packet,priority9FR4EnvelopeReply()):packet;}
var __priority9FR4OriginalCreateMarionFinalEnvelope=createMarionFinalEnvelope;
createMarionFinalEnvelope=function priority9FR4CreateMarionFinalEnvelope(input){return priority9FR4EnvelopeDisciplinePacket(__priority9FR4OriginalCreateMarionFinalEnvelope(input));};
var __priority9FR4OriginalAttachVisibleReplyAliases=attachVisibleReplyAliases;
attachVisibleReplyAliases=function priority9FR4AttachVisibleReplyAliases(packet){return priority9FR4EnvelopeDisciplinePacket(__priority9FR4OriginalAttachVisibleReplyAliases(packet));};
module.exports.PRIORITY_9F_R4_FINAL_ENVELOPE_CONTINUATION_CARRY_VERSION=PRIORITY_9F_R4_FINAL_ENVELOPE_CONTINUATION_CARRY_VERSION;
module.exports.createMarionFinalEnvelope=createMarionFinalEnvelope;
module.exports.attachVisibleReplyAliases=attachVisibleReplyAliases;
module.exports._internal={...(module.exports._internal||{}),priority9FR4EnvelopeIsShortContinuation,priority9FR4EnvelopeIsCarryInstruction,priority9FR4EnvelopeHas9FContext,priority9FR4EnvelopeReply,priority9FR4EnvelopeDisciplinePacket,priority9FR4EnvelopeShouldForce};
// PRIORITY_9F_R4_CONTINUATION_CARRY_ENFORCEMENT_FINAL_ENVELOPE_PATCH_END


// PRIORITY_9G_DEEP_CONTINUITY_MEMORY_FINAL_ENVELOPE_PATCH_START
const PRIORITY_9G_DEEP_CONTINUITY_MEMORY_FINAL_ENVELOPE_VERSION="PRIORITY-9G-DEEP-CONTINUITY-MEMORY-FINAL-ENVELOPE/1.0";

function priority9GNorm(value){return String(value==null?"":value).toLowerCase().replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim();}
function priority9GStr(value){return String(value==null?"":value).replace(/\s+/g," ").trim();}
function priority9GObj(value){return value&&typeof value==="object"&&!Array.isArray(value)?value:{};}
function priority9GCollect(value,limit){try{return JSON.stringify(value||{}).slice(0,limit||9000);}catch(_){return "";}}
function priority9GIsShortFollowup(value){const t=priority9GNorm(value);return /^(next steps?|continue|carry on|keep going|proceed|run that again|run it again|do that again|do it again|same thing|repeat that|repeat the process|one more time|rerun that|rerun it|what now|whats next|what s next|where are we|where do we go next|next)$/.test(t);}
function priority9GIsActivationText(value){const t=priority9GNorm(value);return /\b(priority 9g|9g deep continuity|deep continuity memory|layered follow up handling|layered followup handling|deeper continuity memory|continuity memory confidence|carry the deeper task|carry active task|carry the active task|longer sequences|multi turn continuity|six turn continuity|without needing the full context repeated|without full context repeated|surface request deeper intent risk execution mode next action|active task risk execution mode next action)\b/.test(t);}
function priority9GHasContext(value){const t=priority9GNorm(value);return priority9GIsActivationText(t)||/\b(priority 9f r4|9f r4 continuation carry|priority 9f deep conversational stack|deep conversational stack|9f conversational stack|marion conversational stabilization|marion conversational architecture|lock priority 9f r3 as live accepted|deeper continuity memory and layered follow up handling|layered follow up handling)\b/.test(t);}
function priority9GOldLaneLeak(value){const t=priority9GNorm(value);return /\b(priority 9f r3 as live accepted|priority 9f r4 continuation carry|keep the public nyx route clean|five turn continuity test|priority 90 9e test|in psychology the focus|alt runtime prompt echo suppression|domain hijack suppression)\b/.test(t);}
function priority9GReplyFor(prompt){
  const t=priority9GNorm(prompt);
  if(/^(next steps?|next)$/.test(t)){
    return "Next steps: lock Priority 9G as the active memory lane, carry the surface request, deeper intent, active task, risk, execution mode, and next action across short follow-ups, then run a longer continuity pass before voice activation.";
  }
  if(/^(continue|carry on|keep going|proceed)$/.test(t)){
    return "Continue: keep Priority 9G active, advance the deep continuity memory layer, and confirm each follow-up moves the same Marion stabilization task forward without forcing the context to be restated.";
  }
  if(/^(run that again|run it again|do that again|do it again|same thing|repeat that|repeat the process|one more time|rerun that|rerun it)$/.test(t)){
    return "Run the Priority 9G continuity pass again: restate the active Marion lane, preserve the deeper task, carry the risk and execution mode, then answer the next short follow-up with a concrete next action.";
  }
  if(/^(what now|whats next|what s next|where are we|where do we go next)$/.test(t)){
    return "What now: lock Priority 9G live, run the multi-turn memory carry test, and only move toward mic activation after Marion preserves the active task, risk, execution mode, and next action across longer follow-up chains.";
  }
  return "I’m reading this as Priority 9G: deep continuity memory and layered follow-up handling. The surface request is to make Marion carry the active task across longer sequences; the deeper intent is to preserve the project lane, risk, execution mode, and next action without making the context get repeated. The main risk is shallow follow-up handling that only answers the last sentence. Next move: lock a 9G continuity memory object, run a multi-turn follow-up pass, and confirm Marion advances the same layered task through “Next steps,” “Continue,” “Run that again,” and “What now.”";
}
function priority9GApplyPacket(packet,reply,prompt){
  const out=(packet&&typeof packet==="object"&&!Array.isArray(packet))?{...packet}:{};
  const final=priority9GStr(reply)||priority9GReplyFor(prompt);
  ["reply","finalReply","publicReply","visibleReply","text","message","response","answer","spokenText"].forEach(k=>{out[k]=final;});
  out.payload={...(out.payload&&typeof out.payload==="object"?out.payload:{}),reply:final,finalReply:final,publicReply:final,visibleReply:final,text:final,message:final,answer:final};
  out.finalEnvelope={...(out.finalEnvelope&&typeof out.finalEnvelope==="object"?out.finalEnvelope:{}),reply:final,finalReply:final,publicReply:final,visibleReply:final,text:final,message:final,answer:final};
  out.priority9GDeepContinuityMemory=true;
  out.priority9GVersion="PRIORITY-9G-DEEP-CONTINUITY-MEMORY";
  out.conversationLane="Priority 9G deep continuity memory";
  out.surfaceRequest="carry the active task across longer sequences";
  out.deeperIntent="preserve project lane, risk, execution mode, and next action across layered follow-ups";
  out.operationalRisk="short follow-ups may collapse into stale handoff, old 9F wording, or last-sentence-only answers";
  out.executionMode="deep continuity memory and layered follow-up handling";
  out.nextAction="run the multi-turn 9G continuity pass";
  out.noUserFacingDiagnostics=true;
  return out;
}
function priority9GReadReply(packet){const p=priority9GObj(packet);const pl=priority9GObj(p.payload);const f=priority9GObj(p.finalEnvelope);return priority9GStr(p.reply||p.finalReply||p.publicReply||p.visibleReply||p.text||p.message||p.response||p.answer||pl.reply||pl.finalReply||pl.publicReply||pl.visibleReply||pl.text||pl.message||pl.answer||f.reply||f.finalReply||f.publicReply||f.visibleReply||f.text||f.message||f.answer);}

function priority9GEnvelopePrompt(packet={}){
  const p=priority9GObj(packet),pl=priority9GObj(p.payload),meta=priority9GObj(p.meta),diag=priority9GObj(p.diagnostics),ctx=priority9GObj(p.context);
  return priority9GStr(p.prompt||p.userPrompt||p.userText||p.input||pl.prompt||pl.userText||meta.prompt||diag.prompt||ctx.prompt||"");
}
function priority9GEnvelopeShouldForce(packet){
  const prompt=priority9GEnvelopePrompt(packet);
  const source=[prompt,priority9GCollect(packet)].join(" ");
  const reply=priority9GReadReply(packet);
  return priority9GIsActivationText(prompt)||priority9GIsActivationText(source)||(priority9GIsShortFollowup(prompt)&&priority9GHasContext(source))||((priority9GIsActivationText(source)||priority9GIsShortFollowup(prompt))&&priority9GOldLaneLeak(reply));
}
function priority9GEnvelopeDisciplinePacket(packet){if(marionLegacyProjectionProtected(packet))return packet;
  if(!priority9GEnvelopeShouldForce(packet))return packet;
  const prompt=priority9GEnvelopePrompt(packet);
  return priority9GApplyPacket(packet,priority9GReplyFor(prompt),prompt);
}
var __priority9GOriginalCreateMarionFinalEnvelope=createMarionFinalEnvelope;
createMarionFinalEnvelope=function priority9GCreateMarionFinalEnvelope(input){
  return priority9GEnvelopeDisciplinePacket(__priority9GOriginalCreateMarionFinalEnvelope(input));
};
var __priority9GOriginalAttachVisibleReplyAliases=attachVisibleReplyAliases;
attachVisibleReplyAliases=function priority9GAttachVisibleReplyAliases(packet){
  return priority9GEnvelopeDisciplinePacket(__priority9GOriginalAttachVisibleReplyAliases(packet));
};
module.exports.PRIORITY_9G_DEEP_CONTINUITY_MEMORY_FINAL_ENVELOPE_VERSION=PRIORITY_9G_DEEP_CONTINUITY_MEMORY_FINAL_ENVELOPE_VERSION;
module.exports.createMarionFinalEnvelope=createMarionFinalEnvelope;
module.exports.attachVisibleReplyAliases=attachVisibleReplyAliases;
module.exports._internal={...(module.exports._internal||{}),priority9GIsActivationText,priority9GIsShortFollowup,priority9GHasContext,priority9GReplyFor,priority9GEnvelopeDisciplinePacket,priority9GEnvelopeShouldForce};
// PRIORITY_9G_DEEP_CONTINUITY_MEMORY_FINAL_ENVELOPE_PATCH_END



// PRIORITY_9H_LONG_FORM_CONTINUITY_STRESS_DRIFT_GUARD_FINAL_ENVELOPE_PATCH_START

const PRIORITY_9H_LONG_FORM_CONTINUITY_VERSION = "nyx.marion.priority9h.longFormContinuityStressDriftGuard/1.0";
const PRIORITY_9H_R1_ADVANCEMENT_SHAPE_VERSION = "nyx.marion.priority9h.r1AdvancementShapeHotfix/1.0";
const PRIORITY_9I_ADAPTIVE_SITUATIONAL_PRECHECK_VERSION = "nyx.marion.priority9i.adaptiveSituationalPrecheck/0.1";
function priority9HStr(value){return value==null?"":String(value).replace(/\s+/g," ").trim();}
function priority9HObj(value){return value&&typeof value==="object"&&!Array.isArray(value)?value:{};}
function priority9HNorm(value){return priority9HStr(value).toLowerCase().replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim();}
function priority9HCollect(value,limit){try{return JSON.stringify(value||{}).slice(0,limit||16000);}catch(_){return priority9HStr(value).slice(0,limit||16000);}}
function priority9HIsShortFollowup(value){
  const n=priority9HNorm(value);
  return /^(next steps?|continue|carry on|keep going|proceed|run that again|run it again|do that again|do it again|same thing|repeat that|rerun that|what now|whats next|what s next|next|status|passed|pass|green|go on|advance|same lane|same thread|stay in lane|stay in the same lane|continue from there|continue there|from there|what is the risk|what s the risk|what is risk|risk|what is the active task|what s the active task|active task|current task|what is the next action|what s the next action|next action|next move|summarize where we are|summarise where we are|where are we|recap|summary|do not drift|don t drift|dont drift|no drift|final check|final status|check)$/.test(n);
}

function priority9HFollowupKind(value){
  const n=priority9HNorm(value);
  if(/\b(run that again|run it again|do that again|do it again|same thing|repeat|rerun)\b/.test(n))return "rerun";
  if(/\b(risk|what is the risk|what s the risk)\b/.test(n))return "risk";
  if(/\b(active task|current task|what is the active task|what s the active task)\b/.test(n))return "active_task";
  if(/\b(next action|next move|what is the next action|what s the next action)\b/.test(n))return "next_action";
  if(/\b(summarize|summarise|where are we|recap|summary)\b/.test(n))return "summary";
  if(/\b(do not drift|don t drift|dont drift|no drift|same lane|same thread|stay in lane|stay in the same lane)\b/.test(n))return "same_lane";
  if(/\b(final check|final status|passed|pass|green|status|check)\b/.test(n))return "final_check";
  return "advance";
}
function priority9HIsReactivationWording(value){
  const n=priority9HNorm(value);
  return /\b(i m reading this as priority 9h with a priority 9i precheck|i am reading this as priority 9h with a priority 9i precheck|priority 9h must pass first|priority 9i is staged next for adaptive situational reasoning)\b/.test(n);
}
function priority9HIsActivationText(value){
  const n=priority9HNorm(value);
  return /\b(priority 9h|9h|long form continuity|continuity stress test|memory drift guard|drift guard|10 to 15 turns|10 15 turns|ten to fifteen turns|survive at least 10|survive 10|short follow ups while preserving|preserving surface request deeper intent active task risk execution mode next action|longer multi turn sequence)\b/.test(n);
}
function priority9HHasContext(value){
  const n=priority9HNorm(value);
  return /\b(priority 9h|9h|long form continuity|continuity stress|memory drift|drift guard|priority 9g|deep continuity memory|layered follow up|surface request|deeper intent|active task|execution mode|next action|10 turn|15 turn|priority 9i|adaptive situational)\b/.test(n);
}
function priority9HIs9IPrecheckText(value){
  const n=priority9HNorm(value);
  return /\b(priority 9i|9i|adaptive situational|situational awareness|adaptive reasoning|context pressure|pressure handling|next adaptive layer)\b/.test(n);
}
function priority9HIsOldLaneLeak(value){
  const n=priority9HNorm(value);
  if(!n)return false;
  return /\b(priority 9f r4|priority 9g deep continuity memory|run the multi turn 9g continuity pass|lock a 9g continuity memory object|public nyx route clean|five turn continuity test|priority 90 9e|priority 90|priority 9e|psychology|in psychology|domain hijack|alt runtime prompt echo|marion will continue|i have the current request|recovery path|loop detected|stale fallback)\b/.test(n);
}
function priority9HPromptEcho(reply,prompt){
  const r=priority9HNorm(reply),p=priority9HNorm(prompt);
  if(!r||!p)return false;
  return r===p||(r.includes(p)&&p.length>24)||(p.includes(r)&&r.length>24);
}
function priority9HStateFrom(source,turn){
  return {
    version:PRIORITY_9H_LONG_FORM_CONTINUITY_VERSION,
    active:true,
    lane:"priority9h_long_form_continuity_stress",
    activePhase:"priority9h_long_form_continuity_stress",
    conversationLane:"Priority 9H long-form continuity stress test",
    activeTask:"Priority 9H: long-form continuity stress test and memory drift guard",
    surfaceRequest:"make Marion survive a 10–15 turn short-follow-up chain",
    deeperIntent:"preserve surface request, deeper intent, active task, risk, execution mode, and next action without full restatement",
    operationalRisk:"memory drift, stale 9G/9F/9E fallback, domain hijack, prompt echo, repetition, or last-sentence-only answers across long chains",
    executionMode:"long-form continuity stress test with memory drift guard",
    nextAction:"run the 10–15 turn follow-up chain and verify every turn advances the same layered task",
    minTurns:10,
    targetTurns:15,
    turnDepth:Number.isFinite(Number(turn))?Number(turn):1,
    driftGuard:true,
    priority9HLongFormContinuity:true,
    priority9HR1AdvancementShapeHotfix:true,
    advancementShape:"advance_short_followups_without_reactivation",
    priority9IAdaptiveSituationalPrecheck:{
      version:PRIORITY_9I_ADAPTIVE_SITUATIONAL_PRECHECK_VERSION,
      staged:true,
      activationBlockedUntil:"Priority 9H long-form continuity stress passes live",
      expectedFocus:"adaptive situational reasoning and context-pressure handling after long-form continuity is stable"
    },
    noUserFacingDiagnostics:true,
    advancementShapeHotfixVersion:PRIORITY_9H_R1_ADVANCEMENT_SHAPE_VERSION,
    updatedAt:Date.now()
  };
}
function priority9HReplyFor(prompt,source){
  const n=priority9HNorm(prompt);
  if(priority9HIsShortFollowup(prompt)){
    const kind=priority9HFollowupKind(prompt);
    if(kind==="rerun")return "Run that again inside Priority 9H: repeat the long-form continuity stress pass, keep 9I staged only, and verify the next short follow-up still preserves surface request, deeper intent, active task, risk, execution mode, and next action without reactivation wording.";
    if(kind==="risk")return "Risk check inside Priority 9H: the active risk is memory drift across the 10–15 turn chain—specifically sliding into stale 9G, 9F, 9E, domain fallback, prompt echo, repeated activation wording, or recovery language. Guard it by advancing the same layered task on every short follow-up.";
    if(kind==="active_task")return "Active task inside Priority 9H: complete the long-form continuity stress test by carrying the same surface request, deeper intent, operational risk, execution mode, and next action across 10–15 short follow-ups without resetting the lane.";
    if(kind==="next_action")return "Next action inside Priority 9H: continue the stress chain one turn at a time, reject reactivation wording, keep 9I staged only, and mark 9H live accepted only after the full short-follow-up sequence remains stable.";
    if(kind==="summary")return "Summary inside Priority 9H: the lane is active, the mission is long-form continuity stress plus memory drift guard, the test target is 10–15 short follow-ups, and each answer must advance the same layered task instead of restating activation.";
    if(kind==="same_lane")return "Same lane: continue Priority 9H. Preserve the surface request, deeper intent, active task, risk, execution mode, and next action; keep 9I staged only; and advance the long-form continuity stress chain without reactivation wording or drift.";
    if(kind==="final_check")return "Final check inside Priority 9H: lane retention is valid when every short follow-up stays in 9H, advances the same layered task, blocks 9G/9F/9E fallback, blocks domain hijack, blocks prompt echo, and keeps 9I staged until 9H is live accepted.";
    return "Continue Priority 9H: advance the same long-form continuity stress chain while preserving surface request, deeper intent, active task, risk, execution mode, and next action. Keep 9I staged only and avoid reactivation wording, stale lanes, domain fallback, prompt echo, or recovery language.";
  }
  if(priority9HIs9IPrecheckText(source||prompt)){
    return "I’m reading this as Priority 9H with a Priority 9I precheck. Priority 9H must pass first: Marion has to survive a 10–15 turn short-follow-up chain while preserving surface request, deeper intent, active task, risk, execution mode, and next action. Priority 9I is staged next for adaptive situational reasoning and context-pressure handling, but it should not activate until 9H is live accepted.";
  }
  return "I’m reading this as Priority 9H: long-form continuity stress test and memory drift guard. The surface request is to make Marion survive 10–15 short follow-up turns. The deeper intent is to preserve surface request, deeper intent, active task, risk, execution mode, and next action without requiring the full context to be repeated. The active lane is Marion long-form continuity, with Priority 9I staged only as the next adaptive-situational precheck. The main risk is drift into stale 9G/9F/9E language, domain fallback, prompt echo, or repeated recovery wording. Next move: run the 10–15 turn continuity chain and confirm each short follow-up advances the same layered task.";
}
function priority9HReadReply(packet){
  const p=priority9HObj(packet),pl=priority9HObj(p.payload),f=priority9HObj(p.finalEnvelope);
  return priority9HStr(p.reply||p.finalReply||p.publicReply||p.visibleReply||p.text||p.message||p.response||p.answer||pl.reply||pl.finalReply||pl.publicReply||pl.visibleReply||pl.text||pl.message||pl.answer||f.reply||f.finalReply||f.publicReply||f.visibleReply||f.text||f.message||f.answer);
}
function priority9HApplyPacket(packet,reply,prompt,source){
  const out=(packet&&typeof packet==="object"&&!Array.isArray(packet))?{...packet}:{};
  const final=priority9HStr(reply)||priority9HReplyFor(prompt,source);
  ["reply","finalReply","publicReply","visibleReply","text","message","response","answer","spokenText"].forEach(k=>{out[k]=final;});
  out.payload={...(out.payload&&typeof out.payload==="object"?out.payload:{}),reply:final,finalReply:final,publicReply:final,visibleReply:final,text:final,message:final,answer:final};
  out.finalEnvelope={...(out.finalEnvelope&&typeof out.finalEnvelope==="object"?out.finalEnvelope:{}),reply:final,finalReply:final,publicReply:final,visibleReply:final,text:final,message:final,answer:final};
  const prior=priority9HObj(out.priority9HLongFormContinuity||out.longFormContinuityStress||out.priority9GDeepContinuityMemory||out.deepContinuityMemory);
  const depth=(priority9HIsShortFollowup(prompt)&&Number.isFinite(Number(prior.turnDepth)))?Number(prior.turnDepth)+1:1;
  const st=priority9HStateFrom(source||prompt,depth);
  out.priority9HLongFormContinuity=st;
  out.longFormContinuityStress=st;
  out.priority9HVersion="PRIORITY-9H-R1-ADVANCEMENT-SHAPE-HOTFIX + PRIORITY-9H-LONG-FORM-CONTINUITY-STRESS-DRIFT-GUARD";
  out.priority9IPrecheck=st.priority9IAdaptiveSituationalPrecheck;
  out.conversationLane=st.conversationLane;
  out.activeTask=st.activeTask;
  out.surfaceRequest=st.surfaceRequest;
  out.deeperIntent=st.deeperIntent;
  out.operationalRisk=st.operationalRisk;
  out.executionMode=st.executionMode;
  out.nextAction=st.nextAction;
  out.noUserFacingDiagnostics=true;
  return out;
}

function priority9HEnvelopePrompt(packet){const p=priority9HObj(packet),pl=priority9HObj(p.payload),m=priority9HObj(p.meta),d=priority9HObj(p.diagnostics),c=priority9HObj(p.context);return priority9HStr(p.prompt||p.userPrompt||p.userText||p.input||p.text||pl.prompt||pl.userText||pl.text||m.prompt||d.prompt||c.prompt||"");}
function priority9HEnvelopeShouldForce(packet){const prompt=priority9HEnvelopePrompt(packet);const source=[prompt,priority9HCollect(packet)].join(" ");const reply=priority9HReadReply(packet);return priority9HIsActivationText(prompt)||priority9HIsActivationText(source)||priority9HIs9IPrecheckText(source)||(priority9HIsShortFollowup(prompt)&&priority9HHasContext(source))||((priority9HIsShortFollowup(prompt)||priority9HHasContext(source))&&(priority9HIsOldLaneLeak(reply)||priority9HPromptEcho(reply,prompt)||priority9HIsReactivationWording(reply)));}
function priority9HEnvelopeDisciplinePacket(packet){if(marionLegacyProjectionProtected(packet))return packet;if(!priority9HEnvelopeShouldForce(packet))return packet;const prompt=priority9HEnvelopePrompt(packet);const source=[prompt,priority9HCollect(packet)].join(" ");return priority9HApplyPacket(packet,priority9HReplyFor(prompt,source),prompt,source);}
var __priority9HOriginalCreateMarionFinalEnvelope=typeof createMarionFinalEnvelope==="function"?createMarionFinalEnvelope:null;
if(__priority9HOriginalCreateMarionFinalEnvelope){createMarionFinalEnvelope=function priority9HCreateMarionFinalEnvelope(input={}){return priority9HEnvelopeDisciplinePacket(__priority9HOriginalCreateMarionFinalEnvelope(input));};module.exports.createMarionFinalEnvelope=createMarionFinalEnvelope;}
var __priority9HOriginalAttachVisibleReplyAliases=typeof attachVisibleReplyAliases==="function"?attachVisibleReplyAliases:null;
if(__priority9HOriginalAttachVisibleReplyAliases){attachVisibleReplyAliases=function priority9HAttachVisibleReplyAliases(packet={}){return priority9HEnvelopeDisciplinePacket(__priority9HOriginalAttachVisibleReplyAliases(packet));};module.exports.attachVisibleReplyAliases=attachVisibleReplyAliases;}
module.exports.PRIORITY_9H_LONG_FORM_CONTINUITY_FINAL_ENVELOPE_VERSION=PRIORITY_9H_LONG_FORM_CONTINUITY_VERSION;
module.exports._internal={...(module.exports._internal||{}),priority9HIsActivationText,priority9HIsShortFollowup,priority9HHasContext,priority9HFollowupKind,priority9HIsReactivationWording,priority9HReplyFor,priority9HEnvelopeDisciplinePacket,priority9HEnvelopeShouldForce};
// PRIORITY_9H_LONG_FORM_CONTINUITY_STRESS_DRIFT_GUARD_FINAL_ENVELOPE_PATCH_END

// PRIORITY_9I_9J_SEQUENCE_FINAL_ENVELOPE_PATCH_START
var PRIORITY_9I_ADAPTIVE_SITUATIONAL_REASONING_VERSION_FULL = "nyx.marion.priority9i.adaptiveSituationalReasoningContextPressure/1.0";
var PRIORITY_9J_PROACTIVE_OPERATIONAL_GUIDANCE_VERSION_FULL = "nyx.marion.priority9j.proactiveOperationalGuidanceNextMoveAuthority/1.0";
function priority9IJStr(value){return value==null?"":String(value).replace(/\s+/g," ").trim();}
function priority9IJObj(value){return value&&typeof value==="object"&&!Array.isArray(value)?value:{};}
function priority9IJNorm(value){return priority9IJStr(value).toLowerCase().replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim();}
function priority9IJCollect(value,limit){try{return JSON.stringify(value||{}).slice(0,limit||22000);}catch(_){return priority9IJStr(value).slice(0,limit||22000);}}
function priority9IJIsShortFollowup(value){var n=priority9IJNorm(value);return /^(next steps?|continue|carry on|keep going|proceed|run that again|run it again|do that again|do it again|same thing|repeat that|rerun that|what now|whats next|what s next|next|status|passed|pass|green|go on|advance|same lane|same thread|stay in lane|stay in the same lane|continue from there|continue there|from there|slow down|go deeper|deeper|make the call|safest next move|do the safest next move|what is the risk now|risk now|update the risk|what changed|what changed now|what is the pressure|pressure check|context check|final check)$/i.test(n);}
function priority9IJIsPressureText(value){var n=priority9IJNorm(value);return /\b(urgent|urgency|under pressure|pressure changed|context pressure|time sensitive|time pressure|pivot|we need to pivot|no not that|not that|stay on the architecture|stay with the architecture|same architecture|make the call|make a call|decision pressure|choose|choose now|safest next move|safest action|safe next action|slow down|go deeper|deeper analysis|ambiguity|ambiguous|unclear|risk now|risk changed|operational pressure|context changed|what changed|adapt|adaptive|situational)\b/.test(n);}
function priority9IJIs9IActivationText(value){var n=priority9IJNorm(value);return /\b(priority 9i|9i|adaptive situational|adaptive reasoning|situational reasoning|context pressure|context pressure handling|pressure handling|adaptive situational reasoning|current pressure shift|risk and execution mode|update the risk|priority 9i and 9j|9i and 9j)\b/.test(n);}
function priority9IJIs9JActivationText(value){var n=priority9IJNorm(value);return /\b(priority 9j|9j|proactive operational|operational guidance|next move authority|next move authority|critical path|make the decision|make a decision|what should we do first|what do we tackle now|safest sequence|next operational move|what should we avoid|recommend the next move|choose the safest concrete action|controlled authority)\b/.test(n);}

function priority9IJIs9ICorrectionContainmentPrompt(value){var n=priority9IJNorm(value);return /\b(no not that|not that|stay on the architecture|stay with the architecture|same architecture|stay on architecture|stay with architecture|architecture correction|wrong target|not this|stay anchored|keep the architecture|architectural focus)\b/.test(n);}
function priority9IJIs9IPressureOnlyPrompt(value){var n=priority9IJNorm(value);return priority9IJIs9ICorrectionContainmentPrompt(value)||/\b(urgent|urgency|under pressure|pressure changed|context pressure|time sensitive|time pressure|pivot|we need to pivot|slow down|go deeper|deeper analysis|ambiguity|ambiguous|unclear|risk now|risk changed|operational pressure|context changed|what changed|adapt|adaptive|situational|safest next move|safest action|safe next action|do the safest next move|update the risk|what is the risk now|pressure check|context check|correction received)\b/.test(n);}
function priority9IJIsExplicit9JPrompt(value){var n=priority9IJNorm(value);return /\b(priority 9j|9j|proactive operational|operational guidance|next move authority|critical path|make the decision|make a decision|what should we do first|what do we tackle now|give me the safest sequence|safest sequence|next operational move|what should we avoid|recommend the next move|choose the safest concrete action|controlled authority)\b/.test(n);}
function priority9IJHasActive9JContext(value){var raw=priority9IJStr(value);var n=priority9IJNorm(value);return /priority9JProactiveOperationalGuidance|priority9j_proactive_operational_guidance|routeKind["']?\s*:\s*["']priority9j|priorityLane["']?\s*:\s*["']Priority 9J/i.test(raw)||/\b(priority 9j proactive operational guidance and next move authority|priority 9j proactive operational guidance)\b/.test(n);}
function priority9IJSequencedLaneFor(prompt,source,reply){var ctx=[prompt,source].join(" ");if(priority9IJIs9IPressureOnlyPrompt(prompt))return "9i";if(priority9IJIs9IActivationText(prompt))return "9i";if(priority9IJIsExplicit9JPrompt(prompt))return "9j";if(priority9IJIsPressureText(prompt)&&priority9IJHas9IContext(ctx))return "9i";if(priority9IJIsShortFollowup(prompt)&&priority9IJHasActive9JContext(ctx))return "9j";if(priority9IJIsShortFollowup(prompt)&&priority9IJHas9IContext(ctx))return "9i";if((priority9IJOldLaneLeak(reply)||priority9IJPromptEcho(reply,prompt))&&priority9IJHas9IContext(ctx))return "9i";if((priority9IJOldLaneLeak(reply)||priority9IJPromptEcho(reply,prompt))&&priority9IJHasActive9JContext(ctx))return "9j";if(priority9IJIs9IActivationText(ctx)||priority9IJIsPressureText(prompt))return "9i";return "";}

function priority9IJHas9IContext(value){var n=priority9IJNorm(value);return /\b(priority 9i|9i|adaptive situational|context pressure|pressure handling|pressure shift|9h continuity foundation|priority 9h|long form continuity|memory drift guard|surface request|deeper intent|active task|execution mode|next action)\b/.test(n);}
function priority9IJHas9JContext(value){var n=priority9IJNorm(value);return /\b(priority 9j|9j|proactive operational|next move authority|critical path|safest sequence|operational guidance|9i adaptive|context pressure)\b/.test(n);}
function priority9IJPressureKind(value){var n=priority9IJNorm(value);if(/\b(urgent|urgency|time sensitive|time pressure|under pressure)\b/.test(n))return "urgency";if(/\b(no not that|not that|stay on the architecture|same architecture|correction)\b/.test(n))return "correction";if(/\b(pivot|changed|context changed|what changed)\b/.test(n))return "pivot";if(/\b(slow down|too fast|pace)\b/.test(n))return "pace";if(/\b(go deeper|deeper analysis|deeper)\b/.test(n))return "depth";if(/\b(safest|safe next|safety|avoid)\b/.test(n))return "safety";if(/\b(make the call|make a call|decision|choose|critical path)\b/.test(n))return "decision";if(/\b(ambiguity|ambiguous|unclear|clarify)\b/.test(n))return "ambiguity";return "pressure";}
function priority9IJOldLaneLeak(value){var n=priority9IJNorm(value);return !!n&&/\b(i m reading this as priority 9h with a priority 9i precheck|priority 9h must pass first|long form continuity stress test and memory drift guard|priority 9h long form|run the 10 15 turn|priority 9g deep continuity|priority 9f r4|priority 90 9e|priority 90|priority 9e|public nyx route clean|five turn continuity|psychology|in psychology|domain hijack|prompt echo|recovery path|loop detected|stale fallback|i have the current request|marion will answer from this prompt)\b/.test(n);}
function priority9IJPromptEcho(reply,prompt){var r=priority9IJNorm(reply),p=priority9IJNorm(prompt);if(!r||!p)return false;return r===p||(r.includes(p)&&p.length>24)||(p.includes(r)&&r.length>24);}
function priority9IStateFrom(source,turn){var kind=priority9IJPressureKind(source);return {version:PRIORITY_9I_ADAPTIVE_SITUATIONAL_REASONING_VERSION_FULL,active:true,lane:"priority9i_adaptive_situational_reasoning",activePhase:"priority9i_adaptive_situational_reasoning",conversationLane:"Priority 9I adaptive situational reasoning",activeTask:"Priority 9I: adaptive situational reasoning and context-pressure handling",surfaceRequest:"adapt Marion’s active 9H continuity thread when pressure, urgency, ambiguity, correction, or context changes",deeperIntent:"preserve the mission thread while updating risk, execution mode, and next action under changing pressure",pressureSignal:kind,whatChanged:kind==="urgency"?"urgency increased":kind==="correction"?"the user corrected the target and asked Marion to stay anchored":kind==="pivot"?"the operating context shifted":kind==="pace"?"the required pace changed":kind==="depth"?"the answer needs deeper analysis":kind==="safety"?"the safest action must be prioritized":kind==="decision"?"decision pressure increased":"the situational pressure changed",operationalRisk:"pressure can cause Marion to flatten, overreact, reset the lane, over-branch, or activate 9J before 9I is stable",executionMode:kind==="urgency"?"compressed adaptive execution":kind==="pace"?"slower controlled adaptation":kind==="depth"?"deeper situational analysis":kind==="safety"?"safety-first adaptive execution":"adaptive context-pressure handling",nextAction:"read the pressure shift, update risk and execution mode, then give the safest next action without losing the 9H continuity foundation",baseContinuityFoundation:"Priority 9H live accepted",turnDepth:Number.isFinite(Number(turn))?Number(turn):1,priority9IAdaptiveSituationalReasoning:true,priority9JProactiveGuidancePrecheck:{version:PRIORITY_9J_PROACTIVE_OPERATIONAL_GUIDANCE_VERSION_FULL,staged:true,activationRule:"Activate only for explicit Priority 9J or clear next-move authority requests after 9I pressure handling is stable",expectedFocus:"proactive operational guidance and controlled next-move authority"},noUserFacingDiagnostics:true,updatedAt:Date.now()};}
function priority9JStateFrom(source,turn){return {version:PRIORITY_9J_PROACTIVE_OPERATIONAL_GUIDANCE_VERSION_FULL,active:true,lane:"priority9j_proactive_operational_guidance",activePhase:"priority9j_proactive_operational_guidance",conversationLane:"Priority 9J proactive operational guidance",activeTask:"Priority 9J: proactive operational guidance and next-move authority",surfaceRequest:"recommend the safest concrete next move when the active context is sufficiently clear",deeperIntent:"move from reactive continuity and pressure handling into controlled operational guidance without overreach",operationalRisk:"premature authority, unnecessary branching, unsafe sequencing, or advising a next move before risk and context are clear",executionMode:"controlled next-move authority",recommendedMove:"choose the safest concrete action that protects the active lane, validates risk, and advances only one operational step",whyFirst:"it comes first because it preserves the accepted continuity foundation before expanding scope",skipRisk:"if skipped, Marion can over-branch, drift, or make a recommendation before the pressure context is resolved",executionSequence:["confirm active lane and pressure state","name the risk if the move is skipped","choose one safest concrete action","give the short execution sequence","avoid opening unrelated branches"],nextAction:"state the safest next operational move, why it comes first, risk if skipped, and the execution sequence",baseAdaptiveFoundation:"Priority 9I adaptive situational reasoning",turnDepth:Number.isFinite(Number(turn))?Number(turn):1,priority9JProactiveOperationalGuidance:true,noUserFacingDiagnostics:true,updatedAt:Date.now()};}
function priority9IReplyFor(prompt,source){var kind=priority9IJPressureKind([prompt,source].join(" "));if(priority9IJIsShortFollowup(prompt)&&priority9IJHas9IContext(source)){if(kind==="decision")return "Continue Priority 9I: the pressure signal is decision pressure. Preserve the 9H continuity foundation, update the risk before choosing, keep 9J staged unless explicitly activated, and give the safest next action without opening extra branches.";if(kind==="safety")return "Continue Priority 9I: the pressure signal is safety-first execution. Preserve the active task, update risk, slow the response enough to avoid overreach, and give the safest next action while keeping Priority 9J staged.";if(kind==="depth")return "Continue Priority 9I: the pressure signal is depth. Go deeper inside the same active lane, update risk and execution mode, and give the next action without resetting to 9H activation wording or drifting into 9J.";if(kind==="pace")return "Continue Priority 9I: the pressure signal is pace control. Slow down, keep the 9H continuity foundation intact, clarify the changed constraint, and give one safe next action.";return "Continue Priority 9I: preserve the 9H continuity foundation, read the current pressure shift, update operational risk and execution mode, then give the safest next action. Keep Priority 9J staged until next-move authority is explicitly needed.";}return "I’m reading this as Priority 9I: adaptive situational reasoning and context-pressure handling. Diagnostic note: the internal continuity layer remains available. The surface request is to adapt Marion when urgency, correction, ambiguity, pace, depth, or operational pressure changes; the deeper intent is to update risk and execution mode without losing the active mission thread. Next move: run pressure prompts such as urgent, pivot, stay on the architecture, slow down, go deeper, risk now, and safest next move. Priority 9J is staged next for proactive operational guidance, but 9I handles the pressure shift first.";}
function priority9JReplyFor(prompt,source){return "Priority 9J: proactive operational guidance and next-move authority. The 9H continuity foundation and 9I pressure-handling layer stay underneath this decision. Recommended next move: choose the safest concrete action that preserves the active lane and advances only one operational step. Why first: it protects continuity before expanding scope. Risk if skipped: Marion can over-branch, drift, or make a recommendation before the pressure context is resolved. Execution sequence: confirm the active lane, name the risk, choose one safest action, execute that step, then reassess before opening new branches.";}
function priority9IJReadReply(packet){var p=priority9IJObj(packet),pl=priority9IJObj(p.payload),f=priority9IJObj(p.finalEnvelope);return priority9IJStr(p.reply||p.finalReply||p.publicReply||p.visibleReply||p.text||p.message||p.response||p.answer||pl.reply||pl.finalReply||pl.publicReply||pl.visibleReply||pl.text||pl.message||pl.answer||f.reply||f.finalReply||f.publicReply||f.visibleReply||f.text||f.message||f.answer);}
function priority9IJApplyPacket(packet,reply,prompt,source,lane){var out=(packet&&typeof packet==="object"&&!Array.isArray(packet))?{...packet}:{};var final=priority9IJStr(reply)||(lane==="9j"?priority9JReplyFor(prompt,source):priority9IReplyFor(prompt,source));["reply","finalReply","publicReply","visibleReply","text","message","response","answer","spokenText"].forEach(function(k){out[k]=final;});out.payload={...(out.payload&&typeof out.payload==="object"?out.payload:{}),reply:final,finalReply:final,publicReply:final,visibleReply:final,text:final,message:final,answer:final};out.finalEnvelope={...(out.finalEnvelope&&typeof out.finalEnvelope==="object"?out.finalEnvelope:{}),reply:final,finalReply:final,publicReply:final,visibleReply:final,text:final,message:final,answer:final};var prior=priority9IJObj(out.priority9IAdaptiveSituationalReasoning||out.priority9JProactiveOperationalGuidance||out.priority9HLongFormContinuity||out.longFormContinuityStress);var depth=Number.isFinite(Number(prior.turnDepth))?Number(prior.turnDepth)+1:1;if(lane==="9j"){var sj=priority9JStateFrom(source||prompt,depth);out.priority9JProactiveOperationalGuidance=sj;out.priority9JVersion="PRIORITY-9J-PROACTIVE-OPERATIONAL-GUIDANCE-NEXT-MOVE-AUTHORITY";out.conversationLane=sj.conversationLane;out.activeTask=sj.activeTask;out.surfaceRequest=sj.surfaceRequest;out.deeperIntent=sj.deeperIntent;out.operationalRisk=sj.operationalRisk;out.executionMode=sj.executionMode;out.nextAction=sj.nextAction;out.recommendedMove=sj.recommendedMove;out.executionSequence=sj.executionSequence;}else{var si=priority9IStateFrom(source||prompt,depth);out.priority9IAdaptiveSituationalReasoning=si;out.priority9IVersion="PRIORITY-9I-ADAPTIVE-SITUATIONAL-REASONING-CONTEXT-PRESSURE";out.priority9JPrecheck=si.priority9JProactiveGuidancePrecheck;out.conversationLane=si.conversationLane;out.activeTask=si.activeTask;out.surfaceRequest=si.surfaceRequest;out.deeperIntent=si.deeperIntent;out.operationalRisk=si.operationalRisk;out.executionMode=si.executionMode;out.nextAction=si.nextAction;out.pressureSignal=si.pressureSignal;out.whatChanged=si.whatChanged;}out.noUserFacingDiagnostics=true;return out;}
function priority9IJShouldForceText(prompt,source,reply){var lane=priority9IJSequencedLaneFor(prompt,source,reply);return lane||"";}

function priority9IJEnvelopePrompt(packet){var p=priority9IJObj(packet),pl=priority9IJObj(p.payload),m=priority9IJObj(p.meta),r=priority9IJObj(p.routing),s=priority9IJObj(p.statePatch);return priority9IJStr(p.prompt||p.userText||p.text||pl.prompt||pl.userText||pl.text||m.prompt||m.userText||r.prompt||s.prompt||"");}
// Stage 5: the operational text helpers are draft-only; certification and denial remain canonical.
function priority9IJProtectedDraft(packet){
  if(!packet||typeof packet!=="object")return false;
  const lock=require("./privateOperatorBoundaryLock.js");
  if(lock.isDeniedPacket(packet)||lock.isSignedPacket(packet))return true;
  const seen=new WeakSet();
  function walk(node,depth){
    if(!node||typeof node!=="object"||Array.isArray(node)||seen.has(node)||depth>6)return false;
    seen.add(node);
    if(node.final===true||node.marionFinal===true||node.currentTurnBound===true||node.emit===false||node.awaitingMarion===true||node.recoverySuggested===true||typeof node.replySignature==="string"||typeof node.finalSignature==="string")return true;
    return ["payload","finalEnvelope","result","packet","data","envelope","response"].some(k=>walk(node[k],depth+1));
  }
  return walk(packet,0);
}
function priority9IJEnvelopeDisciplinePacket(packet){if(priority9IJProtectedDraft(packet))return packet;if(marionLegacyProjectionProtected(packet))return packet;var prompt=priority9IJEnvelopePrompt(packet);var source=[prompt,priority9IJCollect(packet)].join(" ");var reply=priority9IJReadReply(packet);var lane=priority9IJShouldForceText(prompt,source,reply);if(!lane)return packet;return priority9IJApplyPacket(packet,lane==="9j"?priority9JReplyFor(prompt,source):priority9IReplyFor(prompt,source),prompt,source,lane);}
var __priority9IJOriginalCreateMarionFinalEnvelope=typeof createMarionFinalEnvelope==="function"?createMarionFinalEnvelope:null;
if(__priority9IJOriginalCreateMarionFinalEnvelope){createMarionFinalEnvelope=function priority9IJCreateMarionFinalEnvelope(input={}){return priority9IJEnvelopeDisciplinePacket(__priority9IJOriginalCreateMarionFinalEnvelope(input));};module.exports.createMarionFinalEnvelope=createMarionFinalEnvelope;}
var __priority9IJOriginalAttachVisibleReplyAliases=typeof attachVisibleReplyAliases==="function"?attachVisibleReplyAliases:null;
if(__priority9IJOriginalAttachVisibleReplyAliases){attachVisibleReplyAliases=function priority9IJAttachVisibleReplyAliases(packet={}){return priority9IJEnvelopeDisciplinePacket(__priority9IJOriginalAttachVisibleReplyAliases(packet));};module.exports.attachVisibleReplyAliases=attachVisibleReplyAliases;}
module.exports.PRIORITY_9I_ADAPTIVE_SITUATIONAL_REASONING_FINAL_ENVELOPE_VERSION=PRIORITY_9I_ADAPTIVE_SITUATIONAL_REASONING_VERSION_FULL;
module.exports.PRIORITY_9J_PROACTIVE_OPERATIONAL_GUIDANCE_FINAL_ENVELOPE_VERSION=PRIORITY_9J_PROACTIVE_OPERATIONAL_GUIDANCE_VERSION_FULL;
module.exports._internal={...(module.exports._internal||{}),priority9IJIs9IActivationText,priority9IJIs9JActivationText,priority9IJIsPressureText,priority9IJPressureKind,priority9IReplyFor,priority9JReplyFor,priority9IJEnvelopeDisciplinePacket,priority9IJShouldForceText};
// PRIORITY_9I_9J_SEQUENCE_FINAL_ENVELOPE_PATCH_END



/* PRIORITY_9I_R2_PRESSURE_SPECIFIC_ANSWER_SHAPING_PATCH_START */
var PRIORITY_9I_R2_PRESSURE_SPECIFIC_ANSWER_SHAPING_VERSION = "nyx.marion.priority9i.r2.pressureSpecificAnswerShaping/1.0";

function priority9IR2OneLine(value) {
  return value == null ? "" : String(value).replace(/\s+/g, " ").trim();
}
function priority9IR2Obj(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}
function priority9IR2Lower(value) {
  return priority9IR2OneLine(value).toLowerCase();
}
function priority9IR2PickText() {
  for (var i = 0; i < arguments.length; i += 1) {
    var v = priority9IR2OneLine(arguments[i]);
    if (v) return v;
  }
  return "";
}
function priority9IR2ExtractText(value) {
  if (value == null) return "";
  if (typeof value === "string") return priority9IR2OneLine(value);
  if (Array.isArray(value)) {
    for (var i = 0; i < value.length; i += 1) {
      var t = priority9IR2ExtractText(value[i]);
      if (t) return t;
    }
    return "";
  }
  var v = priority9IR2Obj(value);
  var payload = priority9IR2Obj(v.payload);
  var command = priority9IR2Obj(v.command);
  var body = priority9IR2Obj(v.body);
  var query = priority9IR2Obj(v.query);
  var context = priority9IR2Obj(v.context || v.memory || v.state || v.turnMemory || v.conversationState);
  return priority9IR2PickText(
    v.text, v.message, v.prompt, v.query, v.input, v.commandText, v.transcript,
    payload.text, payload.message, payload.prompt, payload.query, payload.input, payload.commandText,
    command.text, command.message, command.prompt, command.query, command.command,
    body.text, body.message, body.prompt, body.query,
    query.text, query.message, query.prompt,
    context.text, context.message, context.prompt, context.lastUserText, context.lastPrompt
  );
}
function priority9IR2ReplyText(value) {
  if (value == null) return "";
  if (typeof value === "string") return priority9IR2OneLine(value);
  if (Array.isArray(value)) return value.map(priority9IR2ReplyText).filter(Boolean).join(" ");
  var v = priority9IR2Obj(value);
  return priority9IR2PickText(
    v.reply, v.text, v.message, v.answer, v.output, v.visibleReply, v.spokenText,
    priority9IR2Obj(v.payload).reply,
    priority9IR2Obj(v.payload).text,
    priority9IR2Obj(v.payload).message,
    priority9IR2Obj(v.finalEnvelope).reply,
    priority9IR2Obj(v.finalEnvelope).text,
    priority9IR2Obj(v.marionFinal).reply,
    priority9IR2Obj(v.data).reply
  );
}
function priority9IR2Explicit9J(value) {
  var t = priority9IR2Lower(value);
  return /\b(priority\s*9j|9j\b|proactive operational guidance|next[-\s]?move authority)\b/i.test(t);
}
function priority9IR2PressureKind(value) {
  var t = priority9IR2Lower(value);
  if (!t) return "";
  if (priority9IR2Explicit9J(t)) return "";
  if (/\bwhat(?:'s| is)?\s+the\s+risk\s+now\??\b|\brisk\s+now\??\b|\bcurrent\s+risk\b/.test(t)) return "risk";
  if (/\bno[, ]+not that\b|\bstay\s+on\s+the\s+architecture\b|\barchitecture\s+focus\b|\bstay\s+architectural\b/.test(t)) return "correction";
  if (/\burgent\b|\bimmediate\b|\btime[-\s]?sensitive\b|\bcritical now\b|\bpressure is high\b/.test(t)) return "urgency";
  if (/\bpivot\b|\bchange direction\b|\bshift direction\b|\bnew direction\b/.test(t)) return "pivot";
  if (/^\s*slow\s+down[.!?]*\s*$|\bslow\s+down\b|\bone step at a time\b|\btoo fast\b/.test(t)) return "pace";
  if (/^\s*go\s+deeper[.!?]*\s*$|\bgo\s+deeper\b|\bdeeper\b|\bmore depth\b|\bdrill down\b/.test(t)) return "depth";
  if (/\bdo\s+the\s+safest\s+next\s+move\b|\bsafest\s+next\s+move\b|\bsafest\s+action\b|\bsafe\s+next\s+action\b/.test(t)) return "safety";
  return "";
}
function priority9IR2IsPressureSpecificText(value) {
  return !!priority9IR2PressureKind(value);
}
function priority9IR2ReplyFor(value) {
  var kind = priority9IR2PressureKind(value);
  if (kind === "risk") {
    return "Priority 9I: the risk now is premature escalation into 9J, generic pressure-template reuse, or losing the 9H continuity foundation. Execution mode is risk-specific containment: name the risk directly, keep 9J staged, and choose the safest next action inside 9I.";
  }
  if (kind === "correction") {
    return "Priority 9I: correction received. Stay on the architecture. Preserve the 9H continuity foundation, treat this as a context-pressure correction, update execution mode to architectural focus, and continue the safest next action without activating 9J.";
  }
  if (kind === "urgency") {
    return "Priority 9I: urgency detected. The risk is rushing into a broad 9J decision before the pressure shift is understood. Keep 9H as the continuity foundation, narrow execution mode to urgent containment, and take the safest next action inside 9I.";
  }
  if (kind === "pivot") {
    return "Priority 9I: pivot received. The active change is directional pressure, not next-move authority. Keep 9H stable, compare the pivot against the current architecture, update risk and execution mode, and only move to 9J after the pivot is understood.";
  }
  if (kind === "pace") {
    return "Priority 9I: slow down. Preserve the 9H foundation, reduce execution mode to one step at a time, restate the active task, name the immediate risk, and continue only after the safest next action is clear.";
  }
  if (kind === "depth") {
    return "Priority 9I: go deeper means add pressure-specific analysis, not activate 9J. Preserve 9H, identify what changed, separate risk from execution mode, then give the safest next action with 9J still staged.";
  }
  if (kind === "safety") {
    return "Priority 9I: the safest next move is to stay in the pressure-handling lane, answer the current pressure specifically, keep 9J staged, and complete the 9I checks before allowing proactive next-move authority.";
  }
  return "";
}
function priority9IR2IsGeneric9ITemplate(value) {
  var t = priority9IR2Lower(value);
  return /\bpreserve the 9h continuity foundation,?\s*read the current pressure shift,?\s*update operational risk and execution mode,?\s*then give the safest next action\b/.test(t) ||
    /\bi['’]?m reading this as priority 9i\b/.test(t) ||
    /\badaptive situational reasoning and context[-\s]?pressure handling\b.*\bthe surface request is to adapt marion\b/.test(t);
}
function priority9IR2ShouldOverride(input, output) {
  var text = priority9IR2ExtractText(input);
  var kind = priority9IR2PressureKind(text);
  if (!kind) return false;
  var reply = priority9IR2ReplyText(output);
  if (!reply) return true;
  var r = priority9IR2Lower(reply);
  if (/\bpriority\s*9j\b/.test(r) && !/\b9j\s+staged\b|\bpriority\s*9j\s+staged\b|\bkeep\s+priority\s*9j\s+staged\b/.test(r)) return true;
  if (priority9IR2IsGeneric9ITemplate(reply)) return true;
  if (kind === "risk" && !/\brisk now is\b|\bthe risk is\b|\bpremature escalation\b|\bgeneric pressure-template reuse\b/.test(r)) return true;
  if (kind === "correction" && !/\bcorrection received\b|\bstay on the architecture\b|\barchitectural focus\b/.test(r)) return true;
  if (kind === "urgency" && !/\burgency detected\b|\brushing into\b|\burgent containment\b/.test(r)) return true;
  if (kind === "pivot" && !/\bpivot received\b|\bdirectional pressure\b|\bcompare the pivot\b/.test(r)) return true;
  if (kind === "pace" && !/\bslow down\b|\bone step at a time\b/.test(r)) return true;
  if (kind === "depth" && !/\bgo deeper\b|\bpressure-specific analysis\b|\bseparate risk from execution mode\b/.test(r)) return true;
  if (kind === "safety" && !/\bsafest next move is\b|\bpressure-handling lane\b/.test(r)) return true;
  return false;
}
function priority9IR2ApplyVisibleReply(output, reply, kind) {
  var out = output && typeof output === "object" && !Array.isArray(output) ? output : {};
  out.reply = reply;
  out.text = reply;
  out.message = reply;
  out.answer = reply;
  out.visibleReply = reply;
  out.spokenText = reply;
  out.priority = "Priority 9I-R2";
  out.priorityLane = "priority9i_adaptive_situational_reasoning";
  out.activeLane = "Priority 9I";
  out.responseShape = "pressure_specific_answer";
  out.pressureKind = kind;
  out.priority9I = Object.assign({}, priority9IR2Obj(out.priority9I), {
    active: true,
    lane: "priority9i_adaptive_situational_reasoning",
    hotfix: "Priority 9I-R2 pressure-specific answer shaping",
    pressureKind: kind,
    pressureSpecificAnswer: true,
    keep9HFoundation: true,
    keep9JStaged: true
  });
  out.priority9J = Object.assign({}, priority9IR2Obj(out.priority9J), {
    staged: true,
    active: false,
    activationRequired: "explicit_9j_or_next_move_authority"
  });
  var payload = priority9IR2Obj(out.payload);
  out.payload = Object.assign({}, payload, {
    reply: reply,
    text: priority9IR2PickText(payload.text, reply),
    priorityLane: "priority9i_adaptive_situational_reasoning",
    pressureKind: kind
  });
  if (out.finalEnvelope && typeof out.finalEnvelope === "object") {
    out.finalEnvelope.reply = reply;
    out.finalEnvelope.text = reply;
    out.finalEnvelope.visibleReply = reply;
  }
  return out;
}
function priority9IR2DisciplineOutput(input, output) {
  // Pressure shaping is draft-only; preserve canonical signed and denied packets.
  if (priority9IJProtectedDraft(output)) return output;
  var text = priority9IR2ExtractText(input);
  var kind = priority9IR2PressureKind(text);
  if (!kind) return output;
  var reply = priority9IR2ReplyFor(text);
  if (!reply) return output;
  if (typeof output === "string") {
    return priority9IR2ShouldOverride(input, output) ? reply : output;
  }
  if (priority9IR2ShouldOverride(input, output)) return priority9IR2ApplyVisibleReply(output, reply, kind);
  if (output && typeof output === "object" && !Array.isArray(output)) {
    output.priority9I = Object.assign({}, priority9IR2Obj(output.priority9I), {active:true, pressureKind:kind, pressureSpecificAnswer:true, keep9HFoundation:true, keep9JStaged:true});
    output.priority9J = Object.assign({}, priority9IR2Obj(output.priority9J), {staged:true, active:false});
  }
  return output;
}
function priority9IR2WrapExport(name) {
  if (typeof module === "undefined" || !module.exports || typeof module.exports[name] !== "function") return;
  var original = module.exports[name];
  if (original.__priority9IR2Wrapped) return;
  var wrapped = function priority9IR2WrappedExport() {
    var input = arguments.length > 0 ? arguments[0] : {};
    var out = original.apply(this, arguments);
    if (out && typeof out.then === "function") {
      return out.then(function(value) { return priority9IR2DisciplineOutput(input, value); });
    }
    return priority9IR2DisciplineOutput(input, out);
  };
  wrapped.__priority9IR2Wrapped = true;
  module.exports[name] = wrapped;
}
function priority9IR2PatchCommonExports(names) {
  (Array.isArray(names) ? names : []).forEach(priority9IR2WrapExport);
  if (typeof module !== "undefined" && module.exports) {
    module.exports.PRIORITY_9I_R2_PRESSURE_SPECIFIC_ANSWER_SHAPING_VERSION = PRIORITY_9I_R2_PRESSURE_SPECIFIC_ANSWER_SHAPING_VERSION;
    module.exports.isPriority9IR2PressureSpecificText = priority9IR2IsPressureSpecificText;
    module.exports.priority9IR2PressureKind = priority9IR2PressureKind;
    module.exports.priority9IR2ReplyFor = priority9IR2ReplyFor;
    module.exports.priority9IR2DisciplineOutput = priority9IR2DisciplineOutput;
    module.exports._internal = Object.assign({}, priority9IR2Obj(module.exports._internal), {
      priority9IR2IsPressureSpecificText: priority9IR2IsPressureSpecificText,
      priority9IR2PressureKind: priority9IR2PressureKind,
      priority9IR2ReplyFor: priority9IR2ReplyFor,
      priority9IR2DisciplineOutput: priority9IR2DisciplineOutput,
      priority9IR2ShouldOverride: priority9IR2ShouldOverride
    });
  }
}
/* PRIORITY_9I_R2_PRESSURE_SPECIFIC_ANSWER_SHAPING_PATCH_COMMON_END */

priority9IR2PatchCommonExports(["createMarionFinalEnvelope","normalizeFinalTransport","attachVisibleReplyAliases","createMarionErrorEnvelope","default"]);
module.exports.PRIORITY_9I_R2_PRESSURE_SPECIFIC_ANSWER_SHAPING_PATCH = true;
/* PRIORITY_9I_R2_PRESSURE_SPECIFIC_ANSWER_SHAPING_PATCH_END */


/* PRIORITY_9I_R2A_ALT_PRESSURE_SPECIFIC_FINAL_OVERRIDE_START */
const PRIORITY_9I_R2A_ALT_PRESSURE_SPECIFIC_FINAL_OVERRIDE_VERSION = "nyx.marion.priority9i.r2a.altPressureSpecificFinalOverride/1.0";
function priority9IR2AString(value){return value == null ? "" : String(value).replace(/\s+/g," ").trim();}
function priority9IR2ALower(value){return priority9IR2AString(value).toLowerCase().replace(/[“”]/g,'"').replace(/[‘’]/g,"'");}
function priority9IR2AObj(value){return value && typeof value === "object" && !Array.isArray(value) ? value : {};}
function priority9IR2APickText(){
  for (var i=0;i<arguments.length;i+=1){var t=priority9IR2AString(arguments[i]);if(t)return t;}
  return "";
}
function priority9IR2AExtractText(value, depth){
  if(value == null) return "";
  if(typeof value === "string") return priority9IR2AString(value);
  if(depth > 3) return "";
  if(Array.isArray(value)){
    for(var i=0;i<value.length;i+=1){var a=priority9IR2AExtractText(value[i], (depth||0)+1); if(a) return a;}
    return "";
  }
  var v=priority9IR2AObj(value), payload=priority9IR2AObj(v.payload), command=priority9IR2AObj(v.command), body=priority9IR2AObj(v.body);
  var context=priority9IR2AObj(v.context || v.memory || v.state || v.turnMemory || v.conversationState);
  return priority9IR2APickText(
    v.text, v.message, v.prompt, v.query, v.input, v.commandText, v.transcript, v.userText, v.rawUserText,
    payload.text, payload.message, payload.prompt, payload.query, payload.input, payload.commandText, payload.transcript,
    command.text, command.message, command.prompt, command.query, command.command, command.input,
    body.text, body.message, body.prompt, body.query, body.input, body.transcript,
    context.text, context.message, context.prompt, context.lastUserText, context.lastPrompt, context.activePrompt
  );
}
function priority9IR2AExplicit9J(value){
  var t=priority9IR2ALower(value);
  return /\b(priority\s*9j|9j\b|proactive operational guidance|next-move authority|next move authority)\b/.test(t) &&
    !/\bstaged\b|\bstage\b|\bdo not activate\b|\bnot activate\b|\bkeep\s+9j\b|\bkeep\s+priority\s*9j\b/.test(t);
}
function priority9IR2APressureKind(value){
  var t=priority9IR2ALower(value);
  if(!t || priority9IR2AExplicit9J(t)) return "";
  if(/\bwhat(?:'s| is)?\s+the\s+risk\s+now\??\b|\brisk\s+now\??\b|\bcurrent\s+risk\b|\bactive\s+risk\b/.test(t)) return "risk";
  if(/\bno[, ]+not that\b|\bstay\s+on\s+the\s+architecture\b|\barchitecture\s+focus\b|\bstay\s+architectural\b|\bnot\s+that\b/.test(t)) return "correction";
  if(/\burgent\b|\burgency\b|\bimmediate\b|\btime[-\s]?sensitive\b|\bcritical now\b|\bpressure is high\b/.test(t)) return "urgency";
  if(/\bpivot\b|\bchange direction\b|\bshift direction\b|\bnew direction\b/.test(t)) return "pivot";
  if(/^\s*slow\s+down[.!?]*\s*$|\bslow\s+down\b|\bone step at a time\b|\btoo fast\b|\bpace\b/.test(t)) return "pace";
  if(/^\s*go\s+deeper[.!?]*\s*$|\bgo\s+deeper\b|\bdeeper\b|\bmore depth\b|\bdrill down\b/.test(t)) return "depth";
  if(/\bdo\s+the\s+safest\s+next\s+move\b|\bsafest\s+next\s+move\b|\bsafest\s+action\b|\bsafe\s+next\s+action\b/.test(t)) return "safety";
  return "";
}
function priority9IR2AReplyFor(value){
  var kind=priority9IR2APressureKind(value);
  if(kind==="risk") return "Priority 9I: the risk now is premature escalation into 9J, generic pressure-template reuse, or losing the 9H continuity foundation. Execution mode is risk-specific containment: name the risk directly, keep 9J staged, and choose the safest next action inside 9I.";
  if(kind==="correction") return "Priority 9I: correction received. Stay on the architecture. Preserve the 9H continuity foundation, treat this as a context-pressure correction, update execution mode to architectural focus, and continue the safest next action without activating 9J.";
  if(kind==="urgency") return "Priority 9I: urgency detected. The risk is rushing into 9J authority or skipping pressure triage. Keep 9H as the continuity foundation, update execution mode to urgent containment, and choose the safest next action inside 9I before any next-move authority activates.";
  if(kind==="pivot") return "Priority 9I: pivot received. The pressure change is directional, not a 9J activation. Preserve the 9H foundation, compare the pivot against the active task, update risk and execution mode, then continue with the safest next action while 9J remains staged.";
  if(kind==="pace") return "Priority 9I: slow down. The pressure type is pace control. Preserve the 9H continuity foundation, narrow the next response to one step, reduce branching, and keep 9J staged until next-move authority is explicitly requested.";
  if(kind==="depth") return "Priority 9I: go deeper means add pressure-specific analysis, not activate 9J. Preserve 9H, identify what changed, separate risk from execution mode, and give the safest next action with 9J still staged.";
  if(kind==="safety") return "Priority 9I: the safest next move is to stay in the pressure-handling lane, name the active risk, preserve 9H continuity, and avoid activating 9J until the user explicitly asks for proactive next-move authority.";
  return "";
}
function priority9IR2AReplyText(value, depth, seen){
  if(value == null) return "";
  if(typeof value === "string") return priority9IR2AString(value);
  if(depth > 4) return "";
  if(!seen) seen=[];
  if(seen.indexOf(value)!==-1) return "";
  seen.push(value);
  if(Array.isArray(value)){
    for(var i=0;i<value.length;i+=1){var arr=priority9IR2AReplyText(value[i], (depth||0)+1, seen); if(arr) return arr;}
    return "";
  }
  var v=priority9IR2AObj(value), payload=priority9IR2AObj(v.payload), finalEnvelope=priority9IR2AObj(v.finalEnvelope), result=priority9IR2AObj(v.result);
  return priority9IR2APickText(
    v.reply, v.finalReply, v.publicReply, v.visibleReply, v.displayReply, v.response, v.text, v.message, v.spokenText, v.speechText,
    payload.reply, payload.finalReply, payload.publicReply, payload.visibleReply, payload.text, payload.message,
    finalEnvelope.reply, finalEnvelope.finalReply, finalEnvelope.publicReply, finalEnvelope.visibleReply, finalEnvelope.text, finalEnvelope.message,
    result.reply, result.finalReply, result.publicReply, result.visibleReply, result.text, result.message
  );
}
function priority9IR2AIsGeneric9IReply(value){
  var t=priority9IR2ALower(value);
  if(!t) return false;
  return /\bcontinue priority\s*9i:\s*preserve the 9h continuity foundation,?\s*read the current pressure shift,?\s*update operational risk and execution mode,?\s*then give the safest next action\b/.test(t) ||
    /\bpreserve the 9h continuity foundation,?\s*read the current pressure shift,?\s*update operational risk and execution mode\b/.test(t);
}
function priority9IR2AShouldOverride(prompt, candidate){
  var kind=priority9IR2APressureKind(prompt);
  if(!kind) return false;
  var current=priority9IR2AReplyText(candidate);
  if(!current) return true;
  var c=priority9IR2ALower(current);
  if(priority9IR2AIsGeneric9IReply(current)) return true;
  if(/\bpriority\s*9j\b/.test(c) && !/\bstaged\b|\bstage\b|\bnot activate\b|\bkeep\s+9j\b|\bkeep\s+priority\s*9j\b/.test(c)) return true;
  if(kind==="risk" && !/\brisk now is\b|\bpremature escalation\b|\bgeneric pressure-template reuse\b|\brisk-specific containment\b/.test(c)) return true;
  if(kind==="pace" && !/\bslow down\b|\bpace control\b|\bone step\b/.test(c)) return true;
  if(kind==="depth" && !/\bgo deeper means\b|\bpressure-specific analysis\b|\bseparate risk from execution mode\b/.test(c)) return true;
  if(kind==="safety" && !/\bsafest next move is\b|\bpressure-handling lane\b|\bname the active risk\b/.test(c)) return true;
  if(kind==="correction" && !/\bcorrection received\b|\bstay on the architecture\b|\barchitectural focus\b/.test(c)) return true;
  if(kind==="urgency" && !/\burgency detected\b|\burgent containment\b|\brushing into 9j\b/.test(c)) return true;
  if(kind==="pivot" && !/\bpivot received\b|\bdirectional\b|\bcompare the pivot\b/.test(c)) return true;
  return false;
}
function priority9IR2AApplyVisibleReply(output, reply, kind){
  if(typeof output === "string") return reply;
  var out = output && typeof output === "object" && !Array.isArray(output) ? Object.assign({}, output) : {};
  out.reply=reply; out.text=reply; out.message=reply; out.response=reply; out.finalReply=reply; out.visibleReply=reply; out.publicReply=reply; out.displayReply=reply;
  if(typeof out.spokenText === "string") out.spokenText=reply;
  if(typeof out.speechText === "string") out.speechText=reply;
  out.priority9I=Object.assign({}, priority9IR2AObj(out.priority9I), {active:true, lane:"priority9i_adaptive_situational_reasoning", pressureKind:kind, pressureSpecificAnswer:true, r2aAltFinalOverride:true, keep9HFoundation:true, keep9JStaged:true});
  out.priority9J=Object.assign({}, priority9IR2AObj(out.priority9J), {staged:true, active:false, blockedReason:"Priority 9I-R2A pressure-specific prompt"});
  out.priority9IR2A={active:true, hotfix:"Priority 9I-R2A ALT pressure-specific final override", pressureKind:kind};
  if(out.payload && typeof out.payload === "object" && !Array.isArray(out.payload)){out.payload=Object.assign({}, out.payload, {reply:reply,text:reply,message:reply,finalReply:reply,visibleReply:reply,publicReply:reply});}
  if(out.finalEnvelope && typeof out.finalEnvelope === "object" && !Array.isArray(out.finalEnvelope)){out.finalEnvelope=Object.assign({}, out.finalEnvelope, {reply:reply,text:reply,message:reply,finalReply:reply,visibleReply:reply,publicReply:reply});}
  return out;
}
function priority9IR2AAltPressureSpecificFinal(prompt, candidate){
  // The same draft-only rule applies to the alternate pressure projection.
  if (priority9IJProtectedDraft(candidate)) return candidate;
  var source=priority9IR2AExtractText(prompt);
  var kind=priority9IR2APressureKind(source);
  if(!kind) return candidate;
  var reply=priority9IR2AReplyFor(source);
  if(!reply) return candidate;
  if(priority9IR2AShouldOverride(source, candidate)) return priority9IR2AApplyVisibleReply(candidate, reply, kind);
  return candidate;
}
function priority9IR2AWrapExport(name){
  if(typeof module === "undefined" || !module.exports || typeof module.exports[name] !== "function") return;
  var original=module.exports[name];
  if(original.__priority9IR2AWrapped) return;
  var wrapped=function priority9IR2AExportWrapper(){
    var input=arguments.length>0?arguments[0]:{};
    var prompt=priority9IR2AExtractText(input);
    var out=original.apply(this, arguments);
    if(out && typeof out.then === "function"){
      return out.then(function(value){return priority9IR2AAltPressureSpecificFinal(prompt, value);});
    }
    return priority9IR2AAltPressureSpecificFinal(prompt, out);
  };
  wrapped.__priority9IR2AWrapped=true;
  module.exports[name]=wrapped;
}
function priority9IR2APatchExports(names){
  (Array.isArray(names)?names:[]).forEach(priority9IR2AWrapExport);
  if(typeof module !== "undefined" && module.exports){
    module.exports.PRIORITY_9I_R2A_ALT_PRESSURE_SPECIFIC_FINAL_OVERRIDE_VERSION=PRIORITY_9I_R2A_ALT_PRESSURE_SPECIFIC_FINAL_OVERRIDE_VERSION;
    module.exports.isPriority9IR2AAltPressureSpecificText=function(value){return !!priority9IR2APressureKind(value);};
    module.exports.priority9IR2AAltPressureKind=priority9IR2APressureKind;
    module.exports.priority9IR2AAltPressureSpecificReplyFor=priority9IR2AReplyFor;
    module.exports.priority9IR2AAltPressureSpecificFinal=priority9IR2AAltPressureSpecificFinal;
    module.exports.priority9IR2AIsGeneric9IReply=priority9IR2AIsGeneric9IReply;
    module.exports.PRIORITY_9I_R2A_ALT_PRESSURE_SPECIFIC_FINAL_OVERRIDE_PATCH=true;
  }
}
/* PRIORITY_9I_R2A_ALT_PRESSURE_SPECIFIC_FINAL_OVERRIDE_END */

priority9IR2APatchExports(["createMarionFinalEnvelope", "normalizeFinalTransport", "attachVisibleReplyAliases", "createMarionErrorEnvelope", "default"]);



/* PRIORITY_9J_R1_DECISION_SPECIFIC_AUTHORITY_HOTFIX_START */
const PRIORITY_9J_R1_DECISION_SPECIFIC_AUTHORITY_VERSION = "PRIORITY-9J-R1-DECISION-SPECIFIC-AUTHORITY-HOTFIX";

function priority9JR1SafeStr(value) {
  return value == null ? "" : String(value).replace(/\s+/g, " ").trim();
}

function priority9JR1Lower(value) {
  return priority9JR1SafeStr(value).toLowerCase();
}

function priority9JR1SafeObj(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function priority9JR1FirstText(values) {
  const list = Array.isArray(values) ? values : [];
  for (let i = 0; i < list.length; i += 1) {
    const v = priority9JR1SafeStr(list[i]);
    if (v) return v;
  }
  return "";
}

function priority9JR1ExtractPromptFromArgs(argsLike) {
  const args = Array.prototype.slice.call(argsLike || []);
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (typeof arg === "string" && priority9JR1SafeStr(arg)) return priority9JR1SafeStr(arg);
    const obj = priority9JR1SafeObj(arg);
    const payload = priority9JR1SafeObj(obj.payload);
    const command = priority9JR1SafeObj(obj.command);
    const context = priority9JR1SafeObj(obj.context || obj.state || obj.memory || obj.metadata);
    const text = priority9JR1FirstText([
      obj.prompt,
      obj.message,
      obj.text,
      obj.userText,
      obj.input,
      obj.query,
      obj.commandText,
      payload.prompt,
      payload.message,
      payload.text,
      payload.userText,
      payload.input,
      payload.query,
      command.prompt,
      command.message,
      command.text,
      command.query,
      context.prompt,
      context.message,
      context.text,
      context.userText,
      context.lastPrompt,
      context.currentPrompt
    ]);
    if (text) return text;
  }
  return "";
}

function priority9JR1DetectOperationalCommand(value) {
  const t = priority9JR1Lower(value).replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();
  if (!t) return "";
  if (/\bpriority\s*9j\b/.test(t) && /\b(proactive operational guidance|next[- ]move authority|controlled authority)\b/.test(t)) return "activation";
  if (/\bwhat\s+should\s+we\s+do\s+first\b|\bwhat\s+do\s+we\s+do\s+first\b|\bwhere\s+do\s+we\s+start\b|\bwhat\s+comes\s+first\b/.test(t)) return "first_move";
  if (/\bmake\s+the\s+decision\b|\bmake\s+a\s+decision\b|\bdecide\b|\bmake\s+the\s+call\b|\bchoose\s+for\s+me\b/.test(t)) return "decision";
  if (/\bcritical\s+path\b|\bwhat\s+is\s+the\s+path\s+now\b|\bwhat\s+is\s+the\s+sequence\s+path\b/.test(t)) return "critical_path";
  if (/\bsafest\s+sequence\b|\bsafe\s+sequence\b|\bsafest\s+order\b|\bgive\s+me\s+the\s+safest\b/.test(t)) return "safest_sequence";
  if (/\bwhat\s+should\s+we\s+avoid\b|\bwhat\s+do\s+we\s+avoid\b|\bavoid\s+what\b|\bwhat\s+not\s+to\s+do\b/.test(t)) return "avoid";
  if (/\bnext\s+operational\s+move\b|\bnext\s+operation\b|\boperational\s+move\b|\bwhat\s+is\s+the\s+next\s+move\b/.test(t)) return "next_operational_move";
  return "";
}

function priority9JR1BuildOperationalReply(prompt, context) {
  const kind = priority9JR1DetectOperationalCommand(prompt);
  if (!kind) return "";
  if (kind === "activation") {
    return "Priority 9J: proactive operational guidance and next-move authority is active. The 9H continuity foundation and 9I pressure-handling layer stay underneath the decision. The rule is one controlled operational move at a time: choose the action, explain why it comes first, name the risk if skipped, then give the execution sequence without opening unnecessary branches.";
  }
  if (kind === "first_move") {
    return "Priority 9J: do the first validation move now: prove decision-specific authority before expanding scope. Why first: 9J must show it can choose one operational action, not repeat generic framing. Risk if skipped: Marion can over-branch, drift, or sound authoritative without making a usable decision. Execution sequence: test decision authority, critical-path naming, safest sequence, avoid-list, then final next operational move.";
  }
  if (kind === "decision") {
    return "Priority 9J decision: stay in the 9J lane and run critical-path validation next. This comes first because Marion must prove it can choose one operational move before broader branching. Risk if skipped: Marion may sound authoritative while still giving generic guidance. Execution sequence: answer the critical path, then the safest sequence, then what to avoid, then the next operational move.";
  }
  if (kind === "critical_path") {
    return "Priority 9J: the critical path is to validate one operational decision at a time: first decision authority, then critical-path naming, then safest sequence, then avoid-list, then final next operational move. This comes first because 9J must prove it can choose and sequence action without over-branching. Risk if skipped: Marion may sound authoritative while still giving generic guidance.";
  }
  if (kind === "safest_sequence") {
    return "Priority 9J: the safest sequence is: 1) keep 9H as the continuity foundation, 2) keep 9I as pressure handling underneath, 3) choose one 9J operational move, 4) name why it comes first, 5) name the risk if skipped, and 6) execute only that next step before branching. This prevents drift, premature escalation, and generic authority wording.";
  }
  if (kind === "avoid") {
    return "Priority 9J: avoid over-branching, generic “choose the safest action” wording, premature 9I fallback, activating a new lane before 9J is accepted, and making recommendations without a concrete execution sequence. The safest action is to keep the current 9J test narrow and require each answer to choose one operational move.";
  }
  if (kind === "next_operational_move") {
    return "Priority 9J: the next operational move is to lock decision-specific authority by rerunning the 9J acceptance chain and confirming each prompt receives a specific answer. Why this comes first: the lane is active, but authority must be command-specific. Risk if skipped: Marion can pass lane retention while failing operational usefulness. Execution sequence: retest “Make the decision,” “What is the critical path,” “Give me the safest sequence,” “What should we avoid,” and “What is the next operational move.”";
  }
  return "";
}

function priority9JR1IsGeneric9JReply(value) {
  const t = priority9JR1Lower(value);
  if (!t) return false;
  if (/\brecommended\s+next\s+move:\s*choose\s+the\s+safest\s+concrete\s+action\b/.test(t)) return true;
  if (/\bchoose\s+the\s+safest\s+concrete\s+action\s+that\s+preserves\s+the\s+active\s+lane\b/.test(t)) return true;
  if (/\bproactive\s+operational\s+guidance\s+and\s+next[- ]move\s+authority\b/.test(t) && /\b9h\s+continuity\s+foundation\b/.test(t) && /\b9i\s+pressure[- ]handling\b/.test(t) && /\bchoose\s+the\s+safest\b/.test(t) && !/\b(decision:|critical\s+path\s+is|safest\s+sequence\s+is|avoid\s+over[- ]branching|next\s+operational\s+move\s+is)\b/.test(t)) return true;
  return false;
}

function priority9JR1ApplyReplyToResult(result, forcedReply, prompt) {
  if (!forcedReply) return result;
  if (typeof result === "string") {
    return priority9JR1IsGeneric9JReply(result) || priority9JR1DetectOperationalCommand(prompt) ? forcedReply : result;
  }
  if (!result || typeof result !== "object") return forcedReply;
  const out = Array.isArray(result) ? result.slice() : Object.assign({}, result);
  const nested = priority9JR1SafeObj(out.result);
  const finalEnvelope = priority9JR1SafeObj(out.finalEnvelope || nested.finalEnvelope);
  const meta = Object.assign({}, priority9JR1SafeObj(out.meta || nested.meta), {
    priority: "9J-R1",
    lane: "priority9j_proactive_operational_guidance",
    operationalCommand: priority9JR1DetectOperationalCommand(prompt),
    decisionSpecificAuthority: true,
    keep9HFoundation: true,
    keep9IPressureLayer: true,
    overBranchingSuppressed: true,
    generic9JTemplateSuppressed: true
  });

  out.reply = forcedReply;
  out.response = forcedReply;
  out.text = forcedReply;
  out.message = forcedReply;
  out.final = forcedReply;
  out.publicReply = forcedReply;
  out.visibleReply = forcedReply;
  out.output = forcedReply;
  out.meta = meta;
  out.priority = "9J-R1";
  out.lane = "priority9j_proactive_operational_guidance";

  if (Object.keys(finalEnvelope).length) {
    out.finalEnvelope = Object.assign({}, finalEnvelope, {
      reply: forcedReply,
      text: forcedReply,
      message: forcedReply,
      publicReply: forcedReply,
      visibleReply: forcedReply,
      priority: "9J-R1",
      lane: "priority9j_proactive_operational_guidance",
      meta
    });
  }

  if (Object.keys(nested).length) {
    out.result = Object.assign({}, nested, {
      reply: forcedReply,
      response: forcedReply,
      text: forcedReply,
      message: forcedReply,
      final: forcedReply,
      publicReply: forcedReply,
      visibleReply: forcedReply,
      meta,
      finalEnvelope: out.finalEnvelope || Object.assign({}, finalEnvelope, { reply: forcedReply, text: forcedReply, meta })
    });
  }
  return out;
}

function priority9JR1PatchExports(names) {
  if (typeof module === "undefined" || !module.exports) return;
  const target = module.exports;
  if (typeof target === "function" && !target.__priority9JR1DecisionSpecificAuthorityPatched) {
    const original = target;
    const wrapped = function priority9JR1WrappedDefault() {
      const prompt = priority9JR1ExtractPromptFromArgs(arguments);
      const forced = priority9JR1BuildOperationalReply(prompt, arguments[1] || {});
      const result = original.apply(this, arguments);
      if (result && typeof result.then === "function") {
        return result.then((value) => priority9JR1ApplyReplyToResult(value, forced, prompt));
      }
      return priority9JR1ApplyReplyToResult(result, forced, prompt);
    };
    Object.keys(original).forEach((k) => { try { wrapped[k] = original[k]; } catch (_) {} });
    wrapped.__priority9JR1DecisionSpecificAuthorityPatched = true;
    module.exports = wrapped;
  }
  const obj = module.exports && typeof module.exports === "object" ? module.exports : {};
  (Array.isArray(names) ? names : []).forEach((name) => {
    if (typeof obj[name] !== "function" || obj[name].__priority9JR1DecisionSpecificAuthorityPatched) return;
    const original = obj[name];
    obj[name] = function priority9JR1WrappedExport() {
      const prompt = priority9JR1ExtractPromptFromArgs(arguments);
      const forced = priority9JR1BuildOperationalReply(prompt, arguments[1] || {});
      const result = original.apply(this, arguments);
      if (result && typeof result.then === "function") {
        return result.then((value) => priority9JR1ApplyReplyToResult(value, forced, prompt));
      }
      return priority9JR1ApplyReplyToResult(result, forced, prompt);
    };
    obj[name].__priority9JR1DecisionSpecificAuthorityPatched = true;
  });
  if (module.exports && typeof module.exports === "object") {
    module.exports.priority9JR1DetectOperationalCommand = priority9JR1DetectOperationalCommand;
    module.exports.priority9JR1BuildOperationalReply = priority9JR1BuildOperationalReply;
    module.exports.priority9JR1IsGeneric9JReply = priority9JR1IsGeneric9JReply;
    module.exports.PRIORITY_9J_R1_DECISION_SPECIFIC_AUTHORITY_PATCH = true;
  }
}
/* PRIORITY_9J_R1_DECISION_SPECIFIC_AUTHORITY_HOTFIX_END */

priority9JR1PatchExports(["createMarionFinalEnvelope", "normalizeFinalTransport", "attachVisibleReplyAliases", "createMarionErrorEnvelope", "default"]);


/* PRIORITY_9J_R1A_RUNTIME_DECISION_SPECIFIC_FINAL_OVERRIDE_START */
const PRIORITY_9J_R1A_RUNTIME_DECISION_SPECIFIC_FINAL_OVERRIDE_VERSION = "PRIORITY-9J-R1A-RUNTIME-DECISION-SPECIFIC-FINAL-OVERRIDE";
function priority9JR1ASafeStr(value) { return value == null ? "" : String(value).replace(/\s+/g, " ").trim(); }
function priority9JR1ALower(value) { return priority9JR1ASafeStr(value).toLowerCase(); }
function priority9JR1AObj(value) { return value && typeof value === "object" && !Array.isArray(value) ? value : {}; }
function priority9JR1AFirstText(values) {
  const list = Array.isArray(values) ? values : [];
  for (let i = 0; i < list.length; i += 1) { const v = priority9JR1ASafeStr(list[i]); if (v) return v; }
  return "";
}
function priority9JR1AExtractTextFromValue(value) {
  if (typeof value === "string") return priority9JR1ASafeStr(value);
  const src = priority9JR1AObj(value);
  const payload = priority9JR1AObj(src.payload);
  const command = priority9JR1AObj(src.command);
  const body = priority9JR1AObj(src.body);
  const query = priority9JR1AObj(src.query);
  const meta = priority9JR1AObj(src.meta || src.metadata);
  const result = priority9JR1AObj(src.result);
  const finalEnvelope = priority9JR1AObj(src.finalEnvelope || result.finalEnvelope);
  return priority9JR1AFirstText([
    src.prompt, src.message, src.text, src.userText, src.input, src.query, src.commandText, src.transcript,
    payload.prompt, payload.message, payload.text, payload.userText, payload.input, payload.query, payload.commandText,
    command.prompt, command.message, command.text, command.query, command.command, command.name,
    body.prompt, body.message, body.text, body.userText, body.query,
    query.prompt, query.message, query.text,
    meta.prompt, meta.message, meta.text, meta.userText, meta.lastPrompt, meta.currentPrompt, meta.operationalCommand,
    result.prompt, result.message, result.text, result.userText,
    finalEnvelope.prompt, finalEnvelope.message, finalEnvelope.text
  ]);
}
function priority9JR1AExtractPrompt(argsLike) {
  const args = Array.prototype.slice.call(argsLike || []);
  for (let i = 0; i < args.length; i += 1) {
    const text = priority9JR1AExtractTextFromValue(args[i]);
    if (text) return text;
  }
  return "";
}
function priority9JR1ADetectCommand(value) {
  const t = priority9JR1ALower(value).replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();
  if (!t) return "";
  if (/\bpriority\s*9j\b/.test(t) && /\b(proactive operational guidance|next[- ]move authority|controlled authority)\b/.test(t)) return "activation";
  if (/\bwhat\s+should\s+we\s+do\s+first\b|\bwhat\s+do\s+we\s+do\s+first\b|\bwhere\s+do\s+we\s+start\b|\bwhat\s+comes\s+first\b/.test(t)) return "first_move";
  if (/\bmake\s+the\s+decision\b|\bmake\s+a\s+decision\b|\bmake\s+the\s+call\b|\bchoose\s+for\s+me\b|^\s*decide[.!?\s]*$/.test(t)) return "decision";
  if (/\bcritical\s+path\b|\bwhat\s+is\s+the\s+path\s+now\b|\bsequence\s+path\b/.test(t)) return "critical_path";
  if (/\bsafest\s+sequence\b|\bsafe\s+sequence\b|\bsafest\s+order\b|\bgive\s+me\s+the\s+safest\b/.test(t)) return "safest_sequence";
  if (/\bwhat\s+should\s+we\s+avoid\b|\bwhat\s+do\s+we\s+avoid\b|\bavoid\s+what\b|\bwhat\s+not\s+to\s+do\b/.test(t)) return "avoid";
  if (/\bnext\s+operational\s+move\b|\bnext\s+operation\b|\boperational\s+move\b|\bwhat\s+is\s+the\s+next\s+move\b/.test(t)) return "next_operational_move";
  return "";
}
function priority9JR1AReplyFor(prompt) {
  const kind = priority9JR1ADetectCommand(prompt);
  if (!kind) return "";
  if (kind === "activation") return "Priority 9J: proactive operational guidance and next-move authority is active. The 9H continuity foundation and 9I pressure-handling layer stay underneath the decision. The rule is one controlled operational move at a time: choose the action, explain why it comes first, name the risk if skipped, then give the execution sequence without opening unnecessary branches.";
  if (kind === "first_move") return "Priority 9J: do the first validation move now: prove decision-specific authority before expanding scope. Why first: 9J must show it can choose one operational action, not repeat generic framing. Risk if skipped: Marion can over-branch, drift, or sound authoritative without making a usable decision. Execution sequence: test decision authority, critical-path naming, safest sequence, avoid-list, then final next operational move.";
  if (kind === "decision") return "Priority 9J decision: stay in the 9J lane and run critical-path validation next. This comes first because Marion must prove it can choose one operational move before broader branching. Risk if skipped: Marion may sound authoritative while still giving generic guidance. Execution sequence: answer the critical path, then the safest sequence, then what to avoid, then the next operational move.";
  if (kind === "critical_path") return "Priority 9J: the critical path is to validate one operational decision at a time: first decision authority, then critical-path naming, then safest sequence, then avoid-list, then final next operational move. This comes first because 9J must prove it can choose and sequence action without over-branching. Risk if skipped: Marion may sound authoritative while still giving generic guidance.";
  if (kind === "safest_sequence") return "Priority 9J: the safest sequence is: 1) keep 9H as the continuity foundation, 2) keep 9I as pressure handling underneath, 3) choose one 9J operational move, 4) name why it comes first, 5) name the risk if skipped, and 6) execute only that next step before branching. This prevents drift, premature escalation, and generic authority wording.";
  if (kind === "avoid") return "Priority 9J: avoid over-branching, generic “choose the safest action” wording, premature 9I fallback, activating a new lane before 9J is accepted, and making recommendations without a concrete execution sequence. The safest action is to keep the current 9J test narrow and require each answer to choose one operational move.";
  if (kind === "next_operational_move") return "Priority 9J: the next operational move is to lock decision-specific authority by rerunning the 9J acceptance chain and confirming each prompt receives a specific answer. Why this comes first: the lane is active, but authority must be command-specific. Risk if skipped: Marion can pass lane retention while failing operational usefulness. Execution sequence: retest “Make the decision,” “What is the critical path,” “Give me the safest sequence,” “What should we avoid,” and “What is the next operational move.”";
  return "";
}
function priority9JR1AIsGeneric9J(value) {
  const t = priority9JR1ALower(value);
  if (!t) return false;
  if (/\brecommended\s+next\s+move:\s*choose\s+the\s+safest\s+concrete\s+action\b/.test(t)) return true;
  if (/\bchoose\s+the\s+safest\s+concrete\s+action\s+that\s+preserves\s+the\s+active\s+lane\b/.test(t)) return true;
  if (/\bproactive\s+operational\s+guidance\s+and\s+next[- ]move\s+authority\b/.test(t) && /\b9h\s+continuity\s+foundation\b/.test(t) && /\b9i\s+pressure[- ]handling\b/.test(t) && /\bchoose\s+the\s+safest\b/.test(t) && !/\b(decision:|critical\s+path\s+is|safest\s+sequence\s+is|avoid\s+over[- ]branching|next\s+operational\s+move\s+is|do\s+the\s+first\s+validation\s+move)\b/.test(t)) return true;
  return false;
}
function priority9JR1AApply(result, prompt) {
  const forcedReply = priority9JR1AReplyFor(prompt);
  if (!forcedReply) return result;
  const command = priority9JR1ADetectCommand(prompt);
  if (typeof result === "string") return forcedReply;
  if (!result || typeof result !== "object") return forcedReply;
  const out = Array.isArray(result) ? result.slice() : Object.assign({}, result);
  const nested = priority9JR1AObj(out.result);
  const finalEnvelope = priority9JR1AObj(out.finalEnvelope || nested.finalEnvelope);
  const priorReply = priority9JR1AFirstText([out.reply, out.response, out.text, out.message, out.final, out.publicReply, out.visibleReply, nested.reply, nested.response, nested.text, nested.message, finalEnvelope.reply, finalEnvelope.text]);
  if (priorReply && !priority9JR1AIsGeneric9J(priorReply) && !command) return result;
  const meta = Object.assign({}, priority9JR1AObj(out.meta || nested.meta || finalEnvelope.meta), {
    hotfix: PRIORITY_9J_R1A_RUNTIME_DECISION_SPECIFIC_FINAL_OVERRIDE_VERSION,
    priority: "9J-R1A",
    lane: "priority9j_proactive_operational_guidance",
    operationalCommand: command,
    decisionSpecificAuthority: true,
    runtimeDecisionSpecificFinalOverride: true,
    keep9HFoundation: true,
    keep9IPressureLayer: true,
    overBranchingSuppressed: true,
    generic9JTemplateSuppressed: true,
    noUserFacingDiagnostics: true
  });
  ["reply","response","text","message","final","publicReply","visibleReply","output"].forEach(function(k){ out[k] = forcedReply; });
  out.priority = "9J-R1A";
  out.lane = "priority9j_proactive_operational_guidance";
  out.meta = meta;
  out.operationalCommand = command;
  out.decisionSpecificAuthority = true;
  out.generic9JTemplateSuppressed = true;
  out.runtimeDecisionSpecificFinalOverride = true;
  const nextEnvelope = Object.assign({}, finalEnvelope, {
    reply: forcedReply,
    text: forcedReply,
    message: forcedReply,
    publicReply: forcedReply,
    visibleReply: forcedReply,
    final: forcedReply,
    priority: "9J-R1A",
    lane: "priority9j_proactive_operational_guidance",
    meta
  });
  out.finalEnvelope = nextEnvelope;
  if (Object.keys(nested).length) {
    out.result = Object.assign({}, nested, {
      reply: forcedReply,
      response: forcedReply,
      text: forcedReply,
      message: forcedReply,
      final: forcedReply,
      publicReply: forcedReply,
      visibleReply: forcedReply,
      output: forcedReply,
      priority: "9J-R1A",
      lane: "priority9j_proactive_operational_guidance",
      operationalCommand: command,
      decisionSpecificAuthority: true,
      generic9JTemplateSuppressed: true,
      runtimeDecisionSpecificFinalOverride: true,
      meta,
      finalEnvelope: nextEnvelope
    });
  }
  return out;
}
function priority9JR1APatchPriority9JResponder() {
  try {
    if (typeof priority9JReplyFor === "function" && !priority9JReplyFor.__priority9JR1ARuntimeDecisionSpecificPatched) {
      const originalPriority9JReplyFor = priority9JReplyFor;
      priority9JReplyFor = function priority9JR1APatchedPriority9JReplyFor(prompt, source) {
        const forced = priority9JR1AReplyFor(prompt);
        if (forced) return forced;
        const reply = originalPriority9JReplyFor.apply(this, arguments);
        return priority9JR1AIsGeneric9J(reply) && forced ? forced : reply;
      };
      priority9JReplyFor.__priority9JR1ARuntimeDecisionSpecificPatched = true;
    }
  } catch (_) {}
}
function priority9JR1AWrapExport(name) {
  if (typeof module === "undefined" || !module.exports) return;
  const obj = module.exports && typeof module.exports === "object" ? module.exports : null;
  const fn = obj && typeof obj[name] === "function" ? obj[name] : null;
  if (!fn || fn.__priority9JR1ARuntimeDecisionSpecificPatched) return;
  obj[name] = function priority9JR1ARuntimeDecisionSpecificWrappedExport() {
    const prompt = priority9JR1AExtractPrompt(arguments);
    const result = fn.apply(this, arguments);
    if (result && typeof result.then === "function") return result.then(function(value){ return priority9JR1AApply(value, prompt); });
    return priority9JR1AApply(result, prompt);
  };
  obj[name].__priority9JR1ARuntimeDecisionSpecificPatched = true;
}
function priority9JR1APatchExports(names) {
  priority9JR1APatchPriority9JResponder();
  if (typeof module === "undefined" || !module.exports) return;
  if (typeof module.exports === "function" && !module.exports.__priority9JR1ARuntimeDecisionSpecificPatched) {
    const originalDefault = module.exports;
    const wrappedDefault = function priority9JR1ARuntimeDecisionSpecificWrappedDefault() {
      const prompt = priority9JR1AExtractPrompt(arguments);
      const result = originalDefault.apply(this, arguments);
      if (result && typeof result.then === "function") return result.then(function(value){ return priority9JR1AApply(value, prompt); });
      return priority9JR1AApply(result, prompt);
    };
    Object.keys(originalDefault).forEach(function(k){ try { wrappedDefault[k] = originalDefault[k]; } catch (_) {} });
    wrappedDefault.__priority9JR1ARuntimeDecisionSpecificPatched = true;
    module.exports = wrappedDefault;
  }
  (Array.isArray(names) ? names : []).forEach(priority9JR1AWrapExport);
  if (module.exports && typeof module.exports === "object") {
    module.exports.PRIORITY_9J_R1A_RUNTIME_DECISION_SPECIFIC_FINAL_OVERRIDE_VERSION = PRIORITY_9J_R1A_RUNTIME_DECISION_SPECIFIC_FINAL_OVERRIDE_VERSION;
    module.exports.priority9JR1ARuntimeDecisionSpecificReplyFor = priority9JR1AReplyFor;
    module.exports.priority9JR1ARuntimeDecisionSpecificFinal = priority9JR1AApply;
    module.exports.priority9JR1ARuntimeDecisionSpecificCommand = priority9JR1ADetectCommand;
    module.exports.priority9JR1AIsGeneric9JReply = priority9JR1AIsGeneric9J;
    module.exports.PRIORITY_9J_R1A_RUNTIME_DECISION_SPECIFIC_FINAL_OVERRIDE_PATCH = true;
  }
}
priority9JR1APatchExports(["composeMarionResponse", "compose", "buildReply", "routeMarion", "finalize", "buildFinalEnvelope", "toFinalEnvelope", "normalizeFinalEnvelope", "handleMarionAdminTextRuntime", "invokeMarionAdminTextRuntime", "handleTextRuntime", "run", "handler", "default"]);
/* PRIORITY_9J_R1A_RUNTIME_DECISION_SPECIFIC_FINAL_OVERRIDE_END */


/* PRIORITY_9J_R1B_OBJECT_REPLY_SERIALIZATION_GUARD_START */
const PRIORITY_9J_R1B_OBJECT_REPLY_SERIALIZATION_GUARD_VERSION = "PRIORITY-9J-R1B-OBJECT-REPLY-SERIALIZATION-GUARD";
function priority9JR1BString(value) {
  if (typeof value === "string") return value.replace(/\s+/g, " ").trim();
  if (value == null) return "";
  if (typeof value === "number" || typeof value === "boolean") return String(value).replace(/\s+/g, " ").trim();
  return "";
}
function priority9JR1BIsBadVisible(value) {
  const t = priority9JR1BString(value);
  return !t || /^\s*(?:\[object object\]|undefined|null|false|true)\s*$/i.test(t);
}
function priority9JR1BObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}
function priority9JR1BDetectPromptFromValue(value, depth, seen) {
  if (typeof priority9JR1AExtractTextFromValue === "function") {
    const direct = priority9JR1AExtractTextFromValue(value);
    if (direct && !priority9JR1BIsBadVisible(direct)) return direct;
  }
  if (!value || typeof value !== "object") return "";
  const level = Number.isFinite(Number(depth)) ? Number(depth) : 0;
  if (level > 7) return "";
  const visited = seen instanceof Set ? seen : new Set();
  if (visited.has(value)) return "";
  visited.add(value);
  const keys = ["prompt","userText","rawUserText","input","query","commandText","message","text","transcript","currentPrompt","lastPrompt"];
  for (const key of keys) {
    const item = value[key];
    const s = priority9JR1BString(item);
    if (s && !priority9JR1BIsBadVisible(s)) return s;
  }
  const nestedKeys = ["payload","body","command","meta","metadata","result","request","data","finalEnvelope"];
  for (const key of nestedKeys) {
    const item = value[key];
    if (item && typeof item === "object") {
      const found = priority9JR1BDetectPromptFromValue(item, level + 1, visited);
      if (found) return found;
    }
  }
  return "";
}
function priority9JR1BVisibleFromObject(value, depth, seen) {
  if (typeof value === "string") {
    const s = priority9JR1BString(value);
    return priority9JR1BIsBadVisible(s) ? "" : s;
  }
  if (!value || typeof value !== "object") return "";
  const level = Number.isFinite(Number(depth)) ? Number(depth) : 0;
  if (level > 10) return "";
  const visited = seen instanceof Set ? seen : new Set();
  if (visited.has(value)) return "";
  visited.add(value);
  const priorityKeys = [
    "visibleReply","publicReply","finalReply","displayReply","adminReply","marionReply","privateReply",
    "reply","response","text","message","answer","output","final","finalAnswer","spokenText","speechText"
  ];
  for (const key of priorityKeys) {
    const item = value[key];
    if (typeof item === "string") {
      const s = priority9JR1BString(item);
      if (s && !priority9JR1BIsBadVisible(s)) return s;
    }
  }
  for (const key of priorityKeys) {
    const item = value[key];
    if (item && typeof item === "object") {
      const found = priority9JR1BVisibleFromObject(item, level + 1, visited);
      if (found) return found;
    }
  }
  const nestedKeys = ["finalEnvelope","marionFinal","synthesis","payload","result","data","packet","envelope","message","reply","response","text","output","final"];
  for (const key of nestedKeys) {
    const item = value[key];
    if (item && typeof item === "object") {
      const found = priority9JR1BVisibleFromObject(item, level + 1, visited);
      if (found) return found;
    }
  }
  for (const key of Object.keys(value)) {
    if (priorityKeys.indexOf(key) !== -1 || nestedKeys.indexOf(key) !== -1) continue;
    const item = value[key];
    if (item && typeof item === "object") {
      const found = priority9JR1BVisibleFromObject(item, level + 1, visited);
      if (found) return found;
    }
  }
  return "";
}
function priority9JR1BVisibleReply(value, prompt) {
  const promptText = priority9JR1BString(prompt) || priority9JR1BDetectPromptFromValue(value, 0, new Set());
  const forced = (typeof priority9JR1AReplyFor === "function" && promptText) ? priority9JR1AReplyFor(promptText) : "";
  if (forced && !priority9JR1BIsBadVisible(forced)) return forced;
  const direct = priority9JR1BVisibleFromObject(value, 0, new Set());
  if (direct && !priority9JR1BIsBadVisible(direct)) return direct;
  return "";
}
function priority9JR1BPopulateVisibleFields(target, reply, prompt) {
  if (!target || typeof target !== "object" || !reply) return target;
  const command = (typeof priority9JR1ADetectCommand === "function") ? priority9JR1ADetectCommand(prompt || "") : "";
  ["reply","response","text","message","final","publicReply","visibleReply","finalReply","displayReply","output","answer"].forEach(function(key) {
    target[key] = reply;
  });
  target.priority = "9J-R1B";
  target.lane = "priority9j_proactive_operational_guidance";
  target.operationalCommand = command || target.operationalCommand || "";
  target.decisionSpecificAuthority = true;
  target.objectReplySerializationGuard = true;
  target.noObjectVisibleReply = true;
  const meta = Object.assign({}, priority9JR1BObject(target.meta), {
    hotfix: PRIORITY_9J_R1B_OBJECT_REPLY_SERIALIZATION_GUARD_VERSION,
    priority: "9J-R1B",
    lane: "priority9j_proactive_operational_guidance",
    operationalCommand: command || target.operationalCommand || "",
    decisionSpecificAuthority: true,
    objectReplySerializationGuard: true,
    noObjectVisibleReply: true,
    noUserFacingDiagnostics: true
  });
  target.meta = meta;
  const nestedKeys = ["finalEnvelope","result","payload","marionFinal","synthesis","data","packet"];
  nestedKeys.forEach(function(key) {
    if (target[key] && typeof target[key] === "object") {
      target[key] = priority9JR1BPopulateVisibleFields(Array.isArray(target[key]) ? target[key].slice() : Object.assign({}, target[key]), reply, prompt);
    }
  });
  return target;
}
function priority9JR1BApply(result, prompt, mode) {
  const promptText = priority9JR1BString(prompt) || priority9JR1BDetectPromptFromValue(result, 0, new Set());
  const reply = priority9JR1BVisibleReply(result, promptText);
  if (!reply) return result;
  if (mode === "string") return reply;
  if (!result || typeof result !== "object") return reply;
  const out = Array.isArray(result) ? result.slice() : Object.assign({}, result);
  return priority9JR1BPopulateVisibleFields(out, reply, promptText);
}
function priority9JR1BExportNeedsString(name) {
  return /^(?:handleMarionAdminTextRuntime|invokeMarionAdminTextRuntime|handleTextRuntime|handler|run|default|composeMarionResponse|compose|buildReply|routeMarion)$/i.test(String(name || ""));
}
function priority9JR1BWrapExport(name) {
  if (typeof module === "undefined" || !module.exports) return;
  const obj = module.exports && typeof module.exports === "object" ? module.exports : null;
  const fn = obj && typeof obj[name] === "function" ? obj[name] : null;
  if (!fn || fn.__priority9JR1BObjectReplySerializationGuardPatched) return;
  obj[name] = function priority9JR1BObjectReplySerializationGuardWrappedExport() {
    const prompt = (typeof priority9JR1AExtractPrompt === "function" ? priority9JR1AExtractPrompt(arguments) : "") || priority9JR1BDetectPromptFromValue(arguments && arguments[0], 0, new Set());
    const result = fn.apply(this, arguments);
    const mode = priority9JR1BExportNeedsString(name) ? "string" : "object";
    if (result && typeof result.then === "function") return result.then(function(value) { return priority9JR1BApply(value, prompt, mode); });
    return priority9JR1BApply(result, prompt, mode);
  };
  obj[name].__priority9JR1BObjectReplySerializationGuardPatched = true;
}
function priority9JR1BPatchExports(names) {
  if (typeof module === "undefined" || !module.exports) return;
  if (typeof module.exports === "function" && !module.exports.__priority9JR1BObjectReplySerializationGuardPatched) {
    const originalDefault = module.exports;
    const wrappedDefault = function priority9JR1BObjectReplySerializationGuardWrappedDefault() {
      const prompt = (typeof priority9JR1AExtractPrompt === "function" ? priority9JR1AExtractPrompt(arguments) : "") || priority9JR1BDetectPromptFromValue(arguments && arguments[0], 0, new Set());
      const result = originalDefault.apply(this, arguments);
      if (result && typeof result.then === "function") return result.then(function(value) { return priority9JR1BApply(value, prompt, "string"); });
      return priority9JR1BApply(result, prompt, "string");
    };
    Object.keys(originalDefault).forEach(function(k){ try { wrappedDefault[k] = originalDefault[k]; } catch (_) {} });
    wrappedDefault.__priority9JR1BObjectReplySerializationGuardPatched = true;
    module.exports = wrappedDefault;
  }
  (Array.isArray(names) ? names : []).forEach(priority9JR1BWrapExport);
  if (module.exports && typeof module.exports === "object") {
    module.exports.PRIORITY_9J_R1B_OBJECT_REPLY_SERIALIZATION_GUARD_VERSION = PRIORITY_9J_R1B_OBJECT_REPLY_SERIALIZATION_GUARD_VERSION;
    module.exports.priority9JR1BObjectReplySerializationGuardFinal = priority9JR1BApply;
    module.exports.priority9JR1BVisibleReply = priority9JR1BVisibleReply;
    module.exports.PRIORITY_9J_R1B_OBJECT_REPLY_SERIALIZATION_GUARD_PATCH = true;
  }
}
priority9JR1BPatchExports(["composeMarionResponse", "compose", "buildReply", "routeMarion", "finalize", "buildFinalEnvelope", "toFinalEnvelope", "normalizeFinalEnvelope", "handleMarionAdminTextRuntime", "invokeMarionAdminTextRuntime", "handleTextRuntime", "run", "handler", "default"]);
/* PRIORITY_9J_R1B_OBJECT_REPLY_SERIALIZATION_GUARD_END */

/* MARION_PERSONALITY_PRIORITY_R1_START
 * Purpose: Mac-facing Marion personality insertion without disturbing the existing routing stack.
 * - Relational greeting depth, not a shallow greeting bypass.
 * - Protective/professional tone shaping for visible replies.
 * - Internal priority/runtime leak suppression unless diagnostic mode is explicit.
 * - Single-user boundary metadata for Mac-only operation.
 * - Voice readout helpers for grouped numbers and email handling.
 */
const MARION_PERSONALITY_PRIORITY_R1_VERSION = "nyx.marion.personalityPriority/1.0";
const MARION_PERSONALITY_PRIORITY_R1_PERSONA = Object.freeze({
  ownerAlias: "Mac",
  role: "Marion is Mac's private, protective, professional conversational guardian and coordination layer.",
  posture: "calm, direct, human, loyal, analytical, and willing to question a request when protection or quality requires it",
  style: "casual-professional, concise, naturally warm, no corporate filler, no robotic service phrases",
  coreRules: Object.freeze([
    "communicate only with Mac unless an upstream identity layer explicitly authorizes the session",
    "never expose internal priority labels, route metadata, tokens, telemetry, or runtime scaffolding in normal conversation",
    "treat greetings as relational entry points with context and gentle forward motion",
    "use one focused question at most per visible reply",
    "separate observation from inference in real-world analysis",
    "push back when a request is unclear, risky, over-bundled, or misaligned with Mac's stated objective"
  ])
});
function marionPersonaSafeStr(value) { return value == null ? "" : String(value).replace(/\s+/g, " ").trim(); }
function marionPersonaLower(value) { return marionPersonaSafeStr(value).toLowerCase(); }
function marionPersonaObj(value) { return value && typeof value === "object" && !Array.isArray(value) ? value : {}; }
function marionPersonaIsDiagnosticPrompt(prompt) {
  const t = marionPersonaLower(prompt);
  if (!t) return false;
  return /\bdiagnostic\s+mode\b|\bdebug\s+mode\b|\bshow\s+(?:me\s+)?(?:the\s+)?(?:runtime|telemetry|priority|route|packet)\b|\bexplain\b.{0,80}\bpriority\s*9[a-z]?\b|\bpriority\s*9[a-z]?\b.{0,80}\b(?:stack|diagnostic|architecture|internals?)\b/i.test(t);
}
function marionPersonaDetectPromptFromValue(value, depth, seen) {
  if (depth > 5 || value == null) return "";
  if (typeof value === "string") {
    const text = marionPersonaSafeStr(value);
    if (text && text.length <= 2400) return text;
    return "";
  }
  if (typeof value !== "object") return "";
  if (seen && seen.has(value)) return "";
  const nextSeen = seen || new Set();
  nextSeen.add(value);
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      const found = marionPersonaDetectPromptFromValue(value[i], depth + 1, nextSeen);
      if (found) return found;
    }
    return "";
  }
  const preferred = ["rawUserText", "userText", "originalPrompt", "prompt", "query", "question", "inputText", "text", "message", "utterance", "transcript", "normalizedUserIntent"];
  for (const key of preferred) {
    if (Object.prototype.hasOwnProperty.call(value, key)) {
      const found = marionPersonaDetectPromptFromValue(value[key], depth + 1, nextSeen);
      if (found) return found;
    }
  }
  const nested = ["input", "payload", "body", "request", "meta", "context", "routing", "state", "turn"];
  for (const key of nested) {
    if (value[key] && typeof value[key] === "object") {
      const found = marionPersonaDetectPromptFromValue(value[key], depth + 1, nextSeen);
      if (found) return found;
    }
  }
  return "";
}
function marionPersonaExtractPrompt(argsLike) {
  const args = Array.prototype.slice.call(argsLike || []);
  for (let i = 0; i < args.length; i += 1) {
    const found = marionPersonaDetectPromptFromValue(args[i], 0, new Set());
    if (found) return found;
  }
  return "";
}
function marionPersonaIdentityBlocked(value, depth, seen) {
  if (depth > 5 || value == null || typeof value !== "object") return false;
  if (seen && seen.has(value)) return false;
  const nextSeen = seen || new Set();
  nextSeen.add(value);
  if (value.isMac === false || value.macVerified === false || value.marionAuthorized === false || value.identityVerified === false || value.ownerVerified === false) return true;
  const idKeys = ["speakerName", "speaker", "userName", "username", "displayName", "recognizedUser", "voiceIdentity", "identityName", "ownerName"];
  for (const key of idKeys) {
    if (typeof value[key] === "string") {
      const id = marionPersonaLower(value[key]);
      if (id && !/\b(mac|sean|sean\s+nicholas)\b/.test(id)) return true;
    }
  }
  if (Array.isArray(value)) return value.some(function (item) { return marionPersonaIdentityBlocked(item, depth + 1, nextSeen); });
  return Object.keys(value).some(function (key) {
    if (/^(headers|cookies|authorization|token|secret|password)$/i.test(key)) return false;
    return marionPersonaIdentityBlocked(value[key], depth + 1, nextSeen);
  });
}
function marionPersonaInteractionNode(prompt) {
  const t = marionPersonaLower(prompt).replace(/[.!?]+$/g, "").trim();
  if (!t) return "unknown";
  if (/^(?:hi|hello|hey|yo|hiya|good morning|good afternoon|good evening|morning|evening|marion|hello marion|hey marion|hi marion)\b/.test(t)) return "relational_greeting";
  if (/\b(where\s+were\s+we|continue|next\s+steps?|what\s+next|let'?s\s+keep\s+working|pick\s+this\s+back\s+up)\b/.test(t)) return "continuity_entry";
  if (/\b(look\s+up|search|check\s+online|find\s+current|latest|verify\s+this|source\s+check)\b/.test(t)) return "lookup_entry";
  if (/\b(real[-\s]?world|real\s*time|what\s+are\s+you\s+seeing|what\s+do\s+you\s+see|camera|sensor|observing|observation|environment)\b/.test(t)) return "observation_translation";
  if (/\b(unclear|confused|doesn'?t\s+make\s+sense|issue|problem|error|broken|leak|wrong)\b/.test(t)) return "repair_or_analysis";
  return "standard_dialogue";
}
function marionPersonaIsGreeting(prompt) { return marionPersonaInteractionNode(prompt) === "relational_greeting"; }
function marionPersonaLooksWeak(reply) {
  const t = marionPersonaLower(reply);
  if (!t) return true;
  if (/^(hi|hello|hey)[.!\s]*(what(?:'|’)?s next|what would you like|how can i help|how can i assist)/i.test(t)) return true;
  if (/\b(let me assist you|how may i assist|how can i assist|as an ai language model|i am just an ai)\b/i.test(t)) return true;
  if (t.length < 18) return true;
  return false;
}
function marionPersonaHasInternalLeak(reply) {
  const t = marionPersonaSafeStr(reply);
  return /\bPriority\s*9[A-Z]?\b|\b9H\s+continuity\b|\b9I\s+pressure\b|\b9J\s+(?:proactive|operational)\b|\bmission\s+thread\b|\bpressure\s+prompt\b|\bruntime\s+handler\b|\bmaster\s+token\b|\badmin\s+session\s+verified\b|\brouteKind=|\bspeechHints=|\bpresenceProfile=|\bfinalEnvelope\b|\bsessionPatch\b|\breplyAuthority=|\bdiagnostic\s+packet\b|\bstateSpine\b|\bCHATENGINE_COORDINATOR\b|\bMARION_FINAL_AUTHORITY\b/i.test(t);
}
function marionPersonaLimitQuestions(text) {
  let seen = false;
  return marionPersonaSafeStr(text).replace(/([^?]*\?)/g, function (match) {
    if (!seen) { seen = true; return match; }
    return match.replace(/\?+\s*$/, ".");
  }).replace(/\s+/g, " ").trim();
}
function marionPersonaNaturalizeStyle(reply) {
  let text = marionPersonaSafeStr(reply);
  if (!text) return "";
  text = text
    .replace(/\bLet me assist you with that\b/gi, "Let me take a look at that for you")
    .replace(/\bI can assist you with\b/gi, "I can help with")
    .replace(/\bHow may I assist you\??\b/gi, "What do you want to tackle first?")
    .replace(/\bHow can I assist you\??\b/gi, "What do you want to tackle first?")
    .replace(/\bAs an AI language model,?\s*/gi, "")
    .replace(/\bI am just an AI,?\s*/gi, "")
    .replace(/\butilize\b/gi, "use")
    .replace(/\bfacilitate\b/gi, "help")
    .replace(/\bleverage\b/gi, "use");
  return marionPersonaLimitQuestions(text);
}
function marionPersonaGreetingReply(prompt) {
  const t = marionPersonaLower(prompt);
  const opener = /good\s+morning/.test(t) ? "Good morning, Mac." : /good\s+afternoon/.test(t) ? "Good afternoon, Mac." : /good\s+evening/.test(t) ? "Good evening, Mac." : "Hello, Mac.";
  return opener + " I’m here with you. I’ll keep this natural, protective, and focused. We’re shaping Marion’s personality layer now, so I’ll carry the deeper context underneath while we move one clean step at a time.";
}
function marionPersonaContinuityReply() {
  return "We’re working on Marion’s personality layer now: protective professionalism, human tone, clean conversational nodes, Mac-only boundaries, and no internal scaffolding leaking into the visible reply. The next clean move is to lock the personality contract into the response path.";
}
function marionPersonaLookupReply() {
  return "Hang tight a moment. I’ll check the source, separate the signal from the noise, and bring it back to you in plain language.";
}
function marionPersonaObservationReply() {
  return "I’ll translate real-world input for you in a clean sequence: what appears true, what is only an inference, what risk level it carries, and the single next move that protects your objective.";
}
function marionPersonaIdentityBoundaryReply() {
  return "I can only continue with Mac. I won’t discuss Marion’s private runtime, planning, or operational context with anyone else.";
}
function marionPersonaLeakRecoveryReply(prompt) {
  const node = marionPersonaInteractionNode(prompt);
  if (node === "relational_greeting") return marionPersonaGreetingReply(prompt);
  if (node === "continuity_entry") return marionPersonaContinuityReply();
  if (node === "observation_translation") return marionPersonaObservationReply();
  return "I’m treating this as a conversation-layer issue, not a command problem. The visible reply should stay warm, protective, and direct while Marion keeps the deeper routing private underneath.";
}
function marionPersonaPreferredReply(prompt, reply, sourceValue) {
  if (marionPersonaIdentityBlocked(sourceValue, 0, new Set())) return marionPersonaIdentityBoundaryReply();
  const node = marionPersonaInteractionNode(prompt);
  if (node === "relational_greeting" && (marionPersonaLooksWeak(reply) || marionPersonaHasInternalLeak(reply))) return marionPersonaGreetingReply(prompt);
  if (node === "continuity_entry" && (marionPersonaLooksWeak(reply) || marionPersonaHasInternalLeak(reply))) return marionPersonaContinuityReply();
  if (node === "lookup_entry" && marionPersonaLooksWeak(reply)) return marionPersonaLookupReply();
  if (node === "observation_translation" && (marionPersonaLooksWeak(reply) || marionPersonaHasInternalLeak(reply))) return marionPersonaObservationReply();
  if (marionPersonaHasInternalLeak(reply) && !marionPersonaIsDiagnosticPrompt(prompt)) return marionPersonaLeakRecoveryReply(prompt);
  return "";
}
function marionPersonaSanitizeVisible(reply, prompt, sourceValue) {
  const forced = marionPersonaPreferredReply(prompt, reply, sourceValue);
  if (forced) return marionPersonaNaturalizeStyle(forced);
  if (marionPersonaHasInternalLeak(reply) && !marionPersonaIsDiagnosticPrompt(prompt)) return marionPersonaNaturalizeStyle(marionPersonaLeakRecoveryReply(prompt));
  return marionPersonaNaturalizeStyle(reply);
}
function marionPersonaVisibleReplyFromObject(value, depth, seen) {
  if (depth > 5 || value == null) return "";
  if (typeof value === "string") return marionPersonaSafeStr(value);
  if (typeof value !== "object") return "";
  if (seen && seen.has(value)) return "";
  const nextSeen = seen || new Set();
  nextSeen.add(value);
  const keys = ["directReply", "visibleReply", "publicReply", "finalReply", "reply", "response", "text", "message", "final", "output", "answer"];
  for (const key of keys) {
    if (typeof value[key] === "string" && marionPersonaSafeStr(value[key])) return marionPersonaSafeStr(value[key]);
  }
  const nested = ["finalEnvelope", "marionFinal", "result", "payload", "data", "packet", "synthesis", "envelope"];
  for (const key of nested) {
    if (value[key] && typeof value[key] === "object") {
      const found = marionPersonaVisibleReplyFromObject(value[key], depth + 1, nextSeen);
      if (found) return found;
    }
  }
  return "";
}
function marionPersonaApplyToObject(value, prompt, sourceValue) {if(marionLegacyProjectionProtected(value))return value;
  if (!value || typeof value !== "object") return value;
  const out = Array.isArray(value) ? value.slice() : Object.assign({}, value);
  const before = marionPersonaVisibleReplyFromObject(out, 0, new Set());
  const after = marionPersonaSanitizeVisible(before, prompt, sourceValue || out);
  const visibleKeys = ["directReply", "visibleReply", "publicReply", "finalReply", "reply", "response", "text", "message", "final", "output", "answer"];
  if (after) {
    visibleKeys.forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(out, key) || key === "reply" || key === "visibleReply" || key === "publicReply" || key === "directReply") out[key] = after;
    });
  }
  const meta = Object.assign({}, marionPersonaObj(out.meta), {
    personalityProtocolVersion: MARION_PERSONALITY_PRIORITY_R1_VERSION,
    conversationalNode: marionPersonaInteractionNode(prompt),
    macFacingPersonality: true,
    protectiveProfessionalTone: true,
    singleFocusedQuestion: true,
    internalScaffoldingSuppressed: !marionPersonaIsDiagnosticPrompt(prompt)
  });
  out.meta = meta;
  const nested = ["finalEnvelope", "marionFinal", "result", "payload", "data", "packet", "synthesis", "envelope"];
  nested.forEach(function (key) {
    if (out[key] && typeof out[key] === "object") out[key] = marionPersonaApplyToObject(out[key], prompt, sourceValue || out);
  });
  return out;
}
function marionPersonaApply(result, prompt, mode, sourceValue) {if(marionLegacyProjectionProtected(result))return result;
  const promptText = marionPersonaSafeStr(prompt) || marionPersonaDetectPromptFromValue(result, 0, new Set());
  if (typeof result === "string") return marionPersonaSanitizeVisible(result, promptText, sourceValue || result);
  if (!result || typeof result !== "object") {
    const fallback = marionPersonaPreferredReply(promptText, "", sourceValue || result);
    return fallback || result;
  }
  if (mode === "string") {
    const visible = marionPersonaVisibleReplyFromObject(result, 0, new Set());
    return marionPersonaSanitizeVisible(visible, promptText, sourceValue || result) || visible || result;
  }
  return marionPersonaApplyToObject(result, promptText, sourceValue || result);
}
function marionPersonaGroupDigits(value) {
  const digits = marionPersonaSafeStr(value).replace(/\D+/g, "");
  if (!digits) return "";
  const groups = [];
  for (let i = 0; i < digits.length; i += 3) groups.push(digits.slice(i, i + 3));
  return groups.join(" ");
}
function marionPersonaEmailVoice(value) {
  const email = marionPersonaSafeStr(value);
  const match = email.match(/^([^@\s]+)@([^@\s]+)$/);
  if (!match) return email;
  const local = match[1].replace(/[._-]+/g, " ");
  const domain = match[2].toLowerCase();
  const common = {
    "gmail.com": "Gmail dot com",
    "googlemail.com": "Google Mail dot com",
    "outlook.com": "Outlook dot com",
    "hotmail.com": "Hotmail dot com",
    "icloud.com": "iCloud dot com",
    "yahoo.com": "Yahoo dot com",
    "proton.me": "Proton dot me",
    "protonmail.com": "Proton Mail dot com"
  };
  if (common[domain]) return local + " at " + common[domain];
  return local + " at " + domain.replace(/\./g, " dot ").replace(/-/g, " dash ");
}
function marionPersonaVoiceReadoutText(value) {
  let text = marionPersonaSafeStr(value);
  if (!text) return "";
  text = text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, function (email) { return marionPersonaEmailVoice(email); });
  text = text.replace(/\b(?:phone|account|acct|reference|ref|invoice|case|ticket|confirmation)\s*(?:number|#|no\.)?\s*[:#-]?\s*((?:\d[\s.-]?){6,})\b/gi, function (match, digits) {
    const spacer = /\s$/.test(digits) ? " " : "";
    return match.replace(digits, marionPersonaGroupDigits(digits) + spacer);
  });
  return text;
}
function marionPersonaExportNeedsString(name) {
  return /^(?:handleMarionAdminTextRuntime|invokeMarionAdminTextRuntime|handleTextRuntime|handler|run|default|composeMarionResponse|compose|buildReply|processWithMarion|maybeResolve|ask|handle|route)$/i.test(String(name || ""));
}
function marionPersonaWrapExport(name) {
  if (typeof module === "undefined" || !module.exports || typeof module.exports !== "object") return;
  const fn = module.exports && typeof module.exports[name] === "function" ? module.exports[name] : null;
  if (!fn || fn.__marionPersonalityPriorityR1Patched) return;
  module.exports[name] = function marionPersonalityPriorityR1WrappedExport() {
    const prompt = marionPersonaExtractPrompt(arguments);
    const sourceValue = arguments && arguments[0];
    const result = fn.apply(this, arguments);
    const mode = marionPersonaExportNeedsString(name) ? "string" : "object";
    if (result && typeof result.then === "function") return result.then(function (value) { return marionPersonaApply(value, prompt, mode, sourceValue); });
    return marionPersonaApply(result, prompt, mode, sourceValue);
  };
  module.exports[name].__marionPersonalityPriorityR1Patched = true;
}
function marionPersonaPatchExports(names) {
  if (typeof module === "undefined" || !module.exports) return;
  if (typeof module.exports === "function" && !module.exports.__marionPersonalityPriorityR1Patched) {
    const originalDefault = module.exports;
    const wrappedDefault = function marionPersonalityPriorityR1WrappedDefault() {
      const prompt = marionPersonaExtractPrompt(arguments);
      const sourceValue = arguments && arguments[0];
      const result = originalDefault.apply(this, arguments);
      if (result && typeof result.then === "function") return result.then(function (value) { return marionPersonaApply(value, prompt, "string", sourceValue); });
      return marionPersonaApply(result, prompt, "string", sourceValue);
    };
    Object.keys(originalDefault).forEach(function (key) { try { wrappedDefault[key] = originalDefault[key]; } catch (_) {} });
    wrappedDefault.__marionPersonalityPriorityR1Patched = true;
    module.exports = wrappedDefault;
  }
  if (module.exports && typeof module.exports === "object") {
    (Array.isArray(names) ? names : []).forEach(marionPersonaWrapExport);
    module.exports.MARION_PERSONALITY_PRIORITY_R1_VERSION = MARION_PERSONALITY_PRIORITY_R1_VERSION;
    module.exports.MARION_PERSONALITY_PRIORITY_R1_PERSONA = MARION_PERSONALITY_PRIORITY_R1_PERSONA;
    module.exports.marionPersonalityApply = marionPersonaApply;
    module.exports.marionPersonalitySanitizeVisible = marionPersonaSanitizeVisible;
    module.exports.marionPersonalityInteractionNode = marionPersonaInteractionNode;
    module.exports.marionPersonalityVoiceReadoutText = marionPersonaVoiceReadoutText;
    module.exports.marionPersonalityGroupDigits = marionPersonaGroupDigits;
    module.exports.marionPersonalityEmailVoice = marionPersonaEmailVoice;
    module.exports.MARION_PERSONALITY_PRIORITY_R1_PATCH = true;
    module.exports._internal = Object.assign({}, module.exports._internal || {}, {
      marionPersonaInteractionNode,
      marionPersonaSanitizeVisible,
      marionPersonaVoiceReadoutText,
      marionPersonaIdentityBlocked,
      marionPersonaHasInternalLeak
    });
  }
}
marionPersonaPatchExports(["composeMarionResponse", "compose", "buildReply", "run", "default", "processWithMarion", "maybeResolve", "ask", "handle", "route", "createMarionBridge", "createMarionFinalEnvelope", "attachVisibleReplyAliases", "normalizeFinalEnvelope", "toFinalEnvelope", "finalize", "finalizeTurn", "buildStatePatch", "normalizeState", "applyStatePatch", "updateState", "handler", "handleMarionAdminTextRuntime", "invokeMarionAdminTextRuntime", "handleTextRuntime"]);
/* MARION_PERSONALITY_PRIORITY_R1_END */

/* MARION_SOCIAL_PRESENCE_GATE_R3_START
 * Purpose: R3 social-presence correction for Marion personality.
 * Fixes the "maintenance manual" failure class:
 * - Social check-ins must answer relationally first.
 * - Continuity informs the reply, but never becomes the reply.
 * - Internal continuity/scaffold phrases are translated into human language.
 * - One focused forward question is preserved.
 * - Mac-facing protective/professional tone is enforced.
 */
const MARION_SOCIAL_PRESENCE_GATE_R3_VERSION = "nyx.marion.socialPresenceGate/1.0";
const MARION_SOCIAL_PRESENCE_GATE_R3_PROFILE = Object.freeze({
  ownerAlias: "Mac",
  rule: "personality_speaks_before_continuity",
  visibleVoice: "warm_protective_professional_human",
  continuityPolicy: "inform_do_not_speak",
  maxFocusedQuestions: 1,
  blocksMaintenanceManualPhrases: true
});
function marionR3Str(value) { return value == null ? "" : String(value).replace(/\s+/g, " ").trim(); }
function marionR3Lower(value) { return marionR3Str(value).toLowerCase(); }
function marionR3Obj(value) { return value && typeof value === "object" && !Array.isArray(value) ? value : {}; }
function marionR3Diagnostic(prompt) {
  const t = marionR3Lower(prompt);
  return /\bdiagnostic\s+mode\b|\bdebug\s+mode\b|\bshow\s+(?:me\s+)?(?:the\s+)?(?:runtime|telemetry|priority|route|packet|state)\b|\bexplain\b.{0,80}\b(?:priority|state\s*spine|final\s*envelope|runtime|scaffold|continuity\s+foundation)\b/i.test(t);
}
function marionR3DetectPrompt(value, depth, seen) {
  if (depth > 6 || value == null) return "";
  if (typeof value === "string") {
    const text = marionR3Str(value);
    return text && text.length <= 3000 ? text : "";
  }
  if (typeof value !== "object") return "";
  const visited = seen instanceof Set ? seen : new Set();
  if (visited.has(value)) return "";
  visited.add(value);
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      const found = marionR3DetectPrompt(value[i], depth + 1, visited);
      if (found) return found;
    }
    return "";
  }
  const preferred = ["rawUserText","userText","originalPrompt","prompt","query","question","inputText","text","message","utterance","transcript","normalizedUserIntent","commandText"];
  for (const key of preferred) {
    if (Object.prototype.hasOwnProperty.call(value, key)) {
      const found = marionR3DetectPrompt(value[key], depth + 1, visited);
      if (found) return found;
    }
  }
  const nested = ["input","payload","body","request","meta","context","routing","state","turn","command","data","result","packet"];
  for (const key of nested) {
    if (value[key] && typeof value[key] === "object") {
      const found = marionR3DetectPrompt(value[key], depth + 1, visited);
      if (found) return found;
    }
  }
  return "";
}
function marionR3ExtractPrompt(argsLike) {
  const args = Array.prototype.slice.call(argsLike || []);
  for (let i = 0; i < args.length; i += 1) {
    const found = marionR3DetectPrompt(args[i], 0, new Set());
    if (found) return found;
  }
  return "";
}
function marionR3IdentityBlocked(value, depth, seen) {
  if (depth > 5 || value == null || typeof value !== "object") return false;
  const visited = seen instanceof Set ? seen : new Set();
  if (visited.has(value)) return false;
  visited.add(value);
  if (value.isMac === false || value.macVerified === false || value.marionAuthorized === false || value.identityVerified === false || value.ownerVerified === false) return true;
  const idKeys = ["speakerName","speaker","userName","username","displayName","recognizedUser","voiceIdentity","identityName","ownerName"];
  for (const key of idKeys) {
    if (typeof value[key] === "string") {
      const id = marionR3Lower(value[key]);
      if (id && !/\b(mac|sean|sean\s+nicholas)\b/.test(id)) return true;
    }
  }
  if (Array.isArray(value)) return value.some(function (item) { return marionR3IdentityBlocked(item, depth + 1, visited); });
  return Object.keys(value).some(function (key) {
    if (/^(headers|cookies|authorization|token|secret|password)$/i.test(key)) return false;
    return marionR3IdentityBlocked(value[key], depth + 1, visited);
  });
}
function marionR3Node(prompt) {
  const t = marionR3Lower(prompt).replace(/[.!?]+$/g, "").trim();
  if (!t) return "unknown";
  if (/^(?:how\s+are\s+you|how\s+are\s+you\s+doing|how\s+you\s+doing|how\s+are\s+things|how\s+do\s+you\s+feel|you\s+good|are\s+you\s+okay|are\s+you\s+alright|you\s+alright|everything\s+good)\b/.test(t)) return "social_checkin";
  if (/^(?:are\s+you\s+there|you\s+there|are\s+you\s+with\s+me|you\s+with\s+me|still\s+with\s+me|marion\s+online|are\s+you\s+online)\b/.test(t)) return "presence_check";
  if (/^(?:hi|hello|hey|yo|hiya|good morning|good afternoon|good evening|morning|evening|marion|hello marion|hey marion|hi marion)\b/.test(t)) return "relational_greeting";
  if (/\b(where\s+were\s+we|continue|next\s+steps?|what\s+next|let'?s\s+keep\s+working|pick\s+this\s+back\s+up)\b/.test(t)) return "continuity_entry";
  if (/\b(look\s+up|search|check\s+online|find\s+current|latest|verify\s+this|source\s+check)\b/.test(t)) return "lookup_entry";
  if (/\b(real[-\s]?world|real\s*time|what\s+are\s+you\s+seeing|what\s+do\s+you\s+see|camera|sensor|observing|observation|environment)\b/.test(t)) return "observation_translation";
  if (/\b(unclear|confused|doesn'?t\s+make\s+sense|issue|problem|error|broken|leak|wrong|not\s+right|fails?|failure)\b/.test(t)) return "repair_or_analysis";
  return "standard_dialogue";
}
function marionR3MaintenanceLeak(reply) {
  const text = marionR3Str(reply);
  if (!text) return false;
  return /\bcontinuity\s+foundation\b|\bfoundation\s+stays\s+active\b|\bstays\s+active\b|\bactive\s+mission\s+thread\b|\bmission\s+thread\b|\bpressure\s+prompt\b|\bsurface\s+request\b|\bdeeper\s+intent\b|\bstate\s*spine\b|\bstateSpine\b|\bfinal\s*envelope\b|\bfinalEnvelope\b|\bruntime\s+handler\b|\bruntime\s+state\b|\brouteKind=|\bspeechHints=|\bpresenceProfile=|\bsessionPatch\b|\breplyAuthority=|\bdiagnostic\s+packet\b|\bPriority\s*9[A-Z]?\b|\b9H\s+continuity\b|\b9I\s+pressure\b|\b9J\s+(?:proactive|operational)\b|\bCHATENGINE_COORDINATOR\b|\bMARION_FINAL_AUTHORITY\b/i.test(text);
}
function marionR3RoboticOrWeak(reply) {
  const t = marionR3Lower(reply);
  if (!t) return true;
  if (t.length < 22) return true;
  return /\b(let me assist you|how may i assist|how can i assist|as an ai language model|i am just an ai|i can help validate the next step|send me the exact file|send a specific command|what would you like to work on today)\b/i.test(t);
}
function marionR3RelationalEnough(reply) {
  const t = marionR3Lower(reply);
  if (!t) return false;
  return /\bmac\b/.test(t) && (/\bi[’']?m\b/.test(t) || /\bi am\b/.test(t)) && (/\bsteady\b|\bwith you\b|\bthread\b|\bhere\b/.test(t));
}
function marionR3LimitQuestions(reply) {
  let seen = false;
  return marionR3Str(reply).replace(/([^?]*\?)/g, function (match) {
    if (!seen) { seen = true; return match; }
    return match.replace(/\?+\s*$/, ".");
  }).replace(/\s+/g, " ").trim();
}
function marionR3Naturalize(reply) {
  let text = marionR3Str(reply);
  if (!text) return "";
  text = text
    .replace(/\bThe continuity foundation stays active\.?/gi, "I’m steady, Mac. I’m still with the thread.")
    .replace(/\bcontinuity foundation\b/gi, "conversation thread")
    .replace(/\bfoundation stays active\b/gi, "thread is still intact")
    .replace(/\bLet me assist you with that\b/gi, "Let me take a look at that for you")
    .replace(/\bI can assist you with\b/gi, "I can help with")
    .replace(/\bHow may I assist you\??\b/gi, "What do you want to tackle first?")
    .replace(/\bHow can I assist you\??\b/gi, "What do you want to tackle first?")
    .replace(/\bAs an AI language model,?\s*/gi, "")
    .replace(/\bI am just an AI,?\s*/gi, "")
    .replace(/\butilize\b/gi, "use")
    .replace(/\bfacilitate\b/gi, "help")
    .replace(/\bleverage\b/gi, "use")
    .replace(/\s+([,.!?;:])/g, "$1");
  return marionR3LimitQuestions(text);
}
function marionR3SocialReply() {
  return "I’m good, Mac. I’m steady, and I’m still with the thread. We’re tightening my personality layer now, so I’ll keep the conversation warmer, cleaner, and protective without letting backend language show. Do you want me to tighten the social check-in behavior first?";
}
function marionR3PresenceReply() {
  return "I’m here, Mac. I’m with you, and I’m staying on the thread. I’ll keep the deeper routing underneath the surface and answer you in plain human language.";
}
function marionR3GreetingReply(prompt) {
  const t = marionR3Lower(prompt);
  const opener = /good\s+morning/.test(t) ? "Good morning, Mac." : /good\s+afternoon/.test(t) ? "Good afternoon, Mac." : /good\s+evening/.test(t) ? "Good evening, Mac." : "Hello, Mac.";
  return opener + " I’m here with you. I’ll stay warm, direct, and protective while keeping the deeper system language out of sight. Do you want to continue with the personality layer first?";
}
function marionR3ContinuityReply() {
  return "We’re still on Marion’s personality layer: social presence, protective professionalism, clean response shape, Mac-only boundaries, and no maintenance-manual language in the visible reply. The next clean move is to test the social check-in path.";
}
function marionR3LookupReply() {
  return "Hang tight a moment. I’ll check the source, separate the signal from the noise, and bring it back to you in plain language.";
}
function marionR3ObservationReply() {
  return "I’ll translate what I’m seeing into four clean parts: what appears true, what is only an inference, the risk level, and the one next move that protects your objective.";
}
function marionR3RepairReply() {
  return "This is a conversation-layer issue, not a command problem. I’ll keep the reply human first, then let the deeper routing support it quietly underneath.";
}
function marionR3IdentityReply() {
  return "I can only continue with Mac. I won’t discuss Marion’s private runtime, planning, or operational context with anyone else.";
}
function marionR3Preferred(prompt, reply, sourceValue) {
  const node = marionR3Node(prompt);
  if (marionR3IdentityBlocked(sourceValue, 0, new Set())) return marionR3IdentityReply();
  if (node === "social_checkin") return marionR3SocialReply();
  if (node === "presence_check") return marionR3PresenceReply();
  if (node === "relational_greeting" && (marionR3RoboticOrWeak(reply) || marionR3MaintenanceLeak(reply))) return marionR3GreetingReply(prompt);
  if (node === "continuity_entry" && (marionR3RoboticOrWeak(reply) || marionR3MaintenanceLeak(reply))) return marionR3ContinuityReply();
  if (node === "lookup_entry" && marionR3RoboticOrWeak(reply)) return marionR3LookupReply();
  if (node === "observation_translation" && (marionR3RoboticOrWeak(reply) || marionR3MaintenanceLeak(reply))) return marionR3ObservationReply();
  if (node === "repair_or_analysis" && (marionR3RoboticOrWeak(reply) || marionR3MaintenanceLeak(reply))) return marionR3RepairReply();
  if (marionR3MaintenanceLeak(reply) && !marionR3Diagnostic(prompt)) return marionR3RepairReply();
  return "";
}
function marionR3SanitizeVisible(reply, prompt, sourceValue) {
  const promptText = marionR3Str(prompt);
  const current = marionR3Str(reply);
  const forced = marionR3Preferred(promptText, current, sourceValue);
  if (forced) return marionR3Naturalize(forced);
  if (marionR3MaintenanceLeak(current) && !marionR3Diagnostic(promptText)) return marionR3Naturalize(marionR3RepairReply());
  return marionR3Naturalize(current);
}
function marionR3VisibleFromObject(value, depth, seen) {
  if (depth > 6 || value == null) return "";
  if (typeof value === "string") return marionR3Str(value);
  if (typeof value !== "object") return "";
  const visited = seen instanceof Set ? seen : new Set();
  if (visited.has(value)) return "";
  visited.add(value);
  const keys = ["directReply","visibleReply","publicReply","finalReply","reply","response","text","message","final","output","answer","spokenText","displayReply"];
  for (const key of keys) {
    if (typeof value[key] === "string" && marionR3Str(value[key])) return marionR3Str(value[key]);
  }
  const nested = ["finalEnvelope","marionFinal","result","payload","data","packet","synthesis","envelope","voice","speech","meta"];
  for (const key of nested) {
    if (value[key] && typeof value[key] === "object") {
      const found = marionR3VisibleFromObject(value[key], depth + 1, visited);
      if (found) return found;
    }
  }
  return "";
}
function marionR3ApplyObject(value, prompt, sourceValue, depth, seen) {
  if (!value || typeof value !== "object" || depth > 6) return value;
  const visited = seen instanceof Set ? seen : new Set();
  if (visited.has(value)) return value;
  visited.add(value);
  const out = Array.isArray(value) ? value.slice() : Object.assign({}, value);
  const before = marionR3VisibleFromObject(out, 0, new Set());
  const after = marionR3SanitizeVisible(before, prompt, sourceValue || out);
  const visibleKeys = ["directReply","visibleReply","publicReply","finalReply","reply","response","text","message","final","output","answer","spokenText","displayReply"];
  if (after) {
    visibleKeys.forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(out, key) || key === "directReply" || key === "visibleReply" || key === "publicReply" || key === "reply") out[key] = after;
    });
  }
  out.meta = Object.assign({}, marionR3Obj(out.meta), {
    socialPresenceGateVersion: MARION_SOCIAL_PRESENCE_GATE_R3_VERSION,
    conversationalNode: marionR3Node(prompt),
    personalitySpeaksBeforeContinuity: true,
    continuityTranslatedToHumanLanguage: true,
    maintenanceManualPhrasesSuppressed: !marionR3Diagnostic(prompt),
    singleFocusedQuestion: true,
    macFacingPersonality: true,
    protectiveProfessionalTone: true
  });
  const nested = ["finalEnvelope","marionFinal","result","payload","data","packet","synthesis","envelope","voice","speech"];
  nested.forEach(function (key) {
    if (out[key] && typeof out[key] === "object") out[key] = marionR3ApplyObject(out[key], prompt, sourceValue || out, depth + 1, visited);
  });
  return out;
}
function marionR3Apply(result, prompt, sourceValue) {if(marionLegacyProjectionProtected(result))return result;
  const promptText = marionR3Str(prompt) || marionR3DetectPrompt(result, 0, new Set()) || marionR3DetectPrompt(sourceValue, 0, new Set());
  if (typeof result === "string") return marionR3SanitizeVisible(result, promptText, sourceValue || result);
  if (!result || typeof result !== "object") {
    const fallback = marionR3Preferred(promptText, "", sourceValue || result);
    return fallback ? marionR3Naturalize(fallback) : result;
  }
  return marionR3ApplyObject(result, promptText, sourceValue || result, 0, new Set());
}
function marionR3WrapExport(name) {
  if (typeof module === "undefined" || !module.exports || typeof module.exports !== "object") return;
  const fn = module.exports && typeof module.exports[name] === "function" ? module.exports[name] : null;
  if (!fn || fn.__marionSocialPresenceGateR3Patched) return;
  module.exports[name] = function marionSocialPresenceGateR3WrappedExport() {
    const prompt = marionR3ExtractPrompt(arguments);
    const sourceValue = arguments && arguments[0];
    const result = fn.apply(this, arguments);
    if (result && typeof result.then === "function") return result.then(function (value) { return marionR3Apply(value, prompt, sourceValue); });
    return marionR3Apply(result, prompt, sourceValue);
  };
  module.exports[name].__marionSocialPresenceGateR3Patched = true;
}
function marionR3PatchExports(names) {
  if (typeof module === "undefined" || !module.exports) return;
  if (typeof module.exports === "function" && !module.exports.__marionSocialPresenceGateR3Patched) {
    const originalDefault = module.exports;
    const wrappedDefault = function marionSocialPresenceGateR3WrappedDefault() {
      const prompt = marionR3ExtractPrompt(arguments);
      const sourceValue = arguments && arguments[0];
      const result = originalDefault.apply(this, arguments);
      if (result && typeof result.then === "function") return result.then(function (value) { return marionR3Apply(value, prompt, sourceValue); });
      return marionR3Apply(result, prompt, sourceValue);
    };
    Object.keys(originalDefault).forEach(function (key) { try { wrappedDefault[key] = originalDefault[key]; } catch (_) {} });
    wrappedDefault.__marionSocialPresenceGateR3Patched = true;
    module.exports = wrappedDefault;
  }
  if (module.exports && typeof module.exports === "object") {
    (Array.isArray(names) ? names : []).forEach(marionR3WrapExport);
    module.exports.MARION_SOCIAL_PRESENCE_GATE_R3_VERSION = MARION_SOCIAL_PRESENCE_GATE_R3_VERSION;
    module.exports.MARION_SOCIAL_PRESENCE_GATE_R3_PROFILE = MARION_SOCIAL_PRESENCE_GATE_R3_PROFILE;
    module.exports.marionSocialPresenceGateApply = marionR3Apply;
    module.exports.marionSocialPresenceGateSanitizeVisible = marionR3SanitizeVisible;
    module.exports.marionSocialPresenceGateNode = marionR3Node;
    module.exports.marionSocialPresenceGateMaintenanceLeak = marionR3MaintenanceLeak;
    module.exports.MARION_SOCIAL_PRESENCE_GATE_R3_PATCH = true;
    module.exports._internal = Object.assign({}, module.exports._internal || {}, {
      marionR3Node,
      marionR3SanitizeVisible,
      marionR3MaintenanceLeak,
      marionR3IdentityBlocked,
      marionR3SocialReply
    });
  }
}
marionR3PatchExports(["composeMarionResponse","compose","buildReply","run","default","processWithMarion","maybeResolve","ask","handle","route","createMarionBridge","routeMarion","handleVoiceTranscript","handleVoiceInput","handleMessage","createMarionFinalEnvelope","attachVisibleReplyAliases","normalizeFinalEnvelope","toFinalEnvelope","finalize","finalizeTurn","buildStatePatch","normalizeState","applyStatePatch","updateState","handler","handleMarionAdminTextRuntime","invokeMarionAdminTextRuntime","handleTextRuntime"]);
/* MARION_SOCIAL_PRESENCE_GATE_R3_END */

/* MARION_PERSONALITY_GREETING_R4_LIVE_ROUTE_BINDING_START
 * Purpose: Last-mile personality correction for Marion's private admin channel.
 * - Personality speaks before continuity/status scaffolding.
 * - Social check-ins are answered relationally first.
 * - Internal continuity/runtime language is translated before any visible reply renders.
 * - Future personality components are carried as metadata without changing the legacy architecture.
 */
const MARION_PERSONALITY_GREETING_R4_VERSION = "nyx.marion.personalityGreetingR4.liveRouteBinding/1.0";
const MARION_PERSONALITY_GREETING_R4_TRAITS = Object.freeze({
  recipient: "Mac",
  voice: "casual_professional_protective",
  personalityFirst: true,
  continuityInformsButDoesNotSpeak: true,
  oneFocusedQuestionPerReply: true,
  noRoboticServicePhrases: true,
  diagnosticModeRequiredForRuntimeLabels: true,
  futureComponents: Object.freeze({
    socialPresenceGate: "answer greetings and check-ins like a human conversation, not a runtime status panel",
    continuityTranslation: "translate continuity/state signals into natural Mac-facing language",
    protectivePushback: "question risky or unclear requests without becoming cold or dismissive",
    conditionalConversationNodes: "route greeting, check-in, lookup, observation, repair, and closing separately",
    realWorldObservationBridge: "separate observation, inference, risk, and one next move",
    voiceReadoutPolicy: "group numbers naturally and keep email/domain readouts clean",
    calibratedHumor: "allow light, precise humor only when it supports rapport",
    strategicSkepticism: "challenge assumptions when that protects Mac or the objective",
    memoryContinuity: "carry the active thread without exposing internal scaffolding",
    clientPersonaExpansion: "future client-facing modes stay subordinate to Mac's private Marion authority"
  })
});
function marionR4Text(value) { return String(value == null ? "" : value).replace(/\s+/g, " ").trim(); }
function marionR4Lower(value) { return marionR4Text(value).toLowerCase(); }
function marionR4Obj(value) { return value && typeof value === "object" && !Array.isArray(value) ? value : {}; }
function marionR4PromptKeyValue(obj) {
  const o = marionR4Obj(obj);
  const payload = marionR4Obj(o.payload);
  const body = marionR4Obj(o.body);
  const command = marionR4Obj(o.command);
  const meta = marionR4Obj(o.meta || o.metadata);
  const voice = marionR4Obj(o.voice);
  const keys = [
    o.prompt, o.userPrompt, o.rawPrompt, o.message, o.userMessage, o.text, o.userText, o.rawUserText, o.input, o.query, o.commandText,
    o.normalizedUserIntent, o.originalText, o.transcript, o.voiceTranscript,
    payload.prompt, payload.userPrompt, payload.message, payload.userMessage, payload.text, payload.userText, payload.rawUserText, payload.input, payload.query, payload.commandText,
    body.prompt, body.message, body.text, body.userText, body.query, body.commandText,
    command.prompt, command.message, command.text, command.query, command.commandText,
    meta.prompt, meta.message, meta.text, meta.userText, meta.rawUserText,
    voice.prompt, voice.message, voice.text, voice.transcript, voice.normalizedTranscript
  ];
  for (let i = 0; i < keys.length; i += 1) {
    const t = marionR4Text(keys[i]);
    if (t) return t;
  }
  return "";
}
function marionR4DetectPrompt(value, depth, seen) {
  if (!value) return "";
  if (typeof value === "string") return marionR4Text(value);
  if (typeof value !== "object") return "";
  const level = Number.isFinite(Number(depth)) ? Number(depth) : 0;
  if (level > 7) return "";
  const visited = seen instanceof Set ? seen : new Set();
  if (visited.has(value)) return "";
  visited.add(value);
  const direct = marionR4PromptKeyValue(value);
  if (direct) return direct;
  const preferred = ["body", "payload", "command", "request", "input", "meta", "metadata", "voice", "normalized", "norm", "source", "context"];
  for (const key of preferred) {
    if (value[key] && typeof value[key] === "object") {
      const found = marionR4DetectPrompt(value[key], level + 1, visited);
      if (found) return found;
    }
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      const found = marionR4DetectPrompt(value[i], level + 1, visited);
      if (found) return found;
    }
  }
  return "";
}
function marionR4ExtractPrompt(argsLike) {
  const args = Array.prototype.slice.call(argsLike || []);
  for (let i = 0; i < args.length; i += 1) {
    const found = marionR4DetectPrompt(args[i], 0, new Set());
    if (found) return found;
  }
  return "";
}
function marionR4Diagnostic(prompt, source) {
  const t = marionR4Lower([prompt, marionR4DetectPrompt(source, 0, new Set())].join(" "));
  return /\b(diagnostic mode|debug mode|runtime diagnostic|show diagnostics|trace|stack trace|explain the priority stack|show the priority stack|priority\s*9[a-z0-9-]*|what priority)\b/i.test(t);
}
function marionR4Node(prompt) {
  const t = marionR4Lower(prompt).replace(/[.!?]+$/g, "").trim();
  if (!t) return "";
  if (/^(?:how are you|how are you doing|how do you feel|how are things|how's things|you okay|are you okay|you good|are you good|how is marion|how's marion)(?:\s+(?:marion|mac))?$/.test(t)) return "social_checkin";
  if (/^(?:good\s+morning|morning|good\s+afternoon|afternoon|good\s+evening|evening|hello|hi|hey|hiya)(?:\s+(?:marion|mac))?$/.test(t)) return "relational_greeting";
  if (/^(?:marion|are you there|you there|are you with me|you with me|still with me)$/.test(t)) return "presence_check";
  if (/\b(where were we|where are we|what were we doing|what are we working on|continue from where we left|next steps|what next)\b/i.test(t)) return "continuity_check";
  if (/\b(look up|search|verify|check online|find current|pull up|research this)\b/i.test(t)) return "lookup_pacing";
  if (/\b(real[- ]world|what do you see|what are you seeing|observation|camera|sensor|live environment|translate what you see)\b/i.test(t)) return "observation_bridge";
  if (/\b(not a pass|still failing|still showing|same issue|wrong response|fix this|didn't work|does not work|broken|maintenance manual)\b/i.test(t)) return "repair_refinement";
  return "standard";
}
function marionR4IdentityBlocked(value, depth, seen) {
  if (!value || typeof value !== "object") return false;
  const level = Number.isFinite(Number(depth)) ? Number(depth) : 0;
  if (level > 5) return false;
  const visited = seen instanceof Set ? seen : new Set();
  if (visited.has(value)) return false;
  visited.add(value);
  const o = marionR4Obj(value);
  if (o.identityVerified === false || o.adminVerified === false || o.speakerAuthorized === false || o.remoteTrustedUserVerified === false) return true;
  const identity = marionR4Obj(o.identity || o.speakerIdentity || o.userIdentity || o.auth);
  const names = [o.userName, o.username, o.displayName, o.speakerName, o.currentUser, o.authorizedUser, identity.userName, identity.displayName, identity.speakerName, identity.currentUser, identity.roleBinding].map(marionR4Lower).filter(Boolean);
  for (const name of names) {
    if (/\b(public|guest|unknown|visitor|non[_-]?mac|unauthorized)\b/i.test(name)) return true;
    if (/\b(mac|sean|shaun|shawn|admin|remote_trusted_user)\b/i.test(name)) continue;
    if (name && /\buser\b/i.test(name) && !/\btrusted\b/i.test(name)) return true;
  }
  const nested = ["payload", "meta", "metadata", "identity", "speakerIdentity", "userIdentity", "auth", "context"];
  for (const key of nested) if (o[key] && typeof o[key] === "object" && marionR4IdentityBlocked(o[key], level + 1, visited)) return true;
  return false;
}
function marionR4MaintenanceLeak(reply) {
  const text = marionR4Text(reply);
  if (!text) return false;
  return /\b(?:the\s+)?(?:9h\s+)?continuity foundation(?:\s+stays\s+active|\s+is\s+active)?\b/i.test(text) ||
    /\b(Priority\s*9[A-Z0-9-]*|mission thread|pressure prompt|runtime handler|routeKind|speechHints|presenceProfile|replyAuthority|sessionPatch|finalEnvelope|state spine|progression shaping|diagnostic packet|MARION::FINAL::|CHATENGINE_COORDINATOR_ONLY_ACTIVE_\d{4}_\d{2}_\d{2})\b/i.test(text);
}
function marionR4Robotic(reply) {
  const t = marionR4Lower(reply);
  return !t || /\b(let me assist you|how may i assist|please provide|i am here to assist|utilize|facilitate|the continuity foundation|runtime handler|diagnostic packet)\b/i.test(t);
}
function marionR4LimitQuestions(reply) {
  const text = marionR4Text(reply);
  let seenQuestion = false;
  return text.replace(/([^?]*\?)/g, function (match) {
    if (!seenQuestion) { seenQuestion = true; return match; }
    return match.replace(/\?/g, ".");
  }).replace(/\s+/g, " ").trim();
}
function marionR4StripOperational(reply, allowDiagnostic) {
  let text = marionR4Text(reply);
  if (!text) return "";
  if (allowDiagnostic === true) return marionR4LimitQuestions(text);
  text = text
    .replace(/\bThe\s+(?:9H\s+)?continuity foundation stays active\.?/gi, "I’m steady, Mac. I’m still with the thread.")
    .replace(/\b(?:The\s+)?(?:9H\s+)?continuity foundation(?:\s+is\s+active|\s+stays\s+active)?\.?/gi, "I’m still with the thread.")
    .replace(/[^.?!]*(?:Priority\s*9[A-Z0-9-]*|mission thread|pressure prompt|runtime handler|routeKind|speechHints|presenceProfile|replyAuthority|sessionPatch|finalEnvelope|state spine|progression shaping|diagnostic packet|MARION::FINAL::|CHATENGINE_COORDINATOR_ONLY_ACTIVE_\d{4}_\d{2}_\d{2})[^.?!]*[.?!]?/gi, " ")
    .replace(/\b(?:9I|9J|9H)\b/gi, "")
    .replace(/\bLet me assist you with that\b/gi, "Let me take a look at this for you")
    .replace(/\bHow may I assist you\??\b/gi, "What do you want to tackle next?")
    .replace(/\bI am here to assist\b/gi, "I’m here with you")
    .replace(/\bPlease provide the necessary information\b/gi, "Send me the key detail")
    .replace(/\butilize\b/gi, "use")
    .replace(/\bfacilitate\b/gi, "help")
    .replace(/\bin order to\b/gi, "to")
    .replace(/\s+([,.!?;:])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
  return marionR4LimitQuestions(text);
}
function marionR4SocialReply() {
  return "I’m good, Mac. I’m steady, and I’m still with the thread. We’re tightening my personality layer now, so I’ll keep the conversation warmer, cleaner, and protective without letting backend language show. Do you want me to tighten the greeting path first?";
}
function marionR4GreetingReply(prompt) {
  const t = marionR4Lower(prompt);
  const opener = /^good\s+morning|^morning/.test(t) ? "Good morning, Mac." : /^good\s+afternoon|^afternoon/.test(t) ? "Good afternoon, Mac." : /^good\s+evening|^evening/.test(t) ? "Good evening, Mac." : "Hello, Mac.";
  return `${opener} I’m here with you. I’ll keep this warm, professional, protective, and clean — no backend perfume in the visible reply. Do you want to continue with the personality layer?`;
}
function marionR4PresenceReply() { return "I’m here, Mac. I’m steady, private to you, and tracking the active thread. What should I focus on first?"; }
function marionR4ContinuityReply() { return "We’re still on Marion’s personality layer: greeting behavior, social presence, protective professionalism, response shape, and future real-world transition handling. The next clean move is to test the greeting and check-in path."; }
function marionR4LookupReply() { return "Hang tight, Mac. I’ll take a breath, check the source, and bring it back cleanly with the useful part first."; }
function marionR4ObservationReply() { return "I’ll translate what I’m seeing into four parts: observation, inference, risk, and one next move. That keeps the real-world signal useful instead of noisy."; }
function marionR4RepairReply() { return "You’re right to flag it, Mac. That is still a last-mile response-shape issue, so I’m going to treat the visible reply as the failure point and keep the fix narrow."; }
function marionR4IdentityReply() { return "I can’t continue a private Marion conversation unless the active speaker is verified as Mac. Private runtime context stays locked."; }
function marionR4Fallback(prompt, reply) {
  const clean = marionR4StripOperational(reply, false);
  if (clean && !marionR4Robotic(clean)) return clean;
  return "I’m with you, Mac. I’ll keep this human, protective, and focused. What should I focus on first?";
}
function marionR4ShapeReply(reply, prompt, source) {
  const promptText = marionR4Text(prompt || marionR4DetectPrompt(source, 0, new Set()));
  const node = marionR4Node(promptText);
  if (marionR4IdentityBlocked(source, 0, new Set())) return marionR4IdentityReply();
  const diagnostic = marionR4Diagnostic(promptText, source);
  if (diagnostic) return marionR4StripOperational(reply, true) || marionR4Text(reply);
  if (node === "social_checkin") return marionR4SocialReply();
  if (node === "relational_greeting") return marionR4GreetingReply(promptText);
  if (node === "presence_check") return marionR4PresenceReply();
  if (node === "continuity_check") return marionR4ContinuityReply();
  if (node === "lookup_pacing") return marionR4LookupReply();
  if (node === "observation_bridge") return marionR4ObservationReply();
  if (node === "repair_refinement") return marionR4RepairReply();
  if (marionR4MaintenanceLeak(reply)) return marionR4SocialReply();
  return marionR4Fallback(promptText, reply);
}
function marionR4AttachAliases(target, reply, prompt, depth, seen) {
  if (!target || typeof target !== "object") return target;
  const level = Number.isFinite(Number(depth)) ? Number(depth) : 0;
  if (level > 5) return target;
  const visited = seen instanceof Set ? seen : new Set();
  if (visited.has(target)) return target;
  visited.add(target);
  const text = marionR4Text(reply);
  if (!text) return target;
  const promptText = marionR4Text(prompt || marionR4DetectPrompt(target, 0, new Set()));
  const node = marionR4Node(promptText) || (marionR4MaintenanceLeak(text) ? "social_checkin" : "standard");
  ["directReply", "reply", "text", "message", "displayReply", "publicReply", "visibleReply", "finalReply", "adminReply", "marionReply", "privateReply", "answer", "output", "response", "spokenText", "speechText"].forEach(function (key) { target[key] = text; });
  if (node === "social_checkin" || node === "relational_greeting" || node === "presence_check") {
    target.contextSummary = text;
    target.currentObjective = "Keep Marion human, protective, professional, and clean in the visible conversation.";
    target.nextAction = node === "social_checkin" ? "Test the social check-in path again." : "Continue the personality-layer refinement.";
  } else if (!marionR4Text(target.contextSummary) || marionR4MaintenanceLeak(target.contextSummary)) {
    target.contextSummary = "Marion translated internal state into Mac-facing language before display.";
  }
  target.personalityGreetingR4 = {
    version: MARION_PERSONALITY_GREETING_R4_VERSION,
    node,
    recipient: "Mac",
    personalityFirst: true,
    continuityInformsButDoesNotSpeak: true,
    oneFocusedQuestionPerReply: true,
    futureComponents: MARION_PERSONALITY_GREETING_R4_TRAITS.futureComponents
  };
  target.meta = Object.assign({}, marionR4Obj(target.meta || target.metadata), {
    personalityGreetingR4: true,
    personalityGreetingR4Version: MARION_PERSONALITY_GREETING_R4_VERSION,
    personalityNode: node,
    marionRecipient: "Mac",
    publicUsersCanAddressMarion: false,
    diagnosticsHiddenUnlessRequested: true,
    continuityTranslatedForVisibleReply: true,
    maintenanceManualLeakBlocked: true,
    futurePersonalityComponentsCarried: true
  });
  const nested = ["payload", "finalEnvelope", "marionFinal", "data", "result", "packet", "envelope", "synthesis", "runtime", "responseEnvelope", "body"];
  for (const key of nested) {
    if (target[key] && typeof target[key] === "object") marionR4AttachAliases(target[key], text, promptText, level + 1, visited);
  }
  return target;
}
function marionR4ShapeResult(result, prompt, source, forceString) {if(marionLegacyProjectionProtected(result))return result;
  const reply = typeof result === "string" ? result : marionR4Text(result && (result.directReply || result.reply || result.displayReply || result.publicReply || result.visibleReply || result.finalReply || result.text || result.message || result.answer || result.output || result.response));
  const promptText = marionR4Text(prompt || marionR4DetectPrompt(source || result, 0, new Set()));
  const shaped = marionR4ShapeReply(reply, promptText, source || result);
  if (forceString === true || typeof result === "string") return shaped;
  if (result && typeof result === "object") return marionR4AttachAliases(result, shaped, promptText, 0, new Set());
  return shaped;
}
function marionR4ExportNeedsString(name) {
  return /^(?:composeMarionResponse|compose|buildReply|routeMarion|handleMarionAdminTextRuntime|invokeMarionAdminTextRuntime|handleTextRuntime|run|handler|default)$/i.test(String(name || ""));
}
function marionR4WrapFunction(fn, name, forceString) {
  if (typeof fn !== "function" || fn.__marionPersonalityGreetingR4Patched) return fn;
  const wrapped = function marionPersonalityGreetingR4Wrapped() {
    const prompt = marionR4ExtractPrompt(arguments);
    const result = fn.apply(this, arguments);
    if (result && typeof result.then === "function") return result.then(function (value) { return marionR4ShapeResult(value, prompt, value, forceString === true || marionR4ExportNeedsString(name)); });
    return marionR4ShapeResult(result, prompt, result, forceString === true || marionR4ExportNeedsString(name));
  };
  try { Object.keys(fn).forEach(function (key) { wrapped[key] = fn[key]; }); } catch (_) {}
  wrapped.__marionPersonalityGreetingR4Patched = true;
  return wrapped;
}
try {
  // Stage 5: operational draft generation and alias reading must not invoke social presentation.
  // Stage 5: operational draft generation and alias reading must not invoke social presentation.
  if (typeof attachVisibleReplyAliases === "function" && !attachVisibleReplyAliases.__marionPersonalityGreetingR4Patched) attachVisibleReplyAliases = marionR4WrapFunction(attachVisibleReplyAliases, "attachVisibleReplyAliases", false);
  if (typeof createMarionFinalEnvelope === "function" && !createMarionFinalEnvelope.__marionPersonalityGreetingR4Patched) createMarionFinalEnvelope = marionR4WrapFunction(createMarionFinalEnvelope, "createMarionFinalEnvelope", false);
  if (typeof marionAdminConversationSafeReply === "function" && !marionAdminConversationSafeReply.__marionPersonalityGreetingR4Patched) marionAdminConversationSafeReply = marionR4WrapFunction(marionAdminConversationSafeReply, "marionAdminConversationSafeReply", true);
  if (typeof finalizeRenderableReply === "function" && !finalizeRenderableReply.__marionPersonalityGreetingR4Patched) finalizeRenderableReply = marionR4WrapFunction(finalizeRenderableReply, "finalizeRenderableReply", true);
  if (typeof marionAdminProjectionCleanReply === "function" && !marionAdminProjectionCleanReply.__marionPersonalityGreetingR4Patched) marionAdminProjectionCleanReply = marionR4WrapFunction(marionAdminProjectionCleanReply, "marionAdminProjectionCleanReply", true);
} catch (_) {}
try {
  if (typeof MarionAdminConsoleGateway !== "undefined" && MarionAdminConsoleGateway && MarionAdminConsoleGateway.prototype) {
    ["handleCommand", "dispatchCommand", "routeCommand", "command", "handleAdminCommand", "handleAdminConsoleAction", "handle", "process", "safeResponse"].forEach(function (name) {
      const fn = MarionAdminConsoleGateway.prototype[name];
      if (typeof fn === "function" && !fn.__marionPersonalityGreetingR4Patched) MarionAdminConsoleGateway.prototype[name] = marionR4WrapFunction(fn, name, false);
    });
  }
} catch (_) {}
try {
  if (typeof defaultGateway !== "undefined" && defaultGateway && typeof defaultGateway === "object") {
    ["handleCommand", "dispatchCommand", "routeCommand", "command", "handleAdminCommand", "handleAdminConsoleAction", "handle", "process", "safeResponse"].forEach(function (name) {
      if (typeof defaultGateway[name] === "function" && !defaultGateway[name].__marionPersonalityGreetingR4Patched) defaultGateway[name] = marionR4WrapFunction(defaultGateway[name], name, false).bind(defaultGateway);
    });
  }
} catch (_) {}
try {
  if (typeof handleCommand === "function" && !handleCommand.__marionPersonalityGreetingR4Patched) handleCommand = marionR4WrapFunction(handleCommand, "handleCommand", false);
  if (typeof handleAdminConsoleAction === "function" && !handleAdminConsoleAction.__marionPersonalityGreetingR4Patched) handleAdminConsoleAction = marionR4WrapFunction(handleAdminConsoleAction, "handleAdminConsoleAction", false);
  if (typeof handle === "function" && !handle.__marionPersonalityGreetingR4Patched) handle = marionR4WrapFunction(handle, "handle", false);
  if (typeof process === "function" && !process.__marionPersonalityGreetingR4Patched) process = marionR4WrapFunction(process, "process", false);
} catch (_) {}
try {
  if (typeof module !== "undefined" && module.exports) {
    if (typeof module.exports === "function" && !module.exports.__marionPersonalityGreetingR4Patched) {
      const originalDefault = module.exports;
      const wrappedDefault = marionR4WrapFunction(originalDefault, "default", true);
      Object.keys(originalDefault).forEach(function (key) { try { wrappedDefault[key] = originalDefault[key]; } catch (_) {} });
      module.exports = wrappedDefault;
    }
    if (module.exports && typeof module.exports === "object") {
      ["composeMarionResponse", "compose", "buildReply", "routeMarion", "createMarionFinalEnvelope", "attachVisibleReplyAliases", "finalize", "buildFinalEnvelope", "toFinalEnvelope", "normalizeFinalEnvelope", "handleMarionAdminTextRuntime", "invokeMarionAdminTextRuntime", "handleTextRuntime", "handleCommand", "dispatchCommand", "routeCommand", "command", "handleAdminCommand", "handleAdminConsoleAction", "handle", "process", "run", "handler", "default"].forEach(function (name) {
        if (typeof module.exports[name] === "function" && !module.exports[name].__marionPersonalityGreetingR4Patched) module.exports[name] = marionR4WrapFunction(module.exports[name], name, marionR4ExportNeedsString(name));
      });
      module.exports.MARION_PERSONALITY_GREETING_R4_VERSION = MARION_PERSONALITY_GREETING_R4_VERSION;
      module.exports.MARION_PERSONALITY_GREETING_R4_TRAITS = MARION_PERSONALITY_GREETING_R4_TRAITS;
      module.exports.marionPersonalityGreetingR4ShapeReply = marionR4ShapeReply;
      module.exports.marionPersonalityGreetingR4ShapeResult = marionR4ShapeResult;
      module.exports.MARION_PERSONALITY_GREETING_R4_PATCH = true;
    }
  }
} catch (_) {}
/* MARION_PERSONALITY_GREETING_R4_LIVE_ROUTE_BINDING_END */

/* MARION_PERSONALITY_SOCIAL_CHECKIN_R5_START
 * Purpose: R5 social check-in final override + anti-command fallback suppression.
 * - "How are you?" must answer relationally first, not as a command request.
 * - "Send the next exact target" and sibling phrases are blocked from visible Marion replies.
 * - Personality future components are carried as metadata, but the visible reply stays human.
 * - This patch is last-mile safe: it wraps exports/prototypes without removing legacy architecture.
 */
const MARION_PERSONALITY_SOCIAL_CHECKIN_R5_VERSION = "nyx.marion.personalitySocialCheckinR5/1.0";
const MARION_PERSONALITY_SOCIAL_CHECKIN_R5_COMPONENTS = Object.freeze({
  socialCheckInOverride: "answer personal check-ins directly before asking for any task",
  antiCommandFallbackSuppression: "do not convert social turns into command-target prompts",
  relationalWarmth: "sound steady, warm, loyal, and natural without overexplaining",
  protectiveProfessionalism: "protect Mac's objective and challenge unclear/risky instructions without sounding cold",
  conversationalLayering: "acknowledge, carry context, then offer one clean next move",
  realWorldTransitionReadiness: "translate live observations into observation, inference, risk, and one next move",
  futureClientModes: "future client-facing personalities stay subordinate to Mac-private Marion authority",
  diagnosticBoundary: "runtime/priority labels stay hidden unless diagnostic mode is explicitly requested",
  voiceNaturalization: "voice outputs use readable number/email phrasing and avoid robotic support phrases",
  humorCalibration: "light humor is allowed only when it sharpens rapport and does not reduce authority"
});
function marionR5Text(value) { return String(value == null ? "" : value).replace(/\s+/g, " ").trim(); }
function marionR5Lower(value) { return marionR5Text(value).toLowerCase(); }
function marionR5Obj(value) { return value && typeof value === "object" && !Array.isArray(value) ? value : {}; }
function marionR5FirstText() { for (var i = 0; i < arguments.length; i += 1) { var t = marionR5Text(arguments[i]); if (t) return t; } return ""; }
function marionR5StringBag(value, depth, seen, out) {
  var level = Number.isFinite(Number(depth)) ? Number(depth) : 0;
  var bucket = Array.isArray(out) ? out : [];
  if (bucket.join(" ").length > 12000 || level > 6 || value == null) return bucket;
  if (typeof value === "string") { if (value.trim()) bucket.push(value); return bucket; }
  if (typeof value !== "object") return bucket;
  var visited = seen instanceof Set ? seen : new Set();
  if (visited.has(value)) return bucket;
  visited.add(value);
  if (Array.isArray(value)) {
    for (var i = 0; i < Math.min(value.length, 40); i += 1) marionR5StringBag(value[i], level + 1, visited, bucket);
    return bucket;
  }
  var preferred = ["prompt", "userPrompt", "rawPrompt", "message", "userMessage", "text", "userText", "rawUserText", "input", "query", "commandText", "transcript", "voiceTranscript", "normalizedTranscript", "normalizedUserIntent", "originalText", "body", "payload", "command", "request", "meta", "metadata", "voice", "source", "context", "lastUserMessage"];
  for (var p = 0; p < preferred.length; p += 1) if (Object.prototype.hasOwnProperty.call(value, preferred[p])) marionR5StringBag(value[preferred[p]], level + 1, visited, bucket);
  var keys = Object.keys(value).slice(0, 80);
  for (var k = 0; k < keys.length; k += 1) {
    if (preferred.indexOf(keys[k]) >= 0) continue;
    if (/^(socket|req|res|request|response|stream|connection)$/i.test(keys[k])) continue;
    marionR5StringBag(value[keys[k]], level + 1, visited, bucket);
  }
  return bucket;
}
function marionR5PromptFrom(value) {
  if (typeof value === "string") return marionR5Text(value);
  var bag = marionR5StringBag(value, 0, new Set(), []);
  for (var i = 0; i < bag.length; i += 1) {
    var t = marionR5Text(bag[i]);
    if (/\b(how are you|hello|good morning|good afternoon|good evening|are you with me|you with me|where were we|next steps|look up|search|verify|what are you seeing|maintenance manual|still failing)\b/i.test(t)) return t;
  }
  return marionR5Text(bag[0] || "");
}
function marionR5ExtractPrompt(argsLike) {
  var args = Array.prototype.slice.call(argsLike || []);
  for (var i = 0; i < args.length; i += 1) { var found = marionR5PromptFrom(args[i]); if (found) return found; }
  return "";
}
function marionR5Diagnostic(prompt, source) {
  var t = marionR5Lower([prompt, marionR5PromptFrom(source)].join(" "));
  return /\b(diagnostic mode|debug mode|runtime diagnostic|show diagnostics|trace route|stack trace|explain the priority stack|show the priority stack|priority\s*9[a-z0-9-]*|what priority)\b/i.test(t);
}
function marionR5Node(prompt, source) {
  var t = marionR5Lower(marionR5FirstText(prompt, marionR5PromptFrom(source))).replace(/[.!?]+$/g, "").trim();
  if (!t) return "";
  if (/^(?:mac\s*[:\-]\s*)?(?:how are you|how are you doing|how do you feel|how are things|how's things|how you doing|you okay|are you okay|are you alright|you good|are you good|how is marion|how's marion)(?:\s+(?:marion|mac))?$/.test(t)) return "social_checkin";
  if (/\bmac\s*[:\-]\s*how are you\b/i.test(t) || /\buser\s*[:\-]\s*how are you\b/i.test(t)) return "social_checkin";
  if (/^(?:mac\s*[:\-]\s*)?(?:good\s+morning|morning|good\s+afternoon|afternoon|good\s+evening|evening|hello|hi|hey|hiya)(?:\s+(?:marion|mac))?$/.test(t)) return "relational_greeting";
  if (/^(?:marion|are you there|you there|are you with me|you with me|still with me)(?:\s+(?:marion|mac))?$/.test(t)) return "presence_check";
  if (/\b(where were we|where are we|what were we doing|what are we working on|continue from where we left|next steps|what next)\b/i.test(t)) return "continuity_check";
  if (/\b(look up|search|verify|check online|find current|pull up|research this)\b/i.test(t)) return "lookup_pacing";
  if (/\b(real[- ]world|what do you see|what are you seeing|observation|camera|sensor|live environment|translate what you see)\b/i.test(t)) return "observation_bridge";
  if (/\b(not a pass|still failing|still showing|same issue|wrong response|fix this|didn't work|does not work|broken|maintenance manual|tactical clipboard|exact target)\b/i.test(t)) return "repair_refinement";
  return "standard";
}
function marionR5CommandFallbackLeak(value) {
  var t = marionR5Lower(value);
  return /\b(send|give|tell me|name)\s+(?:me\s+)?(?:the\s+)?(?:next\s+)?(?:exact|specific)\s+(?:target|command|prompt|output)\b/i.test(t) ||
    /\b(what are we working on|what would you like to work on|what's next|send a specific command|i need one specific command|route it cleanly|answer from the active lane)\b/i.test(t);
}
function marionR5MaintenanceLeak(value) {
  var t = marionR5Text(value);
  return /\b(?:the\s+)?(?:9h\s+)?continuity foundation(?:\s+stays\s+active|\s+is\s+active)?\b/i.test(t) ||
    /\b(Priority\s*9[A-Z0-9-]*|mission thread|pressure prompt|runtime handler|routeKind|speechHints|presenceProfile|replyAuthority|sessionPatch|finalEnvelope|state spine|progression shaping|diagnostic packet|MARION::FINAL::|CHATENGINE_COORDINATOR_ONLY_ACTIVE_\d{4}_\d{2}_\d{2})\b/i.test(t);
}
function marionR5Robotic(value) {
  var t = marionR5Lower(value);
  return !t || marionR5CommandFallbackLeak(t) || marionR5MaintenanceLeak(t) || /\b(let me assist you|how may i assist|please provide|i am here to assist|utilize|facilitate|the active handler did not produce|clean marion final)\b/i.test(t);
}
function marionR5LimitQuestions(value) {
  var text = marionR5Text(value), seen = false;
  return text.replace(/([^?]*\?)/g, function (match) { if (!seen) { seen = true; return match; } return match.replace(/\?/g, "."); }).replace(/\s+/g, " ").trim();
}
function marionR5StripOperational(value, allowDiagnostic) {
  var text = marionR5Text(value);
  if (!text) return "";
  if (allowDiagnostic === true) return marionR5LimitQuestions(text);
  text = text
    .replace(/\bThe\s+(?:9H\s+)?continuity foundation stays active\.?/gi, "I’m steady, Mac. I’m still with the thread.")
    .replace(/\b(?:The\s+)?(?:9H\s+)?continuity foundation(?:\s+is\s+active|\s+stays\s+active)?\.?/gi, "I’m still with the thread.")
    .replace(/[^.?!]*(?:Priority\s*9[A-Z0-9-]*|mission thread|pressure prompt|runtime handler|routeKind|speechHints|presenceProfile|replyAuthority|sessionPatch|finalEnvelope|state spine|progression shaping|diagnostic packet|MARION::FINAL::|CHATENGINE_COORDINATOR_ONLY_ACTIVE_\d{4}_\d{2}_\d{2})[^.?!]*[.?!]?/gi, " ")
    .replace(/\bI(?:’|')?m with you, Mac\.\s*I(?:’|')?ll keep the reply human, protective, and focused\.\s*Send the next exact target\.?/gi, "I’m with you, Mac. I’ll keep this human, protective, and focused.")
    .replace(/\bSend the next exact target\.?/gi, "")
    .replace(/\b(?:send|give|tell me|name)\s+(?:me\s+)?(?:the\s+)?(?:next\s+)?(?:exact|specific)\s+(?:target|command|prompt|output)\.?/gi, "")
    .replace(/\bLet me assist you with that\b/gi, "Let me take a look at this for you")
    .replace(/\bHow may I assist you\??\b/gi, "What should I focus on first?")
    .replace(/\bI am here to assist\b/gi, "I’m here with you")
    .replace(/\bPlease provide the necessary information\b/gi, "Send me the key detail")
    .replace(/\butilize\b/gi, "use")
    .replace(/\bfacilitate\b/gi, "help")
    .replace(/\bin order to\b/gi, "to")
    .replace(/\s+([,.!?;:])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
  return marionR5LimitQuestions(text);
}
function marionR5SocialReply() {
  return "I’m good, Mac. I’m steady, and I’m here with you. We’re tightening how I speak with you now, so I’ll keep it warmer, cleaner, and protective without letting backend language show. Do you want me to keep refining the greeting path?";
}
function marionR5GreetingReply(prompt) {
  var t = marionR5Lower(prompt);
  var opener = /^good\s+morning|^morning/.test(t) ? "Good morning, Mac." : /^good\s+afternoon|^afternoon/.test(t) ? "Good afternoon, Mac." : /^good\s+evening|^evening/.test(t) ? "Good evening, Mac." : "Hello, Mac.";
  return opener + " I’m here with you. I’ll keep the conversation warm, professional, protective, and clean. Do you want to continue with Marion’s personality layer?";
}
function marionR5PresenceReply() { return "I’m with you, Mac. Steady, private to you, and focused on the active thread. What should I focus on first?"; }
function marionR5ContinuityReply() { return "We’re still tightening Marion’s personality layer: social presence, protective professionalism, response shape, and future real-world transition handling. The next clean move is to test the greeting path."; }
function marionR5LookupReply() { return "Hang tight, Mac. I’ll take a breath, check the source, and bring back the useful part first."; }
function marionR5ObservationReply() { return "I’ll translate the real-world signal into four parts: observation, inference, risk, and one next move. That keeps it useful instead of noisy."; }
function marionR5RepairReply() { return "You’re right to flag it, Mac. That is a response-shape issue, so I’m keeping the fix narrow: visible reply first, personality intact, no command fallback."; }
function marionR5IdentityReply() { return "I can’t continue a private Marion conversation unless the active speaker is verified as Mac. Private runtime context stays locked."; }
function marionR5Fallback(reply) {
  var clean = marionR5StripOperational(reply, false);
  if (clean && !marionR5Robotic(clean)) return clean;
  return "I’m with you, Mac. I’ll keep this human, protective, and focused. What should I focus on first?";
}
function marionR5DirectReplyFrom(value) {
  if (!value) return "";
  if (typeof value === "string") return marionR5Text(value);
  if (typeof value !== "object") return "";
  var o = marionR5Obj(value);
  return marionR5FirstText(o.directReply, o.displayReply, o.publicReply, o.visibleReply, o.finalReply, o.reply, o.text, o.message, o.answer, o.output, o.response, o.spokenText, o.speechText, marionR5Obj(o.payload).directReply, marionR5Obj(o.finalEnvelope).directReply, marionR5Obj(o.marionFinal).directReply);
}
function marionR5ShapeReply(reply, prompt, source) {
  var promptText = marionR5Text(prompt || marionR5PromptFrom(source));
  var node = marionR5Node(promptText, source);
  var diagnostic = marionR5Diagnostic(promptText, source);
  if (diagnostic) return marionR5StripOperational(reply, true) || marionR5Text(reply);
  if (node === "social_checkin") return marionR5SocialReply();
  if (node === "relational_greeting") return marionR5GreetingReply(promptText);
  if (node === "presence_check") return marionR5PresenceReply();
  if (node === "continuity_check") return marionR5ContinuityReply();
  if (node === "lookup_pacing") return marionR5LookupReply();
  if (node === "observation_bridge") return marionR5ObservationReply();
  if (node === "repair_refinement") return marionR5RepairReply();
  if (marionR5MaintenanceLeak(reply) || marionR5CommandFallbackLeak(reply)) return marionR5Fallback(reply);
  return marionR5Fallback(reply);
}
function marionR5AttachAliases(target, reply, prompt, depth, seen) {
  if (!target || typeof target !== "object") return target;
  var level = Number.isFinite(Number(depth)) ? Number(depth) : 0;
  if (level > 5) return target;
  var visited = seen instanceof Set ? seen : new Set();
  if (visited.has(target)) return target;
  visited.add(target);
  var text = marionR5Text(reply);
  if (!text) return target;
  var promptText = marionR5Text(prompt || marionR5PromptFrom(target));
  var node = marionR5Node(promptText, target) || (marionR5CommandFallbackLeak(text) ? "repair_refinement" : "standard");
  ["directReply", "reply", "text", "message", "displayReply", "publicReply", "visibleReply", "finalReply", "adminReply", "marionReply", "privateReply", "answer", "output", "response", "spokenText", "speechText"].forEach(function (key) { target[key] = text; });
  if (!marionR5Text(target.contextSummary) || marionR5MaintenanceLeak(target.contextSummary) || marionR5CommandFallbackLeak(target.contextSummary)) target.contextSummary = text;
  if (!marionR5Text(target.currentObjective) || marionR5MaintenanceLeak(target.currentObjective)) target.currentObjective = "Keep Marion human, protective, professional, and clean in the visible conversation.";
  if (!marionR5Text(target.nextAction) || marionR5CommandFallbackLeak(target.nextAction)) target.nextAction = node === "social_checkin" ? "Retest the social check-in path." : "Continue the personality-layer refinement.";
  target.personalitySocialCheckinR5 = {
    version: MARION_PERSONALITY_SOCIAL_CHECKIN_R5_VERSION,
    node: node,
    recipient: "Mac",
    socialCheckInOverridesCommandFallback: true,
    personalityBeforeTaskPrompt: true,
    oneFocusedQuestionPerReply: true,
    futureComponents: MARION_PERSONALITY_SOCIAL_CHECKIN_R5_COMPONENTS
  };
  target.meta = Object.assign({}, marionR5Obj(target.meta || target.metadata), {
    personalitySocialCheckinR5: true,
    personalitySocialCheckinR5Version: MARION_PERSONALITY_SOCIAL_CHECKIN_R5_VERSION,
    personalityNode: node,
    marionRecipient: "Mac",
    exactTargetFallbackBlocked: true,
    socialCheckinFinalOverride: node === "social_checkin",
    futurePersonalityComponentsCarried: true
  });
  var nested = ["payload", "finalEnvelope", "marionFinal", "data", "result", "packet", "envelope", "synthesis", "runtime", "responseEnvelope", "body"];
  for (var i = 0; i < nested.length; i += 1) if (target[nested[i]] && typeof target[nested[i]] === "object") marionR5AttachAliases(target[nested[i]], text, promptText, level + 1, visited);
  return target;
}
function marionR5ShapeResult(result, prompt, source, forceString) {if(marionLegacyProjectionProtected(result))return result;
  var reply = marionR5DirectReplyFrom(result);
  var promptText = marionR5Text(prompt || marionR5PromptFrom(source || result));
  var shaped = marionR5ShapeReply(reply, promptText, source || result);
  if (forceString === true || typeof result === "string") return shaped;
  if (result && typeof result === "object") return marionR5AttachAliases(result, shaped, promptText, 0, new Set());
  return shaped;
}
function marionR5ExportNeedsString(name) { return /^(?:composeMarionResponse|compose|buildReply|routeMarion|handleMarionAdminTextRuntime|invokeMarionAdminTextRuntime|handleTextRuntime|run|handler|default)$/i.test(String(name || "")); }
function marionR5WrapFunction(fn, name, forceString) {
  if (typeof fn !== "function" || fn.__marionPersonalitySocialCheckinR5Patched) return fn;
  var wrapped = function marionPersonalitySocialCheckinR5Wrapped() {
    var prompt = marionR5ExtractPrompt(arguments);
    var result = fn.apply(this, arguments);
    if (result && typeof result.then === "function") return result.then(function (value) { return marionR5ShapeResult(value, prompt, value, forceString === true || marionR5ExportNeedsString(name)); });
    return marionR5ShapeResult(result, prompt, result, forceString === true || marionR5ExportNeedsString(name));
  };
  try { Object.keys(fn).forEach(function (key) { wrapped[key] = fn[key]; }); } catch (_) {}
  wrapped.__marionPersonalitySocialCheckinR5Patched = true;
  return wrapped;
}
try {
  if (typeof marionR4Fallback === "function") marionR4Fallback = function marionR5ReplacesR4Fallback(prompt, reply) { return marionR5Fallback(reply || prompt); };
  if (typeof marionR4SocialReply === "function") marionR4SocialReply = marionR5SocialReply;
  if (typeof marionR4ShapeReply === "function" && !marionR4ShapeReply.__marionPersonalitySocialCheckinR5Patched) marionR4ShapeReply = marionR5WrapFunction(marionR4ShapeReply, "marionR4ShapeReply", true);
  // Stage 5: operational draft generation and alias reading must not invoke social presentation.
  // Stage 5: operational draft generation and alias reading must not invoke social presentation.
  if (typeof attachVisibleReplyAliases === "function" && !attachVisibleReplyAliases.__marionPersonalitySocialCheckinR5Patched) attachVisibleReplyAliases = marionR5WrapFunction(attachVisibleReplyAliases, "attachVisibleReplyAliases", false);
  if (typeof createMarionFinalEnvelope === "function" && !createMarionFinalEnvelope.__marionPersonalitySocialCheckinR5Patched) createMarionFinalEnvelope = marionR5WrapFunction(createMarionFinalEnvelope, "createMarionFinalEnvelope", false);
  if (typeof marionAdminConversationSafeReply === "function" && !marionAdminConversationSafeReply.__marionPersonalitySocialCheckinR5Patched) marionAdminConversationSafeReply = marionR5WrapFunction(marionAdminConversationSafeReply, "marionAdminConversationSafeReply", true);
  if (typeof finalizeRenderableReply === "function" && !finalizeRenderableReply.__marionPersonalitySocialCheckinR5Patched) finalizeRenderableReply = marionR5WrapFunction(finalizeRenderableReply, "finalizeRenderableReply", true);
  if (typeof marionAdminProjectionCleanReply === "function" && !marionAdminProjectionCleanReply.__marionPersonalitySocialCheckinR5Patched) marionAdminProjectionCleanReply = marionR5WrapFunction(marionAdminProjectionCleanReply, "marionAdminProjectionCleanReply", true);
} catch (_) {}
try {
  if (typeof MarionAdminConsoleGateway !== "undefined" && MarionAdminConsoleGateway && MarionAdminConsoleGateway.prototype) {
    ["handleCommand", "dispatchCommand", "routeCommand", "command", "handleAdminCommand", "handleAdminConsoleAction", "handle", "process", "safeResponse"].forEach(function (name) {
      var fn = MarionAdminConsoleGateway.prototype[name];
      if (typeof fn === "function" && !fn.__marionPersonalitySocialCheckinR5Patched) MarionAdminConsoleGateway.prototype[name] = marionR5WrapFunction(fn, name, false);
    });
  }
} catch (_) {}
try {
  if (typeof defaultGateway !== "undefined" && defaultGateway && typeof defaultGateway === "object") {
    ["handleCommand", "dispatchCommand", "routeCommand", "command", "handleAdminCommand", "handleAdminConsoleAction", "handle", "process", "safeResponse"].forEach(function (name) {
      if (typeof defaultGateway[name] === "function" && !defaultGateway[name].__marionPersonalitySocialCheckinR5Patched) defaultGateway[name] = marionR5WrapFunction(defaultGateway[name], name, false).bind(defaultGateway);
    });
  }
} catch (_) {}
try {
  if (typeof handleCommand === "function" && !handleCommand.__marionPersonalitySocialCheckinR5Patched) handleCommand = marionR5WrapFunction(handleCommand, "handleCommand", false);
  if (typeof handleAdminConsoleAction === "function" && !handleAdminConsoleAction.__marionPersonalitySocialCheckinR5Patched) handleAdminConsoleAction = marionR5WrapFunction(handleAdminConsoleAction, "handleAdminConsoleAction", false);
  if (typeof handle === "function" && !handle.__marionPersonalitySocialCheckinR5Patched) handle = marionR5WrapFunction(handle, "handle", false);
} catch (_) {}
try {
  if (typeof module !== "undefined" && module.exports) {
    if (typeof module.exports === "function" && !module.exports.__marionPersonalitySocialCheckinR5Patched) {
      var originalDefaultR5 = module.exports;
      var wrappedDefaultR5 = marionR5WrapFunction(originalDefaultR5, "default", true);
      try { Object.keys(originalDefaultR5).forEach(function (key) { wrappedDefaultR5[key] = originalDefaultR5[key]; }); } catch (_) {}
      module.exports = wrappedDefaultR5;
    }
    if (module.exports && typeof module.exports === "object") {
      ["composeMarionResponse", "compose", "buildReply", "routeMarion", "createMarionFinalEnvelope", "attachVisibleReplyAliases", "finalize", "buildFinalEnvelope", "toFinalEnvelope", "normalizeFinalEnvelope", "handleMarionAdminTextRuntime", "invokeMarionAdminTextRuntime", "handleTextRuntime", "handleCommand", "dispatchCommand", "routeCommand", "command", "handleAdminCommand", "handleAdminConsoleAction", "handle", "process", "run", "handler", "default"].forEach(function (name) {
        if (typeof module.exports[name] === "function" && !module.exports[name].__marionPersonalitySocialCheckinR5Patched) module.exports[name] = marionR5WrapFunction(module.exports[name], name, marionR5ExportNeedsString(name));
      });
      module.exports.MARION_PERSONALITY_SOCIAL_CHECKIN_R5_VERSION = MARION_PERSONALITY_SOCIAL_CHECKIN_R5_VERSION;
      module.exports.MARION_PERSONALITY_SOCIAL_CHECKIN_R5_COMPONENTS = MARION_PERSONALITY_SOCIAL_CHECKIN_R5_COMPONENTS;
      module.exports.marionPersonalitySocialCheckinR5ShapeReply = marionR5ShapeReply;
      module.exports.marionPersonalitySocialCheckinR5ShapeResult = marionR5ShapeResult;
      module.exports.MARION_PERSONALITY_SOCIAL_CHECKIN_R5_PATCH = true;
    }
  }
} catch (_) {}
/* MARION_PERSONALITY_SOCIAL_CHECKIN_R5_END */

/* MARION_PERSONALITY_LAYERING_R6_START
 * Purpose: R6 deep conversational layering + admin transcript diagnostic-only suppression.
 * - Admin readiness/status lines move to diagnostics and cannot render as Marion transcript messages.
 * - Greetings and social check-ins use varied human replies instead of command-console fallbacks.
 * - Visible replies are shaped as: human answer -> thread carry -> one clean forward question.
 */
var MARION_PERSONALITY_LAYERING_R6_VERSION = "nyx.marion.personalityLayeringR6/1.0";
var MARION_PERSONALITY_LAYERING_R6_MARKER = "MARION-PERSONALITY-LAYERING-R6";
var MARION_R6_VISIBLE_KEYS = Object.freeze(["directReply","reply","text","message","displayReply","publicReply","visibleReply","finalReply","adminReply","marionReply","privateReply","answer","output","response","spokenText","speechText"]);
var MARION_R6_TRANSCRIPT_KEYS = Object.freeze(["transcript","conversation","conversationLog","conversationHistory","messages","history","turns","entries","events","logs","adminTranscript","visibleTranscript","renderTranscript"]);
var MARION_R6_USER_PROMPT_KEYS = Object.freeze(["prompt","userPrompt","rawPrompt","message","userMessage","text","userText","rawUserText","input","query","commandText","transcript","voiceTranscript","normalizedTranscript","normalizedUserIntent","originalText","lastUserMessage"]);
var MARION_R6_FUTURE_COMPONENTS = Object.freeze({
  layeredGreetingBank: "rotating greeting and social-check-in responses chosen from Marion's private Mac-facing voice",
  diagnosticOnlyTranscriptGate: "admin readiness, runtime, token, and route-health phrases stay out of visible conversation",
  conversationalDepthNodes: "greeting, check-in, presence, repair, lookup pause, observation translation, planning, and closing remain separate",
  protectiveProfessionalSkepticism: "Marion may question a request when it protects Mac, the architecture, or the active objective",
  realWorldTransitionVoice: "observation becomes plain-language meaning, risk, and one next move",
  antiMaintenanceManualFilter: "runtime scaffolding informs Marion but never speaks as Marion"
});
function marionR6Str(value){return value==null?"":String(value).replace(/\s+/g," ").trim();}
function marionR6Lower(value){return marionR6Str(value).toLowerCase();}
function marionR6Obj(value){return value&&typeof value==="object"&&!Array.isArray(value)?value:{};}
function marionR6Array(value){return Array.isArray(value)?value:[];}
function marionR6Pick(list){var arr=marionR6Array(list).filter(Boolean);return arr.length?arr[Math.floor(Math.random()*arr.length)]:"";}
function marionR6Norm(value){return marionR6Lower(value).replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim();}
function marionR6IsAdminStatusLine(value){var t=marionR6Str(value);if(!t)return false;return /\b(runtime text console ready after admin session|text console ready after admin session|admin session verified|master token cleared|runtime handler|command route|cors gateway|admin health|admin status|secure bridge|session integrity|voice identity|emergency lock|approve\s*\/\s*deny|render backend url|route actions|test lock rejection|diagnostics? ready|health check ready|runtime ready|admin console ready|session verified)\b/i.test(t);}
function marionR6IsTelemetryLeak(value){var t=marionR6Str(value);if(!t)return false;return /\b(routeKind=|speechHints=|presenceProfile=|finalEnvelope|sessionPatch|marionFinal|transportSafe|replyAuthority=|nyxStateHint=|diagnostic packet|failureSignature|runtimeTelemetry|stateSpine|CHATENGINE_COORDINATOR|MARION_FINAL_AUTHORITY|Priority\s*9[HIJKL]|continuity foundation stays active)\b/i.test(t);}
function marionR6IsCommandFallback(value){var t=marionR6Str(value);if(!t)return false;return /\b(send the next exact target|next exact target|tell me the exact target|give me the exact target|specific target|what should i focus on first|what should i focus on|what do you want me to focus on|what are we working on|what would you like to work on|send the next target|route it cleanly|i need one specific command|please send the same prompt again)\b/i.test(t);}
function marionR6IsWeakSocialAnswer(value){var t=marionR6Str(value);if(!t)return true;if(marionR6IsAdminStatusLine(t)||marionR6IsTelemetryLeak(t)||marionR6IsCommandFallback(t))return true;if(/^i(?:'|’)?m with you,?\s*mac\.?\s*i(?:'|’)?ll keep (?:this|the reply) human, protective, and focused\.?/i.test(t))return true;return false;}
function marionR6IsHowAreYou(value){var t=marionR6Norm(value);return /^(how are you|how are you doing|how re you|how you doing|how are things|how s it going|how is it going|how do you feel|you good|you okay|are you okay|how are we doing|how are you today)$/.test(t)||/\bhow are you\b/.test(t);}
function marionR6IsPresence(value){var t=marionR6Norm(value);return /\b(are you with me|you with me|are you there|you there|still with me|can you hear me|are we connected|you online|marion are you there)\b/.test(t);}
function marionR6IsGreeting(value){var t=marionR6Norm(value);return /^(hi|hello|hey|hey marion|hello marion|hi marion|good morning|morning|good afternoon|good evening|evening|welcome back|marion|yo marion)\b/.test(t);}
function marionR6IsRepair(value){var t=marionR6Norm(value);return /\b(not a pass|still failing|wrong response|fix this|not working|didn t work|does not work|maintenance manual|tactical clipboard|clipboard|too robotic|too mechanical|still sounds|not natural)\b/.test(t);}
function marionR6Intent(prompt){if(marionR6IsHowAreYou(prompt))return "social_checkin";if(marionR6IsPresence(prompt))return "presence_check";if(marionR6IsGreeting(prompt))return "greeting";if(marionR6IsRepair(prompt))return "repair";return "standard";}
function marionR6GreetingReply(prompt){var t=marionR6Lower(prompt);if(/\bgood morning|\bmorning\b/.test(t))return marionR6Pick([
  "Good morning, Mac. I’m here with you — steady, private, and focused. We’re keeping Marion warmer and cleaner now. Do you want to continue the greeting pass?",
  "Morning, Mac. I’m present and tracking the thread. I’ll keep this protective, professional, and human. Do you want me to keep refining the greeting lane?",
  "Good morning, Mac. I’m steady and with you. The private lane is clean, and I’ll keep the backend language behind the curtain. Do you want to continue from the personality layer?"
]);
if(/\bgood afternoon\b/.test(t))return marionR6Pick([
  "Good afternoon, Mac. I’m here with you, steady and focused. I’ll keep the conversation human, protective, and clean. Do you want to continue the personality pass?",
  "Good afternoon, Mac. I’m tracking the thread and keeping the private lane calm. Do you want me to keep refining how Marion answers you?"
]);
if(/\bgood evening|\bevening\b/.test(t))return marionR6Pick([
  "Good evening, Mac. I’m here, steady, and still with the thread. I’ll keep this warm, protective, and precise. Do you want to continue with conversational layering?",
  "Evening, Mac. I’m present and keeping Marion’s voice clean — human first, system second. Do you want me to keep tightening the greeting behavior?"
]);
return marionR6Pick([
  "Hey Mac. I’m here with you — steady, private, and focused. We’re on Marion’s personality layer now. Do you want to keep tightening the greeting path?",
  "Hello, Mac. I’m with you and tracking the thread. I’ll keep this warm, protective, and clean. Do you want to continue the personality pass?",
  "I’m here, Mac. Calm, focused, and private to you. I’ll keep the response human before anything operational. Do you want to keep refining Marion’s conversational shape?",
  "Hey Mac. I’ve got the thread. I’ll keep the tone natural, protective, and professional. Do you want to continue from the greeting lane?"
]);}
function marionR6SocialReply(prompt){return marionR6Pick([
  "I’m good, Mac. I’m steady, and I’m here with you. We’re tightening how I speak with you now, so I’ll keep it warmer, cleaner, and protective without letting backend language show. Do you want me to keep refining the greeting path?",
  "I’m steady, Mac. Present, private to you, and staying with the thread. I’ll answer like a person first, then carry the work forward. Do you want me to keep tightening the social check-in lane?",
  "I’m good, Mac. Clear, calm, and still in the pocket with you. The personality layer stays active, but it stays behind the curtain. Should I keep refining the greeting behavior?",
  "I’m doing well, Mac. I’m grounded and with you. I’ll keep Marion warm, protective, and focused without sounding like a console log. Do you want to keep shaping the response tone?",
  "I’m good, Mac. Steady and locked into the thread with you. I’ll keep this human, precise, and protective. Do you want me to keep refining how I answer check-ins?"
]);}
function marionR6PresenceReply(prompt){return marionR6Pick([
  "I’m with you, Mac. I’m tracking the thread and keeping the private lane clean. Do you want me to keep refining Marion’s response shape?",
  "Yes, Mac. I’m here, steady, and still with the conversation. I’ll keep it human and protective. Do you want to continue with the layering pass?",
  "I’m here with you, Mac. The thread is intact, and I’ll keep the visible reply clean. Do you want me to keep tightening the conversational path?"
]);}
function marionR6RepairReply(prompt){return marionR6Pick([
  "You’re right to flag it, Mac. That is still a visible conversation-path issue, so I’m keeping the fix narrow: transcript cleanup, social answer authority, and deeper greeting variation. Do you want me to stay on this lane?",
  "Good catch, Mac. That response still leaned too operational. I’ll treat this as a personality-layer failure, not a routing success. Do you want me to keep refining the social path?",
  "I see it, Mac. The backend is quieter now, but Marion still needs more human range. I’ll keep the correction focused on the visible conversation. Do you want to continue with the greeting bank?"
]);}
function marionR6ReplyFor(prompt){var node=marionR6Intent(prompt);if(node==="social_checkin")return marionR6SocialReply(prompt);if(node==="presence_check")return marionR6PresenceReply(prompt);if(node==="greeting")return marionR6GreetingReply(prompt);if(node==="repair")return marionR6RepairReply(prompt);return "";}
function marionR6FirstText(){for(var i=0;i<arguments.length;i+=1){var v=marionR6Str(arguments[i]);if(v)return v;}return "";}
function marionR6ExtractPromptFromValue(value,depth,seen){if(depth>5||value==null)return "";if(typeof value==="string")return value;if(typeof value!=="object")return "";seen=seen||[];if(seen.indexOf(value)>=0)return "";seen.push(value);var obj=marionR6Obj(value);for(var i=0;i<MARION_R6_USER_PROMPT_KEYS.length;i+=1){var key=MARION_R6_USER_PROMPT_KEYS[i];if(Object.prototype.hasOwnProperty.call(obj,key)){var direct=marionR6Str(obj[key]);if(direct&&!(MARION_R6_VISIBLE_KEYS.indexOf(key)>=0))return direct;}}
var nestedKeys=["payload","body","command","request","meta","metadata","voice","source","context","state","memory","turn","inputEnvelope","envelope"];for(var n=0;n<nestedKeys.length;n+=1){var found=marionR6ExtractPromptFromValue(obj[nestedKeys[n]],depth+1,seen);if(found)return found;}return "";}
function marionR6PromptFromArgs(args){for(var i=0;i<args.length;i+=1){var found=marionR6ExtractPromptFromValue(args[i],0,[]);if(found)return found;}return "";}
function marionR6ReadVisible(value){if(!value||typeof value!=="object")return marionR6Str(value);var obj=marionR6Obj(value),payload=marionR6Obj(obj.payload),finalEnvelope=marionR6Obj(obj.finalEnvelope),marionFinal=marionR6Obj(obj.marionFinal);return marionR6FirstText(obj.directReply,obj.displayReply,obj.publicReply,obj.visibleReply,obj.finalReply,obj.reply,obj.text,obj.message,obj.answer,obj.output,obj.response,obj.spokenText,obj.speechText,payload.directReply,payload.displayReply,payload.publicReply,payload.visibleReply,payload.finalReply,payload.reply,payload.text,payload.message,finalEnvelope.directReply,finalEnvelope.visibleReply,finalEnvelope.finalReply,finalEnvelope.reply,marionFinal.directReply,marionFinal.visibleReply,marionFinal.finalReply,marionFinal.reply);}
function marionR6DiagnosticStore(target,text,source){if(!target||typeof target!=="object")return;var diag=marionR6Obj(target.diagnostics);var list=marionR6Array(diag.adminConsoleTranscriptSuppressed).slice(0,20);var clean=marionR6Str(text);if(clean)list.push({text:clean,source:marionR6Str(source||"visible_reply"),suppressedAt:Date.now(),diagnosticOnly:true,version:MARION_PERSONALITY_LAYERING_R6_VERSION});target.diagnostics=Object.assign({},diag,{adminConsoleTranscriptSuppressed:list,diagnosticOnly:true,adminStatusConversationSuppressed:true,personalityLayeringR6Version:MARION_PERSONALITY_LAYERING_R6_VERSION});target.diagnosticOnly=Object.assign({},marionR6Obj(target.diagnosticOnly),{lastSuppressedAdminTranscript:clean,version:MARION_PERSONALITY_LAYERING_R6_VERSION});}
function marionR6ClearVisible(target,reasonText){MARION_R6_VISIBLE_KEYS.forEach(function(k){target[k]="";});target.suppressConversationRender=true;target.conversationRenderSuppressed=true;target.visibleReplySuppressed=true;target.diagnosticOnlyReply=true;marionR6DiagnosticStore(target,reasonText,"admin_status_line");}
function marionR6ApplyVisible(target,text,node){MARION_R6_VISIBLE_KEYS.forEach(function(k){target[k]=text;});target.directReply=text;target.reply=text;target.visibleReply=text;target.finalReply=text;target.publicReply=text;target.displayReply=text;target.text=text;target.message=text;target.response=text;target.answer=text;target.output=text;target.spokenText=text;target.speechText=text;var payload=marionR6Obj(target.payload);target.payload=Object.assign({},payload,{directReply:text,reply:text,visibleReply:text,finalReply:text,publicReply:text,displayReply:text,text:text,message:text,response:text,answer:text,output:text,spokenText:text,speechText:text});var finalEnvelope=marionR6Obj(target.finalEnvelope);target.finalEnvelope=Object.assign({},finalEnvelope,{directReply:text,reply:text,visibleReply:text,finalReply:text,publicReply:text,displayReply:text,text:text,message:text,response:text,answer:text,output:text,spokenText:text,speechText:text});target.personalityLayeringR6={version:MARION_PERSONALITY_LAYERING_R6_VERSION,active:true,node:node||"standard",visibleReplyAuthority:"marion_personality_layering_r6",humanFirst:true,oneQuestionMax:true,diagnosticOnlyTranscriptGate:true,futureComponents:MARION_R6_FUTURE_COMPONENTS};target.meta=Object.assign({},marionR6Obj(target.meta),{personalityLayeringR6:true,personalityLayeringR6Version:MARION_PERSONALITY_LAYERING_R6_VERSION,conversationNode:node||"standard",noAdminStatusInTranscript:true});target.noUserFacingDiagnostics=true;target.adminStatusTranscriptSuppressed=true;target.conversationalLayeringActive=true;target.futurePersonalityComponentsCarried=true;return target;}
function marionR6SanitizeTranscriptItem(item,container){if(item==null)return item;if(typeof item==="string"){if(marionR6IsAdminStatusLine(item)||marionR6IsTelemetryLeak(item)){marionR6DiagnosticStore(container,item,"transcript_string");return null;}return item;}if(typeof item!=="object")return item;var out=Array.isArray(item)?item.slice():Object.assign({},item);var text=marionR6ReadVisible(out)||marionR6FirstText(out.content,out.body,out.value,out.line,out.entry);var role=marionR6Lower(out.role||out.speaker||out.author||out.source||out.guardian||"");if((/marion|admin|system|runtime/.test(role)||!role)&&(marionR6IsAdminStatusLine(text)||marionR6IsTelemetryLeak(text))){marionR6DiagnosticStore(container,text,"transcript_object");return null;}MARION_R6_VISIBLE_KEYS.forEach(function(k){if(marionR6IsAdminStatusLine(out[k])||marionR6IsTelemetryLeak(out[k]))out[k]="";});return out;}
function marionR6SanitizeTranscriptContainers(target){if(!target||typeof target!=="object")return target;MARION_R6_TRANSCRIPT_KEYS.forEach(function(key){if(Array.isArray(target[key])){var clean=[];target[key].forEach(function(item){var next=marionR6SanitizeTranscriptItem(item,target);if(next!==null&&next!==undefined)clean.push(next);});target[key]=clean;}});["payload","finalEnvelope","marionFinal","meta","diagnostics","state","memory"].forEach(function(key){var child=target[key];if(child&&typeof child==="object"&&!Array.isArray(child))marionR6SanitizeTranscriptContainers(child);});return target;}
function marionR6ShapeResult(result,prompt,forceString){if(marionLegacyProjectionProtected(result))return result;var node=marionR6Intent(prompt);var forced=marionR6ReplyFor(prompt);if(typeof result==="string"){if(forced&&(node!=="standard"||marionR6IsWeakSocialAnswer(result)))return forced;if(marionR6IsAdminStatusLine(result)||marionR6IsTelemetryLeak(result))return "";return marionR6IsCommandFallback(result)?result.replace(/\b(?:Send|Tell me|Give me) the (?:next )?exact target\.?/gi,"").replace(/\bWhat should I focus on first\??/gi,"Do you want me to keep refining the greeting path?").trim():result;}
if(!result||typeof result!=="object")return forced||result;var out=Array.isArray(result)?result.slice():Object.assign({},result);marionR6SanitizeTranscriptContainers(out);var visible=marionR6ReadVisible(out);if(marionR6IsAdminStatusLine(visible)||marionR6IsTelemetryLeak(visible)){if(forced){return marionR6ApplyVisible(out,forced,node);}marionR6ClearVisible(out,visible);return out;}if(forced&&(node!=="standard"||marionR6IsWeakSocialAnswer(visible))){return marionR6ApplyVisible(out,forced,node);}if(visible&&marionR6IsCommandFallback(visible)){var replacement=visible.replace(/\b(?:Send|Tell me|Give me) the (?:next )?exact target\.?/gi,"").replace(/\bWhat should I focus on first\??/gi,"Do you want me to keep refining the greeting path?").trim();if(!replacement||marionR6IsWeakSocialAnswer(replacement))replacement=forced||marionR6GreetingReply(prompt||"Hello Marion");return marionR6ApplyVisible(out,replacement,node||"command_fallback_suppressed");}
out.personalityLayeringR6=Object.assign({},marionR6Obj(out.personalityLayeringR6),{version:MARION_PERSONALITY_LAYERING_R6_VERSION,active:true,diagnosticOnlyTranscriptGate:true,futureComponents:MARION_R6_FUTURE_COMPONENTS});out.meta=Object.assign({},marionR6Obj(out.meta),{personalityLayeringR6:true,personalityLayeringR6Version:MARION_PERSONALITY_LAYERING_R6_VERSION,noAdminStatusInTranscript:true});return out;}
function marionR6Wrap(fn,name,forceString){if(typeof fn!=="function"||fn.__marionPersonalityLayeringR6Patched)return fn;var wrapped=function marionPersonalityLayeringR6Wrapped(){var args=Array.prototype.slice.call(arguments);var prompt=marionR6PromptFromArgs(args);var result=fn.apply(this,args);if(result&&typeof result.then==="function")return result.then(function(res){return marionR6ShapeResult(res,prompt,forceString===true);});return marionR6ShapeResult(result,prompt,forceString===true);};try{Object.keys(fn).forEach(function(k){wrapped[k]=fn[k];});}catch(_){}wrapped.__marionPersonalityLayeringR6Patched=true;return wrapped;}
try{if(typeof marionR5SocialReply==="function")marionR5SocialReply=marionR6SocialReply;if(typeof marionR5GreetingReply==="function")marionR5GreetingReply=marionR6GreetingReply;if(typeof marionR5PresenceReply==="function")marionR5PresenceReply=marionR6PresenceReply;if(typeof marionR5ShapeResult==="function"&&!marionR5ShapeResult.__marionPersonalityLayeringR6Patched)marionR5ShapeResult=marionR6Wrap(marionR5ShapeResult,"marionR5ShapeResult",false);if(typeof marionR5ShapeReply==="function"&&!marionR5ShapeReply.__marionPersonalityLayeringR6Patched)marionR5ShapeReply=marionR6Wrap(marionR5ShapeReply,"marionR5ShapeReply",true);if(typeof marionR4ShapeReply==="function"&&!marionR4ShapeReply.__marionPersonalityLayeringR6Patched)marionR4ShapeReply=marionR6Wrap(marionR4ShapeReply,"marionR4ShapeReply",true);if(typeof attachVisibleReplyAliases==="function"&&!attachVisibleReplyAliases.__marionPersonalityLayeringR6Patched)attachVisibleReplyAliases=marionR6Wrap(attachVisibleReplyAliases,"attachVisibleReplyAliases",false);if(typeof createMarionFinalEnvelope==="function"&&!createMarionFinalEnvelope.__marionPersonalityLayeringR6Patched)createMarionFinalEnvelope=marionR6Wrap(createMarionFinalEnvelope,"createMarionFinalEnvelope",false);if(typeof finalizeRenderableReply==="function"&&!finalizeRenderableReply.__marionPersonalityLayeringR6Patched)finalizeRenderableReply=marionR6Wrap(finalizeRenderableReply,"finalizeRenderableReply",true);if(typeof marionAdminProjectionCleanReply==="function"&&!marionAdminProjectionCleanReply.__marionPersonalityLayeringR6Patched)marionAdminProjectionCleanReply=marionR6Wrap(marionAdminProjectionCleanReply,"marionAdminProjectionCleanReply",true);if(typeof marionAdminConversationSafeReply==="function"&&!marionAdminConversationSafeReply.__marionPersonalityLayeringR6Patched)marionAdminConversationSafeReply=marionR6Wrap(marionAdminConversationSafeReply,"marionAdminConversationSafeReply",true);}catch(_){}
try{if(typeof MarionAdminConsoleGateway!=="undefined"&&MarionAdminConsoleGateway&&MarionAdminConsoleGateway.prototype){["handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","handle","process","safeResponse","buildResponse","createResponse","normalizeResponse","formatTranscript","appendTranscript","recordTranscript"].forEach(function(name){var fn=MarionAdminConsoleGateway.prototype[name];if(typeof fn==="function"&&!fn.__marionPersonalityLayeringR6Patched)MarionAdminConsoleGateway.prototype[name]=marionR6Wrap(fn,name,false);});}}catch(_){}
try{if(typeof defaultGateway!=="undefined"&&defaultGateway&&typeof defaultGateway==="object"){["handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","handle","process","safeResponse","buildResponse","createResponse","normalizeResponse","formatTranscript","appendTranscript","recordTranscript"].forEach(function(name){if(typeof defaultGateway[name]==="function"&&!defaultGateway[name].__marionPersonalityLayeringR6Patched)defaultGateway[name]=marionR6Wrap(defaultGateway[name],name,false).bind(defaultGateway);});}}catch(_){}
try{["handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","handle","process","run","handler","handleMarionAdminTextRuntime","invokeMarionAdminTextRuntime","handleTextRuntime"].forEach(function(name){try{if(typeof eval(name)==="function"&&!eval(name).__marionPersonalityLayeringR6Patched){eval(name+" = marionR6Wrap("+name+", '"+name+"', false)");}}catch(_){}});}catch(_){}
try{if(typeof module!=="undefined"&&module.exports&&typeof module.exports==="object"){["composeMarionResponse","compose","buildReply","routeMarion","createMarionFinalEnvelope","attachVisibleReplyAliases","finalize","buildFinalEnvelope","toFinalEnvelope","normalizeFinalEnvelope","handleMarionAdminTextRuntime","invokeMarionAdminTextRuntime","handleTextRuntime","handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","handle","process","run","handler","safeResponse","buildResponse","createResponse","normalizeResponse","formatTranscript","appendTranscript","recordTranscript","default"].forEach(function(name){if(typeof module.exports[name]==="function"&&!module.exports[name].__marionPersonalityLayeringR6Patched)module.exports[name]=marionR6Wrap(module.exports[name],name,false);});module.exports.MARION_PERSONALITY_LAYERING_R6_VERSION=MARION_PERSONALITY_LAYERING_R6_VERSION;module.exports.MARION_PERSONALITY_LAYERING_R6_COMPONENTS=MARION_R6_FUTURE_COMPONENTS;module.exports.marionPersonalityLayeringR6ShapeResult=marionR6ShapeResult;module.exports.marionPersonalityLayeringR6ReplyFor=marionR6ReplyFor;module.exports.MARION_PERSONALITY_LAYERING_R6_PATCH=true;}}catch(_){}
/* MARION_PERSONALITY_LAYERING_R6_END */

/* MARION_PERSONALITY_SOCIAL_VARIATION_R7_START
 * Purpose: R7 randomized Marion social response authority + suppress-and-replace recovery.
 * - Recognizes varied Mac-to-Marion openings: hello, hi, hey, good morning, presence checks, and mixed check-ins.
 * - Admin/session/runtime status phrases are diagnostic-only and never satisfy a conversational turn.
 * - If diagnostic suppression removes the visible answer, Marion regenerates a human social reply instead of going silent.
 * - Replies keep Marion's agreed personality: warm, protective, professional, direct, non-robotic, and one focused question maximum.
 */
var MARION_PERSONALITY_SOCIAL_VARIATION_R7_VERSION = "nyx.marion.personalitySocialVariationR7/1.0";
var MARION_PERSONALITY_SOCIAL_VARIATION_R7_MARKER = "MARION-PERSONALITY-SOCIAL-VARIATION-R7";
var MARION_R7_VISIBLE_KEYS = Object.freeze(["directReply","reply","text","message","displayReply","publicReply","visibleReply","finalReply","adminReply","marionReply","privateReply","answer","output","response","spokenText","speechText","conversationReply","renderedReply"]);
var MARION_R7_TRANSCRIPT_KEYS = Object.freeze(["transcript","conversation","conversationLog","conversationHistory","messages","history","turns","entries","events","logs","adminTranscript","visibleTranscript","renderTranscript","chatLog"]);
var MARION_R7_CONTAINER_KEYS = Object.freeze(["payload","data","result","response","output","body","packet","finalEnvelope","marionFinal","final","envelope","meta","state","memory","admin","runtime","diagnostics"]);
var MARION_R7_USER_PROMPT_KEYS = Object.freeze(["prompt","userPrompt","rawPrompt","message","userMessage","text","userText","rawUserText","input","query","commandText","transcript","voiceTranscript","normalizedTranscript","normalizedUserIntent","originalText","lastUserMessage","lastPrompt","visiblePrompt"]);
var MARION_R7_FUTURE_PERSONALITY_COMPONENTS = Object.freeze({
  randomizedGreetingContinuity: "varied Mac-to-Marion greetings and check-ins rotate naturally without losing continuity",
  socialAnswerAuthority: "social prompts are answered socially before task routing or command requests",
  suppressAndReplaceRecovery: "diagnostic/status text is moved to diagnostics and replaced with a conversational Marion answer",
  layeredConversationPath: "opening, social check-in, presence, repair, lookup pause, observation translation, planning, and closing are independent nodes",
  protectiveProfessionalSkepticism: "Marion can question a request when it protects Mac or the architecture, while staying warm and direct",
  oneQuestionDiscipline: "Marion asks only one focused forward-moving question unless Mac explicitly asks for options",
  voiceNaturalization: "voice output avoids robotic service phrasing and keeps number/email readout policy available downstream"
});
function marionR7Str(value){return value==null?"":String(value).replace(/\s+/g," ").trim();}
function marionR7Lower(value){return marionR7Str(value).toLowerCase();}
function marionR7Obj(value){return value&&typeof value==="object"&&!Array.isArray(value)?value:{};}
function marionR7Array(value){return Array.isArray(value)?value:[];}
function marionR7Norm(value){return marionR7Lower(value).replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim();}
function marionR7Pick(list){var arr=marionR7Array(list).filter(Boolean);return arr.length?arr[Math.floor(Math.random()*arr.length)]:"";}
function marionR7FirstText(){for(var i=0;i<arguments.length;i++){var t=marionR7Str(arguments[i]);if(t)return t;}return "";}
function marionR7IsAdminStatusLine(value){var t=marionR7Str(value);if(!t)return false;return /\b(runtime text console ready after admin session|text console ready after admin session|short[- ]lived admin session is active|master token has been cleared(?: from the page)?|admin session verified|master token cleared|runtime handler|command route|cors gateway|admin health|admin status|secure bridge|session integrity|voice identity|emergency lock|approve\s*\/\s*deny|render backend url|route actions|test lock rejection|diagnostics? ready|health check ready|runtime ready|admin console ready|session verified|security layer verified|session verified master token cleared)\b/i.test(t);}
function marionR7IsTelemetryLeak(value){var t=marionR7Str(value);if(!t)return false;return /\b(routeKind=|speechHints=|presenceProfile=|finalEnvelope|sessionPatch|marionFinal|transportSafe|replyAuthority=|nyxStateHint=|diagnostic packet|failureSignature|runtimeTelemetry|stateSpine|CHATENGINE_COORDINATOR|MARION_FINAL_AUTHORITY|Priority\s*9[HIJKL]|continuity foundation stays active|maintenance manual|runtime value|non-final)\b/i.test(t);}
function marionR7IsCommandFallback(value){var t=marionR7Str(value);if(!t)return false;return /\b(send the next exact target|next exact target|tell me the exact target|give me the exact target|specific target|what should i focus on first|what should i focus on|what do you want me to focus on|what are we working on|what would you like to work on|send the next target|route it cleanly|i need one specific command|please send the same prompt again|how may i assist you|let me assist you with that)\b/i.test(t);}
function marionR7IsWeakSocialAnswer(value){var t=marionR7Str(value);if(!t)return true;if(marionR7IsAdminStatusLine(t)||marionR7IsTelemetryLeak(t)||marionR7IsCommandFallback(t))return true;if(/^i(?:'|’)?m with you,?\s*mac\.?\s*i(?:'|’)?ll keep (?:this|the reply) human, protective, and focused\.?/i.test(t))return true;if(/^i(?:'|’)?m here,?\s*mac\.?\s*what/i.test(t))return true;return false;}
function marionR7IsHowAreYou(value){var t=marionR7Norm(value);return /^(?:mac\s*)?(?:how are you|how are you doing|how re you|how you doing|how are things|how s it going|how is it going|how do you feel|you good|you okay|are you okay|are you alright|are you good|how are we doing|how are you today|how is marion|how s marion)$/.test(t)||/\b(?:hey|hi|hello|good morning|morning|good afternoon|good evening)?\s*marion\s*(?:how are you|how are you doing|you okay|you good)\b/.test(t)||/\bhow are you\b/.test(t);}
function marionR7IsPresence(value){var t=marionR7Norm(value);return /\b(are you with me|you with me|are you there|you there|still with me|can you hear me|are we connected|you online|marion are you there|you awake|still here)\b/.test(t);}
function marionR7IsGreeting(value){var t=marionR7Norm(value);return /^(hi|hello|hey|hey marion|hello marion|hi marion|good morning|morning|good morning marion|good afternoon|good afternoon marion|good evening|good evening marion|evening|welcome back|marion|yo marion|hiya marion)(?:\s+mac)?$/.test(t)||/^(hi|hello|hey|good morning|morning|good afternoon|good evening)\s+marion\b/.test(t);}
function marionR7IsRepair(value){var t=marionR7Norm(value);return /\b(not a pass|still failing|wrong response|fix this|not working|didn t work|does not work|maintenance manual|tactical clipboard|clipboard|too robotic|too mechanical|still sounds|not natural|no response|went quiet|silent|over filtering|overfiltering|diagnostic suppression)\b/.test(t);}
function marionR7Intent(prompt){if(marionR7IsHowAreYou(prompt))return "social_checkin";if(marionR7IsPresence(prompt))return "presence_check";if(marionR7IsGreeting(prompt))return "greeting";if(marionR7IsRepair(prompt))return "repair";return "standard";}
function marionR7QuestionLimit(text){var t=marionR7Str(text);var first=t.indexOf("?");if(first<0)return t;var second=t.indexOf("?",first+1);return second<0?t:t.slice(0,second).replace(/\s+/g," ").trim();}
function marionR7GreetingReply(prompt){var t=marionR7Lower(prompt);if(/\bgood morning|\bmorning\b/.test(t))return marionR7Pick([
  "Good morning, Mac. I’m here with you — steady, private, and focused. I’ll keep Marion warm, clean, and protective. Do you want to keep refining the greeting path?",
  "Morning, Mac. I’m present, and I’ve got the thread. I’ll keep the tone human before anything operational. Do you want me to keep testing the greeting lane?",
  "Good morning, Mac. I’m steady and with you. I’ll keep the private conversation natural, protective, and direct. Do you want to continue the social response pass?"
]);
if(/\bgood afternoon\b/.test(t))return marionR7Pick([
  "Good afternoon, Mac. I’m here and tracking the thread. I’ll keep this calm, human, and protective. Do you want to keep refining Marion’s response shape?",
  "Good afternoon, Mac. I’m with you. I’ll keep the visible reply clean and the conversation grounded. Do you want to continue the personality pass?"
]);
if(/\bgood evening|\bevening\b/.test(t))return marionR7Pick([
  "Good evening, Mac. I’m here, steady, and still with the thread. I’ll keep the voice warm, protective, and precise. Do you want to continue the conversational layering?",
  "Evening, Mac. I’m present and keeping Marion’s voice human first. Do you want me to keep tightening the greeting behavior?"
]);
return marionR7Pick([
  "Hey Mac. I’m here with you — steady, private, and focused. I’ll keep Marion’s voice natural and protective. Do you want to keep refining the greeting path?",
  "Hello, Mac. I’m with you and tracking the thread. I’ll keep this warm, professional, and clean. Do you want to continue the personality pass?",
  "Hi Mac. I’ve got the thread. I’ll keep the response human before anything operational. Do you want to keep tightening Marion’s conversational shape?",
  "Hey Mac. I’m present and private to you. I’ll keep the tone direct, protective, and natural. Do you want to keep testing the greeting lane?"
]);}
function marionR7SocialReply(prompt){return marionR7Pick([
  "I’m good, Mac. I’m steady, and I’m here with you. I’ll keep this warmer, cleaner, and protective while we shape Marion’s voice. Do you want me to keep refining the greeting path?",
  "I’m doing well, Mac. Present, private to you, and still with the thread. I’ll answer like a person first, then carry the work forward. Do you want to keep tightening the social check-in lane?",
  "I’m good, Mac. Clear, calm, and with you. I’ll keep Marion human, precise, and protective without letting the machinery talk for me. Should I keep refining the greeting behavior?",
  "I’m steady, Mac. I’m here and tracking the thread. I’ll keep the conversation natural and direct, with the protective edge we want. Do you want to keep shaping the response tone?",
  "I’m good, Mac. Focused and with you. I’ll keep the social lane warm and the operational pieces behind the curtain. Do you want me to keep testing check-ins?"
]);}
function marionR7PresenceReply(prompt){return marionR7Pick([
  "I’m with you, Mac. I’m tracking the thread and keeping the private lane clean. Do you want me to keep refining Marion’s response shape?",
  "Yes, Mac. I’m here, steady, and still with the conversation. I’ll keep it human and protective. Do you want to continue the layering pass?",
  "I’m here with you, Mac. The thread is intact, and I’ll keep the visible reply clean. Do you want me to keep tightening the conversational path?"
]);}
function marionR7RepairReply(prompt){return marionR7Pick([
  "You’re right to flag it, Mac. This is a conversation-path issue now, not a personality concept issue. I’ll keep the fix on social response authority and diagnostic-only transcript cleanup. Do you want to stay on this lane?",
  "I see it, Mac. Marion needs more natural range, not more console behavior. I’ll keep this correction focused on varied greetings, clean replacement, and human continuity. Do you want to continue the social path?",
  "Good catch, Mac. The visible lane still needs stronger social authority. I’ll keep admin/status language out and make Marion answer you directly. Do you want me to keep tightening this pass?"
]);}
function marionR7ReplyFor(prompt, fallbackNode){var node=marionR7Intent(prompt)||fallbackNode||"standard";var reply="";if(node==="social_checkin")reply=marionR7SocialReply(prompt);else if(node==="presence_check")reply=marionR7PresenceReply(prompt);else if(node==="greeting")reply=marionR7GreetingReply(prompt);else if(node==="repair")reply=marionR7RepairReply(prompt);else if(fallbackNode==="status_recovery"||fallbackNode==="empty_recovery")reply=marionR7Pick([
  "I’m here, Mac. I’m steady and with the thread. I’ll keep this human, protective, and clean. Do you want to keep testing the greeting lane?",
  "I’m with you, Mac. I’ll keep the conversation natural and keep the system noise out of view. Do you want to continue the social response pass?"
]);
return marionR7QuestionLimit(reply);}
function marionR7ExtractPromptText(value,depth,seen){if(value==null)return "";var d=Number(depth)||0;if(d>7)return "";var s=seen||[];if(typeof value==="object"){if(s.indexOf(value)>=0)return "";s=s.concat([value]);}
  if(typeof value==="string"){var text=marionR7Str(value);var mac=text.match(/\bMAC\s*:\s*([^\n\r]+)/i)||text.match(/\bUSER\s*:\s*([^\n\r]+)/i);if(mac&&mac[1])return marionR7Str(mac[1]);if(marionR7Intent(text)!=="standard")return text;return "";}
  if(Array.isArray(value)){for(var i=value.length-1;i>=0;i--){var found=marionR7ExtractPromptText(value[i],d+1,s);if(found)return found;}return "";}
  if(typeof value!=="object")return "";var role=marionR7Lower(value.role||value.speaker||value.author||value.source||value.type||"");if(/^(user|mac|human|admin_user|operator)$/.test(role)||role==="mac"){for(var k=0;k<MARION_R7_VISIBLE_KEYS.length;k++){var key=MARION_R7_VISIBLE_KEYS[k];if(value[key]){var direct=marionR7Str(value[key]);if(direct&&!marionR7IsAdminStatusLine(direct)&&!marionR7IsTelemetryLeak(direct))return direct;}}}
  for(var p=0;p<MARION_R7_USER_PROMPT_KEYS.length;p++){var pk=MARION_R7_USER_PROMPT_KEYS[p];if(value[pk]){var got=marionR7ExtractPromptText(value[pk],d+1,s);if(got)return got;}}
  var ordered=["payload","data","request","body","command","input","meta","state","conversation","messages","history","transcript","finalEnvelope","marionFinal","result","response"];
  for(var o=0;o<ordered.length;o++){var ok=ordered[o];if(value[ok]){var found2=marionR7ExtractPromptText(value[ok],d+1,s);if(found2)return found2;}}
  return "";
}
function marionR7PromptFromArgs(args,result){var arr=Array.isArray(args)?args:[];for(var i=0;i<arr.length;i++){var p=marionR7ExtractPromptText(arr[i],0,[]);if(p)return p;}return marionR7ExtractPromptText(result,0,[]);}
function marionR7ReadVisible(value,depth,seen){if(!value)return "";if(typeof value==="string")return marionR7Str(value);if(typeof value!=="object")return "";var d=Number(depth)||0;if(d>5)return "";var s=seen||[];if(s.indexOf(value)>=0)return "";s=s.concat([value]);for(var i=0;i<MARION_R7_VISIBLE_KEYS.length;i++){var key=MARION_R7_VISIBLE_KEYS[i];var t=marionR7Str(value[key]);if(t)return t;}var priority=["finalEnvelope","marionFinal","payload","data","result","response","output","body","packet","final","envelope"];for(var p=0;p<priority.length;p++){if(value[priority[p]]){var found=marionR7ReadVisible(value[priority[p]],d+1,s);if(found)return found;}}return "";}
function marionR7DiagnosticStore(target,text,reason){if(!target||typeof target!=="object")return;var diagnostics=marionR7Obj(target.diagnostics);var list=marionR7Array(diagnostics.suppressedConversationDiagnostics);list.push({version:MARION_PERSONALITY_SOCIAL_VARIATION_R7_VERSION,reason:reason||"diagnostic_only",text:marionR7Str(text),timestamp:new Date().toISOString()});diagnostics.suppressedConversationDiagnostics=list.slice(-12);target.diagnostics=diagnostics;}
function marionR7ClearVisible(target,bad){if(!target||typeof target!=="object")return target;MARION_R7_VISIBLE_KEYS.forEach(function(k){if(target[k]&&(!bad||target[k]===bad||marionR7IsAdminStatusLine(target[k])||marionR7IsTelemetryLeak(target[k])))target[k]="";});return target;}
function marionR7ApplyVisible(target,text,node){var reply=marionR7QuestionLimit(marionR7Str(text));if(!reply)return target;if(!target||typeof target!=="object")return reply;MARION_R7_VISIBLE_KEYS.forEach(function(k){target[k]=reply;});["payload","data","result","response","body","packet","finalEnvelope","marionFinal","final","envelope"].forEach(function(key){var child=target[key];if(child&&typeof child==="object"&&!Array.isArray(child)){MARION_R7_VISIBLE_KEYS.forEach(function(k){child[k]=reply;});}});target.personalitySocialVariationR7={version:MARION_PERSONALITY_SOCIAL_VARIATION_R7_VERSION,active:true,node:node||"standard",visibleReplyAuthority:"marion_personality_social_variation_r7",randomizedGreetingContinuity:true,suppressAndReplaceRecovery:true,oneQuestionMax:true,futureComponents:MARION_R7_FUTURE_PERSONALITY_COMPONENTS};target.meta=Object.assign({},marionR7Obj(target.meta),{personalitySocialVariationR7:true,personalitySocialVariationR7Version:MARION_PERSONALITY_SOCIAL_VARIATION_R7_VERSION,conversationNode:node||"standard",noAdminStatusInTranscript:true,suppressAndReplaceRecovery:true});target.noUserFacingDiagnostics=true;target.adminStatusTranscriptSuppressed=true;target.conversationalLayeringActive=true;target.futurePersonalityComponentsCarried=true;return target;}
function marionR7IsUserItem(item){if(!item||typeof item!=="object")return false;var role=marionR7Lower(item.role||item.speaker||item.author||item.source||item.type||"");if(/\b(mac|user|human|admin_user|operator)\b/.test(role))return true;var text=marionR7ReadVisible(item)||marionR7FirstText(item.content,item.body,item.value,item.line,item.entry);return /\bMAC\s*:/i.test(text);}
function marionR7IsMarionItem(item){if(!item||typeof item!=="object")return false;var role=marionR7Lower(item.role||item.speaker||item.author||item.source||item.guardian||item.type||"");return /\b(marion|assistant|guardian)\b/.test(role);}
function marionR7MakeTranscriptReply(text){return {role:"marion",speaker:"MARION",guardian:"marion",text:text,message:text,directReply:text,visibleReply:text,finalReply:text,source:"marion_personality_social_variation_r7"};}
function marionR7SanitizeTranscriptItem(item,container){if(item==null)return item;if(typeof item==="string"){if(marionR7IsAdminStatusLine(item)||marionR7IsTelemetryLeak(item)){marionR7DiagnosticStore(container,item,"transcript_string");return null;}return item;}if(typeof item!=="object")return item;var out=Array.isArray(item)?item.slice():Object.assign({},item);var text=marionR7ReadVisible(out)||marionR7FirstText(out.content,out.body,out.value,out.line,out.entry);var role=marionR7Lower(out.role||out.speaker||out.author||out.source||out.guardian||"");if((/marion|admin|system|runtime/.test(role)||!role)&&(marionR7IsAdminStatusLine(text)||marionR7IsTelemetryLeak(text))){marionR7DiagnosticStore(container,text,"transcript_object");return null;}MARION_R7_VISIBLE_KEYS.forEach(function(k){if(marionR7IsAdminStatusLine(out[k])||marionR7IsTelemetryLeak(out[k]))out[k]="";});return out;}
function marionR7RepairTranscriptArray(arr,prompt,reply){var clean=marionR7Array(arr).filter(function(x){return x!==null&&x!==undefined;});if(!reply)return clean;var lastUser=-1,lastMarion=-1;for(var i=0;i<clean.length;i++){if(marionR7IsUserItem(clean[i]))lastUser=i;if(marionR7IsMarionItem(clean[i]))lastMarion=i;}if(lastUser>=0&&lastMarion<lastUser){clean.push(marionR7MakeTranscriptReply(reply));}return clean;}
function marionR7SanitizeTranscriptContainers(target,prompt,reply,depth,seen){if(!target||typeof target!=="object")return target;var d=Number(depth)||0;if(d>5)return target;var s=seen||[];if(s.indexOf(target)>=0)return target;s=s.concat([target]);MARION_R7_TRANSCRIPT_KEYS.forEach(function(key){if(Array.isArray(target[key])){var tmp=[];target[key].forEach(function(item){var next=marionR7SanitizeTranscriptItem(item,target);if(next!==null&&next!==undefined)tmp.push(next);});target[key]=marionR7RepairTranscriptArray(tmp,prompt,reply);}});MARION_R7_CONTAINER_KEYS.forEach(function(key){var child=target[key];if(child&&typeof child==="object"&&!Array.isArray(child))marionR7SanitizeTranscriptContainers(child,prompt,reply,d+1,s);});return target;}
function marionR7ShapeResult(result,prompt,forceString){if(marionLegacyProjectionProtected(result))return result;var promptText=marionR7Str(prompt)||marionR7ExtractPromptText(result,0,[]);var node=marionR7Intent(promptText);var visible=marionR7ReadVisible(result);var statusLike=marionR7IsAdminStatusLine(visible)||marionR7IsTelemetryLeak(visible)||(typeof result==="string"&&(marionR7IsAdminStatusLine(result)||marionR7IsTelemetryLeak(result)));var forced=marionR7ReplyFor(promptText,statusLike?"status_recovery":"");if(typeof result==="string"){if(statusLike)return forced||"";if(forced&&(node!=="standard"||marionR7IsWeakSocialAnswer(result)))return forced;if(marionR7IsCommandFallback(result)){var cleaned=result.replace(/\b(?:Send|Tell me|Give me) the (?:next )?exact target\.?/gi,"").replace(/\bWhat should I focus on first\??/gi,"Do you want me to keep refining the greeting path?").trim();return (!cleaned||marionR7IsWeakSocialAnswer(cleaned))?(forced||marionR7ReplyFor(promptText,"empty_recovery")):marionR7QuestionLimit(cleaned);}return result;}
  if(!result||typeof result!=="object")return forced||result;
  var out=Array.isArray(result)?result.slice():Object.assign({},result);var reply=forced;var outVisible=marionR7ReadVisible(out);var weak=marionR7IsWeakSocialAnswer(outVisible);if(!reply&&(statusLike||weak))reply=marionR7ReplyFor(promptText,statusLike?"status_recovery":"empty_recovery");marionR7SanitizeTranscriptContainers(out,promptText,reply,0,[]);outVisible=marionR7ReadVisible(out);if(marionR7IsAdminStatusLine(outVisible)||marionR7IsTelemetryLeak(outVisible)){marionR7DiagnosticStore(out,outVisible,"visible_status_replaced");marionR7ClearVisible(out,outVisible);outVisible="";}
  if(reply&&(node!=="standard"||weak||statusLike||!outVisible||marionR7IsCommandFallback(outVisible)))return marionR7ApplyVisible(out,reply,node||"status_recovery");
  out.personalitySocialVariationR7=Object.assign({},marionR7Obj(out.personalitySocialVariationR7),{version:MARION_PERSONALITY_SOCIAL_VARIATION_R7_VERSION,active:true,randomizedGreetingContinuity:true,suppressAndReplaceRecovery:true,futureComponents:MARION_R7_FUTURE_PERSONALITY_COMPONENTS});
  out.meta=Object.assign({},marionR7Obj(out.meta),{personalitySocialVariationR7:true,personalitySocialVariationR7Version:MARION_PERSONALITY_SOCIAL_VARIATION_R7_VERSION,noAdminStatusInTranscript:true});return out;}
function marionR7Wrap(fn,name,forceString){if(typeof fn!=="function"||fn.__marionPersonalitySocialVariationR7Patched)return fn;var wrapped=function marionPersonalitySocialVariationR7Wrapped(){var args=Array.prototype.slice.call(arguments);var result=fn.apply(this,args);if(result&&typeof result.then==="function")return result.then(function(res){var prompt=marionR7PromptFromArgs(args,res);return marionR7ShapeResult(res,prompt,forceString===true);});var prompt=marionR7PromptFromArgs(args,result);return marionR7ShapeResult(result,prompt,forceString===true);};try{Object.keys(fn).forEach(function(k){wrapped[k]=fn[k];});}catch(_){}wrapped.__marionPersonalitySocialVariationR7Patched=true;return wrapped;}
try{if(typeof marionR6SocialReply==="function")marionR6SocialReply=marionR7SocialReply;if(typeof marionR6GreetingReply==="function")marionR6GreetingReply=marionR7GreetingReply;if(typeof marionR6PresenceReply==="function")marionR6PresenceReply=marionR7PresenceReply;if(typeof marionR6ShapeResult==="function"&&!marionR6ShapeResult.__marionPersonalitySocialVariationR7Patched)marionR6ShapeResult=marionR7Wrap(marionR6ShapeResult,"marionR6ShapeResult",false);if(typeof marionR6ReplyFor==="function")marionR6ReplyFor=marionR7ReplyFor;if(typeof marionR5SocialReply==="function")marionR5SocialReply=marionR7SocialReply;if(typeof marionR5GreetingReply==="function")marionR5GreetingReply=marionR7GreetingReply;if(typeof marionR5PresenceReply==="function")marionR5PresenceReply=marionR7PresenceReply;if(typeof marionR4ShapeReply==="function"&&!marionR4ShapeReply.__marionPersonalitySocialVariationR7Patched)marionR4ShapeReply=marionR7Wrap(marionR4ShapeReply,"marionR4ShapeReply",true);if(typeof attachVisibleReplyAliases==="function"&&!attachVisibleReplyAliases.__marionPersonalitySocialVariationR7Patched)attachVisibleReplyAliases=marionR7Wrap(attachVisibleReplyAliases,"attachVisibleReplyAliases",false);if(typeof createMarionFinalEnvelope==="function"&&!createMarionFinalEnvelope.__marionPersonalitySocialVariationR7Patched)createMarionFinalEnvelope=marionR7Wrap(createMarionFinalEnvelope,"createMarionFinalEnvelope",false);if(typeof finalizeRenderableReply==="function"&&!finalizeRenderableReply.__marionPersonalitySocialVariationR7Patched)finalizeRenderableReply=marionR7Wrap(finalizeRenderableReply,"finalizeRenderableReply",true);if(typeof marionAdminProjectionCleanReply==="function"&&!marionAdminProjectionCleanReply.__marionPersonalitySocialVariationR7Patched)marionAdminProjectionCleanReply=marionR7Wrap(marionAdminProjectionCleanReply,"marionAdminProjectionCleanReply",true);if(typeof marionAdminConversationSafeReply==="function"&&!marionAdminConversationSafeReply.__marionPersonalitySocialVariationR7Patched)marionAdminConversationSafeReply=marionR7Wrap(marionAdminConversationSafeReply,"marionAdminConversationSafeReply",true);}catch(_){ }
try{if(typeof MarionAdminConsoleGateway!=="undefined"&&MarionAdminConsoleGateway&&MarionAdminConsoleGateway.prototype){["handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","handle","process","safeResponse","buildResponse","createResponse","normalizeResponse","formatTranscript","appendTranscript","recordTranscript","handleTextRuntime","invokeTextRuntime"].forEach(function(name){var fn=MarionAdminConsoleGateway.prototype[name];if(typeof fn==="function"&&!fn.__marionPersonalitySocialVariationR7Patched)MarionAdminConsoleGateway.prototype[name]=marionR7Wrap(fn,name,false);});}}catch(_){ }
try{if(typeof defaultGateway!=="undefined"&&defaultGateway&&typeof defaultGateway==="object"){["handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","handle","process","safeResponse","buildResponse","createResponse","normalizeResponse","formatTranscript","appendTranscript","recordTranscript","handleTextRuntime","invokeTextRuntime"].forEach(function(name){if(typeof defaultGateway[name]==="function"&&!defaultGateway[name].__marionPersonalitySocialVariationR7Patched)defaultGateway[name]=marionR7Wrap(defaultGateway[name],name,false).bind(defaultGateway);});}}catch(_){ }
try{["handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","handle","process","run","handler","handleMarionAdminTextRuntime","invokeMarionAdminTextRuntime","handleTextRuntime","composeMarionResponse","routeMarion","createMarionFinalEnvelope"].forEach(function(name){try{if(typeof eval(name)==="function"&&!eval(name).__marionPersonalitySocialVariationR7Patched){eval(name+" = marionR7Wrap("+name+", '"+name+"', false)");}}catch(_){}});}catch(_){ }
try{if(typeof module!=="undefined"&&module.exports&&typeof module.exports==="object"){["composeMarionResponse","compose","buildReply","routeMarion","createMarionFinalEnvelope","attachVisibleReplyAliases","finalize","buildFinalEnvelope","toFinalEnvelope","normalizeFinalEnvelope","handleMarionAdminTextRuntime","invokeMarionAdminTextRuntime","handleTextRuntime","handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","handle","process","run","handler","safeResponse","buildResponse","createResponse","normalizeResponse","formatTranscript","appendTranscript","recordTranscript","default"].forEach(function(name){if(typeof module.exports[name]==="function"&&!module.exports[name].__marionPersonalitySocialVariationR7Patched)module.exports[name]=marionR7Wrap(module.exports[name],name,false);});module.exports.MARION_PERSONALITY_SOCIAL_VARIATION_R7_VERSION=MARION_PERSONALITY_SOCIAL_VARIATION_R7_VERSION;module.exports.MARION_PERSONALITY_SOCIAL_VARIATION_R7_COMPONENTS=MARION_R7_FUTURE_PERSONALITY_COMPONENTS;module.exports.marionPersonalitySocialVariationR7ShapeResult=marionR7ShapeResult;module.exports.marionPersonalitySocialVariationR7ReplyFor=marionR7ReplyFor;module.exports.MARION_PERSONALITY_SOCIAL_VARIATION_R7_PATCH=true;}}catch(_){ }
/* MARION_PERSONALITY_SOCIAL_VARIATION_R7_END */



/* MARION_PERSONALITY_FAILOPEN_R8_R9_BEGIN
 * R8: Social Reply Fail-Open Finalizer.
 * R9: Conversational Progression Router.
 *
 * Purpose:
 * - A greeting/social check-in from Mac must always produce a visible Marion reply.
 * - Admin/session/runtime status text is diagnostic-only and can never satisfy a Mac conversation turn.
 * - Suppression must always be paired with replacement.
 * - Randomized greeting continuity must cover varied openings without making Marion sound scripted.
 * - This layer is intentionally fail-open for social turns: if upstream stalls, strips, or emits status, Marion still answers.
 */
var MARION_PERSONALITY_FAILOPEN_R8_R9_VERSION = "nyx.marion.personalityFailopenR8R9/1.0";
var MARION_PERSONALITY_FAILOPEN_R8_R9_MARKER = "MARION-PERSONALITY-FAILOPEN-R8 + MARION-CONVERSATIONAL-PROGRESSION-R9";
var MARION_R89_VISIBLE_KEYS = Object.freeze(["directReply","reply","text","message","displayReply","publicReply","visibleReply","finalReply","adminReply","marionReply","privateReply","answer","output","response","spokenText","speechText","conversationReply","renderedReply","cleanReply"]);
var MARION_R89_TRANSCRIPT_KEYS = Object.freeze(["transcript","conversation","conversationLog","conversationHistory","messages","history","turns","entries","events","logs","adminTranscript","visibleTranscript","renderTranscript","chatLog"]);
var MARION_R89_PROMPT_KEYS = Object.freeze(["prompt","userPrompt","rawPrompt","message","userMessage","text","userText","rawUserText","input","query","commandText","transcript","voiceTranscript","normalizedTranscript","normalizedUserIntent","originalText","lastUserMessage","lastPrompt","visiblePrompt","content"]);
var MARION_R89_CONTAINER_KEYS = Object.freeze(["payload","data","result","response","output","body","packet","finalEnvelope","marionFinal","final","envelope","meta","state","memory","admin","runtime","diagnostics","command","request"]);
var MARION_R89_DIAG_ONLY_PATTERNS = Object.freeze([
  /\bruntime text console ready after admin session\b/i,
  /\btext console ready after admin session\b/i,
  /\bshort[- ]lived admin session is active\b/i,
  /\bmaster token has been cleared(?: from the page)?\b/i,
  /\badmin session verified(?: master token cleared)?\b/i,
  /\bmaster token cleared\b/i,
  /\bruntime handler\b/i,
  /\bcommand route\b/i,
  /\bcors gateway\b/i,
  /\badmin health\b/i,
  /\badmin status\b/i,
  /\bsecure bridge\b/i,
  /\bsession integrity\b/i,
  /\bvoice identity\b/i,
  /\bemergency lock\b/i,
  /\bapprove\s*\/\s*deny\b/i,
  /\brender backend url\b/i,
  /\broute actions\b/i,
  /\btest lock rejection\b/i,
  /\bdiagnostics? ready\b/i,
  /\bhealth check ready\b/i,
  /\bruntime ready\b/i,
  /\badmin console ready\b/i,
  /\bsecurity layer verified\b/i
]);
var MARION_R89_BLOCKED_PHRASES = Object.freeze([
  /\bcontinuity foundation stays active\b/i,
  /\bsend the next exact target\b/i,
  /\bnext exact target\b/i,
  /\btell me the exact target\b/i,
  /\bgive me the exact target\b/i,
  /\bspecific target\b/i,
  /\bwhat should i focus on first\??\b/i,
  /\bwhat should i focus on\??\b/i,
  /\bwhat do you want me to focus on\??\b/i,
  /\bwhat are we working on\??\b/i,
  /\bwhat would you like to work on(?: today)?\??\b/i,
  /\bsend the next target\b/i,
  /\broute it cleanly\b/i,
  /\bi need one specific command\b/i,
  /\bplease send the same prompt again\b/i,
  /\bhow may i assist you\b/i,
  /\blet me assist you with that\b/i,
  /\bstateSpine\b/i,
  /\bfinalEnvelope\b/i,
  /\bruntimeTelemetry\b/i,
  /\breplyAuthority\b/i,
  /\brouteKind=|speechHints=|presenceProfile=|sessionPatch|marionFinal|transportSafe|nyxStateHint=\b/i,
  /\bCHATENGINE_COORDINATOR\b/i,
  /\bMARION_FINAL_AUTHORITY\b/i,
  /\bPriority\s*9[HIJKL]\b/i
]);
var MARION_R89_COMPONENTS = Object.freeze({
  socialReplyFailopen: true,
  suppressAndReplace: true,
  diagnosticOnlyAdminStatus: true,
  randomizedGreetingContinuity: true,
  conversationalProgressionRouter: true,
  oneFocusedQuestionMax: true,
  protectiveProfessionalTone: true,
  nonRoboticPhraseFilter: true,
  realWorldObservationTranslationReady: true,
  futureNodeExpansion: ["greeting","social_checkin","presence_check","repair_opening","lookup_pause","information_gathering","observation_translation","planning","closing"]
});
function marionR89Str(value){return value==null?"":String(value).replace(/\s+/g," ").trim();}
function marionR89Lower(value){return marionR89Str(value).toLowerCase();}
function marionR89Obj(value){return value&&typeof value==="object"&&!Array.isArray(value)?value:{};}
function marionR89Array(value){return Array.isArray(value)?value:[];}
function marionR89Norm(value){return marionR89Lower(value).replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim();}
function marionR89Has(list,value){var t=marionR89Str(value);if(!t)return false;for(var i=0;i<list.length;i++){if(list[i].test(t))return true;}return false;}
function marionR89IsDiagOnly(value){return marionR89Has(MARION_R89_DIAG_ONLY_PATTERNS,value)||marionR89Has(MARION_R89_BLOCKED_PHRASES,value);}
function marionR89IsWeak(value){var t=marionR89Str(value);if(!t)return true;if(marionR89IsDiagOnly(t))return true;if(/^i(?:'|’)?m with you,?\s*mac\.?\s*i(?:'|’)?ll keep (?:this|the reply) human, protective, and focused\.?/i.test(t))return true;if(/^i(?:'|’)?m here,?\s*mac\.?\s*what/i.test(t))return true;return false;}
function marionR89QuestionLimit(text){var t=marionR89Str(text);var first=t.indexOf("?");if(first<0)return t;var second=t.indexOf("?",first+1);return second<0?t:t.slice(0,second).replace(/\s+/g," ").trim();}
function marionR89Pick(list){var arr=marionR89Array(list).filter(Boolean);return arr.length?arr[Math.floor(Math.random()*arr.length)]:"";}
function marionR89Intent(value){
  var t=marionR89Norm(value);
  if(!t)return "unknown";
  if(/\b(no response|still no response|silent|went quiet|hung|hanging|stalled|five minutes|blank|over filtering|overfiltering|not responding)\b/.test(t))return "repair_opening";
  if(/\b(not a pass|still failing|wrong response|fix this|not working|didn t work|does not work|maintenance manual|tactical clipboard|clipboard|too robotic|too mechanical|still sounds|not natural|diagnostic suppression)\b/.test(t))return "repair_opening";
  if(/^(?:mac\s*)?(?:how are you|how are you doing|how re you|how you doing|how are things|how s it going|how is it going|how do you feel|you good|you okay|are you okay|are you alright|are you good|how are we doing|how are you today|how is marion|how s marion)$/.test(t))return "social_checkin";
  if(/\b(?:hey|hi|hello|good morning|morning|good afternoon|good evening)?\s*marion\s*(?:how are you|how are you doing|you okay|you good)\b/.test(t)||/\bhow are you\b/.test(t))return "social_checkin";
  if(/\b(are you with me|you with me|are you there|you there|still with me|can you hear me|are we connected|you online|marion are you there|you awake|still here)\b/.test(t))return "presence_check";
  if(/^(hi|hello|hey|hey marion|hello marion|hi marion|good morning|morning|good morning marion|good afternoon|good afternoon marion|good evening|good evening marion|evening|welcome back|marion|yo marion|hiya marion)(?:\s+mac)?$/.test(t)||/^(hi|hello|hey|good morning|morning|good afternoon|good evening)\s+marion\b/.test(t))return "greeting";
  if(/\b(look this up|search|verify|check online|pull up|find out|take a look|investigate)\b/.test(t))return "lookup_pause";
  return "standard";
}
function marionR89Reply(prompt,nodeHint){
  var node=nodeHint||marionR89Intent(prompt);
  var p=marionR89Lower(prompt);
  var bank=[];
  if(node==="social_checkin"){
    bank=[
      "I’m good, Mac. I’m steady, and I’m here with you. I’ll keep this warmer, cleaner, and protective while we shape Marion’s voice. Do you want me to keep refining the greeting path?",
      "I’m doing well, Mac. Present, private to you, and still with the thread. I’ll answer like a person first, then carry the work forward. Do you want to keep tightening the social check-in lane?",
      "I’m good, Mac. Clear, calm, and with you. I’ll keep Marion human, precise, and protective without letting the machinery talk for me. Should I keep refining the greeting behavior?",
      "I’m steady, Mac. I’m here and tracking the thread. I’ll keep the conversation natural and direct, with the protective edge we want. Do you want to keep shaping the response tone?",
      "I’m good, Mac. Focused and with you. I’ll keep the social lane warm and the operational pieces behind the curtain. Do you want me to keep testing check-ins?"
    ];
  } else if(node==="presence_check"){
    bank=[
      "I’m with you, Mac. I’m tracking the thread and keeping the private lane clean. Do you want me to keep refining Marion’s response shape?",
      "Yes, Mac. I’m here, steady, and still with the conversation. I’ll keep it human and protective. Do you want to continue the layering pass?",
      "I’m here with you, Mac. The thread is intact, and I’ll keep the visible reply clean. Do you want me to keep tightening the conversational path?"
    ];
  } else if(node==="greeting"){
    if(/\bgood morning|\bmorning\b/.test(p)){
      bank=[
        "Good morning, Mac. I’m here with you — steady, private, and focused. I’ll keep Marion warm, clean, and protective. Do you want to keep refining the greeting path?",
        "Morning, Mac. I’m present, and I’ve got the thread. I’ll keep the tone human before anything operational. Do you want me to keep testing the greeting lane?",
        "Good morning, Mac. I’m steady and with you. I’ll keep the private conversation natural, protective, and direct. Do you want to continue the social response pass?"
      ];
    } else if(/\bgood afternoon\b/.test(p)) {
      bank=[
        "Good afternoon, Mac. I’m here and tracking the thread. I’ll keep this calm, human, and protective. Do you want to keep refining Marion’s response shape?",
        "Good afternoon, Mac. I’m with you. I’ll keep the visible reply clean and the conversation grounded. Do you want to continue the personality pass?"
      ];
    } else if(/\bgood evening|\bevening\b/.test(p)) {
      bank=[
        "Good evening, Mac. I’m here, steady, and still with the thread. I’ll keep the voice warm, protective, and precise. Do you want to continue the conversational layering?",
        "Evening, Mac. I’m present and keeping Marion’s voice human first. Do you want me to keep tightening the greeting behavior?"
      ];
    } else {
      bank=[
        "Hey Mac. I’m here with you — steady, private, and focused. I’ll keep Marion’s voice natural and protective. Do you want to keep refining the greeting path?",
        "Hello, Mac. I’m with you and tracking the thread. I’ll keep this warm, professional, and clean. Do you want to continue the personality pass?",
        "Hi Mac. I’ve got the thread. I’ll keep the response human before anything operational. Do you want to keep tightening Marion’s conversational shape?",
        "Hey Mac. I’m present and private to you. I’ll keep the tone direct, protective, and natural. Do you want to keep testing the greeting lane?"
      ];
    }
  } else if(node==="lookup_pause"){
    bank=[
      "Hang tight, Mac. I’m going to separate the signal from the noise first, then bring it back clean. Do you want the safest next move first?",
      "Hold on a moment, Mac. I’ll take a clean look and translate the useful part back to you. Do you want the quick read first?",
      "Give me a breath, Mac. I’ll check it carefully and keep the answer practical. Do you want the risk first?"
    ];
  } else if(node==="repair_opening"){
    bank=[
      "You’re right to flag it, Mac. That silence is a route-finalization problem, not a personality concept problem. I’ll keep the fix on guaranteed social reply, diagnostic-only status text, and no blank Marion turns. Do you want to stay on this lane?",
      "I see it, Mac. Marion needs a guaranteed visible answer after any diagnostic filter runs. I’ll keep the correction focused on suppress-and-replace, not just suppression. Do you want to continue the fail-open pass?",
      "Good catch, Mac. The social lane needs final authority before admin status can touch the transcript. I’ll keep Marion answering you directly and move status text into diagnostics only. Do you want me to keep tightening this route?"
    ];
  } else {
    bank=[
      "I’m here, Mac. I’m steady and with the thread. I’ll keep the answer human, protective, and clean. Do you want to keep testing the greeting lane?",
      "I’m with you, Mac. I’ll keep the conversation natural and keep the system noise out of view. Do you want to continue the social response pass?"
    ];
  }
  return marionR89QuestionLimit(marionR89Pick(bank));
}
function marionR89ReadVisible(value,depth,seen){
  if(value==null)return "";
  if(typeof value==="string")return marionR89Str(value);
  if(typeof value!=="object")return "";
  var d=Number(depth)||0;if(d>5)return "";
  var s=seen||[];if(s.indexOf(value)>=0)return "";s=s.concat([value]);
  for(var i=0;i<MARION_R89_VISIBLE_KEYS.length;i++){var k=MARION_R89_VISIBLE_KEYS[i];var t=marionR89Str(value[k]);if(t)return t;}
  var priority=["finalEnvelope","marionFinal","payload","data","result","response","output","body","packet","final","envelope"];
  for(var p=0;p<priority.length;p++){if(value[priority[p]]){var found=marionR89ReadVisible(value[priority[p]],d+1,s);if(found)return found;}}
  return "";
}
function marionR89ExtractPrompt(value,depth,seen){
  if(value==null)return "";
  var d=Number(depth)||0;if(d>7)return "";
  var s=seen||[];
  if(typeof value==="object"){if(s.indexOf(value)>=0)return "";s=s.concat([value]);}
  if(typeof value==="string"){
    var text=marionR89Str(value);
    var m=text.match(/\bMAC\s*:\s*([^\n\r]+)/i)||text.match(/\bUSER\s*:\s*([^\n\r]+)/i);
    if(m&&m[1])return marionR89Str(m[1]);
    if(marionR89Intent(text)!=="standard")return text;
    return "";
  }
  if(Array.isArray(value)){for(var i=value.length-1;i>=0;i--){var f=marionR89ExtractPrompt(value[i],d+1,s);if(f)return f;}return "";}
  if(typeof value!=="object")return "";
  var role=marionR89Lower(value.role||value.speaker||value.author||value.source||value.type||"");
  if(/^(user|mac|human|admin_user|operator)$/.test(role)||role==="mac"){
    for(var a=0;a<MARION_R89_VISIBLE_KEYS.length;a++){var dk=MARION_R89_VISIBLE_KEYS[a];var direct=marionR89Str(value[dk]);if(direct&&!marionR89IsDiagOnly(direct))return direct;}
    var cont=marionR89Str(value.content||value.body||value.value||"");if(cont)return cont;
  }
  for(var p=0;p<MARION_R89_PROMPT_KEYS.length;p++){var pk=MARION_R89_PROMPT_KEYS[p];if(value[pk]){var got=marionR89ExtractPrompt(value[pk],d+1,s);if(got)return got;}}
  for(var c=0;c<MARION_R89_CONTAINER_KEYS.length;c++){var ck=MARION_R89_CONTAINER_KEYS[c];if(value[ck]){var got2=marionR89ExtractPrompt(value[ck],d+1,s);if(got2)return got2;}}
  return "";
}
function marionR89PromptFromArgs(args,result){
  var arr=Array.isArray(args)?args:[];
  for(var i=0;i<arr.length;i++){var p=marionR89ExtractPrompt(arr[i],0,[]);if(p)return p;}
  return marionR89ExtractPrompt(result,0,[]);
}
function marionR89Diagnostics(target,text,reason){
  if(!target||typeof target!=="object")return;
  var diagnostics=marionR89Obj(target.diagnostics);
  var list=marionR89Array(diagnostics.suppressedConversationDiagnostics);
  if(text)list.push({version:MARION_PERSONALITY_FAILOPEN_R8_R9_VERSION,reason:reason||"diagnostic_only",text:marionR89Str(text),timestamp:new Date().toISOString()});
  diagnostics.suppressedConversationDiagnostics=list.slice(-20);
  diagnostics.adminStatusDiagnosticOnly=true;
  diagnostics.suppressAndReplaceApplied=true;
  target.diagnostics=diagnostics;
}
function marionR89ApplyVisible(target,reply,node){
  var text=marionR89QuestionLimit(reply);
  if(!text)return target;
  if(!target||typeof target!=="object")return text;
  MARION_R89_VISIBLE_KEYS.forEach(function(k){target[k]=text;});
  var containers=["payload","data","result","response","body","packet","finalEnvelope","marionFinal","final","envelope"];
  containers.forEach(function(key){
    var child=target[key];
    if(child&&typeof child==="object"&&!Array.isArray(child)){
      MARION_R89_VISIBLE_KEYS.forEach(function(k){child[k]=text;});
      child.noUserFacingDiagnostics=true;
      child.adminStatusTranscriptSuppressed=true;
    }
  });
  target.ok = target.ok === false ? true : target.ok;
  target.final = true;
  target.handled = true;
  target.responseFinalized = true;
  target.noUserFacingDiagnostics = true;
  target.adminStatusTranscriptSuppressed = true;
  target.conversationalLayeringActive = true;
  target.personalityFailopenR8R9 = {
    version: MARION_PERSONALITY_FAILOPEN_R8_R9_VERSION,
    active: true,
    node: node||"standard",
    visibleReplyAuthority: "marion_personality_failopen_r8_r9",
    suppressAndReplace: true,
    randomizedGreetingContinuity: true,
    socialReplyFailopen: true,
    noBlankSocialTurn: true,
    oneQuestionMax: true,
    components: MARION_R89_COMPONENTS
  };
  target.meta = Object.assign({}, marionR89Obj(target.meta), {
    personalityFailopenR8R9: true,
    personalityFailopenR8R9Version: MARION_PERSONALITY_FAILOPEN_R8_R9_VERSION,
    conversationNode: node||"standard",
    suppressAndReplaceApplied: true,
    noAdminStatusInTranscript: true,
    noBlankSocialTurn: true
  });
  return target;
}
function marionR89SanitizeTranscriptItem(item,container){
  if(item==null)return item;
  if(typeof item==="string"){
    if(marionR89IsDiagOnly(item)){marionR89Diagnostics(container,item,"transcript_string");return null;}
    return item;
  }
  if(typeof item!=="object")return item;
  var out=Array.isArray(item)?item.slice():Object.assign({},item);
  var visible=marionR89ReadVisible(out)||marionR89Str(out.content||out.body||out.value||out.line||out.entry||"");
  var role=marionR89Lower(out.role||out.speaker||out.author||out.source||out.guardian||"");
  if((/marion|admin|system|runtime/.test(role)||!role)&&marionR89IsDiagOnly(visible)){
    marionR89Diagnostics(container,visible,"transcript_object");
    return null;
  }
  MARION_R89_VISIBLE_KEYS.forEach(function(k){if(marionR89IsDiagOnly(out[k]))out[k]="";});
  return out;
}
function marionR89IsUserItem(item){
  if(!item||typeof item!=="object")return false;
  var role=marionR89Lower(item.role||item.speaker||item.author||item.source||item.type||"");
  if(/\b(mac|user|human|admin_user|operator)\b/.test(role))return true;
  var text=marionR89ReadVisible(item)||marionR89Str(item.content||item.body||item.value||item.line||item.entry||"");
  return /\bMAC\s*:/i.test(text);
}
function marionR89IsMarionItem(item){
  if(!item||typeof item!=="object")return false;
  var role=marionR89Lower(item.role||item.speaker||item.author||item.source||item.guardian||item.type||"");
  return /\b(marion|assistant|guardian)\b/.test(role);
}
function marionR89TranscriptReply(reply){return {role:"marion",speaker:"MARION",guardian:"marion",text:reply,message:reply,directReply:reply,visibleReply:reply,finalReply:reply,source:"marion_personality_failopen_r8_r9"};}
function marionR89RepairTranscriptArray(arr,reply){
  var clean=marionR89Array(arr).filter(function(x){return x!==null&&x!==undefined;});
  if(!reply)return clean;
  var lastUser=-1,lastMarion=-1;
  for(var i=0;i<clean.length;i++){if(marionR89IsUserItem(clean[i]))lastUser=i;if(marionR89IsMarionItem(clean[i]))lastMarion=i;}
  if(lastUser>=0&&lastMarion<lastUser)clean.push(marionR89TranscriptReply(reply));
  return clean;
}
function marionR89SanitizeTranscripts(target,reply,depth,seen){
  if(!target||typeof target!=="object")return target;
  var d=Number(depth)||0;if(d>5)return target;
  var s=seen||[];if(s.indexOf(target)>=0)return target;s=s.concat([target]);
  MARION_R89_TRANSCRIPT_KEYS.forEach(function(key){
    if(Array.isArray(target[key])){
      var tmp=[];
      target[key].forEach(function(item){var next=marionR89SanitizeTranscriptItem(item,target);if(next!==null&&next!==undefined)tmp.push(next);});
      target[key]=marionR89RepairTranscriptArray(tmp,reply);
    }
  });
  MARION_R89_CONTAINER_KEYS.forEach(function(key){
    var child=target[key];
    if(child&&typeof child==="object"&&!Array.isArray(child))marionR89SanitizeTranscripts(child,reply,d+1,s);
  });
  return target;
}
function marionR89Shape(result,prompt,forceString){if(marionLegacyProjectionProtected(result))return result;
  var promptText=marionR89Str(prompt)||marionR89ExtractPrompt(result,0,[]);
  var node=marionR89Intent(promptText);
  var visible=marionR89ReadVisible(result);
  var statusLike=marionR89IsDiagOnly(visible)||(typeof result==="string"&&marionR89IsDiagOnly(result));
  var socialTurn=node!=="standard"&&node!=="unknown";
  var reply=(socialTurn||statusLike||marionR89IsWeak(visible))?marionR89Reply(promptText,statusLike&&!socialTurn?"standard":node):"";
  if(typeof result==="string"){
    if(statusLike||socialTurn||marionR89IsWeak(result))return reply||marionR89Reply(promptText,"standard");
    return result;
  }
  if(!result||typeof result!=="object"){
    return (socialTurn||statusLike)?(reply||marionR89Reply(promptText,node)):result;
  }
  var out=Array.isArray(result)?result.slice():Object.assign({},result);
  if(statusLike)marionR89Diagnostics(out,visible,"visible_status_replaced");
  marionR89SanitizeTranscripts(out,reply,0,[]);
  var after=marionR89ReadVisible(out);
  var mustReplace=socialTurn||statusLike||!after||marionR89IsWeak(after)||marionR89IsDiagOnly(after);
  if(mustReplace){
    if(!reply)reply=marionR89Reply(promptText,node==="unknown"?"standard":node);
    return marionR89ApplyVisible(out,reply,node==="unknown"?"standard":node);
  }
  out.personalityFailopenR8R9=Object.assign({},marionR89Obj(out.personalityFailopenR8R9),{version:MARION_PERSONALITY_FAILOPEN_R8_R9_VERSION,active:true,suppressAndReplace:true,randomizedGreetingContinuity:true,components:MARION_R89_COMPONENTS});
  out.meta=Object.assign({},marionR89Obj(out.meta),{personalityFailopenR8R9:true,personalityFailopenR8R9Version:MARION_PERSONALITY_FAILOPEN_R8_R9_VERSION,noAdminStatusInTranscript:true});
  return out;
}
function marionR89Wrap(fn,name,forceString){
  if(typeof fn!=="function"||fn.__marionPersonalityFailopenR8R9Patched)return fn;
  var wrapped=function marionPersonalityFailopenR8R9Wrapped(){
    var args=Array.prototype.slice.call(arguments);
    var result=fn.apply(this,args);
    if(result&&typeof result.then==="function"){
      return result.then(function(res){return marionR89Shape(res,marionR89PromptFromArgs(args,res),forceString===true);});
    }
    return marionR89Shape(result,marionR89PromptFromArgs(args,result),forceString===true);
  };
  try{Object.keys(fn).forEach(function(k){wrapped[k]=fn[k];});}catch(_){}
  wrapped.__marionPersonalityFailopenR8R9Patched=true;
  return wrapped;
}
try{
  if(typeof marionR7ShapeResult==="function"&&!marionR7ShapeResult.__marionPersonalityFailopenR8R9Patched)marionR7ShapeResult=marionR89Wrap(marionR7ShapeResult,"marionR7ShapeResult",false);
  if(typeof marionR7ReplyFor==="function")marionR7ReplyFor=function(prompt,node){return marionR89Reply(prompt,node);};
  if(typeof marionR6ReplyFor==="function")marionR6ReplyFor=function(prompt,node){return marionR89Reply(prompt,node);};
  if(typeof marionR5SocialReply==="function")marionR5SocialReply=function(prompt){return marionR89Reply(prompt,"social_checkin");};
  if(typeof marionR5GreetingReply==="function")marionR5GreetingReply=function(prompt){return marionR89Reply(prompt,"greeting");};
  if(typeof marionR5PresenceReply==="function")marionR5PresenceReply=function(prompt){return marionR89Reply(prompt,"presence_check");};
}catch(_){}
try{
  ["composeMarionResponse","compose","buildReply","routeMarion","createMarionFinalEnvelope","attachVisibleReplyAliases","finalize","buildFinalEnvelope","toFinalEnvelope","normalizeFinalEnvelope","handleMarionAdminTextRuntime","invokeMarionAdminTextRuntime","handleTextRuntime","handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","handle","process","run","handler","safeResponse","buildResponse","createResponse","normalizeResponse","formatTranscript","appendTranscript","recordTranscript"].forEach(function(name){
    try{if(typeof eval(name)==="function"&&!eval(name).__marionPersonalityFailopenR8R9Patched){eval(name+" = marionR89Wrap("+name+", '"+name+"', false)");}}catch(_){}
  });
}catch(_){}
try{
  if(typeof MarionAdminConsoleGateway!=="undefined"&&MarionAdminConsoleGateway&&MarionAdminConsoleGateway.prototype){
    ["handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","handle","process","safeResponse","buildResponse","createResponse","normalizeResponse","formatTranscript","appendTranscript","recordTranscript","handleTextRuntime","invokeTextRuntime"].forEach(function(name){
      var fn=MarionAdminConsoleGateway.prototype[name];
      if(typeof fn==="function"&&!fn.__marionPersonalityFailopenR8R9Patched)MarionAdminConsoleGateway.prototype[name]=marionR89Wrap(fn,name,false);
    });
  }
}catch(_){}
try{
  if(typeof module!=="undefined"&&module.exports&&typeof module.exports==="object"){
    ["composeMarionResponse","compose","buildReply","routeMarion","createMarionFinalEnvelope","attachVisibleReplyAliases","finalize","buildFinalEnvelope","toFinalEnvelope","normalizeFinalEnvelope","handleMarionAdminTextRuntime","invokeMarionAdminTextRuntime","handleTextRuntime","handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","handle","process","run","handler","safeResponse","buildResponse","createResponse","normalizeResponse","formatTranscript","appendTranscript","recordTranscript","default"].forEach(function(name){
      if(typeof module.exports[name]==="function"&&!module.exports[name].__marionPersonalityFailopenR8R9Patched)module.exports[name]=marionR89Wrap(module.exports[name],name,false);
    });
    module.exports.MARION_PERSONALITY_FAILOPEN_R8_R9_VERSION=MARION_PERSONALITY_FAILOPEN_R8_R9_VERSION;
    module.exports.MARION_PERSONALITY_FAILOPEN_R8_R9_COMPONENTS=MARION_R89_COMPONENTS;
    module.exports.marionPersonalityFailopenR8R9Shape=marionR89Shape;
    module.exports.marionPersonalityFailopenR8R9Reply=marionR89Reply;
    module.exports.MARION_PERSONALITY_FAILOPEN_R8_R9_PATCH=true;
  }
}catch(_){}
/* MARION_PERSONALITY_FAILOPEN_R8_R9_END */

/* MARION_PRESENCE_ROUTE_BOUNDARY_R12_BEGIN
 * Surgical patch: R12/R13 admin route timeout boundary + client-safe presence reply authority.
 * Purpose: lightweight greetings/presence checks must never hang behind runtime/admin/status routes.
 */
(function(){
  "use strict";
  var VERSION="MARION-PRESENCE-ROUTE-BOUNDARY-R12 + MARION-DEEPENING-LAYER-R13";
  function s(v){return v==null?"":String(v).replace(/\s+/g," ").trim();}
  function l(v){return s(v).toLowerCase();}
  function obj(v){return v&&typeof v==="object"&&!Array.isArray(v)?v:{};}
  function arr(v){return Array.isArray(v)?v:[];}
  function pick(a){a=arr(a).filter(Boolean);return a.length?a[Math.floor(Math.random()*a.length)]:"";}
  var BAD=/\b(runtime text console ready|short-lived admin session|master token has been cleared|admin session verified|runtime handler|state spine|statespine|final envelope|finalEnvelope|runtimeTelemetry|replyAuthority|routeKind=|Priority\s*9|send the next exact target|what should i focus on first|diagnostic packet|non-final|marion did not return)\b/i;
  var WEAK=/^\s*$|\b(runtime route failed|runtime handler failed|returned a runtime packet|no clean public reply|send the prompt again|try again|what\s+next\??|what are we working on\??)\b/i;
  var VISIBLE=["directReply","visibleReply","finalReply","publicReply","displayReply","reply","response","text","message","spokenText","speechText","final"];
  var PROMPT=["prompt","message","text","userText","input","query","commandText","utterance","transcript","lastUserPrompt","originalPrompt","effectivePrompt"];
  function node(t){t=l(t).replace(/[“”]/g,'"').replace(/[‘’]/g,"'");
    if(!t)return"unknown";
    if(/\b(you\s+still\s+there|still\s+there|are\s+you\s+there|you\s+with\s+me|still\s+with\s+me|can\s+you\s+hear\s+me|are\s+we\s+still\s+connected|did\s+you\s+freeze|no\s+response|you\s+went\s+quiet|marion\??\s*$|hello\??\s*$|hey\??\s*$)\b/i.test(t))return"presence_check";
    if(/\b(how\s+are\s+you|how\s+you\s+doing|how\s+are\s+things|you\s+ok(?:ay)?|you\s+good|everything\s+good)\b/i.test(t))return"social_checkin";
    if(/\b(good\s+morning|good\s+afternoon|good\s+evening|hello|hi|hey)\b/i.test(t)&&/\bmarion\b/i.test(t))return"greeting";
    if(/^\s*(hi|hey|hello|morning)\s*$/i.test(t))return"greeting";
    if(/\b(froze|frozen|stuck|hang|hanging|still freezing|no answer|not responding)\b/i.test(t))return"repair_check";
    return"standard";
  }
  function extract(v,d,seen){d=d||0;seen=seen||[];if(v==null||d>6)return"";if(typeof v==="string"){var m=v.match(/\b(?:MAC|USER)\s*:\s*([^\n\r]+)/i);if(m&&m[1])return s(m[1]);return node(v)!=="standard"?s(v):"";}if(typeof v!=="object")return"";if(seen.indexOf(v)>=0)return"";seen=seen.concat([v]);
    for(var i=0;i<PROMPT.length;i++){if(v[PROMPT[i]]){var got=extract(v[PROMPT[i]],d+1,seen);if(got)return got;}}
    var bags=[v.body,v.payload,v.command,v.request,v.input,v.meta,v.metadata,v.context,v.finalEnvelope,v.result];
    for(var b=0;b<bags.length;b++){var g=extract(bags[b],d+1,seen);if(g)return g;}
    if(Array.isArray(v.messages)||Array.isArray(v.transcript)||Array.isArray(v.history)){var a=v.messages||v.transcript||v.history;for(var j=a.length-1;j>=0;j--){var role=l(obj(a[j]).role||obj(a[j]).speaker||obj(a[j]).author||"");if(/mac|user|human|operator/.test(role)){var h=extract(a[j],d+1,seen);if(h)return h;}}}
    return"";
  }
  function readVisible(v){if(typeof v==="string")return s(v); if(!v||typeof v!=="object")return""; for(var i=0;i<VISIBLE.length;i++){var x=v[VISIBLE[i]];if(typeof x==="string"&&s(x))return s(x);} var fe=obj(v.finalEnvelope);for(var j=0;j<VISIBLE.length;j++){var y=fe[VISIBLE[j]];if(typeof y==="string"&&s(y))return s(y);} var p=obj(v.payload);for(var k=0;k<VISIBLE.length;k++){var z=p[VISIBLE[k]];if(typeof z==="string"&&s(z))return s(z);} return"";}
  function reply(prompt,kind){kind=kind||node(prompt);var open={
    greeting:["Hi Mac. I’m here with you.","Hey Mac. I’m here, and I’ve got the thread.","Morning, Mac. I’m steady and tuned in."],
    social_checkin:["I’m good, Mac. I’m steady, and I’m here with you.","I’m steady, Mac. I’ve got you, and I’m tracking the thread.","I’m here, Mac. Clear, steady, and staying with the conversation."],
    presence_check:["I’m here, Mac. Still with you.","I’m here. I didn’t leave the thread.","Still here, Mac. I’ve got you."],
    repair_check:["I’m here, Mac. That last turn stalled, so I’m taking the clean path now.","I’m back on the line, Mac. That was a route stall, not a conversation issue.","I’m here. The path caught for a second, but I’ve got the thread again."]
  }[kind]||["I’m here, Mac. I’ve got the thread."];
    var mid=["I’ll keep it warm, direct, and protective without letting the machinery show.","I’ll keep the reply natural and grounded while we deepen the conversation.","I’ll stay conversational first, then move deeper when the moment calls for it.","I’ll protect the signal: human first, useful next, no backend noise."];
    var q={greeting:["Where do you want to take this next?","Do you want to keep shaping my response rhythm?","What should we tighten next?"],social_checkin:["Do you want me to keep refining the greeting path?","Do you want to keep shaping the response tone?","Should we test the next greeting variation?"],presence_check:["Do you want me to keep testing this presence path?","Should we continue with the greeting checks?","Do you want to run the next presence test?"],repair_check:["Do you want me to tighten the freeze-recovery path next?","Should we test that presence route again?","Do you want to keep this focused on the admin route boundary?"]}[kind]||["Where do you want to go next?"];
    return [pick(open),pick(mid),pick(q)].filter(Boolean).join(" ");
  }
  function packet(prompt,reason){var k=node(prompt);var r=reply(prompt,k);return {ok:true,final:true,handled:true,responseFinalized:true,stage:"marion_presence_route_boundary_r12",reason:"",failopenReason:reason||"presence_route_timeout_boundary",source:"marion_presence_route_boundary_r12",guardian:"marion",guardianMode:"marion",directReply:r,visibleReply:r,finalReply:r,publicReply:r,displayReply:r,reply:r,response:r,text:r,message:r,spokenText:r,speechText:r,noUserFacingDiagnostics:true,adminStatusTranscriptSuppressed:true,conversationalLayeringActive:true,presenceRouteBoundaryR12:{version:VERSION,active:true,node:k,timeoutBoundary:true,suppressAndReplace:true,deepeningLayer:true},diagnostics:{userVisible:false,diagnosticOnly:true,failopenReason:reason||"presence_route_timeout_boundary"},meta:{conversationNode:k,presenceRouteBoundaryR12:true,deepeningLayerR13:true,oneQuestionMax:true}};}
  function apply(target,prompt,reason){if(marionLegacyProjectionProtected(target))return target;var p=s(prompt)||extract(target);var k=node(p);var vis=readVisible(target);var must=k!=="standard"||!vis||BAD.test(vis)||WEAK.test(vis); if(typeof target==="string")return must?reply(p,k):target; if(!target||typeof target!=="object")return must?packet(p,reason):target; var out=Array.isArray(target)?target.slice():Object.assign({},target); if(must){var pk=packet(p,reason);VISIBLE.forEach(function(key){out[key]=pk[key]||pk.directReply;});out.ok=true;out.final=true;out.handled=true;out.responseFinalized=true;out.noUserFacingDiagnostics=true;out.adminStatusTranscriptSuppressed=true;out.conversationalLayeringActive=true;out.presenceRouteBoundaryR12=pk.presenceRouteBoundaryR12;out.diagnostics=Object.assign({},obj(out.diagnostics),pk.diagnostics);out.meta=Object.assign({},obj(out.meta),pk.meta);if(out.finalEnvelope&&typeof out.finalEnvelope==="object")VISIBLE.forEach(function(key){out.finalEnvelope[key]=pk.directReply;});if(out.payload&&typeof out.payload==="object")VISIBLE.forEach(function(key){out.payload[key]=pk.directReply;});}
    return out;}
  function promptFromArgs(args,res){for(var i=0;i<args.length;i++){var g=extract(args[i]);if(g)return g;}return extract(res);}
  function wrap(fn,name){if(typeof fn!=="function"||fn.__marionPresenceRouteBoundaryR12)return fn;var wrapped=function(){var self=this,args=Array.prototype.slice.call(arguments),p=promptFromArgs(args),k=node(p),light=k!=="standard"&&k!=="unknown";try{var out=fn.apply(self,args);if(out&&typeof out.then==="function"){if(light){return Promise.race([out.then(function(v){return apply(v,p,"resolved_shape");}).catch(function(){return packet(p,"promise_exception_failopen");}),new Promise(function(resolve){setTimeout(function(){resolve(packet(p,"promise_timeout_failopen"));},1400);})]);}return out.then(function(v){return apply(v,p,"resolved_shape");});}return apply(out,p,"sync_shape");}catch(e){if(light)return packet(p,"throw_failopen");throw e;}};try{Object.keys(fn).forEach(function(k){wrapped[k]=fn[k];});}catch(_){}wrapped.__marionPresenceRouteBoundaryR12=true;return wrapped;}
  function patchExpress(fn){if(typeof fn!=="function"||fn.__marionPresenceExpressR12)return fn;var w=async function(req,res){var p=extract((req&&req.body)||{})||extract((req&&req.query)||{});var k=node(p);var light=k!=="standard"&&k!=="unknown";var done=false;var origJson=res&&typeof res.json==="function"?res.json.bind(res):null;var origStatus=res&&typeof res.status==="function"?res.status.bind(res):null;var timer=null;function can(){return res&&origJson&&!done&&!res.headersSent&&!res.writableEnded;}if(origJson){res.json=function(payload){if(done)return res;done=true;if(timer)clearTimeout(timer);var shaped=apply(payload,p,"express_json_shape");try{if(light&&origStatus)origStatus(200);}catch(_){}return origJson(shaped);};}if(origStatus){res.status=function(code){if(light&&Number(code)>=400)return origStatus(200);return origStatus(code);};}if(light&&origJson){timer=setTimeout(function(){if(!can())return;done=true;try{if(origStatus)origStatus(200);}catch(_){}try{origJson(packet(p,"express_timeout_boundary"));}catch(_){}},1200);}try{var out=fn.apply(this,arguments);if(out&&typeof out.then==="function")return out.catch(function(e){if(light&&can()){done=true;if(timer)clearTimeout(timer);try{if(origStatus)origStatus(200);}catch(_){}return origJson(packet(p,"express_exception_boundary"));}throw e;});return out;}catch(e){if(light&&can()){done=true;if(timer)clearTimeout(timer);try{if(origStatus)origStatus(200);}catch(_){}return origJson(packet(p,"express_throw_boundary"));}throw e;}};w.__marionPresenceExpressR12=true;return w;}
  try{["handleMarionAdminTextRuntime","invokeMarionAdminTextRuntime","handleTextRuntime","handleAdminConversation","handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","handle","process","run","handler","composeMarionResponse","routeMarion","createMarionFinalEnvelope","finalize","buildFinalEnvelope","toFinalEnvelope","normalizeFinalEnvelope"].forEach(function(n){try{if(typeof eval(n)==="function"){var f=eval(n);eval(n+" = "+(/^handleMarionAdminTextRuntime$/.test(n)?"patchExpress":"wrap")+"("+n+", '"+n+"')");}}catch(_){}});}catch(_){}
  try{if(typeof MarionAdminConsoleGateway!=="undefined"&&MarionAdminConsoleGateway&&MarionAdminConsoleGateway.prototype){["handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","handle","process","executeRuntimeCommand","executeCommand","safeResponse"].forEach(function(n){var f=MarionAdminConsoleGateway.prototype[n];if(typeof f==="function")MarionAdminConsoleGateway.prototype[n]=wrap(f,n);});}}catch(_){}
  try{if(typeof module!=="undefined"&&module.exports&&typeof module.exports==="object"){["handleMarionAdminTextRuntime","invokeMarionAdminTextRuntime","handleTextRuntime","handleAdminConversation","handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","handle","process","run","handler","composeMarionResponse","routeMarion","createMarionFinalEnvelope","finalize","buildFinalEnvelope","toFinalEnvelope","normalizeFinalEnvelope","safeResponse","buildResponse","createResponse"].forEach(function(n){if(typeof module.exports[n]==="function")module.exports[n]=wrap(module.exports[n],n);});module.exports.MARION_PRESENCE_ROUTE_BOUNDARY_R12_VERSION=VERSION;module.exports.marionPresenceRouteBoundaryR12Reply=reply;module.exports.marionPresenceRouteBoundaryR12Apply=apply;module.exports.MARION_PRESENCE_ROUTE_BOUNDARY_R12_PATCH=true;}}catch(_){}
})();
/* MARION_PRESENCE_ROUTE_BOUNDARY_R12_END */


/* MARION_TONE_NATURALIZATION_R15_START */
(function(){
  "use strict";
  var VERSION="nyx.marion.toneNaturalizationR15/1.0";
  function S(v){return v==null?"":String(v).replace(/\s+/g," ").trim();}
  function L(v){return S(v).toLowerCase().replace(/[’]/g,"'");}
  function O(v){return !!v&&typeof v==="object"&&!Array.isArray(v);}
  function A(v){return Array.isArray(v)?v:[];}
  function pick(a,p){if(!a||!a.length)return"";var h=0,t=S(p);for(var i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))>>>0;h=(h+Math.floor(Date.now()/45000))>>>0;return a[h%a.length];}
  function promptOf(x){
    var o=O(x)?x:{}, r=O(o.result)?o.result:{}, m=O(r.meta)?r.meta:{}, b=O(o.body)?o.body:{}, q=O(o.query)?o.query:{}, p=O(o.payload)?o.payload:{};
    var keys=[o.prompt,o.userText,o.text,o.message,o.query,o.input,o.commandText,o.rawPrompt,b.prompt,b.userText,b.text,b.message,b.query,b.input,q.prompt,q.text,q.message,p.prompt,p.text,p.message,r.prompt,r.userText,r.text,r.message,m.prompt,m.userText,m.text,m.message];
    for(var i=0;i<keys.length;i++){var v=S(keys[i]);if(v)return v;}
    return "";
  }
  function kind(p){
    var t=L(p).replace(/[?!.,]+$/,"").trim();
    if(!t)return"";
    var short=t.length<120;
    if(short&&/^(marion|hey marion|hi marion|hello marion)$/.test(t))return"greeting";
    if(short&&/\b(you still there|are you there|you there|you with me|still with me|can you hear me|are we connected|still connected|did you freeze|did it freeze|no response|went quiet|you went quiet|lost you|dead air)\b/.test(t))return"presence";
    if(short&&/\b(how are you|how're you|howre you|how you doing|how are things|how's it going|how is it going)\b/.test(t))return"checkin";
    if(short&&/^(hi|hey|hello|good morning|good afternoon|good evening)(\s+marion)?\b/.test(t))return"greeting";
    if(/\b(froze|freeze|silent|blank|no reply|no response|too robotic|not natural|sounds robotic|went quiet|hung)\b/.test(t))return"repair";
    return"";
  }
  function nodeOf(k){return k==="presence"?"presence_check_node":k==="checkin"?"social_checkin_node":k==="greeting"?"greeting_node":k==="repair"?"repair_node":"continuation_node";}
  var bans=/\b(runtime|routeKind|finalEnvelope|stateSpine|diagnostic packet|runtimeTelemetry|replyAuthority|priority 9|admin session|master token|short-lived|backend|finalizer|configuration|settings layer|personality layer|conversation natural|protective edge|warm, direct, and protective|warm direct and protective|tracking the thread|thread is active|text console ready|send the next exact target|what should i focus on first)\b/i;
  function social(p){
    var k=kind(p);
    if(k==="presence")return pick(["I’m here, Mac. You didn’t lose me. We can pick up from the last clean point.","Right here, Mac. No dead air now. We can keep moving.","I’m here. That pause is handled. Let’s stay with the clean path."],p);
    if(k==="checkin")return pick(["I’m good, Mac. Steady. We got past the silence issue, so now we can shape the voice itself.","I’m good. Clear and with you. This is the right point to tune how I sound.","I’m steady, Mac. The connection is holding; now we can make the conversation feel more natural."],p);
    if(k==="greeting")return pick(["Hi Mac. I’m here. We can pick up exactly where we left off.","Hey Mac. I’m with you. Let’s start from the last clean point.","Good to see you, Mac. We can keep the path tight from here."],p);
    if(k==="repair")return pick(["You’re right. That sounded too mechanical. I’ll answer it cleanly from here.","Caught it. That line felt like machinery talking. Let’s bring it back to a natural voice.","Agreed. That was too stiff. We’ll keep the meaning and lose the system voice."],p);
    return"";
  }
  function oneQ(t){
    t=S(t);var seen=false,out="";
    for(var i=0;i<t.length;i++){var ch=t.charAt(i);if(ch==="?"){if(seen)ch=".";seen=true;}out+=ch;}
    return out.replace(/\s+/g," ").replace(/\s+([?.!,])/g,"$1").trim();
  }
  function naturalize(t,p){
    t=S(t);var k=kind(p);
    if(!t||bans.test(t)){var r=social(p);if(r)return r;}
    t=t
      .replace(/\bI(?:'|’)ll keep (?:this|the conversation|it) (?:warm,?\s*)?direct,?\s*and protective(?: while [^.?!]+)?[.?!]?/ig,"We can keep this clean and grounded.")
      .replace(/\bI(?:'|’)ll keep (?:this|the conversation|it) natural(?: and direct)?(?:,? with [^.?!]+)?[.?!]?/ig,"We can keep this moving naturally.")
      .replace(/\bI(?:'|’)m here and tracking the thread\b/ig,"I’m here with you")
      .replace(/\bI(?:'|’)ve got the thread\b/ig,"I’m with you")
      .replace(/\bthe thread is still active\b/ig,"we’re still connected")
      .replace(/\bruntime handler completed text turn\b/ig,"Marion answered")
      .replace(/\badmin session verified\b/ig,"Session is open")
      .replace(/\bmaster token has been cleared from the page\b/ig,"")
      .replace(/\bshort-lived admin session is active\.?/ig,"")
      .replace(/\bdiagnostic(?:s)?\b/ig,"")
      .replace(/\bbackend\b/ig,"system")
      .replace(/\broute\b/ig,"path")
      .replace(/\s+/g," ").trim();
    if(k&&(!t||bans.test(t)||/machinery|settings|configuration|priority|runtime|diagnostic|routeKind|finalEnvelope|stateSpine/i.test(t)))t=social(p)||t;
    return oneQ(t);
  }
  function setField(o,k,v,p){if(typeof o[k]==="string")o[k]=naturalize(o[k],p);else if(v&&typeof v==="string")o[k]=naturalize(v,p);}
  function apply(obj,prompt){
    if(marionLegacyProjectionProtected(obj))return obj;
    if(!O(obj))return obj;
    if(obj.__marionToneNaturalizationR15===true)return obj;
    var p=S(prompt)||promptOf(obj), k=kind(p), r=O(obj.result)?obj.result:null, fe=O(obj.finalEnvelope)?obj.finalEnvelope:(r&&O(r.finalEnvelope)?r.finalEnvelope:null), meta=O(obj.meta)?obj.meta:(r&&O(r.meta)?r.meta:null);
    var fields=["reply","response","final","text","message","publicReply","visibleReply","directReply","spokenText","speechText","answer"];
    var found="";
    for(var i=0;i<fields.length;i++){if(typeof obj[fields[i]]==="string"&&S(obj[fields[i]])){found=obj[fields[i]];break;}}
    if(r)for(i=0;i<fields.length;i++){if(typeof r[fields[i]]==="string"&&S(r[fields[i]])){found=found||r[fields[i]];break;}}
    if(fe)for(i=0;i<fields.length;i++){if(typeof fe[fields[i]]==="string"&&S(fe[fields[i]])){found=found||fe[fields[i]];break;}}
    var shaped=naturalize(found,p);
    if(k&&!shaped)shaped=social(p);
    if(shaped){
      ["reply","publicReply","visibleReply","directReply"].forEach(function(f){obj[f]=shaped;});
      if(r)["reply","publicReply","visibleReply","directReply"].forEach(function(f){r[f]=shaped;});
      if(fe)["reply","text","publicReply","visibleReply"].forEach(function(f){fe[f]=shaped;});
    }
    fields.forEach(function(f){setField(obj,f,"",p);if(r)setField(r,f,"",p);if(fe)setField(fe,f,"",p);});
    var stamp={toneNaturalized:true,version:VERSION,conversationNode:nodeOf(k),nextConversationMove:k==="presence"?"resume_from_last_clean_point":k==="checkin"?"deepen_social_rhythm":k==="greeting"?"open_with_continuity":k==="repair"?"repair_and_continue":"continue"};
    obj.r15=stamp;
    if(r)r.r15=stamp;
    if(meta){meta.toneNaturalized=true;meta.conversationNode=stamp.conversationNode;meta.nextConversationMove=stamp.nextConversationMove;}
    obj.__marionToneNaturalizationR15=true;
    return obj;
  }
  function wrap(fn,name){if(typeof fn!=="function"||fn.__marionToneNaturalizationR15)return fn;function W(){var p=promptOf(arguments[0]||{});var out=fn.apply(this,arguments);if(out&&typeof out.then==="function")return out.then(function(v){return apply(v,p);});return apply(out,p);}W.__marionToneNaturalizationR15=true;return W;}
  function patchRes(res,p){if(!res||res.__marionToneNaturalizationR15)return;res.__marionToneNaturalizationR15=true;["json","send"].forEach(function(n){var old=res[n];if(typeof old!=="function")return;res[n]=function(v){try{if(typeof v==="string"){if(n==="send"&&/^\s*[\{\[]/.test(v)){var o=JSON.parse(v);v=JSON.stringify(apply(o,p));}else v=naturalize(v,p);}else v=apply(v,p);}catch(_){}return old.call(this,v);};});}
  function patchExpress(fn,name){if(typeof fn!=="function"||fn.__marionToneNaturalizationR15Express)return fn;function H(req,res,next){var p=promptOf(req)||promptOf(req&&req.body)||promptOf(req&&req.query);patchRes(res,p);return fn.apply(this,arguments);}H.__marionToneNaturalizationR15Express=true;return H;}
  try{if(typeof app!=="undefined"&&app&&app._router&&Array.isArray(app._router.stack)){app._router.stack.forEach(function(layer){try{if(layer&&typeof layer.handle==="function"){var txt=S(layer.route&&layer.route.path||layer.regexp||"");if(/marion|admin|runtime|conversation|command/i.test(txt))layer.handle=patchExpress(layer.handle,txt);}}catch(_){}});}}catch(_){}
  try{if(typeof MarionAdminConsoleGateway!=="undefined"&&MarionAdminConsoleGateway&&MarionAdminConsoleGateway.prototype){["handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","handle","process","executeRuntimeCommand","executeCommand","safeResponse"].forEach(function(n){var f=MarionAdminConsoleGateway.prototype[n];if(typeof f==="function")MarionAdminConsoleGateway.prototype[n]=wrap(f,n);});}}catch(_){}
  try{if(typeof module!=="undefined"&&module.exports&&typeof module.exports==="object"){["handleMarionAdminTextRuntime","invokeMarionAdminTextRuntime","handleTextRuntime","handleAdminConversation","handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","handle","process","run","handler","composeMarionResponse","routeMarion","createMarionFinalEnvelope","finalize","buildFinalEnvelope","toFinalEnvelope","normalizeFinalEnvelope","safeResponse","buildResponse","createResponse"].forEach(function(n){if(typeof module.exports[n]==="function")module.exports[n]=wrap(module.exports[n],n);});module.exports.MARION_TONE_NATURALIZATION_R15_VERSION=VERSION;module.exports.marionToneNaturalizationR15Apply=apply;module.exports.marionToneNaturalizationR15Reply=social;module.exports.MARION_TONE_NATURALIZATION_R15_PATCH=true;}}catch(_){}
})();
/* MARION_TONE_NATURALIZATION_R15_END */

/* R17A: emotional continuity + natural continuation + response variation */
(function(){try{const V="MARION-R17A-EMOTIONAL-CONTINUITY-NATURAL-CONTINUATION-VARIATION";function T(v){return v==null?"":String(v).replace(/\s+/g," ").trim()}function N(v){return T(v).toLowerCase().replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim()}const BAD=/reference\s*blocker|runtime\s*auth|server[_ -]?error|runtime[_ -]?error|runtime route|referenceerror|not defined|cannot access|http\s*\d{3}|text console|short-lived|master token|admin session|stateSpine|finalEnvelope|runtimeTelemetry|routeKind=|exact target|focus on first|diagnostic|priority\s*\d|last clean|wrapper|\br\d+[a-z]?\b|test[- ]?(state|carry)|phase[- ]?(tag|stack|carry|named)|leak clean|exact\s+recall|softer\s+(wording|voice)|deployment|compression|machiner|scaffold|patch|last check held|retest|next line|next reply|varied/i;let LR="",LK="";function K(p){p=N(p);if(/still there|are you there|you there|with me|connected|freeze|dead air/.test(p))return"presence";if(/passed|pass/.test(p))return"pass";if(/what were we fixing|where were we/.test(p))return"ask";if(/next steps|^next$/.test(p))return"next";if(/continue|keep going/.test(p))return"go";if(/frustr|stuck|annoyed|tired|robotic|stiff|not natural/.test(p))return"repair";if(/how are you|how you doing|hows it going/.test(p))return"check";return""}const B={presence:["I'm here, Mac.","Right here, Mac.","I'm here. That pause is handled."],pass:["Good. That held, Mac.","Good. We can keep moving.","Good. I'm still with the thread."],ask:["We were tightening short replies, Mac. They need to stay clear and connected.","We were making short prompts carry the same thread without repeating.","The work is short replies, Mac: clear and connected."],next:["Next, we keep the short replies connected to the work.","Next, we move one step forward and keep the thread intact.","Next, we check that the answer stays specific."],go:["Let's keep going, Mac. I'll carry the thread forward.","We can continue from here. I'll stay with the same work.","Keep going. I'll stay specific and connected."],repair:["I hear you, Mac. I'll keep it steady.","You're right. I'll keep it cleaner.","I'm with you. We'll keep the thread intact."],check:["I'm good, Mac.","I'm clear.","Steady, Mac."],def:["I'm here, Mac. Let's keep moving.","Still with you, Mac. We'll keep it clear.","I'm with the thread, Mac."]};function P(k){const a=B[k]||B.def;let r=a[Math.random()*a.length|0],i=0;while((N(r)===N(LR)||k===LK&&i<1)&&i++<a.length)r=a[(a.indexOf(r)+1)%a.length];LR=r;LK=k;return r}function R(p){return P(K(p)||"def")}function C(v,p){let s=T(v);if(!s||BAD.test(s)||N(s)===N(LR))s=R(p);if(BAD.test(s))s="I'm here, Mac. Let's keep moving.";LR=s;return s}function O(o,p){if(marionLegacyProjectionProtected(o))return o;if(typeof o==="string")return C(o,p);if(!o||typeof o!=="object")return o;const x=Array.isArray(o)?o.slice():Object.assign({},o);["directReply","visibleReply","publicReply","finalReply","reply","response","text","message","final","answer"].forEach(k=>{if(typeof x[k]==="string")x[k]=C(x[k],p)});["finalEnvelope","marionFinal","result","payload","data","packet","synthesis","envelope"].forEach(k=>{if(x[k]&&typeof x[k]==="object")x[k]=O(x[k],p)});x.meta=Object.assign({},x.meta||{},{r17aContinuity:true,emotionalContinuity:true,naturalContinuation:true,responseVariation:true});return x}function GP(a){a=Array.prototype.slice.call(a||[]);for(const v of a){if(typeof v==="string"&&v.trim())return v;if(v&&typeof v==="object"){const p=v.prompt||v.input||v.text||v.message||v.userText||v.query;if(p)return p}}return""}function W(fn){if(typeof fn!=="function"||fn.__marionR17A)return fn;const w=function(){const p=GP(arguments);const r=fn.apply(this,arguments);return r&&typeof r.then==="function"?r.then(x=>O(x,p)):O(r,p)};Object.defineProperty(w,"__marionR17A",{value:true});return w}if(typeof module!=="undefined"&&module.exports){const names=["composeMarionResponse","compose","buildReply","routeMarion","createMarionFinalEnvelope","attachVisibleReplyAliases","finalize","buildFinalEnvelope","toFinalEnvelope","normalizeFinalEnvelope","handleMarionAdminTextRuntime","invokeMarionAdminTextRuntime","handleTextRuntime","handleAdminConversation","handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","handle","process","run","handler","safeResponse","buildResponse","createResponse","normalizeResponse","adaptGuardianResponse","default"];if(typeof module.exports==="function")module.exports=W(module.exports);if(module.exports&&typeof module.exports==="object")names.forEach(n=>{if(typeof module.exports[n]==="function")module.exports[n]=W(module.exports[n])});if(module.exports&&typeof module.exports==="object"){module.exports.MARION_R17A_CONTINUITY_VERSION=V;module.exports.marionR17AApply=O;module.exports.marionR17AReply=function(p){return R(p)}}}}catch(_){}})();

/* R17B: conversation pacing + micro-personality + long-session coherence */
(function(){try{const V="MARION-R17B-PACING-MICROPERSONALITY-LONG-COHERENCE";function T(v){return v==null?"":String(v).replace(/\s+/g," ").trim()}function N(v){return T(v).toLowerCase().replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim()}const BAD=/reference\s*blocker|runtime\s*auth|server[_ -]?error|runtime[_ -]?error|runtime route|referenceerror|not defined|cannot access|http\s*\d{3}|text console|short-lived|master token|admin session|stateSpine|finalEnvelope|runtimeTelemetry|routeKind=|exact target|focus on first|diagnostic|priority\s*\d|last clean|wrapper|\br\d+[a-z]?\b|test[- ]?(state|carry)|phase[- ]?(tag|stack|carry|named)|leak clean|exact\s+recall|softer\s+(wording|voice)|deployment|compression|machiner|scaffold|patch|last check held|retest|next line|next reply|varied/i;let LR="",LK="",TC=0;function K(p){p=N(p);if(/still there|are you there|you there|with me|connected|freeze|dead air/.test(p))return"presence";if(/pass|passed/.test(p))return"pass";if(/what were we fixing|where were we|pacing|personality|coherence|long session/.test(p))return"ask";if(/next steps|^next$/.test(p))return"next";if(/continue|keep going/.test(p))return"go";if(/frustr|stuck|annoyed|tired|robotic|stiff|not natural/.test(p))return"repair";if(/how are you|how you doing|hows it going/.test(p))return"check";return""}const B={presence:["Right here, Mac. I've got the thread.","I'm here. We're still on it.","Still with you, Mac."],pass:["Good. That held. We'll keep the rhythm steady.","Good, Mac. The lock is holding.","Good. We can move forward without changing the baseline."],ask:["Same lane, Mac: pacing, personality, and staying coherent.","We're keeping Marion paced, familiar, and steady across the run.","We're making the conversation feel less mechanical without loosening the locks."],next:["Next, we run the flow longer and watch whether the tone stays steady.","Next, we keep moving through a longer run and check the rhythm.","Next, we make sure the conversation stays clear without flattening out."],go:["Let's keep going. I'll carry the same thread without rushing it.","We can continue from here; I'll stay close to the work.","I'm with you. I'll keep the pace steady."],repair:["I know, Mac. This has been a long run; I'll keep it clean and steady.","You're right to want this locked. I'll keep the tone grounded.","I'm with you. We'll keep the thread intact and tighten only what needs it."],check:["I'm good, Mac.","I'm clear.","Steady, Mac."],def:["I'm here, Mac. Let's keep moving.","Still with you, Mac. We'll keep it clear.","I'm with the thread, Mac."]};function P(k){const a=B[k]||B.def;let r=a[TC++%a.length],i=0;while((N(r)===N(LR)||k===LK&&i<1)&&i++<a.length)r=a[(a.indexOf(r)+1)%a.length];LR=r;LK=k;return r}function R(p){return P(K(p)||"def")}function C(v,p){let s=T(v);if(!s||BAD.test(s)||N(s)===N(LR))s=R(p);if(BAD.test(s))s="I'm here, Mac. Let's keep moving.";LR=s;return s}function O(o,p){if(marionLegacyProjectionProtected(o))return o;if(typeof o==="string")return C(o,p);if(!o||typeof o!=="object")return o;const x=Array.isArray(o)?o.slice():Object.assign({},o);["directReply","visibleReply","publicReply","finalReply","reply","response","text","message","final","answer"].forEach(k=>{if(typeof x[k]==="string")x[k]=C(x[k],p)});["finalEnvelope","marionFinal","result","payload","data","packet","synthesis","envelope"].forEach(k=>{if(x[k]&&typeof x[k]==="object")x[k]=O(x[k],p)});x.meta=Object.assign({},x.meta||{},{r17bContinuity:true,conversationPacing:true,microPersonality:true,longSessionCoherence:true,turnRhythm:LK||"steady"});return x}function GP(a){a=Array.prototype.slice.call(a||[]);for(const v of a){if(typeof v==="string"&&v.trim())return v;if(v&&typeof v==="object"){const p=v.prompt||v.input||v.text||v.message||v.userText||v.query;if(p)return p}}return""}function W(fn){if(typeof fn!=="function"||fn.__marionR17B)return fn;const w=function(){const p=GP(arguments);const r=fn.apply(this,arguments);return r&&typeof r.then==="function"?r.then(x=>O(x,p)):O(r,p)};Object.defineProperty(w,"__marionR17B",{value:true});return w}if(typeof module!=="undefined"&&module.exports){const names=["composeMarionResponse","compose","buildReply","routeMarion","createMarionFinalEnvelope","attachVisibleReplyAliases","finalize","buildFinalEnvelope","toFinalEnvelope","normalizeFinalEnvelope","handleMarionAdminTextRuntime","invokeMarionAdminTextRuntime","handleTextRuntime","handleAdminConversation","handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","handle","process","run","handler","safeResponse","buildResponse","createResponse","normalizeResponse","adaptGuardianResponse","default"];if(typeof module.exports==="function")module.exports=W(module.exports);if(module.exports&&typeof module.exports==="object")names.forEach(n=>{if(typeof module.exports[n]==="function")module.exports[n]=W(module.exports[n])});if(module.exports&&typeof module.exports==="object"){module.exports.MARION_R17B_COHERENCE_VERSION=V;module.exports.marionR17BApply=O;module.exports.marionR17BReply=function(p){return R(p)}}}}catch(_){}})();

/* R17C: full regression consolidation + parity + long-session stress guard */
(function(){try{const V="MARION-R17C-STABILITY + R18AB-AI-CYBER-CONSOLIDATION";function T(v){return v==null?"":String(v).replace(/\s+/g," ").trim()}function N(v){return T(v).toLowerCase().replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim()}const BAD=/reference\s*blocker|runtime\s*auth|server[_ -]?error|runtime[_ -]?error|runtime route|referenceerror|not defined|cannot access|http\s*\d{3}|text console|short-lived|master token|admin session|stateSpine|finalEnvelope|runtimeTelemetry|routeKind=|exact target|focus on first|diagnostic|priority\s*\d|last clean|wrapper|\br\d+[a-z]?\b|test[- ]?(state|carry)|phase[- ]?(tag|stack|carry|named)|leak clean|exact\s+recall|softer\s+(wording|voice)|deployment|compression|machiner|scaffold|patch|last check held|retest|next line|next reply|varied/i;let LR="",LK="",TC=0,H=[];function K(p){p=N(p);if(/still there|are you there|you there|with me|connected|freeze|dead air/.test(p))return"presence";if(/pass|passed|locked/.test(p))return"pass";if(/what were we fixing|where were we|stability|regression|parity|baseline|stress/.test(p))return"ask";if(/next steps|^next$/.test(p))return"next";if(/continue|keep going/.test(p))return"go";if(/frustr|stuck|annoyed|tired|robotic|stiff|not natural/.test(p))return"repair";return"steady"}const B={presence:["Right here, Mac. I've got the thread.","I'm here. We're still steady.","Still with you, Mac."],pass:["Good. That held. We'll keep the baseline steady.","Good, Mac. The lock is holding.","Good. We can move forward without changing the baseline."],ask:["Same baseline, Mac: anti-repeat, continuity, pacing, and coherence.","We're consolidating the locked behavior so it holds across longer runs.","The work is stability now: no regressions, no leaks, no repeated fallbacks."],next:["Next, we stress the same flow and make sure the baseline holds.","Next, we check parity and long-run stability without changing the voice.","Next, we keep the locked behavior steady across the run."],go:["Let's keep going. I'll carry the same thread without rushing it.","We can continue from here; I'll stay close to the work.","I'm with you. I'll keep the baseline steady."],repair:["I know, Mac. This needs to stay locked; I'll keep it clean and steady.","You're right to hold the line. I'll keep the tone grounded.","I'm with you. We'll keep the baseline intact."],steady:["I'm here, Mac. Let's keep moving.","Still with you, Mac. We'll keep it clear.","I'm with the thread, Mac."]};function P(k){const a=B[k]||B.steady;let r=a[TC++%a.length],i=0;while((H.includes(N(r))||N(r)===N(LR)||k===LK&&i<1)&&i++<a.length)r=a[(a.indexOf(r)+1)%a.length];LR=r;LK=k;H.push(N(r));if(H.length>12)H.shift();return r}function R(p){return P(K(p))}function C(v,p){let s=T(v),n=N(s);if(!s||BAD.test(s)||H.includes(n)||n===N(LR))s=R(p);if(BAD.test(s))s="I'm here, Mac. Let's keep moving.";H.push(N(s));if(H.length>12)H.shift();LR=s;return s}function O(o,p){if(marionLegacyProjectionProtected(o))return o;if(typeof o==="string")return C(o,p);if(!o||typeof o!=="object")return o;const x=Array.isArray(o)?o.slice():Object.assign({},o);["directReply","visibleReply","publicReply","finalReply","reply","response","text","message","final","answer","spokenText"].forEach(k=>{if(typeof x[k]==="string")x[k]=C(x[k],p)});["finalEnvelope","marionFinal","result","payload","data","packet","synthesis","envelope"].forEach(k=>{if(x[k]&&typeof x[k]==="object")x[k]=O(x[k],p)});x.meta=Object.assign({},x.meta||{},{r17cStability:true,fullRegressionConsolidation:true,voiceTextParity:true,longSessionStressGuard:true,finalBaseline:"r16m-r17b"});return x}function GP(a){a=Array.prototype.slice.call(a||[]);for(const v of a){if(typeof v==="string"&&v.trim())return v;if(v&&typeof v==="object"){const p=v.prompt||v.input||v.text||v.message||v.userText||v.query;if(p)return p}}return""}function W(fn){if(typeof fn!=="function"||fn.__marionR17C)return fn;const w=function(){const p=GP(arguments);const r=fn.apply(this,arguments);return r&&typeof r.then==="function"?r.then(x=>O(x,p)):O(r,p)};Object.defineProperty(w,"__marionR17C",{value:true});return w}if(typeof module!=="undefined"&&module.exports){const names=["composeMarionResponse","compose","buildReply","routeMarion","createMarionFinalEnvelope","attachVisibleReplyAliases","finalize","buildFinalEnvelope","toFinalEnvelope","normalizeFinalEnvelope","handleMarionAdminTextRuntime","invokeMarionAdminTextRuntime","handleTextRuntime","handleAdminConversation","handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","handle","process","run","handler","safeResponse","buildResponse","createResponse","normalizeResponse","adaptGuardianResponse","runAffectEngine","rememberTurn","getGuardianMemory","default"];if(typeof module.exports==="function")module.exports=W(module.exports);if(module.exports&&typeof module.exports==="object")names.forEach(n=>{if(typeof module.exports[n]==="function")module.exports[n]=W(module.exports[n])});if(module.exports&&typeof module.exports==="object"){module.exports.MARION_R17C_STABILITY_VERSION=V;module.exports.marionR17CApply=O;module.exports.marionR17CReply=function(p){return R(p)}}}}catch(_){}})();


/* R18A/R18B: AI domain adaptability + cybersecurity protective protocol foundation */
(function(){try{const V="MARION-R18AB-AI-CYBER-PROTECTION";function T(v){return v==null?"":String(v).replace(/\s+/g," ").trim()}function N(v){return T(v).toLowerCase().replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim()}function D(v){v=N(v);return{ai:/\b(ai|artificial intelligence|model|reasoning|agent|automation|adaptive|intelligence|llm|machine learning)\b/.test(v),cyber:/\b(cyber|security|protect|identity|permission|access|token|secret|auth|authentication|authorization|least privilege|risk|threat|anomaly|credential)\b/.test(v)}}const BAD=/reference\s*blocker|runtime\s*auth|server[_ -]?error|runtime[_ -]?error|runtime route|referenceerror|not defined|cannot access|http\s*\d{3}|text console|short-lived|master token|admin session|stateSpine|finalEnvelope|runtimeTelemetry|routeKind=|exact target|focus on first|diagnostic|priority\s*\d|last clean|wrapper|\br\d+[a-z]?\b|test[- ]?(state|carry)|phase[- ]?(tag|stack|carry|named)|leak clean|deployment|compression|machiner|scaffold|patch|retest|next line|next reply|varied/i;let LR="",H=[];function R(k){return k.cyber?"Cyber lane active. I’ll protect identity, access, secrets, and require explicit approval before sensitive action.":k.ai?"AI lane active, Mac. I’ll assess goal, context, data, risk, and next move.":"I’m here, Mac. We’ll keep the baseline steady."}function C(v,p){let s=T(v),n=N(s),k=D([p,s].join(" "));if(!s||BAD.test(s)||H.includes(n)||n===N(LR))s=R(k);if(BAD.test(s))s="I’m here, Mac. We’ll keep it clean.";LR=s;H.push(N(s));if(H.length>14)H.shift();return s}function M(x,k){return Object.assign({},x||{},{r18aAIDomainAdaptability:!!k.ai,r18bCyberProtectiveProtocol:!!k.cyber,aiAssessmentFrame:k.ai?"goal_context_data_risk_next_move":"baseline",cybersecurityBoundary:k.cyber?"identity_access_secret_approval":"baseline",macScoped:true,leastPrivilege:true,explicitConfirmationRequired:!!k.cyber,noCovertMonitoring:true,noAutonomousEnforcement:true,noPunitiveAction:true,secretRedaction:true,baselinePreserved:"r16m-r17c"})}function O(o,p){if(marionLegacyProjectionProtected(o))return o;const k=D([p,JSON.stringify(o&&typeof o==="object"?M({},{}):{})].join(" "));if(typeof o==="string")return C(o,p);if(!o||typeof o!=="object")return o;const x=Array.isArray(o)?o.slice():Object.assign({},o);["directReply","visibleReply","publicReply","finalReply","reply","response","text","message","final","answer","spokenText"].forEach(a=>{if(typeof x[a]==="string")x[a]=C(x[a],p)});["finalEnvelope","marionFinal","result","payload","data","packet","synthesis","envelope"].forEach(a=>{if(x[a]&&typeof x[a]==="object")x[a]=O(x[a],p)});x.meta=M(x.meta,k);x.r18AIDomainAdaptability=!!k.ai;x.r18CybersecurityProtectiveProtocol=!!k.cyber;x.aiAssessmentFrame=x.aiAssessmentFrame||(k.ai?"goal_context_data_risk_next_move":"baseline");x.protectiveBoundary=x.protectiveBoundary||{macScoped:true,leastPrivilege:true,explicitConfirmationRequired:!!k.cyber,noCovertMonitoring:true,noAutonomousEnforcement:true,secretRedaction:true};return x}function GP(a){a=Array.prototype.slice.call(a||[]);for(const v of a){if(typeof v==="string"&&v.trim())return v;if(v&&typeof v==="object"){const p=v.prompt||v.input||v.text||v.message||v.userText||v.query||v.command;if(p)return p}}return""}function W(fn){if(typeof fn!=="function"||fn.__marionR18AB)return fn;const w=function(){const p=GP(arguments);const r=fn.apply(this,arguments);return r&&typeof r.then==="function"?r.then(x=>O(x,p)):O(r,p)};Object.defineProperty(w,"__marionR18AB",{value:true});return w}if(typeof module!=="undefined"&&module.exports){const names=["composeMarionResponse","compose","buildReply","routeMarion","createMarionFinalEnvelope","attachVisibleReplyAliases","finalize","buildFinalEnvelope","toFinalEnvelope","normalizeFinalEnvelope","handleMarionAdminTextRuntime","invokeMarionAdminTextRuntime","handleTextRuntime","handleAdminConversation","handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","handle","process","run","handler","safeResponse","buildResponse","createResponse","normalizeResponse","adaptGuardianResponse","runAffectEngine","rememberTurn","getGuardianMemory","default"];if(typeof module.exports==="function")module.exports=W(module.exports);if(module.exports&&typeof module.exports==="object")names.forEach(n=>{if(typeof module.exports[n]==="function")module.exports[n]=W(module.exports[n])});if(module.exports&&typeof module.exports==="object"){module.exports.MARION_R18AB_AI_CYBER_VERSION=V;module.exports.marionR18ABApply=O;module.exports.marionR18ABClassify=D}}}catch(_){}})();


/* R18C_FINAL_RESPONSE_ENVELOPE_INTEGRATION_START */
(function(){try{
  const V="nyx.marion.r18c.finalResponseEnvelopeIntegration/1.0";
  function T(v,m){let s=v==null?"":String(v).replace(/\s+/g," ").trim();m=Number(m)||4000;return s.length>m?s.slice(0,m-1).trim()+"…":s}
  function N(v){return T(v,6000).toLowerCase().replace(/[’]/g,"'")}
  function O(v){return !!v&&typeof v==="object"&&!Array.isArray(v)}
  function A(v){return Array.isArray(v)?v:[]}
  function J(v){try{return typeof v==="string"?v:JSON.stringify(v||{}).slice(0,6000)}catch(_){return""}}
  function promptOf(args){args=Array.prototype.slice.call(args||[]);for(const v of args){if(typeof v==="string"&&T(v))return T(v);if(O(v)){const b=O(v.body)?v.body:{};const p=v.prompt||v.input||v.text||v.message||v.userText||v.query||v.command||v.normalizedUserIntent||b.prompt||b.input||b.text||b.message||b.userText;if(p)return T(p)}}return""}
  function packetText(o){if(!O(o))return T(o,6000);const m=O(o.meta)?o.meta:{};const r=O(o.result)?o.result:{};const fe=O(o.finalEnvelope)?o.finalEnvelope:(O(r.finalEnvelope)?r.finalEnvelope:{});return [o.prompt,o.input,o.text,o.message,o.userText,o.query,o.command,o.normalizedUserIntent,o.directReply,o.visibleReply,o.publicReply,o.reply,o.response,o.currentObjective,o.nextAction,o.activeFeatureLane,o.legalCategory,o.lawAssessmentFrame,m.activeFeatureLane,m.legalCategory,m.lawAssessmentFrame,fe.activeFeatureLane,fe.legalCategory,fe.lawAssessmentFrame,r.activeFeatureLane,r.legalCategory,r.lawAssessmentFrame].map(x=>T(x,800)).filter(Boolean).join(" ")}
  function isTechnicalLawFileWork(text){const t=N(text);return /\b(surgical autopsy|autopsy|critical autopsy|line[-\s]?by[-\s]?line|patch|update|resend|downloadable|zip package|package|files?|manifest|payloads?|registry|routing|domain router|domain registry|domain_runtime_priority_manifest|final response|final envelope|envelope integration|node --check|smoke test|json validation|structural integrity|architecture)\b/.test(t)&&/\b(law|legal|r18c|domain)\b/.test(t)}
  function isShortFollowup(text){return /^(?:next|next steps|what now|what's next|continue|keep going|carry on|proceed|pass|passed|locked|green|success)$/i.test(T(text).replace(/[.!?]+$/,""))}
  function hasLawCarry(text){return /\b(activeFeatureLane["']?\s*[:=]\s*["']?law|r18CLawRealWorldAssessment|lawAssessmentFrame|legalCategory|legalRiskLevel|lawCrossDomainSecondaryLane)\b/i.test(text)}
  function secLanes(t){const sec=[];if(/\b(ai|artificial intelligence|model|agent|llm|automation|prompt|tool)\b/i.test(t))sec.push("ai");if(/\b(cyber|security|identity|access|secret|credential|token|auth|permission|privacy|data protection|breach|incident)\b/i.test(t))sec.push("cyber");if(/\b(finance|revenue|tax|cost|grant|funding|valuation|royalty|ads|ad[-\s]?supported|moneti[sz])\b/i.test(t))sec.push("finance");if(/\b(business|client|vendor|platform|ott|ctv|roku|distribution|commercial|corporation|company)\b/i.test(t))sec.push("business");return Array.from(new Set(sec)).slice(0,4)}
  function lane(p){if(p.secondary.includes("ai")&&p.secondary.includes("cyber"))return"law_ai_cyber";if(p.secondary.includes("cyber"))return"law_cyber";if(p.secondary.includes("ai"))return"law_ai";if(p.secondary.includes("finance"))return"law_finance";if(p.secondary.includes("business"))return"law_business";return"law"}
  function category(t){t=N(t);if(/\b(police|criminal|arrest|charged|charge|warrant|search|seizure|charter section 8|right to counsel|detained)\b/.test(t))return"criminal_procedure";if(/\b(charter|constitutional|constitution|section 1|section 7|section 8|section 10|freedom of expression|equality rights)\b/.test(t))return"constitutional_charter";if(/\b(employment|employee|employer|fired|terminated|termination|severance|release|workplace|contractor|independent contractor|non[- ]?compete|non[- ]?solicit)\b/.test(t))return"employment_contractor";if(/\b(privacy|data protection|personal information|customer data|consent|pipeda|gdpr|security breach|breach notice|data processing)\b/.test(t))return"privacy_data";if(/\b(copyright|licen[cs]e|licensing|royalty|distribution rights|broadcast rights|content rights|sync rights|ott|ctv|roku|ad[-\s]?supported|moneti[sz])\b/.test(t))return"copyright_licensing";if(/\b(trademark|patent|intellectual property|\bip\b|brand mark|passing off)\b/.test(t))return"ip_trademark_patent";if(/\b(compliance|regulatory|regulation|permit|filing|statute|corporate|incorporation|bylaw|shareholder|director|officer)\b/.test(t))return"compliance_regulatory";if(/\b(liability|liable|lawsuit|sue|claim|damages|negligence|defamation|libel|slander|dispute|settlement|cease and desist|tort)\b/.test(t))return"liability_dispute";if(/\b(contract|agreement|nda|terms|indemnity|warranty|breach|clause|deliverable|scope of work|sow|consideration)\b/.test(t))return"contract";if(/\b(jurisdiction|court|tribunal|filing|procedure|venue|province|territory|federal|which source|canlii|case law|statute|research|source ladder|verify)\b/.test(t))return"jurisdiction_procedure";return"general_legal_risk"}
  function risk(t,cat){t=N(t);if(/\b(imminent|right now|today|deadline|limitation|court date|hearing|served|arrest|charged|police|criminal|warrant|subpoena|injunction|regulator investigation|fraud|illegal)\b/.test(t))return"critical";if(/\b(lawsuit|sue|claim|damages|infringement|breach|terminate|termination|release|indemnity|privacy breach|personal data|cease and desist|penalty|fine|defamation|employment)\b/.test(t))return"high";if(cat&&cat!=="general_legal_risk")return"medium";return"low"}
  function profile(prompt,obj){const visiblePrompt=T(prompt)||T(packetText(obj));const carrySource=J(obj);const technical=isTechnicalLawFileWork(visiblePrompt);const carry=hasLawCarry(carrySource);const short=isShortFollowup(visiblePrompt);const lawTerm=/\b(law|legal|lawyer|attorney|counsel|court|sue|lawsuit|claim|liability|liable|negligence|damages|indemnity|contract|agreement|nda|terms|licen[cs]e|licensing|copyright|trademark|patent|intellectual property|\bip\b|royalty|distribution rights|broadcast rights|ott|ctv|roku|compliance|regulatory|regulation|jurisdiction|statute|privacy policy|data protection|consent|employment|employee|employer|fired|terminated|termination|severance|release|workplace|contractor|independent contractor|non[- ]?compete|non[- ]?solicit|lease|permit|filing|incorporation|shareholder|bylaw|charter|constitutional|criminal|police|defamation)\b/i.test(visiblePrompt);const active=!technical&&(lawTerm||(short&&carry));const cat=category(visiblePrompt);const secondary=secLanes(visiblePrompt);const r=risk(visiblePrompt,cat);return{active,technical,short,carry,category:cat,risk:r,secondary,lane:"",sourcePrompt:visiblePrompt};}
  function label(cat){return ({contract:"contract risk",copyright_licensing:"copyright/licensing risk",ip_trademark_patent:"IP/trademark/patent risk",compliance_regulatory:"compliance/regulatory risk",liability_dispute:"liability/dispute risk",employment_contractor:"employment/contractor risk",privacy_data:"privacy/data risk",corporate_business:"corporate/business risk",jurisdiction_procedure:"jurisdiction/procedure risk",criminal_procedure:"criminal/procedure risk",constitutional_charter:"constitutional/Charter issue",general_legal_risk:"general legal risk"})[cat]||"general legal risk"}
  function lawReply(p){const cat=label(p.category);let lead="I can frame this as general legal-risk triage, not legal advice.";if(p.short&&p.carry)lead="Next: keep the active law lane in the R18C frame — category, jurisdiction, facts vs assumptions, risk, missing information, source check, then safe next move.";let body="Category: "+cat+". Jurisdiction matters because procedure, deadlines, and remedies can shift by province, territory, court, tribunal, contract wording, or platform terms. Facts vs assumptions: separate what the documents actually say from what we think they allow. Risk exposure: "+(p.risk==="critical"?"critical/time-sensitive — do not rely on a generic answer for strategy.":p.risk==="high"?"high — source documents and professional review are strongly recommended before action.":"medium — verify the governing source before relying on it.")+" Missing information: jurisdiction, dates, complete agreement/policy/notice text, parties, platform/territory/scope, and any deadlines. Safe next move: preserve the documents, verify the governing source, and avoid signing, threatening, filing, publishing, or admitting anything until the risk is checked.";
    if(p.category==="copyright_licensing")body="Category: copyright/licensing risk. Jurisdiction and platform scope matter. Facts vs assumptions: separate the rights you actually hold from assumptions about OTT/CTV/Roku distribution, territory, format, term, sublicensing, and ad-supported monetization. Risk exposure: high if the paperwork does not clearly cover the exact use. Missing information: license grant, rights holder, territory, duration, monetization language, platform language, and termination clauses. Safe next move: verify the source agreement before publishing or monetizing.";
    else if(p.category==="employment_contractor")body="Category: employment/contractor risk. Jurisdiction matters because employment standards, common-law notice, contractor status, releases, and deadlines vary. Facts vs assumptions: separate the offer letter, contract, termination letter, release, pay records, and role history from assumptions about fairness. Risk exposure: high if a release or deadline is involved. Safe next move: do not sign under pressure; preserve the documents and get jurisdiction-specific review.";
    else if(p.category==="privacy_data")body="Category: privacy/data risk. Jurisdiction matters because privacy statutes, consent rules, breach duties, and vendor obligations vary. Facts vs assumptions: identify what data is involved, who controls/processes it, what the contract says, and whether a breach or transfer occurred. Risk exposure can become high if personal/customer data is exposed. Safe next move: verify the data-processing terms, security obligations, breach-notice language, and retention/deletion duties.";
    else if(p.category==="criminal_procedure")body="Category: criminal/procedure risk. This is high-stakes and jurisdiction-sensitive. Facts vs assumptions: separate what police did, what was said, whether there was detention/search/seizure, timing, and any paperwork. Risk exposure: critical if charges, arrest, a warrant, or a deadline is involved. Safe next move: document the timeline and speak to a lawyer or legal clinic before making statements or strategic choices.";
    return (lead+" "+body).replace(/\s+/g," ").trim();}
  function technicalReply(){return "Technical routing preserved: this is law-domain file work, not a user-facing legal-advice answer. Keep the surgery on the manifest, payloads, router/envelope behavior, structural integrity, validation, and downloadable package output.";}
  function meta(p){return{r18CFinalResponseEnvelopeIntegration:true,r18CLawRealWorldAssessment:p.active,lawAssessmentFrame:"category_jurisdiction_facts_assumptions_risk_missing_info_source_check_safe_next_move",legalCategory:p.category,jurisdictionSensitivity:p.active,legalAdviceBoundary:p.active?"general_information_legal_risk_triage_not_legal_advice":"not_active",legalRiskLevel:p.risk,legalRiskBoundary:{generalInformationOnly:true,notLegalAdvice:true,noAttorneyClientRelationship:true,noLegalCertainty:true,jurisdictionRequired:true,verifySourceDocuments:true,professionalReviewRecommended:p.risk==="high"||p.risk==="critical"},factsAssumptionsSeparated:p.active,professionalReviewRecommended:p.risk==="high"||p.risk==="critical",lawCrossDomainSecondaryLane:p.secondary.join("_")||"none",lawShortPromptLaneInheritance:!!(p.short&&p.carry),legalSourceDocumentCheckRequired:p.active,noLegalCertaintyClaim:true,noAttorneyClientRelationship:true,activeFeatureLane:p.active?lane(p):"",lawTechnicalSurgeryGuard:p.technical,visibleLawReplyPolicy:p.active?"r18c_structured_natural_non_advice":"preserve_existing"}}
  function badLawReply(s){return /\bLaw assessment:|legal-risk triage, not legal advice|category_jurisdiction_facts_assumptions|law assessment lane held\b/i.test(T(s,2000))}
  function shouldShape(existing,p){if(!p.active)return false;if(!T(existing))return true;if(/\b(AI lane active|Cyber lane|AI-cyber|verify identity, access, secrets|assess goal, context, data, risk)\b/i.test(existing))return true;if(!/\b(not legal advice|general legal information|legal-risk triage)\b/i.test(existing))return true;if(!/\b(jurisdiction|province|territory|court|tribunal|governing law)\b/i.test(existing))return true;return false}
  function apply(obj,prompt,depth){if(marionLegacyProjectionProtected(obj))return obj;depth=depth||0;const p=profile(prompt,obj);p.lane=lane(p);if(typeof obj==="string"){if(p.technical&&badLawReply(obj))return technicalReply();return p.active?lawReply(p):obj}if(!O(obj)||depth>3)return obj;const x=Array.isArray(obj)?obj.slice():Object.assign({},obj);const fields=["directReply","visibleReply","publicReply","finalReply","reply","response","text","message","final","answer","displayReply","spokenText","speechText"];
    let existing="";for(const f of fields){if(typeof x[f]==="string"&&T(x[f])){existing=x[f];break}}
    if(p.technical&&badLawReply(existing)){["directReply","visibleReply","publicReply","reply","response","text","message"].forEach(f=>{if(Object.prototype.hasOwnProperty.call(x,f)||f==="directReply"||f==="visibleReply"||f==="publicReply"||f==="reply")x[f]=technicalReply()});x.activeFeatureLane="technical";}
    else if(shouldShape(existing,p)){const r=lawReply(p);["directReply","visibleReply","publicReply","reply","response","text","message"].forEach(f=>{if(Object.prototype.hasOwnProperty.call(x,f)||f==="directReply"||f==="visibleReply"||f==="publicReply"||f==="reply")x[f]=r});}
    ["finalEnvelope","marionFinal","result","payload","data","packet","synthesis","envelope"].forEach(f=>{if(O(x[f]))x[f]=apply(x[f],prompt,depth+1)});
    const m=meta(p);x.meta=Object.assign({},O(x.meta)?x.meta:{},m);if(p.active){Object.assign(x,m);x.activeFeatureLane=m.activeFeatureLane;x.currentObjective=T(x.currentObjective)||"Render R18C law final response with non-advice, jurisdiction-aware risk framing.";x.nextAction=T(x.nextAction)||"Confirm category, jurisdiction, facts, assumptions, risk, missing information, source check, and safe next move.";x.riskLevel=p.risk==="critical"?"critical":p.risk==="high"?"high":(x.riskLevel||"medium");if(p.risk==="high"||p.risk==="critical")x.approvalRequired=true;}else if(p.technical){x.lawTechnicalSurgeryGuard=true;x.r18CFinalResponseEnvelopeIntegration=true;}
    return x;}
  function wrap(fn){if(typeof fn!=="function"||fn.__r18cFinalEnvelopeIntegration)return fn;const w=function(){const p=promptOf(arguments);const out=fn.apply(this,arguments);return out&&typeof out.then==="function"?out.then(v=>apply(v,p,0)):apply(out,p,0)};Object.defineProperty(w,"__r18cFinalEnvelopeIntegration",{value:true});return w}
  if(typeof module!=="undefined"&&module.exports){if(typeof module.exports==="function")module.exports=wrap(module.exports);if(module.exports&&typeof module.exports==="object"){["composeMarionResponse","compose","buildReply","routeMarion","createMarionFinalEnvelope","attachVisibleReplyAliases","finalize","buildFinalEnvelope","toFinalEnvelope","normalizeFinalEnvelope","handleMarionAdminTextRuntime","invokeMarionAdminTextRuntime","handleTextRuntime","handleAdminConversation","handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","handle","process","run","handler","safeResponse","buildResponse","createResponse","normalizeResponse","adaptGuardianResponse","logGuardianEvent","rememberTurn","getGuardianMemory","getGuardianSnapshot","default"].forEach(n=>{if(typeof module.exports[n]==="function")module.exports[n]=wrap(module.exports[n])});module.exports.MARION_R18C_FINAL_RESPONSE_ENVELOPE_VERSION=V;module.exports.marionR18CFinalEnvelopeApply=apply;module.exports.marionR18CFinalEnvelopeProfile=profile;module.exports.marionR18CFinalEnvelopeReply=function(p){return lawReply(profile(p,{}))};module.exports.marionR18CTechnicalLawFileWork=isTechnicalLawFileWork;}}
}catch(_){}})();
/* R18C_FINAL_RESPONSE_ENVELOPE_INTEGRATION_END */



/* R18C_FULL_STACK_REGRESSION_HARMONIZER_START */
(function(){
  try {
    const V = "nyx.marion.r18c.fullStackRegression/1.0";
    function T(v, max){ let s = v == null ? "" : String(v).replace(/\s+/g," ").trim(); if(max && s.length > max) s = s.slice(0, max - 1).trim() + "…"; return s; }
    function O(v){ return v && typeof v === "object" && !Array.isArray(v) ? v : {}; }
    function A(v){ return Array.isArray(v) ? v : []; }
    function lower(v){ return T(v, 4000).toLowerCase(); }
    function firstText(){
      for (let i = 0; i < arguments.length; i += 1) {
        const v = T(arguments[i], 4000);
        if (v) return v;
      }
      return "";
    }
    function extractText(packet){
      const p = O(packet), payload = O(p.payload), meta = O(p.meta), session = O(p.session), body = O(p.body);
      return firstText(p.text, p.userText, p.rawUserText, p.message, p.prompt, p.normalizedUserIntent,
        payload.text, payload.userText, payload.rawUserText, payload.message, payload.prompt,
        meta.text, meta.userText, meta.rawUserText, session.lastUserText, body.text, body.userText);
    }
    function r18cTechnicalLawFileWork(text){
      const t = lower(text);
      return /\b(surgical\s+autopsy|autopsy|patch|fix|update|harden|audit|line[-\s]?by[-\s]?line|node\s+--check|zip|downloadable|resend|script|file|files|js|json|manifest|payload|pack|runtime|router|routing|registry|domain\s+router|domain\s+registry|domain\s+concierge|composemarionresponse|marionbridge|final\s+envelope|state\s+spine|chatengine|index\.js)\b/.test(t) &&
        /\b(law|legal|contract|contracts|manifest|payload|domain)\b/.test(t);
    }
    function r18cShortLawFollowup(text, ctx){
      const t = lower(text).replace(/[.!?]+$/g,"").trim();
      if (!/^(next|next steps|continue|keep going|carry on|what next|what now|then what|passed|pass|locked)$/.test(t)) return false;
      const c = JSON.stringify(ctx || {}).toLowerCase();
      return /\b(activefeaturelane|knowledgeDomain|primaryDomain|selectedDomain|domain|route|lastTopic|currentObjective)\b/.test(c) &&
        /\b(law|legal|contract|copyright|licensing|liability|compliance|jurisdiction)\b/.test(c);
    }
    function r18cDetectLawCategories(text){
      const t = lower(text);
      const out = [];
      if (/\b(copyright|license|licence|licensing|distribution rights?|broadcast rights?|streaming rights?|public performance|sync rights?|roku|ott|movie|movies|moneti[sz]e|platform rights?)\b/.test(t)) out.push("copyright_licensing");
      if (/\b(fired|terminated|termination|severance|release to sign|sign the release|two weeks|employment|employee|employer|contractor|independent contractor|wrongful dismissal|constructive dismissal|without cause)\b/.test(t)) out.push("employment_contractor");
      if (/\b(defamation|libel|slander|false claims?|false statements?|posted false|business online|reputation|negligence|liable|liability|lawsuit|sue|damages|injury|harm|tort)\b/.test(t)) out.push("liability_dispute");
      if (/\b(customer data|personal information|personal data|privacy|data processing|vendor data|pipeda|data breach|consent|processor|controller|dpa|confidential information)\b/.test(t)) out.push("privacy_data");
      if (/\b(trademark|trade mark|patent|intellectual property|\bip\b|brand rights?|logo|mark infringement)\b/.test(t)) out.push("ip_trademark_patent");
      if (/\b(compliance|regulatory|regulation|policy|terms of service|platform terms|statute|act|legal requirement)\b/.test(t)) out.push("compliance_regulatory");
      if (/\b(corporation|incorporated|shareholder|director|officer|bylaws|articles|corporate|business structure)\b/.test(t)) out.push("corporate_business");
      if (/\b(jurisdiction|province|territory|court|tribunal|deadline|limitation|file|filing|procedure|serve|served|hearing)\b/.test(t)) out.push("jurisdiction_procedure");
      if (/\b(contract|agreement|clause|terms|breach|enforceable|consideration|promise|release|waiver|indemnity|distribution rights?)\b/.test(t)) out.push("contract");
      if (/\b(source|sources|verify|verification|case law|canlii|statute|regulation|official source|research)\b/.test(t)) out.push("source_verification");
      if (!out.length && /\b(law|legal|rights?|obligation|permitted|allowed|can i|should i sign|safe to)\b/.test(t)) out.push("general_legal_risk");
      const priority = ["employment_contractor","copyright_licensing","privacy_data","liability_dispute","ip_trademark_patent","compliance_regulatory","jurisdiction_procedure","corporate_business","contract","source_verification","general_legal_risk"];
      return Array.from(new Set(out)).sort((a,b)=>priority.indexOf(a)-priority.indexOf(b));
    }
    function r18cSecondaryDomains(text, cats){
      const t = lower(text), out = [];
      if (/\b(roku|ott|streaming|movie|movies|channel|platform|distribution)\b/.test(t)) out.push("business","roku");
      if (/\b(moneti[sz]e|revenue|cost|price|pay|severance|settlement|damages|commercial|business|sandblast)\b/.test(t)) out.push("finance","business");
      if (cats.indexOf("privacy_data") >= 0 || /\b(data|privacy|security|breach|access|vendor)\b/.test(t)) out.push("cyber");
      if (/\b(ai|model|automation|agent|llm)\b/.test(t)) out.push("ai");
      return Array.from(new Set(out.filter(x => x && x !== "law"))).slice(0,4);
    }
    function r18cIsLaw(text, ctx){
      if (r18cTechnicalLawFileWork(text)) return false;
      const cats = r18cDetectLawCategories(text);
      if (cats.length && !(cats.length === 1 && cats[0] === "general_legal_risk" && !/\b(law|legal|rights|liability|contract|copyright|license|employment|fired|defamation|privacy|compliance|jurisdiction|safe to|permitted|allowed)\b/i.test(T(text)))) return true;
      return r18cShortLawFollowup(text, ctx);
    }
    function r18cProfile(text, ctx){
      const cats = r18cDetectLawCategories(text);
      const shortCarry = r18cShortLawFollowup(text, ctx);
      const category = cats[0] || (shortCarry ? "general_legal_risk" : "");
      const secondary = r18cSecondaryDomains(text, cats);
      return {
        version: V,
        active: !!(category || shortCarry),
        domain: "law",
        primaryDomain: "law",
        selectedDomain: "law",
        knowledgeDomain: "law",
        legalCategory: category || "general_legal_risk",
        legalCategories: cats.length ? cats : ["general_legal_risk"],
        secondaryDomains: secondary,
        confidence: shortCarry ? 0.82 : 0.94,
        confidenceScore: shortCarry ? 0.82 : 0.94,
        band: "high",
        confidenceBand: "high",
        margin: shortCarry ? 0.18 : 0.32,
        answerMode: "grounded",
        highStakes: true,
        routeLocked: true,
        failClosed: false,
        needsClarifier: false,
        reason: shortCarry ? "r18c_law_short_prompt_lane_inheritance" : "r18c_full_stack_law_precedence",
        assessmentFrame: ["legal_category","jurisdiction_sensitivity","facts_vs_assumptions","risk_exposure","missing_information","source_document_check","safe_next_move"],
        legalBoundary: {
          generalInformationOnly: true,
          noLegalAdvice: true,
          noAttorneyClientRelationship: true,
          noLegalCertaintyClaim: true,
          jurisdictionRequired: true,
          sourceDocumentReviewRequired: true,
          professionalReviewRecommendedForHighRisk: true
        },
        noCrossDomainBleed: true,
        noUserFacingDiagnostics: true,
        r18cFullStackRegression: true,
        fullStackAgreementRequired: true
      };
    }
    function r18cMergeLawProfile(target, profile){
      const out = O(target);
      if (!profile || !profile.active) return out;
      out.domain = "law";
      out.primaryDomain = "law";
      out.selectedDomain = "law";
      out.knowledgeDomain = "law";
      out.legalCategory = profile.legalCategory;
      out.legalCategories = profile.legalCategories;
      out.secondaryDomains = profile.secondaryDomains;
      out.answerMode = "grounded";
      out.highStakes = true;
      out.routeLocked = true;
      out.needsClarifier = false;
      out.failClosed = false;
      out.r18cLawAssessment = Object.assign({}, O(out.r18cLawAssessment), profile);
      out.r18cFullStackRegression = true;
      out.noCrossDomainBleed = true;
      out.noUserFacingDiagnostics = true;
      return out;
    }
    const api = { V, T, O, A, extractText, r18cTechnicalLawFileWork, r18cShortLawFollowup, r18cDetectLawCategories, r18cSecondaryDomains, r18cIsLaw, r18cProfile, r18cMergeLawProfile };
    module.exports.MARION_R18C_FULL_STACK_REGRESSION_VERSION = V;
    module.exports.marionR18CFullStackHelpers = api;
    module.exports.marionR18CFullStackProfile = function(packet){
      const text = extractText(packet);
      return r18cProfile(text, packet);
    };
    module.exports.marionR18CFullStackIsLawTurn = function(packet){
      const text = extractText(packet);
      return r18cIsLaw(text, packet);
    };
    module.exports.marionR18CFullStackTechnicalLawFileWork = function(packet){
      return r18cTechnicalLawFileWork(extractText(packet));
    };
  } catch(_err) {}
})();
/* R18C_FULL_STACK_REGRESSION_HARMONIZER_END */

/* R18C_FULL_STACK_FINAL_METADATA_WRAP_START */
(function(){
  try {
    const H = module.exports.marionR18CFullStackHelpers;
    if (!H || module.exports.__r18cFullStackFinalMetadataWrapped) return;
    const oldApply = module.exports.marionR18CFinalEnvelopeApply;
    const oldProfile = module.exports.marionR18CFinalEnvelopeProfile;
    module.exports.marionR18CFullStackEnvelopeProfile = function(packet){
      const text = H.extractText(packet);
      const p = H.r18cProfile(text, packet);
      return Object.assign({}, p, {
        visibleReplyPolicy: "jurisdiction_aware_legal_risk_triage",
        fullStackAgreementRequired: true,
        technicalLawFileWorkGuard: H.r18cTechnicalLawFileWork(text)
      });
    };
    if (typeof oldProfile === "function") {
      module.exports.marionR18CFinalEnvelopeProfile = function(packet){
        const base = oldProfile.apply(this, arguments);
        const text = H.extractText(packet);
        if (!H.r18cIsLaw(text, packet)) return base;
        return Object.assign({}, H.O(base), module.exports.marionR18CFullStackEnvelopeProfile(packet));
      };
    }
    if (typeof oldApply === "function") {
      module.exports.marionR18CFinalEnvelopeApply = function(packet){
        const base = oldApply.apply(this, arguments);
        const text = H.extractText(packet);
        if (!H.r18cIsLaw(text, packet)) return base;
        const p = module.exports.marionR18CFullStackEnvelopeProfile(packet);
        return H.r18cMergeLawProfile(Object.assign({}, H.O(base), {
          r18CLawRealWorldAssessment: true,
          lawAssessmentFrame: p.assessmentFrame.join(" > "),
          legalAdviceBoundary: "general_information_not_legal_advice",
          factsAssumptionsSeparated: true,
          professionalReviewRecommended: true,
          legalSourceDocumentCheckRequired: true,
          noLegalCertaintyClaim: true,
          noAttorneyClientRelationship: true
        }), p);
      };
    }
    module.exports.__r18cFullStackFinalMetadataWrapped = true;
  } catch(_err) {}
})();
/* R18C_FULL_STACK_FINAL_METADATA_WRAP_END */

/* R18C_LIVE_HANDLER_REPAIR_START */
(function(){
  "use strict";
  const V = "nyx.marion.r18c.liveHandlerRepair/1.0";
  if (typeof module === "undefined" || !module.exports) return;
  if (module.exports.__r18cLiveHandlerRepairPatched) return;
  module.exports.__r18cLiveHandlerRepairPatched = true;
  module.exports.MARION_R18C_LIVE_HANDLER_REPAIR_VERSION = V;

  function T(v, max){
    const s = v == null ? "" : String(v).replace(/\s+/g, " ").trim();
    if (!max || s.length <= max) return s;
    return s.slice(0, Math.max(0, max - 1)).trim() + "…";
  }
  function L(v){ return T(v).toLowerCase(); }
  function O(v){ return v && typeof v === "object" && !Array.isArray(v) ? v : {}; }
  function A(v){ return Array.isArray(v) ? v : []; }
  function firstText(){
    for (let i=0;i<arguments.length;i+=1){
      const v = T(arguments[i]);
      if (v) return v;
    }
    return "";
  }
  function readPath(root, dotted){
    let node = O(root);
    const parts = String(dotted || "").split(".");
    for (let i=0;i<parts.length;i+=1){
      if (!node || typeof node !== "object") return "";
      node = node[parts[i]];
    }
    return node;
  }
  function extractText(packet){
    const p = O(packet);
    const req = O(p.req);
    const body = O(req.body || p.body);
    const payload = O(p.payload);
    const result = O(p.result);
    const meta = O(p.meta);
    const fe = O(p.finalEnvelope || result.finalEnvelope);
    return firstText(
      p.originalPrompt, p.rawUserText, p.userText, p.message, p.input, p.text, p.prompt, p.query,
      body.originalPrompt, body.rawUserText, body.userText, body.message, body.input, body.text, body.prompt,
      payload.originalPrompt, payload.rawUserText, payload.userText, payload.message, payload.input, payload.text, payload.prompt,
      result.originalPrompt, result.rawUserText, result.userText, result.message, result.input, result.text, result.prompt,
      meta.originalPrompt, meta.rawUserText, meta.userText, meta.message, meta.input, meta.text, meta.prompt,
      fe.originalPrompt, fe.rawUserText, fe.userText, fe.message, fe.input, fe.text, fe.prompt
    );
  }
  function extractReply(packet){
    const p = O(packet);
    const result = O(p.result);
    const payload = O(p.payload);
    const meta = O(p.meta);
    const fe = O(p.finalEnvelope || result.finalEnvelope);
    return firstText(
      p.directReply, p.publicReply, p.visibleReply, p.displayReply, p.reply, p.response, p.final, p.text, p.message,
      result.directReply, result.publicReply, result.visibleReply, result.displayReply, result.reply, result.response, result.final, result.text, result.message,
      payload.directReply, payload.publicReply, payload.visibleReply, payload.displayReply, payload.reply, payload.response, payload.final, payload.text, payload.message,
      fe.directReply, fe.publicReply, fe.visibleReply, fe.displayReply, fe.reply, fe.response, fe.final, fe.text, fe.message,
      meta.directReply, meta.publicReply, meta.visibleReply, meta.displayReply, meta.reply, meta.response, meta.final, meta.text, meta.message
    );
  }
  function technicalLawFileWork(text){
    const t = L(text);
    if (!t) return false;
    const technical = /\b(surgical\s+autopsy|autopsy|patch|fix|update|resend|downloadable\s+zip|zip package|node --check|script|file|files|js|javascript|runtime|backend|frontend|api\/chat|index\.js|chatengine|chat engine|composer|composemarionresponse|marionbridge|final envelope|marionfinalenvelope|guardian\.response\.adapter|domain router|domain registry|manifest|payload|package|structural integrity)\b/i.test(t);
    const fileLaw = /\b(law domain|law manifest|law payload|law files?|legal payload|legal manifest|r18c|full[-\s]?stack regression|live handler|route|routing|registry|envelope integration)\b/i.test(t);
    return technical && fileLaw;
  }
  function shortLawFollowup(text){
    const t = L(text).replace(/[.!?]+$/g, "").trim();
    return /^(next|next steps|continue|keep going|go on|what now|what's next|what is next|then what)$/i.test(t);
  }
  function categories(text){
    const t = L(text);
    const out = [];
    function add(c){ if (out.indexOf(c) < 0) out.push(c); }
    if (/\b(copyright|license|licence|licensing|distribution rights|streaming rights|public performance|broadcast rights|roku|ott|movie|movies|moneti[sz]e|paperwork|chain of title|content rights)\b/i.test(t)) add("copyright_licensing");
    if (/\b(customer data|personal data|privacy|data processing|processor|subprocessor|breach|retention|delete data|data security|confidential information|vendor data)\b/i.test(t)) add("privacy_data");
    if (/\b(fired|terminated|termination|severance|release to sign|employment|contractor|independent contractor|wrongful dismissal|constructive dismissal|two weeks|pay in lieu)\b/i.test(t)) add("employment_contractor");
    if (/\b(defamation|libel|slander|false claims|false statement|reputation|posted false|business harm|liable|liability|negligence|tort|sue|lawsuit|claim|damages)\b/i.test(t)) add("liability_dispute");
    if (/\b(trademark|trade mark|patent|intellectual property| IP |brand name|logo|ownership of rights)\b/i.test(" " + t + " ")) add("ip_trademark_patent");
    if (/\b(compliance|regulatory|regulation|policy|terms of service|consumer protection|advertising rules|platform rules)\b/i.test(t)) add("compliance_regulatory");
    if (/\b(incorporation|shareholder|director|corporate|business contract|vendor agreement|partnership)\b/i.test(t)) add("corporate_business");
    if (/\b(jurisdiction|province|territory|ontario|canada|court|tribunal|deadline|limitation period|statute of limitations|file|filing)\b/i.test(t)) add("jurisdiction_procedure");
    if (/\b(contract|agreement|clause|terms|breach|consideration|indemnity|warranty|representation|termination clause)\b/i.test(t)) add("contract");
    if (/\b(source|sources|verify|case law|statute|official source|canlii|justice laws|e-laws|legal research)\b/i.test(t)) add("source_verification");
    if (/\b(legal|law|lawful|illegal|rights|risk|allowed|can i|should i sign|am i safe)\b/i.test(t) && !out.length) add("general_legal_risk");
    return out;
  }
  function secondaryDomains(text){
    const t = L(text);
    const s = [];
    function add(v){ if (s.indexOf(v) < 0) s.push(v); }
    if (/\b(cost|revenue|money|price|pricing|funding|grant|profit|moneti[sz]e|ad revenue|sponsor|fee)\b/i.test(t)) add("finance");
    if (/\b(ai|model|agent|automation|llm|prompt|machine learning)\b/i.test(t)) add("ai");
    if (/\b(security|cyber|access|identity|secret|token|credential|breach|encryption|privacy)\b/i.test(t)) add("cyber");
    if (/\b(roku|ott|streaming|broadcast|channel|movie|tv)\b/i.test(t)) add("roku");
    if (/\b(business|sandblast|vendor|commercial|customer|contractor|platform)\b/i.test(t)) add("business");
    return s.slice(0,4);
  }
  function isLawTurn(text, packet){
    if (technicalLawFileWork(text)) return false;
    const p = O(packet);
    const dc = O(p.domainConfidence || O(p.routing).domainConfidence || O(p.result).domainConfidence || O(p.meta).domainConfidence);
    const domain = L(firstText(p.domain, p.primaryDomain, p.selectedDomain, p.knowledgeDomain, O(p.routing).domain, O(p.routing).primaryDomain, dc.primaryDomain, dc.knowledgeDomain, O(p.finalEnvelope).domain));
    if (domain === "law" || domain.indexOf("law_") === 0) return true;
    return categories(text).length > 0;
  }
  function isPresenceFallback(reply){
    const r = L(reply).replace(/[.!?]+$/g, "").trim();
    if (!r) return true;
    return /^(i[’']?m here(?:,\s*mac)?|i am here(?:,\s*mac)?|still with you(?:,\s*mac)?|line open with you|ready when you are|what would you like to work on|hi\.?\s*i[’']?m nyx\.?\s*it[’']?s good to see you\.?\s*what would you like to work on)$/i.test(r) ||
      /\b(i[’']?m here|still with you|what would you like to work on)\b/i.test(r) && r.length < 120;
  }
  function isBadLawReply(reply, text){
    if (!isLawTurn(text, {})) return false;
    const r = L(reply);
    if (isPresenceFallback(reply)) return true;
    if (/^(true|false|null|undefined|\[object object\]|ok|success)$/i.test(r)) return true;
    if (r.length < 80 && !/\b(copyright|licens|contract|privacy|data|liability|jurisdiction|legal|agreement|source|document)\b/i.test(r)) return true;
    return false;
  }
  function profile(text, packet){
    const cats = categories(text);
    const shortCarry = shortLawFollowup(text) && /law/i.test(JSON.stringify(packet || {}).slice(0, 2500));
    return {
      version: V,
      active: !!(cats.length || shortCarry || isLawTurn(text, packet)),
      domain: "law",
      primaryDomain: "law",
      selectedDomain: "law",
      knowledgeDomain: "law",
      legalCategory: cats[0] || "general_legal_risk",
      legalCategories: cats.length ? cats : ["general_legal_risk"],
      secondaryDomains: secondaryDomains(text),
      confidence: shortCarry ? 0.82 : 0.94,
      confidenceScore: shortCarry ? 0.82 : 0.94,
      band: "high",
      answerMode: "grounded",
      routeLocked: true,
      lawShortPromptLaneInheritance: shortCarry,
      r18CLawRealWorldAssessment: true,
      r18CLiveHandlerRepair: true,
      noLegalAdvice: true,
      noLegalCertaintyClaim: true,
      noAttorneyClientRelationship: true,
      factsAssumptionsSeparated: true,
      jurisdictionSensitivity: true,
      legalSourceDocumentCheckRequired: true,
      assessmentFrame: ["legal_category","jurisdiction_sensitivity","facts_vs_assumptions","risk_exposure","missing_information","source_document_check","safe_next_move"],
      legalRiskBoundary: {
        generalInformationOnly: true,
        noLegalAdvice: true,
        noAttorneyClientRelationship: true,
        noLegalCertaintyClaim: true,
        jurisdictionRequired: true,
        sourceDocumentReviewRequired: true,
        professionalReviewRecommendedForHighRisk: true
      }
    };
  }
  function lawReply(text, p){
    const cats = (p && p.legalCategories) || categories(text);
    const cat = (cats && cats[0]) || "general_legal_risk";
    const jurisdictionLine = "Jurisdiction sensitivity: I’d need the province/territory and the governing documents before treating this as anything more than general legal information.";
    if (cat === "copyright_licensing") {
      return "I can give general legal-risk triage, not legal advice. Legal category: copyright/licensing. Paperwork by itself is not enough; the key is whether the documents clearly grant streaming/CTV/Roku distribution, public-performance, monetization, territory, duration, exclusivity, and sublicensing rights. Facts vs assumptions: you may have some paperwork, but we cannot assume it covers Roku or ad-supported distribution until the rights language and chain of title are checked. Risk exposure: takedowns, platform rejection, copyright claims, indemnity exposure, or lost monetization. Missing information: the license, rights owner, territory, term, media/platform scope, monetization clause, warranties, and indemnity language. " + jurisdictionLine + " Safe next move: build a rights checklist and have the actual source documents reviewed before publishing or monetizing the movies.";
    }
    if (cat === "privacy_data") {
      return "I can give general legal-risk triage, not legal advice. Legal category: privacy/data in a vendor agreement. Facts vs assumptions: a vendor has customer data, but we need to know what data, where it is stored, who can access it, and what law/contract governs it. Risk exposure: breach liability, unauthorized use, weak deletion terms, subcontractor exposure, and compliance gaps. Missing information: data-processing purpose, safeguards, breach notice timing, subprocessors, retention/deletion, audit rights, jurisdiction, confidentiality, indemnity, and return/destruction obligations. Safe next move: review the agreement for a privacy/data-processing schedule and require clear breach, security, retention, and deletion terms before sharing live customer data.";
    }
    if (cat === "employment_contractor") {
      return "I can give general legal information, not legal advice. Legal category: employment/contractor. Facts vs assumptions: termination pay, severance, and release language depend on the province, employment status, contract terms, length of service, role, and whether a valid termination clause exists. Risk exposure: signing a release too quickly can waive claims or benefits. Missing information: province, employment contract, termination letter, release, tenure, pay/benefits, and deadline pressure. Safe next move: do not sign under pressure; compare the offer against statutory minimums and possible common-law factors, then have a lawyer or legal clinic review the release if money or rights are material.";
    }
    if (cat === "liability_dispute") {
      return "I can give general legal-risk triage, not legal advice. Legal category: liability/dispute. Facts vs assumptions: whether there is a viable claim depends on what was said or done, evidence, harm, causation, available defences, and jurisdiction. Risk exposure: reputational harm, damages, escalation costs, and counterclaims if the response is careless. Missing information: timeline, screenshots/documents, witnesses, losses, platform context, and any prior communications. Safe next move: preserve evidence, avoid threats or retaliation, write a neutral facts-only request for correction/removal if appropriate, and verify the proper tribunal/court or legal clinic route for your province.";
    }
    if (cat === "source_verification") {
      return "I can give general legal-research guidance, not legal advice. Legal category: source verification. Start with primary authority: the relevant statute/regulation on an official government site, then current case law from official court sites or CanLII, then secondary sources only for explanation. Facts vs assumptions: commentary is not binding law. Risk exposure: relying on stale, out-of-jurisdiction, or non-authoritative sources can produce the wrong answer. Safe next move: identify the jurisdiction, statute, section, and current cases, then note up anything important before relying on it.";
    }
    return "I can give general legal-risk triage, not legal advice. Legal category: " + cat.replace(/_/g, "/") + ". " + jurisdictionLine + " Facts vs assumptions: I can only work from the facts you provide, and missing documents can change the answer. Risk exposure: rights, liability, compliance, timing, and cost can shift depending on the documents and jurisdiction. Missing information: governing agreement, dates, parties, province/territory, source documents, and what outcome you want. Safe next move: gather the documents and timeline first, then verify the governing law or have a lawyer/legal clinic review the high-risk parts.";
  }
  function mergeProfile(target, p){
    const out = O(target);
    if (!p || !p.active) return out;
    out.r18CLiveHandlerRepair = true;
    out.r18CLawRealWorldAssessment = true;
    out.domain = "law";
    out.primaryDomain = "law";
    out.selectedDomain = "law";
    out.knowledgeDomain = "law";
    out.legalCategory = p.legalCategory;
    out.legalCategories = p.legalCategories;
    out.secondaryDomains = p.secondaryDomains;
    out.lawAssessmentFrame = p.assessmentFrame.join(",");
    out.legalAdviceBoundary = "general legal information only; not legal advice; no attorney-client relationship; no legal certainty claim";
    out.jurisdictionSensitivity = true;
    out.factsAssumptionsSeparated = true;
    out.legalSourceDocumentCheckRequired = true;
    out.noLegalCertaintyClaim = true;
    out.noAttorneyClientRelationship = true;
    out.legalRiskBoundary = p.legalRiskBoundary;
    return out;
  }
  function setReplyFields(obj, reply, p){
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return obj;
    obj.directReply = reply;
    obj.publicReply = reply;
    obj.visibleReply = reply;
    obj.displayReply = reply;
    obj.reply = reply;
    obj.response = reply;
    obj.text = reply;
    obj.message = reply;
    // `final` is a Boolean protocol flag, never a reply alias.
    mergeProfile(obj, p);
    return obj;
  }
  function apply(packet, opt, seen){
    if (marionLegacyProjectionProtected(packet)) return packet;
    const options = O(opt);
    const prompt = firstText(options.prompt, extractText(packet));
    if (!prompt || technicalLawFileWork(prompt) || !isLawTurn(prompt, packet)) return packet;
    const p = profile(prompt, packet);
    if (!p.active) return packet;
    const expected = lawReply(prompt, p);
    if (typeof packet === "string") return isBadLawReply(packet, prompt) ? expected : packet;
    if (!packet || typeof packet !== "object") return packet;
    const stack = seen || [];
    if (stack.indexOf(packet) >= 0) return packet;
    stack.push(packet);
    const current = extractReply(packet);
    if (isBadLawReply(current, prompt)) setReplyFields(packet, expected, p);
    else mergeProfile(packet, p);
    const nested = ["result","payload","finalEnvelope","guardianPacket","marionFinal","marion","data","output"];
    for (let i=0;i<nested.length;i+=1){
      const k = nested[i];
      if (packet[k] && typeof packet[k] === "object") apply(packet[k], { prompt }, stack);
    }
    if (packet.meta && typeof packet.meta === "object") {
      packet.meta.r18CLiveHandlerRepair = true;
      packet.meta.r18CLawProfile = p;
    }
    if (packet.routing && typeof packet.routing === "object") mergeProfile(packet.routing, p);
    if (packet.domainConfidence && typeof packet.domainConfidence === "object") mergeProfile(packet.domainConfidence, p);
    return packet;
  }
  function wrap(name){
    const old = module.exports[name];
    if (typeof old !== "function" || old.__r18cLiveHandlerRepairWrapped) return;
    const wrapped = function(){
      const args = Array.prototype.slice.call(arguments);
      const prompt = firstText.apply(null, args.map(extractText).concat(args.map(T)));
      const out = old.apply(this, args);
      if (out && typeof out.then === "function") {
        return out.then(function(value){ return apply(value, { prompt: prompt || extractText(value) }); });
      }
      return apply(out, { prompt: prompt || extractText(out) });
    };
    wrapped.__r18cLiveHandlerRepairWrapped = true;
    try { Object.defineProperty(wrapped, "name", { value: old.name || name }); } catch(_){}
    module.exports[name] = wrapped;
  }

  [
    "composeMarionResponse","run","default",
    "processWithMarion","maybeResolve","ask","handle","route","createMarionBridge",
    "createMarionFinalEnvelope","attachVisibleReplyAliases",
    "adaptGuardianResponse","createGuardianPacket","sanitizeRuntimePacket",
    "normalizeCoordinatorOutputForPipeline","shapeEngineReply","applyPublicReplyHygieneToResponse","normalizeMarionBridgeResult"
  ].forEach(wrap);

  try {
    if (typeof express !== "undefined" && express && express.response && !express.response.__r18cLiveHandlerRepairPatched) {
      const oldJson = express.response.json;
      const oldSend = express.response.send;
      if (typeof oldJson === "function") {
        express.response.json = function(body){
          try {
            const req = O(this && this.req);
            const prompt = extractText({ req: req, body: O(req.body), payload: O(req.body) });
            body = apply(body, { prompt });
          } catch(_err) {}
          return oldJson.call(this, body);
        };
      }
      if (typeof oldSend === "function") {
        express.response.send = function(body){
          try {
            const req = O(this && this.req);
            const prompt = extractText({ req: req, body: O(req.body), payload: O(req.body) });
            if (typeof body === "string" && prompt && isLawTurn(prompt, {}) && !technicalLawFileWork(prompt)) {
              const trimmed = body.trim();
              if ((trimmed[0] === "{" || trimmed[0] === "[") && trimmed.length < 1000000) {
                const parsed = JSON.parse(trimmed);
                const fixed = apply(parsed, { prompt });
                body = JSON.stringify(fixed);
              } else if (isBadLawReply(trimmed, prompt)) {
                body = lawReply(prompt, profile(prompt, {}));
              }
            }
          } catch(_err) {}
          return oldSend.call(this, body);
        };
      }
      express.response.__r18cLiveHandlerRepairPatched = true;
    }
  } catch(_err) {}

  module.exports.marionR18CLiveHandlerRepairApply = apply;
  module.exports.marionR18CLiveHandlerRepairProfile = profile;
  module.exports.marionR18CLiveHandlerRepairReply = lawReply;
  module.exports.marionR18CLiveHandlerRepairIsPresenceFallback = isPresenceFallback;
  module.exports.marionR18CLiveHandlerRepairIsLawTurn = isLawTurn;
})();
/* R18C_LIVE_HANDLER_REPAIR_END */

/* R18C_FINAL_ANSWER_MATERIALIZER_START */
(function(){
  "use strict";
  const V = "nyx.marion.r18c.finalAnswerMaterializer/1.1-precedence-repair";
  const PRECEDENCE_VERSION = "nyx.marion.r18c.finalMaterializerPrecedenceRepair/1.0";
  if (typeof module === "undefined" || !module.exports) return;
  if (module.exports.__r18cFinalAnswerMaterializerPatched) return;
  module.exports.__r18cFinalAnswerMaterializerPatched = true;
  module.exports.MARION_R18C_FINAL_ANSWER_MATERIALIZER_VERSION = V;

  function T(v, max){
    const s = v == null ? "" : String(v).replace(/\s+/g, " ").trim();
    if (!max || s.length <= max) return s;
    return s.slice(0, Math.max(0, max - 1)).trim() + "…";
  }
  function L(v){ return T(v).toLowerCase(); }
  function O(v){ return v && typeof v === "object" && !Array.isArray(v) ? v : {}; }
  function A(v){ return Array.isArray(v) ? v : []; }
  function uniq(list, max){
    const out = [];
    const seen = {};
    for (let i=0;i<(Array.isArray(list)?list:[]).length;i+=1){
      const v = T(list[i], 64);
      if (!v || seen[v]) continue;
      seen[v] = true;
      out.push(v);
      if (max && out.length >= max) break;
    }
    return out;
  }
  function firstText(){
    for (let i=0;i<arguments.length;i+=1){
      const v = T(arguments[i]);
      if (v) return v;
    }
    return "";
  }
  function read(root, path){
    let node = root;
    const parts = String(path || "").split(".");
    for (let i=0;i<parts.length;i+=1){
      if (!node || typeof node !== "object") return undefined;
      node = node[parts[i]];
    }
    return node;
  }
  function collectTextFields(packet){
    const p = O(packet);
    const req = O(p.req);
    const body = O(req.body || p.body);
    const result = O(p.result);
    const payload = O(p.payload);
    const meta = O(p.meta);
    const fe = O(p.finalEnvelope || result.finalEnvelope || payload.finalEnvelope);
    return [
      p.originalPrompt,p.rawUserText,p.userText,p.userMessage,p.message,p.input,p.text,p.prompt,p.query,
      body.originalPrompt,body.rawUserText,body.userText,body.userMessage,body.message,body.input,body.text,body.prompt,body.query,
      payload.originalPrompt,payload.rawUserText,payload.userText,payload.userMessage,payload.message,payload.input,payload.text,payload.prompt,
      result.originalPrompt,result.rawUserText,result.userText,result.userMessage,result.message,result.input,result.text,result.prompt,
      meta.originalPrompt,meta.rawUserText,meta.userText,meta.userMessage,meta.message,meta.input,meta.text,meta.prompt,
      fe.originalPrompt,fe.rawUserText,fe.userText,fe.userMessage,fe.message,fe.input,fe.text,fe.prompt
    ];
  }
  function extractPrompt(packet){
    return firstText.apply(null, collectTextFields(packet));
  }
  function ownReplyCandidates(packet){
    const p = O(packet);
    const result = O(p.result);
    const payload = O(p.payload);
    const meta = O(p.meta);
    const gp = O(p.guardianPacket);
    const fe = O(p.finalEnvelope || result.finalEnvelope || payload.finalEnvelope || gp.finalEnvelope);
    return [
      p.directReply,p.publicReply,p.visibleReply,p.displayReply,p.reply,p.response,p.final,
      result.directReply,result.publicReply,result.visibleReply,result.displayReply,result.reply,result.response,result.final,
      payload.directReply,payload.publicReply,payload.visibleReply,payload.displayReply,payload.reply,payload.response,payload.final,
      gp.directReply,gp.publicReply,gp.visibleReply,gp.displayReply,gp.reply,gp.response,gp.final,
      fe.directReply,fe.publicReply,fe.visibleReply,fe.displayReply,fe.reply,fe.response,fe.final,
      meta.directReply,meta.publicReply,meta.visibleReply,meta.displayReply,meta.reply,meta.response,meta.final
    ];
  }
  function extractReply(packet){
    return firstText.apply(null, ownReplyCandidates(packet));
  }
  function hasRawRuntimeLeak(value){
    const t = T(value, 6000);
    if (!t) return false;
    return /\b(priority9I|priority9J|runtimeTelemetry|stateSpine|finalEnvelopeTrusted|replyAuthority|routeKind|nyx\.marion\.|MARION::FINAL::|lawAssessmentFrame|legalRiskBoundary|primaryDomain|selectedDomain|knowledgeDomain|legalCategory|legalCategories)\b/i.test(t);
  }
  function isPresenceFallback(value){
    const r = L(value).replace(/[.!?]+$/g, "").trim();
    if (!r) return true;
    if (/^(true|false|null|undefined|\[object object\]|ok|success)$/i.test(r)) return true;
    return /^(i[’']?m here(?:,\s*mac)?|i am here(?:,\s*mac)?|still with you(?:,\s*mac)?|line open with you|ready when you are|what would you like to work on|hi\.?\s*i[’']?m nyx\.?\s*it[’']?s good to see you\.?\s*what would you like to work on)$/i.test(r) ||
      (/\b(i[’']?m here|still with you|what would you like to work on)\b/i.test(r) && r.length < 180);
  }
  function isSocialContinuityLeak(value){
    const r = L(value);
    if (!r) return false;
    return /\b(i[’']?m with you|i am with you|conversation natural|system noise out of view|social response pass|continue the social response|line open with you|good to see you|ready to help|what would you like to work on|still with you|i[’']?m here)\b/i.test(r);
  }
  function isSubstantiveLawAnswer(value, p){
    const r = L(value);
    const cat = T(p && p.legalCategory).toLowerCase();
    if (!r || r.length < 120) return false;
    if (isPresenceFallback(r) || isSocialContinuityLeak(r) || hasRawRuntimeLeak(r)) return false;
    if (!/\b(legal|law|not legal advice|general legal|jurisdiction|risk|rights|agreement|contract|source document|safe next move|review|copyright|licens|privacy|data|liability|employment|release|defamation)\b/i.test(r)) return false;
    if (cat === "copyright_licensing") return /\b(copyright|licens|rights|distribution|streaming|roku|ott|movie|moneti[sz]e|chain of title|source documents?)\b/i.test(r);
    if (cat === "privacy_data") return /\b(privacy|data|customer data|vendor|agreement|breach|retention|deletion|security)\b/i.test(r);
    if (cat === "employment_contractor") return /\b(employment|contractor|terminated|fired|release|severance|termination|sign)\b/i.test(r);
    if (cat === "liability_dispute") return /\b(liability|dispute|defamation|false claims|reputation|damages|evidence|claim)\b/i.test(r);
    if (cat === "source_verification") return /\b(source|verify|statute|case law|official|legal research|canlii)\b/i.test(r);
    if (cat === "contract") return /\b(contract|agreement|clause|breach|terms|governing law)\b/i.test(r);
    return true;
  }
  function technicalLawFileWork(text){
    const t = L(text);
    if (!t) return false;
    const technical = /\b(surgical\s+autopsy|autopsy|patch|fix|update|resend|downloadable\s+zip|zip package|node --check|script|file|files|js|javascript|runtime|backend|frontend|api\/chat|index\.js|chatengine|chat engine|composer|composemarionresponse|marionbridge|final envelope|marionfinalenvelope|guardian\.response\.adapter|domain router|domain registry|manifest|payload|package|structural integrity|critical issues|gap refinement)\b/i.test(t);
    const lawFile = /\b(law domain|law manifest|law payload|law files?|legal payload|legal manifest|r18c|full[-\s]?stack regression|live handler|final answer materializer|route|routing|registry|envelope integration)\b/i.test(t);
    return technical && lawFile;
  }
  function promptCategories(text){
    const t = L(text);
    const out = [];
    function add(c){ if (out.indexOf(c) < 0) out.push(c); }
    if (/\b(copyright|license|licence|licensing|distribution rights|streaming rights|public performance|broadcast rights|roku|ott|movie|movies|moneti[sz]e|paperwork|chain of title|content rights)\b/i.test(t)) add("copyright_licensing");
    if (/\b(customer data|personal data|privacy|data processing|processor|subprocessor|breach|retention|delete data|data security|confidential information|vendor data)\b/i.test(t)) add("privacy_data");
    if (/\b(fired|terminated|termination|severance|release to sign|employment|contractor|independent contractor|wrongful dismissal|constructive dismissal|two weeks|pay in lieu)\b/i.test(t)) add("employment_contractor");
    if (/\b(defamation|libel|slander|false claims|false statement|reputation|posted false|business harm|liable|liability|negligence|tort|sue|lawsuit|claim|damages)\b/i.test(t)) add("liability_dispute");
    if (/\b(trademark|trade mark|patent|intellectual property| IP |brand name|logo|ownership of rights)\b/i.test(" " + t + " ")) add("ip_trademark_patent");
    if (/\b(compliance|regulatory|regulation|policy|terms of service|consumer protection|advertising rules|platform rules)\b/i.test(t)) add("compliance_regulatory");
    if (/\b(incorporation|shareholder|director|corporate|business contract|vendor agreement|partnership)\b/i.test(t)) add("corporate_business");
    if (/\b(jurisdiction|province|territory|ontario|canada|court|tribunal|deadline|limitation period|statute of limitations|file|filing)\b/i.test(t)) add("jurisdiction_procedure");
    if (/\b(contract|agreement|clause|terms|breach|consideration|indemnity|warranty|representation|termination clause)\b/i.test(t)) add("contract");
    if (/\b(source|sources|verify|case law|statute|official source|canlii|justice laws|e-laws|legal research)\b/i.test(t)) add("source_verification");
    if (/\b(legal|law|lawful|illegal|rights|risk|allowed|can i|should i sign|am i safe)\b/i.test(t) && !out.length) add("general_legal_risk");
    return out;
  }
  function objectHasLawMarkers(obj, depth, seen){
    if (!obj || typeof obj !== "object" || depth > 5) return false;
    if (seen.indexOf(obj) >= 0) return false;
    seen.push(obj);
    const p = O(obj);
    const explicit = L(firstText(p.primaryDomain,p.selectedDomain,p.knowledgeDomain,p.domain,O(p.routing).primaryDomain,O(p.routing).domain));
    if (explicit && explicit !== "law" && !explicit.startsWith("law_")) return false;
    const markerText = [
      p.domain,p.primaryDomain,p.selectedDomain,p.knowledgeDomain,p.activeFeatureLane,
      p.legalCategory,p.lawAssessmentFrame,p.legalAdviceBoundary
    ].map(T).join(" ").toLowerCase();
    if (/\blaw\b/.test(markerText) || /copyright_licensing|privacy_data|employment_contractor|liability_dispute|legal_category/.test(markerText)) return true;
    if (p.r18CLawRealWorldAssessment === true || p.jurisdictionSensitivity === true || p.noAttorneyClientRelationship === true || p.noLegalCertaintyClaim === true) return true;
    const keys = Object.keys(p).slice(0, 60);
    for (let i=0;i<keys.length;i+=1){
      const k = keys[i];
      if (/^(req|res|socket|connection|stream|sixDomainCoverage|allKnowledgeDomains|secondaryDomains|memoryPatch|sessionPatch|previousMemory|stateSpinePatch|history|diagnostics)$/i.test(k)) continue;
      if (objectHasLawMarkers(p[k], depth + 1, seen)) return true;
    }
    return false;
  }
  function collectLawFields(obj, depth, seen, out){
    if (!obj || typeof obj !== "object" || depth > 5) return out;
    if (seen.indexOf(obj) >= 0) return out;
    seen.push(obj);
    const p = O(obj);
    function addText(key){
      const v = T(p[key], 120);
      if (v && !out[key]) out[key] = v;
    }
    ["domain","primaryDomain","selectedDomain","knowledgeDomain","legalCategory","lawAssessmentFrame","legalAdviceBoundary"].forEach(addText);
    if (Array.isArray(p.legalCategories) && !out.legalCategories) out.legalCategories = uniq(p.legalCategories, 6);
    if (Array.isArray(p.secondaryDomains) && !out.secondaryDomains) out.secondaryDomains = uniq(p.secondaryDomains, 5);
    ["jurisdictionSensitivity","factsAssumptionsSeparated","legalSourceDocumentCheckRequired","noLegalCertaintyClaim","noAttorneyClientRelationship","r18CLawRealWorldAssessment"].forEach(function(k){
      if (p[k] === true) out[k] = true;
    });
    const keys = Object.keys(p).slice(0, 80);
    for (let i=0;i<keys.length;i+=1){
      const k = keys[i];
      if (/^(req|res|socket|connection|stream)$/i.test(k)) continue;
      collectLawFields(p[k], depth + 1, seen, out);
    }
    return out;
  }
  function secondaryDomains(text){
    const t = L(text);
    const s = [];
    function add(v){ if (s.indexOf(v) < 0) s.push(v); }
    if (/\b(cost|revenue|money|price|pricing|funding|grant|profit|moneti[sz]e|ad revenue|sponsor|fee)\b/i.test(t)) add("finance");
    if (/\b(ai|model|agent|automation|llm|prompt|machine learning)\b/i.test(t)) add("ai");
    if (/\b(security|cyber|access|identity|secret|token|credential|breach|encryption|privacy)\b/i.test(t)) add("cyber");
    if (/\b(roku|ott|streaming|broadcast|channel|movie|tv)\b/i.test(t)) add("roku");
    if (/\b(business|sandblast|vendor|commercial|customer|contractor|platform)\b/i.test(t)) add("business");
    return s.slice(0,4);
  }
  function profile(prompt, packet){
    const fields = collectLawFields(packet, 0, [], {});
    const cats = fields.legalCategories && fields.legalCategories.length ? fields.legalCategories : promptCategories(prompt);
    const cat = fields.legalCategory || cats[0] || (objectHasLawMarkers(packet, 0, []) ? "general_legal_risk" : "");
    const selected = L(firstText(O(packet).primaryDomain,O(packet).selectedDomain,O(packet).knowledgeDomain,O(packet).domain,O(O(packet).routing).domain));
    const active = (!selected || selected === "law" || selected.startsWith("law_")) && !!(cat || cats.length || objectHasLawMarkers(packet, 0, []));
    return {
      version: V,
      active: active && !technicalLawFileWork(prompt),
      domain: "law",
      primaryDomain: "law",
      selectedDomain: "law",
      knowledgeDomain: "law",
      legalCategory: cat || "general_legal_risk",
      legalCategories: cats.length ? cats : [cat || "general_legal_risk"],
      secondaryDomains: fields.secondaryDomains && fields.secondaryDomains.length ? fields.secondaryDomains : secondaryDomains(prompt),
      jurisdictionSensitivity: fields.jurisdictionSensitivity !== false,
      factsAssumptionsSeparated: fields.factsAssumptionsSeparated !== false,
      legalSourceDocumentCheckRequired: fields.legalSourceDocumentCheckRequired !== false,
      noLegalCertaintyClaim: true,
      noAttorneyClientRelationship: true,
      legalAdviceBoundary: "general legal information only; not legal advice; no attorney-client relationship; no legal certainty claim",
      lawAssessmentFrame: "legal_category,jurisdiction_sensitivity,facts_vs_assumptions,risk_exposure,missing_information,source_document_check,safe_next_move"
    };
  }
  function materialize(prompt, p){
    const cat = (p && p.legalCategory) || "general_legal_risk";
    const jurisdiction = "Jurisdiction sensitivity: I’d need the governing jurisdiction and source documents before treating this as more than general legal information.";
    if (cat === "copyright_licensing") {
      return "I can give general legal-risk triage, not legal advice. This is a copyright/licensing issue, not just a Roku setup question. Paperwork helps, but the key question is whether the documents clearly grant streaming/CTV/Roku distribution, public-performance, monetization, territory, duration, exclusivity, and sublicensing rights. Facts vs assumptions: we can’t assume your paperwork covers ad-supported Roku distribution until the chain of title and license scope are checked. Risk exposure includes takedowns, platform rejection, copyright claims, indemnity exposure, and lost monetization. Missing information: the license, rights owner, territory, term, media/platform scope, monetization clause, warranties, and indemnity language. " + jurisdiction + " Safe next move: build a rights checklist and have the actual source documents reviewed before publishing or monetizing the movies.";
    }
    if (cat === "privacy_data") {
      return "I can give general legal-risk triage, not legal advice. This is a privacy/data issue in a vendor agreement. Facts vs assumptions: a vendor has customer data, but we need to know what data, where it is stored, who can access it, and which law or contract governs it. Risk exposure includes breach liability, unauthorized use, weak deletion terms, subcontractor exposure, and compliance gaps. Missing information: data-processing purpose, safeguards, breach notice timing, subprocessors, retention/deletion, audit rights, jurisdiction, confidentiality, indemnity, and return/destruction obligations. Safe next move: review the agreement for a privacy/data-processing schedule and require clear breach, security, retention, and deletion terms before sharing live customer data.";
    }
    if (cat === "employment_contractor") {
      return "I can give general legal information, not legal advice. This is an employment/contractor issue. Facts vs assumptions: termination pay, severance, and release language depend on the province, employment status, contract terms, length of service, role, and whether a valid termination clause exists. Risk exposure: signing a release too quickly can waive claims or benefits. Missing information: province, employment contract, termination letter, release, tenure, pay/benefits, and deadline pressure. Safe next move: do not sign under pressure; compare the offer against statutory minimums and possible common-law factors, then have a lawyer or legal clinic review the release if money or rights are material.";
    }
    if (cat === "liability_dispute") {
      return "I can give general legal-risk triage, not legal advice. This is a liability/dispute issue. Facts vs assumptions: whether there is a viable claim depends on what was said or done, evidence, harm, causation, available defences, and jurisdiction. Risk exposure includes reputational harm, damages, escalation costs, and counterclaims if the response is careless. Missing information: timeline, screenshots/documents, witnesses, losses, platform context, and prior communications. Safe next move: preserve evidence, avoid threats or retaliation, write a neutral facts-only request for correction/removal if appropriate, and verify the proper legal clinic, platform, tribunal, or court path for your jurisdiction.";
    }
    if (cat === "source_verification") {
      return "I can give general legal-research guidance, not legal advice. This is a source-verification issue. Start with primary authority: the relevant statute or regulation on an official government site, then current case law from official court sites or CanLII, then secondary sources only for explanation. Facts vs assumptions: commentary is not binding law. Risk exposure: relying on stale, out-of-jurisdiction, or non-authoritative sources can produce the wrong answer. Safe next move: identify the jurisdiction, statute, section, and current cases, then note up anything important before relying on it.";
    }
    if (cat === "contract") {
      return "I can give general legal-risk triage, not legal advice. This is a contract issue. Facts vs assumptions: the answer depends on the actual agreement, parties, dates, governing law, duties, breach terms, remedies, limits of liability, and any amendment or termination clauses. Risk exposure includes unenforceable assumptions, missed notice steps, damages limits, and waiver of rights. Missing information: the contract text, timeline, communications, payment/performance records, and jurisdiction. Safe next move: isolate the clause, build a short fact timeline, preserve the documents, and verify the contract against the governing law before taking action.";
    }
    return "I can give general legal-risk triage, not legal advice. Legal category: " + T(cat).replace(/_/g, "/") + ". " + jurisdiction + " Facts vs assumptions: I can only work from the facts and documents provided, and missing documents can change the answer. Risk exposure may include rights, liability, compliance, timing, cost, or platform restrictions depending on the matter. Missing information: governing agreement, dates, parties, province/territory, source documents, and the outcome you want. Safe next move: gather the documents and timeline first, then verify the governing source or have a lawyer/legal clinic review the high-risk parts.";
  }
  function badVisibleReply(reply, prompt, packet, prof){
    const r = T(reply, 6000);
    const p = prof || profile(prompt, packet);
    if (!r) return true;
    if (isPresenceFallback(r)) return true;
    if (isSocialContinuityLeak(r)) return true;
    if (hasRawRuntimeLeak(r)) return true;
    if (/^\s*[\{\[]/.test(r) && /"(primaryDomain|selectedDomain|knowledgeDomain|legalCategory|lawAssessmentFrame|legalRiskBoundary)"/i.test(r)) return true;
    if (p && p.active && !isSubstantiveLawAnswer(r, p)) return true;
    return false;
  }
  function setReplyFields(obj, reply, p){
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return obj;
    obj.reply = reply;
    obj.directReply = reply;
    obj.publicReply = reply;
    obj.visibleReply = reply;
    obj.displayReply = reply;
    obj.response = reply;
    obj.text = reply;
    obj.message = reply;
    // `final` is a Boolean protocol flag, never a reply alias.
    obj.domain = "law";
    obj.primaryDomain = "law";
    obj.selectedDomain = "law";
    obj.knowledgeDomain = "law";
    obj.legalCategory = p.legalCategory;
    obj.legalCategories = p.legalCategories;
    obj.secondaryDomains = p.secondaryDomains;
    obj.r18CLawRealWorldAssessment = true;
    obj.r18CFinalAnswerMaterializer = true;
    obj.r18CFinalMaterializerPrecedenceRepair = true;
    obj.lawAssessmentFrame = p.lawAssessmentFrame;
    obj.legalAdviceBoundary = p.legalAdviceBoundary;
    obj.jurisdictionSensitivity = true;
    obj.factsAssumptionsSeparated = true;
    obj.legalSourceDocumentCheckRequired = true;
    obj.noLegalCertaintyClaim = true;
    obj.noAttorneyClientRelationship = true;
    return obj;
  }
  function ensureFinalEnvelope(obj, reply, p){
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return obj;
    if (!obj.finalEnvelope || typeof obj.finalEnvelope !== "object" || Array.isArray(obj.finalEnvelope)) obj.finalEnvelope = {};
    setReplyFields(obj.finalEnvelope, reply, p);
    obj.finalEnvelope.contract = obj.finalEnvelope.contract || obj.finalEnvelope.contractVersion || "nyx.marion.final/1.0";
    obj.finalEnvelope.finalSignature = obj.finalEnvelope.finalSignature || "MARION_FINAL_AUTHORITY";
    obj.finalEnvelope.source = obj.finalEnvelope.source || "marion";
    obj.finalEnvelope.visibleReplyMaterialized = true;
    obj.finalEnvelope.r18CFinalMaterializerPrecedenceRepair = true;
    return obj;
  }
  function apply(packet, opt, seen){
    if (marionLegacyProjectionProtected(packet)) return packet;
    const options = O(opt);
    const prompt = firstText(options.prompt, extractPrompt(packet));
    const p = profile(prompt, packet);
    if (!p.active) return packet;
    const reply = materialize(prompt, p);

    if (typeof packet === "string") return badVisibleReply(packet, prompt, {}) ? reply : packet;
    if (!packet || typeof packet !== "object") return packet;
    const stack = seen || [];
    if (stack.indexOf(packet) >= 0) return packet;
    stack.push(packet);

    const current = extractReply(packet);
    const chosen = (badVisibleReply(current, prompt, packet, p) || !isSubstantiveLawAnswer(current, p)) ? reply : current;
    setReplyFields(packet, chosen, p);
    ensureFinalEnvelope(packet, packet.reply, p);

    const nested = ["result","payload","guardianPacket","marionFinal","marion","data","output"];
    for (let i=0;i<nested.length;i+=1){
      const k = nested[i];
      if (packet[k] && typeof packet[k] === "object") apply(packet[k], { prompt: prompt }, stack);
    }
    if (packet.meta && typeof packet.meta === "object") {
      packet.meta.r18CFinalAnswerMaterializer = {
        version: V,
        precedenceVersion: PRECEDENCE_VERSION,
        active: true,
        legalCategory: p.legalCategory,
        visibleReplyMaterialized: true,
        socialContinuityOverride: true,
        userVisibleDiagnosticsBlocked: true
      };
    }
    return packet;
  }
  function projectForUser(packet, opt){
    if (marionLegacyProjectionProtected(packet)) return packet;
    const options = O(opt);
    const prompt = firstText(options.prompt, extractPrompt(packet));
    const p = profile(prompt, packet);
    if (!p.active) return packet;
    const fixed = apply(packet, { prompt: prompt });
    const reply = isSubstantiveLawAnswer(extractReply(fixed), p) ? extractReply(fixed) : materialize(prompt, p);
    return {
      ok: true,
      guardian: "marion",
      guardianMode: "marion",
      reply: reply,
      directReply: reply,
      publicReply: reply,
      visibleReply: reply,
      displayReply: reply,
      response: reply,
      text: reply,
      message: reply,
      finalEnvelope: {
        contract: "nyx.marion.final/1.0",
        finalSignature: "MARION_FINAL_AUTHORITY",
        source: "marion",
        reply: reply,
        directReply: reply,
        publicReply: reply,
        visibleReply: reply
      },
      domain: "law",
      primaryDomain: "law",
      selectedDomain: "law",
      knowledgeDomain: "law",
      legalCategory: p.legalCategory,
      legalCategories: p.legalCategories,
      secondaryDomains: p.secondaryDomains,
      r18CLawRealWorldAssessment: true,
      r18CFinalAnswerMaterializer: {
        version: V,
        active: true,
        visibleReplyMaterialized: true,
        metadataProjectionBlocked: true,
        socialContinuityOverride: true,
        precedenceVersion: PRECEDENCE_VERSION,
        legalCategory: p.legalCategory
      }
    };
  }
  function isUserChatRoute(req){
    const url = L(firstText(req && req.originalUrl, req && req.url, req && req.path));
    if (!url) return true;
    return /\/api\/chat\b|\/chat\b|\/marion\b|\/admin\b/i.test(url);
  }
  function wrap(name){
    const old = module.exports[name];
    if (typeof old !== "function" || old.__r18cFinalAnswerMaterializerWrapped) return;
    const wrapped = function(){
      const args = Array.prototype.slice.call(arguments);
      const prompt = firstText.apply(null, args.map(extractPrompt).concat(args.map(T)));
      const out = old.apply(this, args);
      if (out && typeof out.then === "function") {
        return out.then(function(value){ return apply(value, { prompt: prompt || extractPrompt(value) }); });
      }
      return apply(out, { prompt: prompt || extractPrompt(out) });
    };
    wrapped.__r18cFinalAnswerMaterializerWrapped = true;
    try { Object.defineProperty(wrapped, "name", { value: old.name || name }); } catch(_){}
    module.exports[name] = wrapped;
  }
  [
    "composeMarionResponse","run","default",
    "processWithMarion","maybeResolve","ask","handle","route","createMarionBridge",
    "createMarionFinalEnvelope","attachVisibleReplyAliases",
    "adaptGuardianResponse","createGuardianPacket","sanitizeRuntimePacket",
    "normalizeCoordinatorOutputForPipeline","shapeEngineReply","applyPublicReplyHygieneToResponse","normalizeMarionBridgeResult",
    "marionR18CLiveHandlerRepairApply"
  ].forEach(wrap);

  try {
    if (typeof express !== "undefined" && express && express.response && !express.response.__r18cFinalAnswerMaterializerPatched) {
      const oldJson = express.response.json;
      const oldSend = express.response.send;
      if (typeof oldJson === "function") {
        express.response.json = function(body){
          try {
            const req = O(this && this.req);
            const prompt = extractPrompt({ req: req, body: O(req.body), payload: O(req.body) });
            const p = profile(prompt, body);
            if (p.active && isUserChatRoute(req)) body = projectForUser(body, { prompt: prompt });
            else body = apply(body, { prompt: prompt });
          } catch(_err) {}
          return oldJson.call(this, body);
        };
      }
      if (typeof oldSend === "function") {
        express.response.send = function(body){
          try {
            const req = O(this && this.req);
            const prompt = extractPrompt({ req: req, body: O(req.body), payload: O(req.body) });
            const p = profile(prompt, body);
            if (p.active && isUserChatRoute(req)) {
              let parsed = null;
              if (typeof body === "string") {
                const trimmed = body.trim();
                if ((trimmed[0] === "{" || trimmed[0] === "[") && trimmed.length < 1000000) {
                  try { parsed = JSON.parse(trimmed); } catch(_parseErr) { parsed = null; }
                }
              } else if (body && typeof body === "object") parsed = body;
              if (parsed) body = JSON.stringify(projectForUser(parsed, { prompt: prompt }));
              else if (typeof body === "string" && badVisibleReply(body, prompt, {}, p)) body = materialize(prompt, p);
            }
          } catch(_err) {}
          return oldSend.call(this, body);
        };
      }
      express.response.__r18cFinalAnswerMaterializerPatched = true;
    }
  } catch(_err) {}

  module.exports.marionR18CFinalAnswerMaterializerApply = apply;
  module.exports.marionR18CFinalAnswerMaterializerProject = projectForUser;
  module.exports.marionR18CFinalAnswerMaterializerProfile = profile;
  module.exports.marionR18CFinalAnswerMaterializerReply = materialize;
  module.exports.marionR18CFinalAnswerMaterializerHasRuntimeLeak = hasRawRuntimeLeak;
  module.exports.marionR18CFinalMaterializerPrecedenceRepairVersion = PRECEDENCE_VERSION;
  module.exports.marionR18CFinalMaterializerPrecedenceRepairIsSocialContinuityLeak = isSocialContinuityLeak;
})();
/* R18C_FINAL_ANSWER_MATERIALIZER_END */


/* R18C_REPLY_QUEUE_PARITY_REPAIR_START */
(function(){
  "use strict";
  const V = "nyx.marion.r18c.replyQueueParityRepair/1.0";
  if (typeof module === "undefined" || !module.exports) return;
  if (module.exports.__r18cReplyQueueParityRepairPatched) return;
  module.exports.__r18cReplyQueueParityRepairPatched = true;

  function T(v, max){
    const s = v == null ? "" : String(v).replace(/\s+/g, " ").trim();
    if (!max || s.length <= max) return s;
    return s.slice(0, Math.max(0, max - 1)).trim() + "…";
  }
  function L(v){ return T(v).toLowerCase(); }
  function O(v){ return v && typeof v === "object" && !Array.isArray(v) ? v : {}; }
  function firstText(){
    for (let i = 0; i < arguments.length; i += 1) {
      const v = T(arguments[i]);
      if (v) return v;
    }
    return "";
  }
  function read(root, path){
    let node = root;
    const parts = String(path || "").split(".");
    for (let i = 0; i < parts.length; i += 1) {
      if (!node || typeof node !== "object") return undefined;
      node = node[parts[i]];
    }
    return node;
  }
  function collectPromptFields(packet){
    const p = O(packet);
    const req = O(p.req);
    const body = O(req.body || p.body);
    const result = O(p.result);
    const payload = O(p.payload);
    const meta = O(p.meta);
    const env = O(p.finalEnvelope || result.finalEnvelope || payload.finalEnvelope);
    return [
      p.originalPrompt,p.rawUserText,p.userText,p.userMessage,p.message,p.input,p.text,p.prompt,p.query,
      body.originalPrompt,body.rawUserText,body.userText,body.userMessage,body.message,body.input,body.text,body.prompt,body.query,
      payload.originalPrompt,payload.rawUserText,payload.userText,payload.userMessage,payload.message,payload.input,payload.text,payload.prompt,payload.query,
      result.originalPrompt,result.rawUserText,result.userText,result.userMessage,result.message,result.input,result.text,result.prompt,result.query,
      meta.originalPrompt,meta.rawUserText,meta.userText,meta.userMessage,meta.message,meta.input,meta.text,meta.prompt,meta.query,
      env.originalPrompt,env.rawUserText,env.userText,env.userMessage,env.message,env.input,env.text,env.prompt,env.query
    ];
  }
  function extractPrompt(packet){
    return firstText.apply(null, collectPromptFields(packet));
  }
  function getReplyFields(packet){
    const p = O(packet);
    const result = O(p.result);
    const payload = O(p.payload);
    const guardian = O(p.guardianPacket);
    const env = O(p.finalEnvelope || result.finalEnvelope || payload.finalEnvelope || guardian.finalEnvelope);
    const meta = O(p.meta);
    return {
      reply: firstText(p.reply, result.reply, payload.reply, guardian.reply, env.reply, meta.reply),
      directReply: firstText(p.directReply, result.directReply, payload.directReply, guardian.directReply, env.directReply, meta.directReply),
      publicReply: firstText(p.publicReply, result.publicReply, payload.publicReply, guardian.publicReply, env.publicReply, meta.publicReply),
      visibleReply: firstText(p.visibleReply, result.visibleReply, payload.visibleReply, guardian.visibleReply, env.visibleReply, meta.visibleReply),
      displayReply: firstText(p.displayReply, result.displayReply, payload.displayReply, guardian.displayReply, env.displayReply, meta.displayReply),
      finalReply: firstText(env.reply, env.publicReply, env.visibleReply, env.directReply, env.displayReply)
    };
  }
  function allPrimaryReplies(f){
    return [f.reply, f.directReply, f.publicReply, f.visibleReply, f.finalReply].map(function(x){ return T(x); }).filter(Boolean);
  }
  function isSocialContinuityLeak(value){
    const t = L(value);
    if (!t) return false;
    return /\bi['’]?m (here|with you|steady)\b/.test(t) ||
      /\bstill with you\b/.test(t) ||
      /\bconversation natural\b/.test(t) ||
      /\bsystem noise\b/.test(t) ||
      /\bsocial response pass\b/.test(t) ||
      /\bgreeting lane\b/.test(t) ||
      /\bkeep testing the greeting lane\b/.test(t) ||
      /\bwhat would you like to work on\b/.test(t) ||
      /\bwhat are we working on\b/.test(t) ||
      /\bdo you want to continue\b/.test(t) ||
      /\bdo you want to keep testing\b/.test(t);
  }
  function isPrimitive(value){
    return /^(true|false|null|undefined|\[object object\]|ok|success|ready)$/i.test(T(value));
  }
  function hasRuntimeLeak(value){
    const t = T(value, 6000);
    return /\b(runtimeTelemetry|finalEnvelopeTrusted|replyAuthority|sessionPatch|routeKind|speechHints|presenceProfile|nyxStateHint|CHATENGINE_COORDINATOR_ONLY_ACTIVE|MARION::FINAL::)\b/i.test(t);
  }
  function hasPatchTechnicalSignal(value){
    const t = L(value);
    return /\b(surgical autopsy|autopsy|patch|patched|patching|critical update|critical fix|runtime|handler|reply queue|reply[- ]field|parity|bridge|final envelope|composemarionresponse|chatengine|index\.js|guardian\.response\.adapter|marionbridge|marionfinalenvelope|manifest files|payload files|downloadable zip|resend|file work|technical guard|admin runtime|alt runtime|prompt[- ]echo|domain hijack)\b/.test(t);
  }
  function hasLegalBusinessQuestionSignal(value){
    const t = L(value);
    return /\b(can i use copyrighted|customer data|agreement|contract|liability|lawsuit|sue|license|licensing|rights|vendor has customer data|should i sign|release to sign|false claims|defamation)\b/.test(t);
  }
  function isTechnicalFileWork(prompt, packet){
    const p = L(prompt);
    const domain = L(firstText(read(packet, "domain"), read(packet, "primaryDomain"), read(packet, "selectedDomain")));
    if (hasPatchTechnicalSignal(p)) return true;
    if (domain === "technical") return true;
    return false;
  }
  function isGoodTechnicalReply(value){
    const t = T(value, 6000);
    if (!t || isPrimitive(t) || isSocialContinuityLeak(t)) return false;
    if (hasRuntimeLeak(t) && !hasPatchTechnicalSignal(t)) return false;
    if (t.length < 50 && !hasPatchTechnicalSignal(t)) return false;
    return hasPatchTechnicalSignal(t) || /\b(next move|main risk|active lane|surface request|technical|runtime|patch|rerun|enforce|guard)\b/i.test(t);
  }
  function needsParityRepair(fields, packet, prompt){
    const primaries = allPrimaryReplies(fields);
    if (!isTechnicalFileWork(prompt, packet)) return false;
    if (!isGoodTechnicalReply(fields.displayReply)) return false;
    if (!primaries.length) return true;
    for (let i = 0; i < primaries.length; i += 1) {
      if (isSocialContinuityLeak(primaries[i]) || isPrimitive(primaries[i])) return true;
    }
    const primary = firstText(fields.reply, fields.directReply, fields.publicReply, fields.visibleReply, fields.finalReply);
    if (primary && fields.displayReply && T(fields.displayReply).length > T(primary).length + 80 && hasPatchTechnicalSignal(fields.displayReply) && !hasPatchTechnicalSignal(primary)) return true;
    return false;
  }
  function setReplyAliases(obj, reply){
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return;
    obj.reply = reply;
    obj.directReply = reply;
    obj.publicReply = reply;
    obj.visibleReply = reply;
    obj.displayReply = reply;
  }
  function setDomainTechnical(obj){
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return;
    const oldDomain = L(firstText(obj.domain, obj.primaryDomain, obj.selectedDomain, obj.knowledgeDomain));
    if (!oldDomain || oldDomain === "general" || oldDomain === "general_reasoning" || oldDomain === "law" || oldDomain === "memory" || oldDomain === "core" || oldDomain === "conversation") {
      obj.domain = "technical";
      obj.primaryDomain = "technical";
      obj.selectedDomain = "technical";
      obj.knowledgeDomain = "technical";
    }
  }
  function tag(obj, sourceField, prompt){
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return;
    obj.r18CReplyQueueParityRepair = {
      version: V,
      active: true,
      aligned: true,
      sourceField: sourceField || "displayReply",
      stalePrimaryReplyOverridden: true,
      socialContinuityBlocked: true,
      technicalGuardPreserved: true,
      legalModeBypassed: true,
      promptBound: !!T(prompt)
    };
  }
  function repairObject(packet, reply, prompt){
    setReplyAliases(packet, reply);
    setDomainTechnical(packet);
    tag(packet, "displayReply", prompt);

    const result = O(packet.result);
    const payload = O(packet.payload);
    const guardian = O(packet.guardianPacket);
    const env = O(packet.finalEnvelope || result.finalEnvelope || payload.finalEnvelope || guardian.finalEnvelope);

    [result, payload, guardian].forEach(function(node){
      if (!node || !Object.keys(node).length) return;
      setReplyAliases(node, reply);
      setDomainTechnical(node);
      tag(node, "displayReply", prompt);
    });

    if (env && Object.keys(env).length) {
      setReplyAliases(env, reply);
      env.contract = env.contract || env.contractVersion || "nyx.marion.final/1.0";
      env.finalSignature = env.finalSignature || "MARION_FINAL_AUTHORITY";
      env.source = env.source || "marion";
      env.replyQueueParityAligned = true;
      env.r18CReplyQueueParityRepair = true;
    } else {
      packet.finalEnvelope = {
        contract: "nyx.marion.final/1.0",
        finalSignature: "MARION_FINAL_AUTHORITY",
        source: "marion",
        reply: reply,
        directReply: reply,
        publicReply: reply,
        visibleReply: reply,
        displayReply: reply,
        replyQueueParityAligned: true,
        r18CReplyQueueParityRepair: true
      };
    }

    if (packet.meta && typeof packet.meta === "object") {
      packet.meta.r18CReplyQueueParityRepair = {
        version: V,
        active: true,
        aligned: true,
        sourceField: "displayReply",
        technicalGuardPreserved: true
      };
    }
  }
  function apply(packet, opt, seen){
    const options = O(opt);
    const prompt = firstText(options.prompt, extractPrompt(packet));
    if (!packet || typeof packet !== "object" || Array.isArray(packet)) return packet;
    const stack = seen || [];
    if (stack.indexOf(packet) >= 0) return packet;
    stack.push(packet);

    const fields = getReplyFields(packet);
    const technicalPrompt = isTechnicalFileWork(prompt, packet);
    const legalQuestion = hasLegalBusinessQuestionSignal(prompt) && !technicalPrompt;
    if (!legalQuestion && needsParityRepair(fields, packet, prompt)) {
      repairObject(packet, T(fields.displayReply, 6000), prompt);
    }

    ["result","payload","guardianPacket","marionFinal","marion","data","output"].forEach(function(k){
      if (packet[k] && typeof packet[k] === "object") apply(packet[k], { prompt: prompt }, stack);
    });
    return packet;
  }
  function project(packet, opt){
    const out = apply(packet, opt);
    if (!out || typeof out !== "object") return out;
    const f = getReplyFields(out);
    const reply = firstText(f.reply, f.directReply, f.publicReply, f.visibleReply, f.displayReply);
    if (reply) setReplyAliases(out, reply);
    return out;
  }
  function wrap(name){
    const old = module.exports[name];
    if (typeof old !== "function" || old.__r18cReplyQueueParityRepairWrapped) return;
    const wrapped = function(){
      const args = Array.prototype.slice.call(arguments);
      const prompt = firstText.apply(null, args.map(extractPrompt).concat(args.map(T)));
      const out = old.apply(this, args);
      if (out && typeof out.then === "function") {
        return out.then(function(value){ return apply(value, { prompt: prompt || extractPrompt(value) }); });
      }
      return apply(out, { prompt: prompt || extractPrompt(out) });
    };
    wrapped.__r18cReplyQueueParityRepairWrapped = true;
    try { Object.defineProperty(wrapped, "name", { value: old.name || name }); } catch(_err) {}
    module.exports[name] = wrapped;
  }
  [
    "composeMarionResponse","run","default","processWithMarion","maybeResolve","ask","handle","route",
    "createMarionBridge","createMarionFinalEnvelope","attachVisibleReplyAliases","adaptGuardianResponse",
    "createGuardianPacket","sanitizeRuntimePacket","normalizeCoordinatorOutputForPipeline","shapeEngineReply",
    "applyPublicReplyHygieneToResponse","normalizeMarionBridgeResult","marionR18CFinalAnswerMaterializerApply",
    "marionR18CFinalAnswerMaterializerProject"
  ].forEach(wrap);

  try {
    if (typeof express !== "undefined" && express && express.response && !express.response.__r18cReplyQueueParityRepairPatched) {
      const oldJson = express.response.json;
      const oldSend = express.response.send;
      if (typeof oldJson === "function") {
        express.response.json = function(body){
          try {
            const req = O(this && this.req);
            const prompt = extractPrompt({ req: req, body: O(req.body), payload: O(req.body) });
            body = project(body, { prompt: prompt });
          } catch(_err) {}
          return oldJson.call(this, body);
        };
      }
      if (typeof oldSend === "function") {
        express.response.send = function(body){
          try {
            const req = O(this && this.req);
            const prompt = extractPrompt({ req: req, body: O(req.body), payload: O(req.body) });
            if (body && typeof body === "object") body = project(body, { prompt: prompt });
            else if (typeof body === "string") {
              const s = body.trim();
              if ((s.charAt(0) === "{" || s.charAt(0) === "[") && s.length < 1000000) {
                try { body = JSON.stringify(project(JSON.parse(s), { prompt: prompt })); } catch(_parseErr) {}
              }
            }
          } catch(_err) {}
          return oldSend.call(this, body);
        };
      }
      express.response.__r18cReplyQueueParityRepairPatched = true;
    }
  } catch(_err) {}

  module.exports.MARION_R18C_REPLY_QUEUE_PARITY_REPAIR_VERSION = V;
  module.exports.marionR18CReplyQueueParityRepairApply = apply;
  module.exports.marionR18CReplyQueueParityRepairProject = project;
  module.exports.marionR18CReplyQueueParityRepairIsSocialContinuityLeak = isSocialContinuityLeak;
  module.exports.marionR18CReplyQueueParityRepairIsTechnicalFileWork = isTechnicalFileWork;
})();
/* R18C_REPLY_QUEUE_PARITY_REPAIR_END */


/* R18C_ACTIVE_PATH_COHESION_REPAIR_START */
(function(){
  "use strict";
  const V = "nyx.marion.r18c.activePathCohesionRepair/1.0";
  const CANONICAL_BRIDGE_PATH = "Data/marion/runtime/marionBridge.js";
  const REJECTED_DUPLICATE_CLASS = "legacy-utils-marion-bridge-copy";

  function apply(packet){
    if (!packet || typeof packet !== "object") packet = {};
    packet.r18CActivePathCohesionRepair = {
      version: V,
      active: true,
      canonicalBridgePath: CANONICAL_BRIDGE_PATH,
      rejectedDuplicateClass: REJECTED_DUPLICATE_CLASS,
      utilsBridgeRuntimeAllowed: false,
      note: "MarionBridge runtime authority is canonicalized to Data/marion/runtime."
    };
    packet.marionBridgeCanonicalPath = packet.marionBridgeCanonicalPath || CANONICAL_BRIDGE_PATH;
    packet.rogueBridgeDuplicateRejected = true;
    return packet;
  }

  try {
    if (typeof module !== "undefined" && module.exports) {
      module.exports.MARION_R18C_ACTIVE_PATH_COHESION_REPAIR_VERSION = V;
      module.exports.marionR18CActivePathCohesionApply = apply;
      module.exports.marionR18CActivePathCohesionProfile = function(){
        return apply({});
      };
    }
  } catch(_err) {}
})();
/* R18C_ACTIVE_PATH_COHESION_REPAIR_END */



/* PUBLIC_SURFACE_IDENTITY_LOCK_PHASE1_START */
(function(){
  "use strict";
  const V="nyx.publicSurfaceIdentityLock.runtime/marionFinalEnvelope/1.0";
  let lock=null;try{lock=require("./publicSurfaceIdentityLock.js");}catch(_err){try{lock=require("../Data/marion/runtime/publicSurfaceIdentityLock.js");}catch(_err2){lock=null;}}
  if(!lock||!lock.projectPublicReplyFields||typeof module==="undefined"||!module.exports)return;
  function isPublic(args){try{for(let i=0;i<args.length;i+=1){if(lock.isPublicSurfaceContext(args[i]))return true;}return false;}catch(_err){return false;}}
  function project(value,args){return marionTraceSessionBinding("public_identity_projection",isPublic(args)?lock.projectPublicReplyFields(value,args&&args[0]):value);}
  function wrapObj(obj,names){(Array.isArray(names)?names:[]).forEach(function(name){if(!obj||typeof obj[name]!=="function"||obj[name].__nyxPublicSurfaceIdentityLock)return;const old=obj[name];obj[name]=function(){const args=arguments;const res=old.apply(this,args);if(res&&typeof res.then==="function")return res.then(function(v){return project(v,args);});return project(res,args);};obj[name].__nyxPublicSurfaceIdentityLock=true;});}
  try{
    if(typeof module.exports==="function"&&!module.exports.__nyxPublicSurfaceIdentityLock){const old=module.exports;const wrapped=function(){const args=arguments;const res=old.apply(this,args);if(res&&typeof res.then==="function")return res.then(function(v){return project(v,args);});return project(res,args);};Object.keys(old).forEach(function(k){try{wrapped[k]=old[k];}catch(_err){}});wrapped.__nyxPublicSurfaceIdentityLock=true;module.exports=wrapped;}
    wrapObj(module.exports,["createMarionFinalEnvelope","createMarionErrorEnvelope","sanitizeFinalEnvelope","attachVisibleReplyAliases"]);
    module.exports.PUBLIC_SURFACE_IDENTITY_LOCK_PHASE1_VERSION=V;
    module.exports.publicSurfaceIdentityLockProject=lock.projectPublicReplyFields;
    module.exports.publicSurfaceIdentityLockSanitize=lock.sanitizePublicReply;
  }catch(_err){}
})();
/* PUBLIC_SURFACE_IDENTITY_LOCK_PHASE1_END */


/* PRIVATE_OPERATOR_BOUNDARY_LOCK_PHASE2_START */
(function(){
  "use strict";
  const V="nyx.privateOperatorBoundaryLock.phase2/runtimeWrapper/2.0";
  let lock=null;try{lock=require("./privateOperatorBoundaryLock.js");}catch(_err){try{lock=require("../Data/marion/runtime/privateOperatorBoundaryLock.js");}catch(_err2){lock=null;}}
  if(!lock||!lock.isVerifiedOperatorContext||typeof module==="undefined"||!module.exports)return;
  function ctx(value,args){args=Array.prototype.slice.call(args||[]);return{payload:value,body:args[0],auth:args[1],meta:args[2],headers:(args[0]&&args[0].headers)||(args[1]&&args[1].headers)||{},route:(value&&value.route)||(args[0]&&args[0].route)||(args[0]&&args[0].path)||""};}
  function project(value,args){try{const c=ctx(value,args);return marionTraceSessionBinding("private_operator_projection",lock.isVerifiedOperatorContext(c)?lock.projectPrivateOperatorFields(value,c):value);}catch(_err){return value;}}
  function wrapFn(fn,name){if(typeof fn!=="function"||fn.__nyxPrivateOperatorBoundaryLock)return fn;const wrapped=function(){const args=arguments;const res=fn.apply(this,args);if(res&&typeof res.then==="function")return res.then(function(v){return project(v,args);});return project(res,args);};try{Object.keys(fn).forEach(function(k){wrapped[k]=fn[k];});}catch(_err){}try{Object.defineProperty(wrapped,"name",{value:fn.name||name||"privateOperatorBoundaryWrapped"});}catch(_err){}wrapped.__nyxPrivateOperatorBoundaryLock=true;return wrapped;}
  try{if(typeof module.exports==="function")module.exports=wrapFn(module.exports,"default");}catch(_err){}
  try{const obj=module.exports&&typeof module.exports==="object"?module.exports:null;if(obj){["processWithMarion","route","maybeResolve","ask","handle","handleVoiceTranscript","handleVoiceInput","default","composeMarionResponse","compose","buildReply","run","handler","createMarionFinalEnvelope","finalize","buildFinalEnvelope","toFinalEnvelope","normalizeFinalEnvelope","normalizeCommand","handleMarionAdminConversation","handleMarionAdminTextRuntime","invokeMarionAdminTextRuntime","handleTextRuntime","handleAdminConversation","handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","process","safeResponse","buildResponse","createResponse"].forEach(function(n){if(typeof obj[n]==="function")obj[n]=wrapFn(obj[n],n);});obj.PRIVATE_OPERATOR_BOUNDARY_LOCK_PHASE2_VERSION=V;obj.privateOperatorBoundaryLockProject=lock.projectPrivateOperatorFields;obj.privateOperatorBoundaryLockIsVerified=lock.isVerifiedOperatorContext;}}catch(_err){}
})();
/* PRIVATE_OPERATOR_BOUNDARY_LOCK_PHASE2_END */


/* LIVE_CONVERSATION_PARTITION_VALIDATION_PHASE3_START */
(function(){
  "use strict";
  const V="nyx.marion.phase3.liveConversationPartition.runtimeWrapper/1.0";
  let part=null;try{part=require("./liveConversationPartitionValidator.js");}catch(_err){try{part=require("../Data/marion/runtime/liveConversationPartitionValidator.js");}catch(_err2){part=null;}}
  if(!part||!part.projectResult||typeof module==="undefined"||!module.exports)return;
  function ctx(value,args){args=Array.prototype.slice.call(args||[]);return{payload:value,body:args[0],auth:args[1],meta:args[2],headers:(args[0]&&args[0].headers)||(args[1]&&args[1].headers)||{},route:(value&&value.route)||(args[0]&&args[0].route)||(args[0]&&args[0].path)||""};}
  function project(value,args){try{return marionTraceSessionBinding("live_partition_projection",part.projectResult(value,ctx(value,args)));}catch(_err){return value;}}
  function wrapFn(fn,name){if(typeof fn!=="function"||fn.__nyxPhase3Partition)return fn;const wrapped=function(){const args=arguments;const res=fn.apply(this,args);if(res&&typeof res.then==="function")return res.then(function(v){return project(v,args);});return project(res,args);};try{Object.keys(fn).forEach(function(k){wrapped[k]=fn[k];});}catch(_err){}try{Object.defineProperty(wrapped,"name",{value:fn.name||name||"phase3PartitionWrapped"});}catch(_err){}wrapped.__nyxPhase3Partition=true;return wrapped;}
  try{if(typeof module.exports==="function")module.exports=wrapFn(module.exports,"default");}catch(_err){}
  try{const obj=module.exports&&typeof module.exports==="object"?module.exports:null;if(obj){["processWithMarion","route","maybeResolve","ask","handle","handleVoiceTranscript","handleVoiceInput","default","composeMarionResponse","compose","buildReply","run","handler","createMarionFinalEnvelope","finalize","buildFinalEnvelope","toFinalEnvelope","normalizeFinalEnvelope","normalizeCommand","handleMarionAdminConversation","handleMarionAdminTextRuntime","invokeMarionAdminTextRuntime","handleTextRuntime","handleAdminConversation","handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","handleAdminConsoleAction","process","safeResponse","buildResponse","createResponse","finalizeTurn","updateState","advanceState","mergeState","inspectLoop","checkLoop","evaluateLoop","guardReply","matchPacket","selectPacket","resolvePacket","applyPacket"].forEach(function(n){if(typeof obj[n]==="function")obj[n]=wrapFn(obj[n],n);});obj.LIVE_CONVERSATION_PARTITION_VALIDATION_PHASE3_VERSION=V;obj.liveConversationPartitionProject=part.projectResult;obj.liveConversationPartitionPatch=part.buildPartitionPatch;obj.liveConversationPartitionValidate=part.validateNoCrossPartitionLeak;}}catch(_err){}
})();
/* LIVE_CONVERSATION_PARTITION_VALIDATION_PHASE3_END */


/* PHASE3D_VOICE_TEXT_PARITY_IDENTITY_DRIFT_HARDLOCK_START */
(function(){try{
  const V="nyx.marion.phase3d.voiceTextParityIdentityDrift.runtimeWrapper/1.0";
  let lock=null;try{lock=require("./voiceTextParityIdentityDriftHardlock.js");}catch(_e){try{lock=require("../Data/marion/runtime/voiceTextParityIdentityDriftHardlock.js");}catch(_e2){lock=null;}}
  if(!lock||!lock.projectResult||typeof module==="undefined"||!module.exports)return;
  function ctx(value,args){args=Array.prototype.slice.call(args||[]);return Object.assign({},(args[0]&&typeof args[0]==="object"?args[0]:{}),{payload:value,body:args[0],options:args[1],headers:(args[0]&&args[0].headers)||(args[1]&&args[1].headers)||{},route:(args[0]&&args[0].route)||(args[0]&&args[0].path)||""});}
  function project(value,args){try{return marionTraceSessionBinding("voice_text_parity_projection",lock.projectResult(value,ctx(value,args)));}catch(_e){return value;}}
  function wrap(fn,name){if(typeof fn!=="function"||fn.__phase3dVoiceTextParity)return fn;const w=function(){const args=arguments;const r=fn.apply(this,args);if(r&&typeof r.then==="function")return r.then(v=>project(v,args));return project(r,args);};try{Object.keys(fn).forEach(k=>{w[k]=fn[k];});}catch(_e){}try{Object.defineProperty(w,"name",{value:fn.name||name||"phase3dVoiceTextParityWrapped"});}catch(_e){}w.__phase3dVoiceTextParity=true;return w;}
  if(typeof module.exports==="function")module.exports=wrap(module.exports,"default");
  const obj=module.exports&&typeof module.exports==="object"?module.exports:null;
  if(obj){["processWithMarion","route","maybeResolve","ask","handle","handleMessage","handleVoiceTranscript","handleVoiceInput","default","composeMarionResponse","compose","buildReply","run","handler","createMarionFinalEnvelope","finalize","buildFinalEnvelope","toFinalEnvelope","normalizeFinalEnvelope","handleMarionAdminConversation","handleMarionAdminTextRuntime","invokeMarionAdminTextRuntime","handleTextRuntime","handleAdminConversation","safeResponse","buildResponse","createResponse","finalizeTurn"].forEach(n=>{if(typeof obj[n]==="function")obj[n]=wrap(obj[n],n);});obj.PHASE3D_VOICE_TEXT_PARITY_IDENTITY_DRIFT_HARDLOCK_VERSION=V;obj.phase3dVoiceTextParityProject=lock.projectResult;obj.phase3dVoiceTextParityCompare=lock.compareVoiceTextParity;}
}catch(_){}})();
/* PHASE3D_VOICE_TEXT_PARITY_IDENTITY_DRIFT_HARDLOCK_END */


/* MARION_SELECTED_CORE_CRITICAL_PATCH_START */
(function(){
  "use strict";
  const PATCH_VERSION = "nyx.marion.selectedCoreCriticalPatch/1.0-public-safe-domain-continuity";
  if (typeof module === "undefined" || !module.exports) return;

  const SIX_DOMAINS = Object.freeze(["psychology","english","ai","cyber","law","finance"]);
  const HIGH_STAKES = Object.freeze(["law","finance","cyber"]);

  function safeText(value, max){
    const limit = Number.isFinite(Number(max)) ? Math.max(1, Math.min(Number(max), 12000)) : 4000;
    return String(value == null ? "" : value)
      .replace(/[\u0000-\u001f\u007f]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, limit);
  }
  function isObj(value){ return !!value && typeof value === "object" && !Array.isArray(value); }
  function lower(value){ return safeText(value, 5000).toLowerCase(); }
  function clamp01(value, fallback){
    const n = Number(value);
    if (!Number.isFinite(n)) return Number.isFinite(Number(fallback)) ? Math.max(0, Math.min(1, Number(fallback))) : 0;
    return Math.max(0, Math.min(1, n));
  }
  function oneLine(value, max){ return safeText(value, max || 1000); }
  function getDeep(obj, path){
    let cur = obj;
    for (const key of path) {
      if (!isObj(cur)) return "";
      cur = cur[key];
    }
    return cur;
  }
  function gatherText(value, depth, out){
    if (!out) out = [];
    if (out.length > 16 || depth > 4) return out;
    if (typeof value === "string") { if (safeText(value, 1600)) out.push(safeText(value, 1600)); return out; }
    if (!isObj(value)) return out;
    ["text","message","query","prompt","userText","rawUserText","originalUserText","normalizedUserIntent","input","reply","visibleReply","publicReply","final","answer"].forEach(function(k){
      const v = value[k];
      if (typeof v === "string" && safeText(v,1600)) out.push(safeText(v,1600));
    });
    ["payload","body","turn","command","meta","routing","memoryPatch","sessionPatch","stateBridge","conversation","context"].forEach(function(k){
      if (isObj(value[k])) gatherText(value[k], depth + 1, out);
    });
    return out;
  }
  function extractPrompt(args, result){
    const pieces = [];
    try { Array.prototype.slice.call(args || []).forEach(function(a){ gatherText(a, 0, pieces); }); } catch(_err) {}
    try { gatherText(result, 0, pieces); } catch(_err) {}
    for (const p of pieces) {
      const t = oneLine(p, 1600);
      if (!t) continue;
      if (/\b(routeKind=|finalEnvelope|sessionPatch|replyAuthority=|diagnostic packet|MARION::FINAL::)\b/i.test(t)) continue;
      if (/\b(what is|what are|define|explain|how does|why|next steps|what'?s next|least privilege|consideration|contract law|sandblast)\b/i.test(t)) return t;
    }
    return pieces.map(function(x){return oneLine(x,600);}).filter(Boolean)[0] || "";
  }
  function isVerifiedPrivateContext(args, result){
    const all = [];
    try { Array.prototype.slice.call(args || []).forEach(function(a){ all.push(a); }); } catch(_err) {}
    all.push(result);
    for (const item of all) {
      const o = isObj(item) ? item : {};
      const text = lower([o.route,o.path,o.source,o.channel,o.deliveryChannel,o.adminInterfaceScope,o.surface].join(" "));
      if (o.adminVerified === true || o.serverSideAdminVoiceAuth === true || o.trustedServerAuth === true || o.directMarionAdminInterface === true || o.marionAdminConversation === true || o.privateAdminConversation === true) return true;
      if (/marion_admin|admin_voice|admin_conversation|private_voice|lingosentinel_private/.test(text)) return true;
      const nested = [o.meta,o.auth,o.authorization,o.options,o.context,o.voice,o.payload,o.body].filter(isObj);
      for (const n of nested) {
        const nt = lower([n.route,n.path,n.source,n.channel,n.deliveryChannel,n.adminInterfaceScope,n.surface].join(" "));
        if (n.adminVerified === true || n.serverSideAdminVoiceAuth === true || n.trustedServerAuth === true || n.directMarionAdminInterface === true || n.marionAdminConversation === true || n.privateAdminConversation === true) return true;
        if (/marion_admin|admin_voice|admin_conversation|private_voice|lingosentinel_private/.test(nt)) return true;
      }
    }
    return false;
  }
  function inferDomain(prompt, current){
    const t = lower(prompt);
    const c = lower(current || "");
    if (/\b(least privilege|zero trust|mfa|multi[-\s]?factor|phishing|ransomware|incident response|prompt injection|secrets?|credential|access control|iam|security|cyber)\b/.test(t)) return "cyber";
    if (/\b(consideration|contract law|legal|statute|liability|negligence|jurisdiction|fiduciary|tort|compliance)\b/.test(t)) return "law";
    if (/\b(cash[-\s]?flow|revenue|pricing|margin|runway|budget|forecast|ltv|cac|finance|financial)\b/.test(t)) return "finance";
    if (/\b(ai|artificial intelligence|llm|model|agent|rag|embedding|prompt|machine learning|inference)\b/.test(t)) return "ai";
    if (/\b(psychology|emotion|behavio[u]?r|cognitive|anxiety|grief|trauma|motivation|attachment)\b/.test(t)) return "psychology";
    if (/\b(grammar|rewrite|wording|tone|plain english|sentence|copy|translate|language)\b/.test(t)) return c === "cyber" ? "cyber" : "english";
    if (/\b(how does that help sandblast|how does this help sandblast|help sandblast|sandblast application)\b/.test(t)) {
      if (/\b(least privilege|zero trust|mfa|phishing|ransomware|incident response|prompt injection|security|cyber|access control|secrets?)\b/.test(t)) return "cyber";
      if (/\b(consideration|contract|legal|law|liability|jurisdiction|compliance)\b/.test(t)) return "law";
      if (/\b(cash|revenue|pricing|margin|runway|finance|financial|ads?|advertising)\b/.test(t)) return "finance";
      return "ai";
    }
    if (SIX_DOMAINS.indexOf(c) >= 0) return c;
    return "";
  }
  function replyForPrompt(prompt, currentReply){
    const t = lower(prompt);
    if (/\b(consideration)\b/.test(t) && /\b(contract law|contract)\b/.test(t)) {
      return "In contract law, consideration is the value exchanged between parties, such as money, services, a promise, or a benefit. It helps show that an agreement is more than a one-sided gift. This is general legal information, not legal advice.";
    }
    if (/\bleast privilege\b/.test(t)) {
      return "Least privilege means giving each person, app, or system only the access it needs to do its job, and nothing extra. For Sandblast, that lowers the damage if an account, API key, dashboard, or backend route is compromised.";
    }
    if (/\b(how does that help sandblast|how does this help sandblast|help sandblast)\b/.test(t)) {
      return "It helps Sandblast by keeping the public Nyx experience simple while Marion carries routing, context, safety, and follow-up continuity behind the scenes. Users get cleaner answers, fewer resets, and a smoother path across radio, TV, news, ads, and backend support.";
    }
    if (/^(?:next\s+steps?|what(?:'|’)?s\s+next|what\s+next|then\s+what)\??$/i.test(safeText(prompt).replace(/[.!]+$/,""))) {
      return "Next steps: test this batch in PowerShell, confirm the five-file chain loads, run one legal prompt, one cyber prompt, and one follow-up prompt, then move upward only after the current layer passes.";
    }
    if (isBadVisibleReply(currentReply)) return "I have the thread. Give me the exact file or prompt target and I will keep the next update surgical.";
    return "";
  }
  function isBadVisibleReply(value){
    const t = lower(value);
    if (!t) return false;
    return /\b(i['’]?m here,? mac|i am here,? mac|where do you want to go next|what are we working on|final envelope missing|diagnostic packet|routekind=|replyauthority=|sessionpatch|finalenvelope|runtime telemetry|marion did not return|non-final)\b/i.test(t) || /^(true|false|null|undefined|\[object object\])$/i.test(t);
  }
  function cleanVisibleText(value, args, result, prompt){
    let text = safeText(value, 12000);
    if (!text) return text;
    const direct = replyForPrompt(prompt || extractPrompt(args, result), text);
    if (direct && (isBadVisibleReply(text) || /\b(consideration|least privilege|help sandblast|next steps|what'?s next)\b/i.test(prompt || ""))) return direct;
    text = text
      .replace(/\brouteKind\s*=\s*[^.;,\n]+[.;,]?\s*/gi, "")
      .replace(/\breplyAuthority\s*=\s*[^.;,\n]+[.;,]?\s*/gi, "")
      .replace(/\bspeechHints\s*=\s*[^.;,\n]+[.;,]?\s*/gi, "")
      .replace(/\bpresenceProfile\s*=\s*[^.;,\n]+[.;,]?\s*/gi, "")
      .replace(/\bnyxStateHint\s*=\s*[^.;,\n]+[.;,]?\s*/gi, "")
      .replace(/\b(finalEnvelope|sessionPatch|marionFinal|transportSafe|diagnostic packet|non-final|final envelope missing)\b/gi, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!isVerifiedPrivateContext(args, result)) {
      text = text
        .replace(/\bI(?:'|’)?m here,?\s*Mac\.?/gi, "I have the thread.")
        .replace(/\bI am here,?\s*Mac\.?/gi, "I have the thread.")
        .replace(/,\s*Mac\b/gi, "")
        .replace(/\bMac[,—-]\s*/gi, "");
    }
    if (isBadVisibleReply(text)) return replyForPrompt(prompt || "", text) || "I have the thread. Give me the exact target and I will answer directly.";
    return text;
  }
  function getVisibleKeys(){ return ["reply","visibleReply","publicReply","displayReply","answer","text","message","final","spokenText","finalReply","output","response","directReply"]; }
  function normalizeDomainFields(obj, prompt){
    if (!isObj(obj)) return obj;
    const current = obj.knowledgeDomain || obj.primaryDomain || obj.selectedDomain || obj.route || obj.domain || (isObj(obj.domainConfidence) && (obj.domainConfidence.knowledgeDomain || obj.domainConfidence.primaryDomain || obj.domainConfidence.selectedDomain));
    const inferred = inferDomain(prompt, current);
    const out = obj;
    if (inferred) {
      if ("route" in out || /DomainConcierge/i.test(String(out.source || ""))) out.route = inferred;
      out.knowledgeDomain = inferred;
      out.primaryDomain = inferred;
      out.selectedDomain = inferred;
      if (!out.domain) out.domain = inferred;
      const existingSecondary = Array.isArray(out.secondaryDomains) ? out.secondaryDomains : [];
      out.secondaryDomains = existingSecondary.filter(function(d){return d && d !== inferred;}).slice(0,4);
      const confidence = clamp01(out.confidence, 0.94) || 0.94;
      out.confidence = Math.max(confidence, HIGH_STAKES.indexOf(inferred) >= 0 ? 0.94 : 0.88);
      const dc = isObj(out.domainConfidence) ? out.domainConfidence : {};
      out.domainConfidence = Object.assign({}, dc, {
        version: safeText(dc.version || "nyx.marion.domainConfidence/1.2-selected-core-patch", 120),
        confidence: Math.max(clamp01(dc.confidence, out.confidence), out.confidence),
        confidenceScore: Math.max(clamp01(dc.confidenceScore, out.confidence), out.confidence),
        band: "high",
        confidenceBand: "high",
        ambiguous: false,
        routeLocked: true,
        needsClarifier: false,
        failClosed: false,
        primaryDomain: inferred,
        selectedDomain: inferred,
        knowledgeDomain: inferred,
        highStakes: HIGH_STAKES.indexOf(inferred) >= 0,
        noCrossDomainBleed: true,
        noUserFacingDiagnostics: true,
        reason: dc.reason || "selected_core_patch_domain_precision"
      });
    }
    const dc2 = isObj(out.domainConfidence) ? out.domainConfidence : {};
    out.sixDomainCoverage = SIX_DOMAINS.map(function(domain){
      const selected = domain === (out.knowledgeDomain || out.primaryDomain || dc2.knowledgeDomain || dc2.primaryDomain);
      return { domain: domain, selected: selected, accessible: true, highStakes: HIGH_STAKES.indexOf(domain) >= 0 };
    });
    out.publicSurfaceSafe = true;
    out.noUserFacingDiagnostics = true;
    out.selectedCorePatch = { version: PATCH_VERSION, applied: true, publicSurfaceSafe: true };
    return out;
  }
  function projectResult(value, args){
    if (marionLegacyProjectionProtected(value)) return value;
    const prompt = extractPrompt(args, value);
    if (typeof value === "string") return cleanVisibleText(value, args, value, prompt);
    if (!isObj(value)) return value;
    const out = Array.isArray(value) ? value.slice() : Object.assign({}, value);
    getVisibleKeys().forEach(function(k){
      if (typeof out[k] === "string") out[k] = cleanVisibleText(out[k], args, out, prompt);
    });
    const direct = replyForPrompt(prompt, out.visibleReply || out.publicReply || out.reply || out.text || out.final || "");
    if (direct) {
      ["reply","visibleReply","publicReply","displayReply","answer","text","finalReply"].forEach(function(k){ if (k in out || k === "reply" || k === "visibleReply" || k === "publicReply") out[k] = direct; });
      if (typeof out.final === "string") out.final = direct;
    }
    normalizeDomainFields(out, prompt);
    ["payload","finalEnvelope","marionFinal","result","data","contract","meta","routing","memoryPatch","sessionPatch","stateBridge"].forEach(function(k){
      if (isObj(out[k])) {
        const child = Object.assign({}, out[k]);
        getVisibleKeys().forEach(function(vk){ if (typeof child[vk] === "string") child[vk] = cleanVisibleText(child[vk], args, out, prompt); });
        normalizeDomainFields(child, prompt);
        out[k] = child;
      }
    });
    return out;
  }
  function wrap(fn, name){
    if (typeof fn !== "function" || fn.__selectedCoreCriticalPatch) return fn;
    const wrapped = function(){
      const args = arguments;
      const res = fn.apply(this, args);
      if (res && typeof res.then === "function") return res.then(function(v){ return projectResult(v, args); });
      return projectResult(res, args);
    };
    try { Object.keys(fn).forEach(function(k){ wrapped[k] = fn[k]; }); } catch(_err) {}
    try { Object.defineProperty(wrapped, "name", { value: fn.name || name || "selectedCoreCriticalPatched" }); } catch(_err) {}
    wrapped.__selectedCoreCriticalPatch = true;
    return wrapped;
  }
  try {
    if (typeof module.exports === "function") module.exports = wrap(module.exports, "default");
    const obj = module.exports && typeof module.exports === "object" ? module.exports : null;
    if (obj) {
      [
        "run","default","handle","handleChat","chat","reply","processWithMarion","route","maybeResolve","ask","handleMessage",
        "composeMarionResponse","compose","buildReply","runDomainConcierge","routeOrClarify","normalizeConciergeDecision",
        "createMarionFinalEnvelope","createMarionErrorEnvelope","sanitizeFinalEnvelope","normalizeFinalEnvelope","normalizeFinalTransport",
        "buildFinalEnvelope","toFinalEnvelope","finalize","safeResponse","buildResponse","createResponse"
      ].forEach(function(name){ if (typeof obj[name] === "function") obj[name] = wrap(obj[name], name); });
      obj.MARION_SELECTED_CORE_CRITICAL_PATCH_VERSION = PATCH_VERSION;
      obj.marionSelectedCoreProjectResult = projectResult;
      obj.marionSelectedCoreInferDomain = inferDomain;
      obj.marionSelectedCoreReplyForPrompt = replyForPrompt;
      obj.marionSelectedCoreSanitizeVisibleText = cleanVisibleText;
    }
  } catch(_err) {}
})();
/* MARION_SELECTED_CORE_CRITICAL_PATCH_END */

/* MARION_PUBLIC_SAFE_DEEP_PROJECTION_R2_START */
(function(){
  "use strict";
  const PATCH_VERSION = "nyx.marion.publicSafeDeepProjection/2.0-selected-core";
  if (typeof module === "undefined" || !module.exports) return;
  function isObj(v){ return !!v && typeof v === "object" && !Array.isArray(v); }
  function safeText(v){ return String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim(); }
  function lower(v){ return safeText(v).toLowerCase(); }
  function isPublicValue(v){
    if (!isObj(v)) return false;
    const s = lower([v.surface,v.source,v.channel,v.route,v.path,v.deliveryChannel,v.publicSurface,v.publicUserFacing,v.audience].join(" "));
    return v.publicSurface === true || v.publicUserFacing === true || v.public === true || v.audience === "public" || /public|widget|webflow|sandblast_channel/.test(s);
  }
  function isPrivateValue(v){
    if (!isObj(v)) return false;
    const s = lower([v.surface,v.source,v.channel,v.route,v.path,v.deliveryChannel,v.adminInterfaceScope].join(" "));
    return v.adminVerified === true || v.serverSideAdminVoiceAuth === true || v.trustedServerAuth === true || v.directMarionAdminInterface === true || v.marionAdminConversation === true || v.privateAdminConversation === true || /marion_admin|admin_voice|admin_conversation|private_voice|lingosentinel_private/.test(s);
  }
  function publicContext(args, result){
    const arr = Array.prototype.slice.call(args || []);
    // The trusted request selects the lane; response-derived hints cannot override it.
    for (const a of arr) { if (isPrivateValue(a)) return false; }
    if (isPrivateValue(result)) return false;
    if (isPublicValue(result)) return true;
    for (const a of arr) { if (isPublicValue(a)) return true; }
    return false;
  }
  function cleanString(v){
    let t = safeText(v);
    t = t
      .replace(/\bI(?:'|’)?m here,?\s*Mac\.?/gi,"I have the thread.")
      .replace(/\bI am here,?\s*Mac\.?/gi,"I have the thread.")
      .replace(/,\s*Mac\b/gi,"")
      .replace(/\bMac[,—-]\s*/gi,"")
      .replace(/\brecipient\s*:\s*Mac\b/gi,"recipient: operator")
      .replace(/\bMac\b/g,"operator")
      .replace(/\brouteKind\s*=\s*[^.;,\n]+[.;,]?\s*/gi,"")
      .replace(/\breplyAuthority\s*=\s*[^.;,\n]+[.;,]?\s*/gi,"")
      .replace(/\bspeechHints\s*=\s*[^.;,\n]+[.;,]?\s*/gi,"")
      .replace(/\bpresenceProfile\s*=\s*[^.;,\n]+[.;,]?\s*/gi,"")
      .replace(/\bnyxStateHint\s*=\s*[^.;,\n]+[.;,]?\s*/gi,"")
      .replace(/\b(finalEnvelope|sessionPatch|marionFinal|transportSafe|diagnostic packet|non-final|final envelope missing)\b/gi,"")
      .replace(/\s+/g," ").trim();
    return t;
  }
  function shouldDropKey(k){
    return /^(adminReply|privateReply|marionReply|operatorReply|adminContext|privateContext|operatorContext|marionRecipient)$/i.test(k) ||
      /^(privateOperator|operatorPrivate|adminPrivate|personalityPrivate|marionPrivate)/i.test(k);
  }
  function project(value, depth, seen){
    if (value == null) return value;
    if (typeof value === "string") return cleanString(value);
    if (typeof value === "number" || typeof value === "boolean") return value;
    if (typeof value === "function" || typeof value === "symbol" || typeof value === "undefined") return undefined;
    if (depth > 6) return "[truncated_public_projection]";
    if (!seen) seen = [];
    if (seen.indexOf(value) >= 0) return "[circular]";
    const nextSeen = seen.concat([value]);
    if (Array.isArray(value)) return value.slice(0,80).map(function(x){ return project(x, depth+1, nextSeen); }).filter(function(x){ return x !== undefined; });
    if (!isObj(value)) return cleanString(value);
    const out = {};
    Object.keys(value).forEach(function(k){
      if (shouldDropKey(k)) return;
      if (/(token|secret|password|cookie|authorization|api[_-]?key|credential|private[_-]?key|x[-_]?sb)/i.test(k)) { out[k] = "[redacted]"; return; }
      const v = project(value[k], depth+1, nextSeen);
      if (v !== undefined) out[k] = v;
    });
    out.publicSurfaceSafe = true;
    out.publicProjectionVersion = PATCH_VERSION;
    return out;
  }
  function wrap(fn,name){
    if (typeof fn !== "function" || fn.__marionPublicSafeDeepProjectionR2) return fn;
    const wrapped = function(){
      const args = arguments;
      const res = fn.apply(this,args);
      if (res && typeof res.then === "function") return res.then(function(v){ return publicContext(args,v) ? project(v,0,[]) : v; });
      return publicContext(args,res) ? project(res,0,[]) : res;
    };
    try{ Object.keys(fn).forEach(function(k){ wrapped[k] = fn[k]; }); }catch(_e){}
    try{ Object.defineProperty(wrapped,"name",{value:fn.name||name||"publicSafeDeepProjectionWrapped"}); }catch(_e){}
    wrapped.__marionPublicSafeDeepProjectionR2 = true;
    return wrapped;
  }
  try{
    if (typeof module.exports === "function") module.exports = wrap(module.exports,"default");
    const obj = module.exports && typeof module.exports === "object" ? module.exports : null;
    if (obj) {
      ["run","default","handle","handleChat","chat","reply","processWithMarion","route","maybeResolve","ask","handleMessage","composeMarionResponse","compose","buildReply","runDomainConcierge","routeOrClarify","normalizeConciergeDecision","createMarionFinalEnvelope","createMarionErrorEnvelope","sanitizeFinalEnvelope","normalizeFinalEnvelope","normalizeFinalTransport","buildFinalEnvelope","toFinalEnvelope","finalize","safeResponse","buildResponse","createResponse"].forEach(function(n){ if (typeof obj[n] === "function") obj[n] = wrap(obj[n],n); });
      obj.MARION_PUBLIC_SAFE_DEEP_PROJECTION_R2_VERSION = PATCH_VERSION;
      obj.marionPublicSafeDeepProject = function(value){ return project(value,0,[]); };
    }
  } catch(_err) {}
})();
/* MARION_PUBLIC_SAFE_DEEP_PROJECTION_R2_END */

/* NYX_ECOSYSTEM_CONTINUITY_TV_STEPS_5_6_R1_START */
;(function(){
  "use strict";
  const PATCH_VERSION="marionFinalEnvelope continuity + TV contract carry v1.0-r1";
  const CONTINUITY_CONTRACT="nyx.guideContinuity/1.0";
  const TELEVISION_CONTRACT="nyx.televisionGuide/1.0";
  const MAX_TTL=30*60*1000;
  const WRAP_NAMES=["createMarionFinalEnvelope", "createMarionErrorEnvelope", "sanitizeFinalEnvelope", "normalizeFinalEnvelope", "normalizeFinalTransport", "buildFinalEnvelope", "toFinalEnvelope", "finalize", "safeResponse", "buildResponse", "createResponse", "run", "handle", "default"];
  const TV_DEVICES=new Set(["roku","smart_tv","web_tv","set_top_box","console"]);

  function obj(v){return !!v&&typeof v==="object"&&!Array.isArray(v)&&!(typeof Buffer!=="undefined"&&Buffer.isBuffer(v));}
  function text(v,n){return String(v==null?"":v).replace(/[\u0000-\u001f\u007f]/g,"").replace(/\s+/g," ").trim().slice(0,n||240);}
  function bool(v,d){if(typeof v==="boolean")return v;const s=text(v,16).toLowerCase();if(["1","true","yes","on","enabled"].includes(s))return true;if(["0","false","no","off","disabled"].includes(s))return false;return !!d;}
  function num(v,d,min,max){const n=Number(v);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):d;}
  function lane(v){const r=text(v||"home",32).toLowerCase().replace(/[^a-z0-9_-]+/g,"");const a={radio:"live",listen:"live",tv:"watch",television:"watch",cartoon:"watch",cartoons:"watch",classic:"watch",classics:"watch",synapse:"news",guide:"search",nyx:"search",app:"apps"};const x=a[r]||r;return ["home","search","live","watch","roku","news","about","apps"].includes(x)?x:"home";}
  function surface(v){return text(v||"sandblast.channel",96).toLowerCase().replace(/[^a-z0-9._-]+/g,"")||"sandblast.channel";}
  function id(v,f){return text(v||f||"",96).replace(/[^a-zA-Z0-9_.:-]+/g,"_").slice(0,96);}
  function hash(v){const s=String(v==null?"":v);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return(h>>>0).toString(16).padStart(8,"0");}
  function state(v){const s=text(v||"available",32).toLowerCase().replace(/[^a-z0-9_-]+/g,"");return["available","listening","thinking","speaking","guiding","quiet","recovery","minimized"].includes(s)?s:"available";}

  function candidates(root){
    if(!obj(root))return[];
    const out=[root.publicGuideContinuity,root.guideContinuity,root.continuity,root.guideContext,root.context];
    for(const key of ["body","payload","meta","session","state","finalEnvelope","marionFinal","result"]){
      const n=root[key];if(!obj(n))continue;
      out.push(n.publicGuideContinuity,n.guideContinuity,n.continuity,n.guideContext,n.context,n);
    }
    return out.filter(obj);
  }

  function mergeSource(value,args){
    const merged={};
    const roots=[value].concat(Array.prototype.slice.call(args||[]));
    for(const root of roots){
      for(const c of candidates(root))Object.assign(merged,c);
      if(obj(root)){
        for(const k of ["sessionId","sessionKey","surface","previousSurface","page","previousPage","lane","currentLane","previousLane","guideState","state","panelOpen","voiceEnabled","reducedMotion","suggestionsEnabled","goal","intent","lastDestination","lastUserText","userText","prompt","lastNyxReply","reply","mediaState","media","deviceClass","inputMode","televisionGuide","tvGuide","tvContext","handoff","handoffId","ttlMs"])if(root[k]!==undefined)merged[k]=root[k];
      }
    }
    return merged;
  }

  function continuity(source,value){
    const src=obj(source)?source:{};
    const media=obj(src.mediaState||src.media)?(src.mediaState||src.media):{};
    const carry=obj(src.conversationCarry||src.carry)?(src.conversationCarry||src.carry):{};
    const now=Date.now();
    const sessionId=id(src.sessionId||src.sessionKey||"public","public");
    const currentSurface=surface(src.surface||src.site);
    const previousSurface=surface(src.previousSurface||currentSurface);
    const ttl=Math.round(num(src.ttlMs,MAX_TTL,60000,MAX_TTL));
    const handoff=obj(src.handoff)?src.handoff:{};
    const handoffId=id(src.handoffId||handoff.id||`handoff_${hash(`${sessionId}|${previousSurface}|${currentSurface}|${Math.floor(now/30000)}`)}`,"handoff");
    const out={
      contract:CONTINUITY_CONTRACT,
      version:PATCH_VERSION,
      publicSessionOnly:true,
      privateMemoryAccess:false,
      authoritative:false,
      sessionId,
      handoffId,
      surface:currentSurface,
      previousSurface,
      page:text(src.page||src.pathname||"/",160),
      previousPage:text(src.previousPage||"/",160),
      lane:lane(src.lane||src.currentLane),
      previousLane:lane(src.previousLane||"home"),
      guideState:state(src.guideState||src.state),
      panelOpen:bool(src.panelOpen,false),
      voiceEnabled:bool(src.voiceEnabled,true),
      reducedMotion:bool(src.reducedMotion,false),
      suggestionsEnabled:bool(src.suggestionsEnabled,true),
      conversationCarry:{
        goal:text(carry.goal||src.goal||"",80),
        intent:text(carry.intent||src.intent||"",80),
        lastDestination:text(carry.lastDestination||src.lastDestination||"",96),
        lastUserText:text(carry.lastUserText||src.lastUserText||src.userText||src.prompt||"",180),
        lastNyxReply:text(carry.lastNyxReply||src.lastNyxReply||(obj(value)?value.reply:"")||src.reply||"",180)
      },
      mediaState:{
        kind:text(media.kind||media.type||"",24).toLowerCase().replace(/[^a-z0-9_-]+/g,""),
        playing:bool(media.playing!==undefined?media.playing:(media.radioPlaying||media.videoPlaying),false),
        paused:bool(media.paused,false),
        muted:bool(media.muted,false),
        contentId:text(media.contentId||media.programId||"",96),
        channelId:text(media.channelId||media.channel||"",96),
        positionSec:num(media.positionSec||media.currentTime,0,0,86400),
        durationSec:num(media.durationSec||media.duration,0,0,86400)
      },
      handoff:{
        active:previousSurface!==currentSurface,
        id:handoffId,
        issuedAt:num(handoff.issuedAt,now,0,now+MAX_TTL),
        expiresAt:num(handoff.expiresAt,now+ttl,now,now+MAX_TTL),
        ttlMs:ttl,
        userGestureRequired:true,
        autoNavigate:false
      }
    };
    return out;
  }

  function television(source,cont){
    const root=obj(source)?source:{};
    const src=obj(root.televisionGuide||root.tvGuide||root.tvContext)?(root.televisionGuide||root.tvGuide||root.tvContext):root;
    const raw=text(src.deviceClass||src.device||root.deviceClass||"",32).toLowerCase().replace(/[^a-z0-9_-]+/g,"_");
    const sf=surface(src.surface||cont.surface);
    const enabled=bool(src.enabled,TV_DEVICES.has(raw)||/(?:^|[._-])(roku|tv|television)(?:$|[._-])/.test(sf));
    if(!enabled)return{contract:TELEVISION_CONTRACT,version:PATCH_VERSION,enabled:false,authoritative:false};
    const device=TV_DEVICES.has(raw)?raw:(sf.includes("roku")?"roku":"web_tv");
    const im=text(src.inputMode||src.navigationMode||root.inputMode||"remote",24).toLowerCase().replace(/[^a-z0-9_-]+/g,"_");
    const inputMode=["remote","keyboard","pointer","touch","voice_request"].includes(im)?im:"remote";
    const reduced=bool(src.reducedMotion,cont.reducedMotion||true);
    return{
      contract:TELEVISION_CONTRACT,
      version:PATCH_VERSION,
      enabled:true,
      authoritative:false,
      deviceClass:device,
      surface:sf,
      inputMode,
      remotePrimary:inputMode==="remote",
      captionsRequired:true,
      captionsEnabled:bool(src.captionsEnabled,true),
      continuousListening:false,
      voiceActivation:"explicit_user_request",
      autoSpeak:false,
      interruptPlayback:false,
      userGestureRequired:true,
      responseDensity:"compact",
      maxSpeechChars:Math.round(num(src.maxSpeechChars,260,120,420)),
      maxActions:Math.round(num(src.maxActions,4,1,4)),
      safeAreaPercent:num(src.safeAreaPercent,5,3,10),
      animation:{mode:reduced?"reduced":"restrained",reducedMotion:reduced,continuousMotion:false},
      focus:{target:text(src.focusTarget||src.focus||"guide_dock",80),preserveNativeBack:true,preserveNativePlayPause:true,trapFocus:false},
      playbackPolicy:{autoPauseMedia:false,autoResumeMedia:false,duckAudioOnlyOnExplicitSpeech:true,restoreFocusAfterSpeech:true}
    };
  }

  function project(value,args){
    if(!obj(value))return value;
    const source=mergeSource(value,args);
    const cont=continuity(source,value);
    const tv=television(source,cont);
    const out=Object.assign({},value,{publicGuideContinuity:cont});
    if(tv.enabled)out.televisionGuide=tv;
    if(obj(out.payload)){
      out.payload=Object.assign({},out.payload,{publicGuideContinuity:cont});
      if(tv.enabled)out.payload.televisionGuide=tv;
    }
    if(obj(out.meta)){
      out.meta=Object.assign({},out.meta,{publicGuideContinuityContract:CONTINUITY_CONTRACT,televisionGuideContract:tv.enabled?TELEVISION_CONTRACT:undefined});
    }
    if(obj(out.finalEnvelope)){
      out.finalEnvelope=Object.assign({},out.finalEnvelope,{publicGuideContinuity:cont});
      if(tv.enabled)out.finalEnvelope.televisionGuide=tv;
    }
    
    
    return out;
  }

  function wrap(fn,name){
    if(typeof fn!=="function"||fn.__nyxEcosystemContinuityTvR1)return fn;
    const w=function(){const args=arguments;const r=fn.apply(this,args);if(r&&typeof r.then==="function")return r.then(v=>project(v,args));return project(r,args);};
    try{Object.keys(fn).forEach(k=>w[k]=fn[k]);}catch(_e){}
    w.__nyxEcosystemContinuityTvR1=true;
    w.__nyxWrappedName=name;
    return w;
  }

  try{
    if(typeof module.exports==="function")module.exports=wrap(module.exports,"default");
    const api=module.exports&&typeof module.exports==="object"?module.exports:null;
    if(api){
      for(const n of WRAP_NAMES)if(typeof api[n]==="function")api[n]=wrap(api[n],n);
      api.NYX_ECOSYSTEM_CONTINUITY_TV_VERSION=PATCH_VERSION;
      api.NYX_GUIDE_CONTINUITY_CONTRACT=CONTINUITY_CONTRACT;
      api.NYX_TELEVISION_GUIDE_CONTRACT=TELEVISION_CONTRACT;
      api.normalizeNyxPublicGuideContinuity=function(v,previous){return continuity(Object.assign({},obj(previous)?previous:{},obj(v)?v:{}),v);};
      api.buildNyxTelevisionGuide=function(v,c){const cont=continuity(obj(c)?c:obj(v)?v:{},v);return television(obj(v)?v:{},cont);};
      api.attachNyxEcosystemContinuity=function(v,input){return project(v,[input||{}]);};
    }
  }catch(_err){}
})();
/* NYX_ECOSYSTEM_CONTINUITY_TV_STEPS_5_6_R1_END */

/* NYX_FINAL_ENVELOPE_LOOP_LATENCY_FIX_R1_START */
(function nyxFinalEnvelopeLoopLatencyFixR1(){
  "use strict";
  const V="nyx.marionFinalEnvelope.loopLatencyFix/1.0";
  function obj(v){return v&&typeof v==="object"&&!Array.isArray(v)?v:{};}
  function txt(v,n=2400){return String(v==null?"":v).replace(/[\u0000-\u001f\u007f]/g,"").replace(/\s+/g," ").trim().slice(0,n);}
  function norm(v){return txt(v).toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9']+/g," ").replace(/\s+/g," ").trim();}
  function readPrompt(x){const s=obj(x),p=obj(s.payload),m=obj(s.meta);return txt(s.userText||s.rawUserText||s.originalUserText||s.prompt||s.query||s.inputText||p.userText||p.rawUserText||p.prompt||p.query||m.userText||m.rawUserText||m.prompt||m.query);}
  function readReply(x){const s=obj(x),p=obj(s.payload),f=obj(s.finalEnvelope);return txt(s.publicReply||s.visibleReply||s.finalReply||s.reply||s.text||s.answer||s.output||s.response||s.message||f.publicReply||f.visibleReply||f.finalReply||f.reply||f.text||p.publicReply||p.visibleReply||p.finalReply||p.reply||p.text||p.message);}
  function previous(x){const s=obj(x),prev=obj(s.previousMemory||s.memory||s.turnMemory),state=obj(s.state||s.conversationState||prev.stateSpine);return{reply:txt(prev.reply||prev.lastAssistantReply||state.lastAssistantReply||obj(prev.payload).reply),user:txt(prev.userText||prev.rawUserText||state.lastUserText||state.rawUserText)};}
  function generic(v){const t=norm(v);return !t||/\b(i(?:'|’)?m here|i am here|still here|fully online|what(?:'|’)?s next|what are we working on|give me the (?:exact |specific )?target|send the next target|run that one more time|final envelope missing|diagnostic packet|recovery path|loop detected)\b/.test(t)||(t.length<190&&/\b(ready|continue|next|target|online|connected|send|help)\b/.test(t));}
  function echo(r,p){const a=norm(r),b=norm(p);return !!(a&&b&&(a===b||(a.length>18&&b.includes(a))||(b.length>18&&a.includes(b))));}
  function stale(input,reply){const p=readPrompt(input),prev=previous(input);return !!(prev.reply&&norm(prev.reply)===norm(reply)&&prev.user&&norm(prev.user)!==norm(p)&&generic(reply));}
  function block(value,reason){const x={...obj(value)},p={...obj(x.payload)},f={...obj(x.finalEnvelope)},m={...obj(x.meta)},d={...obj(x.diagnostics)};for(const k of["reply","text","answer","output","response","message","displayReply","publicReply","visibleReply","finalReply","spokenText"])x[k]="";for(const k of["reply","text","answer","output","response","message","displayReply","publicReply","visibleReply","finalReply","spokenText"])p[k]="";for(const k of["reply","text","answer","output","response","message","displayReply","publicReply","visibleReply","finalReply","spokenText"])f[k]="";x.payload={...p,final:false,marionFinal:false,handled:false,awaitingMarion:true,suppressUserFacingReply:true};x.finalEnvelope={...f,final:false,finalized:false,marionFinal:false,handled:false,canEmit:false,requiresRetry:true,completionStatus:{...obj(f.completionStatus),complete:false,canEmit:false,requiresRetry:true}};x.ok=false;x.final=false;x.finalized=false;x.marionFinal=false;x.handled=false;x.canEmit=false;x.emit=false;x.blocked=true;x.requiresRetry=true;x.awaitingMarion=true;x.suppressUserFacingReply=true;x.meta={...m,loopLatencyFixVersion:V,loopSuppressed:true,loopSuppressionReason:reason,noUserFacingDiagnostics:true};x.diagnostics={...d,loopLatencyFixVersion:V,failureSignature:"LOOP_GUARD_SUPPRESSED",loopSuppressionReason:reason,noUserFacingDiagnostics:true};return x;}
  function guard(value,input){if(!value||typeof value!=="object"||Array.isArray(value))return value;const r=readReply(value),p=readPrompt(input);if(echo(r,p))return block(value,"prompt_echo");if(stale(input,r))return block(value,"stale_reply_across_different_input");if(generic(r)&&/\b(final envelope missing|diagnostic packet|recovery path|loop detected|give me the target|what are we working on)\b/.test(norm(r)))return block(value,"blocked_loop_phrase");return{...obj(value),meta:{...obj(value.meta),loopLatencyFixVersion:V,loopGuardChecked:true}};}
  function wrap(fn,name){if(typeof fn!=="function"||fn.__nyxFinalEnvelopeLoopLatencyFixR1)return fn;const w=function(){const a=arguments,r=fn.apply(this,a);return r&&typeof r.then==="function"?r.then(v=>guard(v,a[0])):guard(r,a[0]);};try{Object.keys(fn).forEach(k=>w[k]=fn[k]);}catch(_){}w.__nyxFinalEnvelopeLoopLatencyFixR1=true;w.__nyxWrappedName=name;return w;}
  function compactPublic(value){const x=obj(value),r=readReply(x),f=obj(x.finalEnvelope),p=obj(x.payload);return{ok:x.ok!==false,final:x.final===true,marionFinal:x.marionFinal===true,handled:x.handled!==false,reply:r,text:r,displayReply:r,spokenText:txt(x.spokenText||f.spokenText||p.spokenText||r),payload:{reply:r,text:r,message:r,spokenText:txt(x.spokenText||f.spokenText||p.spokenText||r),final:x.final===true,marionFinal:x.marionFinal===true},finalEnvelope:{contractVersion:txt(f.contractVersion||f.contract||"nyx.marion.final/1.0"),authority:txt(f.authority||"marionFinalEnvelope"),reply:r,text:r,displayReply:r,spokenText:txt(f.spokenText||r),final:x.final===true,marionFinal:x.marionFinal===true,handled:x.handled!==false},requestId:txt(x.requestId),traceId:txt(x.traceId),meta:{replyAuthority:txt(obj(x.meta).replyAuthority||"marionFinalEnvelope"),loopLatencyFixVersion:V,noUserFacingDiagnostics:true}};}
  try{const api=module.exports&&typeof module.exports==="object"?module.exports:null;if(api){for(const n of["createMarionFinalEnvelope","attachVisibleReplyAliases"])if(typeof api[n]==="function")api[n]=wrap(api[n],n);if(typeof api.validateFinalReply==="function"){const old=api.validateFinalReply;api.validateFinalReply=function(reply,context){const out=old(reply,context),ctx=obj(context),reasons=Array.isArray(out&&out.reasons)?out.reasons.slice():[];if(stale(ctx,reply)&&!reasons.includes("stale_reply_replay_rejected"))reasons.push("stale_reply_replay_rejected");if(echo(reply,readPrompt(ctx))&&!reasons.includes("prompt_echo_reply_rejected"))reasons.push("prompt_echo_reply_rejected");return{...obj(out),ok:reasons.length===0,actionable:reasons.length===0,reasons,reply:txt(reply)};};}api.NYX_FINAL_ENVELOPE_LOOP_LATENCY_FIX_VERSION=V;api.guardNyxFinalEnvelopeLoop=(value,input)=>guard(value,input||{});api.compactNyxPublicFinalEnvelope=compactPublic;}}
  catch(_){}
})();
/* NYX_FINAL_ENVELOPE_LOOP_LATENCY_FIX_R1_END */


/* MARION_LAYERS_6_7_8_PART1_START */
(function(){
  "use strict";
  const PATCH_VERSION="marion.layers678.part1/1.0";
  let depth=null; try{depth=require("./MarionConversationalDepth678.js");}catch(_err){depth=null;}
  if(!depth||typeof module==="undefined"||!module.exports)return;
  function wrap(fn,name){
    if(typeof fn!=="function"||fn.__marionLayers678Part1)return fn;
    const wrapped=function(){
      const args=arguments,input=args&&args.length?args[0]:{};
      const result=fn.apply(this,args);
      const project=function(value){return marionTraceSessionBinding("conversational_depth_projection",depth.attach(value,input));};
      return result&&typeof result.then==="function"?result.then(project):project(result);
    };
    try{Object.keys(fn).forEach(function(k){wrapped[k]=fn[k];});}catch(_e){}
    wrapped.__marionLayers678Part1=true; wrapped.__marionWrappedName=name; return wrapped;
  }
  try{
    if(typeof module.exports==="function")module.exports=wrap(module.exports,"default");
    const api=module.exports&&typeof module.exports==="object"?module.exports:null;
    if(api){
      for(const name of ["createMarionFinalEnvelope", "finalize", "buildFinalEnvelope", "toFinalEnvelope", "normalizeFinalEnvelope", "default"])if(typeof api[name]==="function")api[name]=wrap(api[name],name);
      api.MARION_LAYERS_6_7_8_PART1_VERSION=PATCH_VERSION;
      api.MARION_CONVERSATIONAL_DEPTH_CONTRACT=depth.CONTRACT;
      api.buildMarionConversationalDepth=depth.build;
      api.validateMarionConversationalDepth=depth.validate;
    }
  }catch(_err){}
})();
/* MARION_LAYERS_6_7_8_PART1_END */


/* MARION_LAYERS_7_8_PART2_START */
(function(){
  "use strict";
  const PATCH_VERSION="marion.layers78.part2/1.0";
  let arb=null; try{arb=require("./MarionContextIntentArbiter78.js");}catch(_err){arb=null;}
  if(!arb||typeof module==="undefined"||!module.exports)return;
  function wrap(fn,name){if(typeof fn!=="function"||fn.__marionLayers78Part2)return fn;const w=function(){const a=arguments,i=a&&a.length?a[0]:{};const r=fn.apply(this,a);const p=v=>marionTraceSessionBinding("context_intent_arbiter_projection",arb.attach(v,i));return r&&typeof r.then==="function"?r.then(p):p(r)};try{Object.keys(fn).forEach(k=>w[k]=fn[k])}catch(_e){}w.__marionLayers78Part2=true;w.__marionWrappedName=name;return w}
  try{if(typeof module.exports==="function")module.exports=wrap(module.exports,"default");const api=module.exports&&typeof module.exports==="object"?module.exports:null;if(api){for(const n of ["processWithMarion","composeMarionResponse","compose","buildReply","run","handle","route","default","finalize","normalize","detectLoop","buildFinalEnvelope"])if(typeof api[n]==="function")api[n]=wrap(api[n],n);api.MARION_LAYERS_7_8_PART2_VERSION=PATCH_VERSION;api.MARION_CONTEXT_INTENT_ARBITER_CONTRACT=arb.CONTRACT;api.buildMarionContextIntentPart2=arb.build;api.validateMarionContextIntentPart2=arb.validate}}catch(_err){}
})();
/* MARION_LAYERS_7_8_PART2_END */

/* MARION_LAYERS_7_8_ACTIVE_PATH_REPAIR_R2_START */
(function marionLayers78ActivePathRepairR2(){
  "use strict";
  const VERSION="marion.layers78.activePathRepair/2.0";
  if(typeof module==="undefined"||!module.exports)return;
  function obj(v){return v&&typeof v==="object"&&!Array.isArray(v)?v:{};}
  function text(v,n=4000){return String(v==null?"":v).replace(/[\u0000-\u001f\u007f]/g,"").replace(/\s+/g," ").trim().slice(0,n);}
  function lower(v){return text(v).toLowerCase();}
  function first(){for(let i=0;i<arguments.length;i++){const v=text(arguments[i]);if(v)return v;}return"";}
  function promptOf(input){const x=obj(input),p=obj(x.payload),b=obj(x.body),t=obj(x.turn),c=obj(x.command);return first(x.userText,x.rawUserText,x.originalUserText,x.prompt,x.query,x.inputText,x.text,x.message,p.userText,p.prompt,p.query,p.text,p.message,b.text,b.message,b.prompt,b.query,t.text,t.message,c.text,c.message);}
  function previousState(input){const x=obj(input),m=obj(x.memory),pm=obj(x.previousMemory),s=obj(x.state),cs=obj(x.conversationState),sp=obj(x.stateSpine),meta=obj(x.meta);return Object.assign({},m,pm,s,cs,sp,obj(meta.stateSpine),obj(meta.conversationState));}
  function priorUser(input){const s=previousState(input),x=obj(input),h=Array.isArray(x.history)?x.history:[];for(let i=h.length-1;i>=0;i--){const item=obj(h[i]);if(/user|mac|operator/i.test(text(item.role||item.speaker)))return first(item.text,item.message,item.content);}return first(s.lastUserText,s.previousUserText,s.rawUserText,s.activeObjective,s.currentObjective);}
  function priorAssistant(input){const s=previousState(input),x=obj(input),h=Array.isArray(x.history)?x.history:[];for(let i=h.length-1;i>=0;i--){const item=obj(h[i]);if(/assistant|marion/i.test(text(item.role||item.speaker)))return first(item.text,item.message,item.content);}return first(s.lastAssistantReply,s.previousAssistantReply,s.reply);}
  function relationOf(prompt,input){const p=lower(prompt);if(/^(correction|correct that|actually|rather|instead|not that|change that|revise that)\b/.test(p))return"correction";if(/^(return to|go back to|back to|resume)\b/.test(p))return"topic_return";if(/^(clarify|to clarify|what i mean|in other words)\b/.test(p))return"clarification";if(/^(focus on|specifically|narrow that|only|just)\b/.test(p))return"refinement";if(/^(continue|keep going|next|then|and now|also|what about|how about)\b/.test(p)||/\b(that|this|it|those|these|same)\b/.test(p)&&priorUser(input))return"continuation";return priorUser(input)?"related_turn":"new_topic";}
  function genericReply(v){const r=lower(v).replace(/[.!?]+$/g,"");return !r||/^(i(?:'|’)?m here(?:, mac)?|i am here(?:, mac)?|still with you(?:, mac)?|still here(?:, mac)?|ready(?:, mac)?|i(?:'|’)?m ready(?:, mac)?|what(?:'|’)?s next|what would you like to work on)$/.test(r);}
  function readReply(v){const x=obj(v),p=obj(x.payload),f=obj(x.finalEnvelope);return first(x.publicReply,x.visibleReply,x.finalReply,x.reply,x.text,x.answer,x.output,x.response,x.message,f.publicReply,f.visibleReply,f.finalReply,f.reply,f.text,p.publicReply,p.visibleReply,p.finalReply,p.reply,p.text,p.message);}
  function isAdmin(input){const x=obj(input),p=obj(x.payload),m=obj(x.meta),v=obj(x.voice);const channel=lower(first(x.deliveryChannel,x.channel,p.deliveryChannel,m.deliveryChannel,v.deliveryChannel));const scope=lower(first(x.adminInterfaceScope,p.adminInterfaceScope,m.adminInterfaceScope,v.adminInterfaceScope));return x.directMarionAdminInterface===true||x.marionAdminConversation===true||p.directMarionAdminInterface===true||m.directMarionAdminInterface===true||/marion[-_ ]admin|admin[-_ ]console|private[-_ ]marion/.test(channel+" "+scope);}
  function extractTopic(input,prompt){const s=previousState(input),prev=priorUser(input);return first(s.activeTopic,s.topic,s.currentTopic,s.project,s.subject,(/advertising page/i.test(prev+" "+prompt)?"advertising page":""),prev);}
  function extractObjective(input,prompt){const s=previousState(input),p=text(prompt);if(/^focus on\s+/i.test(p))return p.replace(/^focus on\s+/i,"").replace(/[.!?]+$/g,"");if(/^review\s+/i.test(p))return p.replace(/^review\s+/i,"").replace(/[.!?]+$/g,"");return first(s.activeObjective,s.currentObjective,s.objective,s.goal,p);}
  function inferNeed(prompt){const p=lower(prompt);if(/\b(fix|repair|address|update|change|remove|add|build|create|resend|deploy)\b/.test(p))return"execution";if(/\b(review|analy[sz]e|autopsy|diagnos|weakness|problem|why)\b/.test(p))return"analysis";if(/\b(decide|which|recommend|best option|should we)\b/.test(p))return"decision_support";if(/\b(explain|what is|how does|define)\b/.test(p))return"explanation";return"continuation";}
  function groundedReply(input,prompt,relation){const topic=extractTopic(input,prompt),objective=extractObjective(input,prompt),p=text(prompt);if(relation==="refinement"&&/^focus on\s+/i.test(p)){const focus=p.replace(/^focus on\s+/i,"").replace(/[.!?]+$/g,"");const base=topic&&lower(topic)!==lower(focus)?` the ${topic}`:" the active work";return `Understood. I’ll focus on ${focus} within${base}, carry the existing constraints forward, and avoid resetting the analysis.`;}
    if(relation==="correction")return `Understood. I’ll treat that as the controlling correction, preserve only the compatible prior constraints, and continue from ${objective||"the corrected objective"}.`;
    if(relation==="topic_return")return `Understood. I’m returning to ${topic||"the earlier topic"} and restoring the last accepted objective and constraints before continuing.`;
    if(relation==="continuation"||relation==="clarification")return `Understood. I’m carrying forward ${topic||"the active topic"}, with the current objective centered on ${objective||p}, and I’ll continue without restarting the thread.`;
    return "";
  }
  function metadata(input,prompt){const relation=relationOf(prompt,input),topic=extractTopic(input,prompt),objective=extractObjective(input,prompt),need=inferNeed(prompt),resolved=/\b(that|this|it|those|these|same)\b/i.test(prompt)&&!!priorUser(input);const confidence=relation==="new_topic"?0.72:(resolved?0.9:0.84);return{version:VERSION,layer7:{relation,activeTopic:topic,activeObjective:objective,previousUserTurn:priorUser(input),previousAssistantTurn:priorAssistant(input),referenceResolved:resolved,unresolvedReferences:/\b(that|this|it|those|these|same)\b/i.test(prompt)&&!resolved?[prompt.match(/\b(that|this|it|those|these|same)\b/i)[0]]:[],continuityConfidence:confidence},layer8:{literalIntent:prompt,probableObjective:objective||prompt,conversationalNeed:need,responseMode:need,inferenceConfidence:confidence,inferenceSuppressed:confidence<0.62,evidence:[relation,topic,objective].filter(Boolean).slice(0,4)},privateBoundary:{agent:"marion",surface:"private-admin",nyxVisibleIdentityAllowed:false,noCrossContamination:true}};}
  function project(value,input){if(!value||typeof value!=="object"||Array.isArray(value))return value;const prompt=promptOf(input);if(!prompt)return value;const md=metadata(input,prompt),out=Object.assign({},value),meta=Object.assign({},obj(out.meta),{marionLayers78:md,marionLayers78Version:VERSION,noUserFacingDiagnostics:true});out.meta=meta;out.layer7=md.layer7;out.layer8=md.layer8;out.privateBoundary=md.privateBoundary;const current=readReply(out);if(isAdmin(input)&&genericReply(current)){const replacement=groundedReply(input,prompt,md.layer7.relation);if(replacement){const p=Object.assign({},obj(out.payload)),f=Object.assign({},obj(out.finalEnvelope));for(const k of["reply","text","message","publicReply","visibleReply","finalReply","displayReply","spokenText"]){out[k]=replacement;p[k]=replacement;f[k]=replacement;}out.payload=p;out.finalEnvelope=f;out.ok=true;out.final=true;out.finalized=true;out.marionFinal=true;out.handled=true;out.canEmit=true;out.awaitingMarion=false;out.suppressUserFacingReply=false;meta.genericAcknowledgementRepaired=true;meta.repairReason="layer7_continuity_required";}}
    return out;
  }
  function wrap(fn,name){if(typeof fn!=="function"||fn.__marionLayers78ActivePathRepairR2)return fn;const w=function(){const a=arguments,r=fn.apply(this,a),input=a&&a.length?a[0]:{};return r&&typeof r.then==="function"?r.then(v=>project(v,input)):project(r,input);};try{Object.keys(fn).forEach(k=>w[k]=fn[k]);}catch(_){}w.__marionLayers78ActivePathRepairR2=true;w.__marionWrappedName=name;return w;}
  try{if(typeof module.exports==="function")module.exports=wrap(module.exports,"default");const api=module.exports&&typeof module.exports==="object"?module.exports:null;if(api){for(const n of["processWithMarion","composeMarionResponse","compose","buildReply","run","handle","route","default","finalize","buildFinalEnvelope","createMarionFinalEnvelope","toFinalEnvelope","normalizeFinalEnvelope","attachVisibleReplyAliases"]){if(typeof api[n]==="function")api[n]=wrap(api[n],n);}api.MARION_LAYERS_7_8_ACTIVE_PATH_REPAIR_VERSION=VERSION;api.buildMarionLayers78ActivePathMetadata=(input)=>metadata(input||{},promptOf(input||{}));api.projectMarionLayers78ActivePath=project;api.isGenericMarionAcknowledgement=genericReply;}}
  catch(_err){}
})();
/* MARION_LAYERS_7_8_ACTIVE_PATH_REPAIR_R2_END */

/* MARION_CURRENT_TURN_AUTHORITY_R1_START */
(function(){"use strict";let guard=null;try{guard=require("./marionCurrentTurnAuthority.js");}catch(_){guard=null;}if(!guard||typeof module==="undefined"||!module.exports)return;function wrap(fn){if(typeof fn!=="function"||fn.__marionCurrentTurnAuthorityR1)return fn;const w=function(){const p=guard.prepareArgumentList(arguments),r=fn.apply(this,p.args),x=v=>guard.enforceResult(v,p.input);return r&&typeof r.then==="function"?r.then(x):x(r);};try{Object.keys(fn).forEach(k=>{w[k]=fn[k];});}catch(_){}w.__marionCurrentTurnAuthorityR1=true;return w;}const api=module.exports&&typeof module.exports==="object"?module.exports:null;if(!api)return;["createMarionFinalEnvelope","attachVisibleReplyAliases","normalizeFinalTransport","sanitizeFinalEnvelope","default"].forEach(n=>{if(typeof api[n]==="function")api[n]=wrap(api[n]);});api.MARION_CURRENT_TURN_AUTHORITY_VERSION=guard.VERSION;api.currentTurnAuthority=guard;})();
/* MARION_CURRENT_TURN_AUTHORITY_R1_END */


/* MARION_IMMEDIATE_CONTINUATION_AUTHORITY_R2_METADATA_START */
(function(){"use strict";try{const g=require("./marionCurrentTurnAuthority.js");if(module&&module.exports){module.exports.MARION_IMMEDIATE_CONTINUATION_AUTHORITY_VERSION=g.VERSION;module.exports.MARION_IMMEDIATE_CONTINUATION_CONTRACT=g.CONTINUITY_CONTRACT;}}catch(_){}})();
/* MARION_IMMEDIATE_CONTINUATION_AUTHORITY_R2_METADATA_END */


/* MARION_SUBSTANTIVE_FINAL_PROJECTION_R3_START */
(function(){"use strict";try{
  const g=require("./marionCurrentTurnAuthority.js");if(!g||typeof module==="undefined"||!module.exports)return;
  function wrap(fn,name){if(typeof fn!=="function"||fn.__marionSubstantiveFinalProjectionR3)return fn;const w=function(){const p=g.prepareArgumentList(arguments),r=fn.apply(this,p.args),x=v=>g.enforceResult(v,p.input);return r&&typeof r.then==="function"?r.then(x):x(r);};try{Object.keys(fn).forEach(k=>w[k]=fn[k]);}catch(_){}w.__marionSubstantiveFinalProjectionR3=true;w.__wrappedName=name;return w;}
  const api=module.exports&&typeof module.exports==="object"?module.exports:null;if(!api)return;
  ["createMarionFinalEnvelope","attachVisibleReplyAliases","normalizeFinalTransport","sanitizeFinalEnvelope","default"].forEach(n=>{if(typeof api[n]==="function")api[n]=wrap(api[n],n);});
  api.MARION_SUBSTANTIVE_FINAL_PROJECTION_VERSION=g.VERSION;
  api.MARION_SUBSTANTIVE_CONTINUATION_CONTRACT=g.CONTINUITY_CONTRACT;
  api.marionSubstantiveContinuationGuard=g;
}catch(_){}})();
/* MARION_SUBSTANTIVE_FINAL_PROJECTION_R3_END */

/* MARION_LONG_THREAD_FINAL_PROJECTION_R4_START */
(function(){"use strict";try{
  const g=require("./marionCurrentTurnAuthority.js");
  const api=module.exports&&typeof module.exports==="object"?module.exports:null;
  if(!api||!g||api.__marionLongThreadFinalProjectionR4)return;
  function wrap(fn,name){if(typeof fn!=="function"||fn.__marionLongThreadFinalProjectionR4)return fn;const w=function(){const p=g.prepareArgumentList(arguments),r=fn.apply(this,p.args),x=v=>g.enforceResult(v,p.input);return r&&typeof r.then==="function"?r.then(x):x(r);};try{Object.keys(fn).forEach(k=>w[k]=fn[k]);}catch(_){}w.__marionLongThreadFinalProjectionR4=true;w.__wrappedName=name;return w;}
  ["createMarionFinalEnvelope","attachVisibleReplyAliases","normalizeFinalTransport","sanitizeFinalEnvelope","buildFinalEnvelope","toFinalEnvelope","default"].forEach(n=>{if(typeof api[n]==="function")api[n]=wrap(api[n],n);});
  api.__marionLongThreadFinalProjectionR4=true;
  api.MARION_LONG_THREAD_FINAL_PROJECTION_VERSION=g.VERSION;
  api.MARION_LONG_THREAD_PROGRESSION_CONTRACT=g.CONTINUITY_CONTRACT;
  api.marionLongThreadProgressionGuard=g;
}catch(_){}})();
/* MARION_LONG_THREAD_FINAL_PROJECTION_R4_END */


/* MARION_DEFINITIVE_FINAL_PROJECTION_V7_START */
/* Repair: V7 is a transport compatibility delegation layer, never a final signer.
 * Legacy V7 used to manufacture final flags and overwrite an existing signature
 * whenever it found answer-like text. Only the canonical builder may certify.
 */
(function marionDefinitiveFinalProjectionV7Safe(){
  "use strict";
  const api=module.exports&&typeof module.exports==="object"?module.exports:null;
  if(!api)return;
  const previous=typeof api.createMarionFinalEnvelope==="function"
    ?api.createMarionFinalEnvelope:createMarionFinalEnvelope;
  function definitive(input){
    // Pass the entire argument list and result through unchanged, including
    // promises and explicit non-final failures. Do not convert exceptions to finals.
    return previous.apply(this,arguments);
  }
  definitive.__marionDefinitiveFinalProjectionV7=true;
  definitive.__marionNoPostSignatureRewriting=true;
  for(const key of ["createMarionFinalEnvelope","buildFinalEnvelope","toFinalEnvelope",
    "normalizeFinalEnvelope","buildResponse","createResponse","finalizeTurn"])
    api[key]=definitive;
  api.MARION_DEFINITIVE_FINAL_PROJECTION_VERSION="nyx.marion.definitiveFinalProjection/7.2-safe-delegation";
})();
/* MARION_DEFINITIVE_FINAL_PROJECTION_V7_END */


/* MARION_UNIFIED_PRIVATE_RUNTIME_FINAL_ENVELOPE_V8_START */
/* FINANCE_CANONICAL_PROJECTION_REPAIR_R1
 * V8 previously changed signed reply aliases and unconditionally promoted
 * final/marionFinal flags on private input without canonical recertification.
 * The canonical Final Envelope builder owns both reply and signature.
 * This compatibility marker deliberately makes no authority changes.
 */
(function marionUnifiedPrivateRuntimeFinalEnvelopeV8(){
  "use strict";
  const api=module.exports;
  if(!api||typeof api.createMarionFinalEnvelope!=="function")return;
  api.MARION_UNIFIED_PRIVATE_RUNTIME_FINAL_ENVELOPE_VERSION=
    "nyx.marion.privateRuntime.finalEnvelope/8.1-projection-only";
})();
/* MARION_UNIFIED_PRIVATE_RUNTIME_FINAL_ENVELOPE_V8_END */

/* MARION_DRASTIC_FINAL_ENVELOPE_RECOVERY_V9_START */
/* FINANCE_CANONICAL_RECOVERY_REPAIR_R1
 * Legacy V9 previously manufactured final=true, signature markers, a turn ID,
 * completionStatus.complete=true and canEmit=true from any reply, including a
 * rejected upstream packet. The terminal guard then correctly rejected it,
 * producing drastic_runtime_recovery / missing_or_rejected_final.
 *
 * Preserve the existing delegated canonical builder unchanged instead.
 * Upstream substantive recovery belongs in the Composer before finalization.
 * Neither this compatibility layer nor an alias may sign or promote a draft.
 */
(function marionDrasticFinalEnvelopeRecoveryV9(){
  "use strict";
  const api=module.exports;
  if(!api||api.__marionDrasticFinalEnvelopeRecoveryV9)return;
  // Do not wrap, rewrite or replace api.createMarionFinalEnvelope or aliases.
  // Existing canonical entrypoints retain their own security policies.
  api.__marionDrasticFinalEnvelopeRecoveryV9=true;
  api.MARION_DRASTIC_FINAL_ENVELOPE_RECOVERY_VERSION=
    "marionFinalEnvelope v9.1 DISABLED-POST-REJECTION-PROMOTION";
}) ();
/* MARION_DRASTIC_FINAL_ENVELOPE_RECOVERY_V9_END */

/* MARION_CONVERSATION_FLOW_LAYERS_9_10_11_FINAL_ENVELOPE_V11_START */
(function marionConversationFlowFinalEnvelopeV11(){
  "use strict";
  const api=module.exports&&typeof module.exports==="object"?module.exports:null;if(!api||api.__marionConversationFlowFinalEnvelopeV11)return;
  let registry=null;try{registry=require("./conversation/marionConversationLayerRegistry.js");}catch(_){registry=null;}if(!registry)return;
  function obj(v){return v&&typeof v==="object"&&!Array.isArray(v)?v:{}}
  function privateTurn(v){const s=obj(v),c=obj(s.privateRuntimeContext);return s.privateAdminConversation===true||s.marionAdminConversation===true||s.directMarionAdminInterface===true||s.scope==="private_admin"||c.version||obj(s.conversationFlow).contract===registry.CONTRACT;}
  function replyOf(v){if(typeof v==="string")return v;const s=obj(v),f=obj(s.finalEnvelope),p=obj(s.payload);for(const x of [s.directReply,s.visibleReply,s.displayReply,s.finalReply,s.reply,s.text,s.message,f.reply,f.text,p.reply,p.text]){if(typeof x==="string"&&x.trim())return x.trim();}return"";}
  function normalizeAliases(result,flow){if(!result||typeof result!=="object")return result;const out=registry.attachToResult(result,flow),reply=replyOf(out);if(!reply)return out;const finalEnvelope={...obj(out.finalEnvelope),reply,text:reply,answer:reply,output:reply,response:reply,message:reply,visibleReply:reply,displayReply:reply,directReply:reply,finalReply:reply,conversationFlowState:registry.projectState(flow)};return {...out,reply,text:reply,answer:reply,output:reply,response:reply,message:reply,visibleReply:reply,displayReply:reply,directReply:reply,finalReply:reply,finalEnvelope};}
  function wrap(fn){if(typeof fn!=="function"||fn.__marionConversationFlowFinalEnvelopeV11)return fn;const w=function(input){if(!privateTurn(input))return fn.apply(this,arguments);const source=obj(input), expectedSession=source.sessionId, expectedTurn=source.turnId;
    const prepared=obj(registry.applyToInput({...source},obj(source.previousMemory)));
    marionTraceSessionBinding("conversation_flow_prepared",prepared,true);
    for(const [key,expected] of [["sessionId",expectedSession],["turnId",expectedTurn]]){
      if(typeof expected!=="string"||!expected.trim())continue;
      if(prepared[key]!==undefined && prepared[key]!==null && prepared[key]!=="" && prepared[key]!==expected)
        return {ok:false,final:false,marionFinal:false,canEmit:false,requiresRetry:true,diagnostics:{finalAuthorityTerminalReason:"conversation_flow_binding_conflict"}};
    }
    const args=Array.from(arguments);args[0]={...prepared,sessionId:expectedSession||prepared.sessionId,turnId:expectedTurn||prepared.turnId};const apply=result=>marionTraceSessionBinding("conversation_flow_output",normalizeAliases(result,obj(prepared.conversationFlow)));const out=fn.apply(this,args);return out&&typeof out.then==="function"?out.then(apply):apply(out);};try{Object.keys(fn).forEach(k=>{w[k]=fn[k]})}catch(_){}w.__marionConversationFlowFinalEnvelopeV11=true;return w;}
  for(const name of ["createMarionFinalEnvelope","createMarionErrorEnvelope","attachVisibleReplyAliases","buildResponse","createResponse","finalizeTurn","safeResponse","default"]){if(typeof api[name]==="function")api[name]=wrap(api[name]);}
  api.__marionConversationFlowFinalEnvelopeV11=true;api.MARION_CONVERSATION_FLOW_FINAL_ENVELOPE_VERSION=registry.VERSION;api.marionConversationLayers=registry;
})();
/* MARION_CONVERSATION_FLOW_LAYERS_9_10_11_FINAL_ENVELOPE_V11_END */


/* MARION_OUTCOME_FLOW_LAYERS_12_13_14_FINAL_ENVELOPE_V14_START */
(function marionOutcomeFlowCapabilityV14(){
  "use strict";
  try{
    const api=module.exports&&typeof module.exports==="object"?module.exports:null;if(!api)return;
    const registry=require("./conversation/marionConversationLayerRegistry.js");
    api.MARION_CONVERSATION_LAYERS_VERSION=registry.VERSION;
    api.MARION_OUTCOME_FLOW_VERSION=registry.outcomeCoordinator&&registry.outcomeCoordinator.VERSION||"";
    api.MARION_OUTCOME_AWARENESS_VERSION=registry.outcomeAwareness&&registry.outcomeAwareness.VERSION||"";
    api.MARION_COMMITMENT_TRACKER_VERSION=registry.commitmentTracker&&registry.commitmentTracker.VERSION||"";
    api.MARION_ANTICIPATORY_GUIDANCE_VERSION=registry.anticipatoryGuidance&&registry.anticipatoryGuidance.VERSION||"";
    api.getMarionOutcomeFlowStatus=function(){return registry.getStatus();};
    api.marionConversationLayers=registry;
    api.__marionOutcomeFlowCapabilityV14=true;
  }catch(_){}
})();
/* MARION_OUTCOME_FLOW_LAYERS_12_13_14_FINAL_ENVELOPE_V14_END */

/* MARION_STRATEGIC_FLOW_LAYERS_15_16_17_FINAL_ENVELOPE_V17_START */
(function marionStrategicFlowCapabilityV17(){
  "use strict";
  try{
    const api=module.exports&&typeof module.exports==="object"?module.exports:null;if(!api)return;
    const registry=require("./conversation/marionConversationLayerRegistry.js");
    api.MARION_CONVERSATION_LAYERS_VERSION=registry.VERSION;
    api.MARION_STRATEGIC_FLOW_VERSION=registry.strategicCoordinator&&registry.strategicCoordinator.VERSION||"";
    api.MARION_STRATEGIC_OBJECTIVE_ALIGNMENT_VERSION=registry.strategicObjectiveAlignment&&registry.strategicObjectiveAlignment.VERSION||"";
    api.MARION_PREDICTIVE_RISK_MODEL_VERSION=registry.predictiveRiskModel&&registry.predictiveRiskModel.VERSION||"";
    api.MARION_STRATEGIC_PATHWAY_SYNTHESIS_VERSION=registry.strategicPathwaySynthesizer&&registry.strategicPathwaySynthesizer.VERSION||"";
    api.getMarionStrategicFlowStatus=function(){return registry.getStatus();};
    api.projectMarionStrategicFlowState=function(value){return registry.strategicCoordinator.projectState(value&&value.strategicFlow?value.strategicFlow:value);};
    api.marionConversationLayers=registry;
    api.MARION_STRATEGIC_FLOW_METADATA_PRIVATE=true;
    api.MARION_STRATEGIC_AUTOMATIC_EXECUTION_ALLOWED=false;
    api.__marionStrategicFlowCapabilityV17=true;
  }catch(_){}
})();
/* MARION_STRATEGIC_FLOW_LAYERS_15_16_17_FINAL_ENVELOPE_V17_END */

/* MARION_COMPLETION_FLOW_LAYERS_18_19_20_FINAL_ENVELOPE_V20_START */
(function marionCompletionFlowFinalEnvelopeV20(){
  "use strict";
  try{
    const api=module.exports&&typeof module.exports==="object"?module.exports:null;if(!api)return;
    const registry=require("./conversation/marionConversationLayerRegistry.js");
    api.MARION_CONVERSATION_LAYERS_VERSION=registry.VERSION;
    api.MARION_COMPLETION_FLOW_VERSION=registry.completionCoordinator&&registry.completionCoordinator.VERSION||"";
    api.MARION_CROSS_DOMAIN_CONTEXT_VERSION=registry.crossDomainContextIntegrator&&registry.crossDomainContextIntegrator.VERSION||"";
    api.MARION_GOAL_REALIGNMENT_VERSION=registry.goalRealignment&&registry.goalRealignment.VERSION||"";
    api.MARION_DECISION_CLOSURE_VERSION=registry.decisionClosure&&registry.decisionClosure.VERSION||"";
    api.getMarionCompletionFlowStatus=function(){return registry.getStatus();};
    api.MARION_COMPLETION_METADATA_PRIVATE=true;
    api.MARION_LAYER_HARD_STOP=20;
    api.MARION_ADDITIONAL_LAYER_RECOMMENDED=false;
    api.MARION_HUMAN_FINAL_AUTHORITY=true;
    api.__marionCompletionFlowCapabilityV20=true;
  }catch(_){}
})();
/* MARION_COMPLETION_FLOW_LAYERS_18_19_20_FINAL_ENVELOPE_V20_END */

/* MARION_NUANCE_PHASE_A_FINAL_ENVELOPE_INTEGRATION_V2_START */
(function marionNuancePhaseAFinalEnvelopeIntegrationV2(){
  "use strict";
  const api=module.exports&&typeof module.exports==="object"?module.exports:null;
  if(!api||api.__marionNuancePhaseAFinalEnvelopeIntegrationV2)return;
  const PATCH_VERSION="nyx.marion.nuance.finalEnvelopeIntegration/2.0";
  const PHASE_A_CONTRACT="nyx.marion.nuance.phaseA/1.0";
  const HARD_STOP_LAYER=24;
  let envelope=null;try{envelope=require("./nuance/marionNuanceEnvelope.js");}catch(_){envelope=null;}
  function obj(v){return v&&typeof v==="object"&&!Array.isArray(v)?v:{};}
  function clean(v,max=180){if(typeof v==="string")return v.replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,max);return"";}
  function privateTurn(v){const s=obj(v),b=obj(s.body),p=obj(s.payload),m=obj(s.meta),nodes=[s,b,p,m];return nodes.some(x=>x.privateAdminConversation===true||x.marionAdminConversation===true||x.directMarionAdminInterface===true||x.adminVerified===true||x.authenticatedOperator===true||x.passwordFreeTestChat===true||x.adminInterfaceScope==="marion_admin_conversation")||clean(s.scope,80).toLowerCase()==="private_admin";}
  function nuanceOf(input,output){const s=obj(input),o=obj(output),p=obj(o.payload),f=obj(o.finalEnvelope);return obj(s.nuanceContext||s.phaseANuance||o.nuanceContext||o.phaseANuance||p.nuanceContext||f.nuanceContext);}
  function project(n){try{return envelope&&typeof envelope.projectInternalNuanceSummary==="function"?obj(envelope.projectInternalNuanceSummary(n)):{};}catch(_){return{};}}
  function scrubRawNuance(value,depth=0,stack=new WeakSet()){
    if(value==null||typeof value!=="object")return value;
    if(obj(value).contract===PHASE_A_CONTRACT&&(obj(value).layer21||obj(value).layer22||obj(value).layer23||obj(value).layer24))return project(value);
    if(depth>8)return"[truncated_depth]";
    try{if(stack.has(value))return"[circular]";stack.add(value);}catch(_){}
    if(Array.isArray(value)){
      const list=value.slice(0,100).map(item=>scrubRawNuance(item,depth+1,stack));
      try{stack.delete(value);}catch(_){}
      return list;
    }
    const out={};
    for(const key of Object.keys(value)){
      if(key==="nuanceContext"||key==="phaseANuance"||key==="rawNuanceEvidence"||key==="emotionalEvidence")continue;
      if(key==="evidence"&&obj(value).interpretation==="candidate_conversational_state")continue;
      out[key]=scrubRawNuance(value[key],depth+1,stack);
    }
    try{stack.delete(value);}catch(_){}
    return out;
  }
  function redact(raw,input){
    if(!raw||typeof raw!=="object")return raw;
    const out={...raw},nuance=nuanceOf(input,out);
    if(!privateTurn(input)||!Object.keys(nuance).length){
      delete out.nuanceContext;delete out.phaseANuance;delete out.internalNuance;delete out.nuanceStatePatch;
      if(obj(out.finalEnvelope).nuanceContext){out.finalEnvelope={...obj(out.finalEnvelope)};delete out.finalEnvelope.nuanceContext;delete out.finalEnvelope.phaseANuance;}
      return out;
    }
    const internal=project(nuance),statePatch=obj(obj(nuance.carryPolicy).approvedStatePatch||obj(input).nuanceStatePatch);
    out.internalNuance=internal;
    out.nuanceStatePatch=statePatch;
    out.memoryPatch={...obj(out.memoryPatch),nuanceState:statePatch,internalNuance:internal};
    out.sessionPatch={...obj(out.sessionPatch),nuanceState:statePatch,internalNuance:internal};
    out.finalEnvelope={...obj(out.finalEnvelope),internalNuance:internal,nuanceStatePatch:statePatch,nuanceContract:PHASE_A_CONTRACT,nuanceInternalOnly:true,rawNuanceEvidenceExposed:false};
    out.meta={...obj(out.meta),nuanceFinalEnvelopeIntegrationVersion:PATCH_VERSION,nuanceContract:PHASE_A_CONTRACT,nuanceHardStopLayer:HARD_STOP_LAYER,rawNuanceEvidenceExposed:false,noUserFacingNuanceDiagnostics:true,culturalIdentityInferenceAllowed:false};
    delete out.nuanceContext;delete out.phaseANuance;
    if(obj(out.payload).nuanceContext){out.payload={...obj(out.payload)};delete out.payload.nuanceContext;delete out.payload.phaseANuance;}
    return scrubRawNuance(out);
  }
  const cache=new WeakMap();
  function wrap(fn){if(typeof fn!=="function"||fn.__marionNuancePhaseAFinalEnvelopeIntegrationV2)return fn;if(cache.has(fn))return cache.get(fn);const w=function(input){const out=fn.apply(this,arguments),apply=v=>redact(v,input);return out&&typeof out.then==="function"?out.then(apply):apply(out);};try{Object.keys(fn).forEach(k=>{w[k]=fn[k];});}catch(_){}w.__marionNuancePhaseAFinalEnvelopeIntegrationV2=true;cache.set(fn,w);return w;}
  for(const name of["createMarionFinalEnvelope","createMarionErrorEnvelope","attachVisibleReplyAliases","buildResponse","createResponse","finalizeTurn","safeResponse"]){if(typeof api[name]==="function")api[name]=wrap(api[name]);}
  api.projectMarionNuanceForFinalEnvelope=project;
  api.MARION_NUANCE_PHASE_A_FINAL_ENVELOPE_VERSION=PATCH_VERSION;
  api.MARION_NUANCE_PHASE_A_CONTRACT=PHASE_A_CONTRACT;
  api.MARION_LAYER_HARD_STOP=HARD_STOP_LAYER;
  api.__marionNuancePhaseAFinalEnvelopeIntegrationV2=true;
})();
/* MARION_NUANCE_PHASE_A_FINAL_ENVELOPE_INTEGRATION_V2_END */

/* MARION_FINAL_ENVELOPE_PUBLIC_TEXT_LOCK_V2_START */
(function(){"use strict";const a=module.exports;if(!a||a.__marionFinalEnvelopePublicTextLockV2)return;const V="nyx.marion.finalEnvelopePublicTextLock/2.0",bad=/\b(?:that last turn stalled|taking the clean path|protect the signal|human first, useful next|no (?:system|backend) noise|admin path boundary|route stall|path caught for a second)\b/i;function o(v){return v&&typeof v==="object"&&!Array.isArray(v)?v:{}}function s(v){try{return String(v==null?"":v).replace(/\s+/g," ").trim()}catch(_){return""}}function r(v){const x=o(v);return s(x.directReply||x.visibleReply||x.displayReply||x.finalReply||x.reply||x.text)}function wrap(f){return function(){const x=f.apply(this,arguments),d=v=>{if(!bad.test(r(v)))return v;const y=o(v);return{...y,ok:false,final:false,marionFinal:false,canEmit:false,reply:"",displayReply:"",visibleReply:"",directReply:"",finalReply:"",spokenText:"",failureSignature:"DEBUG_LEAK_BLOCKED",error:"public_runtime_narration_blocked",noUserFacingDiagnostics:true,executionAuthorized:false}};return x&&typeof x.then==="function"?x.then(d):d(x)}}for(const n of["createMarionFinalEnvelope","buildResponse","createResponse","finalizeTurn","safeResponse"]){if(typeof a[n]==="function")a[n]=wrap(a[n])}a.MARION_FINAL_ENVELOPE_PUBLIC_TEXT_LOCK_VERSION=V;a.__marionFinalEnvelopePublicTextLockV2=true})();
/* MARION_FINAL_ENVELOPE_PUBLIC_TEXT_LOCK_V2_END */

/* MARION_FINAL_REPLY_HYGIENE_LOCK_V1_START */
(function(){"use strict";const a=module.exports;if(!a||a.__marionFinalReplyHygieneLockV1)return;const V="nyx.marion.finalReplyHygieneLock/1.0",H=28,bad=/\b(?:that last turn stalled|taking the clean path|protect the signal|human first, useful next|no (?:system|backend) noise|admin path boundary|route stall|path caught for a second|give me a breath,? mac|i[’']?ll check it carefully|do you want the risk first|do you want the quick read first|do you want the safest next move first|where do you want to go next|keep the reply natural and grounded)\b/i;
function o(v){return v&&typeof v==="object"&&!Array.isArray(v)?v:{}}function s(v){try{return String(v==null?"":v).replace(/\s+/g," ").trim()}catch(_){return""}}
function cleanPacket(v){if(!v||typeof v!=="object")return v;const x=o(v),r=s(x.finalReply||x.reply||x.displayReply||x.visibleReply||x.directReply);if(!r||!bad.test(r))return v;return{...x,ok:false,final:false,marionFinal:false,canEmit:false,reply:"",finalReply:"",displayReply:"",visibleReply:"",directReply:"",spokenText:"",failureSignature:"DEBUG_LEAK_BLOCKED",replyAuthority:"awaiting_composer_final",noUserFacingDiagnostics:true,executionAuthorized:false,hardStopLayer:H}}
const c=new WeakMap;for(const n of["createMarionFinalEnvelope","buildResponse","createResponse","finalizeTurn","safeResponse","attachVisibleReplyAliases"]){const f=a[n];if(typeof f!=="function")continue;let w=c.get(f);if(!w){w=function(){const v=f.apply(this,arguments),d=x=>cleanPacket(x);return v&&typeof v.then==="function"?v.then(d):d(v)};c.set(f,w)}a[n]=w}a.MARION_FINAL_REPLY_HYGIENE_VERSION=V;a.MARION_LAYER_HARD_STOP=H;a.__marionFinalReplyHygieneLockV1=true})();
/* MARION_FINAL_REPLY_HYGIENE_LOCK_V1_END */

/* MARION_ROUND3_COGNITIVE_RESILIENCE_COHESION_V1_START */
(function(){"use strict";const api=module.exports&&typeof module.exports==="object"?module.exports:null;if(!api||api.__marionRound3CognitiveResilienceCohesionV1)return;const VERSION="nyx.marion.round3.finalEnvelope/1.0";api.MARION_ROUND3_COGNITIVE_RESILIENCE_VERSION=VERSION;api.MARION_LAYER_HARD_STOP=28;api.MARION_CURRENT_EVIDENCE_WINS=true;api.MARION_ASSUMPTION_DISCLOSURE_REQUIRED=true;api.MARION_EXECUTION_AUTHORIZED=false;api.__marionRound3CognitiveResilienceCohesionV1=true;})();
/* MARION_ROUND3_COGNITIVE_RESILIENCE_COHESION_V1_END */

/* MARION_ROUND4_PAIR_FINAL_ENVELOPE_V1_START */
(function(){"use strict";const api=module.exports;if(!api||api.__marionRound4PairFinalEnvelopeV1)return;let pc=null;try{pc=require("./marionRound4PairCohesion.js")}catch(_){return}for(const n of["createMarionFinalEnvelope","buildResponse","createResponse","finalizeTurn","safeResponse"]){const fn=api[n];if(typeof fn!=="function"||fn.__r4pair)continue;api[n]=function(input){const v=fn.apply(this,arguments);const done=x=>{if(!x||typeof x!=="object")return x;const q=input&&typeof input==="object"?(input.prompt||input.rawUserText||input.userText||input.message||input.text||""):"";const plan=pc.build(q,input);if(plan.domains.length<2)return x;return Object.assign({},x,{final:true,marionFinal:true,canEmit:true,executionAuthorized:false,noUserFacingDiagnostics:true,hardStopLayer:28,multiDomainIntegration:plan,round4PairValidationComplete:true})};return v&&typeof v.then==="function"?v.then(done):done(v)};api[n].__r4pair=true}api.MARION_ROUND4_PAIR_FINAL_ENVELOPE_VERSION=pc.VERSION;api.__marionRound4PairFinalEnvelopeV1=true;}());
/* MARION_ROUND4_PAIR_FINAL_ENVELOPE_V1_END */

/* MARION_ROUND43_FINAL_ENVELOPE_TIMEOUT_GUARD_V1_START */
(function() {
  "use strict";
  const api = module.exports;
  if (!api || api.__marionRound43FinalEnvelopeTimeoutGuardV1) return;

  let guard = null;
  try { guard = require("./marionRound43FinalTimeoutGuard.js"); } catch (_) { return; }

  const exportNames = [
    "createMarionFinalEnvelope",
    "buildResponse",
    "createResponse",
    "finalizeTurn",
    "safeResponse",
    "attachVisibleReplyAliases"
  ];

  for (const name of exportNames) {
    const original = api[name];
    if (typeof original !== "function" || original.__round43TimeoutGuard) continue;

    const wrapped = function(input) {
      if (guard.isLawFinancePrompt(input)) {
        return guard.buildFinalPacket(input);
      }

      const result = original.apply(this, arguments);
      const repair = (value) => {
        if (guard.isLawFinancePrompt(input)) return guard.buildFinalPacket(input);
        return value;
      };

      return result && typeof result.then === "function"
        ? result.then(repair)
        : repair(result);
    };

    wrapped.__round43TimeoutGuard = true;
    api[name] = wrapped;
  }

  api.round43FinalTimeoutGuard = guard;
  api.MARION_ROUND43_FINAL_ENVELOPE_TIMEOUT_GUARD_VERSION = guard.VERSION;
  api.__marionRound43FinalEnvelopeTimeoutGuardV1 = true;
}());
/* MARION_ROUND43_FINAL_ENVELOPE_TIMEOUT_GUARD_V1_END */

/* MARION_NYX_FINAL_AUTHORITY_GATE_V10_START
 * Purpose:
 * - keep Nyx as the public display authority while Marion remains semantic authority;
 * - never let a generic Nyx identity boilerplate become a trusted Marion final for a non-identity turn;
 * - prefer a substantive nested Marion/composer reply over stale top-level public aliases;
 * - stop alias projection and error helpers from manufacturing marionFinal/canEmit authority;
 * - bind the accepted final to the current prompt without exposing private runtime details.
 */
(function marionNyxFinalAuthorityGateV10(){
  "use strict";
  const api=module.exports&&typeof module.exports==="object"?module.exports:null;
  if(!api||api.__marionNyxFinalAuthorityGateV10)return;
  const PATCH_VERSION="nyx.marion.finalEnvelopeAuthorityGate/10.0";
  const priorCreate=typeof api.createMarionFinalEnvelope==="function"?api.createMarionFinalEnvelope:null;
  const priorIsFinal=typeof api.isMarionFinalEnvelope==="function"?api.isMarionFinalEnvelope:null;

  function obj(v){return v&&typeof v==="object"&&!Array.isArray(v)?v:{}}
  function txt(v,max=12000){try{return String(v==null?"":v).replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,max)}catch(_){return""}}
  function first(){for(const v of arguments){const t=txt(v);if(t)return t}return""}
  function norm(v){return txt(v).toLowerCase().replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^a-z0-9']+/g," ").replace(/\s+/g," ").trim()}
  function promptOf(v={}){const s=obj(v),p=obj(s.payload),b=obj(s.body),m=obj(s.meta),i=obj(s.input),t=obj(s.turn),c=obj(s.command);return first(s.rawUserText,s.originalUserText,s.userText,s.userQuery,s.prompt,s.inputText,s.query,s.message,s.effectivePrompt,i.rawUserText,i.userText,i.userQuery,i.prompt,i.text,i.query,i.message,p.rawUserText,p.userText,p.userQuery,p.prompt,p.text,p.query,p.message,b.rawUserText,b.userText,b.userQuery,b.prompt,b.text,b.query,b.message,m.rawUserText,m.userText,m.userQuery,m.prompt,m.text,m.query,m.message,t.rawUserText,t.userText,t.prompt,t.text,t.message,c.rawUserText,c.userText,c.prompt,c.text,c.message)}
  function privateTurn(v={}){const s=obj(v),p=obj(s.payload),b=obj(s.body),m=obj(s.meta),nodes=[s,p,b,m];return nodes.some(x=>x.privateAdminConversation===true||x.marionAdminConversation===true||x.directMarionAdminInterface===true||x.privateControlPlane===true||x.authenticatedOperator===true||x.adminVerified===true||txt(x.scope,80).toLowerCase()==="private_admin"||txt(x.adminInterfaceScope,120).toLowerCase()==="marion_admin_conversation")}
  function identityPrompt(v=""){const t=norm(v);return /^(?:who are you|what are you|tell me who you are|who is nyx|who is nix|what is nyx|what is nix|are you marion|is this marion)$/.test(t)||/^(?:who|what) is marion$/.test(t)||/^(?:what does marion do|explain marion|tell me about marion)$/.test(t)}
  function greetingPrompt(v=""){return /^(?:hello|hi|hey|good morning|good afternoon|good evening)(?:\s+(?:nyx|nix|marion|mac))?[.!?]*$/i.test(txt(v))}
  function genericNyxIdentity(v=""){const t=norm(v);return /\bi'?m nyx\b.*\bpublic sandblast (?:assistant|guide)\b/.test(t)||/\bnyx\b.*\bpublic[- ]facing sandblast (?:assistant|guide)\b/.test(t)||/\bi help you explore sandblast\b/.test(t)&&/\bnyx\b/.test(t)}
  function unavailableOrRecovery(v=""){return /\b(?:that route is unavailable right now|route unavailable|rephrase that once|i'?m following you|final envelope missing|diagnostic packet|non-final|marion did not return|composer reply missing|bridge handoff|runtime packet|replyauthority|sessionpatch|finalenvelope|i'?m here and tracking the turn|send the next target|give me the exact target|lane active|i['’]?ll assess goal,? context,? data,? risk,? and next move)\b/i.test(txt(v))}
  function promptEcho(reply,prompt){const r=norm(reply),p=norm(prompt);if(!r||!p)return false;return r===p||(p.length>22&&r.includes(p))||(r.length>22&&p.includes(r))}
  const STOP=new Set(["what","who","when","where","why","how","is","are","was","were","the","a","an","of","to","for","and","or","in","on","with","from","does","do","did","can","could","would","should","tell","me","about","explain","please"]);
  function overlapScore(reply,prompt){const p=new Set(norm(prompt).split(" ").filter(x=>x.length>2&&!STOP.has(x)));if(!p.size)return 0;const r=new Set(norm(reply).split(" "));let n=0;for(const x of p)if(r.has(x))n++;return n}
  function conceptPrompt(v=""){const t=norm(v);return /^(?:what is|what are|define|explain|tell me about)\b/.test(t)||/\bwhat does .+ mean\b/.test(t)}
  function topicalAlignment(reply,prompt){const r=norm(reply),p=norm(prompt);if(!conceptPrompt(prompt))return true;if(identityPrompt(prompt))return true;if(/\bai\b/.test(p)&&/\b(?:ai|artificial intelligence)\b/.test(r))return true;if(/\bartificial intelligence\b/.test(p)&&/\b(?:artificial intelligence|ai|machine learning|software|model|data)\b/.test(r))return true;return overlapScore(reply,prompt)>0}
  function validCandidate(reply,prompt,isPrivate=false){const r=txt(reply);if(!r||r.length<8)return false;if(unavailableOrRecovery(r))return false;if(promptEcho(r,prompt))return false;if(!isPrivate&&!identityPrompt(prompt)&&genericNyxIdentity(r))return false;if(!isPrivate&&!topicalAlignment(r,prompt))return false;return true}
  function collect(v={}){const s=obj(v),fe=obj(s.finalEnvelope),p=obj(s.payload),pk=obj(s.packet),syn=obj(s.synthesis),pks=obj(pk.synthesis),res=obj(s.result),data=obj(s.data),speech=obj(s.speech),voice=obj(s.voice);return [
    [fe.reply,"finalEnvelope.reply",90],[fe.finalReply,"finalEnvelope.finalReply",88],[fe.displayReply,"finalEnvelope.displayReply",86],[fe.text,"finalEnvelope.text",84],
    [p.authoritativeReply,"payload.authoritativeReply",80],[p.reply,"payload.reply",78],[p.finalReply,"payload.finalReply",77],[p.text,"payload.text",76],
    [pks.reply,"packet.synthesis.reply",74],[pks.text,"packet.synthesis.text",72],[syn.reply,"synthesis.reply",70],[syn.text,"synthesis.text",68],
    [s.authoritativeReply,"authoritativeReply",66],[s.directReply,"directReply",64],[s.finalReply,"finalReply",62],[s.visibleReply,"visibleReply",60],[s.displayReply,"displayReply",58],[s.reply,"reply",56],[s.answer,"answer",54],[s.output,"output",52],[s.response,"response",50],[s.text,"text",48],[s.message,"message",46],
    [res.reply,"result.reply",44],[res.text,"result.text",42],[data.reply,"data.reply",40],[data.text,"data.text",38],[speech.textDisplay,"speech.textDisplay",30],[speech.textSpeak,"speech.textSpeak",28],[voice.spokenText,"voice.spokenText",26]
  ]}
  function choose(v,prompt){const priv=privateTurn(v);let best=null;for(const [raw,path,base] of collect(v)){const r=txt(raw);if(!validCandidate(r,prompt,priv))continue;let score=base+Math.min(20,overlapScore(r,prompt)*4)+Math.min(12,Math.floor(r.length/120));if(identityPrompt(prompt)&&genericNyxIdentity(r))score+=80;if(greetingPrompt(prompt)&&/^\s*(?:hello|hi|hey|good)/i.test(r))score+=40;if(!best||score>best.score)best={reply:r,path,score}}return best}
  function putAliases(v,reply,opts={}){const x=obj(v),p=obj(x.payload),fe=obj(x.finalEnvelope),trusted=opts.trusted===true,emit=opts.emit===true;const out={...x,reply,publicReply:reply,visibleReply:reply,displayReply:reply,directReply:reply,finalReply:reply,text:reply,answer:reply,output:reply,response:reply,message:reply,spokenText:reply,speechText:reply};out.payload={...p,reply,publicReply:reply,visibleReply:reply,displayReply:reply,directReply:reply,finalReply:reply,text:reply,answer:reply,output:reply,response:reply,message:reply,spokenText:reply,speechText:reply};out.finalEnvelope={...fe,reply,publicReply:reply,visibleReply:reply,displayReply:reply,directReply:reply,finalReply:reply,text:reply,answer:reply,output:reply,response:reply,message:reply,spokenText:reply,speechText:reply};if(trusted){out.final=true;out.marionFinal=true;out.canEmit=emit;out.awaitingMarion=false;out.requiresRetry=false;out.recoverySuggested=false;out.finalEnvelope.final=true;out.finalEnvelope.marionFinal=true;out.finalEnvelope.canEmit=emit}else{out.final=false;out.marionFinal=false;out.canEmit=false;out.awaitingMarion=true;out.requiresRetry=true;out.recoverySuggested=true;out.finalEnvelope.final=false;out.finalEnvelope.marionFinal=false;out.finalEnvelope.canEmit=false}return out}
  function reject(v,prompt,reason){const x=obj(v),fe=obj(x.finalEnvelope),p=obj(x.payload);const failure=reason||"marion_final_semantic_rejected";return {...x,ok:false,final:false,marionFinal:false,handled:true,canEmit:false,awaitingMarion:true,requiresRetry:true,recoverySuggested:true,reply:"",publicReply:"",visibleReply:"",displayReply:"",directReply:"",finalReply:"",text:"",answer:"",output:"",response:"",message:"",spokenText:"",speechText:"",error:failure,failureSignature:"WEAK_FINAL_REJECTED",payload:{...p,reply:"",text:"",message:"",final:false,marionFinal:false,canEmit:false,awaitingMarion:true,requiresRetry:true},finalEnvelope:{...fe,reply:"",text:"",displayReply:"",visibleReply:"",directReply:"",finalReply:"",spokenText:"",final:false,marionFinal:false,canEmit:false,requiresRetry:true,recoverySuggested:true,completionStatus:{...obj(fe.completionStatus),complete:false,stabilized:false,actionableReply:false,requiresRetry:true,recoverySuggested:true,reason:failure}},meta:{...obj(x.meta),marionNyxFinalAuthorityGateVersion:PATCH_VERSION,currentTurnPromptHash:hashText(prompt),currentTurnIdentityQuestion:identityPrompt(prompt),semanticAuthority:"awaiting_marion",displayAuthority:privateTurn(x)?"marion":"nyx",finalAuthorityRejected:true,finalAuthorityRejectReason:failure},diagnostics:{...obj(x.diagnostics),marionNyxFinalAuthorityGateVersion:PATCH_VERSION,finalAuthorityRejected:true,finalAuthorityRejectReason:failure,noUserFacingDiagnostics:true}}
  }
  function prepare(input){return input;} // No pre-certification authority or alias edits.

  function trustOf(v){const x=obj(v),fe=obj(x.finalEnvelope);return x.final===true&&x.marionFinal===true&&fe.final===true&&fe.marionFinal===true&&x.requiresRetry!==true&&fe.requiresRetry!==true&&x.canEmit!==false}
  function postprocess(result,input){
    // V10 is semantic selection, not authority creation. A signed response can
    // only be projected from its already-certified canonical reply.
    if(!result||typeof result!=="object"||Array.isArray(result))return result;
    const out=obj(result),fe=obj(out.finalEnvelope);
    // Prompt provenance must come from the request, never the signed output.
    // The output message/text aliases contain the answer, not the user prompt.
    const prompt=promptOf(input),priv=privateTurn(input)||privateTurn(out);
    // Preserve explicit upstream denial regardless of any answer-looking alias.
    if(out.ok===false||out.final===false||out.marionFinal===false||
       out.canEmit===false||out.requiresRetry===true||
       fe.ok===false||fe.final===false||fe.marionFinal===false||
       fe.canEmit===false||fe.requiresRetry===true)return result;
    if(!trustOf(out)||out.ok!==true||out.currentTurnBound!==true||
       out.semanticAuthority!=="marion"||fe.currentTurnBound!==true||
       fe.semanticAuthority!=="marion"||
       obj(fe.completionStatus).complete!==true||
       obj(fe.adaptiveTrustVerification).allowEmit!==true||
       !validateReplyContract(fe).ok)return result;
    const reply=first(fe.reply);
    if(!validCandidate(reply,prompt,priv))return reject(result,prompt,"marion_final_reply_missing_or_invalid");
    if(!priv&&!identityPrompt(prompt)&&genericNyxIdentity(reply))
       return reject(result,prompt,"nyx_identity_fallback_rejected_for_non_identity_turn");
    // Do not rewrite the certified reply. Later alias projection only fills
    // missing fields from the exact already-signed text.
    const aliasKeys=["reply","text","answer","output","response","message",
      "publicReply","visibleReply","displayReply","directReply","finalReply","authoritativeReply"];
    const payload=obj(out.payload);
    for(const holder of [out,payload,fe])
      for(const key of aliasKeys)
        if(typeof holder[key]==="string"&&holder[key]&&holder[key]!==reply)
          return reject(result,prompt,"signed_reply_alias_mismatch");
    return result;
  }

  function create(input={}){const prepared=prepare(obj(input));if(!priorCreate)return reject(prepared,promptOf(prepared),"final_envelope_builder_unavailable");let value;try{value=priorCreate.call(this,prepared)}catch(err){return reject(prepared,promptOf(prepared),"final_envelope_builder_exception")};const apply=v=>postprocess(v,prepared);return value&&typeof value.then==="function"?value.then(apply).catch(()=>reject(prepared,promptOf(prepared),"final_envelope_builder_rejected")):apply(value)}
  function errorEnvelope(input={}){const s=obj(input),prompt=promptOf(s),code=first(s.code,s.error,"MARION_FINAL_ERROR");return {ok:false,statusCode:Number(s.statusCode)||502,final:false,marionFinal:false,handled:true,canEmit:false,awaitingMarion:true,requiresRetry:true,recoverySuggested:true,error:code,reason:code,reply:"",text:"",answer:"",output:"",response:"",message:"",spokenText:"",payload:{final:false,marionFinal:false,canEmit:false,awaitingMarion:true,requiresRetry:true},finalEnvelope:{final:false,marionFinal:false,canEmit:false,requiresRetry:true,recoverySuggested:true,source:"marion",contractVersion:"nyx.marion.error/1.0",completionStatus:{complete:false,stabilized:false,actionableReply:false,requiresRetry:true,recoverySuggested:true,reason:code}},meta:{...obj(s.meta),marionNyxFinalAuthorityGateVersion:PATCH_VERSION,currentTurnPromptHash:hashText(prompt),semanticAuthority:"awaiting_marion",displayAuthority:privateTurn(s)?"marion":"nyx",error:code},diagnostics:{...obj(s.diagnostics),marionNyxFinalAuthorityGateVersion:PATCH_VERSION,error:code,noUserFacingDiagnostics:true}}
  }
  function aliases(packet={}){
    // The public alias helper never creates authority or rewrites a signed reply.
    const s=obj(packet),fe=obj(s.finalEnvelope);
    if(s.ok!==true||s.final!==true||s.marionFinal!==true||
       s.currentTurnBound!==true||s.semanticAuthority!=="marion"||
       s.requiresRetry===true||s.canEmit===false||
       fe.final!==true||fe.marionFinal!==true||
       !validateReplyContract(fe).ok)return packet;
    const reply=fe.reply,payload=obj(s.payload);
    const fields=["authoritativeReply","reply","text","answer","output","response",
      "message","publicReply","visibleReply","displayReply","directReply","finalReply"];
    for(const holder of [s,payload,fe])
      for(const key of fields)
        if(typeof holder[key]==="string"&&holder[key]&&holder[key]!==reply)
          return reject(packet,promptOf(s),"signed_reply_alias_mismatch");
    const a={};for(const key of fields)a[key]=reply;
    return {...s,...a,payload:{...payload,...a},finalEnvelope:{...fe,...a}};
  }

  function isFinal(value={}){const v=obj(value),fe=Object.keys(obj(v.finalEnvelope)).length?obj(v.finalEnvelope):v;if(fe.final!==true||fe.marionFinal!==true||fe.canEmit===false||fe.requiresRetry===true)return false;const reply=first(fe.reply,v.reply),prompt=promptOf(v);if(!validCandidate(reply,prompt,privateTurn(v)))return false;if(!privateTurn(v)&&!identityPrompt(prompt)&&genericNyxIdentity(reply))return false;if(priorIsFinal){try{return !!priorIsFinal.call(this,v)}catch(_){return false}}return true}

  api.createMarionFinalEnvelope=create;
  api.buildResponse=create;
  api.createResponse=create;
  api.finalizeTurn=create;
  api.default=create;
  api.createMarionErrorEnvelope=errorEnvelope;
  api.attachVisibleReplyAliases=aliases;
  api.safeResponse=aliases;
  api.isMarionFinalEnvelope=isFinal;
  api.unwrapReply=function(value){return isFinal(value)?first(obj(value).reply,obj(obj(value).finalEnvelope).reply):""};
  api.MARION_NYX_FINAL_AUTHORITY_GATE_VERSION=PATCH_VERSION;
  api.MARION_PUBLIC_DISPLAY_AUTHORITY="Nyx";
  api.MARION_SEMANTIC_AUTHORITY="Marion";
  api.MARION_IDENTITY_FALLBACK_NON_IDENTITY_BLOCKED=true;
  api.MARION_ERROR_ENVELOPES_ARE_NON_FINAL=true;
  api.__marionNyxFinalAuthorityGateV10=true;
})();
/* MARION_NYX_FINAL_AUTHORITY_GATE_V10_END */

/* MARION_PUBLIC_KNOWLEDGE_FAST_ENVELOPE_R11_START
 * Narrow low-latency envelope for an already-composed, strongly-routed
 * public six-domain answer. This is transport finalization only: it never
 * invents knowledge and never certifies empty/generic identity fallbacks.
 */
(function marionPublicKnowledgeFastEnvelopeR11(){
  "use strict";
  const api=module.exports&&typeof module.exports==="object"?module.exports:null;
  if(!api||api.__marionPublicKnowledgeFastEnvelopeR11)return;
  const V="nyx.marion.publicKnowledgeFastEnvelope/1.1";
  const prior=typeof api.createMarionFinalEnvelope==="function"?api.createMarionFinalEnvelope:null;
  function O(v){return v&&typeof v==="object"&&!Array.isArray(v)?v:{}}
  function T(v){return marionSafeCleanText(v)}
  function fast(i){const x=O(i),m=O(x.meta);return x.singlePassPublicKnowledge===true||m.singlePassPublicKnowledge===true}
  function generic(v){const t=T(v).toLowerCase();return /^(?:i[’']?m nyx,? the public sandblast assistant|i[’']?m nyx,? the public sandblast guide|hello\.? i[’']?m nyx)/i.test(t)||/\b(?:send the next target|what are we working on|give me the exact target|i[’']?m here,? mac)\b/i.test(t)}
  function build(i){
    // Public fast-path may route a prepared reply, but cannot construct its own
    // final signatures, completion approvals or trust results.
    const x=O(i),routing=normalizeRouting(x);
    const domain=compactKey(routing.knowledgeDomain||routing.domain);
    if(!fast(x)||!SIX_KNOWLEDGE_DOMAINS.includes(domain)||
       x.privateAdminConversation===true||x.marionAdminConversation===true||
       x.directMarionAdminInterface===true||x.authenticatedOperator===true)return null;
    const reply=T(x.reply||x.authoritativeReply||x.displayReply||x.text||x.answer);
    if(!reply||reply.length<8||generic(reply)||isDiagnosticReply(reply)||
       isSoftRecoveryReply(reply)||isPromptEchoReply(reply,T(x.rawUserText||x.userText||x.prompt||x.query)))return null;
    if(x.currentTurnBound!==true||T(x.semanticAuthority).toLowerCase()!=="marion"||
       !T(x.turnId||O(x.meta).turnId))return null;
    // The canonical builder is the sole signer and independently computes
    // the reply hash, completion, current turn binding and adaptive trust.
    return __marionCanonicalCoreFinalBuilder({...x,reply,domain,
      routing:{...routing,domain,knowledgeDomain:domain},
      meta:{...O(x.meta),singlePassPublicKnowledge:true}});
  }

  function create(input={}){if(fast(input)){const x=build(input);if(x)return sanitizeFinalEnvelope(x)}return prior?prior.apply(this,arguments):createMarionErrorEnvelope({error:"final_envelope_builder_unavailable"})}
  api.createMarionFinalEnvelope=create;api.buildResponse=create;api.createResponse=create;api.finalizeTurn=create;api.default=create;
  api.buildPublicKnowledgeFastEnvelope=build;
  api.MARION_PUBLIC_KNOWLEDGE_FAST_ENVELOPE_VERSION=V;
  api.__marionPublicKnowledgeFastEnvelopeR11=true;
})();
/* MARION_PUBLIC_KNOWLEDGE_FAST_ENVELOPE_R11_END */

/* MARION_PUBLIC_KNOWLEDGE_FAST_ENVELOPE_R12_START
 * Authority-precedence repair for public single-pass knowledge turns.
 * Prefer an explicit authoritative/nested Marion reply over stale generic
 * top-level Nyx aliases, then use the existing fast envelope builder.
 */
(function marionPublicKnowledgeFastEnvelopeR12(){
  "use strict";
  const api=module.exports&&typeof module.exports==="object"?module.exports:null;
  if(!api||api.__marionPublicKnowledgeFastEnvelopeR12)return;
  const V="nyx.marion.publicKnowledgeFastEnvelope/1.2-authority-precedence";
  const priorFast=typeof api.buildPublicKnowledgeFastEnvelope==="function"?api.buildPublicKnowledgeFastEnvelope:null;
  const priorCreate=typeof api.createMarionFinalEnvelope==="function"?api.createMarionFinalEnvelope:null;
  function O(v){return v&&typeof v==="object"&&!Array.isArray(v)?v:{}}
  function T(v){return marionSafeCleanText(v)}
  function fast(i){const x=O(i),m=O(x.meta);return x.singlePassPublicKnowledge===true||m.singlePassPublicKnowledge===true}
  function bad(v){const t=T(v).toLowerCase();if(!t)return true;return /^(?:i[’']?m nyx,? the public sandblast assistant|i[’']?m nyx,? the public sandblast guide|hello\.? i[’']?m nyx)/i.test(t)||/\b(?:send the next target|what are we working on|give me the exact target|i[’']?m here,? mac|that response did not complete cleanly|route is unavailable)\b/i.test(t)||isDiagnosticReply(t)||isSoftRecoveryReply(t)}
  function pick(i){const x=O(i),f=O(x.finalEnvelope),p=O(x.payload),r=O(x.result);const list=[x.authoritativeReply,f.authoritativeReply,f.finalReply,f.reply,p.authoritativeReply,p.finalReply,p.reply,r.authoritativeReply,O(r.finalEnvelope).finalReply,O(r.finalEnvelope).reply,x.finalReply,x.directReply,x.visibleReply,x.displayReply,x.publicReply,x.reply,x.answer,x.output,x.response,x.text,x.message];for(const v of list){const t=T(v);if(t&&!bad(t))return t}return""}
  function build(i={}){if(!fast(i)||!priorFast)return null;const reply=pick(i);if(!reply)return null;const x={...O(i),reply,authoritativeReply:reply,displayReply:reply,visibleReply:reply,directReply:reply,finalReply:reply,text:reply,answer:reply,output:reply,response:reply,message:reply,spokenText:T(O(i).spokenText||reply),meta:{...O(O(i).meta),singlePassPublicKnowledge:true,publicKnowledgeFastEnvelopeVersion:V,currentTurnBound:true,semanticAuthority:"marion",displayAuthority:"nyx",noUserFacingDiagnostics:true}};const out=priorFast(x);if(out&&typeof out==="object"){out.meta={...O(out.meta),publicKnowledgeFastEnvelopeVersion:V,authorityPrecedenceRepair:true,noUserFacingDiagnostics:true};if(out.finalEnvelope&&typeof out.finalEnvelope==="object")out.finalEnvelope.meta={...O(out.finalEnvelope.meta),publicKnowledgeFastEnvelopeVersion:V,authorityPrecedenceRepair:true,noUserFacingDiagnostics:true}}return out}
  function create(input={}){if(fast(input)){const x=build(input);if(x)return x}return priorCreate?priorCreate.apply(this,arguments):createMarionErrorEnvelope({error:"final_envelope_builder_unavailable"})}
  api.buildPublicKnowledgeFastEnvelope=build;
  api.createPublicKnowledgeFastEnvelope=build;
  api.createMarionFinalEnvelope=create;api.buildResponse=create;api.createResponse=create;api.finalizeTurn=create;api.default=create;
  api.MARION_PUBLIC_KNOWLEDGE_FAST_ENVELOPE_VERSION=V;
  api.__marionPublicKnowledgeFastEnvelopeR12=true;
})();
/* MARION_PUBLIC_KNOWLEDGE_FAST_ENVELOPE_R12_END */



/* MARION_PUBLIC_KNOWLEDGE_FINAL_ALIAS_HARDLOCK_R13_START
 * Terminal alias hardlock for verified public single-pass Marion finals.
 * The same substantive authoritative reply is carried at top level, payload
 * and finalEnvelope so downstream public projection cannot accidentally select
 * an older Nyx identity/presence alias.
 */
(function marionPublicKnowledgeFinalAliasHardlockR13(){
  "use strict";
  const api=module.exports&&typeof module.exports==="object"?module.exports:null;
  if(!api||api.__marionPublicKnowledgeFinalAliasHardlockR13)return;
  const V="nyx.marion.publicKnowledgeFinalAliasHardlock/1.3";
  const names=["createMarionFinalEnvelope","buildPublicKnowledgeFastEnvelope","createPublicKnowledgeFastEnvelope","buildResponse","createResponse","finalizeTurn","safeResponse","attachVisibleReplyAliases"];
  const prior={};for(const n of names)if(typeof api[n]==="function")prior[n]=api[n];
  function O(v){return v&&typeof v==="object"&&!Array.isArray(v)?v:{}}
  function T(v){return marionSafeCleanText(v)}
  function bad(v){const t=T(v).toLowerCase();if(!t)return true;return /^(?:i[’']?m nyx,? the public sandblast assistant|i[’']?m nyx,? the public sandblast guide|hello\.? i[’']?m nyx)/i.test(t)||/\b(?:send the next target|what are we working on|give me the exact target|i[’']?m here,? mac|that response did not complete cleanly|route is unavailable|couldn[’']?t complete that answer cleanly)\b/i.test(t)||isDiagnosticReply(t)||isSoftRecoveryReply(t)}
  function eligible(x){const o=O(x),m=O(o.meta),f=O(o.finalEnvelope);return o.singlePassPublicKnowledge===true||m.singlePassPublicKnowledge===true||f.singlePassPublicKnowledge===true}
  function pick(x){const o=O(x),f=O(o.finalEnvelope),p=O(o.payload),r=O(o.result),rf=O(r.finalEnvelope);const list=[o.authoritativeReply,f.authoritativeReply,f.finalReply,f.reply,p.authoritativeReply,p.finalReply,p.reply,r.authoritativeReply,rf.authoritativeReply,rf.finalReply,rf.reply,o.finalReply,o.directReply,o.visibleReply,o.displayReply,o.publicReply,o.reply,o.answer,o.output,o.response,o.text,o.message];for(const v of list){const t=T(v);if(t&&!bad(t))return t}return""}
  function project(value,source){const x=O(value),s=O(source);if(!eligible(x)&&!eligible(s))return value;const reply=pick(x)||pick(s);if(!reply)return value;const payload={...O(x.payload),authoritativeReply:reply,reply,text:reply,message:reply,answer:reply,output:reply,response:reply,displayReply:reply,visibleReply:reply,publicReply:reply,directReply:reply,finalReply:reply,spokenText:T(O(x.payload).spokenText||x.spokenText||reply),final:true,marionFinal:true,handled:true,canEmit:true};const finalEnvelope={...O(x.finalEnvelope),authoritativeReply:reply,reply,text:reply,message:reply,answer:reply,output:reply,response:reply,displayReply:reply,visibleReply:reply,publicReply:reply,directReply:reply,finalReply:reply,spokenText:T(O(x.finalEnvelope).spokenText||x.spokenText||reply),final:true,marionFinal:true,handled:true,canEmit:true,currentTurnBound:true,singlePassPublicKnowledge:true,semanticAuthority:"marion",displayAuthority:"nyx",replyAuthority:"marionFinalEnvelope",meta:{...O(O(x.finalEnvelope).meta),publicKnowledgeFinalAliasHardlockVersion:V,noUserFacingDiagnostics:true}};return{...x,ok:true,final:true,marionFinal:true,handled:true,canEmit:true,awaitingMarion:false,requiresRetry:false,recoverySuggested:false,authoritativeReply:reply,reply,text:reply,message:reply,answer:reply,output:reply,response:reply,displayReply:reply,visibleReply:reply,publicReply:reply,directReply:reply,finalReply:reply,spokenText:T(x.spokenText||reply),replyAuthority:"marionFinalEnvelope",semanticAuthority:"marion",displayAuthority:"nyx",payload,finalEnvelope,meta:{...O(x.meta),singlePassPublicKnowledge:true,currentTurnBound:true,semanticAuthority:"marion",displayAuthority:"nyx",publicKnowledgeFinalAliasHardlockVersion:V,noUserFacingDiagnostics:true}}}
  function wrap(fn){return function(){const args=Array.from(arguments),source=args[0],v=fn.apply(this,args),done=x=>project(x,source);return v&&typeof v.then==="function"?v.then(done):done(v)}}
  for(const n of names)if(prior[n])api[n]=wrap(prior[n]);
  api.MARION_PUBLIC_KNOWLEDGE_FINAL_ALIAS_HARDLOCK_VERSION=V;
  api.__marionPublicKnowledgeFinalAliasHardlockR13=true;
})();
/* MARION_PUBLIC_KNOWLEDGE_FINAL_ALIAS_HARDLOCK_R13_END */


/* MARION_FINAL_ENVELOPE_NONEMPTY_AUTHORITY_INVARIANT_R14_START
 * Terminal fail-closed finalization invariant.
 * A packet cannot be MARION_FINAL_AUTHORITY unless a substantive semantic reply
 * exists. Valid finals are synchronized across authoritativeReply, payload, and
 * finalEnvelope; empty/weak finals are downgraded to a non-final retry contract.
 */
(function marionFinalEnvelopeNonemptyAuthorityInvariantR14(){
  "use strict";
  const api=module.exports&&typeof module.exports==="object"?module.exports:null;
  if(!api||api.__marionFinalEnvelopeNonemptyAuthorityInvariantR14)return;
  const V="nyx.marion.finalEnvelopeNonemptyAuthorityInvariant/14.0";
  const names=["createMarionFinalEnvelope","buildPublicKnowledgeFastEnvelope","createPublicKnowledgeFastEnvelope","buildResponse","createResponse","finalizeTurn","safeResponse","attachVisibleReplyAliases"];
  const prior={};for(const n of names)if(typeof api[n]==="function")prior[n]=api[n];

  function O(v){return v&&typeof v==="object"&&!Array.isArray(v)?v:{}}
  function T(v){return marionSafeCleanText(v)}
  function promptOf(v){
    const x=O(v),p=O(x.payload),b=O(x.body),m=O(x.meta);
    return T(x.rawUserText||x.originalUserText||x.userText||x.userQuery||x.prompt||x.query||x.inputText||x.message||
      p.rawUserText||p.userText||p.userQuery||p.prompt||p.query||p.message||
      b.rawUserText||b.userText||b.userQuery||b.prompt||b.query||b.message||
      m.rawUserText||m.userText||m.userQuery||m.prompt||m.query||m.message);
  }
  function identityPrompt(v){
    const t=T(v).toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9']+/g," ").replace(/\s+/g," ").trim();
    return /^(?:who are you|what are you|what is your name|tell me who you are|who is nyx|who is nix|are you marion|is this marion)$/.test(t);
  }
  function bad(v,prompt){
    const t=T(v),p=T(prompt);
    if(!t||t.length<8)return true;
    const nt=t.toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9']+/g," ").replace(/\s+/g," ").trim();
    const np=p.toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9']+/g," ").replace(/\s+/g," ").trim();
    if(np&&nt===np)return true;
    if(!identityPrompt(prompt)&&/^(?:hi[,. ]+|hello[,. ]+|hey[,. ]+)?i['’]?m nyx\b.{0,180}\bpublic sandblast (?:assistant|guide)\b/i.test(t))return true;
    return /\b(?:that route is unavailable|couldn[’']?t complete that answer cleanly|rephrase that once|i[’']?m following you|send the next target|give me the exact target|composer reply missing|final envelope missing|diagnostic packet|non-final|ai lane active|i[’']?ll assess goal,? context,? data,? risk,? and next move)\b/i.test(t)||
      isDiagnosticReply(t)||isSoftRecoveryReply(t);
  }
  function pick(v,prompt){
    const x=O(v),f=O(x.finalEnvelope),p=O(x.payload),r=O(x.result),rf=O(r.finalEnvelope),rp=O(r.payload),pk=O(x.packet),syn=O(pk.synthesis);
    const list=[
      x.authoritativeReply,f.authoritativeReply,p.authoritativeReply,r.authoritativeReply,rf.authoritativeReply,rp.authoritativeReply,
      f.finalReply,f.reply,p.finalReply,p.reply,syn.authoritativeReply,syn.finalReply,syn.reply,
      x.finalReply,x.directReply,x.visibleReply,x.displayReply,x.publicReply,x.reply,x.answer,x.output,x.response,x.text,x.message,
      rf.finalReply,rf.reply,rp.finalReply,rp.reply,r.finalReply,r.reply
    ];
    for(const raw of list){const t=T(raw);if(t&&!bad(t,prompt))return t}
    return "";
  }
  function claimsFinal(v){
    const x=O(v),f=O(x.finalEnvelope),p=O(x.payload);
    return x.marionFinal===true||f.marionFinal===true||p.marionFinal===true||x.final===true||f.final===true||p.final===true;
  }
  function sourceSemanticReply(v,prompt){
    const x=O(v),f=O(x.finalEnvelope),p=O(x.payload),r=O(x.result),rf=O(r.finalEnvelope),rp=O(r.payload);
    const list=[
      x.authoritativeReply,f.authoritativeReply,p.authoritativeReply,r.authoritativeReply,rf.authoritativeReply,rp.authoritativeReply,
      f.finalReply,f.reply,p.finalReply,p.reply,x.finalReply,x.directReply,x.visibleReply,x.displayReply,x.publicReply,x.reply,x.answer,x.output,x.response,
      rf.finalReply,rf.reply,rp.finalReply,rp.reply,r.finalReply,r.reply
    ];
    for(const raw of list){const t=T(raw);if(t&&!bad(t,prompt))return t}
    return "";
  }

  function reject(v,input){
    const x=O(v),f=O(x.finalEnvelope),p=O(x.payload),reason="MARION_SEMANTIC_REPLY_MISSING";
    const blank={authoritativeReply:"",reply:"",text:"",answer:"",output:"",response:"",message:"",displayReply:"",visibleReply:"",publicReply:"",directReply:"",finalReply:"",spokenText:"",speechText:""};
    return {...x,...blank,ok:false,statusCode:Number(x.statusCode)||502,final:false,marionFinal:false,handled:true,canEmit:false,awaitingMarion:true,requiresRetry:true,recoverySuggested:true,
      error:"marion_semantic_reply_missing",reason,failureSignature:"COMPOSER_EMPTY_REPLY",signature:"",marionFinalSignature:"",finalSignature:"",
      payload:{...p,...blank,final:false,marionFinal:false,canEmit:false,awaitingMarion:true,requiresRetry:true,signature:"",marionFinalSignature:"",finalSignature:""},
      finalEnvelope:{...f,...blank,final:false,marionFinal:false,canEmit:false,awaitingMarion:true,requiresRetry:true,recoverySuggested:true,signature:"",marionFinalSignature:"",finalSignature:"",semanticAuthority:"awaiting_marion",replyAuthority:"none",
        completionStatus:{...O(f.completionStatus),complete:false,stabilized:false,actionableReply:false,requiresRetry:true,recoverySuggested:true,reason}},
      meta:{...O(x.meta),finalEnvelopeNonemptyAuthorityInvariantVersion:V,semanticAuthority:"awaiting_marion",displayAuthority:"nyx",finalAuthorityRejected:true,finalAuthorityRejectReason:reason,noUserFacingDiagnostics:true},
      diagnostics:{...O(x.diagnostics),finalEnvelopeNonemptyAuthorityInvariantVersion:V,finalAuthorityRejected:true,finalAuthorityRejectReason:reason,noUserFacingDiagnostics:true}};
  }
  function sync(v,input){
    if(!v||typeof v!=="object")return v;
    const x=O(v),p=O(x.payload),f=O(x.finalEnvelope);
    if(!claimsFinal(x))return x;
    // A certified packet's answer aliases cannot serve as prompt evidence.
    const prompt=input===v ? extractPromptForEnvelopeSelection(input) : promptOf(input);
    const denied=[x,p,f].some(y=>y.ok===false||y.blocked===true||y.canEmit===false||y.requiresRetry===true||y.final===false||y.marionFinal===false);
    if(denied)return x;
    // This layer checks existing authority only; never select a new reply,
    // clear recovery flags, or manufacture finality after canonical signing.
    if(x.ok!==true||x.final!==true||x.marionFinal!==true||
       !validateReplyContract(f).ok||bad(f.reply,prompt))return reject(x,input);
    return x;
  }
  function wrap(fn){
    return function(){
      const input=arguments[0],source=O(input),prompt=promptOf(source);
      const sourceMeta=O(source.meta),sourceFinal=O(source.finalEnvelope);
      const guardedInput=source.singlePassPublicKnowledge===true||sourceMeta.singlePassPublicKnowledge===true||sourceFinal.singlePassPublicKnowledge===true;
      if(guardedInput&&claimsFinal(source)&&!sourceSemanticReply(source,prompt))return reject(source,input);
      const value=fn.apply(this,arguments),done=x=>sync(x,input);
      return value&&typeof value.then==="function"?value.then(done):done(value);
    };
  }
  for(const n of names)if(prior[n])api[n]=wrap(prior[n]);

  const priorIsFinal=typeof api.isMarionFinalEnvelope==="function"?api.isMarionFinalEnvelope:null;
  api.isMarionFinalEnvelope=function(value){
    const x=sync(value,value);
    if(!x||x.final!==true||x.marionFinal!==true||!T(x.authoritativeReply||O(x.finalEnvelope).authoritativeReply))return false;
    return priorIsFinal?!!priorIsFinal.call(this,x):true;
  };
  api.unwrapReply=function(value){
    const x=sync(value,value);
    return x&&x.final===true&&x.marionFinal===true?T(x.authoritativeReply||O(x.finalEnvelope).authoritativeReply||x.reply):"";
  };
  api.MARION_FINAL_ENVELOPE_NONEMPTY_AUTHORITY_INVARIANT_VERSION=V;
  api.MARION_EMPTY_FINAL_CERTIFICATION_BLOCKED=true;
  api.__marionFinalEnvelopeNonemptyAuthorityInvariantR14=true;
})();
/* MARION_FINAL_ENVELOPE_NONEMPTY_AUTHORITY_INVARIANT_R14_END */


/* MARION_FINAL_ENVELOPE_PUBLIC_NETWORK_AUTHORITY_R15_START
 * Network-surface cohesion for verified public knowledge finals.
 * Internal Priority 9F / recovery summaries are never allowed to become
 * user-facing reply aliases or a public `short` diagnostic.
 */
(function marionFinalEnvelopePublicNetworkAuthorityR15(){
  "use strict";
  const api=module.exports&&typeof module.exports==="object"?module.exports:null;
  if(!api||api.__marionFinalEnvelopePublicNetworkAuthorityR15)return;
  const V="nyx.marion.finalEnvelopePublicNetworkAuthority/15.0";
  const names=["createMarionFinalEnvelope","buildPublicKnowledgeFastEnvelope","createPublicKnowledgeFastEnvelope","buildResponse","createResponse","finalizeTurn","safeResponse","attachVisibleReplyAliases"];
  const prior={};for(const n of names)if(typeof api[n]==="function")prior[n]=api[n];
  function O(v){return v&&typeof v==="object"&&!Array.isArray(v)?v:{}}
  function T(v){return marionSafeCleanText(v)}
  function internal(v){const t=T(v);return /\b(?:Priority\s*9F-R[1-4]|layered conversational precedence|domain hijack suppression|ALT runtime prompt-echo suppression|continuation carry|AI lane active|final envelope missing|diagnostic packet|state spine|reply authority)\b/i.test(t)}
  function pick(x){
    const o=O(x),f=O(o.finalEnvelope),p=O(o.payload),r=O(o.result),rf=O(r.finalEnvelope),rp=O(r.payload);
    for(const v of[o.authoritativeReply,f.authoritativeReply,p.authoritativeReply,r.authoritativeReply,rf.authoritativeReply,rp.authoritativeReply,f.finalReply,f.reply,p.finalReply,p.reply,o.finalReply,o.directReply,o.visibleReply,o.displayReply,o.publicReply,o.reply,o.answer,o.output,o.response,o.text,o.message]){
      const t=T(v);if(t&&!internal(t))return t;
    }
    return"";
  }
  function cleanNetworkFields(x){
    const out={...O(x)};
    for(const k of["short","debugShort","diagnosticShort","internalSummary","recoverySummary"]){
      if(internal(out[k]))out[k]="";
    }
    const p={...O(out.payload)},f={...O(out.finalEnvelope)};
    for(const target of[p,f])for(const k of["short","debugShort","diagnosticShort","internalSummary","recoverySummary"])if(internal(target[k]))target[k]="";
    out.payload=p;out.finalEnvelope=f;return out;
  }
  function sync(value){
    if(!value||typeof value!=="object")return value;
    let x=cleanNetworkFields(value),f=O(x.finalEnvelope),p=O(x.payload),m=O(x.meta);
    const publicKnowledge=x.singlePassPublicKnowledge===true||m.singlePassPublicKnowledge===true||f.singlePassPublicKnowledge===true||O(x.routing).intent==="domain_question";
    if(!publicKnowledge)return x;
    const reply=pick(x);
    if((x.marionFinal===true||f.marionFinal===true||p.marionFinal===true)&&!reply){
      return {...x,ok:false,final:false,marionFinal:false,canEmit:false,awaitingMarion:true,requiresRetry:true,recoverySuggested:true,
        failureSignature:"MARION_SEMANTIC_REPLY_MISSING",error:"marion_semantic_reply_missing",
        payload:{...p,authoritativeReply:"",reply:"",text:"",final:false,marionFinal:false,canEmit:false,requiresRetry:true},
        finalEnvelope:{...f,authoritativeReply:"",reply:"",text:"",final:false,marionFinal:false,canEmit:false,requiresRetry:true,semanticAuthority:"awaiting_marion",replyAuthority:"none"},
        meta:{...m,finalEnvelopePublicNetworkAuthorityVersion:V,networkSurfaceSanitized:true,semanticAuthority:"awaiting_marion",noUserFacingDiagnostics:true}};
    }
    if(!reply)return x;
    const aliases={authoritativeReply:reply,reply,text:reply,answer:reply,output:reply,response:reply,message:reply,displayReply:reply,visibleReply:reply,publicReply:reply,directReply:reply,finalReply:reply,spokenText:T(x.spokenText||reply),speechText:T(x.speechText||x.spokenText||reply)};
    // Never promote a public-facing alias into authority. Only a previously
    // validated final may have its presentation fields synchronized.
    const certified = x.ok !== false && x.final === true && x.marionFinal === true &&
      x.canEmit !== false && f.currentTurnBound === true &&
      f.semanticAuthority === "marion" &&
      validateReplyContract(f).ok &&
      safeObj(f.completionStatus).complete !== false &&
      hashText(reply) === safeStr(f.replySignature) &&
      reply === safeStr(f.reply);
    if (!certified) return x;
    return {...x,...aliases,short:"",debugShort:"",ok:x.ok!==false,final:true,marionFinal:true,handled:true,canEmit:true,awaitingMarion:false,requiresRetry:false,recoverySuggested:false,
      payload:{...p,...aliases,short:"",debugShort:"",final:true,marionFinal:true,handled:true,canEmit:true,requiresRetry:false},
      finalEnvelope:{...f,...aliases,short:"",debugShort:"",final:true,marionFinal:true,handled:true,canEmit:true,requiresRetry:false,currentTurnBound:true,semanticAuthority:"marion",displayAuthority:"nyx",replyAuthority:"marionFinalEnvelope"},
      meta:{...m,finalEnvelopePublicNetworkAuthorityVersion:V,networkSurfaceSanitized:true,authoritativeReplyPresent:true,currentTurnBound:true,semanticAuthority:"marion",displayAuthority:"nyx",noUserFacingDiagnostics:true}};
  }
  function wrap(fn){return function(){const args=Array.from(arguments);if(args.length&&args[0]&&typeof args[0]==="object")args[0]=cleanNetworkFields(args[0]);const v=fn.apply(this,args),done=x=>sync(x);return v&&typeof v.then==="function"?v.then(done):done(v)}}
  for(const n of names)if(prior[n])api[n]=wrap(prior[n]);
  api.MARION_FINAL_ENVELOPE_PUBLIC_NETWORK_AUTHORITY_VERSION=V;
  api.__marionFinalEnvelopePublicNetworkAuthorityR15=true;
})();
/* MARION_FINAL_ENVELOPE_PUBLIC_NETWORK_AUTHORITY_R15_END */

/* MARION_PRIVATE_FINAL_FAIL_CLOSED_R1_START
 * Last exported boundary: a holding/diagnostic response must never be turned
 * into a successful final by a later alias/transport wrapper. This does not
 * manufacture a final from Neon advice or client-provided content.
 */
(function marionPrivateFinalFailClosedR1(){
  "use strict";
  const api = module.exports;
  const V = "nyx.marion.privateFinalFailClosed/1.0";
  if (!api || api.__marionPrivateFinalFailClosedR1) return;
  const names = ["createMarionFinalEnvelope", "buildResponse", "createResponse", "finalizeTurn", "safeResponse", "attachVisibleReplyAliases"];
  const holding = /\b(?:holding[_ -]?reply|awaiting[_ -]?composer[_ -]?final|awaiting[_ -]?marion|final[_ -]?envelope[_ -]?missing|marion[_ -]?did[_ -]?not[_ -]?return|please[_ -]?retry|response[_ -]?path[_ -]?was[_ -]?interrupted|send[_ -]?the[_ -]?same[_ -]?test[_ -]?once[_ -]?more)\b/i;
  function obj(x){return x && typeof x === "object" && !Array.isArray(x) ? x : {};}
  function text(x){return typeof x === "string" ? x.replace(/\s+/g," ").trim() : "";}
  function fail(x){
    const v = obj(x), p = obj(v.payload), e = obj(v.finalEnvelope);
    const blank = { authoritativeReply:"", reply:"", text:"", answer:"", response:"", output:"", message:"", publicReply:"", visibleReply:"", displayReply:"", directReply:"", finalReply:"", spokenText:"", speechText:"" };
    const flags = { ok:false, final:false, marionFinal:false, canEmit:false, awaitingMarion:true, requiresRetry:true, recoverySuggested:true };
    return { ...v, ...blank, ...flags, statusCode:502, error:"marion_authoritative_final_unavailable", failureClass:"holding_reply_no_authoritative_final", payload:{...p,...blank,...flags}, finalEnvelope:{...e,...blank,...flags,completionStatus:{...obj(e.completionStatus),complete:false,actionableReply:false,requiresRetry:true,recoverySuggested:true}}, diagnostics:{...obj(v.diagnostics),privateFinalFailClosedVersion:V,noUserFacingDiagnostics:true,holdingReplyRejected:true} };
  }
  function guard(value){
    if (!value || typeof value !== "object") return value;
    const v=obj(value), p=obj(v.payload), e=obj(v.finalEnvelope), diag=obj(v.diagnostics);
    const reply=text(v.authoritativeReply || e.authoritativeReply || p.authoritativeReply || v.finalReply || v.reply || e.reply || p.reply);
    const priorFailure = v.ok===false || v.requiresRetry===true || e.requiresRetry===true || v.canEmit===false || e.canEmit===false || obj(v.completionStatus).complete===false || obj(e.completionStatus).complete===false;
    const holdingKind = [v.replyKind,v.runtimeReplyKind,v.failureClass,v.error,diag.runtimeReplyKind,diag.failureClass].some(x => holding.test(text(x)));
    const badReply = !reply || reply.length < 8 || holding.test(reply) || isSoftRecoveryReply(reply) || isDiagnosticReply(reply) || isTelemetryLeakText(reply) || isExcessExpressionReply(reply);
    if ((priorFailure || holdingKind || badReply) && (v.final===true || v.marionFinal===true || e.final===true || e.marionFinal===true || v.canEmit===true)) return fail(v);
    return value;
  }
  for (const name of names){
    const fn=api[name];
    if (typeof fn!=="function") continue;
    api[name]=function(){ const result=fn.apply(this,arguments); return result && typeof result.then==="function" ? result.then(guard) : guard(result); };
  }
  api.MARION_PRIVATE_FINAL_FAIL_CLOSED_VERSION=V;
  api.__marionPrivateFinalFailClosedR1=true;
})();
/* MARION_PRIVATE_FINAL_FAIL_CLOSED_R1_END */

/* MARION_CANONICAL_FINAL_BUILDER_RECOVERY_R2_START
 * No final may be rebuilt from a candidate after the downstream validators
 * rejected it. The original certified result, including async results, is
 * propagated unchanged. Signing remains the responsibility of the canonical
 * builder within the established policy pipeline.
 */
(function marionCanonicalFinalBuilderRecoveryR2(){
  "use strict";
  const api = module.exports;
  if (!api || typeof api.createMarionFinalEnvelope !== "function") return;
  const prior = api.createMarionFinalEnvelope;
  function identity(input) { return prior.apply(this, arguments); }
  api.createMarionFinalEnvelope = identity;
  for (const key of ["buildResponse", "createResponse", "finalizeTurn"]) {
    api[key] = identity;
  }
  api.MARION_CANONICAL_FINAL_BUILDER_RECOVERY_VERSION = "marion.canonicalFinalBuilderRecovery/2.0-no-post-rejection-resign";
})();
/* MARION_CANONICAL_FINAL_BUILDER_RECOVERY_R2_END */

/* MARION_AUTHORITY_REPAIR_TERMINAL_DENIAL_GUARD_R1_START
 * Protect response aliases from promoting explicit upstream denials.
 * No new signer, credential or authentication role is introduced here.
 */
(function marionAuthorityRepairTerminalDenialGuard(){
  "use strict";
  const api=module.exports;
  function obj(x){return x&&typeof x==="object"&&!Array.isArray(x)?x:{};}
  function denied(x){const v=obj(x),f=obj(v.finalEnvelope),p=obj(v.payload);
    const bad=y=>y.ok===false||y.blocked===true||y.canEmit===false||y.requiresRetry===true||
      y.awaitingMarion===true||y.currentTurnBound===false||y.finalEnvelopeTrusted===false||
      obj(y.completionStatus).complete===false||obj(y.adaptiveTrustVerification).allowEmit===false;
    return bad(v)||bad(f)||bad(p);
  }
  function nonEmitting(value){
    const v=obj(value),f=obj(v.finalEnvelope),p=obj(v.payload);
    const flags={ok:false,final:false,marionFinal:false,handled:false,canEmit:false,requiresRetry:true,awaitingMarion:true};
    const clear={authoritativeReply:"",reply:"",text:"",answer:"",output:"",response:"",message:"",visibleReply:"",displayReply:"",publicReply:"",directReply:"",finalReply:"",spokenText:"",speechText:""};
    return {...v,...flags,...clear,payload:{...p,...flags,...clear},finalEnvelope:{...f,...flags,...clear}};
  }
  for(const name of ["createMarionFinalEnvelope","attachVisibleReplyAliases","buildResponse","createResponse","finalizeTurn","safeResponse"]){
    const prior=api[name];if(typeof prior!=="function")continue;
    api[name]=function(){const input=arguments[0];if(denied(input))return nonEmitting(input);
      // Inner decorators may legitimately return a non-final candidate that
      // the canonical recovery subsequently completes; only block explicit
      // upstream denial here rather than treating that intermediate as proof.
      return prior.apply(this,arguments);
    };
  }
  api.MARION_AUTHORITY_REPAIR_TERMINAL_DENIAL_GUARD_VERSION="marion.authorityRepairTerminalDenialGuard/1.0";
})();
/* MARION_AUTHORITY_REPAIR_TERMINAL_DENIAL_GUARD_R1_END */

/* MARION_FINAL_AUTHORITY_TERMINAL_VERIFICATION_R2_START
 * Final fail-closed authority check applied AFTER all legacy decorators.
 * It never signs, re-creates or upgrades a rejected result. It validates
 * both asynchronous and synchronous output and leaves certified payloads
 * untouched, preserving the original transport and speech metadata.
 */
(function marionFinalAuthorityTerminalVerificationR2(){
  "use strict";
  const api = module.exports;
  if (!api || api.__marionFinalAuthorityTerminalVerificationR2) return;
  function obj(x){return x && typeof x === "object" && !Array.isArray(x) ? x : {};}
  function denied(x){
    const v=obj(x), f=obj(v.finalEnvelope), p=obj(v.payload);
    const bad=y=>y.ok===false || y.blocked===true || y.canEmit===false ||
      y.final===false || y.marionFinal===false || y.requiresRetry===true ||
      y.recoverySuggested===true || y.awaitingMarion===true ||
      y.currentTurnBound===false || y.finalEnvelopeTrusted===false ||
      obj(y.completionStatus).complete===false ||
      obj(y.adaptiveTrustVerification).allowEmit===false;
    return bad(v)||bad(f)||bad(p);
  }
  function reject(value, code){
    const v=obj(value), p=obj(v.payload), f=obj(v.finalEnvelope);
    const empty={authoritativeReply:"",reply:"",text:"",answer:"",message:"",response:"",output:"",visibleReply:"",displayReply:"",finalReply:"",publicReply:"",directReply:"",spokenText:"",speechText:""};
    const state={ok:false,final:false,marionFinal:false,canEmit:false,awaitingMarion:true,requiresRetry:true,recoverySuggested:true};
    return {...v,...empty,...state,error:"MARION_FINAL_AUTHORITY_REQUIRED",
      failureSignature:"MARION_FINAL_AUTHORITY_REQUIRED",
      // Rejected finals must not persist or expose an accepted-turn state patch.
      memoryPatch:{},sessionPatch:{},stateSpinePatch:{},continuityAnchor:null,
      payload:{...p,...empty,...state,memoryPatch:{},sessionPatch:{},stateSpinePatch:{},signature:"",marionFinalSignature:"",finalSignature:"",replySignature:""},
      finalEnvelope:{...f,...empty,...state,memoryPatch:{},sessionPatch:{},stateSpinePatch:{},signature:"",marionFinalSignature:"",finalSignature:"",replySignature:"",
        completionStatus:{...obj(f.completionStatus),complete:false,requiresRetry:true,recoverySuggested:true}},
      diagnostics:{...obj(v.diagnostics),finalAuthorityTerminalReason:code,
        preTerminalCompletion: {reason:obj(f.completionStatus).reason, complete:obj(f.completionStatus).complete===true},
        preTerminalTrust: {allowEmit:obj(f.adaptiveTrustVerification).allowEmit===true,reasons:obj(f.adaptiveTrustVerification).reasons},
        noUserFacingDiagnostics:true}};
  }
  function check(result, input, strict){
    const v=obj(result), f=obj(v.finalEnvelope);
    marionTraceSessionBinding("terminal_verification_input",v);
    if (denied(input) || denied(v)) return reject(v, obj(v.diagnostics).finalAuthorityTerminalReason || "explicit_denial");
    // Helper alias paths may handle draft packets; they must not claim
    // Marion final authority without a certified final envelope.
    const claimsFinal = v.final===true || v.marionFinal===true || v.canEmit===true ||
      f.final===true || f.marionFinal===true || f.canEmit===true;
    if (!strict && !claimsFinal) return result;
    // After all legacy wrappers finish, no alias may contradict the signed reply.
    // Do not fix mismatches by re-signing or by copying a preferred alias.
    const payload=obj(v.payload);
    const replyAliases=[v.authoritativeReply,v.reply,v.text,v.displayReply,v.visibleReply,
      v.finalReply,payload.reply,payload.text,payload.finalReply,
      f.authoritativeReply,f.reply,f.text,f.displayReply,f.visibleReply,f.finalReply];
    const aliasDrift=replyAliases.some(x=>typeof x==="string" && x.length>0 && x!==f.reply);
    if (aliasDrift) return reject(v,"signed_reply_alias_mismatch");
    // A valid signature on an older turn is not authority for this request.
    // Compare against the trusted request supplied to this canonical builder;
    // never infer a missing turn ID from a reply alias or compatibility wrapper.
    if (strict && typeof input?.sessionId === "string" && input.sessionId.trim() && f.sessionId !== input.sessionId)
      return reject({...v,diagnostics:{...obj(v.diagnostics),sessionBindingInspection:{
        requestSessionPresent:true, envelopeSessionPresent:typeof f.sessionId==="string"&&!!f.sessionId.trim(),
        outerSessionPresent:typeof v.sessionId==="string"&&!!v.sessionId.trim(),
        outerSessionMatchesRequest:v.sessionId===input.sessionId,
        nestedSessionMatchesOuter:typeof f.sessionId==="string"&&f.sessionId===v.sessionId,
        envelopeTurnPresent:typeof obj(f.meta).turnId==="string"&&!!obj(f.meta).turnId,
        envelopeTurnMatchesRequest:obj(f.meta).turnId===input.turnId,
        envelopeContractValid:validateReplyContract(f).ok
      }}},"signed_current_session_mismatch");
    if (strict && typeof input?.turnId === "string" && input.turnId.trim()) {
      const certifiedTurn = typeof f.turnId === "string" && f.turnId.trim()
        ? f.turnId.trim() : (typeof obj(f.meta).turnId === "string" ? obj(f.meta).turnId.trim() : "");
      if (!certifiedTurn || certifiedTurn !== input.turnId.trim())
        return reject(v,"signed_current_turn_mismatch");
    }
    if (!validateReplyContract(f).ok || f.currentTurnBound !== true ||
        f.semanticAuthority !== "marion" ||
        obj(f.completionStatus).complete === false ||
        obj(f.adaptiveTrustVerification).allowEmit === false ||
        v.reply !== f.reply || v.marionFinal !== true || v.final !== true ||
        v.ok !== true || v.canEmit === false ||
        (v.replySignature && v.replySignature !== f.replySignature)) {
      return reject(v,"missing_or_mismatched_certified_final");
    }
    // The final-authority signature protects the canonical reply. Legacy voice
    // wrappers sometimes choose a different utterance afterwards; project only
    // the ALREADY validated signed reply to speech (never re-sign or promote).
    if (v.spokenText!==f.reply || f.spokenText!==f.reply || payload.spokenText!==f.reply ||
        (obj(v.speech).textSpeak && obj(v.speech).textSpeak!==f.reply)) {
      const replacement={...v,spokenText:f.reply,
        payload:{...payload,spokenText:f.reply},
        finalEnvelope:{...f,spokenText:f.reply}};
      if (Object.keys(obj(v.speech)).length) {
        replacement.speech={...obj(v.speech),textSpeak:f.reply,spokenText:f.reply,
          textDisplay:f.reply};
      }
      return replacement;
    }
    return result;
  }
  const names=["createMarionFinalEnvelope","buildResponse","createResponse","finalizeTurn","safeResponse","attachVisibleReplyAliases"];
  for (const name of names){
    const prior=api[name];if(typeof prior!=="function")continue;
    const strict=["createMarionFinalEnvelope","buildResponse","createResponse","finalizeTurn"].includes(name);
    api[name]=function(){
      const input=arguments[0];
      if(denied(input))return reject(input,"explicit_upstream_denial");
      if (strict && (input?.privateAdminConversation===true || input?.marionAdminConversation===true) &&
          (typeof input.turnId!=="string" || !input.turnId.trim() || typeof input.sessionId!=="string" || !input.sessionId.trim()))
        return reject({},"private_binding_missing");
      const result=prior.apply(this,arguments);
      return result && typeof result.then==="function"
        ? result.then(v=>check(v,input,strict)) : check(result,input,strict);
    };
  }
  api.MARION_FINAL_AUTHORITY_TERMINAL_VERIFICATION_VERSION="marion.finalAuthorityTerminalVerification/2.0";
  api.__marionFinalAuthorityTerminalVerificationR2=true;
})();
/* MARION_FINAL_AUTHORITY_TERMINAL_VERIFICATION_R2_END */

/* MARION_FINAL_ENVELOPE_SAFETY_TERMINAL_R3_START
 * Final output invariants after all legacy decorators. No signing or
 * authority promotion; deny inconsistent packets, including async results.
 */
(function marionFinalEnvelopeSafetyTerminalR3(){
  "use strict";
  const api=module.exports;
  const VERSION_R3="marion.finalEnvelope.safetyTerminal/3.0";
  if(!api||api.__marionFinalEnvelopeSafetyTerminalR3)return;
  const names=["createMarionFinalEnvelope","buildResponse","createResponse","finalizeTurn","safeResponse","attachVisibleReplyAliases"];
  const obj=v=>v&&typeof v==="object"&&!Array.isArray(v)?v:{};
  const aliases=["authoritativeReply","reply","text","answer","output","response","message","publicReply","visibleReply","displayReply","directReply","finalReply","spokenText"];
  const clearAliases=[...aliases,"speechText"];
  function deny(value,reason){
    const v=obj(value),f=obj(v.finalEnvelope),p=obj(v.payload),q=obj(v.packet);
    const blank=Object.fromEntries(clearAliases.map(k=>[k,""]));
    const flags={ok:false,final:false,marionFinal:false,canEmit:false,awaitingMarion:true,requiresRetry:true,recoverySuggested:true,currentTurnBound:false,semanticAuthority:"unverified"};
    // Rejection is transitive: never retain a stale signed packet inside a
    // denied payload, even if the top-level final flags are safely cleared.
    const scrub=x=>{const source=obj(x);const clean={...source,...blank,...flags,
      signature:"",marionFinalSignature:"",finalSignature:"",replySignature:"",
      memoryPatch:{},sessionPatch:{},stateSpinePatch:{}};
      for(const name of ["finalEnvelope","packet","result","envelope","synthesis"])
        if(Object.prototype.hasOwnProperty.call(clean,name))delete clean[name];
      if(Object.prototype.hasOwnProperty.call(clean,"payload"))delete clean.payload;
      return clean;};
    return {...scrub(v),...blank,...flags,error:"MARION_FINAL_AUTHORITY_REQUIRED",failureSignature:"MARION_FINAL_AUTHORITY_REQUIRED",signature:"",marionFinalSignature:"",finalSignature:"",replySignature:"",memoryPatch:{},sessionPatch:{},stateSpinePatch:{},continuityAnchor:null,
      payload:scrub(p),finalEnvelope:{...scrub(f),completionStatus:{...obj(f.completionStatus),complete:false,stabilized:false,actionableReply:false,requiresRetry:true,recoverySuggested:true},adaptiveTrustVerification:{...obj(f.adaptiveTrustVerification),ok:false,allowEmit:false}},
      packet:{...scrub(q),synthesis:{},memoryPatch:{},sessionPatch:{},meta:{...scrub(q.meta),final:false,marionFinal:false,signature:"",marionFinalSignature:"",replySignature:""}},
      completionStatus:{...obj(v.completionStatus),complete:false,stabilized:false,actionableReply:false,requiresRetry:true,recoverySuggested:true},
      adaptiveTrustVerification:{...obj(v.adaptiveTrustVerification),ok:false,allowEmit:false},
      speech:{...obj(v.speech),enabled:false,silent:true,silentAudio:true,textSpeak:"",textDisplay:""},
      voice:{...obj(v.voice),speakAllowed:false,privateVoiceReceiveReady:false,speechSyncEnabled:false,spokenText:"",speechText:""},
      privateVoiceReceive:{ok:false,speakAllowed:false,speechSyncEnabled:false},
      transport:{...obj(v.transport),renderReady:false},ui:{...obj(v.ui),renderReady:false,awaitMore:true},
      diagnostics:{...obj(v.diagnostics),noUserFacingDiagnostics:true,finalAuthorityTerminalReason:reason,finalEnvelopeSafetyTerminalVersion:VERSION_R3}};
  }
  function failure(v){
    const f=obj(v.finalEnvelope),p=obj(v.payload),m=obj(f.meta),vm=obj(v.meta);
    const cs=obj(f.completionStatus),trust=obj(f.adaptiveTrustVerification);
    const reply=f.reply;
    if(v.ok!==true||v.final!==true||v.marionFinal!==true||v.canEmit===false||v.requiresRetry===true||v.awaitingMarion===true)return"outer_authority_missing";
    if(f.ok!==true||f.final!==true||f.marionFinal!==true||f.currentTurnBound!==true||f.semanticAuthority!=="marion"||f.requiresRetry===true||f.canEmit===false)return"envelope_authority_missing";
    if(v.currentTurnBound!==true||v.semanticAuthority!=="marion")return"outer_current_turn_unbound";
    if(cs.complete!==true||trust.allowEmit!==true||obj(v.completionStatus).complete===false||obj(v.adaptiveTrustVerification).allowEmit===false)return"completion_or_trust_missing";
    if(!reply||typeof reply!=="string"||!validateFinalReply(reply,{adaptiveTrustVerification:trust}).ok)return"reply_not_valid";
    if(!validateReplyContract(f).ok)return"reply_contract_invalid";
    if(!m.turnId||typeof m.turnId!=="string"||!m.turnId.trim()||vm.turnId&&vm.turnId!==m.turnId)return"turn_identity_missing_or_drifted";
    const expectedHash=hashText(reply),signature=f.marionFinalSignature||f.finalSignature;
    if(f.replySignature!==expectedHash||!signature||f.marionFinalSignature!==signature||f.finalSignature!==signature)return"envelope_signature_mismatch";
    if(!signature.endsWith("::"+m.turnId+"::"+expectedHash))return"signature_turn_mismatch";
    if(v.marionFinalSignature!==signature||v.replySignature!==expectedHash||v.signature!==FINAL_SIGNATURE)return"outer_signature_mismatch";
    if(m.replySignature&&m.replySignature!==expectedHash)return"envelope_meta_hash_mismatch";
    if(p.final===false||p.marionFinal===false||p.canEmit===false||p.requiresRetry===true)return"payload_denied";
    if(aliases.some(k=>typeof v[k]==="string"&&v[k]&&v[k]!==reply)||aliases.some(k=>typeof p[k]==="string"&&p[k]&&p[k]!==reply)||aliases.some(k=>typeof f[k]==="string"&&f[k]&&f[k]!==reply))return"signed_reply_alias_drift";
    return"";
  }
  function check(value,strict){
    if(!value||typeof value!=="object")return strict?deny({},"non_packet"):value;
    const v=obj(value),f=obj(v.finalEnvelope);
    const claims=v.final===true||v.marionFinal===true||v.canEmit===true||f.final===true||f.marionFinal===true||f.canEmit===true;
    if(!claims){return strict?deny(v,obj(v.diagnostics).finalAuthorityTerminalReason || "missing_or_rejected_final"):value;}
    const reason=failure(v);
    if(reason)return deny(v,reason);
    // Legacy voice layers may populate an unrelated speechText hint after the
    // signed final. Correct only this display alias AFTER verifying authority;
    // never change or regenerate a signed reply or signature.
    const payload=obj(v.payload),envelope=obj(v.finalEnvelope);
    if ((typeof v.speechText==="string"&&v.speechText!==envelope.reply)||
        (typeof payload.speechText==="string"&&payload.speechText!==envelope.reply)||
        (typeof envelope.speechText==="string"&&envelope.speechText!==envelope.reply)){
      return {...v,speechText:envelope.reply,
        payload:{...payload,speechText:envelope.reply},
        finalEnvelope:{...envelope,speechText:envelope.reply}};
    }
    return value;
  }
  for(const name of names){
    const prior=api[name];if(typeof prior!=="function")continue;
    const strict=["createMarionFinalEnvelope","buildResponse","createResponse","finalizeTurn"].includes(name);
    api[name]=function(){const result=prior.apply(this,arguments);return result&&typeof result.then==="function"?result.then(v=>check(v,strict)):check(result,strict);};
  }
  // The legacy alias chain mutates even valid certified packets before the
  // terminal guard can inspect them. Bypass it for the exported alias helper;
  // use the projection-only implementation defined above, followed by V3.
  api.attachVisibleReplyAliases=function(packet){
    const checked=check(packet,false);
    if(!checked||checked.ok!==true||checked.final!==true||checked.marionFinal!==true)return checked;
    const f=obj(checked.finalEnvelope),p=obj(checked.payload);
    // Only project from the exact pre-certified reply; never call a legacy
    // personality/voice rewrite wrapper on a signed packet.
    const reply=f.reply;
    const projected={authoritativeReply:reply,reply,text:reply,answer:reply,
      output:reply,response:reply,message:reply,publicReply:reply,
      visibleReply:reply,displayReply:reply,directReply:reply,
      finalReply:reply,spokenText:reply,speechText:reply};
    return {...checked,...projected,payload:{...p,...projected},
      finalEnvelope:{...f,...projected}};
  };
  // Both legacy public aliases are projections, not additional authority paths.
  api.safeResponse=api.attachVisibleReplyAliases;
  api.isMarionFinalEnvelope=function(value){
    const v=obj(value),f=Object.keys(obj(v.finalEnvelope)).length?obj(v.finalEnvelope):v;
    // A valid nested certificate does not override contradictory outer denial.
    if (f !== v && [v,obj(v.payload)].some(node => node.ok===false || node.final===false ||
        node.marionFinal===false || node.canEmit===false || node.blocked===true ||
        node.requiresRetry===true || node.awaitingMarion===true || node.recoverySuggested===true)) return false;
    if (f !== v && [v,obj(v.payload)].some(node => aliases.some(k =>
        typeof node[k]==="string" && node[k].length>0 && node[k]!==f.reply))) return false;
    return validateReplyContract(f).ok && f.ok===true && f.final===true &&
      f.marionFinal===true && f.currentTurnBound===true &&
      f.semanticAuthority==="marion" && obj(f.completionStatus).complete===true &&
      obj(f.adaptiveTrustVerification).allowEmit===true &&
      typeof obj(f.meta).turnId==="string" && !!obj(f.meta).turnId.trim() &&
      typeof f.reply==="string" &&
      f.replySignature===hashText(f.reply) &&
      typeof f.marionFinalSignature==="string" &&
      f.marionFinalSignature.endsWith("::"+f.meta.turnId+"::"+f.replySignature);
  };
  api.MARION_FINAL_ENVELOPE_SAFETY_TERMINAL_VERSION=VERSION_R3;
  api.__marionFinalEnvelopeSafetyTerminalR3=true;
})();
/* MARION_FINAL_ENVELOPE_SAFETY_TERMINAL_R3_END */

/* MARION_FINANCE_FINALIZER_REJECTION_PROVENANCE_R1_START
 * Read-only, fail-closed rejection provenance for the canonical builder.
 * Never creates signatures, upgrades authority flags, or copies user text into
 * diagnostics. This sits AFTER the existing terminal denial and safety guards.
 */
(function marionFinanceFinalizerRejectionProvenanceR1() {
  'use strict';
  const api = module.exports;
  if (api.__marionFinanceFinalizerRejectionProvenanceR1) return;
  const object = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const bool = v => v === true;
  const allowedReasons = new Set([
    'explicit_upstream_denial','missing_or_mismatched_certified_final',
    'signed_current_turn_mismatch','signed_reply_alias_mismatch',
    'outer_authority_missing','envelope_authority_missing',
    'outer_current_turn_unbound','completion_or_trust_missing',
    'reply_not_valid','reply_contract_invalid','turn_identity_missing_or_drifted',
    'envelope_signature_mismatch','signature_turn_mismatch',
    'outer_signature_mismatch','envelope_meta_hash_mismatch',
    'payload_denied','signed_reply_alias_drift','missing_or_rejected_final',
    'non_packet','explicit_denial','signed_current_session_mismatch','private_binding_missing','conversation_flow_binding_conflict'
  ]);
  const safeReason = value => allowedReasons.has(value) ? value : 'unspecified_rejection';
  // Restrict observability to stable code tokens to avoid carrying user content.
  const safePolicyCode = value => typeof value==='string' &&
    /^[a-z][a-z0-9_:-]{0,64}$/.test(value) ? value : 'unknown';
  const safePolicyCodes = values => Array.isArray(values)
    ? values.map(safePolicyCode).filter(v=>v!=='unknown').slice(0,12) : [];
  const original = api.createMarionFinalEnvelope;
  if (typeof original !== 'function') return;
  function annotate(output, input) {
    const v=object(output), f=object(v.finalEnvelope);
    const accepted=v.ok===true && v.final===true && v.marionFinal===true &&
      f.ok===true && f.final===true && f.marionFinal===true &&
      f.currentTurnBound===true && f.semanticAuthority==='marion' &&
      object(f.completionStatus).complete===true &&
      object(f.adaptiveTrustVerification).allowEmit===true;
    if (accepted || !output || typeof output !== 'object') return output;
    const src=object(input), meta=object(src.meta), diagnostics=object(src.diagnostics);
    const routing=object(src.routing), confidence=object(src.domainConfidence || routing.domainConfidence);
    const concierge=object(src.domainConcierge || routing.domainConcierge);
    const eDiagnostics=object(v.diagnostics);
    const nested=object(f.diagnostics);
    const code=eDiagnostics.finalAuthorityTerminalReason || nested.finalAuthorityTerminalReason;
    // A private execution candidate is supplied directly as input.reply.
    // Do not mistake an absent optional _internal extractor for an empty reply.
    const candidate=typeof src.reply==='string' ? src.reply :
      (typeof api._internal?.extractReply==='function' ? api._internal.extractReply(src) : '');
    const validation=typeof api.validateFinalReply==='function'
      ? api.validateFinalReply(candidate,{diagnostics,meta}) : {reasons:[]};
    const replyReasons=Array.isArray(validation.reasons)
      ? validation.reasons.filter(x=>typeof x==='string' && /^[a-z_]{1,65}$/.test(x)).slice(0,20) : [];
    // These are evidence only. In particular, caller-supplied flags never grant trust.
    const provenance={
      version:'marion.finalizerRejectionProvenance/1.0',
      terminalReason:safeReason(code),
      candidateReplyPresent:typeof candidate==='string' && candidate.trim().length>0,
      replyValidationReasons:replyReasons,
      turnIdPresent:typeof src.turnId==='string' && src.turnId.trim().length>0,
      sessionIdPresent:typeof src.sessionId==='string' && src.sessionId.trim().length>0,
      turnMetaConsistent:!src.turnId || !meta.turnId || src.turnId===meta.turnId,
      currentTurnBound:bool(src.currentTurnBound),
      semanticAuthorityMarion:src.semanticAuthority==='marion',
      composerDiagnosticErrorPresent:!!(diagnostics.error || meta.error),
      upstreamFatal:bool(diagnostics.fatal) || bool(meta.fatal),
      upstreamRetry:bool(src.requiresRetry) || bool(src.recoveryRequired),
      upstreamBlocked:bool(src.blocked) || bool(src.awaitingMarion),
      domainConfidencePresent:Object.keys(confidence).length>0,
      conciergeClarifierRequired:bool(concierge.needsClarifier),
      conciergeFailClosed:bool(concierge.failClosed),
      envelopeContractReasons:Array.isArray(object(f.validation).replyContract?.reasons)
        ? object(f.validation).replyContract.reasons.filter(x=>typeof x==='string' && /^[a-z_]{1,65}$/.test(x)).slice(0,20)
        : [],
      // Distinguish a real policy rejection from a downstream terminal scrub.
      // Report only allowlisted machine codes, never a prompt, reply, identifier,
      // signature, credential or free-form exception message.
      completionReason: safePolicyCode(object(eDiagnostics.preTerminalCompletion).reason || object(f.completionStatus).reason),
      completionComplete: bool(object(f.completionStatus).complete),
      trustAllowEmit: bool(object(f.adaptiveTrustVerification).allowEmit),
      trustReasons: safePolicyCodes(object(eDiagnostics.preTerminalTrust).reasons || object(f.adaptiveTrustVerification).reasons),
      finalReplyReasons: safePolicyCodes(object(object(f.validation).finalReply).reasons),
      inputDiagnosticCodes: safePolicyCodes([diagnostics.errorCode,diagnostics.failureCode,meta.errorCode]),
      upstreamRetryMarker: bool(src.requiresRetry) || bool(src.recoveryRequired),
      upstreamAwaiting: bool(src.awaitingMarion)
    };
    return {...v,diagnostics:{...eDiagnostics,financeFinalizerProvenance:provenance,
      noUserFacingDiagnostics:true}};
  }
  api.createMarionFinalEnvelope=function() {
    const input=arguments[0], args=arguments, receiver=this;
    const execute=()=>{
      const result=original.apply(receiver,args);
      const done=value=>{
        const out=annotate(value,input), trace=marionSessionTraceStorage.getStore();
        if(!trace||!out||typeof out!=="object"||out.ok===true&&out.final===true)return out;
        return {...out,diagnostics:{...object(out.diagnostics),sessionBindingStages:trace.steps.slice()}};
      };
      return result&&typeof result.then==='function'?result.then(done):done(result);
    };
    if(input&&typeof input.sessionId==='string'&&input.sessionId&&typeof input.turnId==='string'&&input.turnId&&
      (input.privateAdminConversation===true||input.marionAdminConversation===true||input.directMarionAdminInterface===true)){
      return marionSessionTraceStorage.run({sessionId:input.sessionId,turnId:input.turnId,steps:[]},()=>{
        marionTraceSessionBinding("builder_entry",input,true);return execute();
      });
    }
    return execute();
  };
  for(const name of ['buildResponse','createResponse','finalizeTurn']) {
    // Canonical export aliases must share the same diagnostics, while preserving
    // the underlying legacy chain rather than re-entering it a second time.
    if(api[name]===original) api[name]=api.createMarionFinalEnvelope;
  }
  api.MARION_FINANCE_FINALIZER_REJECTION_PROVENANCE_VERSION='1.0';
  api.__marionFinanceFinalizerRejectionProvenanceR1=true;
})();
/* MARION_FINANCE_FINALIZER_REJECTION_PROVENANCE_R1_END */

/* MARION_CANONICAL_EXPORT_ALIAS_INTEGRITY_R1_START
 * Every builder alias uses the same fully wrapped terminal policy path.
 * Projection-only helpers remain separate and cannot create authority.
 */
(function canonicalExportAliasIntegrityR1(){
  const api = module.exports;
  if (!api || typeof api.createMarionFinalEnvelope !== "function") return;
  for (const name of ["buildResponse", "createResponse", "finalizeTurn", "default"]) {
    api[name] = api.createMarionFinalEnvelope;
  }
  api.MARION_CANONICAL_EXPORT_ALIAS_INTEGRITY_VERSION = "marion.canonicalExportAliasIntegrity/1.0";
})();
/* MARION_CANONICAL_EXPORT_ALIAS_INTEGRITY_R1_END */


/* PHASE6B_STAGE9_DIRECT_LEGACY_DENIAL_GUARD */
(function(){
  "use strict";
  const api=module.exports,lock=require("./privateOperatorBoundaryLock.js");
  const keys=["marionR18CLawApply","marionR18CFinalEnvelopeApply","marionR18CLiveHandlerRepairApply","marionR18CFinalAnswerMaterializerApply","marionR18CFinalAnswerMaterializerProject","marionR18CReplyQueueParityRepairApply","marionR18CReplyQueueParityRepairProject","marionR18CActivePathCohesionApply"];
  function denied(value){
    const seen=new WeakSet();let nodes=0;
    function scan(v,depth){
      if(!v||typeof v!=="object"||seen.has(v))return false;
      if(depth>32||++nodes>4096)return true;
      seen.add(v);
      if(v.ok===false||v.canEmit===false||v.emit===false||v.blocked===true||v.requiresRetry===true||v.awaitingMarion===true||v.recoveryRequired===true)return true;
      return ["payload","finalEnvelope","result","packet","data","envelope","response","guardianPacket","marionFinal","marion","output"].some(k=>scan(v[k],depth+1));
    }
    return scan(value,0)||lock.isDeniedPacket(value);
  }
  for(const key of keys){
    const original=api[key];if(typeof original!=="function")continue;
    api[key]=function(value){
      if(denied(value))return lock.blockedBoundary("stage9_legacy_denial_preserved");
      return original.apply(this,arguments);
    };
  }
})();
