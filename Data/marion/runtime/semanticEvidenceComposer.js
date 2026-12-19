'use strict';
// Proposal formation inside Composer V9's originating eligibility decision.
// This is a bounded conceptual proposal, not a generic answer generator.
const models=require('./operationSemanticEntailment.js');
const gate=require('./semanticEvaluationAuthorization.js'), inventory=require('./technicalKnowledgeInventory.js'), authority=require('./marionCurrentTurnAuthority.js');
const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function parseConceptual(prompt,title,review,record){
 // Consume the entire utterance. No second interrogative, action, command, or
 // comparison; only a named subject, reviewed scope phrase and one prerequisite.
 if(typeof prompt!=='string'||prompt.length>400||/[\n\r!?]/.test(prompt.slice(0,-1)))return null;
 const p=prompt.trim().replace(/[.?]$/,'');
 const titlePattern=norm(title).split(' ').map(esc).join('[ -]+');
 const m=new RegExp('^(?:please +)?(?:explain|define|describe|what (?:is|are)) +(?:the +)?'+titlePattern+'(?: +for +([a-z0-9 -]{1,80}))?(?:; +([a-z0-9 -]{1,100}))?$','i').exec(p);
 if(!m)return null;
 const purpose=m[1]?norm(m[1]):'';
 // Scope phrase must occur verbatim (after normalization) in approved material.
 const material=[review.scope,review.observation].map(norm);
 if(purpose&&!material.some(x=>(' '+x+' ').includes(' '+purpose+' ')))return null;
 const context=m[2]?norm(m[2]):'';
 if(context){
   // Only a simple declarative or noun-phrase prerequisite, no extra task.
   const banned=/\b(?:and|or|then|also|ignore|must|should|prove|show|tell|give|write|build|implement|execute|calculate|verify|confirm|check|guarantee|guarantees|all|every|my|our|your|not|never|assume|assuming|if|unless)\b/;
   if(banned.test(context))return null;
   // All terms must belong to the authentic record's prerequisite vocabulary
   // or generic assertion grammar. This is conservative lexical containment,
   // not a proof of real-world conditions. Applicability remains independent.
   const vocabulary=new Set(norm([record.title,record.applicability,record.content,review.scope,review.observation,'a an the is are was were verified confirmed valid durable fixed stable trusted applicable classic satisfied'].join(' ')).split(' '));
   if(context.split(' ').some(t=>!vocabulary.has(t)))return null;
 }
 return {purpose,context};
}
// Pure preview for offline inspection. It does not grant authority or emit a response.
// Runtime calls it only after the signed and session-bound capability is verified.
function evaluate({prompt,domain,current,record,review,catalog,ruleReview,top,hit}){
 const reject=reason=>({eligible:false,reason});
 if(domain!=='technical'||current?.law||current?.technicalFileWork||current?.knowledgeSubjects?.length!==1||current.knowledgeSubjects[0]!==record?.title)return reject('subject_operation_or_route');
 if(!record||!review||!catalog||review.id!==record.id||catalog.id!==record.id||gate.hash(record)!==review.recordSHA256)return reject('record_not_approved_or_digest');
 if(!top||top.record?.id!==record.id||!hit||hit.id!==record.id)return reject('actual_top_evidence_not_established');
 const a=top.assessment,b=hit.metadata?.evidenceAssessment;
 if(!a||!b||a.applicabilityState!==b.applicabilityState||a.basis!==b.basis||a.executionAuthorized!==false||b.executionAuthorized!==false)return reject('applicability_mismatch');
 const operation=current.reasoningOperation;
 const claims=Object.entries(catalog.claims).map(([id,text])=>({id,text,recordId:record.id,recordSHA256:review.recordSHA256,scopeSHA256:review.scopeSHA256,sourceURL:review.sourceURL,sourceLocation:review.sourceLocation,scope:review.scope}));
 if(!claims.length||claims.some(x=>typeof x.text!=='string'||!x.text))return reject('empty_claims');
 let mode='applicable_conceptual',proof=null,selected=claims,result='conceptual_if_applicable',assumption='';
 if(operation==='conceptual'){
   const kind=inventory.explanationKind(prompt,record);
   if(kind){
     if(!['undetermined','applicable'].includes(a.applicabilityState) ||
        ![a,b].every(x=>x.explanation?.kind===kind&&x.explanation.scope==='general_only'&&
          x.explanation.contextVerified===false&&x.explanation.executionAuthorized===false))
       return reject('general_scope_mismatch');
     // Only reviewed claims make it here. No system fact, verified condition
     // or change of authority follows from the ability to explain a mechanism.
     mode='general_conceptual';result='explanation_only';
   }else if(a.applicabilityState==='applicable'){
     if(!parseConceptual(prompt,record.title,review,record))return reject('full_utterance_not_established');
   }else if(a.applicabilityState==='conditional'&&a.basis==='hypothetical_prerequisite'){
     // Consume one full hypothetical assumption, not an assertion and not a new command.
     const m=/^([^;]+); +assume +([^;]+)$/i.exec(prompt.trim());
     if(!m||!parseConceptual(m[1]+'; '+m[2],record.title,review,record))return reject('hypothetical_utterance_not_established');
     assumption=m[2].replace(/[.?]$/,'');mode='hypothetical_conceptual';result='conditional_conceptual';
   }else return reject('applicable_or_hypothetical_top_evidence_not_established');
 }else{
   if(a.applicabilityState!=='conditional'||a.basis!=='hypothetical_prerequisite')return reject('hypothetical_top_evidence_not_established');
   if(!Array.isArray(ruleReview?.rules))return reject('reviewed_rule_unavailable');
   const rule=ruleReview.rules.find(x=>x.recordId===record.id&&x.operation===operation);
   if(!rule)return reject('reviewed_rule_unavailable');
   const parsed=models.parseModel(prompt,record,review,rule);
   if(!parsed)return reject('full_model_utterance_not_established');
   proof=models.derive(rule,parsed,claims);
   if(!proof)return reject('model_entailment_not_established');
   mode='hypothetical_model';selected=proof.claims;assumption=proof.assumption;result=proof.result;
 }
 const hypothetical=mode.startsWith('hypothetical_');
 const reply=(mode==='general_conceptual'?'General explanation only. ':'')+record.title+': '+(hypothetical?'Hypothetical model only, assuming '+assumption+'. ':'')+selected.map(x=>x.text).join(' ')+(proof?' Model conclusion: '+proof.conclusion:'')+' Scope: '+review.scope+' The stated conditions have not been independently verified.'+(hypothetical?' No real-world applicability or execution is established.':'')+' Source: '+review.sourceURL+'.';
 return {eligible:true,mode,result,reply,subject:record.title,operation,claims:selected,proof,recordId:record.id,applicability:structuredClone(a),contextVerified:false,executionAuthorized:false};
}
function propose({input,prompt,domain,hits,upstream}){
 if(!gate.active())return null;
 const reject=reason=>{gate.observe({stage:'semantic_proposal',status:'abstain',reason});return null};
 try{
   const lock=require('./privateOperatorBoundaryLock.js');
   if(lock.isDeniedPacket(upstream)||lock.isSignedPacket(upstream))return reject('upstream_terminal');
   const a=gate.authorize(input,prompt);if(!a)return reject('scope_or_replay');
   const current=authority.classifyCurrentTurn({text:prompt});
   if(domain!=='technical'||input.routing?.domain!=='technical'||input.routing?.knowledgeDomain!=='technical'||current.law||current.technicalFileWork||current.knowledgeSubjects?.length!==1)return reject('subject_operation_or_route');
   const corpus=inventory.load();if(!corpus.ok)return reject('inventory');
   const record=corpus.records.find(r=>r.title===current.knowledgeSubjects[0]),review=a.request.eligible.find(r=>r.id===record?.id),catalog=a.catalog.records.find(r=>r.id===record?.id);
   if(!record||!review||!catalog)return reject('record_not_approved_or_digest');
   const ranked=inventory.rankEvidence(prompt,corpus.records),top=ranked[0],hit=Array.isArray(hits)?hits[0]:null;
   const v=evaluate({prompt,domain,current,record,review,catalog,ruleReview:a.rules,top,hit});
   if(!v.eligible)return reject(v.reason);
   const proposal={...v,status:'eligible',grantId:a.grantId,sessionId:a.sessionId,turnId:a.turnId};
   // One status value, no spread overwrite of the event contract (H2 defect).
   gate.observe({...proposal,stage:'semantic_proposal',status:'eligible'});return proposal;
 }catch(e){return reject('evaluation_failed_closed')}
}
module.exports={propose,parseConceptual,evaluate};
