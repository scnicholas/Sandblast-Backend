'use strict';

/**
 * NyxVoiceDeliveryStabilizer
 * Phase 1 voice-delivery hardlock for the Marion Bridge path.
 *
 * Contract:
 * - Display text may remain fail-open and user safe.
 * - Spoken text is stricter: admin-authorized + Marion-final + non-echo + non-duplicate.
 * - Raw audio is never stored here; this module only stabilizes transcript/output metadata.
 */

const crypto = require('crypto');

const VERSION = 'nyx.voiceDeliveryStabilizer/1.5-bound-final-only';
const FINAL_ENVELOPE_CONTRACT = 'nyx.marion.final/1.0';
const FINAL_SIGNATURE = 'MARION_FINAL_AUTHORITY';
const DEFAULT_DUPLICATE_WINDOW_MS = 4500;
const MAX_SESSION_CACHE = 500;
const sessionVoiceState = new Map();

function safeText(value) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
}

function isObj(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function safeObj(value) {
  return isObj(value) ? value : {};
}

function lower(value) {
  return safeText(value).toLowerCase();
}

function hashText(value) {
  const text = safeText(value);
  if (!text) return '';
  return crypto.createHash('sha256').update(text).digest('hex').slice(0, 24);
}

function nowMs() {
  return Date.now();
}

function normalizeEchoText(value) {
  return lower(value)
    .replace(/^\s*(?:vera|nyx|marion)\s*[,:\-]?\s*/i, '')
    .replace(/[“”"'`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}


function isUnsafeVisibleReply(value) {
  const text = safeText(value);
  if (!text) return true;
  return /\b(?:REFERENCEERROR|ReferenceError|TypeError|SyntaxError|RangeError|stack trace|undefined is not|cannot read|is not defined|no clean public reply field|bridge failed during processing|diagnostic packet|final envelope missing|non-final)\b/i.test(text);
}

function directReplyText(value) {
  if (!value) return '';
  if (typeof value === 'string') return safeText(value);
  if (!isObj(value)) return '';
  const candidates = [
    value.final,
    value.finalAnswer,
    value.displayReply,
    value.publicReply,
    value.visibleReply,
    value.finalReply,
    value.reply,
    value.text,
    value.message,
    value.answer,
    value.output,
    value.response,
    value.spokenText
  ];
  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue;
    const text = safeText(candidate);
    if (text && !isUnsafeVisibleReply(text)) return text;
  }
  return '';
}

function isProtectedVoiceStatusIntent(envelope) {
  const env = safeObj(envelope);
  const text = lower([
    env.userIntentHint,
    env.commandPhrase,
    env.wakeWord,
    env.transcript,
    env.originalTranscript,
    env.normalizedTranscript
  ].map(safeText).filter(Boolean).join(' '));
  if (!text) return false;
  return /\bstatus\b/.test(text) ||
    /\bconnected\s+through\s+marion\b/.test(text) ||
    /\bconnected\s+to\s+marion\b/.test(text) ||
    /\bmarion\b.*\bconnected\b/.test(text) ||
    /\bvoice\s+lane\b.*\bstatus\b/.test(text) ||
    /\bprotected\s+voice\b.*\bsummary\b/.test(text);
}

function isSafeProtectedVoiceStatusReply(value) {
  const text = safeText(value);
  if (!text) return false;
  if (/\b(api[_-]?key|secret|password|private\s+key|credential|x-sb-[a-z0-9_-]+|\.env|bearer\s+[a-z0-9._-]+)\b/i.test(text)) return false;
  return /\bnyx\s+is\s+connected\s+through\s+marion\b/i.test(text) ||
    /\bprotected\s+voice\s+lane\s+status\b/i.test(text) ||
    /\badmin\s+voice\s+delivery\s+is\s+authorized\b/i.test(text) ||
    /\braw\s+audio\s+is\s+not\s+being\s+stored\b/i.test(text);
}

function buildProtectedVoiceStatusReply(envelope) {
  const env = safeObj(envelope);
  const authorized = env.adminVoiceDeliveryAllowed === true || env.adminVoiceVerified === true || env.authorizationState === 'authorized';
  if (authorized) {
    return 'Nyx is connected through Marion. Marion remains the final response authority, admin voice delivery is authorized, and raw audio is not being stored.';
  }
  return 'Protected voice lane status: admin voice delivery is locked, transcript-only processing is live, and raw audio is not being stored.';
}

function extractPromptForReferenceRecovery(input = {}) {
  const src = safeObj(input);
  const response = safeObj(src.response);
  const envelope = safeObj(src.voiceEnvelope);
  const payload = safeObj(response.payload);
  const meta = safeObj(response.meta);
  const finalEnvelope = safeObj(response.finalEnvelope);
  return safeText(
    src.userText || src.rawUserText || src.prompt || src.query ||
    envelope.transcript || envelope.normalizedTranscript || envelope.originalTranscript ||
    response.userText || response.rawUserText || response.prompt || response.query || response.text || response.message ||
    payload.userText || payload.rawUserText || payload.prompt || payload.query || payload.text || payload.message ||
    meta.userText || meta.rawUserText || meta.prompt || meta.query ||
    finalEnvelope.userText || finalEnvelope.rawUserText || finalEnvelope.prompt || finalEnvelope.query
  );
}

function deterministicReferenceRecoveryReply(prompt = '') {
  const t = safeText(prompt).toLowerCase();
  if (/\bconsideration\b.*\bcontract\s+law\b|\bcontract\s+law\b.*\bconsideration\b/.test(t)) {
    return 'In contract law, consideration is the value exchanged between parties, such as money, services, a promise, or a benefit. It helps show that an agreement is more than a one-sided gift. This is general legal information, not legal advice.';
  }
  if (/\bpromise\b.*\bconsideration\b|\bconsideration\b.*\bpromise\b/.test(t)) {
    return 'A promise can be consideration when it is bargained for as part of an exchange. A bare promise with no exchange is usually not enough, but mutual promises can support a contract. The exact rule depends on jurisdiction.';
  }
  if (/\bprofessional alternative\b|\bmore professional\b/.test(t)) {
    return 'A more professional alternative is: “Good luck with your presentation,” “I hope it goes well,” or “You’ll do well.” These are clearer and safer in formal business settings.';
  }
  return '';
}

function candidateReplyAsProtectedFinal(input, envelope, policy, candidateReply) {
  const src = safeObj(input);
  if (!adminAllowed(envelope, policy)) return { reply: '', source: '' };
  const allowCandidate = src.allowCandidateAsFinal === true || isProtectedVoiceStatusIntent(envelope);
  if (!allowCandidate) return { reply: '', source: '' };
  const candidate = safeText(candidateReply);
  if (isSafeProtectedVoiceStatusReply(candidate)) {
    return { reply: candidate, source: safeText(src.candidateFinalSource || 'gateway_protected_voice_status') };
  }
  const generated = buildProtectedVoiceStatusReply(envelope);
  return isSafeProtectedVoiceStatusReply(generated)
    ? { reply: generated, source: 'generated_protected_voice_status' }
    : { reply: '', source: '' };
}

function isTrustedFinalShape(value) {
  const obj = safeObj(value);
  const contract = safeText(obj.contractVersion || obj.contract || obj.version);
  const signature = safeText(obj.signature || obj.finalSignature || obj.authoritySignature);
  const authority = lower(obj.authority || obj.replyAuthority || obj.semanticAuthority);
  return obj.final === true ||
    obj.marionFinal === true ||
    obj.finalized === true ||
    contract === FINAL_ENVELOPE_CONTRACT ||
    signature === FINAL_SIGNATURE ||
    authority === 'marionfinalenvelope' ||
    authority === 'marion' ||
    authority === 'marion_bridge';
}

function collectFinalReplyCandidates(value, out, depth, seen, finalContext) {
  if (!value || depth > 7) return;
  if (typeof value === 'string') {
    if (finalContext && !isUnsafeVisibleReply(value)) out.push({ reply: safeText(value), source: 'trusted_string' });
    return;
  }
  if (!isObj(value)) return;
  if (seen.has(value)) return;
  seen.add(value);

  const trustedHere = finalContext || isTrustedFinalShape(value);
  const direct = directReplyText(value);
  if (trustedHere && direct && !isUnsafeVisibleReply(direct)) {
    out.push({ reply: direct, source: safeText(value.authority || value.source || value.contractVersion || 'trusted_final_shape') });
  }

  const priority = ['finalEnvelope', 'marionFinal', 'final', 'payload', 'data', 'result', 'packet', 'envelope'];
  for (const key of priority) {
    const nested = value[key];
    if (nested && typeof nested === 'object') {
      const nestedFinalContext = trustedHere || key === 'finalEnvelope' || key === 'marionFinal' || key === 'final';
      collectFinalReplyCandidates(nested, out, depth + 1, seen, nestedFinalContext);
    }
  }

  for (const key of Object.keys(value)) {
    if (priority.includes(key) || key === 'voice' || key === 'speech' || key === 'meta' || key === 'diagnostics' || key === 'telemetry') continue;
    const nested = value[key];
    if (nested && typeof nested === 'object') collectFinalReplyCandidates(nested, out, depth + 1, seen, trustedHere);
  }
}

// Authority is granted only inside the server-owned request scope. The
// Gateway's canonical inspection validates the reply and its final contract.
function extractFinalApprovedReply(response) {
  try {
    const gateway = require('./MarionVoiceGateway.js');
    const lock = require('./privateOperatorBoundaryLock.js');
    const proof = gateway.inspectMarionFinalCertification(response);
    if (!proof.ok || proof.contract !== 'canonical' ||
        !lock.isVerifiedOperatorContext({}) || !lock.matchesBoundPacket(response, {})) {
      return { reply: '', source: '' };
    }
    const reply = response.finalEnvelope.reply;
    if (typeof reply !== 'string' || !reply.trim() || isUnsafeVisibleReply(reply)) return { reply: '', source: '' };
    return { reply, source: 'marion_final_envelope' };
  } catch (_) { return { reply: '', source: '' }; }
}

function isInputEchoReply(reply, envelope, response) {
  const candidate = normalizeEchoText(reply);
  if (!candidate) return false;
  const env = safeObj(envelope);
  const res = safeObj(response);
  const voice = safeObj(res.voice);
  const normalization = safeObj(env.normalization || voice.normalization);
  const echoes = [
    env.transcript,
    env.originalTranscript,
    env.normalizedTranscript,
    normalization.transcript,
    normalization.originalTranscript,
    normalization.normalizedTranscript,
    res.transcript,
    res.originalTranscript,
    res.normalizedTranscript,
    voice.transcript,
    voice.originalTranscript,
    voice.normalizedTranscript
  ].map(normalizeEchoText).filter(Boolean);
  return echoes.some((echo) => candidate === echo || (candidate.length >= 12 && echo.length >= 12 && (candidate.includes(echo) || echo.includes(candidate))));
}

function cacheKey(envelope) {
  return JSON.stringify([envelope.sessionId, envelope.turnId]);
}

function pruneCache(ts) {
  for (const [key, state] of sessionVoiceState.entries()) {
    if (!state || ts - Number(state.at || 0) > 30000) sessionVoiceState.delete(key);
  }
  while (sessionVoiceState.size >= MAX_SESSION_CACHE) sessionVoiceState.delete(sessionVoiceState.keys().next().value);
}

function duplicateState(key, replyHash, windowMs) {
  const ts = nowMs();
  const previous = sessionVoiceState.get(key);
  const duplicate = !!(previous && ts - Number(previous.at || 0) <= windowMs);
  if (!duplicate) {
    pruneCache(ts);
    sessionVoiceState.set(key, { hash: replyHash, at: ts });
  }
  return {
    duplicate,
    lastVoiceHash: previous && previous.hash ? previous.hash : '',
    currentVoiceHash: replyHash,
    duplicateWindowMs: windowMs
  };
}

function adminAllowed(envelope, policy) {
  const env = safeObj(envelope), pol = safeObj(policy);
  try {
    const lock = require('./privateOperatorBoundaryLock.js');
    return typeof env.sessionId === 'string' && !!env.sessionId &&
      typeof env.turnId === 'string' && !!env.turnId &&
      lock.isVerifiedOperatorContext({sessionId:env.sessionId,turnId:env.turnId}) &&
      env.authorizationState === 'authorized' && env.adminVoiceVerified === true &&
      env.adminVoiceDeliveryAllowed === true && pol.adminVoiceDeliveryAllowed === true;
  } catch (_) { return false; }
}

function stabilizeNyxVoiceDeliveryUnsafe(input) {
  const src = safeObj(input), response = safeObj(src.response), envelope = safeObj(src.voiceEnvelope), policy = safeObj(src.outputPolicy);
  const allowAdmin = adminAllowed(envelope, policy);
  const finalCandidate = allowAdmin ? extractFinalApprovedReply(response) : {reply:'',source:''};
  const finalReply = finalCandidate.reply;
  const extractedFinalEchoSuppressed = !!finalReply && isInputEchoReply(finalReply, envelope, response);
  const echoSuppressed = extractedFinalEchoSuppressed || src.upstreamEchoSuppressed === true;
  const finalApproved = Boolean(finalReply);
  // Never promote a candidate, status fallback, or a stale mode into speech.
  const candidateProtectedFinal = false;
  const policyReason = safeText(policy.reason);
  const independentPolicy = require('./MarionVoiceOutputPolicy.js').evaluateVoiceOutputPolicy(response, {
    adminVoiceVerified: allowAdmin, adminVoiceDeliveryAllowed: allowAdmin,
    brief: policy.voiceMode === 'brief'
  });
  const speakPolicyAllowed = policy.speakAllowed === true && (policy.voiceMode === 'full' || policy.voiceMode === 'brief') &&
    policy.spokenText === finalReply && independentPolicy.speakAllowed === true && independentPolicy.spokenText === finalReply;
  const displayReply = finalApproved && !echoSuppressed ? finalReply : '';
  const currentVoiceHash = hashText(finalReply);
  const windowMs = Math.max(500, Math.min(30000, Number(src.duplicateWindowMs || DEFAULT_DUPLICATE_WINDOW_MS) || DEFAULT_DUPLICATE_WINDOW_MS));
  const eligible = allowAdmin && speakPolicyAllowed && finalApproved && !echoSuppressed;
  const duplicate = eligible ? duplicateState(cacheKey(envelope), currentVoiceHash, windowMs) : {duplicate:false,lastVoiceHash:'',currentVoiceHash:'',duplicateWindowMs:windowMs};
  const duplicateSuppressed = duplicate.duplicate === true;
  const privateAdminReceive = allowAdmin && (
    envelope.privateVoiceDelivery === true || envelope.adminVoiceRuntimeApproval === true ||
    envelope.deliveryChannel === 'marion_admin_private_voice' || policy.privateVoiceDelivery === true || policy.adminVoiceRuntimeApproval === true);
  const speakAllowed = eligible && !duplicateSuppressed;

  let reason = '';

  if (!allowAdmin) reason = 'ADMIN_ONLY_VOICE_DELIVERY_REQUIRED';
  else if (!finalApproved) reason = 'MARION_FINAL_ENVELOPE_REQUIRED';
  else if (echoSuppressed) reason = 'VOICE_ROUTE_ECHO_SUPPRESSED';
  else if (duplicateSuppressed) reason = 'VOICE_DOUBLE_FIRE_SUPPRESSED';
  else if (!speakPolicyAllowed) reason = safeText(policy.reason) || 'VOICE_OUTPUT_POLICY_SILENT';
  else if (candidateProtectedFinal) reason = 'SPEAKABLE_PROTECTED_VOICE_STATUS_FINAL';
  else reason = safeText(policy.reason) || 'SPEAKABLE_MARION_FINAL';

  return {
    version: VERSION,
    displayReply,
    finalReply,
    spokenText: speakAllowed ? finalReply : '',
    speakAllowed,
    voiceMode: speakAllowed ? (safeText(policy.voiceMode) || 'full') : 'silent',
    reason,
    finalEnvelopeOnly: true,
    finalApproved,
    finalReplySource: finalCandidate.source,
    extractedFinalEchoSuppressed,
    candidateProtectedFinal,
    protectedStatusIntent: isProtectedVoiceStatusIntent(envelope),
    echoSuppressed,
    duplicateSuppressed,
    privateAdminReceive,
    privateVoiceReceiveReady: speakAllowed && privateAdminReceive,
    deliveryChannel: speakAllowed && privateAdminReceive ? 'marion_admin_private_voice' : '',
    capability: speakAllowed && privateAdminReceive ? 'voice.private.receive' : '',
    adminVoiceDeliveryAllowed: allowAdmin,
    adminVoiceRuntimeApproval: privateAdminReceive,
    replyHash: currentVoiceHash,
    lastVoiceHash: duplicate.lastVoiceHash,
    duplicateWindowMs: duplicate.duplicateWindowMs,
    noRawAudioStored: true,
    transcriptOnly: true,
    audioStored: false,
    ttsFallbackSafe: true,
    textFallbackAvailable: Boolean(displayReply),
    speechSyncEligible: speakAllowed && Boolean(finalReply),
    speechSyncCandidateSource: speakAllowed ? 'marion_final_reply' : '',
    speechSyncInput: {
      spokenText: speakAllowed ? finalReply : '',
      speakAllowed,
      voiceMode: speakAllowed ? (safeText(policy.voiceMode) || 'full') : 'silent',
      finalApproved,
      adminVoiceDeliveryAllowed: allowAdmin,
      adminVoiceRuntimeApproval: privateAdminReceive,
      privateVoiceDelivery: privateAdminReceive,
      deliveryChannel: privateAdminReceive ? 'marion_admin_private_voice' : '',
      capability: privateAdminReceive ? 'voice.private.receive' : '',
      finalReplySource: finalCandidate.source,
      transcriptOnly: true,
      noRawAudioStored: true,
      audioStored: false
    },
    phase2SpeechSyncCompatible: true,
    phase2IntegrityCarry: true
  };
}


function fallbackReplyFromVoiceInput(input = {}) {
  const src = safeObj(input);
  const response = safeObj(src.response);
  const envelope = safeObj(src.voiceEnvelope);
  const prompt = lower([
    src.candidateReply,
    response.prompt,
    response.userText,
    response.rawUserText,
    response.normalizedUserIntent,
    response.text,
    response.message,
    envelope.transcript,
    envelope.originalTranscript,
    envelope.normalizedTranscript
  ].map(safeText).filter(Boolean).join(" "));

  if (/\bconsideration\b.*\bcontract\s+law\b|\bcontract\s+law\b.*\bconsideration\b/.test(prompt)) {
    return "In contract law, consideration is the value exchanged between parties, such as money, services, a promise, or a benefit. It helps show that an agreement is more than a one-sided gift.";
  }
  if (/\bpromise\b.*\bconsideration\b|\bconsideration\b.*\bpromise\b/.test(prompt)) {
    return "A promise can be consideration when it is bargained for as part of an exchange. A bare promise with no exchange is usually not enough, but mutual promises can support a contract.";
  }
  if (/\bbreak a leg\b/.test(prompt)) {
    return "“Break a leg” is an idiom used to wish someone good luck, especially before a performance.";
  }
  return "";
}

function stabilizeNyxVoiceDelivery(input) {
  try { return stabilizeNyxVoiceDeliveryUnsafe(input); }
  catch (_) {
    return { version: VERSION, displayReply: '', finalReply: '', spokenText: '', speakAllowed: false,
      voiceMode: 'silent', reason: 'VOICE_DELIVERY_FAILED_CLOSED', finalEnvelopeOnly: true,
      finalApproved: false, adminVoiceDeliveryAllowed: false, textFallbackAvailable: false,
      noRawAudioStored: true, transcriptOnly: true, audioStored: false, speechSyncEligible: false };
  }
}

function resetNyxVoiceDeliveryState() {
  sessionVoiceState.clear();
  return true;
}

module.exports = {
  VERSION,
  FINAL_ENVELOPE_CONTRACT,
  FINAL_SIGNATURE,
  DEFAULT_DUPLICATE_WINDOW_MS,
  extractFinalApprovedReply,
  isInputEchoReply,
  isProtectedVoiceStatusIntent,
  isSafeProtectedVoiceStatusReply,
  buildProtectedVoiceStatusReply,
  stabilizeNyxVoiceDelivery,
  resetNyxVoiceDeliveryState
};
