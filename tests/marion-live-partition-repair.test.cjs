'use strict';
// Exercises the actual five partition/identity modules installed in the repo.
// All sessions, principals, and replies are synthetic fixtures; no mock verifier.
const test=require('node:test');
const assert=require('node:assert/strict');
const root='../Data/marion/runtime/';
const lock=require(root+'privateOperatorBoundaryLock.js');
const live=require(root+'liveConversationPartitionValidator.js');
const publicLock=require(root+'publicSurfaceIdentityLock.js');
const identity=require(root+'publicIdentityQuestionRefinement.js');
const parity=require(root+'voiceTextParityIdentityDriftHardlock.js');
const finalizer=require(root+'marionFinalEnvelope.js');
const sessionId='fixture-session', turnId='fixture-turn';
const reply='Collect invoices. Forecast cash.';
const principal=(sid=sessionId)=>({verified:true,sessionVerified:true,verifiedBy:'server_middleware',role:'owner',sessionId:sid});
const req=()=>({originalUrl:'/api/marion/admin/conversation',auth:{...principal(),adminVerified:true,turnId}});
const ctx=()=>({req:req(),sessionId,turnId,privateAdminConversation:true});
const nestedCtx=()=>({body:{sessionId,turnId,privateAdminConversation:true}});
const run=(fn,sid=sessionId,tid=turnId)=>lock.withVerifiedGatewayTurn(principal(sid),tid,fn);
const packet=()=>({ok:true,final:true,marionFinal:true,canEmit:true,sessionId,turnId,privateAdminConversation:true,reply,
  response:{count:3},finalEnvelope:{ok:true,final:true,marionFinal:true,canEmit:true,currentTurnBound:true,semanticAuthority:'marion',signature:'MARION_FINAL_AUTHORITY',sessionId,turnId,meta:{turnId},reply,replySignature:'fixture-marker-only',marionFinalSignature:'fixture-marker-only',completionStatus:{complete:true},adaptiveTrustVerification:{allowEmit:true}}});
const projectors=[live.projectResult,lock.projectPrivateOperatorFields,publicLock.projectPublicReplyFields,publicLock.projectPublicPayload,identity.withPublicIdentityReplyFields,parity.projectResult,parity.projectSpeechSyncEnvelope];
function deny(p){assert.equal(p.ok,false);assert.equal(p.final,false);assert.equal(p.canEmit,false);assert.equal(p.reply,'');assert.notEqual(p.finalEnvelope?.final,true);assert.equal(JSON.stringify(p).includes(reply),false);}
const finance=()=>({prompt:'Explain cash flow forecasting',reply:'A cash flow forecast compares expected receipts and payments over a defined period.',sessionId,turnId,currentTurnBound:true,semanticAuthority:'marion',privateAdminConversation:true,marionAdminConversation:true,domain:'finance',routing:{domain:'finance',knowledgeDomain:'finance',domainConfidence:{confidence:.9,primaryDomain:'finance'}},meta:{turnId},resolvedEmotion:{primary:'neutral'}});
test('server request proof is accepted by all three classifiers',()=>{assert.equal(lock.isVerifiedOperatorContext(ctx()),true);assert.equal(live.partitionKind(ctx()),'operator');assert.equal(parity.classifyTurn(ctx()).scope,'operator');assert.equal(live.sessionPartitionKey(ctx()),'operator:'+sessionId);});
test('body flags and body-embedded request objects are not proof',()=>{const forged={body:{...ctx(),auth:principal(),serverVerifiedAuth:principal()},route:'/api/marion/admin/conversation'};assert.equal(lock.isVerifiedOperatorContext(forged),false);assert.equal(live.partitionKind(forged),'public');deny(live.projectResult(packet(),forged));});
test('unverified result cannot supply its own authorization',()=>{const p={...packet(),req:req(),auth:principal()};for(const project of projectors)deny(project(p,{payload:p}));});
test('public markers veto private request and Gateway scope',()=>run(()=>{const c={...ctx(),publicSurfaceOnly:true};assert.equal(lock.isVerifiedOperatorContext(c),false);deny(live.projectResult(packet(),c));}));
test('Gateway scope survives internal wrapper context without req',()=>run(()=>{assert.equal(lock.isVerifiedOperatorContext(nestedCtx()),true);assert.equal(live.partitionKind(nestedCtx()),'operator');assert.equal(parity.classifyTurn(nestedCtx()).scope,'operator');}));
test('unverified principal cannot establish scope',()=>{assert.throws(()=>lock.withVerifiedGatewayTurn({...principal(),sessionVerified:false},turnId,()=>true));assert.throws(()=>lock.withVerifiedGatewayTurn({...principal(),role:'remote_trusted_user'},turnId,()=>true));});
test('canonical private packet preserved byte-for-byte through all decorators',()=>{const p=packet(),snapshot=JSON.stringify(p);for(const project of projectors){assert.equal(project(p,ctx()),p);assert.equal(JSON.stringify(p),snapshot);}});
test('signed payload aliases may omit duplicate IDs; canonical binding remains required',()=>run(()=>{const p=packet();p.payload={signature:p.finalEnvelope.signature,marionFinalSignature:p.finalEnvelope.marionFinalSignature,final:true,finalEnvelope:p.finalEnvelope};assert.equal(live.projectResult(p,nestedCtx()),p);delete p.finalEnvelope.sessionId;deny(live.projectResult(p,nestedCtx()));}));
test('operator metadata response remains object through private and parity projectors',()=>{const p={reply:'Draft',sessionId,turnId,response:{count:3},nested:{message:{count:3}},privateAdminConversation:true};for(const project of [lock.projectPrivateOperatorFields,live.projectResult,parity.projectResult]){const r=project(p,ctx());assert.deepEqual(r.response,{count:3});assert.deepEqual(r.nested.message,{count:3});assert.equal(r.reply,'Draft');}});
test('public structured response remains object',()=>{const p={reply:'Three actions.',response:{count:3}};for(const project of [live.projectResult,publicLock.projectPublicReplyFields,publicLock.projectPublicPayload,identity.withPublicIdentityReplyFields,parity.projectResult]){const r=project(p,{audience:'public',prompt:'What can I do?'});assert.deepEqual(r.response,{count:3});assert.notEqual(r.reply,'[object Object]');}});
test('cross-session canonical candidate is rejected at every projection',()=>{const p=packet();p.finalEnvelope.sessionId='different';for(const project of projectors)deny(project(p,ctx()));});
test('denied signed candidate from another session exposes no reply',()=>{const p=packet();p.ok=false;p.finalEnvelope.sessionId='different';p.payload={reply,finalEnvelope:p.finalEnvelope};for(const project of projectors)deny(project(p,ctx()));});
test('cross-turn candidate is rejected at every projection',()=>{const p=packet();p.finalEnvelope.meta.turnId='different';for(const project of projectors)deny(project(p,ctx()));});
test('conflicting request and result session bindings are rejected',()=>run(()=>{const c={...nestedCtx(),sessionId:'different'};for(const project of projectors)deny(project(packet(),c));}));
test('rejected nested candidate cannot regain visible or spoken content',()=>{const p=packet();p.payload={ok:false,blocked:true,reply};for(const project of projectors)deny(project(p,ctx()));});
test('unknown signed packet cannot be downgraded to a public answer',()=>{const p=packet();delete p.privateAdminConversation;for(const project of [live.projectResult,publicLock.projectPublicReplyFields,parity.projectResult])deny(project(p,{}));});
test('public identity and nested credential redaction survives actual modules',()=>{const r=live.projectResult({reply:'Mac and Marion are here.',auth:{token:'FIXTURE_SECRET'},nested:{password:'FIXTURE_SECRET',operatorName:'Mac'}},{audience:'public'});assert.equal(JSON.stringify(r).includes('FIXTURE_SECRET'),false);assert.equal(/\bMac\b|\bMarion\b/.test(JSON.stringify(r)),false);});
test('public cycles and excessive depth do not return unsanitized data',()=>{const p={reply:'Hello'};p.cycle=p;let n=p;for(let i=0;i<12;i++)n=n.deep={};n.password='FIXTURE_SECRET';assert.equal(JSON.stringify(live.projectResult(p,{audience:'public'})).includes('FIXTURE_SECRET'),false);});
test('partition identifiers are not normalized into colliding valid IDs',()=>{assert.equal(live.sessionPartitionKey({sessionId:'a b'}),'public:anonymous');assert.equal(live.sessionPartitionKey({sessionId:'a_b'}),'public:a_b');});
test('concurrent verified turns cannot share identity or bindings',async()=>{const seen=await Promise.all(['session-a','session-b'].map(sid=>run(async()=>{await new Promise(r=>setTimeout(r,2));return lock.bindingFor({}).session;},sid)));assert.deepEqual(seen,['session-a','session-b']);assert.equal(lock.isVerifiedOperatorContext({}),false);});
test('detached task cannot retain completed Gateway authority',async()=>{let task;await run(async()=>{task=new Promise(resolve=>setTimeout(()=>resolve(lock.isVerifiedOperatorContext({})),10));});assert.equal(await task,false);});
test('actual Finalizer plus all five real projectors certifies verified finance',async()=>{const p=await run(()=>finalizer.createMarionFinalEnvelope(finance()));assert.equal(p.ok,true);assert.equal(p.final,true);assert.equal(p.finalEnvelope.reply,finance().reply);assert.equal(p.finalEnvelope.sessionId,sessionId);assert.equal(p.finalEnvelope.meta.turnId,turnId);assert.equal(finalizer.validateReplyContract(p.finalEnvelope).ok,true);});
test('private Finalizer input flags without verified scope cannot certify',async()=>{const p=await finalizer.createMarionFinalEnvelope(finance());assert.equal(p.ok,false);assert.notEqual(p.canEmit,true);assert.notEqual(p.finalEnvelope?.final,true);});
test('actual Finalizer still rejects missing IDs and explicit upstream denial',async()=>{for(const flags of [{turnId:'',meta:{turnId:''}},{blocked:true},{payload:{ok:false,reply}}]){const p=await run(()=>finalizer.createMarionFinalEnvelope({...finance(),...flags}));assert.equal(p.ok,false);assert.notEqual(p.canEmit,true);}});
