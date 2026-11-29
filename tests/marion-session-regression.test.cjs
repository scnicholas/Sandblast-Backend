'use strict';
// Isolated unit fixtures; no production dependency is replaced on disk.
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const Module=require('node:module');
const runtime=path.resolve(__dirname,'../Data/marion/runtime');
const target=path.join(runtime,'marionFinalEnvelope.js');
let mode='omit';
const registry={VERSION:'synthetic-fixture',CONTRACT:'synthetic-fixture',applyToInput(x){const y={...x};if(mode==='omit'){delete y.sessionId;delete y.turnId;}else if(mode==='conflict'){y.sessionId='other-session';}return y;},attachToResult(x){return x;},projectState(){return {};}};
const previous=Module._load;
let finalizer;
try{Module._load=function(request,parent,isMain){if(parent?.filename===target&&request==='./conversation/marionConversationLayerRegistry.js')return registry;return previous.call(this,request,parent,isMain);};finalizer=require(target);}finally{Module._load=previous;}
const input={prompt:'Explain cash flow forecasting',reply:'A cash flow forecast compares expected receipts and payments over a defined period.',turnId:'turn-1',sessionId:'session-1',currentTurnBound:true,semanticAuthority:'marion',privateAdminConversation:true,marionAdminConversation:true,domain:'finance',routing:{domain:'finance',knowledgeDomain:'finance',domainConfidence:{confidence:.9,primaryDomain:'finance'}},meta:{turnId:'turn-1'},resolvedEmotion:{primary:'neutral'}};
// The builder is internal: supply verified fixture context explicitly.
const privateLock=require(path.join(runtime,'privateOperatorBoundaryLock.js'));
const build=()=>privateLock.withVerifiedGatewayTurn({verified:true,sessionVerified:true,verifiedBy:'server_middleware',role:'owner',sessionId:input.sessionId},input.turnId,()=>finalizer.createMarionFinalEnvelope(input));
test('synthetic metadata projection omitting bindings: preserve trusted request before signing',async()=>{mode='omit';const v=await build();assert.equal(v.ok,true);assert.equal(v.final,true);assert.equal(v.finalEnvelope.sessionId,input.sessionId);assert.equal(v.finalEnvelope.meta.turnId,input.turnId);assert.equal(finalizer.validateReplyContract(v.finalEnvelope).ok,true);});
test('synthetic metadata projection conflicting session: fail closed',async()=>{mode='conflict';const v=await build();assert.equal(v.ok,false);assert.equal(v.final,false);assert.equal(v.canEmit,false);});
const composer=require(path.join(runtime,'composeMarionResponse.js'));
test('composer must not revive explicitly denied nested reply',()=>{const v=composer.normalizeMarionComposerPrivateHandoff({ok:true,reply:input.reply,payload:{reply:input.reply,blocked:true}}, {},input);assert.equal(v.ok,false);assert.equal(v.composerReady,false);assert.equal(v.reply,'');});
const loop=require(path.join(runtime,'marionLoopGuard.js'));
test('loop guard ignores unsubstantiated trustedFinal hint',()=>{const v=loop.evaluateLoop({state:{loopCount:3}},input.reply,{trustedFinal:true});assert.equal(v.allowReply,false);assert.equal(v.forceRecovery,true);});
const mandatoryStubs={'./MarionVoiceInputEnvelope':{createVoiceInputEnvelope:()=>({})},'./MarionVoiceAuthorizationGate':{applyVoiceAuthorization:()=>({})},'./MarionVoiceTranscriptNormalizer':{applyTranscriptNormalization:()=>({})},'./MarionVoiceOutputPolicy':{applyVoiceOutputPolicy:()=>({})},'./MarionVoiceTelemetry':{createVoiceTelemetryEvent:()=>({})}};
let gateway;const gp=path.join(runtime,'MarionVoiceGateway.js');try{Module._load=function(request,parent,isMain){if(parent?.filename===gp&&Object.hasOwn(mandatoryStubs,request))return mandatoryStubs[request];return previous.call(this,request,parent,isMain);};gateway=require(gp);}finally{Module._load=previous;}
test('Gateway rejects otherwise valid canonical final from another session',async()=>{mode='omit';const v=await build();assert.equal(v.ok,true);const result=await gateway.handleMarionAdminConversation({text:input.prompt},{serverVerifiedAuth:{verified:true,sessionVerified:true,verifiedBy:'server_middleware',sessionId:'other-session',role:'admin',turnId:input.turnId},adminVerified:true,serverSideAdminAuth:true,trustedServerAuth:true,bridge:{handleMarionAdminConversation:async()=>v}});assert.equal(result.ok,false);assert.equal(result.final,false);});
test('Gateway refuses canonical final with missing completion evidence',async()=>{mode='omit';const v=await build();assert.equal(v.ok,true);const e={...v.finalEnvelope};delete e.completionStatus;const proof=gateway.inspectMarionFinalCertification({...v,finalEnvelope:e});assert.equal(proof.ok,false);});
