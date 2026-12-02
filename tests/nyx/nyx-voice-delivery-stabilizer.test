'use strict';
const assert=require('node:assert/strict');
const stabilizer=require('../../Data/marion/runtime/NyxVoiceDeliveryStabilizer.js');
const lock=require('../../Data/marion/runtime/privateOperatorBoundaryLock.js');
const finalizer=require('../../Data/marion/runtime/marionFinalEnvelope.js');
const gateway=require('../../Data/marion/runtime/MarionVoiceGateway.js');
const output=require('../../Data/marion/runtime/MarionVoiceOutputPolicy.js');
const prompt='Explain cash flow forecasting';
const reply='A cash flow forecast compares expected receipts and payments over a defined period.';
const principal={verified:true,sessionVerified:true,verifiedBy:'server_middleware',role:'owner',sessionId:'phase4-stabilizer'};
const options={adminVoiceVerified:true,adminVoiceDeliveryAllowed:true};
const env=turnId=>({sessionId:principal.sessionId,turnId,transcript:prompt,authorizationState:'authorized',adminVoiceVerified:true,adminVoiceDeliveryAllowed:true,privateVoiceDelivery:true});
const build=turnId=>finalizer.createMarionFinalEnvelope({prompt,reply,turnId,sessionId:principal.sessionId,currentTurnBound:true,semanticAuthority:'marion',privateAdminConversation:true,marionAdminConversation:true,domain:'finance',routing:{domain:'finance',knowledgeDomain:'finance',domainConfidence:{confidence:.9,primaryDomain:'finance'}},meta:{turnId},resolvedEmotion:{primary:'neutral'}});
const deny=v=>{assert.equal(v.speakAllowed,false);assert.equal(v.spokenText,'');assert.equal(v.speechSyncEligible,false);};
(async()=>{
  stabilizer.resetNyxVoiceDeliveryState();
  let genuine;
  await lock.withVerifiedGatewayTurn(principal,'phase4-first',async()=>{
    const p=await build('phase4-first');genuine=p;assert.equal(gateway.inspectMarionFinalCertification(p).contract,'canonical');
    const policy=output.evaluateVoiceOutputPolicy(p,options);assert.equal(policy.speakAllowed,true);
    const input={response:p,voiceEnvelope:env('phase4-first'),outputPolicy:policy};
    const loose={...input,response:{ok:true,reply:'Loose non-final reply.'},candidateReply:'Loose non-final reply.'};deny(stabilizer.stabilizeNyxVoiceDelivery(loose));
    const fake={...input,response:{ok:true,final:true,marionFinal:true,finalEnvelope:{signature:'MARION_FINAL_AUTHORITY',authority:'marionFinalEnvelope',final:true,marionFinal:true,reply,spokenText:reply}}};deny(stabilizer.stabilizeNyxVoiceDelivery(fake));
    deny(stabilizer.stabilizeNyxVoiceDelivery({...input,voiceEnvelope:{...input.voiceEnvelope,sessionId:'other-session'}}));
    deny(stabilizer.stabilizeNyxVoiceDelivery({...input,voiceEnvelope:{...input.voiceEnvelope,turnId:'other-turn'}}));
    deny(stabilizer.stabilizeNyxVoiceDelivery({...input,outputPolicy:{...policy,speakAllowed:false,voiceMode:'full'}}));
    deny(stabilizer.stabilizeNyxVoiceDelivery({...input,outputPolicy:{...policy,spokenText:'A different string.'}}));
    deny(stabilizer.stabilizeNyxVoiceDelivery({...input,response:{...p,finalEnvelope:{...p.finalEnvelope,completionStatus:{complete:false}}}}));
    deny(stabilizer.stabilizeNyxVoiceDelivery({...input,voiceEnvelope:{...input.voiceEnvelope,authorizationState:'blocked',adminVoiceVerified:false,adminVoiceDeliveryAllowed:false}}));
    const echo=stabilizer.stabilizeNyxVoiceDelivery({...input,voiceEnvelope:{...input.voiceEnvelope,transcript:reply}});deny(echo);assert.equal(echo.echoSuppressed,true);assert.equal(echo.reason,'VOICE_ROUTE_ECHO_SUPPRESSED');
    const first=stabilizer.stabilizeNyxVoiceDelivery(input);assert.equal(first.speakAllowed,true);assert.equal(first.spokenText,reply);assert.equal(first.finalApproved,true);assert.equal(first.finalEnvelopeOnly,true);assert.equal(first.audioStored,false);
    const repeat=stabilizer.stabilizeNyxVoiceDelivery(input);deny(repeat);assert.equal(repeat.duplicateSuppressed,true);assert.equal(repeat.reason,'VOICE_DOUBLE_FIRE_SUPPRESSED');
  });
  deny(stabilizer.stabilizeNyxVoiceDelivery({response:genuine,voiceEnvelope:env('phase4-first'),outputPolicy:output.evaluateVoiceOutputPolicy(genuine,options)}));
  await lock.withVerifiedGatewayTurn(principal,'phase4-second',async()=>{
    const p=await build('phase4-second');const result=stabilizer.stabilizeNyxVoiceDelivery({response:p,voiceEnvelope:env('phase4-second'),outputPolicy:output.evaluateVoiceOutputPolicy(p,options)});assert.equal(result.speakAllowed,true);assert.equal(result.spokenText,reply);
  });
  console.log('PASS Nyx stabilizer: real canonical final; same-turn duplicate denied, fresh turn allowed, unverified/unsigned/echo/mismatch denied');
})().catch(e=>{console.error(e);process.exitCode=1;});
