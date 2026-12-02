'use strict';
const assert=require('node:assert/strict');
const bridge=require('../Data/marion/runtime/marionBridge.js');
const alias=require('../Data/marion/runtime/spokenAliasNormalizer.js');
const phase=require('../Data/marion/runtime/phaseAnchorResolver.js');
const gateway=require('../Data/marion/runtime/MarionVoiceGateway.js');
const lock=require('../Data/marion/runtime/privateOperatorBoundaryLock.js');
const internal=bridge._internal;
assert.equal(internal.normalizeSpokenProjectAliases,alias.normalizeSpokenAliases);
assert.equal(internal.detectSpokenProjectAliasHit,alias.detectAliasHit);
assert.equal(internal.resolvePhaseAnchor,phase.resolvePhaseAnchor);
assert.equal(internal.buildPhaseAnchorInstruction,phase.buildPhaseAnchorPrompt);
for(const name of ['language fare','language fair','language sphere','the language sphere','language ca','the language ca','language c a','language see a']) {
  const prompt='what are the next steps for '+name;
  assert.equal(internal.normalizeSpokenProjectAliases(prompt),'what are the next steps for LanguageSphere');
}
for(const [a,b] of [['open lingo link','open LingoLink'],['talk to nix','talk to Nyx'],['send this to mary in','send this to Marion'],['language calculus','language calculus']])assert.equal(internal.normalizeSpokenProjectAliases(a),b);
assert.deepEqual(internal.detectSpokenProjectAliasHit('what are the next steps for language ca'),{hit:true,canonical:'LanguageSphere',alias:'language ca'});
for(const [input,activeLane] of [['continue with phase 2','mic_to_text_parity'],['continue with phase two','mic to text parity'],['what happens after phase 2','voice parity']]) {
  const p=internal.resolvePhaseAnchor(input,{activeLane});assert.equal(p.resolved,true);assert.equal(p.phaseKey,'phase2');assert.equal(p.lane,'mic_to_text_parity');assert.match(p.summary,/typed and mic prompts/i);
}
const instruction=internal.buildPhaseAnchorInstruction('continue with phase 2',{activeLane:'mic_to_text_parity'});assert.match(instruction,/mic_to_text_parity/);assert.match(instruction,/Typed\/mic parity regression harness/);assert.match(instruction,/Do not ask broad clarification/);
assert.equal(internal.resolvePhaseAnchor('continue with phase 2',{}).resolved,false);
// The obsolete primitive recovery test wanted a fabricated final with emit:true.
// Exercise real certification and partition boundaries instead: malformed replies must not emit.
const malformed={ok:true,final:true,marionFinal:true,reply:false,text:false,payload:{reply:false},finalEnvelope:{reply:false}};
assert.equal(internal.validateComposeResult(malformed).ok,false);
assert.equal(gateway.inspectMarionFinalCertification(malformed).ok,false);
const forged={...malformed,privateAdminConversation:true};const denied=lock.terminalProjection(forged,{audience:'public'});assert.equal(denied.canEmit,false);assert.equal(denied.reply,'');
console.log('PASS mic/text alias and phase-anchor compatibility; malformed final rejected');
