'use strict';
// Node-native assertions on the actual adapter; no synthesized "passing" result.
const assert = require('node:assert/strict');
const adapter = require('../Data/marion/runtime/UniversalTranslatorAdapter.js');
(async () => {
  for (const [text, sourceLanguage] of [['Bonjour Marion, peux-tu expliquer le système?', 'fr'], ['Hola Marion, responde en inglés.', 'es']]) {
    // Explicit offline provider. A missing/unavailable translation is NOT a final answer.
    const base = { text, sourceLanguage, targetLanguage:'en', provider:'none', domain:'phase4-offline-fixture' };
    const a = await adapter.translate({...base,inputSource:'text',requestId:'phase4-typed'});
    const b = await adapter.translate({...base,inputSource:'mic',requestId:'phase4-mic'});
    for (const v of [a,b]) {
      assert.equal(v.ok,false); assert.equal(v.error,'TRANSLATION_UNAVAILABLE');
      assert.equal(v.status,'unavailable'); assert.equal(v.translationAvailable,false);
      assert.equal(v.fallbackUsed,true); assert.equal(v.sourceLanguage,sourceLanguage);
      assert.equal(v.targetLanguage,'en'); assert.equal(v.text,text);
      assert.equal(v.authority,'marion'); assert.equal(v.publicAgent,'nyx');
      assert.equal(v.marionAuthorityRequired,true); assert.equal(v.finalAnswerAuthorized,false);
      assert.equal(v.languageSphere.finalAnswerAuthorized,false); assert.equal(v.translationGate,true);
      for (const k of ['finalAnswer','assistantReply','reply','answer','finalEnvelope']) assert.equal(v[k],undefined);
      assert.doesNotMatch(JSON.stringify(v),/ReferenceError|TypeError|SyntaxError|stack trace|MODULE_NOT_FOUND|ENOENT/i);
    }
    for (const k of ['text','sourceLanguage','targetLanguage','authority','publicAgent','status','fallbackUsed','finalAnswerAuthorized']) assert.deepEqual(a[k],b[k]);
  }
  const same=await adapter.translate({text:'Explain Marion final authority.',sourceLanguage:'en',targetLanguage:'en',provider:'none',inputSource:'text',requestId:'phase4-same'});
  assert.equal(same.ok,true);assert.equal(same.status,'not_required');assert.equal(same.text,'Explain Marion final authority.');assert.equal(same.finalAnswerAuthorized,false);
  console.log('PASS LanguageSphere offline mic/text fallback; actual adapter, no final promotion');
})().catch(e=>{console.error(e);process.exitCode=1;});
