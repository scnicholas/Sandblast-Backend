"use strict";

const { cleanText, INTENT_CLASSES } = require("./MarionVoiceIntentClasses.js");
const { classifyMarionVoiceIntent } = require("./MarionVoiceIntentClassifier.js");
const { evaluateAdminVoiceIdentity } = require("./MarionAdminVoiceIdentityGate.js");
const { evaluateMarionVoiceAuthorityDecision } = require("./MarionVoiceDecisionAuthorityRouter.js");
const { evaluateMarionVoiceDelivery } = require("./MarionVoiceDeliveryPolicy.js");

const VERSION = "marion.voiceDeliveryGateway/1.0-adminOnlyDecisionAuthority";

function defaultMarionReply(intent) {
  const intentClass = cleanText(intent && intent.intentClass);
  if (intentClass === INTENT_CLASSES.STATUS_REQUEST) {
    return "Marion voice delivery is configured as an administrator-only lane. Nyx remains the public conduit, Marion remains the authority, and raw audio is not stored.";
  }
  if (intentClass === INTENT_CLASSES.FOLLOW_UP_QUERY) {
    return "Marion can continue from the prior context after the topic anchor is validated.";
  }
  if (intentClass === INTENT_CLASSES.ACTION_COMMAND) {
    return "Marion received the action command. Administrator authority and confirmation are required before execution.";
  }
  if (intentClass === INTENT_CLASSES.ADMIN_VOICE_DELIVERY_REQUEST) {
    return "Marion voice delivery is restricted to the administrator voice lane.";
  }
  return "Marion received the voice turn and remains the decision authority behind Nyx.";
}

async function handleMarionVoiceDelivery(input = {}, deps = {}) {
  const transcript = cleanText(input.transcript || input.text || input.message || input.query || "");
  const context = input.context && typeof input.context === "object" ? input.context : {};
  const proof = require("./MarionVoiceAuthorizationGate.js").hasTrustedAdminVoiceProof({sessionId: input.sessionId}, deps);
  const identity = evaluateAdminVoiceIdentity({
    speakerHint: input.speakerHint,
    speaker: input.speaker,
    user: input.user,
    adminToken: input.adminToken,
    token: input.token,
    headers: input.headers || {}
  }, { trustedServerAuth: proof, serverVerifiedAuth: deps.serverVerifiedAuth });
  // The older helper also accepts configured tokens; this lane requires the middleware principal.
  identity.authorized = proof && identity.authorized === true;
  identity.adminVoiceAllowed = identity.authorized;
  if(!identity.authorized){identity.reason="VERIFIED_VOICE_PRINCIPAL_REQUIRED";identity.identityMode="unverified";}

  const intent = classifyMarionVoiceIntent({
    transcript,
    context,
    previousTopic: input.previousTopic || context.topic,
    lastAssistantReply: input.lastAssistantReply || context.lastAssistantReply
  });

  const decision = evaluateMarionVoiceAuthorityDecision({ intent, identity, context });
  // This legacy route is decision-only. Never invoke a composer on denial or
  // pending confirmation, and never emit unsigned caller-provided reply text.
  const marionReply = identity.authorized ? defaultMarionReply(intent) : "Protected voice access requires verified authorization.";

  const delivery = evaluateMarionVoiceDelivery({
    reply: marionReply,
    intent,
    identity,
    decision
  });

  // Canonical protected speech must use the primary Gateway, not this legacy
  // policy helper. Confirmation remains visible text, not execution or speech.
  Object.assign(delivery,{speakAllowed:false,spokenText:'',deliveryMode: decision.requiresConfirmation ? 'text_only_confirmation_required' : 'text_only',reason:'CANONICAL_VOICE_GATEWAY_REQUIRED'});
  if(identity.authorized && decision.allowed===true && decision.requiresConfirmation!==true && !require('./MarionVoiceAuthorizationGate.js').isRestrictedTranscript(transcript)) {
    // Delegate only the nonrestricted path. Do not accept composeMarionReply,
    // arbitrary input.reply, or an unsigned bridge response as speech authority.
    const result=await require('./MarionVoiceGateway.js').handleVoiceTranscript(input,deps);
    if(result.ok===true && result.final===true && result.voice?.speakAllowed===true && result.voice.spokenText===result.reply) {
      Object.assign(delivery,{speakAllowed:true,spokenText:result.voice.spokenText,textDisplay:result.reply,deliveryMode:'admin_voice_full',reason:'CERTIFIED_VOICE_GATEWAY_DELIVERY'});
    }
  }
  return {
    ok: true,
    version: VERSION,
    publicAgent: "Nyx",
    authority: "Marion",
    inputChannel: "voice",
    source: "voice",
    transcriptOnly: true,
    intent,
    decision,
    identity: {
      authorized: identity.authorized,
      adminVoiceAllowed: identity.adminVoiceAllowed,
      reason: identity.reason,
      identityMode: identity.identityMode
    },
    voiceDelivery: delivery,
    reply: delivery.textDisplay,
    spokenText: delivery.spokenText,
    meta: {
      routeAuthority: "Nyx conduit -> MarionVoiceDeliveryGateway -> Marion decision authority -> admin-only voice delivery policy",
      noRawAudioStored: true,
      audioStored: false,
      rawAudioAccepted: false,
      adminOnlyVoiceDelivery: true
    }
  };
}

module.exports = {
  VERSION,
  handleMarionVoiceDelivery,
  defaultMarionReply
};
