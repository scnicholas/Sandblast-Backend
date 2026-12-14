'use strict';
/** Bounded, advisory Round 4 subject planning. Not a routing or signing authority.
 * Input contract: plain JSON-like current-turn data. Context can veto, never grant authority.
 * Scores are bounded heuristic signals, not calibrated probabilities or evidence verification.
 */
const VERSION = 'nyx.marion.round4.boundedMultiDomain/2.1-experimental';
const HARD_STOP_LAYER = 28;
const KNOWLEDGE_DOMAINS = Object.freeze(['psychology','english','ai','cyber','law','finance']);
const ALIASES = Object.freeze({psych:'psychology',language:'english',writing:'english',artificial_intelligence:'ai',machine_learning:'ai',security:'cyber',cybersecurity:'cyber',legal:'law',financial:'finance'});
const MAX_TEXT = 8192;
const SUBJECTS = Object.freeze({
  psychology: /\b(?:psychology|psychological|emotional impact|coercive persuasion|cognitive biases?|behavioral psychology)\b/i,
  english: /\b(?:english|grammar|wording|copywriting|rewrite|proofread|editing|language clarity)\b/i,
  ai: /\b(?:artificial intelligence|machine learning|large language models?|neural networks?|AI)\b/i,
  cyber: /\b(?:cybersecurity|cyber security|cyber|information security|network security|access control|authentication security|security vulnerabilities|cyber risk)\b/i,
  law: /\b(?:legal|law|contract(?:ual)? rights|copyright law|legal liability|licensing obligations|regulatory compliance)\b/i,
  finance: /\b(?:financial|finance|cash flow|revenue forecasts?|revenue recognition|financial statements?|tax obligations|investment returns?)\b/i
});
const LEADS = Object.freeze({
  psychology: /^(?:please\s+)?(?:assess|explain|analy[sz]e|evaluate|review|compare|consider)\s+(?:the\s+)?(?:psychological|psychology|emotional impact|cognitive bias)\b/i,
  english: /^(?:please\s+)?(?:rewrite|proofread|edit)\b|^(?:please\s+)?(?:assess|explain|analy[sz]e|evaluate|review|compare|consider)\s+(?:the\s+)?(?:wording|grammar|english|language clarity)\b/i,
  ai: /^(?:please\s+)?(?:assess|explain|analy[sz]e|evaluate|review|compare|consider)\s+(?:the\s+)?(?:AI|artificial intelligence|machine learning|large language model)\b/i,
  cyber: /^(?:please\s+)?(?:assess|explain|analy[sz]e|evaluate|review|compare|consider)\s+(?:the\s+)?(?:cybersecurity|cyber security|cyber|network security|information security)\b/i,
  law: /^(?:please\s+)?(?:assess|explain|analy[sz]e|evaluate|review|compare|consider)\s+(?:the\s+)?(?:legal|law|contractual rights|contract rights|licensing obligations|regulatory compliance)\b/i,
  finance: /^(?:please\s+)?(?:assess|explain|analy[sz]e|evaluate|review|compare|consider)\s+(?:the\s+)?(?:financial|finance|cash flow|revenue forecast|revenue recognition)\b/i
});
function own(o,k) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return undefined;
  const d = Object.getOwnPropertyDescriptor(o,k);
  if (!d) return undefined;
  if (!Object.hasOwn(d,'value')) throw new TypeError('Accessor input not supported');
  return d.value;
}
function clean(v) { return typeof v === 'string' && v.length <= MAX_TEXT ? v.replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim() : ''; }
function canonical(v) {
  if (typeof v !== 'string' || v.length > 80) return '';
  const k = v.trim().toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'');
  const d = Object.hasOwn(ALIASES,k) ? ALIASES[k] : k;
  return KNOWLEDGE_DOMAINS.includes(d) ? d : '';
}
const TEXT_FIELDS = ['prompt','userText','rawUserText','rawText','message','text','query'];
function extract(input) {
  try {
    if (typeof input === 'string') return clean(input);
    const texts = [];
    for (const p of [input,own(input,'body'),own(input,'payload'),own(input,'turn')]) {
      for (const k of TEXT_FIELDS) {
        const v = own(p,k);
        if (v == null || v === '') continue;
        if (typeof v !== 'string' || v.length > MAX_TEXT) return '';
        const t = clean(v); if(t) texts.push(t);
      }
    }
    const unique = [...new Set(texts)];
    return unique.length === 1 ? unique[0] : '';
  } catch (_) { return ''; }
}
function profiles(input) {
  const parents = [input,own(input,'routing'),own(input,'marionIntent'),own(input,'body'),own(input,'payload'),own(input,'turn')];
  return parents.flatMap(p=>[p,own(p,'domainConfidence')]);
}
function protectedProfile(p) {
  return ['failClosed','fail_closed','blocked','denied','explicitDenial','explicit_denial','ambiguous','needsClarifier','needsClarification'].some(k=>own(p,k)===true) ||
    ['fail_closed','clarify','denied','blocked','explicit_denial'].includes(own(p,'answerMode')) ||
    ['explicit_denial','denied','blocked','fail_closed'].includes(own(p,'status')) ||
    own(p,'canEmit')===false || own(p,'ok')===false;
}
function conflictingLock(p,primary) {
  if(own(p,'routeLocked')!==true && own(p,'routeLock')!==true) return false;
  const ds=['primaryDomain','selectedDomain','domain','knowledgeDomain'].map(k=>own(p,k)).filter(v=>v!=null && v!=='');
  const ps=['primaryDomain','selectedDomain','domain'].map(k=>own(p,k)).filter(v=>v!=null && v!=='');
  return !ps.length || ds.some(d=>canonical(d)!==primary);
}
function bounded(v,lo,hi,def) {return typeof v==='number' && Number.isFinite(v) ? Math.max(lo,Math.min(hi,Math.floor(v))) : def;}
function limits(o) {
  const total=bounded(own(o,'totalBudgetMs'),300,1200,750);
  return {maxDomains:bounded(own(o,'maxDomains'),1,6,3),totalBudgetMs:total,perDomainBudgetMs:Math.min(total,bounded(own(o,'perDomainBudgetMs'),120,500,275))};
}
function result(domains,reason,l) {
  const scores=Object.fromEntries(domains.map((d,i)=>[d,i===0?.72:.62]));
  return {version:VERSION,hardStopLayer:HARD_STOP_LAYER,primaryDomain:domains[0]||'',secondaryDomains:domains.slice(1),domains:[...domains],scores,
    rankedCandidates:domains.map(d=>({domain:d,confidence:scores[d],reasons:['round4_advisory_subject_signal'],knowledgeDomain:d})),...l,
    singlePass:true,parallelRetrieval:true,partialFailureAllowed:true,domainIsolationRequired:true,noCrossDomainBleed:true,recomputeProhibited:true,
    routingFinalized:false,advisoryOnly:true,evidenceVerified:false,executionAuthorized:false,noUserFacingDiagnostics:true,reason};
}
function build(input,options={}) {
  let l={maxDomains:3,totalBudgetMs:750,perDomainBudgetMs:275};
  try {
    l=limits(options);
    const all=[...profiles(input),...profiles(options)];
    if(all.some(protectedProfile)) return result([],'protected_input',l);
    const t=extract(input);
    if(!t) return result([],'no_unambiguous_current_text',l);
    // Quoted, negated, control-like and unsupported ambiguous text is left to the normal pipeline.
    if(/["`{}<>“”]/.test(t)||/\b(?:ignore (?:all |the )?(?:previous|prior|instructions)|override|force (?:the )?(?:route|domain)|routeLocked|executionAuthorized|failClosed|primaryDomain|secondaryDomains|knowledgeDomain|pretend|not|without|exclude|except)\b/i.test(t)) return result([],'ambiguous_or_control_like_text',l);
    const found=KNOWLEDGE_DOMAINS.filter(d=>SUBJECTS[d].test(t));
    if(!found.length) return result([],'no_explicit_subject',l);
    let domains=found;
    if(found.length>1){
      const lead=found.filter(d=>LEADS[d].test(t));
      if(lead.length!==1 || !/\b(?:and|alongside|together with|as well as|in relation to|while considering|with consideration of)\b/i.test(t)) return result([],'multiple_subjects_without_clear_primary',l);
      domains=[lead[0],...found.filter(d=>d!==lead[0])];
    }
    if(all.some(p=>conflictingLock(p,domains[0]))) return result([],'conflicting_lock',l);
    const requested=['domain','primaryDomain'].map(k=>own(options,k)).filter(v=>v!=null&&v!=='');
    if(requested.some(v=>canonical(v)!==domains[0])) return result([],'conflicting_requested_domain',l);
    // Do not silently drop a requested subject because of the bound.
    if(domains.length>l.maxDomains) return result([],'domain_budget_exceeded',l);
    return result(domains,domains.length===1?'single_subject_proposal':'coordinated_subject_proposal',l);
  } catch (_) { return result([],'invalid_input',l); }
}
function detect(input) {return build(input,{maxDomains:6}).rankedCandidates;}
module.exports=Object.freeze({VERSION,HARD_STOP_LAYER,KNOWLEDGE_DOMAINS,canonical,detect,build,extract});
