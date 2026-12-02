'use strict';
const assert=require('node:assert/strict');
const shape=require('../Data/marion/runtime/progressionShape.js');
const memory=require('../Data/marion/runtime/progressionMemory.js');
const envelope=require('../Data/marion/runtime/marionFinalEnvelope.js');
const loopGuard=require('../Data/marion/runtime/marionLoopGuard.js');
const activation='Priority 9H is the long-form continuity stress test and memory drift guard. Marion must survive 10 to 15 turns of short follow-ups while preserving surface request, deeper intent, active task, risk, execution mode, and next action. Priority 9I is staged next, but it must not activate until 9H passes.';
const shortTurns=['Next steps.','Continue.','What now?','Run that again.','Status.','Proceed.','Next.','Carry on.','Run it again.','What’s next?','Continue.','Next steps.','Go on.','Pass.','Advance.'];
const lane='priority9h_long_form_continuity_stress';
const profile=shape.buildProgressionProfile(activation,{});
assert.equal(profile.active,true);assert.equal(profile.lane,lane);
assert.equal(profile.priority9IAdaptiveSituationalPrecheck.staged,true);
let mem=memory.updateProgressionMemory({text:activation,previous:{},context:{}});
assert.equal(mem.lane,lane);assert.equal(mem.priority9IPrecheck.staged,true);
assert.equal(mem.priority9HLongFormContinuity.turnDepth,1);
const fields=['surfaceRequest','deeperIntent','activeTask','operationalRisk','executionMode','nextAction'];
const initial=Object.fromEntries(fields.map(k=>[k,mem.priority9HLongFormContinuity[k]]));
for(const k of fields)assert.ok(initial[k],k+' missing');
const stale='Priority 9G deep continuity memory: run the multi-turn 9G continuity pass.';
(async()=>{
  for(const [i,turn] of shortTurns.entries()){
    const p=shape.buildProgressionProfile(turn,{progressionRefinement:mem,priority9HLongFormContinuity:mem.priority9HLongFormContinuity});
    assert.equal(p.lane,lane,turn);
    mem=memory.updateProgressionMemory({text:turn,previous:mem,context:mem});
    assert.equal(mem.lane,lane,turn);assert.equal(mem.priority9IPrecheck.staged,true);
    const h=mem.priority9HLongFormContinuity;assert.equal(h.turnDepth,i+2);
    for(const k of fields)assert.equal(h[k],initial[k],k+' drift: '+turn);
    // The old test required a fabricated 9H reply from an unsigned, unbound stale candidate.
    // Enforce rejection instead: continuity memory is not evidence of final authority.
    const out=await envelope.createMarionFinalEnvelope({prompt:turn,reply:stale,priority9HLongFormContinuity:h});
    assert.equal(out.ok,false);assert.equal(out.final,false);assert.equal(out.canEmit,false);
    for(const k of ['reply','text','finalReply','publicReply','visibleReply','spokenText'])assert.equal(out[k],'',k+' stale emission');
  }
  const ctx={prompt:'Continue.',priority9HLongFormContinuity:mem.priority9HLongFormContinuity};
  const loop=loopGuard.evaluateLoop(ctx,stale,ctx);
  assert.equal(loop.allowReply,false);assert.equal(loop.forceRecovery,true);
  // No context means no inherited 9H lane; a separate explicit 9I request is not a short follow-up.
  assert.notEqual(shape.buildProgressionProfile('Next steps.',{}).lane,lane);
  assert.notEqual(shape.phase5SelectContinuityLane('Priority 9I adaptive situational reasoning',ctx), '9h');
  console.log('PASS 9H 15-turn memory continuity; staged 9I; stale unsigned finals denied; loop guard rejects stale lane');
})().catch(e=>{console.error(e);process.exitCode=1;});
