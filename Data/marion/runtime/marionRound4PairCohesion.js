'use strict';
/** Pair planning only. No independently generated replies, signing, routing finalization,
 * recursive handoffs or execution authority. Six-domain mode names describe a review scope,
 * never an achieved certification. */
const integration=require('./marionRound4DomainIntegration.js');
const VERSION='nyx.marion.round4.pairCohesion/1.1-experimental';
const LAYER_HARD_STOP=integration.HARD_STOP_LAYER;
const SIX=integration.KNOWLEDGE_DOMAINS;
function modeFor(p){
  const k=p.domains.slice().sort().join('|');
  if(k==='finance|law')return 'law_finance_pair';
  if(k==='english|psychology')return 'english_psychology_pair';
  if(p.domains.length===SIX.length && SIX.every(d=>p.domains.includes(d)))return 'six_domain_certification';
  return 'single';
}
function build(prompt,existing={}){
  // Keep all existing veto metadata. The only widened bound is for an explicit six-subject review.
  // No existing metadata is treated as evidence or copied into the plan.
  let options;
  try{
    if(existing==null) options={maxDomains:6};
    else if(typeof existing==='object'&&!Array.isArray(existing)){
      options=Object.create(null);
      for(const k of ['maxDomains','totalBudgetMs','perDomainBudgetMs','domain','primaryDomain','selectedDomain','knowledgeDomain','routeLocked','routeLock','failClosed','fail_closed','blocked','denied','explicitDenial','explicit_denial','ambiguous','needsClarifier','needsClarification','answerMode','status','canEmit','ok','routing','marionIntent','domainConfidence','body','payload','turn']){
        const d=Object.getOwnPropertyDescriptor(existing,k);
        if(d){if(!Object.hasOwn(d,'value'))throw new TypeError('Accessor');options[k]=d.value;}
      }
      if(options.maxDomains==null)options.maxDomains=6;
    }else options={failClosed:true,maxDomains:6};
  }catch(_){options={failClosed:true,maxDomains:6};}
  const p=integration.build(prompt,options);
  const mode=modeFor(p);
  const supported=p.domains.length<=1||mode!=='single';
  const q=supported?p:{...p,primaryDomain:'',secondaryDomains:[],domains:[],scores:{},rankedCandidates:[],reason:'unsupported_pair'};
  return {...q,version:VERSION,mode,pairMode:mode,routingFinalized:false,recomputeProhibited:true,recursiveHandoffProhibited:true,
    pairValidationSinglePass:true,mergedDisclosureSinglePass:true,partialDomainDegradationAllowed:true,domainIsolationRequired:true,noCrossDomainBleed:true,
    humanControlled:true,advisoryOnly:true,evidenceVerified:false,executionAuthorized:false,certificationComplete:false,hardStopLayer:LAYER_HARD_STOP};
}
function classify(prompt){const mode=build(prompt).mode;return {lawFinance:mode==='law_finance_pair',englishPsychology:mode==='english_psychology_pair',sixDomain:mode==='six_domain_certification'};}
// Legacy callers use empty string to fall through to the existing Composer pipeline.
// No fixed answers may be emitted from this advisory module.
function directReply(){return '';}
module.exports=Object.freeze({VERSION,LAYER_HARD_STOP,SIX,classify,build,directReply});
