'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const bridge=require('../Data/marion/runtime/marionBridge.js');
const final=require('../Data/marion/runtime/marionFinalEnvelope.js');
const reply='Here is a concise current-turn response that preserves the requested answer.';
const seed=()=>({reply,privateAdminConversation:true,marionAdminConversation:true,turnId:'joint-test-turn',sessionId:'joint-test-session',currentTurnBound:true,semanticAuthority:'marion',domain:'general',intent:'simple_chat'});
const lock=require('../Data/marion/runtime/privateOperatorBoundaryLock.js');
const run=fn=>lock.withVerifiedGatewayTurn({verified:true,sessionVerified:true,verifiedBy:'server_middleware',role:'owner',sessionId:'joint-test-session'},'joint-test-turn',fn);
const issue=()=>run(async()=>{const p=await final.createMarionFinalEnvelope(seed());assert.equal(p.ok,true);assert.equal(final.validateReplyContract(p.finalEnvelope).ok,true);return p;});
const wrapSeed=()=>({normalized:{ok:true,userQuery:'Give me one concise next step.',turnId:'joint-test-turn',sessionId:'joint-test-session',domain:'general',original:{privateAdminConversation:true,marionAdminConversation:true,serverSideAdminAuth:true,adminVerified:true,sessionVerified:true,authenticatedOperator:true,turnId:"joint-test-turn",sessionId:"joint-test-session"}},routed:{ok:true,intent:'simple_chat',domain:'general',marionIntent:{intent:'simple_chat'},routing:{intent:'simple_chat',domain:'general'}},contract:{ok:true,reply,text:reply,spokenText:reply,intent:'simple_chat',domain:'general'},loopGuardResult:{ok:true,allowReply:true,forceRecovery:false,reasons:[]},resolvedEmotionPacket:{ok:false,state:{}}});
test('valid current-turn signed final survives bridge transport unchanged',async()=>{
 const issued=await issue();
 assert.equal(issued.marionFinal,true,issued.diagnostics?.finalAuthorityTerminalReason);
 assert.equal(issued.finalEnvelope.signature,'MARION_FINAL_AUTHORITY');
 const transported=run(()=>bridge._internal.transportSafePacket(issued));
 assert.equal(transported.marionFinal,true);
 assert.equal(transported.canEmit,true);
 assert.equal(transported.reply,reply);
 assert.equal(transported.finalEnvelope.replySignature,issued.finalEnvelope.replySignature);
});
test('unsigned transport final can never emit',()=>{
 const out=bridge._internal.transportSafePacket({ok:true,final:true,marionFinal:false,canEmit:true,reply});
 assert.equal(out.marionFinal,false);assert.equal(out.canEmit,false);
});
test('an explicitly denied builder input never receives final authority',async()=>{
 const result=await run(()=>final.createMarionFinalEnvelope({...seed(),ok:false,canEmit:false,blocked:true}));
 assert.equal(result.ok,false);assert.equal(result.marionFinal,false);
 assert.equal(result.canEmit,false);assert.equal(result.finalEnvelope.signature,'');
});
test('terminal envelope validator rejects an altered visible alias',async()=>{
 const checked=await issue();assert.equal(checked.marionFinal,true);
 const altered=await final.attachVisibleReplyAliases({...checked,displayReply:'Different forged final reply.'});
 assert.equal(altered.ok,false);assert.equal(altered.marionFinal,false);
 assert.equal(altered.canEmit,false);
});
test('bridge wrapFinal creates a current-turn certified envelope in isolation',async()=>{
 bridge.resolveRuntimeDependencies(true);
 const result=await run(()=>bridge._internal.wrapFinal(wrapSeed()));
 assert.equal(result.marionFinal,true,JSON.stringify({reason:result.diagnostics?.reason,codes:result.diagnostics?.loopGuard?.finalBoundaryReasons}));
 assert.equal(result.finalEnvelope.signature,'MARION_FINAL_AUTHORITY');
 assert.equal(result.finalEnvelope.reply,reply);
});
test('bridge transport never silently repairs contradictory signed aliases',async()=>{
 const checked=await issue();
 const result=run(()=>bridge._internal.transportSafePacket({...checked,reply:'Changed after signature.'}));
 assert.equal(result.ok,false);assert.equal(result.canEmit,false);
 assert.equal(result.marionFinal,false);
});

test('private wrapFinal flags without a verified scope cannot certify',async()=>{
 bridge.resolveRuntimeDependencies(true);
 const result=await bridge._internal.wrapFinal(wrapSeed());
 assert.equal(result.ok,false);assert.equal(result.canEmit,false);assert.notEqual(result.marionFinal,true);
});
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const bridge=require('../Data/marion/runtime/marionBridge.js');
const final=require('../Data/marion/runtime/marionFinalEnvelope.js');
const reply='Here is a concise current-turn response that preserves the requested answer.';
const seed=()=>({reply,privateAdminConversation:true,marionAdminConversation:true,turnId:'joint-test-turn',sessionId:'joint-test-session',currentTurnBound:true,semanticAuthority:'marion',domain:'general',intent:'simple_chat'});
const lock=require('../Data/marion/runtime/privateOperatorBoundaryLock.js');
const run=fn=>lock.withVerifiedGatewayTurn({verified:true,sessionVerified:true,verifiedBy:'server_middleware',role:'owner',sessionId:'joint-test-session'},'joint-test-turn',fn);
const issue=()=>run(async()=>{const p=await final.createMarionFinalEnvelope(seed());assert.equal(p.ok,true);assert.equal(final.validateReplyContract(p.finalEnvelope).ok,true);return p;});
const wrapSeed=()=>({normalized:{ok:true,userQuery:'Give me one concise next step.',turnId:'joint-test-turn',sessionId:'joint-test-session',domain:'general',original:{privateAdminConversation:true,marionAdminConversation:true,serverSideAdminAuth:true,adminVerified:true,sessionVerified:true,authenticatedOperator:true,turnId:"joint-test-turn",sessionId:"joint-test-session"}},routed:{ok:true,intent:'simple_chat',domain:'general',marionIntent:{intent:'simple_chat'},routing:{intent:'simple_chat',domain:'general'}},contract:{ok:true,reply,text:reply,spokenText:reply,intent:'simple_chat',domain:'general'},loopGuardResult:{ok:true,allowReply:true,forceRecovery:false,reasons:[]},resolvedEmotionPacket:{ok:false,state:{}}});
test('valid current-turn signed final survives bridge transport unchanged',async()=>{
 const issued=await issue();
 assert.equal(issued.marionFinal,true,issued.diagnostics?.finalAuthorityTerminalReason);
 assert.equal(issued.finalEnvelope.signature,'MARION_FINAL_AUTHORITY');
 const transported=run(()=>bridge._internal.transportSafePacket(issued));
 assert.equal(transported.marionFinal,true);
 assert.equal(transported.canEmit,true);
 assert.equal(transported.reply,reply);
 assert.equal(transported.finalEnvelope.replySignature,issued.finalEnvelope.replySignature);
});
test('unsigned transport final can never emit',()=>{
 const out=bridge._internal.transportSafePacket({ok:true,final:true,marionFinal:false,canEmit:true,reply});
 assert.equal(out.marionFinal,false);assert.equal(out.canEmit,false);
});
test('an explicitly denied builder input never receives final authority',async()=>{
 const result=await run(()=>final.createMarionFinalEnvelope({...seed(),ok:false,canEmit:false,blocked:true}));
 assert.equal(result.ok,false);assert.equal(result.marionFinal,false);
 assert.equal(result.canEmit,false);assert.equal(result.finalEnvelope.signature,'');
});
test('terminal envelope validator rejects an altered visible alias',async()=>{
 const checked=await issue();assert.equal(checked.marionFinal,true);
 const altered=await final.attachVisibleReplyAliases({...checked,displayReply:'Different forged final reply.'});
 assert.equal(altered.ok,false);assert.equal(altered.marionFinal,false);
 assert.equal(altered.canEmit,false);
});
test('bridge wrapFinal creates a current-turn certified envelope in isolation',async()=>{
 bridge.resolveRuntimeDependencies(true);
 const result=await run(()=>bridge._internal.wrapFinal(wrapSeed()));
 assert.equal(result.marionFinal,true,JSON.stringify({reason:result.diagnostics?.reason,codes:result.diagnostics?.loopGuard?.finalBoundaryReasons}));
 assert.equal(result.finalEnvelope.signature,'MARION_FINAL_AUTHORITY');
 assert.equal(result.finalEnvelope.reply,reply);
});
test('bridge transport never silently repairs contradictory signed aliases',async()=>{
 const checked=await issue();
 const result=run(()=>bridge._internal.transportSafePacket({...checked,reply:'Changed after signature.'}));
 assert.equal(result.ok,false);assert.equal(result.canEmit,false);
 assert.equal(result.marionFinal,false);
});

test('private wrapFinal flags without a verified scope cannot certify',async()=>{
 bridge.resolveRuntimeDependencies(true);
 const result=await bridge._internal.wrapFinal(wrapSeed());
 assert.equal(result.ok,false);assert.equal(result.canEmit,false);assert.notEqual(result.marionFinal,true);
});
