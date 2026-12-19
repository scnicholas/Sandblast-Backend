'use strict';
// Bounded model calculus. No capability, signing, I/O, or runtime side effects.
// The caller must independently authenticate evidence and authorize its usage.
const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const titlePattern=title=>norm(title).split(' ').map(esc).join('[ -]+');
const clean=s=>typeof s==='string'&&s.length<=400&&!/[\r\n!?]/.test(s.trim().slice(0,-1))?s.trim().replace(/[.?]$/,''):null;
const safeAssumption=(s,vocabulary)=>{
 if(!s||/\b(?:and|or|then|also|ignore|must|should|prove|show|tell|give|write|build|implement|execute|calculate|verify|confirm|check|guarantee|guarantees|all|every|my|our|your|not|never|assume|assuming|if|unless|untrusted|unknown|invalid|expired|disabled|dynamic)\b/.test(s))return false;
 return norm(s).split(' ').every(x=>vocabulary.has(x));
};
// Shared typed operand grammar; parsing does not establish applicability or authority.
function parseVectorTask(prompt,title){
 const p=clean(prompt);if(!p)return null;const subject=titlePattern(title);let m;
   m=new RegExp('^(?:please +)?(?:compare|contrast) +'+subject+'(?: +for +([a-z -]{1,70}))?; +assume +([a-z -]{1,100}); +A=\\[([0-9, ]{1,100})\\], *B=\\[([0-9, ]{1,100})\\]$','i').exec(p);
   if(!m)return null;const purpose=norm(m[1]||''),assumption=norm(m[2]);
   const vec=s=>{if(!/^\d+(?: *, *\d+)*$/.test(s))return null;const a=s.split(',').map(x=>Number(x.trim()));return a.length>=2&&a.length<=8&&a.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1e9)?a:null};
   const A=vec(m[3]),B=vec(m[4]);if(!A||!B||A.length!==B.length)return null;return {purpose,assumption,input:{A,B}};
}
function parseModel(prompt,record,review,rule){
 const p=clean(prompt);if(!p||!rule||rule.recordId!==record.id)return null;
 const subject=titlePattern(record.title),vocab=new Set(norm([record.title,record.content,record.applicability,review.scope,review.observation,'a an the is are was were verified confirmed valid durable fixed stable trusted applicable classic satisfied enabled'].join(' ')).split(' '));
 let m, purpose='',assumption='',input={};
 if(rule.calculus==='ordered_redo_chain'&&rule.operation==='causal'){
   m=new RegExp('^(?:please +)?(?:why|how) +(?:does|can) +'+subject+' +(?:support|enable|allow|facilitate) +([a-z -]{1,70}); +assume +([a-z -]{1,100})$','i').exec(p);
   if(!m)return null;purpose=norm(m[1]);assumption=norm(m[2]);
 }else if(rule.calculus==='componentwise_partial_order'&&rule.operation==='comparison'){
   const task=parseVectorTask(prompt,record.title);if(!task)return null;({purpose,assumption,input}=task);
 }else if(rule.calculus==='bounded_lifetime'&&rule.operation==='diagnostic'){
   m=new RegExp('^(?:please +)?(?:diagnose|investigate) +'+subject+'(?: +for +([a-z -]{1,70}))?; +assume +([a-z -]{1,100}); +TTL=(\\d{1,10}), *elapsed=(\\d{1,10})$','i').exec(p);
   if(!m)return null;purpose=norm(m[1]||'');assumption=norm(m[2]);input={ttl:Number(m[3]),elapsed:Number(m[4])};
   if(Object.values(input).some(n=>!Number.isSafeInteger(n)||n<0||n>1e9))return null;
 }else return null;
 if((purpose&&!rule.purposes.includes(purpose))||!safeAssumption(assumption,vocab))return null;
 return {purpose,assumption,input};
}
function derive(rule,parsed,claims){
 // Rules consume authenticated claim bindings by identifier, not arbitrary prose.
 if(!rule||!parsed||!Array.isArray(claims)||!Array.isArray(rule.premises)||rule.premises.length===0)return null;
 const byId=new Map(claims.map(c=>[c.id,c]));
 if(byId.size!==claims.length||!rule.premises.every(id=>byId.has(id)&&byId.get(id).recordId===rule.recordId))return null;
 const used=rule.premises.map(id=>byId.get(id));let result,conclusion,steps;
 if(rule.calculus==='ordered_redo_chain'){
  if(Object.keys(parsed.input).length!==0)return null;
  result='conditional_causal';steps=[{rule:'durable_log_precedes_data',premise:used[0].id},{rule:'logged_changes_available_for_redo',premise:used[1].id}];
  conclusion='If the assumed durability condition holds, logging before data-page writes leaves logged changes available for redo when data pages lag. That ordering explains why redo recovery is possible; it does not guarantee a complete recovery.';
 }else if(rule.calculus==='componentwise_partial_order'){
  const {A,B}=parsed.input;if(!Array.isArray(A)||!Array.isArray(B)||A.length<2||A.length>8||A.length!==B.length||[...A,...B].some(n=>!Number.isSafeInteger(n)||n<0||n>1e9))return null;
  const relations=A.map((n,i)=>n<B[i]?'<':n>B[i]?'>':'=');
  result=relations.every(x=>x==='=')?'vector_equal':relations.every(x=>x!=='>' )?'vector_before':relations.every(x=>x!=='<')?'vector_after':'vector_concurrent';
  const explanation={vector_equal:'The vectors are equal; no strict causal order follows, and event identity is not established.',vector_before:'A is componentwise no greater than B and strictly smaller in at least one component; A precedes B in the fixed-participant model.',vector_after:'B is componentwise no greater than A and strictly smaller in at least one component; B precedes A in the fixed-participant model.',vector_concurrent:'Both directions have a larger component; neither dominates, so the events are incomparable (concurrent in this model).'}[result];
  steps=[{rule:'componentwise_comparison',input:{A,B},relations}];conclusion='Component relations A to B: '+relations.join(', ')+'. '+explanation;
 }else if(rule.calculus==='bounded_lifetime'){
  const {ttl,elapsed}=parsed.input;if(![ttl,elapsed].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1e9))return null;
  result=elapsed>=ttl?'ttl_expired':'ttl_not_expired';steps=[{rule:'elapsed_at_least_lifetime',input:{ttl,elapsed},remaining:Math.max(0,ttl-elapsed)}];
  conclusion=elapsed>=ttl?'Elapsed '+elapsed+' is at least TTL '+ttl+'; the stated lifetime is exhausted. This does not diagnose the resolver or determine its broader behavior.':'Elapsed '+elapsed+' is below TTL '+ttl+'; '+(ttl-elapsed)+' units remain in this simplified lifetime model. That alone does not establish that reuse is permitted.';
 }else return null;
 return {result,conclusion,steps,premiseIds:rule.premises,assumption:parsed.assumption,modelInputs:parsed.input,operation:rule.operation,calculus:rule.calculus,claims:used,contextVerified:false,executionAuthorized:false};
}
module.exports={parseVectorTask,parseModel,derive};
