'use strict';
const { randomUUID } = require('node:crypto');

/**
 * MarionVoiceGateway
 * Central coordinator for the voice lane.
 *
 * Flow:
 * voice transcript
 * → VoiceInputEnvelope
 * → VoiceAuthorizationGate
 * → VoiceTranscriptNormalizer
 * → MarionBridge
 * → VoiceOutputPolicy
 * → Nyx-facing final envelope
 *
 * Admin-only delivery hardlock:
 * - Public/browser speaker hints cannot authorize Marion voice.
 * - Marion voice audio is allowed only when the server marks the request
 *   as admin-verified before it reaches this gateway.
 */

const {
  createVoiceInputEnvelope
} = require('./MarionVoiceInputEnvelope');

const {
  applyVoiceAuthorization
} = require('./MarionVoiceAuthorizationGate');

const {
  applyTranscriptNormalization
} = require('./MarionVoiceTranscriptNormalizer');

const {
  applyVoiceOutputPolicy
} = require('./MarionVoiceOutputPolicy');

const {
  createVoiceTelemetryEvent
} = require('./MarionVoiceTelemetry');

const voiceDeliveryStabilizer = (() => {
  try {
    return require('./NyxVoiceDeliveryStabilizer');
  } catch (_) {
    return null;
  }
})();

const speechSyncEnvelopeMod = (() => {
  try {
    return require('./NyxSpeechSyncEnvelope');
  } catch (_) {
    return null;
  }
})();

const speakerIdentityMod = (() => {
  try {
    return require('./MarionVoiceSpeakerIdentity');
  } catch (_) {
    return null;
  }
})();

const challengeVerifierMod = (() => {
  try {
    return require('./MarionVoiceChallengeVerifier');
  } catch (_) {
    return null;
  }
})();

const continuityWindowMod = (() => {
  try {
    return require('./MarionVoiceContinuityWindow');
  } catch (_) {
    return null;
  }
})();

const voiceParityHardlockMod = (() => {
  try {
    return require('./voiceTextParityIdentityDriftHardlock.js');
  } catch (_) {
    return null;
  }
})();

function projectVoiceMode(rawMode, speakAllowed, spokenText) {
  if (speakAllowed !== true || !safeText(spokenText)) return 'silent';
  const mode = safeText(rawMode || '').toLowerCase();
  return mode === 'brief' ? 'brief' : 'full';
}

const VERSION = 'marion.voiceGateway/3.8-dual-final-contract-strict-diagnostics';

function safeRequire(path) {
  try {
    return require(path);
  } catch (_) {
    return null;
  }
}

function loadMarionBridge() {
  return (
    safeRequire('./MarionBridge') ||
    safeRequire('./marionBridge') ||
    safeRequire('./MarionBridge.js') ||
    safeRequire('./marionBridge.js') ||
    safeRequire('./MarionDualTrackGateway') ||
    safeRequire('./MarionDualTrackGateway.js')
  );
}

async function callBridge(bridge, payload, context) {
  if (!bridge) {
    return {
      ok: false,
      reply: 'Voice input was received, but the protected voice bridge is not available yet.',
      error: 'MARION_BRIDGE_NOT_FOUND'
    };
  }

  const candidates = [
    bridge.handleVoiceTranscript,
    bridge.handleVoiceInput,
    bridge.handleMessage,
    bridge.handle,
    bridge.route,
    bridge.process,
    bridge.compose,
    bridge.default
  ].filter((fn) => typeof fn === 'function');

  if (candidates.length === 0) {
    return {
      ok: false,
      reply: 'Voice input was received, but the protected voice bridge does not expose a compatible handler.',
      error: 'MARION_BRIDGE_HANDLER_NOT_FOUND'
    };
  }

  // Preserve the bridge receiver for stateful voice handlers.
  return candidates[0].call(bridge, payload, context);
}

function safeText(value) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
}


function isDirectMarionAdminInterface(envelope, options) {
  const env = envelope && typeof envelope === 'object' ? envelope : {};
  const opts = options && typeof options === 'object' ? options : {};
  const voice = env.voice && typeof env.voice === 'object' ? env.voice : {};
  const channel = safeText(opts.deliveryChannel || env.deliveryChannel || voice.deliveryChannel).toLowerCase();
  const scope = safeText(opts.adminInterfaceScope || env.adminInterfaceScope || voice.adminInterfaceScope).toLowerCase();
  return env.directMarionAdminInterface === true ||
    env.marionAdminConversation === true ||
    voice.directMarionAdminInterface === true ||
    voice.marionAdminConversation === true ||
    opts.directMarionAdminInterface === true ||
    opts.allowMarionAdminConversation === true ||
    scope === 'marion_admin_conversation' ||
    channel === 'marion_admin_interface';
}

function resolveVoicePublicAgent(envelope, adminVoiceDeliveryAllowed, options) {
  return adminVoiceDeliveryAllowed === true && isDirectMarionAdminInterface(envelope, options) ? 'Marion' : 'Nyx';
}

function resolveVoiceSource(envelope, options) {
  return isDirectMarionAdminInterface(envelope, options) ? 'marion-admin-interface' : 'voice';
}

function marionAdminInterfaceMeta(envelope, allowed, options) {
  const env = envelope && typeof envelope === 'object' ? envelope : {};
  const direct = isDirectMarionAdminInterface(env, options || {});
  return {
    directMarionAdminInterface: direct,
    marionAdminConversationAllowed: allowed === true && direct,
    adminInterfaceScope: safeText(env.adminInterfaceScope || (direct ? 'marion_admin_conversation' : '')),
    publicUsersCanAddressMarion: false,
    publicUserFacing: false,
    adminOnly: true
  };
}

function hasOptionRemoteTrustedUserProof(options) {
  const opts = options && typeof options === 'object' ? options : {};
  const identity = opts.speakerIdentity && typeof opts.speakerIdentity === 'object' ? opts.speakerIdentity : {};
  return opts.remoteTrustedUserVerified === true ||
    opts.remoteTrustedUserTokenVerified === true ||
    opts.trustedRemoteUserAuth === true ||
    opts.serverSideRemoteTrustedUserAuth === true ||
    opts.role === 'remote_trusted_user' ||
    identity.remoteTrustedUserVerified === true ||
    identity.roleBinding === 'remote_trusted_user';
}

function gatewayVerifiedPrincipal(options, permittedRoles) {
  const opts = options && typeof options === 'object' ? options : {};
  const principal = opts.serverVerifiedAuth;
  if (!principal || typeof principal !== 'object' || Array.isArray(principal)) return false;
  const proto = Object.getPrototypeOf(principal);
  if (proto !== Object.prototype && proto !== null) return false;
  const field = key => {
    const desc = Object.getOwnPropertyDescriptor(principal, key);
    return desc && Object.prototype.hasOwnProperty.call(desc, 'value') ? desc.value : undefined;
  };
  return field('verified') === true && field('sessionVerified') === true &&
    field('verifiedBy') === 'server_middleware' &&
    typeof field('sessionId') === 'string' && field('sessionId').trim() &&
    permittedRoles.includes(field('role'));
}

function hasOptionAdminVoiceProof(options) {
  const opts = options && typeof options === 'object' ? options : {};
  return opts.adminVoiceVerified === true ||
    opts.adminVoiceTokenVerified === true ||
    opts.adminVerified === true ||
    opts.serverSideAdminVoiceAuth === true ||
    opts.serverSideAdminAuth === true ||
    opts.trustedServerAuth === true;
}

function voiceAuthorityDependenciesReady() {
  return Boolean(
    speakerIdentityMod && typeof speakerIdentityMod.resolveVoiceSpeakerIdentity === 'function' &&
    typeof speakerIdentityMod.applyVoiceSpeakerIdentityEnvelope === 'function' &&
    challengeVerifierMod && typeof challengeVerifierMod.checkChallenge === 'function' &&
    continuityWindowMod && typeof continuityWindowMod.checkContinuityWindow === 'function' &&
    voiceParityHardlockMod && typeof voiceParityHardlockMod.projectResult === 'function' &&
    typeof voiceParityHardlockMod.projectAuthorizationResult === 'function'
  );
}

function voiceAuthorityRuntimeUnavailableResponse() {
  const reply = 'Protected voice authorization is unavailable until its identity, challenge, continuity, and parity modules are ready.';
  return {
    ok: false,
    final: false,
    marionFinal: false,
    canEmit: false,
    blocked: true,
    reply,
    text: reply,
    message: reply,
    publicAgent: 'Nyx',
    authority: 'Marion',
    inputChannel: 'voice',
    source: 'voice',
    error: 'MARION_VOICE_AUTHORITY_RUNTIME_NOT_READY',
    adminOnlyVoiceDelivery: true,
    transcriptOnly: true,
    noRawAudioStored: true,
    audioStored: false,
    voice: {
      speakAllowed: false,
      voiceMode: 'silent',
      reason: 'MARION_VOICE_AUTHORITY_RUNTIME_NOT_READY',
      spokenText: '',
      adminOnlyVoiceDelivery: true,
      adminVoiceDeliveryAllowed: false,
      audioStored: false,
      noRawAudioStored: true
    }
  };
}

function safeErrorCode(error, fallback = 'MARION_BRIDGE_ERROR') {
  const raw = safeText(error && (error.code || error.name || error.message) || fallback)
    .toUpperCase()
    .replace(/[^A-Z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!raw || /TOKEN|SECRET|PASSWORD|COOKIE|AUTHORIZATION|X_SB/.test(raw)) return fallback;
  return raw.slice(0, 80) || fallback;
}

function voiceDeliveryMetaFromEnvelope(env, base) {
  const envelope = env && typeof env === 'object' ? env : {};
  const response = base && typeof base === 'object' ? base : {};
  const privateDelivery = envelope.privateDelivery === true || response.privateDelivery === true || response.privateVoiceDelivery === true;
  return {
    privateDelivery,
    privateVoiceDelivery: privateDelivery,
    deliveryChannel: envelope.deliveryChannel || response.deliveryChannel || (privateDelivery ? 'lingosentinel_private_voice' : ''),
    transcriptOnly: true,
    noRawAudioStored: true,
    audioStored: false
  };
}

function directReplyText(response) {
  if (!response) return '';
  if (typeof response === 'string') return safeText(response);
  return safeText(
    response.displayReply ||
      response.reply ||
      response.text ||
      response.message ||
      response.answer ||
      response.output ||
      response.response ||
      response.spokenText ||
      response.finalReply ||
      response.publicReply ||
      response.visibleReply ||
      ''
  );
}

function firstReplyText(response, depth, seen) {
  if (!response) return '';
  if (typeof response === 'string') return safeText(response);
  if (typeof response !== 'object') return '';

  const level = Number.isFinite(Number(depth)) ? Number(depth) : 0;
  if (level > 6) return '';

  const visited = seen instanceof Set ? seen : new Set();
  if (visited.has(response)) return '';
  visited.add(response);

  const direct = directReplyText(response);
  if (direct) return direct;

  const priorityKeys = [
    'finalEnvelope',
    'payload',
    'data',
    'result',
    'packet',
    'marionFinal',
    'final',
    'envelope',
    'response',
    'output',
    'message',
    'reply',
    'text',
    'voice',
    'speech',
    'meta'
  ];

  for (const key of priorityKeys) {
    const nested = response[key];
    if (nested && typeof nested === 'object') {
      const found = firstReplyText(nested, level + 1, visited);
      if (found) return found;
    }
  }

  for (const key of Object.keys(response)) {
    if (priorityKeys.includes(key)) continue;
    const nested = response[key];
    if (nested && typeof nested === 'object') {
      const found = firstReplyText(nested, level + 1, visited);
      if (found) return found;
    }
  }

  return '';
}

function isAdminVoiceDeliveryAllowed(voiceEnvelope, outputPolicy) {
  const env = voiceEnvelope && typeof voiceEnvelope === 'object' ? voiceEnvelope : {};
  const policy = outputPolicy && typeof outputPolicy === 'object' ? outputPolicy : {};
  return policy.adminVoiceDeliveryAllowed === true ||
    policy.remoteTrustedVoiceDeliveryAllowed === true ||
    policy.trustedVoiceDeliveryAllowed === true ||
    env.adminVoiceDeliveryAllowed === true ||
    env.remoteTrustedVoiceDeliveryAllowed === true ||
    (env.authorizationState === 'authorized' && env.adminVoiceVerified === true) ||
    (env.authorizationState === 'limited' && env.remoteTrustedUserVerified === true);
}

function normalizeEchoText(value) {
  return safeText(value)
    .toLowerCase()
    .replace(/^\s*(?:vera|nyx|marion)\s*[,:\-]?\s*/i, '')
    .replace(/[“”"'`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isEchoReplyToEnvelope(reply, voiceEnvelope, response) {
  const candidate = normalizeEchoText(reply);
  if (!candidate) return false;
  const env = voiceEnvelope && typeof voiceEnvelope === 'object' ? voiceEnvelope : {};
  const res = response && typeof response === 'object' ? response : {};
  const voice = res.voice && typeof res.voice === 'object' ? res.voice : {};
  const normalization = env.normalization && typeof env.normalization === 'object' ? env.normalization : {};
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

function isProtectedVoiceStatusIntent(voiceEnvelope) {
  const env = voiceEnvelope && typeof voiceEnvelope === 'object' ? voiceEnvelope : {};
  const text = safeText([
    env.userIntentHint,
    env.commandPhrase,
    env.wakeWord,
    env.transcript,
    env.originalTranscript,
    env.normalizedTranscript
  ].map(safeText).filter(Boolean).join(' ')).toLowerCase();
  if (!text) return false;
  return /\bstatus\b/.test(text) ||
    /\bconnected\s+through\s+marion\b/.test(text) ||
    /\bconnected\s+to\s+marion\b/.test(text) ||
    /\bmarion\b.*\bconnected\b/.test(text) ||
    /\bvoice\s+lane\b.*\bstatus\b/.test(text) ||
    /\bprotected\s+voice\b.*\bsummary\b/.test(text);
}

function buildProtectedVoiceStatusReply(voiceEnvelope) {
  const env = voiceEnvelope && typeof voiceEnvelope === 'object' ? voiceEnvelope : {};
  const adminVoiceDeliveryAllowed = env.adminVoiceDeliveryAllowed === true || env.adminVoiceVerified === true || env.authorizationState === 'authorized';
  if (adminVoiceDeliveryAllowed) {
    if (isDirectMarionAdminInterface(env, {})) {
      return 'Marion admin interface is active. Marion is responding through the protected admin channel, public users cannot address Marion directly, and raw audio is not being stored.';
    }
    return 'Nyx is connected through Marion. Marion remains the final response authority, admin voice delivery is authorized, and raw audio is not being stored.';
  }
  return 'Protected voice lane status: admin voice delivery is locked, transcript-only processing is live, and raw audio is not being stored.';
}

function buildVoiceReplyPromotionFallback(voiceEnvelope, response) {
  const env = voiceEnvelope && typeof voiceEnvelope === 'object' ? voiceEnvelope : {};
  const hint = safeText(env.userIntentHint).toLowerCase();
  const commandPhrase = safeText(env.commandPhrase).toLowerCase();
  const authorizationState = safeText(env.authorizationState);
  const adminVoiceDeliveryAllowed = env.adminVoiceDeliveryAllowed === true;

  if (hint === 'status' || commandPhrase === 'status' || isProtectedVoiceStatusIntent(env)) {
    return buildProtectedVoiceStatusReply(env);
  }

  if (response && response.ok === false) {
    return firstReplyText(response) || 'I heard you, but that protected voice turn could not complete cleanly. The response stayed safe and raw audio was not stored.';
  }

  if (authorizationState === 'authorized' && adminVoiceDeliveryAllowed) {
    return 'I heard you and admin authorization passed, but the bridge did not return a visible final reply.';
  }

  return 'I heard you, but protected voice delivery needs admin authorization before I can continue.';
}

function makeNyxBoundaryResponse(response, voiceEnvelope, telemetry, outputPolicy, options) {
  const opts = options && typeof options === 'object' ? options : {};
  const base = response && typeof response === 'object'
    ? response
    : { reply: String(response || '') };
  const env = voiceEnvelope && typeof voiceEnvelope === 'object' ? voiceEnvelope : {};
  const deliveryMeta = voiceDeliveryMetaFromEnvelope(env, base);
  const rawOriginalReply = firstReplyText(base);
  const originalReplyEchoSuppressed = Boolean(rawOriginalReply && isEchoReplyToEnvelope(rawOriginalReply, env, base));
  const originalReply = originalReplyEchoSuppressed ? '' : rawOriginalReply;
  const fallbackReply = originalReply ? '' : buildVoiceReplyPromotionFallback(env, base);
  const policy = outputPolicy && typeof outputPolicy === 'object' ? outputPolicy : {};
  const policyReason = safeText(policy.reason);
  const stabilizer = voiceDeliveryStabilizer && typeof voiceDeliveryStabilizer.stabilizeNyxVoiceDelivery === 'function'
    ? voiceDeliveryStabilizer.stabilizeNyxVoiceDelivery({
      response: base,
      voiceEnvelope: env,
      outputPolicy: policy,
      candidateReply: originalReply || fallbackReply,
      allowCandidateAsFinal: Boolean(!originalReply && fallbackReply && isProtectedVoiceStatusIntent(env)),
      candidateFinalSource: 'gateway_protected_voice_status',
      upstreamEchoSuppressed: originalReplyEchoSuppressed
    })
    : null;
  const cleanReply = safeText(stabilizer && stabilizer.displayReply) || originalReply || fallbackReply;
  const fallbackUsed = (!originalReply && Boolean(cleanReply)) || originalReplyEchoSuppressed;
  const adminVoiceDeliveryAllowed = env.authorizationState === 'authorized' &&
    env.adminVoiceVerified === true && env.adminVoiceDeliveryAllowed === true &&
    policy.adminVoiceDeliveryAllowed === true &&
    (!stabilizer || stabilizer.adminVoiceDeliveryAllowed === true);
  const resolverOptions = Object.assign({}, opts, policy);
  const resolvedPublicAgent = resolveVoicePublicAgent(env, adminVoiceDeliveryAllowed, resolverOptions);
  const resolvedSource = resolveVoiceSource(env, resolverOptions);
  const adminInterface = marionAdminInterfaceMeta(env, adminVoiceDeliveryAllowed, resolverOptions);
  const policySpokenText = safeText(policy.spokenText);
  // A readable response or a consumed approval is not independently a
  // speakable final. Require both the output policy and final stabilizer to
  // approve the SAME certified Marion final; never manufacture speech from a
  // text fallback or turn a stabilizer denial into permission.
  const approvedSpokenText = stabilizer ? safeText(stabilizer.spokenText) : policySpokenText;
  const certifiedBoundary=marionFinalCertificationInspection(base);
  const boundaryLock=require('./privateOperatorBoundaryLock.js');
  const speakAllowed = certifiedBoundary.ok && certifiedBoundary.contract==='canonical' &&
    boundaryLock.isVerifiedOperatorContext({sessionId:env.sessionId,turnId:env.turnId}) &&
    boundaryLock.matchesBoundPacket(base,{sessionId:env.sessionId,turnId:env.turnId}) &&
    adminVoiceDeliveryAllowed && policy.speakAllowed === true &&
    (!stabilizer || (stabilizer.speakAllowed === true && stabilizer.finalApproved === true)) &&
    !originalReplyEchoSuppressed && !fallbackUsed &&
    Boolean(approvedSpokenText) && approvedSpokenText === policySpokenText &&
    approvedSpokenText === safeText(base.reply);
  const spokenText = speakAllowed ? approvedSpokenText : '';
  const projectedVoiceMode = projectVoiceMode(policy.voiceMode, speakAllowed, spokenText);
  const speechSync = speechSyncEnvelopeMod && typeof speechSyncEnvelopeMod.buildSpeechSyncEnvelope === 'function'
    ? speechSyncEnvelopeMod.buildSpeechSyncEnvelope({
      spokenText,
      speakAllowed,
      voiceMode: projectedVoiceMode,
      speakerIdentity: env.speakerIdentity || env.voiceIdentity || null,
      speakerRoleBinding: env.speakerRoleBinding || '',
      voiceMatchStatus: env.voiceMatchStatus || '',
      voice: Object.assign({}, base.voice || {}, policy, stabilizer || {}),
      voiceEnvelope: env,
      finalApproved: (stabilizer ? stabilizer.finalApproved === true : false) || (speakAllowed && adminVoiceDeliveryAllowed),
      adminVoiceDeliveryAllowed,
      sessionId: env.sessionId,
      requestId: env.requestId,
      locale: env.locale,
      source: 'MarionVoiceGateway',
      timing: base.speechTiming || (base.voice && base.voice.speechTiming) || {},
      viseme: base.viseme || (base.voice && base.voice.viseme) || {},
      intensity: base.intensity || (base.voice && base.voice.intensity),
      reducedMotion: base.reducedMotion === true || (base.voice && base.voice.reducedMotion === true)
    })
    : {
      enabled: speakAllowed && Boolean(spokenText),
      version: 'marion.voiceGateway.speechSyncFallback/1.0-admin-one-shot',
      reason: speakAllowed && spokenText ? 'ADMIN_VOICE_ONE_SHOT_SYNC_READY' : 'SPEECH_SYNC_ENVELOPE_UNAVAILABLE',
      spokenText,
      text: spokenText,
      voiceMode: projectedVoiceMode,
      frontendReady: speakAllowed && Boolean(spokenText),
      avatarSpeechState: speakAllowed && spokenText ? 'speaking' : 'silent',
      speechState: speakAllowed && spokenText ? 'speaking' : 'silent',
      audioStored: false,
      noRawAudioStored: true,
      transcriptOnly: true,
      adminVoiceDeliveryAllowed,
      singleUtterance: true,
      maxSeconds: 3
    };
  const voiceReason = stabilizer ? safeText(stabilizer.reason) : '';

  return Object.assign({}, base, {
    ok: base.ok !== false && Boolean(cleanReply),
    reply: cleanReply,
    text: cleanReply,
    message: cleanReply,
    displayReply: cleanReply,
    publicAgent: resolvedPublicAgent,
    authority: 'Marion',
    inputChannel: 'voice',
    source: resolvedSource,
    adminInterface,
    adminOnlyVoiceDelivery: true,
    privateDelivery: deliveryMeta.privateDelivery,
    privateVoiceDelivery: deliveryMeta.privateVoiceDelivery,
    deliveryChannel: deliveryMeta.deliveryChannel,
    transcriptOnly: true,
    noRawAudioStored: true,
    audioStored: false,
    speechSync,
    speechSyncEnabled: speechSync && speechSync.enabled === true,
    avatar: speechSync && typeof speechSync === 'object' ? speechSync.avatar : null,
    avatarSpeechState: safeText(speechSync && (speechSync.avatarSpeechState || speechSync.speechState || '')),
    avatarExpression: safeText(speechSync && speechSync.avatarExpression),
    avatarMotion: speechSync && typeof speechSync === 'object' ? speechSync.motion : null,
    avatarAnimation: speechSync && typeof speechSync === 'object' ? (speechSync.avatarAnimation || speechSync.animation) : null,
    avatarMotionTelemetry: speechSync && typeof speechSync === 'object' ? speechSync.avatarMotionTelemetry : null,
    avatarAnimationEnabled: speechSync && speechSync.avatarAnimationEnabled === true,
    phase2SpeechSyncPrepared: speechSync && speechSync.enabled === true,
    phase3AnimationMetadataBridge: speechSync && speechSync.phase3AnimationMetadataBridge === true,
    voice: Object.assign({}, base.voice || {}, policy, {
      speakAllowed,
      voiceMode: projectedVoiceMode,
      reason: voiceReason || (speakAllowed ? (fallbackUsed ? 'VOICE_REPLY_PROMOTION_FALLBACK' : (policyReason || 'SPEAKABLE_RESPONSE')) : (policyReason || 'ADMIN_ONLY_VOICE_DELIVERY_REQUIRED')),
      spokenText,
      audioStored: false,
      noRawAudioStored: true,
      transcriptOnly: true,
      privateVoiceDelivery: deliveryMeta.privateVoiceDelivery,
      adminOnlyVoiceDelivery: true,
      adminVoiceDeliveryAllowed,
      directMarionAdminInterface: adminInterface.directMarionAdminInterface,
      marionAdminConversationAllowed: adminInterface.marionAdminConversationAllowed,
      adminInterfaceScope: adminInterface.adminInterfaceScope,
      publicUsersCanAddressMarion: false,
      replyPromotionFallback: fallbackUsed,
      upstreamEchoSuppressed: originalReplyEchoSuppressed,
      protectedStatusIntent: isProtectedVoiceStatusIntent(env),
      finalEnvelopeOnly: stabilizer ? stabilizer.finalEnvelopeOnly === true : false,
      finalApproved: speakAllowed && (stabilizer ? stabilizer.finalApproved === true : true),
      finalReplySource: stabilizer ? safeText(stabilizer.finalReplySource) : '',
      duplicateSuppressed: stabilizer ? stabilizer.duplicateSuppressed === true : false,
      echoSuppressed: stabilizer ? stabilizer.echoSuppressed === true : false,
      replyHash: stabilizer ? safeText(stabilizer.replyHash) : '',
      ttsFallbackSafe: stabilizer ? stabilizer.ttsFallbackSafe === true : true,
      textFallbackAvailable: stabilizer ? stabilizer.textFallbackAvailable === true : Boolean(cleanReply),
      stabilizerVersion: voiceDeliveryStabilizer && voiceDeliveryStabilizer.VERSION ? voiceDeliveryStabilizer.VERSION : '',
      speechSync,
      speechSyncEnabled: speechSync && speechSync.enabled === true,
      speechSyncVersion: safeText(speechSync && speechSync.version),
      avatarSpeechState: safeText(speechSync && (speechSync.avatarSpeechState || speechSync.speechState || '')),
      avatarExpression: safeText(speechSync && speechSync.avatarExpression),
      avatarMotion: speechSync && typeof speechSync === 'object' ? speechSync.motion : null,
      avatarAnimation: speechSync && typeof speechSync === 'object' ? (speechSync.avatarAnimation || speechSync.animation) : null,
      avatarMotionTelemetry: speechSync && typeof speechSync === 'object' ? speechSync.avatarMotionTelemetry : null,
      avatarAnimationEnabled: speechSync && speechSync.avatarAnimationEnabled === true,
      phase2SpeechSyncPrepared: speechSync && speechSync.enabled === true,
      phase3AnimationMetadataBridge: speechSync && speechSync.phase3AnimationMetadataBridge === true,
      speechSyncFrontendReady: speechSync && speechSync.frontendReady === true,
      speechSyncContract: safeText(speechSync && speechSync.contract),
      visemeCount: Number(speechSync && speechSync.visemeCount || 0) || 0,
      estimatedSpeechDurationMs: Number(speechSync && speechSync.estimatedDurationMs || 0) || 0
    }),
    voiceEnvelope: {
      source: env.source,
      inputChannel: env.inputChannel,
      locale: env.locale,
      confidence: env.confidence,
      authorizationState: env.authorizationState,
      adminOnlyVoiceDelivery: true,
      adminVoiceVerified: env.adminVoiceVerified === true,
      adminVoiceDeliveryAllowed,
      directMarionAdminInterface: adminInterface.directMarionAdminInterface,
      marionAdminConversationAllowed: adminInterface.marionAdminConversationAllowed,
      adminInterfaceScope: adminInterface.adminInterfaceScope,
      publicUsersCanAddressMarion: false,
      userIntentHint: env.userIntentHint,
      commandPhrase: env.commandPhrase || null,
      wakeWord: env.wakeWord || null,
      audioStored: false,
      noRawAudioStored: true,
      transcriptOnly: true,
      privateVoiceDelivery: deliveryMeta.privateVoiceDelivery,
      deliveryChannel: deliveryMeta.deliveryChannel
    },
    voiceReplyPromotion: {
      applied: fallbackUsed,
      source: originalReply ? 'bridge_or_composer' : 'gateway_safe_fallback',
      originalReplyPresent: Boolean(originalReply),
      rawOriginalReplyEchoSuppressed: originalReplyEchoSuppressed,
      protectedStatusIntent: isProtectedVoiceStatusIntent(env),
      finalEnvelopeOnly: stabilizer ? stabilizer.finalEnvelopeOnly === true : false,
      finalApproved: stabilizer ? stabilizer.finalApproved === true : false,
      duplicateSuppressed: stabilizer ? stabilizer.duplicateSuppressed === true : false,
      echoSuppressed: stabilizer ? stabilizer.echoSuppressed === true : false,
      stabilizerVersion: voiceDeliveryStabilizer && voiceDeliveryStabilizer.VERSION ? voiceDeliveryStabilizer.VERSION : '',
      speechSyncEnabled: speechSync && speechSync.enabled === true,
      speechSyncVersion: safeText(speechSync && speechSync.version),
      avatarAnimationEnabled: speechSync && speechSync.avatarAnimationEnabled === true,
      phase3AnimationMetadataBridge: speechSync && speechSync.phase3AnimationMetadataBridge === true
    },
    telemetry
  });
}

async function handleVoiceTranscriptCore(input, options) {
  if (!voiceAuthorityDependenciesReady()) return voiceAuthorityRuntimeUnavailableResponse();
  const opts = options && typeof options === 'object' ? options : {};
  const telemetryEvents = [];
  const inputObj = input && typeof input === 'object' ? input : {};
  const optionAdminVoiceVerified =
    gatewayVerifiedPrincipal(opts, ['owner', 'admin', 'administrator']) && (
    hasOptionAdminVoiceProof(opts.authorization || {}) ||
    hasOptionAdminVoiceProof(opts.output || {}) ||
    hasOptionAdminVoiceProof(opts));
  const optionRemoteTrustedUserVerified =
    gatewayVerifiedPrincipal(opts, ['remote_trusted_user']) && (
    hasOptionRemoteTrustedUserProof(opts.authorization || {}) ||
    hasOptionRemoteTrustedUserProof(opts.output || {}) ||
    hasOptionRemoteTrustedUserProof(opts.context || {}) ||
    hasOptionRemoteTrustedUserProof(opts));

  // Bind voice-envelope authority to the already-validated middleware principal.
  // The transcript body is data, never a source of elevated authority.
  const verifiedOwnerPrincipal = optionAdminVoiceVerified === true &&
    gatewayVerifiedPrincipal(opts, ['owner', 'admin', 'administrator']);
  const verifiedPrincipalSession = verifiedOwnerPrincipal
    ? safeText(opts.serverVerifiedAuth.sessionId) : '';
  let envelope = createVoiceInputEnvelope(Object.assign({}, inputObj, {
    adminOnlyVoiceDelivery: true,
    // The verified middleware session wins over any caller-supplied session label.
    sessionId: verifiedPrincipalSession || inputObj.sessionId || '',
    turnId: verifiedOwnerPrincipal ? opts.serverVerifiedAuth.turnId : '',
    serverSideAdminVoiceAuth: optionAdminVoiceVerified,
    trustedServerAuth: optionAdminVoiceVerified,
    adminVoiceVerified: optionAdminVoiceVerified,
    adminVoiceTokenVerified: optionAdminVoiceVerified,
    adminVoiceDeliveryAllowed: optionAdminVoiceVerified,
    remoteTrustedUserVerified: optionRemoteTrustedUserVerified,
    remoteTrustedUserTokenVerified: optionRemoteTrustedUserVerified,
    trustedRemoteUserAuth: optionRemoteTrustedUserVerified,
    claimedSpeaker: inputObj.claimedSpeaker || inputObj.speaker || inputObj.user || '',
    detectedSpeakerId: inputObj.detectedSpeakerId || inputObj.speakerId || '',
    speakerConfidence: inputObj.speakerConfidence,
    voiceMatchStatus: inputObj.voiceMatchStatus || '',
    voiceProfileEnrolled: inputObj.voiceProfileEnrolled === true,
    sessionRole: inputObj.sessionRole || opts.sessionRole || opts.role || (optionAdminVoiceVerified ? 'owner' : (optionRemoteTrustedUserVerified ? 'remote_trusted_user' : 'blocked')),
    requestTrustedSpeakerHint: optionAdminVoiceVerified || optionRemoteTrustedUserVerified,
    directMarionAdminInterface: inputObj.directMarionAdminInterface === true || opts.directMarionAdminInterface === true || opts.allowMarionAdminConversation === true,
    marionAdminConversation: inputObj.marionAdminConversation === true || opts.marionAdminConversation === true || opts.allowMarionAdminConversation === true,
    adminInterfaceScope: safeText(inputObj.adminInterfaceScope || opts.adminInterfaceScope || ''),
    publicAgent: inputObj.publicAgent || (inputObj.directMarionAdminInterface === true ? 'Marion' : 'Nyx'),
    deliveryChannel: inputObj.deliveryChannel || opts.deliveryChannel || ''
  }), {
    // createVoiceInputEnvelope deliberately takes its authority fields from
    // its second (trusted options) argument, not from the input transcript.
    sessionId: verifiedPrincipalSession || '',
    sessionRole: verifiedOwnerPrincipal ? safeText(opts.serverVerifiedAuth.role) : 'blocked',
    adminVoiceVerified: optionAdminVoiceVerified,
    adminVoiceDeliveryAllowed: optionAdminVoiceVerified,
    remoteTrustedUserVerified: optionRemoteTrustedUserVerified,
    remoteTrustedVoiceDeliveryAllowed: optionRemoteTrustedUserVerified,
    directMarionAdminInterface: verifiedOwnerPrincipal && opts.directMarionAdminInterface === true,
    marionAdminConversation: verifiedOwnerPrincipal && opts.marionAdminConversation === true,
    adminInterfaceScope: verifiedOwnerPrincipal ? safeText(opts.adminInterfaceScope || '') : '',
    deliveryChannel: verifiedOwnerPrincipal ? safeText(opts.deliveryChannel || '') : '',
    privateDelivery: verifiedOwnerPrincipal && opts.privateDelivery === true,
    privateVoiceDelivery: verifiedOwnerPrincipal && opts.privateVoiceDelivery === true
  });
  if (speakerIdentityMod && typeof speakerIdentityMod.applyVoiceSpeakerIdentityEnvelope === 'function') {
    envelope = speakerIdentityMod.applyVoiceSpeakerIdentityEnvelope(envelope, Object.assign({}, opts, opts.authorization || {}, {
      adminVoiceVerified: optionAdminVoiceVerified,
      adminVoiceTokenVerified: optionAdminVoiceVerified,
      adminVoiceDeliveryAllowed: optionAdminVoiceVerified,
      remoteTrustedUserVerified: optionRemoteTrustedUserVerified,
      remoteTrustedUserTokenVerified: optionRemoteTrustedUserVerified,
      role: optionAdminVoiceVerified ? 'owner' : (optionRemoteTrustedUserVerified ? 'remote_trusted_user' : (opts.role || opts.sessionRole || 'blocked')),
      trustSpeakerHint: optionAdminVoiceVerified || optionRemoteTrustedUserVerified
    }));
  }
  telemetryEvents.push(createVoiceTelemetryEvent('voice.envelope.created', envelope));

  const authOptions = Object.assign({
    adminOnlyVoiceDelivery: true,
    allowConversationalWhenUnknown: false,
    trustSpeakerHint: false,
    serverSideAdminVoiceAuth: optionAdminVoiceVerified,
    trustedServerAuth: optionAdminVoiceVerified,
    adminVoiceVerified: optionAdminVoiceVerified,
    adminVoiceTokenVerified: optionAdminVoiceVerified,
    adminVoiceDeliveryAllowed: optionAdminVoiceVerified,
    remoteTrustedUserVerified: optionRemoteTrustedUserVerified,
    remoteTrustedUserTokenVerified: optionRemoteTrustedUserVerified,
    trustedRemoteUserAuth: optionRemoteTrustedUserVerified,
    allowRemoteTrustedUser: optionRemoteTrustedUserVerified,
    remoteTrustedUser: optionRemoteTrustedUserVerified,
    remoteTrustedUserScope: optionRemoteTrustedUserVerified ? 'remote_trusted_user' : '',
    role: optionAdminVoiceVerified ? 'owner' : (optionRemoteTrustedUserVerified ? 'remote_trusted_user' : 'blocked'),
    directMarionAdminInterface: inputObj.directMarionAdminInterface === true || opts.directMarionAdminInterface === true || opts.allowMarionAdminConversation === true,
    allowMarionAdminConversation: opts.allowMarionAdminConversation === true,
    adminInterfaceScope: safeText(inputObj.adminInterfaceScope || opts.adminInterfaceScope || ''),
    deliveryChannel: safeText(inputObj.deliveryChannel || opts.deliveryChannel || '')
  }, opts.authorization || opts);
  authOptions.serverVerifiedAuth = opts.serverVerifiedAuth;

  const authResult = applyVoiceAuthorization(envelope, authOptions);
  envelope = authResult.envelope;
  telemetryEvents.push(createVoiceTelemetryEvent('voice.authorization.checked', envelope, authResult.authorization));

  if (!authResult.authorization.allowed) {
    const blockedResponse = {
      ok: false,
      reply: 'I heard you, but protected voice delivery needs admin authorization before I can continue.',
      reason: authResult.authorization.reason
    };

    const withPolicy = applyVoiceOutputPolicy(blockedResponse, Object.assign({}, opts.output || opts, {
      adminOnlyVoiceDelivery: true,
      adminVoiceVerified: false,
      adminVoiceDeliveryAllowed: false,
      remoteTrustedUserVerified: false,
      remoteTrustedVoiceDeliveryAllowed: false,
      speakerIdentity: envelope.speakerIdentity || null,
      forceSilent: true
    }));
    const outputPolicy = withPolicy.voice;

    telemetryEvents.push(createVoiceTelemetryEvent('voice.blocked', envelope, authResult.authorization));

    const denied = makeNyxBoundaryResponse(withPolicy, envelope, telemetryEvents, outputPolicy, opts);
    return Object.assign({}, denied, {
      voiceDecisionDiagnostic: {
        stage: 'authorization',
        reason: safeErrorCode({ code: authResult.authorization.reason }, 'VOICE_AUTHORIZATION_DENIED'),
        gatePassed: false,
        certifiedFinal: false,
        outputPolicySpeakAllowed: false,
        stabilizerSpeakAllowed: false
      }
    });
  }

  const normalizationResult = applyTranscriptNormalization(envelope, opts.normalization || opts);
  envelope = normalizationResult.envelope;
  telemetryEvents.push(createVoiceTelemetryEvent('voice.transcript.normalized', envelope, normalizationResult.normalization));

  const voiceIntent = require('./MarionVoiceIntentClassifier.js').classifyMarionVoiceIntent({transcript:envelope.transcript});
  const voiceClasses = require('./MarionVoiceIntentClasses.js').INTENT_CLASSES;
  if (authResult.authorization.restricted === true || voiceIntent.intentClass===voiceClasses.ACTION_COMMAND) {
    return phase2VoiceDenial('VOICE_COMMAND_CONFIRMATION_REQUIRED', true);
  }
  const bridge = opts.bridge || loadMarionBridge();

  const deliveryMeta = voiceDeliveryMetaFromEnvelope(envelope, {});

  const directAdminInterface = isDirectMarionAdminInterface(envelope, opts);
  const bridgePublicAgent = resolveVoicePublicAgent(envelope, envelope.adminVoiceDeliveryAllowed === true, opts);
  const bridgeSource = resolveVoiceSource(envelope, opts);

  // Only reached after scoped principal admission and the voice gate. Reuse the
  // same trusted private Bridge contract as the admin-text path, never input flags.
  const trustedBridgeContext = {
    privateAdminConversation:true, authenticatedOperator:true,adminVerified:true,
    serverSideAdminAuth:true,trustedServerAuth:true,sessionVerified:true,verified:true,
    scope:'private_admin',audience:'owner',publicSurfaceOnly:false,publicUserFacing:false,
    partitionKey:'private:admin:'+envelope.sessionId,memoryPartition:'private:admin:'+envelope.sessionId
  };
  const bridgePayload = {
    ...trustedBridgeContext,
    input: envelope.transcript,
    text: envelope.transcript,
    userQuery: envelope.transcript,
    query: envelope.transcript,
    message: envelope.transcript,
    transcript: envelope.transcript,
    sessionId: envelope.sessionId,
    turnId: envelope.turnId,
    originalTranscript: envelope.originalTranscript || envelope.transcript,
    inputChannel: 'voice',
    source: bridgeSource,
    publicAgent: bridgePublicAgent,
    authority: 'Marion',
    directMarionAdminInterface: directAdminInterface,
    marionAdminConversation: directAdminInterface,
    adminInterfaceScope: directAdminInterface ? 'marion_admin_conversation' : '',
    publicUsersCanAddressMarion: false,
    locale: envelope.locale,
    confidence: envelope.confidence,
    authorizationState: envelope.authorizationState,
    speakerIdentity: envelope.speakerIdentity || envelope.voiceIdentity || null,
    voiceIdentityBoundary: envelope.voiceIdentityBoundary === true,
    identityIsAuthority: false,
    liveChallengeRequired: envelope.liveChallengeRequired === true || (envelope.speakerIdentity && envelope.speakerIdentity.liveChallengeRequired === true),
    liveChallengeVerified: envelope.liveChallengeVerified === true || (envelope.speakerIdentity && envelope.speakerIdentity.liveChallengeVerified === true),
    challengeStatus: envelope.challengeStatus || (envelope.speakerIdentity && envelope.speakerIdentity.challengeStatus) || 'unknown',
    challengePreventsReplay: true,
    challengeIsAuthority: false,
    trustedVoiceWindowActive: envelope.trustedVoiceWindowActive === true || envelope.continuityWindowVerified === true || (envelope.speakerIdentity && envelope.speakerIdentity.trustedVoiceWindowActive === true),
    continuityWindowVerified: envelope.continuityWindowVerified === true || (envelope.speakerIdentity && envelope.speakerIdentity.continuityWindowVerified === true),
    continuityStatus: envelope.continuityStatus || (envelope.speakerIdentity && envelope.speakerIdentity.continuityStatus) || 'unknown',
    continuityPreventsSessionDrift: true,
    continuityIsAuthority: false,
    speakerRoleBinding: envelope.speakerRoleBinding || '',
    voiceMatchStatus: envelope.voiceMatchStatus || '',
    adminOnlyVoiceDelivery: true,
    adminVoiceVerified: envelope.adminVoiceVerified === true,
    adminVoiceDeliveryAllowed: envelope.adminVoiceDeliveryAllowed === true,
    remoteTrustedUserVerified: envelope.remoteTrustedUserVerified === true,
    remoteTrustedVoiceDeliveryAllowed: envelope.remoteTrustedVoiceDeliveryAllowed === true,
    speakerIdentity: envelope.speakerIdentity || envelope.voiceIdentity || null,
    voiceIdentityBoundary: envelope.voiceIdentityBoundary === true,
    identityIsAuthority: false,
    remoteTrustedUserVerified: envelope.remoteTrustedUserVerified === true,
    remoteTrustedVoiceDeliveryAllowed: envelope.remoteTrustedVoiceDeliveryAllowed === true,
    privateDelivery: envelope.privateDelivery === true,
    privateVoiceDelivery: envelope.privateVoiceDelivery === true,
    deliveryChannel: envelope.deliveryChannel || '',
    transcriptOnly: true,
    noRawAudioStored: true,
    voice: {
      envelope,
      wakeWord: envelope.wakeWord || null,
      commandPhrase: envelope.commandPhrase || null,
      source: bridgeSource,
      inputChannel: 'voice',
      publicAgent: bridgePublicAgent,
      directMarionAdminInterface: directAdminInterface,
      marionAdminConversation: directAdminInterface,
      adminInterfaceScope: directAdminInterface ? 'marion_admin_conversation' : '',
      publicUsersCanAddressMarion: false,
      audioStored: false,
      noRawAudioStored: true,
      transcriptOnly: true,
      privateVoiceDelivery: deliveryMeta.privateVoiceDelivery,
      adminOnlyVoiceDelivery: true,
      adminVoiceDeliveryAllowed: envelope.adminVoiceDeliveryAllowed === true,
      remoteTrustedUserVerified: envelope.remoteTrustedUserVerified === true,
      remoteTrustedVoiceDeliveryAllowed: envelope.remoteTrustedVoiceDeliveryAllowed === true,
      speakerIdentity: envelope.speakerIdentity || envelope.voiceIdentity || null,
      voiceIdentityBoundary: envelope.voiceIdentityBoundary === true,
      identityIsAuthority: false,
      liveChallengeRequired: envelope.liveChallengeRequired === true || (envelope.speakerIdentity && envelope.speakerIdentity.liveChallengeRequired === true),
      liveChallengeVerified: envelope.liveChallengeVerified === true || (envelope.speakerIdentity && envelope.speakerIdentity.liveChallengeVerified === true),
      challengeStatus: envelope.challengeStatus || (envelope.speakerIdentity && envelope.speakerIdentity.challengeStatus) || 'unknown',
      challengePreventsReplay: true,
      challengeIsAuthority: false,
      trustedVoiceWindowActive: envelope.trustedVoiceWindowActive === true || envelope.continuityWindowVerified === true || (envelope.speakerIdentity && envelope.speakerIdentity.trustedVoiceWindowActive === true),
      continuityWindowVerified: envelope.continuityWindowVerified === true || (envelope.speakerIdentity && envelope.speakerIdentity.continuityWindowVerified === true),
      continuityStatus: envelope.continuityStatus || (envelope.speakerIdentity && envelope.speakerIdentity.continuityStatus) || 'unknown',
      continuityPreventsSessionDrift: true,
      continuityIsAuthority: false
    }
  };

  const bridgeContext = Object.assign({}, opts.context || {}, trustedBridgeContext, {
    inputChannel: 'voice',
    source: bridgeSource,
    publicAgent: bridgePublicAgent,
    authority: 'Marion',
    directMarionAdminInterface: directAdminInterface,
    marionAdminConversation: directAdminInterface,
    adminInterfaceScope: directAdminInterface ? 'marion_admin_conversation' : '',
    publicUsersCanAddressMarion: false,
    sessionId: envelope.sessionId,
    requestId: envelope.requestId,
    turnId: envelope.turnId,
    serverVerifiedAuth: opts.serverVerifiedAuth,
    adminOnlyVoiceDelivery: true,
    adminVoiceVerified: envelope.adminVoiceVerified === true,
    adminVoiceDeliveryAllowed: envelope.adminVoiceDeliveryAllowed === true,
    privateDelivery: envelope.privateDelivery === true,
    privateVoiceDelivery: envelope.privateVoiceDelivery === true,
    deliveryChannel: envelope.deliveryChannel || '',
    transcriptOnly: true,
    noRawAudioStored: true
  });

  let bridgeResponse;

  try {
    bridgeResponse = await callBridge(bridge, bridgePayload, bridgeContext);
    telemetryEvents.push(createVoiceTelemetryEvent('voice.marion.bridge.completed', envelope));
  } catch (error) {
    bridgeResponse = {
      ok: false,
      reply: 'Voice input reached the protected voice bridge, but the bridge failed during processing.',
      error: safeErrorCode(error)
    };

    telemetryEvents.push(createVoiceTelemetryEvent('voice.marion.bridge.failed', envelope, {
      error: bridgeResponse.error
    }));
  }

  // Voice is a private emission surface. Never promote bridge text directly to
  // speech unless the same Marion current-turn signature gate used by the text
  // path certifies the complete final packet.
  const finalInspection = marionFinalCertificationInspection(bridgeResponse);
  const canonical = finalInspection.envelope || {};
  const principal = opts.serverVerifiedAuth || {};
  const certifiedVoiceFinal = finalInspection.ok && finalInspection.contract === 'canonical' &&
    canonical.sessionId === principal.sessionId && canonical.sessionId === envelope.sessionId &&
    (canonical.meta?.turnId || canonical.turnId) === principal.turnId && envelope.turnId === principal.turnId &&
    require('./privateOperatorBoundaryLock.js').matchesBoundPacket(bridgeResponse,{sessionId:envelope.sessionId,turnId:envelope.turnId}) ? finalInspection : null;
  if (!certifiedVoiceFinal) {
    telemetryEvents.push(createVoiceTelemetryEvent('voice.marion.final.rejected', envelope, {
      error: 'MARION_FINAL_AUTHORITY_REQUIRED'
    }));
    const blockedEnvelope = Object.assign({}, envelope, {
      authorizationState: 'blocked',
      adminVoiceVerified: false,
      adminVoiceDeliveryAllowed: false,
      remoteTrustedUserVerified: false,
      remoteTrustedVoiceDeliveryAllowed: false
    });
    const blockedPolicy = applyVoiceOutputPolicy({
      ok: false,
      final: false,
      marionFinal: false,
      blocked: true,
      canEmit: false,
      reply: 'I heard you, but the protected voice reply could not be verified.'
    }, {
      adminOnlyVoiceDelivery: true,
      adminVoiceVerified: false,
      adminVoiceDeliveryAllowed: false,
      remoteTrustedUserVerified: false,
      remoteTrustedVoiceDeliveryAllowed: false,
      forceSilent: true
    });
    const blockedResult = makeNyxBoundaryResponse(
      blockedPolicy,
      blockedEnvelope,
      telemetryEvents,
      blockedPolicy.voice,
      opts
    );
    return Object.assign({}, blockedResult, {
      ok: false,
      final: false,
      marionFinal: false,
      canEmit: false,
      error: 'MARION_FINAL_AUTHORITY_REQUIRED',
      voiceDecisionDiagnostic: {
        stage: 'final_certification',
        reason: 'MARION_FINAL_AUTHORITY_REQUIRED',
        certificationDetail: finalInspection.reason,
        gatePassed: true,
        certifiedFinal: false,
        bridgeOk: bridgeResponse && bridgeResponse.ok === true,
        bridgeError: bridgeResponse && bridgeResponse.error
          ? safeErrorCode({ code: bridgeResponse.error }, 'MARION_BRIDGE_FAILED') : '',
        outputPolicySpeakAllowed: false,
        stabilizerSpeakAllowed: false
      },
      voice: Object.assign({}, blockedResult.voice || {}, {
        speakAllowed: false,
        spokenText: '',
        textToSynth: '',
        voiceMode: 'silent',
        adminVoiceDeliveryAllowed: false,
        remoteTrustedVoiceDeliveryAllowed: false
      })
    });
  }

  const withPolicy = applyVoiceOutputPolicy(certifiedVoiceFinal.packet, Object.assign({}, opts.output || opts, {
    adminOnlyVoiceDelivery: true,
    adminVoiceVerified: envelope.adminVoiceVerified === true,
    adminVoiceDeliveryAllowed: envelope.adminVoiceDeliveryAllowed === true,
    remoteTrustedUserVerified: envelope.remoteTrustedUserVerified === true,
    remoteTrustedVoiceDeliveryAllowed: envelope.remoteTrustedVoiceDeliveryAllowed === true,
    trustedVoiceDeliveryAllowed: envelope.adminVoiceDeliveryAllowed === true || envelope.remoteTrustedVoiceDeliveryAllowed === true,
    speakerIdentity: envelope.speakerIdentity || envelope.voiceIdentity || null,
    voiceIdentityBoundary: envelope.voiceIdentityBoundary === true,
    identityIsAuthority: false
  }));
  const outputPolicy = withPolicy.voice;

  telemetryEvents.push(createVoiceTelemetryEvent('voice.output.policy.checked', envelope, outputPolicy));

  const projected = makeNyxBoundaryResponse(withPolicy, envelope, telemetryEvents, outputPolicy, opts);
  return Object.assign({}, projected, {
    voiceDecisionDiagnostic: {
      stage: projected && projected.voice && projected.voice.speakAllowed === true
        ? 'delivery_approved' : 'output_policy_or_stabilizer',
      reason: projected && projected.voice && projected.voice.speakAllowed === true
        ? 'VOICE_DELIVERY_APPROVED' : 'VOICE_DELIVERY_NOT_APPROVED',
      gatePassed: true,
      certifiedFinal: true,
      certificationContract: certifiedVoiceFinal.contract,
      bridgeOk: true,
      outputPolicySpeakAllowed: outputPolicy && outputPolicy.speakAllowed === true,
      stabilizerSpeakAllowed: projected && projected.voice && projected.voice.speakAllowed === true,
      finalApproved: projected && projected.voice && projected.voice.finalApproved === true
    }
  });
}



// MARION_ADMIN_TEXT_CONSOLE_BYPASS_PATCH_START
// The Marion admin console is a text channel, even though this module also
// coordinates the protected voice lane. Keep admin text out of handleVoiceTranscript
// so typed prompts never fall into voice-bridge error handling.
async function callAdminTextBridge(bridge, payload, context) {
  if (!bridge) {
    return {
      ok: false,
      reply: 'Marion admin text was received, but MarionBridge is not available yet.',
      error: 'MARION_BRIDGE_NOT_FOUND'
    };
  }

  const handler = [
    bridge.handleMarionAdminConversation,
    bridge.handleAdminConversation,
    bridge.handleMarionAdminText,
    bridge.handleAdminText,
    bridge.routeMarion,
    bridge.routeMarionPrimary,
    bridge.processWithMarion,
    bridge.handleMessage,
    bridge.handle,
    bridge.route,
    bridge.process,
    bridge.compose,
    bridge.default
  ].find((fn) => typeof fn === 'function');

  if (!handler) {
    return {
      ok: false,
      reply: 'Marion admin text was received, but MarionBridge does not expose a compatible text handler.',
      error: 'MARION_TEXT_BRIDGE_HANDLER_NOT_FOUND'
    };
  }

  // A bridge handler may have committed turn state before it returns an empty
  // or failed packet. Never try aliases after that call: aliases can point to
  // the same stateful handler and would duplicate a turn.
  return handler.call(bridge, payload, context);
}

function marionReplyHash(value) {
  const source = safeText(value).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  let hash = 0;
  for (let i = 0; i < source.length; i += 1) {
    hash = ((hash << 5) - hash) + source.charCodeAt(i);
    hash |= 0;
  }
  return String(hash >>> 0);
}

// Both final-envelope formats are already produced by trusted Sandblast modules.
// This validator never generates signatures, approves a session, or upgrades a
// bridge failure to a final. Its legacy and canonical paths are deliberately distinct.
function marionFinalCertificationInspection(packet) {
  const base = packet && typeof packet === 'object' && !Array.isArray(packet) ? packet : {};
  const envelope = base.finalEnvelope && typeof base.finalEnvelope === 'object' && !Array.isArray(base.finalEnvelope) ? base.finalEnvelope : {};
  const payload = base.payload && typeof base.payload === 'object' && !Array.isArray(base.payload) ? base.payload : {};
  const meta = base.meta && typeof base.meta === 'object' && !Array.isArray(base.meta) ? base.meta : {};
  const fail = (code) => ({ ok: false, reason: code, packet: null, reply: '', envelope: null, payload: null, contract: '' });
  if (base.ok !== true || base.final !== true || base.marionFinal !== true ||
      envelope.final !== true || envelope.marionFinal !== true) return fail('FINAL_FLAGS_MISSING');
  for (const part of [base, envelope, payload]) {
    if (part.canEmit === false || part.blocked === true || part.awaitingMarion === true ||
        part.degraded === true || part.requiresRetry === true || part.recoverySuggested === true) return fail('FINAL_BLOCKED_OR_RETRY');
    if (part.completionStatus && part.completionStatus.complete === false) return fail('FINAL_COMPLETION_DENIED');
    if (part.adaptiveTrustVerification && part.adaptiveTrustVerification.allowEmit === false) return fail('FINAL_TRUST_DENIED');
    if (part.validation && (part.validation.replyContract && part.validation.replyContract.ok === false ||
        part.validation.finalReply && part.validation.finalReply.ok === false)) return fail('FINAL_VALIDATION_DENIED');
  }
  const fields = ['authoritativeReply', 'reply', 'finalReply', 'text', 'displayReply', 'visibleReply', 'directReply', 'message'];
  let reply = '';
  for (const part of [envelope, base, payload]) {
    for (const key of fields) {
      const item = part[key];
      if (item === undefined || item === null) continue;
      if (typeof item !== 'string' || !item.trim() || item.length > 50000) return fail('FINAL_REPLY_INVALID');
      const normalized = safeText(item);
      if (!reply) reply = normalized;
      else if (reply !== normalized) return fail('FINAL_REPLY_MISMATCH');
    }
  }
  if (!reply) return fail('FINAL_REPLY_MISSING');
  // The current VoiceOutputPolicy refuses to speak over 900 characters (420 in
  // brief mode); this gateway does not shorten signed text to fit that budget.
  const expectedHash = marionReplyHash(reply);
  if (safeText(envelope.replySignature) !== expectedHash ||
      (base.replySignature !== undefined && safeText(base.replySignature) !== expectedHash) ||
      (meta.replySignature !== undefined && safeText(meta.replySignature) !== expectedHash)) return fail('FINAL_REPLY_HASH_MISMATCH');
  const semantic = safeText(base.semanticAuthority || envelope.semanticAuthority || meta.semanticAuthority).toLowerCase();
  if ([base, envelope, meta].some((p) => p.currentTurnBound === false)) return fail('FINAL_TURN_EXPLICITLY_UNBOUND');
  if (semantic && semantic !== 'marion') return fail('FINAL_AUTHORITY_CONFLICT');

  // Historical internal final contract, used by the voice bridge and by
  // the existing VoiceOutputPolicy. Require every legacy binding explicitly.
  const olderNative = safeText(envelope.signature);
  const olderMatch = olderNative.match(/^MARION::FINAL::(.+)::CHATENGINE_COORDINATOR_ONLY_ACTIVE_2026_04_24::([0-9]+)$/);
  const olderNativeValid = Boolean(olderMatch &&
    envelope.requiredSignature === 'CHATENGINE_COORDINATOR_ONLY_ACTIVE_2026_04_24' &&
    envelope.authority === 'marionFinalEnvelope' &&
    envelope.contractVersion === 'nyx.marion.final/1.0' &&
    (envelope.marionFinalSignature || envelope.finalSignature) === olderNative &&
    olderMatch[2] === marionReplyHash([reply, safeText(envelope.intent), safeText(envelope.domain), safeText(envelope.turnId)].join('|')));
  if ((envelope.signature === 'MARION_FINAL_AUTHORITY' || olderNativeValid) &&
      (base.currentTurnBound === true || envelope.currentTurnBound === true || meta.currentTurnBound === true) &&
      semantic === 'marion' &&
      (olderNativeValid || ((!envelope.marionFinalSignature || envelope.marionFinalSignature === 'MARION_FINAL_AUTHORITY') &&
      (!envelope.finalSignature || envelope.finalSignature === 'MARION_FINAL_AUTHORITY')))) {
    return { ok: true, reason: 'CERTIFIED_LEGACY_FINAL', packet: base, reply, envelope, payload, contract: 'legacy' };
  }

  // Current marionFinalEnvelope.js emits signature MARION_FINAL_AUTHORITY,
  // plus a separate MARION::FINAL::CHATENGINE...::...::<replyHash> value.
  // Do not confuse the separate hash with a cryptographic MAC: verified
  // server provenance and fresh-final/turn evidence are still mandatory.
  if (base.currentTurnBound !== true || envelope.currentTurnBound !== true ||
      base.semanticAuthority !== 'marion' || envelope.semanticAuthority !== 'marion' ||
      envelope.ok !== true || envelope.canEmit !== true || base.canEmit !== true ||
      envelope.completionStatus?.complete !== true || envelope.adaptiveTrustVerification?.allowEmit !== true ||
      typeof envelope.sessionId !== 'string' || !envelope.sessionId.trim()) return fail('FINAL_CANONICAL_BINDING_OR_TRUST_MISSING');
  const native = safeText(envelope.marionFinalSignature);
  const nativePattern = /^MARION::FINAL::CHATENGINE_COORDINATOR_ONLY_ACTIVE_2026_04_24::[^\s:]+::[^\s:]+::.+::[^\s:]+::MARION_FINAL_AUTHORITY::[^\s:]+::([0-9]+)$/;
  if (envelope.signature !== 'MARION_FINAL_AUTHORITY' ||
      envelope.contractVersion !== 'nyx.marion.final/1.0' || envelope.source !== 'marion' ||
      envelope.requiredSignature !== 'CHATENGINE_COORDINATOR_ONLY_ACTIVE_2026_04_24' ||
      !nativePattern.test(native) || native !== envelope.finalSignature ||
      (base.marionFinalSignature !== undefined && base.marionFinalSignature !== native) ||
      (base.finalSignature !== undefined && base.finalSignature !== native)) return fail('FINAL_SIGNATURE_CONTRACT_MISMATCH');
  if (!native.endsWith('::' + expectedHash)) return fail('FINAL_NATIVE_HASH_MISMATCH');
  if (meta.freshMarionFinal !== true || meta.singleFinalAuthority !== true ||
      (envelope.meta && (envelope.meta.freshMarionFinal !== true || envelope.meta.singleFinalAuthority !== true))) return fail('FINAL_FRESH_PROVENANCE_MISSING');
  const turnId = safeText(meta.turnId || (envelope.meta && envelope.meta.turnId) || '');
  if (!turnId || (envelope.meta && envelope.meta.turnId && safeText(envelope.meta.turnId) !== turnId)) return fail('FINAL_TURN_BINDING_MISSING');
  if (!native.includes('::' + turnId.replace(/[^a-zA-Z0-9_-]/g, '_') + '::')) return fail('FINAL_TURN_SIGNATURE_MISMATCH');
  // Explicit fields, when present, may not contradict the canonical proof.
  if (envelope.semanticAuthority !== undefined && safeText(envelope.semanticAuthority).toLowerCase() !== 'marion') return fail('FINAL_AUTHORITY_CONFLICT');

  // Bring *verified* canonical provenance into the voice policy's current
  // legacy tuple interface. This is a copy, never a mutation of bridgeResponse.
  const boundMeta = Object.assign({}, meta, { currentTurnBound: true, semanticAuthority: 'marion' });
  const boundEnvelope = Object.assign({}, envelope, { currentTurnBound: true, semanticAuthority: 'marion' });
  const normalizedPacket = Object.assign({}, base, {
    currentTurnBound: true, semanticAuthority: 'marion',
    meta: boundMeta, finalEnvelope: boundEnvelope
  });
  return { ok: true, reason: 'CERTIFIED_CANONICAL_FINAL', packet: normalizedPacket, reply, envelope: boundEnvelope, payload, contract: 'canonical' };
}

function certifiedMarionFinal(packet) {
  const proof = marionFinalCertificationInspection(packet);
  return proof.ok ? proof : null;
}

function rejectedMarionTextResponse(reason = 'MARION_FINAL_AUTHORITY_REQUIRED', statusCode = 502) {
  const empty = {
    authoritativeReply: '', reply: '', text: '', message: '', displayReply: '',
    visibleReply: '', finalReply: '', answer: '', output: '', response: '', spokenText: ''
  };
  return {
    ok: false,
    statusCode,
    final: false,
    marionFinal: false,
    handled: true,
    blocked: true,
    canEmit: false,
    awaitingMarion: false,
    requiresRetry: false,
    suppressUserFacingReply: true,
    ...empty,
    error: reason,
    payload: { ...empty, final: false, marionFinal: false, canEmit: false },
    finalEnvelope: {
      ...empty,
      final: false,
      marionFinal: false,
      canEmit: false,
      currentTurnBound: false,
      semanticAuthority: 'awaiting_marion',
      signature: ''
    },
    meta: { noUserFacingDiagnostics: true, finalAuthorityRejected: true }
  };
}

function attachAdminVisibleReplyAliases(packet, reply) {
  const proof = certifiedMarionFinal(packet);
  const requestedReply = safeText(reply);
  if (!proof || !requestedReply || proof.reply !== requestedReply) {
    return rejectedMarionTextResponse('MARION_FINAL_AUTHORITY_REQUIRED');
  }

  const base = packet && typeof packet === 'object' ? packet : {};
  const aliases = {
    authoritativeReply: requestedReply, reply: requestedReply, text: requestedReply,
    message: requestedReply, displayReply: requestedReply, publicReply: requestedReply,
    visibleReply: requestedReply, finalReply: requestedReply, answer: requestedReply,
    output: requestedReply, response: requestedReply, spokenText: requestedReply
  };
  return {
    ...base,
    ...aliases,
    replySignature: marionReplyHash(requestedReply),
    payload: { ...proof.payload, ...aliases },
    finalEnvelope: {
      ...proof.envelope,
      ...aliases,
      replySignature: marionReplyHash(requestedReply)
    }
  };
}

function normalizeAdminTextBridgeResponse(response, payload, adminVerified) {
  if (adminVerified !== true) {
    return rejectedMarionTextResponse('MARION_ADMIN_AUTH_REQUIRED', 403);
  }

  const base = response && typeof response === 'object' ? response : {};
  const proof = certifiedMarionFinal(base);
  if (!proof) return rejectedMarionTextResponse('MARION_FINAL_AUTHORITY_REQUIRED');

  const p = payload && typeof payload === 'object' ? payload : {};
  const payloadVoice = p.voice && typeof p.voice === 'object' ? p.voice : {};
  const baseVoice = base.voice && typeof base.voice === 'object' ? base.voice : {};
  const reply = proof.reply;
  // A public Nyx introduction is never an acceptable private Marion final.
  // The reply hash is a consistency check, not an authentication primitive:
  // a wrongly routed, internally consistent packet must still fail closed.
  if (/^(?:i[\u2019']?m|i am)\s+nyx\s*[,\u2014-]?\s*the public sandblast (?:assistant|guide)\b/i.test(reply)) {
    return rejectedMarionTextResponse('MARION_PRIVATE_PUBLIC_REPLY_CROSSOVER');
  }
  // Only the gateway's verified, server-derived payload can authorize text-to-voice.
  // A Bridge response is answer data, not independent voice-delivery authority.
  const adminVoiceAllowed =
    p.adminVoiceDeliveryAllowed === true &&
    p.adminVoiceRuntimeApproval === true;
  const trusted = attachAdminVisibleReplyAliases(proof.packet, reply);
  const voice = Object.assign({}, baseVoice, {
    active: adminVoiceAllowed,
    inputChannel: 'text',
    source: 'text',
    textConsoleVoiceBypass: !adminVoiceAllowed,
    adminOnlyVoiceDelivery: true,
    adminVoiceDeliveryAllowed: adminVoiceAllowed,
    speakAllowed: adminVoiceAllowed,
    voiceMode: adminVoiceAllowed ? 'voice' : 'silent',
    rawVoiceMode: adminVoiceAllowed ? 'voice' : 'silent',
    projectedVoiceMode: adminVoiceAllowed ? 'voice' : 'silent',
    spokenText: adminVoiceAllowed ? reply : '',
    speechText: adminVoiceAllowed ? reply : '',
    privateVoiceDelivery: adminVoiceAllowed,
    audioStored: false,
    rawAudioStored: false,
    noRawAudioStored: true,
    speechSyncEnabled: adminVoiceAllowed && Boolean(reply),
    privateVoiceReceiveReady: adminVoiceAllowed && Boolean(reply),
    deliveryChannel: adminVoiceAllowed ? 'marion_admin_private_voice' : 'marion_admin_interface',
    capability: adminVoiceAllowed ? 'voice.private.receive' : ''
  });

  return Object.assign({}, trusted, {
    ok: true,
    final: true,
    marionFinal: true,
    handled: true,
    canEmit: true,
    awaitingMarion: false,
    blocked: false,
    suppressUserFacingReply: false,
    route: '/api/marion/admin/conversation',
    source: 'marion-admin-interface',
    inputChannel: 'text',
    publicAgent: 'Marion',
    surfaceAgent: 'Marion',
    authority: 'Marion',
    directMarionAdminInterface: true,
    marionAdminConversation: true,
    marionAdminConversationAllowed: true,
    adminInterfaceScope: 'marion_admin_conversation',
    publicUsersCanAddressMarion: false,
    privateTextDelivery: true,
    privateDelivery: true,
    privateVoiceDelivery: adminVoiceAllowed,
    deliveryChannel: adminVoiceAllowed ? 'marion_admin_private_voice' : 'marion_admin_interface',
    transcriptOnly: true,
    noRawAudioStored: true,
    rawAudioStored: false,
    audioStored: false,
    adminOnlyVoiceDelivery: true,
    adminVoiceDeliveryAllowed: adminVoiceAllowed,
    textConsoleVoiceBypass: !adminVoiceAllowed,
    voice,
    privateVoiceReceive: {
      ok: adminVoiceAllowed && Boolean(reply),
      version: 'marion.adminPrivateVoiceReceive.gateway/1.0',
      stage: adminVoiceAllowed && reply ? 'admin_private_voice_receive_ready' : 'admin_private_voice_receive_locked',
      capability: adminVoiceAllowed ? 'voice.private.receive' : '',
      deliveryChannel: adminVoiceAllowed ? 'marion_admin_private_voice' : 'marion_admin_interface',
      speakAllowed: adminVoiceAllowed && Boolean(reply),
      voiceMode: adminVoiceAllowed && reply ? 'voice' : 'silent',
      spokenText: adminVoiceAllowed ? reply : '',
      speechText: adminVoiceAllowed ? reply : '',
      speechSyncEnabled: adminVoiceAllowed && Boolean(reply),
      singleUtterance: true,
      consumedForThisTurn: adminVoiceAllowed && Boolean(reply),
      audioStored: false,
      rawAudioStored: false,
      noRawAudioStored: true,
      diagnosticsRedacted: true
    },
    meta: Object.assign({}, base.meta || {}, {
      textConsoleVoiceBypass: !adminVoiceAllowed,
      adminVoiceOutputProjection: adminVoiceAllowed,
      adminInterfaceScope: 'marion_admin_conversation',
      inputChannel: 'text',
      noUserFacingDiagnostics: true
    })
  });
}

// MARION_ADMIN_TEXT_CONSOLE_BYPASS_PATCH_END

async function handleMarionAdminConversation(input, options) {
  const opts = options && typeof options === 'object' ? options : {};
  const adminVerified =
    gatewayVerifiedPrincipal(opts, ['owner', 'admin', 'administrator']) && (
    opts.adminVerified === true ||
    opts.adminVoiceVerified === true ||
    opts.adminVoiceTokenVerified === true ||
    opts.serverSideAdminVoiceAuth === true ||
    opts.serverSideAdminAuth === true ||
    opts.trustedServerAuth === true ||
    hasOptionAdminVoiceProof(opts.authorization || {}) ||
    hasOptionAdminVoiceProof(opts.output || {}));

  if (!adminVerified) return rejectedMarionTextResponse('MARION_ADMIN_AUTH_REQUIRED', 403);

  const payload = input && typeof input === 'object' ? input : { text: String(input || '') };
  const text = safeText(payload.text || payload.message || payload.query || payload.input || payload.transcript || '');
  if (!text) return rejectedMarionTextResponse('MARION_ADMIN_TEXT_REQUIRED', 400);
  const payloadVoice = payload.voice && typeof payload.voice === 'object' ? payload.voice : {};
  const adminVoiceAllowed = adminVerified === true &&
    opts.adminVoiceDeliveryAllowed === true &&
    opts.adminVoiceRuntimeApproval === true &&
    (opts.adminVoiceVerified === true || opts.adminVoiceTokenVerified === true ||
      hasOptionAdminVoiceProof(opts.authorization || {}) || hasOptionAdminVoiceProof(opts.output || {}));
  const bridge = opts.bridge || loadMarionBridge();
  // Bind the private session to the authenticated middleware principal, not a
  // separately editable options.sessionId. This does not authenticate a request:
  // gatewayVerifiedPrincipal above is the sole admission decision.
  const trustedPrincipal = opts.serverVerifiedAuth;
  const trustedSessionId = safeText(trustedPrincipal && trustedPrincipal.sessionId || '');
  // Establish a fresh server-owned turn identifier when middleware has not
  // supplied one. Never borrow turn/session identifiers from the request body.
  const principalTurnDescriptor = Object.getOwnPropertyDescriptor(trustedPrincipal, 'turnId');
  const principalTurnId = principalTurnDescriptor && typeof principalTurnDescriptor.value === 'string'
    ? safeText(principalTurnDescriptor.value) : '';
  const trustedTurnId = principalTurnId || randomUUID();
  // This flag follows the verified middleware principal, not an unrelated
  // optional opts.sessionVerified or opts.authorization.sessionVerified hint.
  const trustedSessionVerified = true;
  // Partition identity is derived from the verified session, never a caller hint.
  const trustedPartition = 'private:admin:' + trustedSessionId;

  // Strip all client-supplied authority, evidence, signatures and credentials.
  // The server's validated options are the only source of admin authority.
  const untrustedPayload = Object.assign({}, payload);
  for (const key of [
    'finalEnvelope', 'final', 'marionFinal', 'canEmit', 'signature',
    'marionFinalSignature', 'finalSignature', 'replySignature',
    'currentTurnBound', 'semanticAuthority', 'completionStatus',
    'adaptiveTrustVerification', 'freshMarionFinal', 'singleFinalAuthority',
    'neonModelAdvisory', 'marionNeonAdvisory', 'neonAdvisoryUntrusted',
    '__marionNeonPrivateTicket', 'session', 'meta', 'diagnostics',
    'authorization', 'auth', 'headers', 'token', 'adminToken', 'runtimeToken',
    'serverVerifiedAuth', 'req', 'request', 'voiceDecisionDiagnostic', 'privateRuntimeContext',
    'partitionKey', 'memoryPartition', 'sessionId', 'turnId'
  ]) delete untrustedPayload[key];
  const bridgePayload = Object.assign({}, untrustedPayload, {
    text,
    message: text,
    query: text,
    inputChannel: 'text',
    source: 'marion-admin-interface',
    publicAgent: 'Marion',
    authority: 'Marion',
    directMarionAdminInterface: true,
    marionAdminConversation: true,
    adminInterfaceScope: 'marion_admin_conversation',
    privateTextDelivery: true,
    privateDelivery: true,
    privateVoiceDelivery: adminVoiceAllowed,
    authenticatedOperator: true,
    adminVerified: true,
    verified: true,
    serverSideAdminAuth: true,
    trustedServerAuth: true,
    sessionVerified: trustedSessionVerified,
    operatorPersonalization: true,
    allowPersonalName: true,
    allowOperatorMemory: true,
    sessionId: trustedSessionId,
    turnId: trustedTurnId,
    partitionKey: trustedPartition,
    memoryPartition: trustedPartition,
    privateRuntimeContext: opts.privateRuntimeContext && typeof opts.privateRuntimeContext === 'object'
      ? opts.privateRuntimeContext
      : {},
    deliveryChannel: adminVoiceAllowed ? 'marion_admin_private_voice' : 'marion_admin_interface',
    adminOnlyTextDelivery: true,
    adminOnlyVoiceDelivery: true,
    adminVoiceDeliveryAllowed: adminVoiceAllowed,
    adminVoiceRuntimeApproval: adminVoiceAllowed,
    serverSideAdminAuth: true,
    trustedServerAuth: true,
    authenticatedOperator: true,
    sessionVerified: trustedSessionVerified,
    partitionKey: trustedPartition,
    memoryPartition: trustedPartition,
    publicUsersCanAddressMarion: false,
    voice: Object.assign({}, {
      active: adminVoiceAllowed,
      inputChannel: 'text',
      source: 'text',
      textConsoleVoiceBypass: !adminVoiceAllowed,
      audioStored: false,
      noRawAudioStored: true,
      privateVoiceDelivery: adminVoiceAllowed,
      adminVoiceDeliveryAllowed: adminVoiceAllowed,
      adminVoiceRuntimeApproval: adminVoiceAllowed,
      speakAllowed: adminVoiceAllowed,
      voiceMode: adminVoiceAllowed ? 'voice' : 'silent',
      speechSyncEnabled: adminVoiceAllowed
    })
  });
  [
    'auth', 'authorization', 'token', 'adminToken', 'runtimeToken', 'headers',
    'authenticatedOperator', 'adminVerified', 'verified', 'serverSideAdminAuth',
    'trustedServerAuth', 'sessionVerified', 'operatorPersonalization', 'allowPersonalName',
    'allowOperatorMemory', 'privateRuntimeContext', 'partitionKey', 'memoryPartition'
  ].forEach((key) => { delete bridgePayload[key]; });
  Object.assign(bridgePayload, {
    authenticatedOperator: true,
    adminVerified: true,
    verified: true,
    serverSideAdminAuth: true,
    trustedServerAuth: true,
    sessionVerified: trustedSessionVerified,
    operatorPersonalization: true,
    allowPersonalName: true,
    allowOperatorMemory: true,
    privateRuntimeContext: opts.privateRuntimeContext && typeof opts.privateRuntimeContext === 'object'
      ? opts.privateRuntimeContext
      : {},
    partitionKey: trustedPartition,
    memoryPartition: trustedPartition,
    sessionId: trustedSessionId,
    turnId: trustedTurnId
  });

  // Never give arbitrary caller context control of the private Bridge.
  const bridgeContext = Object.assign({}, {
    inputChannel: 'text',
    source: 'marion-admin-interface',
    publicAgent: 'Marion',
    authority: 'Marion',
    directMarionAdminInterface: true,
    marionAdminConversation: true,
    adminInterfaceScope: 'marion_admin_conversation',
    privateTextDelivery: true,
    privateDelivery: true,
    privateVoiceDelivery: adminVoiceAllowed,
    deliveryChannel: adminVoiceAllowed ? 'marion_admin_private_voice' : 'marion_admin_interface',
    adminOnlyTextDelivery: true,
    adminOnlyVoiceDelivery: true,
    adminVoiceDeliveryAllowed: adminVoiceAllowed,
    adminVoiceRuntimeApproval: adminVoiceAllowed,
    adminVerified,
    verified: adminVerified,
    serverSideAdminAuth: adminVerified,
    trustedServerAuth: adminVerified,
    authenticatedOperator: adminVerified,
    sessionVerified: trustedSessionVerified,
    sessionId: trustedSessionId,
    turnId: trustedTurnId,
    partitionKey: trustedPartition,
    memoryPartition: trustedPartition,
    privateRuntimeContext: opts.privateRuntimeContext && typeof opts.privateRuntimeContext === 'object'
      ? opts.privateRuntimeContext : {},
    adminVoiceVerified: adminVoiceAllowed,
    adminVoiceDeliveryAllowed: adminVoiceAllowed,
    publicUsersCanAddressMarion: false,
    voice: {
      active: adminVoiceAllowed,
      inputChannel: 'text',
      source: 'text',
      textConsoleVoiceBypass: !adminVoiceAllowed,
      audioStored: false,
      noRawAudioStored: true,
      adminVoiceDeliveryAllowed: adminVoiceAllowed,
      speakAllowed: adminVoiceAllowed,
      voiceMode: adminVoiceAllowed ? 'voice' : 'silent',
      speechSyncEnabled: adminVoiceAllowed
    }
  });
  ['auth', 'authorization', 'token', 'adminToken', 'runtimeToken', 'headers'].forEach((key) => {
    delete bridgeContext[key];
  });

  try {
    const response = await callAdminTextBridge(bridge, bridgePayload, bridgeContext);
    // On the canonical signed path, do not accept a final belonging to a
    // different turn. Legacy fixtures without a canonical signature are still
    // evaluated by the existing certification contract, not promoted here.
    const raw = response && typeof response === 'object' ? response : {};
    const fe = raw.finalEnvelope && typeof raw.finalEnvelope === 'object' ? raw.finalEnvelope : {};
    const canonicalSignature = typeof fe.marionFinalSignature === 'string' &&
      fe.marionFinalSignature.startsWith('MARION::FINAL::CHATENGINE_COORDINATOR_ONLY_ACTIVE_2026_04_24::');
    if (canonicalSignature && (fe.sessionId !== trustedSessionId || (raw.sessionId !== undefined && raw.sessionId !== trustedSessionId))) {
      return rejectedMarionTextResponse('MARION_FINAL_SESSION_MISMATCH');
    }
    if (canonicalSignature && (safeText(fe.meta && fe.meta.turnId || fe.turnId) !== trustedTurnId ||
        (raw.meta && raw.meta.turnId && safeText(raw.meta.turnId) !== trustedTurnId))) {
      return rejectedMarionTextResponse('MARION_FINAL_TURN_MISMATCH');
    }
    return normalizeAdminTextBridgeResponse(response, bridgePayload, adminVerified);
  } catch (_) {
    return rejectedMarionTextResponse('MARION_TEXT_BRIDGE_FAILED');
  }
}

async function handleLingoSentinelPrivateVoiceDelivery(input, options) {
  const opts = options && typeof options === 'object' ? options : {};
  const adminVerified =
    opts.adminVerified === true ||
    opts.adminVoiceVerified === true ||
    opts.adminVoiceTokenVerified === true ||
    hasOptionAdminVoiceProof(opts.authorization || {}) ||
    hasOptionAdminVoiceProof(opts.output || {});

  const payload = input && typeof input === 'object' ? input : { transcript: String(input || '') };
  const transcript = payload.transcript || payload.text || payload.message || payload.query || payload.input || '';

  const result = await module.exports.handleVoiceTranscript(Object.assign({}, payload, {
    transcript,
    inputChannel: 'voice',
    source: 'lingosentinel-private-admin-voice',
    publicAgent: 'Nyx',
    authority: 'Marion',
    privateDelivery: true,
    privateVoiceDelivery: true,
    deliveryChannel: 'lingosentinel_private_voice',
    adminOnlyVoiceDelivery: true
  }), Object.assign({}, opts, {
    serverSideAdminVoiceAuth: adminVerified,
    trustedServerAuth: adminVerified,
    authorization: Object.assign({}, opts.authorization || {}, {
      adminOnlyVoiceDelivery: true,
      allowConversationalWhenUnknown: false,
      trustSpeakerHint: adminVerified,
      serverSideAdminVoiceAuth: adminVerified,
      trustedServerAuth: adminVerified,
      adminVoiceVerified: adminVerified,
      adminVoiceTokenVerified: adminVerified,
      adminVoiceDeliveryAllowed: adminVerified
    }),
    output: Object.assign({}, opts.output || {}, {
      adminOnlyVoiceDelivery: true,
      adminVoiceVerified: adminVerified,
      adminVoiceTokenVerified: adminVerified,
      adminVoiceDeliveryAllowed: adminVerified,
      forceSilent: !adminVerified
    }),
    context: Object.assign({}, opts.context || {}, {
      inputChannel: 'voice',
      source: 'lingosentinel-private-admin-voice',
      publicAgent: 'Nyx',
      authority: 'Marion',
      privateDelivery: true,
      privateVoiceDelivery: true,
      deliveryChannel: 'lingosentinel_private_voice',
      adminOnlyVoiceDelivery: true,
      adminVoiceVerified: adminVerified,
      adminVoiceDeliveryAllowed: adminVerified
    })
  }));

  return Object.assign({}, result, {
    route: '/api/lingosentinel/private/marion/voice',
    source: 'lingosentinel-private-admin-voice',
    publicAgent: 'Nyx',
    authority: 'Marion',
    privateDelivery: adminVerified && result.ok !== false,
    privateVoiceDelivery: true,
    deliveryChannel: 'lingosentinel_private_voice',
    transcriptOnly: true,
    noRawAudioStored: true,
    audioStored: false,
    adminVoiceDeliveryAllowed: adminVerified && result.voice && result.voice.adminVoiceDeliveryAllowed === true
  });
}

module.exports = {
  VERSION,
  handleVoiceTranscript,
  handleMarionAdminConversation,
  handleLingoSentinelPrivateVoiceDelivery,
  makeNyxBoundaryResponse,
  isProtectedVoiceStatusIntent,
  isDirectMarionAdminInterface,
  resolveVoicePublicAgent,
  buildProtectedVoiceStatusReply,
  firstReplyText,
  loadMarionBridge,
  hasOptionAdminVoiceProof,
  hasOptionRemoteTrustedUserProof,
  isAdminVoiceDeliveryAllowed,
  voiceDeliveryStabilizer,
  speechSyncEnvelopeMod,
  speakerIdentityMod,
  challengeVerifierMod,
  continuityWindowMod,
  voiceParityHardlockMod,
  voiceAuthorityDependenciesReady,
  voiceAuthorityRuntimeUnavailableResponse,
  inspectMarionFinalCertification: function(packet) {
    const result = marionFinalCertificationInspection(packet);
    return { ok: result.ok, reason: result.reason, contract: result.contract };
  }
};


// PRIORITY_9F_R3_ALT_PROMPT_ECHO_SUPPRESSION_VOICE_GATEWAY_PATCH_START
const PRIORITY_9F_R3_VOICE_GATEWAY_ALT_PROMPT_ECHO_SUPPRESSION_VERSION='nyx.marion.voiceGateway.priority9fR3.altPromptEchoSuppression/1.0';
function priority9FR3VoiceNormalize(value){return safeText(value).toLowerCase().replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^a-z0-9]+/g,' ').replace(/\s+/g,' ').trim();}
function priority9FR3VoiceLayeredPrompt(value){const t=priority9FR3VoiceNormalize(value);return /\b(priority\s*9f|9f\s*r3|alt runtime|prompt echo|deep conversational stack|layered conversational|conversational stack|surface request|underlying intent|deeper intent|deeper task|operational risk|execution mode|next action|marion conversational architecture)\b/i.test(t)||(/\b(disjointed|deeper|layered|context|looping|loop|recovery|preserve|avoid|where to go next|understand)\b/i.test(t)&&/\b(marion|conversation|conversational|intent|context|preserve|avoid|loop|looping|where to go next|next|understand|deeper task)\b/i.test(t));}
function priority9FR3VoicePromptEcho(reply,prompt){const r=priority9FR3VoiceNormalize(reply),p=priority9FR3VoiceNormalize(prompt);if(!r||!p)return false;if(r===p)return true;if(p.length>36&&(r.indexOf(p)>=0||p.indexOf(r)>=0))return true;return false;}
function priority9FR3VoiceReply(){return 'I’m reading this as Priority 9F-R3: ALT runtime prompt-echo suppression. The surface request is to stabilize Marion’s layered conversational behavior; the deeper intent is to preserve context, avoid looping, and turn disjointed input into a clear next move. The active lane is Marion conversational architecture. The main risk is the ALT/admin handler returning the raw prompt instead of the composed answer, so the response mode must stay layered: identify the surface request, deeper intent, risk, execution mode, and next action. Next move: keep 9F dominant across ALT, bridge, final envelope, and last-mile render, then rerun the live layered prompt.';}
function priority9FR3VoiceAttach(packet,reply){const out=packet&&typeof packet==='object'?packet:{};const proof=certifiedMarionFinal(out);if(!proof||safeText(reply)!==proof.reply)return out;return attachAdminVisibleReplyAliases(proof.packet,proof.reply);}
const __priority9FR3VoiceOriginalNormalizeAdminTextBridgeResponse=normalizeAdminTextBridgeResponse;
normalizeAdminTextBridgeResponse=function priority9FR3NormalizeAdminTextBridgeResponse(response,payload,adminVerified){return __priority9FR3VoiceOriginalNormalizeAdminTextBridgeResponse(response,payload,adminVerified);};
const __priority9FR3VoiceOriginalHandleMarionAdminConversation=handleMarionAdminConversation;
handleMarionAdminConversation=async function priority9FR3HandleMarionAdminConversation(input,options){return __priority9FR3VoiceOriginalHandleMarionAdminConversation(input,options);};
module.exports.PRIORITY_9F_R3_VOICE_GATEWAY_ALT_PROMPT_ECHO_SUPPRESSION_VERSION=PRIORITY_9F_R3_VOICE_GATEWAY_ALT_PROMPT_ECHO_SUPPRESSION_VERSION;module.exports.handleMarionAdminConversation=handleMarionAdminConversation;
// PRIORITY_9F_R3_ALT_PROMPT_ECHO_SUPPRESSION_VOICE_GATEWAY_PATCH_END


// MARION_PERSONALITY_PRIORITY_R2_VOICE_GATEWAY_START
// Continues Marion's personality layer into the private text/voice lane while
// preventing general admin verification from becoming voice-delivery proof.
const MARION_PERSONALITY_PRIORITY_R2_VOICE_GATEWAY_VERSION = 'nyx.marion.personalityPriorityR2.voiceGateway/1.0';
function marionPersonalityR2VoiceText(value) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
}
function marionPersonalityR2VoicePromptFrom(value) {
  const src = value && typeof value === 'object' ? value : { text: String(value || '') };
  const payload = src.payload && typeof src.payload === 'object' ? src.payload : {};
  return marionPersonalityR2VoiceText(src.transcript || src.text || src.message || src.query || src.input || src.prompt || payload.transcript || payload.text || payload.message || payload.prompt || '');
}
function marionPersonalityR2VoiceGreetingKind(prompt) {
  const text = marionPersonalityR2VoiceText(prompt).toLowerCase().replace(/[.!?]+$/g, '').trim();
  if (/^(good\s+morning|morning)(?:\s+(?:marion|mac))?$/.test(text)) return 'morning';
  if (/^(good\s+afternoon|afternoon)(?:\s+(?:marion|mac))?$/.test(text)) return 'afternoon';
  if (/^(good\s+evening|evening)(?:\s+(?:marion|mac))?$/.test(text)) return 'evening';
  if (/^(hello|hi|hey|hiya)(?:\s+(?:marion|mac))?$/.test(text)) return 'hello';
  return '';
}
function marionPersonalityR2VoiceGreetingReply(prompt) {
  const kind = marionPersonalityR2VoiceGreetingKind(prompt);
  if (!kind) return '';
  const opener = kind === 'morning' ? 'Good morning, Mac.' : kind === 'afternoon' ? 'Good afternoon, Mac.' : kind === 'evening' ? 'Good evening, Mac.' : 'Hello, Mac.';
  return `${opener} I’m here with you. Marion is staying private to you, carrying the thread, and keeping the tone professional, protective, and human. What should we tighten next?`;
}
function marionPersonalityR2StrictAdminVoiceProof(input, options) {
  const opts = options && typeof options === 'object' ? options : {};
  const output = opts.output && typeof opts.output === 'object' ? opts.output : {};
  const authorization = opts.authorization && typeof opts.authorization === 'object' ? opts.authorization : {};
  const context = opts.context && typeof opts.context === 'object' ? opts.context : {};
  const approval = opts.adminVoiceRuntimeApproval === true || output.adminVoiceRuntimeApproval === true || authorization.adminVoiceRuntimeApproval === true;
  const delivery = opts.adminVoiceDeliveryAllowed === true || output.adminVoiceDeliveryAllowed === true || authorization.adminVoiceDeliveryAllowed === true;
  const verified = opts.adminVoiceVerified === true || opts.adminVoiceTokenVerified === true ||
    output.adminVoiceVerified === true || output.adminVoiceTokenVerified === true ||
    authorization.adminVoiceVerified === true || authorization.adminVoiceTokenVerified === true ||
    authorization.serverSideAdminVoiceAuth === true || context.adminVoiceVerified === true || context.adminVoiceTokenVerified === true;
  return approval && delivery && verified;
}
function marionPersonalityR2VoiceDiagnosticAllowed(prompt) {
  return /\b(diagnostic mode|debug mode|explain the priority|show the priority|what priority|priority\s+[0-9a-z]|trace|runtime diagnostic)\b/i.test(marionPersonalityR2VoiceText(prompt));
}
function marionPersonalityR2VoiceSanitize(reply, prompt) {
  let text = marionPersonalityR2VoiceText(reply);
  if (!text) return '';
  if (!marionPersonalityR2VoiceDiagnosticAllowed(prompt)) {
    text = text
      .replace(/[^.?!]*(?:Priority\s*9[A-Z0-9-]*|mission thread|pressure prompt|runtime handler|routeKind|speechHints|presenceProfile|replyAuthority|sessionPatch|finalEnvelope|state spine|progression shaping|diagnostic packet|MARION::FINAL::|CHATENGINE_COORDINATOR_ONLY_ACTIVE_\d{4}_\d{2}_\d{2})[^.?!]*[.?!]?/gi, ' ')
      .replace(/\b(?:9I|9J|9H)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
  text = text
    .replace(/\bLet me assist you with that\b/gi, 'Let me take a look at this for you')
    .replace(/\bHow may I assist you\??\b/gi, 'What should we handle next?')
    .replace(/\bI am here to assist\b/gi, 'I’m here with you')
    .replace(/\butilize\b/gi, 'use')
    .replace(/\bfacilitate\b/gi, 'help')
    .replace(/\bin order to\b/gi, 'to')
    .replace(/\s+/g, ' ')
    .trim();
  const qCount = (text.match(/\?/g) || []).length;
  if (qCount > 1) {
    let seen = false;
    text = text.split(/(?<=[?])\s+/).map((part) => {
      if (!part.includes('?')) return part;
      if (!seen) { seen = true; return part; }
      return part.replace(/\?/g, '.');
    }).join(' ').replace(/\s+/g, ' ').trim();
  }
  return text;
}
function marionPersonalityR2VoiceApply(packet, prompt, input, options) {
  const out = packet && typeof packet === 'object' ? packet : {};
  const proof = certifiedMarionFinal(out);
  if (!proof) return out;

  // This layer may project voice-delivery metadata, but it cannot rewrite a
  // signed Marion reply or manufacture a final envelope after the bridge.
  const reply = proof.reply;
  const strictVoiceAllowed = marionPersonalityR2StrictAdminVoiceProof(input, options) === true &&
    out.voice && out.voice.speakAllowed === true && out.voice.adminVoiceDeliveryAllowed === true;
  const voice = out.voice && typeof out.voice === 'object' ? out.voice : {};
  out.voice = Object.assign({}, voice, {
    adminOnlyVoiceDelivery: true,
    adminVoiceDeliveryAllowed: strictVoiceAllowed,
    adminVoiceRuntimeApproval: strictVoiceAllowed,
    speakAllowed: strictVoiceAllowed && Boolean(reply),
    voiceMode: strictVoiceAllowed && reply ? 'voice' : 'silent',
    rawVoiceMode: strictVoiceAllowed && reply ? 'voice' : 'silent',
    projectedVoiceMode: strictVoiceAllowed && reply ? 'voice' : 'silent',
    spokenText: strictVoiceAllowed ? reply : '',
    speechText: strictVoiceAllowed ? reply : '',
    privateVoiceDelivery: strictVoiceAllowed,
    deliveryChannel: strictVoiceAllowed ? 'marion_admin_private_voice' : 'marion_admin_interface',
    audioStored: false,
    rawAudioStored: false,
    noRawAudioStored: true,
    speechSyncEnabled: strictVoiceAllowed && Boolean(reply)
  });
  out.privateVoiceDelivery = strictVoiceAllowed;
  out.adminVoiceDeliveryAllowed = strictVoiceAllowed;
  out.deliveryChannel = strictVoiceAllowed ? 'marion_admin_private_voice' : 'marion_admin_interface';
  out.personalityPriorityR2 = {
    version: MARION_PERSONALITY_PRIORITY_R2_VOICE_GATEWAY_VERSION,
    persona: 'professional_protective_mac_facing',
    macOnly: true,
    oneQuestionPerTurn: true,
    strictVoiceProofRequired: true
  };
  out.meta = Object.assign({}, out.meta && typeof out.meta === 'object' ? out.meta : {}, {
    personalityPriorityR2: true,
    personalityPriorityR2Version: MARION_PERSONALITY_PRIORITY_R2_VOICE_GATEWAY_VERSION,
    marionRecipient: 'Mac',
    publicUsersCanAddressMarion: false,
    strictVoiceProofRequired: true,
    adminVoiceDeliveryAllowed: strictVoiceAllowed,
    noUserFacingDiagnostics: true
  });
  return out;
}

try {
  if (typeof buildAdminTextDeterministicReply === 'function' && !buildAdminTextDeterministicReply.__marionPersonalityPriorityR2Patched) {
    const __marionPersonalityR2OriginalBuildAdminTextDeterministicReply = buildAdminTextDeterministicReply;
    buildAdminTextDeterministicReply = function marionPersonalityPriorityR2BuildAdminTextDeterministicReply(prompt) {
      return marionPersonalityR2VoiceGreetingReply(prompt) || __marionPersonalityR2OriginalBuildAdminTextDeterministicReply(prompt);
    };
    buildAdminTextDeterministicReply.__marionPersonalityPriorityR2Patched = true;
  }
  const __marionPersonalityR2OriginalHandleMarionAdminConversation = module.exports.handleMarionAdminConversation || handleMarionAdminConversation;
  handleMarionAdminConversation = async function marionPersonalityPriorityR2HandleMarionAdminConversation(input, options) {
    const prompt = marionPersonalityR2VoicePromptFrom(input);
    const result = await __marionPersonalityR2OriginalHandleMarionAdminConversation(input, options);
    return marionPersonalityR2VoiceApply(result, prompt, input, options);
  };
  module.exports.handleMarionAdminConversation = handleMarionAdminConversation;
  module.exports.MARION_PERSONALITY_PRIORITY_R2_VOICE_GATEWAY_VERSION = MARION_PERSONALITY_PRIORITY_R2_VOICE_GATEWAY_VERSION;
  module.exports.marionPersonalityR2StrictAdminVoiceProof = marionPersonalityR2StrictAdminVoiceProof;
} catch (_) {}
// MARION_PERSONALITY_PRIORITY_R2_VOICE_GATEWAY_END

/* R18B_SECURITY_PROTECTIVE_LAYER_HARDENING_START */
(function(){try{
  const V="nyx.marion.r18b.securityProtectiveLayer/1.0";
  const SECRET_KEY=/(token|secret|password|apikey|api_key|authorization|cookie|sessiontoken|runtimeToken|masterToken|credential|private[_-]?key)/i;
  const SECRET_TEXT=/(bearer\s+)[a-z0-9._~+/-]+=*|((?:token|secret|password|api[_-]?key|session[_-]?token|runtime[_-]?token|master[_-]?token|authorization)\s*[:=]\s*)[^\s,"'}]+/gi;
  function O(v){return !!v&&typeof v==="object"&&!Array.isArray(v)}
  function T(v,m){let s=String(v==null?"":v).replace(/[\u0000-\u001f\u007f]/g," ").replace(SECRET_TEXT,function(_,a,b){return (a||b||"")+"[REDACTED]"}).replace(/\s+/g," ").trim();m=Number(m)||1600;return s.length>m?s.slice(0,m-1).trim()+"…":s}
  function R(v,seen){if(v==null)return v;if(typeof v==="string")return T(v,4000);if(typeof v==="number"||typeof v==="boolean")return v;if(typeof v!=="object")return T(v,4000);seen=seen||new WeakSet();if(seen.has(v))return"[Circular]";seen.add(v);if(Array.isArray(v))return v.slice(0,80).map(x=>R(x,seen));const out={};Object.keys(v).forEach(k=>{out[k]=SECRET_KEY.test(k)?"[REDACTED]":R(v[k],seen)});return out}
  function txt(x){if(typeof x==="string")return x;if(!O(x))return"";return [x.command,x.intent,x.action,x.type,x.text,x.message,x.prompt,x.input,O(x.payload)&&x.payload.text,O(x.command)&&x.command.text].map(v=>T(v,500)).filter(Boolean).join(" ")}
  function sensitive(x){return /\b(approve|deny|emergency|escalat|delete|deploy|publish|send|payment|transfer|registry|role|owner|admin|voice delivery|private voice|runtime|disable|shutdown|kill switch|credential|token|secret)\b/i.test(txt(x))}
  function verified(ctx){ctx=O(ctx)?ctx:{};return ctx.adminVerified===true||ctx.mfaVerified===true||ctx.trustedServerAuth===true||ctx.serverSideAdminAuth===true||ctx.serverSideAdminVoiceAuth===true||ctx.ownerVerified===true}
  function boundary(input,context){const s=sensitive(input);const ok=gatewayVerifiedPrincipal(context,["owner","admin","administrator"])&&verified(context);return {version:V,active:s||ok,macScoped:true,leastPrivilege:true,identityIsAuthority:false,voiceIdentityIsAuthority:false,challengeIsAuthority:false,continuityIsAuthority:false,authorityStillRequiresRBAC:true,explicitConfirmationRequired:s,noCovertMonitoring:true,noAutonomousEnforcement:true,noPunitiveAction:true,secretsRedacted:true,traceableAudit:true,adminSessionServerVerified:ok,approvalRequired:s&&!ok,reason:s&&!ok?"sensitive_action_requires_server_verified_admin_context":"protective_boundary_recorded"}}
  function apply(packet,input,context){if(!O(packet))return packet;const b=boundary(input||packet,context||{});packet.securityProtectiveLayer=Object.assign({},O(packet.securityProtectiveLayer)?packet.securityProtectiveLayer:{},b);packet.protectiveProtocol=Object.assign({},O(packet.protectiveProtocol)?packet.protectiveProtocol:{},{r18bSecurityProtectiveLayer:true,macScoped:true,leastPrivilege:true,explicitConfirmationRequired:b.explicitConfirmationRequired});packet.meta=Object.assign({},O(packet.meta)?packet.meta:{},{r18bSecurityProtectiveLayer:true,macScopedSecurityBoundary:true,secretsRedacted:true,noUserFacingDiagnostics:true});if(b.approvalRequired){packet.approvalRequired=true;packet.riskLevel=packet.riskLevel==="critical"?"critical":"high";}
    // A certified private-text final must not be string-transformed after its
    // reply hash/signature have been checked. The security metadata above is
    // independent of the authoritative reply; preserve the packet byte-for-byte
    // in its response fields and keep redaction for all other surfaces.
    if(packet.inputChannel==="text" && packet.adminOnlyTextDelivery===true &&
       typeof certifiedMarionFinal==="function" && certifiedMarionFinal(packet))return packet;
    return R(packet)}
  function GP(args){args=Array.prototype.slice.call(args||[]);for(const a of args){if(typeof a==="string"&&a.trim())return {input:a,context:{}};if(O(a))return {input:a,context:O(args[1])?args[1]:{}}}return {input:{},context:{}}}
  function W(fn){if(typeof fn!=="function"||fn.__r18bSecurityProtectiveLayer)return fn;const w=function(){const g=GP(arguments);const r=fn.apply(this,arguments);return r&&typeof r.then==="function"?r.then(v=>apply(v,g.input,g.context)):apply(r,g.input,g.context)};Object.defineProperty(w,"__r18bSecurityProtectiveLayer",{value:true});return w}
  if(typeof MarionAdminConsoleGateway!=="undefined"&&MarionAdminConsoleGateway&&MarionAdminConsoleGateway.prototype&&!MarionAdminConsoleGateway.prototype.__r18bSecurityProtectiveLayer){
    const oldAuth=MarionAdminConsoleGateway.prototype.authorizeSession;
    if(typeof oldAuth==="function")MarionAdminConsoleGateway.prototype.authorizeSession=async function(request,context){context=O(context)?context:{};if(verified(context))return{allowed:true,reason:"r18b_server_verified_admin_context"};const hasProvider=this&&this.authProvider&&typeof this.authProvider.verify==="function";const res=await oldAuth.call(this,request,context);if(res&&res.allowed===true&&!hasProvider)return{allowed:false,reason:"r18b_rejected_bare_session_admin_claim_requires_outer_verification"};return res};
    ["handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","processCommand","executeRuntimeCommand","executeCommand","safeResponse","handleStatus"].forEach(n=>{if(typeof MarionAdminConsoleGateway.prototype[n]==="function")MarionAdminConsoleGateway.prototype[n]=W(MarionAdminConsoleGateway.prototype[n])});
    MarionAdminConsoleGateway.prototype.__r18bSecurityProtectiveLayer=true;
  }
  if(typeof module!=="undefined"&&module.exports&&typeof module.exports==="object"){
    ["logGuardianEvent","routeGuardianMessage","handleVoiceTranscript","handleMarionAdminConversation","handleLingoSentinelPrivateVoiceDelivery","createVoiceInputEnvelope","resolveVoiceSpeakerIdentity","applyVoiceSpeakerIdentityEnvelope","evaluateRechallengePolicy","requireFreshChallengeForOpen","issueChallenge","checkChallenge","evaluateChallengeEvidence","handleCommand","dispatchCommand","routeCommand","command","handleAdminCommand","processCommand","executeRuntimeCommand","executeCommand","safeResponse"].forEach(n=>{if(typeof module.exports[n]==="function")module.exports[n]=W(module.exports[n])});
    module.exports.MARION_SECURITY_PROTECTIVE_LAYER_VERSION=V;
    module.exports.buildSecurityProtectiveBoundary=boundary;
    module.exports.applySecurityProtectiveLayer=apply;
    module.exports.redactSecurityProtectivePayload=R;
  }
}catch(_){}})();
/* R18B_SECURITY_PROTECTIVE_LAYER_HARDENING_END */


/* PHASE3D_VOICE_TEXT_PARITY_IDENTITY_DRIFT_HARDLOCK_START */
(function(){try{
  const V="nyx.marion.phase3d.voiceTextParityIdentityDrift.runtimeWrapper/1.0";
  let lock=null;try{lock=require("./voiceTextParityIdentityDriftHardlock.js");}catch(_e){try{lock=require("../Data/marion/runtime/voiceTextParityIdentityDriftHardlock.js");}catch(_e2){lock=null;}}
  if(!lock||!lock.projectResult||typeof module==="undefined"||!module.exports)return;
  function ctx(value,args){args=Array.prototype.slice.call(args||[]);return Object.assign({},(args[0]&&typeof args[0]==="object"?args[0]:{}),{payload:value,body:args[0],options:args[1],headers:(args[0]&&args[0].headers)||(args[1]&&args[1].headers)||{},route:(args[0]&&args[0].route)||(args[0]&&args[0].path)||""});}
  function project(value,args){try{return lock.projectResult(value,ctx(value,args));}catch(_e){return value;}}
  function wrap(fn,name){if(typeof fn!=="function"||fn.__phase3dVoiceTextParity)return fn;const w=function(){const args=arguments;const r=fn.apply(this,args);if(r&&typeof r.then==="function")return r.then(v=>project(v,args));return project(r,args);};try{Object.keys(fn).forEach(k=>{w[k]=fn[k];});}catch(_e){}try{Object.defineProperty(w,"name",{value:fn.name||name||"phase3dVoiceTextParityWrapped"});}catch(_e){}w.__phase3dVoiceTextParity=true;return w;}
  if(typeof module.exports==="function")module.exports=wrap(module.exports,"default");
  const obj=module.exports&&typeof module.exports==="object"?module.exports:null;
  if(obj){["processWithMarion","route","maybeResolve","ask","handle","handleMessage","handleVoiceTranscript","handleVoiceInput","default","composeMarionResponse","compose","buildReply","run","handler","createMarionFinalEnvelope","finalize","buildFinalEnvelope","toFinalEnvelope","normalizeFinalEnvelope","handleMarionAdminTextRuntime","invokeMarionAdminTextRuntime","handleTextRuntime","handleAdminConversation","safeResponse","buildResponse","createResponse","finalizeTurn"].forEach(n=>{if(typeof obj[n]==="function")obj[n]=wrap(obj[n],n);});obj.PHASE3D_VOICE_TEXT_PARITY_IDENTITY_DRIFT_HARDLOCK_VERSION=V;obj.phase3dVoiceTextParityProject=lock.projectResult;obj.phase3dVoiceTextParityCompare=lock.compareVoiceTextParity;}
}catch(_){}})();
/* PHASE3D_VOICE_TEXT_PARITY_IDENTITY_DRIFT_HARDLOCK_END */

/* MARION_SELF_LEARNING_ADMIN_CAPTURE_V1_START
 * Self-learning capture is private, opt-in, metadata-only, and runs after the
 * Gateway has returned its normalized Marion final. It never reads input text.
 */
(function marionSelfLearningAdminCaptureV1() {
  "use strict";
  const api = module.exports && typeof module.exports === "object" ? module.exports : null;
  if (!api || api.__marionSelfLearningAdminCaptureV1) return;
  let integration = null;
  try { integration = require("./learning/MarionLearningIntegration.js"); } catch (_) { integration = null; }
  // Registration is a required gateway contract. Capture remains optional.
  // Do not silently omit the hook when the capture integration cannot load.
  const registerMarionLearningRuntime = function registerMarionLearningRuntime(runtime) {
    if (!integration || typeof integration.registerRuntime !== "function") {
      throw new Error("learning_integration_registration_unavailable");
    }
    return integration.registerRuntime(runtime);
  };
  api.registerMarionLearningRuntime = registerMarionLearningRuntime;
  api.getMarionLearningRuntime = function getMarionLearningRuntime() {
    return integration && typeof integration.getRuntime === "function" ? integration.getRuntime() : null;
  };
  api.getMarionLearningIntegrationStatus = function getMarionLearningIntegrationStatus() {
    if (!integration || typeof integration.status !== "function") {
      return { ready: false, reason: "learning_integration_unavailable" };
    }
    return integration.status();
  };
  if (!integration) return;
  let composer = null;
  function acceptedFinal(result) {
    if (!composer) {
      try { composer = require("./composeMarionResponse.js"); } catch (_) { composer = null; }
    }
    if (composer && typeof composer.isAcceptedMarionLearningFinal === "function") return composer.isAcceptedMarionLearningFinal(result);
    return integration.isAcceptedMarionFinal(result);
  }
  function gatewayAdminVerified(options) {
    const opts = options && typeof options === "object" ? options : {};
    const context = opts.marionLearningContext && typeof opts.marionLearningContext === "object"
      ? opts.marionLearningContext : null;
    // A voice-delivery flag, role hint or request-supplied admin flag is NOT
    // proof that a learning signal originated in verified owner middleware.
    // This is intentionally stricter than authorization to deliver voice.
    return Boolean(context && opts.adminVerified === true &&
      opts.sessionVerified === true && opts.verifiedBy === "server_middleware" &&
      context.authenticated === true && context.ownerAuthenticated === true &&
      context.verifiedBy === "server_middleware" && context.role === "owner" &&
      context.learningConsent === true);
  }
  async function capture(result, options) {
    try {
      await integration.captureAcceptedAdminFinal({ result, options, gatewayAdminVerified: gatewayAdminVerified(options), finalValidator: acceptedFinal });
    } catch (_) {
      // Learning persistence failures must not alter or suppress Marion's reply.
    }
  }

  const original = api.handleMarionAdminConversation || handleMarionAdminConversation;
  if (typeof original !== "function" || original.__marionSelfLearningAdminCaptureV1) return;
  const wrapped = async function marionSelfLearningAdminCapture(input, options) {
    const args = arguments;
    const result = await original.apply(this, args);
    await capture(result, options);
    return result;
  };
  Object.keys(original).forEach(key => { try { wrapped[key] = original[key]; } catch (_) {} });
  wrapped.__marionSelfLearningAdminCaptureV1 = true;
  api.handleMarionAdminConversation = wrapped;
  api.MARION_SELF_LEARNING_ADMIN_CAPTURE_VERSION = "marion.selfLearning.adminCapture/1.0";
  api.__marionSelfLearningAdminCaptureV1 = true;
})();
/* MARION_SELF_LEARNING_ADMIN_CAPTURE_V1_END */

/* MARION_VERIFIED_GATEWAY_SCOPE_R1: internal authentication provenance, not client flags. */
(function(){
  const api=module.exports, previous=api.handleMarionAdminConversation;
  if(typeof previous!=="function")return;
  api.handleMarionAdminConversation=async function(input,options){
    const opts=options&&typeof options==='object'?options:{};
    const admitted=gatewayVerifiedPrincipal(opts,['owner','admin','administrator']) &&
      (opts.adminVerified===true||opts.adminVoiceVerified===true||opts.adminVoiceTokenVerified===true||
       opts.serverSideAdminVoiceAuth===true||opts.serverSideAdminAuth===true||opts.trustedServerAuth===true||
       hasOptionAdminVoiceProof(opts.authorization||{})||hasOptionAdminVoiceProof(opts.output||{}));
    if(!admitted)return previous.apply(this,arguments);
    const principal=opts.serverVerifiedAuth, desc=Object.getOwnPropertyDescriptor(principal,'turnId');
    const turnId=desc&&typeof desc.value==='string'&&desc.value?desc.value:randomUUID();
    const field=k=>Object.getOwnPropertyDescriptor(principal,k)?.value;
    const scopedPrincipal={verified:field('verified'),sessionVerified:field('sessionVerified'),verifiedBy:field('verifiedBy'),role:field('role'),sessionId:field('sessionId'),turnId};
    try {
      const lock=require('./privateOperatorBoundaryLock.js');
      return await lock.withVerifiedGatewayTurn(scopedPrincipal,turnId,()=>previous.call(this,input,{...opts,serverVerifiedAuth:scopedPrincipal}));
    } catch (_) {return rejectedMarionTextResponse('MARION_VERIFIED_SCOPE_UNAVAILABLE');}
  };
})();


// A denied public voice packet carries only fixed public metadata, never upstream text.
function phase2VoiceDenial(reason, authenticated=false) {
  const confirmation=authenticated && reason==='VOICE_COMMAND_CONFIRMATION_REQUIRED';
  const reply=confirmation?'Explicit confirmation is required before executing this action.':'';
  return {ok:false,final:false,marionFinal:false,canEmit:false,blocked:true,publicAgent:'Nyx',
    inputChannel:'voice',source:'voice',reply,text:reply,message:reply,spokenText:'',
    voice:{speakAllowed:false,spokenText:'',textToSynth:'',voiceMode:'silent',adminVoiceDeliveryAllowed:false},
    voiceEnvelope:{authorizationState:authenticated?'authorized':'blocked',audioStored:false,noRawAudioStored:true},
    requiresConfirmation:confirmation,reason};
}
async function phase2ScopedVoice(input,options,invoke) {
  const opts=options&&typeof options==='object'?options:{};
  if(!gatewayVerifiedPrincipal(opts,['owner','admin','administrator']) ||
      !(hasOptionAdminVoiceProof(opts)||hasOptionAdminVoiceProof(opts.authorization)||hasOptionAdminVoiceProof(opts.output))) {
    return phase2VoiceDenial('VOICE_AUTHORIZATION_REQUIRED');
  }
  const p=opts.serverVerifiedAuth;
  const turnId=Object.getOwnPropertyDescriptor(p,'turnId')?.value||randomUUID();
  const valid=(v,max)=>typeof v==='string'&&v.length<=max&&/^[a-zA-Z0-9_.:-]+$/.test(v);
  if(!valid(turnId,120)||!valid(p.sessionId,160))return phase2VoiceDenial('VOICE_BINDING_INVALID');
  const raw=input&&typeof input==='object'?input:{transcript:input};
  // Explicit public surface markers can only narrow authority, never grant it.
  const publicMarker=x=>x&&typeof x==='object'&&(x.publicSurfaceOnly===true||x.publicIdentityLock===true||String(x.audience||'').toLowerCase()==='public'||String(x.surfaceAgent||'').toLowerCase()==='nyx'||/(?:sandblast_channel_widget|cosmos-widget|nyx-widget|public_interface|webflow|sandblast\.channel)/i.test(String(x.source||'')));
  if(publicMarker(raw)||publicMarker(opts)||publicMarker(opts.context))return phase2VoiceDenial('VOICE_PUBLIC_SURFACE_DENIED');
  if((raw.sessionId && raw.sessionId!==p.sessionId)||(raw.turnId && raw.turnId!==turnId))return phase2VoiceDenial('VOICE_BINDING_CONFLICT');
  // Copy only voice data; server options remain separate from request data.
  const data={};for(const k of ['transcript','text','message','query','userQuery','input','locale','confidence','speakerHint','claimedSpeaker','speakerConfidence','detectedSpeakerId','speakerId','voiceMatchStatus','requestId']) {
    const v=Object.getOwnPropertyDescriptor(raw,k)?.value;if(typeof v==='string'||typeof v==='number')data[k]=v;
  }
  Object.assign(data,{sessionId:p.sessionId,turnId});
  const principal={verified:true,sessionVerified:true,verifiedBy:'server_middleware',role:p.role,sessionId:p.sessionId,turnId};
  const bound={role:p.role,sessionRole:p.role,sessionId:p.sessionId,sessionVerified:true,adminVoiceVerified:true,adminVoiceTokenVerified:true,serverSideAdminVoiceAuth:true};
  const next={...opts,...bound,authorization:{...opts.authorization,...bound},serverVerifiedAuth:principal};
  try {return await require('./privateOperatorBoundaryLock.js').withVerifiedGatewayTurn(principal,turnId,()=>invoke(data,next));}
  catch(_){return phase2VoiceDenial('VOICE_RUNTIME_UNAVAILABLE',true);}
}
async function handleVoiceTranscript(input, options) {
  return phase2ScopedVoice(input,options,handleVoiceTranscriptCore);
}

const phase2PreviousVoice=module.exports.handleVoiceTranscript;
module.exports.handleVoiceTranscript=async function(input,options){
  return phase2ScopedVoice(input,options,async(data,opts)=>{
    const result=await phase2PreviousVoice(data,opts);
    if(!result||result.ok!==true) return phase2VoiceDenial('VOICE_FINAL_OR_POLICY_DENIED',true);
    const checked=marionFinalCertificationInspection(result);
    if(!checked.ok||checked.contract!=='canonical'||!require('./privateOperatorBoundaryLock.js').matchesBoundPacket(result,{sessionId:data.sessionId,turnId:data.turnId}) ||
      (result.voice?.speakAllowed===true && (result.voice.spokenText!==checked.reply || result.voice.finalApproved!==true))) return phase2VoiceDenial('VOICE_POST_PROJECTION_CERTIFICATION_FAILED',true);
    // Restore a fixed state enum removed by the legacy key-name redactor, not credentials.
    if(result.voiceEnvelope)result.voiceEnvelope.authorizationState='authorized';
    return result;
  });
};
