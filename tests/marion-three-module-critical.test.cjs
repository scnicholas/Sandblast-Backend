'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const bridge=require('../Data/marion/runtime/marionBridge.js');
const authority=require('../Data/marion/runtime/marionCurrentTurnAuthority.js');
const final=require('../Data/marion/runtime/marionFinalEnvelope.js');
const lock=require('../Data/marion/runtime/privateOperatorBoundaryLock.js');
const input={privateAdminConversation:true,marionAdminConversation:true,sessionId:'critical-test-session',turnId:'critical-test-turn',text:'Inspect the runtime bridge error'};
const reply='Inspect the JavaScript runtime bridge and isolate the failing module.';
async function certified(){const packet=await lock.withVerifiedGatewayTurn({verified:true,sessionVerified:true,verifiedBy:'server_middleware',role:'owner',sessionId:input.sessionId},input.turnId,()=>final.createMarionFinalEnvelope({...input,reply,prompt:input.text,currentTurnBound:true,semanticAuthority:'marion',domain:'technical',routing:{domain:'technical',intent:'technical_work'}}));assert.equal(packet.ok,true);return packet;}
function denied(v){assert.equal(v.final,false);assert.equal(v.canEmit,false);assert.equal(v.reply,'');assert.deepEqual(v.memoryPatch,{});}
test('transport serialization never calls object getters',()=>{let calls=0;const value={count:3,get unsafe(){calls++;return 'not data';}};assert.deepEqual(bridge._internal.jsonSafe(value),{count:3});assert.equal(calls,0);});
test('transport serialization never calls array getters',()=>{let calls=0;const value=[1,2];Object.defineProperty(value,'1',{get(){calls++;return 99;}});assert.deepEqual(bridge._internal.jsonSafe(value),[1]);assert.equal(calls,0);});
test('shared objects remain serializable without false cycles',()=>{const item={count:3};assert.deepEqual(bridge._internal.jsonSafe({a:item,b:item}),{a:{count:3},b:{count:3}});});
test('outer-only forged final is rejected rather than passed through',()=>denied(authority.enforceResult({ok:true,final:true,marionFinal:true,canEmit:true,reply:'Uncertified reply',memoryPatch:{trustedFinal:true}},input)));
test('nested payload final claim cannot bypass current turn verification',()=>denied(authority.enforceResult({ok:true,reply:'Uncertified reply',payload:{final:true,reply:'Uncertified reply'}},input)));
test('contradictory outer denial and nested certified final are rejected',async()=>{const v=await certified();denied(authority.enforceResult({...v,ok:false,requiresRetry:true},input));});
test('public reply alias drift is rejected',async()=>{const v=await certified();denied(authority.enforceResult({...v,publicReply:'Different response'},input));});
test('speech text alias drift is rejected',async()=>{const v=await certified();denied(authority.enforceResult({...v,speechText:'Different utterance'},input));});
test('certificate predicate rejects outer denial',async()=>{const v=await certified();assert.equal(final.isMarionFinalEnvelope({...v,ok:false}),false);});
test('certificate predicate rejects nested payload denial',async()=>{const v=await certified();assert.equal(final.isMarionFinalEnvelope({...v,payload:{...v.payload,blocked:true}}),false);});
test('certificate predicate rejects outer alias drift',async()=>{const v=await certified();assert.equal(final.isMarionFinalEnvelope({...v,publicReply:'Different response'}),false);});
test('valid certified final survives current-turn boundary and predicate',async()=>{const v=await certified();const out=authority.enforceResult(v,input);assert.equal(out.reply,reply);assert.equal(out.finalEnvelope,v.finalEnvelope);assert.equal(final.isMarionFinalEnvelope(out),true);});
test('public Nyx packet and explicit nonfinal draft remain unmodified',()=>{const draft={ok:true,final:false,canEmit:false,reply:'Draft'};assert.equal(authority.enforceResult(draft,input),draft);const pub={ok:true,reply:'Nyx response'};assert.equal(authority.enforceResult(pub,{text:'Hello'}),pub);});
