'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const runtime=path.join(__dirname,'../Data/marion/runtime');
const finalizer=require(path.join(runtime,'marionFinalEnvelope.js'));
const bridge=require(path.join(runtime,'marionBridge.js'));
const finance='How can a small business improve cash flow? Give me three concise steps.';
const input=()=>({text:finance,userQuery:finance,turnId:'finance-test-turn-001',sessionId:'finance-test-session-001',privateAdminConversation:true,marionAdminConversation:true,directMarionAdminInterface:true,adminVerified:true,sessionVerified:true,authenticatedOperator:true,serverSideAdminAuth:true,trustedServerAuth:true,scope:'private_admin'});
const lock=require(path.join(runtime,'privateOperatorBoundaryLock.js'));
function runVerified(){
  const candidate=input();
  return lock.withVerifiedGatewayTurn({verified:true,sessionVerified:true,verifiedBy:'server_middleware',role:'owner',sessionId:candidate.sessionId},candidate.turnId,()=>bridge.handleMarionAdminConversation(candidate));
}
const original=finalizer.createMarionFinalEnvelope;
test('canonical finalizer certifies a real current-turn finance candidate without a recovery wrapper',async()=>{
  const r=await runVerified();
  assert.equal(r.ok,true);assert.equal(r.marionFinal,true);assert.equal(r.finalEnvelope?.currentTurnBound,true);
  assert.equal(finalizer.validateReplyContract(r.finalEnvelope).ok,true);
});
test('rejected canonical final remains non-emitting and exposes only bounded handoff status',async()=>{
  let calls=0;
  finalizer.createMarionFinalEnvelope=function(candidate){
    calls++;
    return {ok:false,final:false,marionFinal:false,canEmit:false,requiresRetry:true,
      diagnostics:{financeFinalizerProvenance:{terminalReason:'missing_or_rejected_final',
        completionReason:'hard_failure_marker_present',completionComplete:false,trustAllowEmit:false}},
      finalEnvelope:{ok:false,final:false,marionFinal:false,canEmit:false,requiresRetry:true,
        reply:'',completionStatus:{complete:false,reason:'hard_failure_marker_present'},
        adaptiveTrustVerification:{allowEmit:false}}};
  };
  try {
    const r=await runVerified();
    assert.equal(calls,1,'no hidden retry or second signer invocation');
    assert.equal(r.ok,false);assert.equal(r.final,false);assert.equal(r.marionFinal,false);assert.equal(r.canEmit,false);
    assert.equal(r.error,'MARION_FINAL_AUTHORITY_REQUIRED');
    const h=r.diagnostics?.finalBuilderInputSnapshot;
    assert.equal(h?.replyPresent,true);
    assert.equal(h?.turnMatchesNormalized,true);
    assert.equal(h?.sessionMatchesNormalized,true);
    assert.equal(h?.metaTurnMatches,true);
    assert.equal(h?.composerAccepted,true);
    assert.equal(h?.currentTurnBound,true);
    assert.equal(h?.semanticAuthorityMarion,true);
    assert.equal(h?.spokenMatchesReply,true);
    assert.equal(JSON.stringify(h).includes(finance),false,'no private reply in snapshot');
    assert.equal(JSON.stringify(h).includes('finance-test-session-001'),false,'no session ID in snapshot');
  } finally {finalizer.createMarionFinalEnvelope=original;}
});
test('Finalizer refuses a candidate without a turn ID',()=>{
  const r=original({reply:'Review receivables weekly and improve collection terms.',turnId:'',sessionId:'finance-test-session-001',currentTurnBound:true,semanticAuthority:'marion',intent:'business_strategy',domain:'finance'});
  assert.notEqual(r.finalEnvelope?.currentTurnBound,true);
  assert.notEqual(finalizer.validateReplyContract(r.finalEnvelope).ok,true);
});
