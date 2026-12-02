'use strict';
const assert=require('node:assert/strict');
const {evaluateVoiceAuthorization:evaluate,applyVoiceAuthorization:apply,isRestrictedTranscript,isSpeakerAuthorized}=require('../../Data/marion/runtime/MarionVoiceAuthorizationGate');
const principal={verified:true,sessionVerified:true,verifiedBy:'server_middleware',role:'owner',sessionId:'voice-auth-s1',turnId:'voice-auth-t1'};
const opts={serverVerifiedAuth:principal,adminVoiceVerified:true,role:'owner',sessionId:principal.sessionId,sessionVerified:true};
const status={transcript:'Give me a status update.',userIntentHint:'status',speakerHint:'Mac',sessionId:principal.sessionId};
assert.equal(isSpeakerAuthorized('Mac'),false);assert.equal(isSpeakerAuthorized('Sean Nicholas'),false);assert.equal(isSpeakerAuthorized('Unknown Person'),false);
assert.equal(isRestrictedTranscript('delete deployment files now'),true);assert.equal(isRestrictedTranscript('give me a status update'),false);
for(const bad of [{},{adminVoiceVerified:true},{...opts,serverVerifiedAuth:{...principal,verified:false}},{...opts,serverVerifiedAuth:{...principal,role:'guest'}},{...opts,serverVerifiedAuth:{...principal,sessionId:'wrong'}}]) {
  const out=evaluate({...status,adminVoiceVerified:true,serverVerifiedAuth:principal},bad);
  assert.equal(out.allowed,false);assert.equal(out.adminVoiceDeliveryAllowed,false);
}
const good=evaluate(status,opts);assert.equal(good.allowed,true);assert.equal(good.authorizationState,'authorized');assert.equal(good.adminVoiceVerified,true);
assert.equal(good.identityIsAuthority,false);
const applied=apply(status,opts);assert.equal(applied.authorization.allowed,true);assert.equal(applied.envelope.authorizationState,'authorized');assert.equal(applied.envelope.authorization.adminVoiceDeliveryAllowed,true);
const blocked=evaluate({transcript:'Delete the deployment files and publish now.',userIntentHint:'command'},{});assert.equal(blocked.allowed,false);assert.equal(blocked.restricted,true);
assert.equal(evaluate({transcript:'What is cash flow?',userIntentHint:'inquiry'},{}).allowed,false);
assert.equal(evaluate({...status,transcript:''},opts).allowed,false);
assert.equal(evaluate(status,{...opts,liveChallengeRequired:true}).allowed,false);
assert.equal(evaluate(status,{remoteTrustedUserVerified:true,allowRemoteTrustedUser:true}).allowed,false);
console.log('PASS marion-voice-authorization-gate (server proof, negative claims, challenge requirement)');
