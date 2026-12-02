'use strict';
const assert=require('node:assert/strict');
const {handleMarionVoiceDelivery:deliver}=require('../../Data/marion/runtime/MarionVoiceDeliveryGateway');
const {INTENT_CLASSES}=require('../../Data/marion/runtime/MarionVoiceIntentClasses');
const finalizer=require('../../Data/marion/runtime/marionFinalEnvelope');
const p={verified:true,sessionVerified:true,verifiedBy:'server_middleware',role:'owner',sessionId:'delivery-session',turnId:'delivery-turn'};
const opts={serverVerifiedAuth:p,adminVoiceVerified:true};
const prompt='Explain cash flow forecasting';const reply='A cash flow forecast compares expected receipts and payments over a defined period.';
(async()=>{
  let calls=0;const bridge={handleMessage(){calls++;return finalizer.createMarionFinalEnvelope({prompt,reply,turnId:p.turnId,sessionId:p.sessionId,currentTurnBound:true,semanticAuthority:'marion',privateAdminConversation:true,marionAdminConversation:true,domain:'finance',routing:{domain:'finance',knowledgeDomain:'finance',domainConfidence:{confidence:.9,primaryDomain:'finance'}},meta:{turnId:p.turnId},resolvedEmotion:{primary:'neutral'}});}};
  const denied=await deliver({transcript:'Nyx, give me the voice lane status.',speakerHint:'Mac',reply:'PRIVATE_SENTINEL'},{bridge,identityOptions:{trustedServerAuth:true}});assert.equal(denied.identity.authorized,false);assert.equal(denied.voiceDelivery.speakAllowed,false);assert.equal(denied.intent.intentClass,INTENT_CLASSES.STATUS_REQUEST);assert.equal(calls,0);assert.ok(!JSON.stringify(denied).includes('PRIVATE_SENTINEL'));
  const packet=await deliver({transcript:'Deploy this to production.',speakerHint:'Mac',sessionId:p.sessionId},{...opts,bridge});assert.equal(packet.identity.authorized,true);assert.equal(packet.intent.intentClass,INTENT_CLASSES.ACTION_COMMAND);assert.equal(packet.decision.requiresConfirmation,true);assert.equal(packet.voiceDelivery.deliveryMode,'text_only_confirmation_required');assert.equal(packet.voiceDelivery.speakAllowed,false);assert.equal(calls,0);
  const guest=await deliver({transcript:'Update the index file.',speakerHint:'Guest'},{bridge});assert.equal(guest.intent.intentClass,INTENT_CLASSES.ACTION_COMMAND);assert.equal(guest.identity.authorized,false);assert.equal(guest.voiceDelivery.speakAllowed,false);assert.equal(calls,0);
  const positive=await deliver({transcript:prompt,speakerHint:'Mac',sessionId:p.sessionId,turnId:p.turnId},{...opts,bridge});assert.equal(calls,1);assert.equal(positive.identity.authorized,true);assert.equal(positive.voiceDelivery.speakAllowed,true);assert.equal(positive.spokenText,reply);assert.equal(positive.voiceDelivery.audioStored,false);assert.equal(positive.meta.noRawAudioStored,true);
  const unsigned=await deliver({transcript:prompt,speakerHint:'Mac',sessionId:p.sessionId,turnId:p.turnId},{...opts,bridge:{handleMessage:()=>({ok:true,reply})}});assert.equal(unsigned.voiceDelivery.speakAllowed,false);assert.equal(unsigned.spokenText,'');
  console.log('PASS marion-voice-delivery-gateway-contract (certified delegation; confirmation held; unauthorized and unsigned silent)');
})().catch(e=>{console.error(e);process.exitCode=1;});
