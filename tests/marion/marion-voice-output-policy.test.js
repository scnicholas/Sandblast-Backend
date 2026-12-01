'use strict';

const assert = require('node:assert/strict');
const { evaluateVoiceOutputPolicy, applyVoiceOutputPolicy, getReplyText, firstReplyText, hasFinalTuple } =
  require('../../Data/marion/runtime/MarionVoiceOutputPolicy');

// POLICY-ONLY fixture. This deliberately models the policy's input tuple;
// it is not a signature, verified session, or real Gateway final. This suite
// does not authenticate any user or certify the end-to-end delivery path.
const serverOptions = Object.freeze({adminVoiceVerified:true, adminVoiceDeliveryAllowed:true});
const fixture = reply => ({ok:true, final:true, marionFinal:true, canEmit:true, reply,
  finalEnvelope:{final:true,marionFinal:true,canEmit:true,completionStatus:{complete:true},adaptiveTrustVerification:{allowEmit:true}}});
const silent = (response, options, reason) => {
  const output = applyVoiceOutputPolicy(response, options);
  assert.equal(output.voice.speakAllowed,false);
  assert.equal(output.voice.voiceMode,'silent');
  assert.equal(output.voice.spokenText,'');
  assert.equal(output.voice.textToSynth,'');
  assert.equal(output.canEmit,false);
  if (reason) assert.equal(output.voice.reason,reason);
};

assert.equal(getReplyText,firstReplyText);
for (const [input, expected] of [['Hello.','Hello.'],[{reply:'Nyx reply.'},'Nyx reply.'],[{message:'Nyx message.'},'Nyx message.'],[{output:'Nyx output.'},'Nyx output.'],[null,'']]) assert.equal(getReplyText(input),expected);

// The old test expected bare strings/drafts to speak. That expectation is
// incompatible with R2. These assertions now require denial even when trusted
// delivery options are present, and preserve the independent extraction tests.
for (const input of ['Plain voice output.',{reply:'Nyx can speak this.'},{ok:true,reply:'Voice lane status is stable.'},{reply:'Spoof',adminVoiceVerified:true,adminVoiceDeliveryAllowed:true}]) {
  assert.equal(hasFinalTuple(input),false);
  silent(input,serverOptions,'FINAL_AUTHORITY_REQUIRED');
}

const reply='Voice lane status is stable.';
const packet=fixture(reply);
assert.equal(hasFinalTuple(packet),true);
// Exercise only the post-certification policy behavior. Real final validation
// remains the upstream Gateway's responsibility and is NOT mocked here.
const allowed=applyVoiceOutputPolicy(packet,serverOptions);
assert.equal(allowed.reply,reply);
assert.equal(allowed.voice.speakAllowed,true);
assert.equal(allowed.voice.voiceMode,'full');
assert.equal(allowed.voice.spokenText,reply);
assert.equal(allowed.voice.reason,'SPEAKABLE_RESPONSE');
assert.equal(allowed.voice.audioStored,false);
assert.equal(allowed.voice.noRawAudioStored,true);
assert.deepEqual(evaluateVoiceOutputPolicy(packet,serverOptions),allowed.voice);
assert.equal(applyVoiceOutputPolicy(packet,{...serverOptions,brief:true}).voice.spokenText,reply);
assert.equal(applyVoiceOutputPolicy(packet,{...serverOptions,brief:true}).voice.voiceMode,'brief');
silent(packet,{},'TRUSTED_VOICE_DELIVERY_REQUIRED');
silent(packet,{adminVoiceVerified:true},'TRUSTED_VOICE_DELIVERY_REQUIRED');
silent({...packet,adminVoiceVerified:true,adminVoiceDeliveryAllowed:true},{},'TRUSTED_VOICE_DELIVERY_REQUIRED');
silent(packet,{...serverOptions,forceSilent:true},'FORCED_SILENT');
silent(packet,{...serverOptions,silent:true},'FORCED_SILENT');
for (const [reply,reason] of [
  ['```js\nconst value = true;\n```','CODE_OR_MARKUP_CONTENT'],
  ['<div>Nyx route output</div>','CODE_OR_MARKUP_CONTENT'],
  ['Your api_key is visible.','SENSITIVE_CONTENT'],
  ['```js\nconst secret = true;\n```','SENSITIVE_CONTENT'],
  ['Stack trace: fixture.','RUNTIME_CONTENT'],
  ['   ','EMPTY_RESPONSE'],
  ['routeKind=fixture. Safe text.','SIGNED_TEXT_PROJECTION_MISMATCH'],
  ['This is a long spoken reply. '+'More detail. '.repeat(120),'SIGNED_REPLY_EXCEEDS_SPEECH_BUDGET']
]) {
  silent(fixture(reply),serverOptions,reason);
}
// No brief summaries manufactured from oversized signed text.
silent(fixture('x'.repeat(421)),{...serverOptions,brief:true},'SIGNED_REPLY_EXCEEDS_SPEECH_BUDGET');
// Denials in outer, nested canonical, and payload contracts take precedence.
for (const denied of [{...packet,canEmit:false},{...packet,blocked:true},{...packet,requiresRetry:true},
  {...packet,finalEnvelope:{...packet.finalEnvelope,blocked:true}},
  {...packet,finalEnvelope:{...packet.finalEnvelope,completionStatus:{complete:false}}},
  {...packet,finalEnvelope:{...packet.finalEnvelope,adaptiveTrustVerification:{allowEmit:false}}},
  {...packet,payload:{ok:false}}]) silent(denied,serverOptions,'FINAL_AUTHORITY_REQUIRED');
console.log('PASS marion-voice-output-policy (post-certification policy unit contract only)');
