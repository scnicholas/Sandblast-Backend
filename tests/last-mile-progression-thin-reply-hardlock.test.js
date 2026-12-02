'use strict';
const assert=require('node:assert/strict');
const telemetry=require('../Data/marion/runtime/finalRenderTelemetry.js');
const finalizer=require('../Data/marion/runtime/marionFinalEnvelope.js');
const cases=[{text:'Next steps',reply:'Continue.'},{text:'what now?',reply:'I can continue from your next instruction.'},{text:'continue',reply:'OK.'},{text:'keep going',reply:'Proceed.'}];
(async()=>{
  for(const item of cases){
    const packet={userText:item.text,progressionRefinement:{active:true,lane:'progression_shaping_refinement',phaseKey:'phase3',signal:'next_steps'}};
    const before=JSON.stringify(packet);
    const input={...item,packet,source:'test'};
    const inactive=telemetry.enforceFinalProgressionReply(input);
    assert.equal(inactive.replaced,false);assert.equal(inactive.draftReply,undefined);
    const result=telemetry.enforceFinalProgressionReply({...input,draftOnly:true});
    assert.equal(result.replaced,true,item.text);assert.equal(result.requiresRecompose,true);
    assert.match(result.draftReply,/Phase 3|Progression shaping refinement/i);
    assert.match(result.draftReply,/action plan|concrete validation step|response expansion/i);
    assert.equal(telemetry.isThinProgressionReply(result.draftReply),false);
    assert.equal(result.final,false);assert.equal(result.canEmit,false);assert.equal(result.requiresCertification,true);
    assert.equal(result.reply,undefined);assert.equal(JSON.stringify(packet),before);
    for(const guarded of [{...packet,blocked:true},{...packet,final:true},{...packet,finalEnvelope:{reply:'protected'}},{...packet,payload:{ok:false}},{...packet,userText:'different'}]){
      const copy=JSON.stringify(guarded);const out=telemetry.enforceFinalProgressionReply({...input,packet:guarded,draftOnly:true});
      assert.equal(out.replaced,false);assert.equal(out.draftReply,undefined);assert.equal(out.canEmit,false);assert.equal(JSON.stringify(guarded),copy);
    }
    const final=await finalizer.createMarionFinalEnvelope({prompt:item.text,reply:result.draftReply});
    assert.equal(final.ok,false);assert.equal(final.canEmit,false);assert.equal(final.reply,'');
  }
  console.log('PASS last-mile thin draft detection; recomposition proposed, no final authority');
})().catch(e=>{console.error(e);process.exitCode=1;});
