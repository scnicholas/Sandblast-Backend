'use strict';
// Node-native equivalent of the R2 Jest fixture. The original mock cleanup was unused.
const {describe,test} = require('node:test');
const assert = require('node:assert/strict');
const {prepareLanguageSphereForApiChat} = require('../Data/marion/runtime/languagesphere/LanguageSphereApiMiddleware.js');
describe('LanguageSphere multiturn continuity', () => {
  test('LanguageSphere handles language switching across turns without sticky language state', async () => {
    const sessionId = 'sess_multiturn_001';
    const provider = {async translate(text, context) {return {text: `[${context.sourceLanguage}->${context.targetLanguage}] ${text}`, providerName:'FakeProvider',providerMode:'test',applied:true};}};
    const turns = [];
    for (const [text,requestId] of [['Hola, necesito una traducción para este idioma.','req_multi_001'],['Bonjour, merci pour la traduction en français.','req_multi_002'],['Hello Marion, switch back to English.','req_multi_003']]) {
      turns.push(await prepareLanguageSphereForApiChat({text,requestId,sessionId,inputSource:'text',targetLanguage:'en'},{provider}));
    }
    for (const [i,lang] of ['es','fr','en'].entries()) {
      const t=turns[i]; assert.equal(t.ok,true); assert.equal(t.marionPayload.sessionId,sessionId);
      assert.equal(t.marionPayload.languageContext.sourceLanguage,lang); assert.equal(t.marionPayload.languageContext.translationRequired,i!==2);
      assert.equal(t.marionPayload.authority.finalAuthorityOwner,'Marion');
    }
  });
  test('LanguageSphere preserves requestId per turn', async () => {
    const first=await prepareLanguageSphereForApiChat({text:'Hello first turn.',requestId:'req_keep_001',sessionId:'sess_keep_001',inputSource:'text',targetLanguage:'en'});
    const second=await prepareLanguageSphereForApiChat({text:'Hello second turn.',requestId:'req_keep_002',sessionId:'sess_keep_001',inputSource:'text',targetLanguage:'en'});
    assert.equal(first.marionPayload.requestId,'req_keep_001'); assert.equal(second.marionPayload.requestId,'req_keep_002');
    assert.equal(first.marionPayload.sessionId,second.marionPayload.sessionId);
  });
});
