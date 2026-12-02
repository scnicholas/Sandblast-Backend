'use strict';
const assert=require('node:assert/strict');
const shape=require('../Data/marion/runtime/progressionShape.js');
const carry={progressionRefinement:{active:true,currentStep:'phase4'}};
const text=shape.buildProgressionProfile('Next steps',{...carry,inputSource:'text'});
const mic=shape.buildProgressionProfile('next steps',{...carry,inputSource:'voice'});
for(const p of [text,mic]) {assert.ok(p);assert.equal(p.active,true);assert.equal(p.signal,'next_steps');assert.equal(p.phaseKey,'phase4');assert.equal(p.responseShape,'build_mode');assert.equal(p.noUserFacingDiagnostics,true);}
for(const k of ['signal','phaseKey','responseShape','lane','active'])assert.equal(text[k],mic[k]);
const knowledge=shape.buildProgressionProfile('What is quantum physics?',carry);assert.ok(knowledge);assert.equal(knowledge.active,false);
const other=shape.buildProgressionProfile('Next steps',{});assert.ok(other);assert.equal(other.active,false);
console.log('PASS mic/text parity progression; base fallback and knowledge-question bypass');
