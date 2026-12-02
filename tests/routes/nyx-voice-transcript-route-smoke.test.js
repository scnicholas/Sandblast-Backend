'use strict';
// Offline route projection smoke. Never starts a server or uses SB_TEST_VOICE_ROUTE_URL.
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');
const runtime='../../Data/marion/runtime/';
const gateway=require(runtime+'MarionVoiceGateway.js');
const stabilizer=require(runtime+'NyxVoiceDeliveryStabilizer.js');
const source=fs.readFileSync(path.join(__dirname,'../..','index.js'),'utf8');
const marker='// PHASE4_NYX_ROUTE_BOUND_FINAL_START',end='// PHASE4_NYX_ROUTE_BOUND_FINAL_END';
for(const needle of ['/api/nyx/voice/transcript','/nyx/voice/transcript','app.post(NYX_VOICE_TRANSCRIPT_ROUTES, async (req, res) => {','nyx.voiceTranscriptRoute/1.10-phase4-bound-final','nyx.voiceReplyPromotionHardlock/1.8-phase4-bound-final','turnId: crypto.randomUUID()','turnId: voiceServerPrincipal.turnId','return res.status(routeFinal ? 200 : 202).json({','final: routeFinal','finalApproved: routeSpeakAllowed','protectedStatusFinalAllowed: allowProtectedStatusFinal','voiceSpeechSync.spokenText === spokenText','requiredMethodForVoiceTurns: "POST"','audioStored: false','getAliasNotFoundShield','nonEmptyReplyHardlock']) assert.ok(source.includes(needle),'Missing route contract: '+needle);
assert.equal(source.split(marker).length-1,1);assert.equal(source.split(end).length-1,1);
const block=source.slice(source.indexOf(marker)+marker.length,source.indexOf(end));
const project=new vm.Script(`(function(){${block}\nreturn {routeFinal,routeCertifiedFinal,routeSpeakAllowed,spokenText,reply,projectedVoiceMode,allowProtectedStatusFinal,adminVoiceDeliveryAllowed,voiceReplyPromotionFallback};})()`);
const transcript='Explain cash flow forecasting';
const principal={verified:true,sessionVerified:true,verifiedBy:'server_middleware',role:'owner',sessionId:'phase4-route',turnId:'phase4-route-turn'};
function run(packet,p=principal,extra={}){
  const ctx={packet,voice:packet.voice||{},voiceEnvelope:packet.voiceEnvelope||{},voiceServerPrincipal:p,voiceSessionVerified:p.sessionVerified===true,body:{transcript},MarionVoiceGateway:gateway,
    // Only dependency adapters are substituted; actual route projection and actual Gateway certification execute.
    nyxVoiceRouteIsInputEchoReply:(s,p,b)=>stabilizer.isInputEchoReply(s,b,p),nyxVoiceRouteSafePublicReply:s=>s,...extra};
  return project.runInNewContext(ctx,{timeout:2000});
}
function silent(r){assert.equal(r.routeSpeakAllowed,false);assert.equal(r.spokenText,'');assert.equal(r.projectedVoiceMode,'silent');assert.equal(r.allowProtectedStatusFinal,false);}
(async()=>{
  stabilizer.resetNyxVoiceDeliveryState();
  const packet=await gateway.handleVoiceTranscript({transcript,sessionId:principal.sessionId,turnId:principal.turnId,confidence:.95,locale:'en-CA'},{serverVerifiedAuth:principal,adminVoiceVerified:true,directMarionAdminInterface:true,marionAdminConversation:true,adminInterfaceScope:'marion_admin_conversation',privateDelivery:true,privateVoiceDelivery:true,deliveryChannel:'marion_admin_voice'});
  assert.equal(packet.ok,true);assert.equal(packet.voice.speakAllowed,true);assert.equal(gateway.inspectMarionFinalCertification(packet).contract,'canonical');
  const approved=run(packet);assert.equal(approved.routeFinal,true);assert.equal(approved.routeSpeakAllowed,true);assert.equal(approved.spokenText,packet.reply);
  for(const p of [{...principal,verified:false},{...principal,sessionVerified:false},{...principal,role:'remote_trusted_user'},{...principal,sessionId:'different'},{...principal,turnId:'different'}]) {const r=run(packet,p);silent(r);assert.equal(r.routeFinal,false);assert.notEqual(r.reply,packet.reply);}
  for(const patch of [{speakAllowed:false},{finalApproved:false},{finalEnvelopeOnly:false},{duplicateSuppressed:true},{replyPromotionFallback:true},{voiceMode:'silent'},{spokenText:'Different text.'}]){const r=run({...packet,voice:{...packet.voice,...patch}});silent(r);}
  const unsafe=run({...packet,finalEnvelope:{...packet.finalEnvelope,completionStatus:{complete:false}}});silent(unsafe);assert.equal(unsafe.routeFinal,false);
  const echo=run(packet,principal,{body:{transcript:packet.reply}});silent(echo);assert.equal(echo.routeFinal,false);
  const sanitized=run(packet,principal,{nyxVoiceRouteSafePublicReply:()=>''});silent(sanitized);assert.equal(sanitized.routeFinal,false);
  const fallback=run({ok:false,reply:'Protected voice lane status: admin authorization is verified.',voice:{...packet.voice,finalApproved:true,protectedStatusIntent:true},voiceEnvelope:packet.voiceEnvelope});silent(fallback);assert.equal(fallback.routeFinal,false);assert.doesNotMatch(fallback.reply,/admin authorization is verified/);
  console.log('PASS offline Nyx route projection: actual Gateway + source fragment; live HTTP NOT RUN');
})().catch(e=>{console.error(e);process.exitCode=1;});
