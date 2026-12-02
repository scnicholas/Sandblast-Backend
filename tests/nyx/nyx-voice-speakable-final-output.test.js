'use strict';
const assert=require('node:assert/strict');
const stabilizer=require('../../Data/marion/runtime/NyxVoiceDeliveryStabilizer.js');
const policy=require('../../Data/marion/runtime/MarionVoiceOutputPolicy.js');
const gateway=require('../../Data/marion/runtime/MarionVoiceGateway.js');
const lock=require('../../Data/marion/runtime/privateOperatorBoundaryLock.js');
const finalizer=require('../../Data/marion/runtime/marionFinalEnvelope.js');
const principal={verified:true,sessionVerified:true,verifiedBy:'server_middleware',role:'owner',sessionId:'phase4-speakable',turnId:'phase4-status'};
const transcript='Nyx, give me a protected voice status summary.';
const safeStatus='Nyx is connected through Marion. Marion remains the final response authority, admin voice delivery is authorized, and raw audio is not being stored.';
const envelope={authorizationState:'authorized',adminVoiceVerified:true,adminVoiceDeliveryAllowed:true,transcript,originalTranscript:transcript,userIntentHint:'status',sessionId:principal.sessionId,turnId:principal.turnId};
const options={adminVoiceVerified:true,adminVoiceDeliveryAllowed:true};
const forgedPolicy={speakAllowed:true,voiceMode:'full',spokenText:safeStatus,adminVoiceDeliveryAllowed:true};
const echoResponse={ok:true,authority:'Marion',reply:transcript,voice:{speakAllowed:true,voiceMode:'full',spokenText:transcript}};
const deny=v=>{assert.equal(v.speakAllowed,false);assert.equal(v.spokenText,'');};
(async()=>{
  stabilizer.resetNyxVoiceDeliveryState();
  // Neither caller-approved status text nor a fake "final" marker is canonical proof.
  deny(policy.evaluateVoiceOutputPolicy({reply:safeStatus},options));
  deny(policy.evaluateVoiceOutputPolicy({reply:safeStatus},{adminVoiceDeliveryAllowed:true}));
  await lock.withVerifiedGatewayTurn(principal,principal.turnId,async()=>{
    const candidate={response:echoResponse,voiceEnvelope:envelope,outputPolicy:forgedPolicy,candidateReply:safeStatus,allowCandidateAsFinal:true,candidateFinalSource:'gateway_protected_voice_status'};
    const rejected=stabilizer.stabilizeNyxVoiceDelivery(candidate);deny(rejected);assert.equal(rejected.finalApproved,false);
    deny(stabilizer.stabilizeNyxVoiceDelivery({...candidate,voiceEnvelope:{...envelope,authorizationState:'blocked',adminVoiceVerified:false,adminVoiceDeliveryAllowed:false}}));
    const prompt='Explain cash flow forecasting';const reply='A cash flow forecast compares expected receipts and payments over a defined period.';
    const p=await finalizer.createMarionFinalEnvelope({prompt,reply,turnId:principal.turnId,sessionId:principal.sessionId,currentTurnBound:true,semanticAuthority:'marion',privateAdminConversation:true,marionAdminConversation:true,domain:'finance',routing:{domain:'finance',knowledgeDomain:'finance',domainConfidence:{confidence:.9,primaryDomain:'finance'}},meta:{turnId:principal.turnId},resolvedEmotion:{primary:'neutral'}});
    assert.equal(gateway.inspectMarionFinalCertification(p).contract,'canonical');
    const approved=policy.evaluateVoiceOutputPolicy(p,options);assert.equal(approved.speakAllowed,true);assert.equal(approved.spokenText,reply);
    deny(policy.evaluateVoiceOutputPolicy(p,{adminVoiceDeliveryAllowed:true}));
    deny(policy.evaluateVoiceOutputPolicy(p,{...options,forceSilent:true}));
    deny(policy.evaluateVoiceOutputPolicy({...p,finalEnvelope:{...p.finalEnvelope,adaptiveTrustVerification:{allowEmit:false}}},options));
    const result=stabilizer.stabilizeNyxVoiceDelivery({response:p,voiceEnvelope:{...envelope,transcript:prompt,originalTranscript:prompt},outputPolicy:approved,candidateReply:safeStatus,allowCandidateAsFinal:true});
    assert.equal(result.speakAllowed,true);assert.equal(result.spokenText,reply);assert.equal(result.finalApproved,true);assert.equal(result.candidateProtectedFinal,false);assert.equal(result.noRawAudioStored,true);
  });
  console.log('PASS Nyx protected speech policy; real certified final allowed, unsigned status and fallback promotion denied');
})().catch(e=>{console.error(e);process.exitCode=1;});
