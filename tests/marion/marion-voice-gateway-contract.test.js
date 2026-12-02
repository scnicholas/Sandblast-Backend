'use strict';
const assert=require('node:assert/strict');
const {handleVoiceTranscript,makeNyxBoundaryResponse,inspectMarionFinalCertification}=require('../../Data/marion/runtime/MarionVoiceGateway');
const finalizer=require('../../Data/marion/runtime/marionFinalEnvelope');
const lock=require('../../Data/marion/runtime/privateOperatorBoundaryLock');
const stabilizer=require('../../Data/marion/runtime/NyxVoiceDeliveryStabilizer');
const prompt='Explain cash flow forecasting';
const reply='A cash flow forecast compares expected receipts and payments over a defined period.';
const principal={verified:true,sessionVerified:true,verifiedBy:'server_middleware',role:'owner',sessionId:'voice-contract-session',turnId:'voice-contract-turn'};
const options={serverVerifiedAuth:principal,adminVoiceVerified:true};
const input={transcript:prompt,confidence:.93,locale:'en-CA',speakerHint:'Mac',sessionId:principal.sessionId,turnId:principal.turnId};
const build=p=>finalizer.createMarionFinalEnvelope({prompt,reply,turnId:p.turnId,sessionId:p.sessionId,currentTurnBound:true,semanticAuthority:'marion',privateAdminConversation:true,marionAdminConversation:true,domain:'finance',routing:{domain:'finance',knowledgeDomain:'finance',domainConfidence:{confidence:.9,primaryDomain:'finance'}},meta:{turnId:p.turnId},resolvedEmotion:{primary:'neutral'}});
const denied=v=>{assert.equal(v.ok,false);assert.equal(v.final,false);assert.equal(v.voice.speakAllowed,false);assert.equal(v.voice.spokenText,'');};
(async()=>{
  let calls=0;const bridge={async handleMessage(payload,context){calls++;assert.equal(payload.inputChannel,'voice');assert.equal(context.inputChannel,'voice');assert.equal(payload.sessionId,principal.sessionId);assert.equal(payload.turnId,principal.turnId);assert.equal(context.sessionId,principal.sessionId);assert.equal(context.turnId,principal.turnId);const packet=await build(principal);assert.equal(packet.final,true);return packet;}};
  denied(await handleVoiceTranscript(input,{bridge}));assert.equal(calls,0);
  const positive=await handleVoiceTranscript(input,{...options,bridge});assert.equal(calls,1);assert.equal(positive.ok,true);assert.equal(positive.final,true);assert.equal(positive.voiceEnvelope.audioStored,false);assert.equal(positive.voiceEnvelope.authorizationState,'authorized');assert.equal(positive.reply,reply);assert.equal(positive.voice.speakAllowed,true);assert.equal(positive.voice.spokenText,reply);assert.equal(inspectMarionFinalCertification(positive).contract,'canonical');
  for(const bad of [{...input,sessionId:'wrong'},{...input,turnId:'wrong'},{...input,transcript:'Delete the deployment files and publish now.'},{...input,transcript:'Update the index file.'},{...input,publicSurfaceOnly:true}])denied(await handleVoiceTranscript(bad,{...options,bridge}));assert.equal(calls,1);
  let unsignedCalls=0;denied(await handleVoiceTranscript(input,{...options,bridge:{handleMessage(){unsignedCalls++;return {ok:true,reply};}}}));assert.equal(unsignedCalls,1);
  for(const p of [{...principal,sessionId:'other-session'},{...principal,turnId:'other-turn'}]) {
    const packet=await lock.withVerifiedGatewayTurn(p,p.turnId,()=>build(p));assert.equal(packet.final,true);denied(await handleVoiceTranscript(input,{...options,bridge:{handleMessage:()=>packet}}));
  }
  const packet=await lock.withVerifiedGatewayTurn(principal,principal.turnId,()=>build(principal));assert.equal(packet.final,true);
  denied(await handleVoiceTranscript(input,{...options,bridge:{handleMessage:()=>({...packet,finalEnvelope:{...packet.finalEnvelope,completionStatus:{complete:false}}})}}));
  const boundary=makeNyxBoundaryResponse({ok:true,reply:'Unsigned reply.'},{sessionId:principal.sessionId,turnId:principal.turnId,authorizationState:'authorized',adminVoiceVerified:true,adminVoiceDeliveryAllowed:true},[],{speakAllowed:true,adminVoiceDeliveryAllowed:true,spokenText:'Unsigned reply.'});assert.equal(boundary.voice.speakAllowed,false);
  assert.notEqual(stabilizer.extractFinalApprovedReply({final:true,reply}).reply,'true');
  // This path uses the actual local Bridge, Composer and Finalizer (no injected Bridge).
  const realPrincipal={...principal,sessionId:'voice-real-bridge-session',turnId:'voice-real-bridge-turn'};
  const real=await handleVoiceTranscript({...input,sessionId:realPrincipal.sessionId,turnId:realPrincipal.turnId},{serverVerifiedAuth:realPrincipal,adminVoiceVerified:true,directMarionAdminInterface:true,marionAdminConversation:true,adminInterfaceScope:'marion_admin_conversation',privateDelivery:true,privateVoiceDelivery:true,deliveryChannel:'marion_admin_voice'});
  assert.equal(real.ok,true);assert.equal(real.final,true);assert.equal(real.voice.speakAllowed,true);assert.equal(real.reply,real.voice.spokenText);assert.equal(inspectMarionFinalCertification(real).contract,'canonical');
  console.log('PASS marion-voice-gateway-contract (real Bridge, Composer and Finalizer; bound positive speech; unsigned, cross-session, cross-turn and incomplete denied)');
})().catch(e=>{console.error(e);process.exitCode=1;});
