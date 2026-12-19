"use strict";
const fs=require('fs'),path=require('path'),crypto=require('crypto');
// Legacy installations need not ship the optional vector model.
// Its absence never establishes a typed premise.
function parseVectorTask(query,title){
 try { return require('./operationSemanticEntailment.js').parseVectorTask(query,title); }
 catch { return null; }
}
const ROOT=path.resolve(__dirname,'../../Domains/technical');
const PIN='bb4b060e4e90cad81f3e848c1c2c3cbe222cd249495183bb98e093562d9987df';
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function read(name){const p=path.join(ROOT,name);for(let x=p;;x=path.dirname(x)){if(fs.lstatSync(x).isSymbolicLink())throw Error('symlink_rejected');if(x===path.dirname(x))break;}const fd=fs.openSync(p,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW||0));try{const st=fs.fstatSync(fd);if(!st.isFile()||st.size>2097152)throw Error('invalid_file');const b=Buffer.alloc(st.size);let n=0;while(n<b.length){const r=fs.readSync(fd,b,n,b.length-n,null);if(!r)throw Error('short_read');n+=r}if(fs.fstatSync(fd).size!==st.size)throw Error('size_changed');return b;}finally{fs.closeSync(fd)}}
function load(){try{const m=read('manifest.json');if(hash(m)!==PIN)throw Error('manifest_integrity');const manifest=JSON.parse(m);if(manifest.domain!=='technical'||manifest.schema!=='marion.technical.inventory/1'||manifest.files.length!==1||manifest.files[0].path!=='knowledge.json')throw Error('manifest_schema');const b=read('knowledge.json');if(hash(b)!==manifest.files[0].sha256)throw Error('content_integrity');const data=JSON.parse(b);const records=data.records;if(!Array.isArray(records)||!records.length||records.length>200)throw Error('record_count');const ids=new Set();for(const r of records){if(!r||r.domain!=='technical'||typeof r.id!=='string'||ids.has(r.id)||typeof r.title!=='string'||typeof r.content!=='string'||!r.content.trim()||!Array.isArray(r.keywords)||!r.keywords.length||!r.keywords.every(k=>typeof k==='string'&&k.trim())||!r.provenance||!/^https:\/\//.test(r.provenance.url)||typeof r.applicability!=='string')throw Error('record_schema');ids.add(r.id)}return {ok:true,manifest,records,root:ROOT,manifestPath:path.join(ROOT,'manifest.json'),file:path.join(ROOT,'knowledge.json')};}catch(e){return {ok:false,records:[],root:ROOT,manifestPath:'',error:e.message};}}
// Bounded, deterministic lexical-concept relevance over the integrity-pinned corpus.
// These are general language equivalences, not scenario or record-specific rules.
const STOP=new Set(`a an the and or of to for from in on at by with as is are was were be been being can could should would will may might must do does did how why what when where which who it its they them their we our you your my this that these those some any all each other same different explain describe compare contrast discuss tell about please help use using work works get make show mean meaning right correct true not no never always only every govern application instead before after while during than if then so there into across per`.split(' '));
const GROUPS=[
 ['persist','durable','durability','persistence'],
 ['probabilistic','probability','probabilities'],
 ['cache','caching','remember'],
 ['retain','retention'],
 ['absent','absence','nonexistent','missing','unavailable'],
 ['repeat','repeated','repeatedly','retry','retries','retried'],
 ['prove','proof','proofs','verify','verification','authenticate','authentication'],
 ['report','reported','reporting','reports'],
 ['change','changes','changed','modify','modified','modification'],
 ['insert','insertion','insertions','inserted','inserting'],
 ['order','ordered','ordering'],
 ['participant','participants'],
 ['effect','effects'],
 ['request','requests','requested'],
 ['name','names'],
 ['send','sending','sent'],
 ['counter','counters'],
 ['validate','validation','validating','validator','validators'],
 ['concurrent','concurrency','concurrently'],
 ['observe','observable','observed','visible','visibility'],
 ['false','falsely'],
 ['record','records'],
 ['membership','member','members'],
 ['fresh','freshness'],
 ['resolve','resolver','resolvers','resolution'],
 ['hash','hashed','hashes','hashing'],
 ['flush','flushed','flushing'],
 ['page','pages'],
 ['tree','trees'],
 ['signal','signals'],
 ['level','levels'],
 ['event','events'],
 ['filter','filters'],
 ['transaction','transactions'],
 ['window','windows']
];
const NORMAL=new Map(GROUPS.flatMap(g=>g.map(w=>[w,g[0]])));
function norm(s){return String(s).normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
function term(w){
 if(NORMAL.has(w))return NORMAL.get(w);
 // Conservative regular plural normalization; no arbitrary substring matching.
 if(w.length>4&&w.endsWith('ies'))return w.slice(0,-3)+'y';
 if(w.length>3&&w.endsWith('s')&&!/(?:ss|us|is|ics)$/.test(w))return w.slice(0,-1);
 return w;
}
function words(s){return new Set(norm(s).split(' ').filter(w=>w.length>1&&!STOP.has(w)).map(term));}
// Purpose-aware lexical gate: match the requested output type or a declarative
// label, not any occurrence of an unrelated noun in a technical question.
function intentText(q){return q.replace(/^(?:(?:please|kindly) |(?:can|could|would|will) you |i (?:want|need) you to )+/,'');}
function nonTechnicalIntent(q){
 const text=intentText(q);
 if(/^(?:translate|transliterate|spell|pronounce)\b/.test(text))return true;
 const creative=text.match(/^(?:write|compose|draft|create|suggest|design|print|make|render|show) (?:me )?(?:(?:a|an|the|some|new|short|brief|simple|beautiful|funny|original|custom) )*(?:poem|lyrics|song|logo|slogan|poster|painting|artwork|fiction|novel|story|font)\b(.*)$/);
 // A creative-media noun can modify a technical artifact rather than name
 // the requested output (e.g. media metadata, format, cache, service).
 if(creative&&!/^ (?:metadata|cache|database|api|server|client|service|endpoint|index|file|parser|protocol|format|pipeline|player|stream|storage|application|system|decoder|encoder|processing)\b/.test(creative[1]))return true;
 if(/^(?:print|render|show|display|make|design|i (?:need|want|would like))\b/.test(text)&&/\b(?:phrase|words?|term|text|label)\b/.test(text)&&/\b(?:font|t shirt|poster|logo|decorative|typography|calligraphy)\b/.test(text))return true;
 // Questions asking for the name of a technical concept are not assertions
 // that a concept's label is a surname or artistic title.
 const interrogative=/^(?:what|which|how|why|when|where|who|is|are|does|do|can|could|would|should|explain|describe|define|compare|contrast|discuss|analyze|diagnose)\b/.test(text);
 if(!interrogative&&/\b(?:is|was|are|were|has|have|had) (?:the |a |an |my |our |its |their )?(?:surname|nickname|title|name|band name|stage name)\b/.test(text))return true;
 if(!interrogative&&/\b(?:is|was|are|were) (?:called|named|titled)\b/.test(text))return true;
 if(!interrogative&&/\b(?:surname|nickname|title|name|label) (?:is|was|are|were|will be)\b/.test(text))return true;
 if(/\b(?:sculpture|painting|band|song|novel|book|album|film|movie|story|artwork|poem|logo) (?:called|named|titled)\b/.test(text))return true;
 if(/\b(?:called|named|titled)\b/.test(text)&&/\b(?:sculpture|painting|band|song|novel|book|album|film|movie|story|artwork|poem|logo)\b/.test(text)&&!interrogative)return true;
 if(/\b(?:surname|nickname)\b/.test(text)&&/\b(?:attendance|guest|roster|sheet|list)\b/.test(text)&&!interrogative)return true;
 return false;
}
function queryParts(q){
 const text=intentText(q);
 const compare=text.match(/^(?:compare|contrast|differentiate|distinguish) (.+)$/)||text.match(/^(?:what is|explain|describe) (?:the )?difference between (.+)$/);
 if(!compare)return [q];
 // Explicit coordinated comparisons are independent evidence requests. A
 // long second subject must not dilute the relevance of the first subject.
 const pieces=compare[1].split(/\s+(?:and|versus|vs|with)\s+/).filter(x=>words(x).size>0);
 return pieces.length>1?pieces:[q];
}
function relevanceForPart(part,record){
 const rt=words([record.title,...record.keywords,record.content,record.applicability].join(' '));
 const qt=words(part),hits=[...qt].filter(w=>rt.has(w));
 const phrase=[record.title,...record.keywords].some(k=>(' '+part+' ').includes(' '+norm(k)+' '));
 const coverage=hits.length/Math.max(1,qt.size);
 const matched=phrase||(hits.length>=2&&(coverage>=0.45||hits.length>=3));
 return {matched,phrase,hits,coverage,score:matched?Math.min(14,(phrase?6:0)+hits.length+4*coverage):0,reason:phrase?'explicit_concept':'concept_overlap'};
}
function eligibleQuery(query){
 if(typeof query!=='string'||query.length>8192)return '';
 const q=norm(query);return !q||nonTechnicalIntent(q)?'':q;
}
function eligibleRecord(r){return r&&r.domain==='technical'&&typeof r.title==='string'&&Array.isArray(r.keywords)&&r.keywords.length>0&&r.keywords.every(k=>typeof k==='string'&&k.trim())&&!!r.title.trim()&&typeof r.content==='string'&&!!r.content.trim()&&typeof r.applicability==='string'&&!!r.applicability.trim();}
function relevance(query,record){
 const q=eligibleQuery(query);
 if(!q||!eligibleRecord(record))return {matched:false,score:0,reason:'ineligible_query_or_record'};
 return queryParts(q).map(part=>relevanceForPart(part,record)).sort((a,b)=>Number(b.matched)-Number(a.matched)||b.score-a.score)[0];
}
// Select from the already verified corpus as a set, independently per
// coordinated comparison subject. A candidate supported only by a strict
// subset of another candidate's matched terms supplies no additional query
// coverage. Retain explicitly named concepts and non-subsumed candidates;
// never infer factual sufficiency or truth from these lexical signals.
function select(query,records){
 const q=eligibleQuery(query);
 if(!q||!Array.isArray(records))return [];
 const pool=records.filter(eligibleRecord),selected=new Set();
 for(const part of queryParts(q)){
  const hits=pool.map(record=>({record,...relevanceForPart(part,record)})).filter(x=>x.matched);
  for(const hit of hits){
   const subsumed=!hit.phrase&&hits.some(other=>other!==hit&&other.hits.length>hit.hits.length&&hit.hits.every(w=>other.hits.includes(w)));
   // Protocol scope disambiguates incidental lexical overlap. Never suppress
   // an explicitly named competing mechanism or a query naming both protocols.
   const protocol = /\b(?:http|dns|tcp)\b/i.exec(hit.record.title)?.[0].toLowerCase();
   const scoped = [...new Set(part.match(/\b(?:http|dns|tcp)\b/g)||[])];
   const otherProtocol = !hit.phrase && protocol && scoped.length===1 && scoped[0]!==protocol &&
     hits.some(other=>new RegExp('\\b'+scoped[0]+'\\b','i').test(other.record.title));
   if(!subsumed&&!otherProtocol)selected.add(hit.record);
  }
 }
 return pool.filter(record=>selected.has(record));
}
// Backwards-compatible individual-record relevance predicate. The two runtime
// technical retrieval surfaces use select() for corpus-relative discrimination.
function match(query,record){return relevance(query,record).matched;}
// D3A22.2: bounded applicability interpretation of the pinned technical corpus.
// A query supplies assumptions, not independently verified facts. No assessment
// grants authority to execute or certifies a user's infrastructure. Rules below
// describe record-specific capabilities and prerequisites, not test questions.
const RULES = Object.freeze({
 'Write-ahead logging': {
  atomicHypothesis:/^(?:durable (?:log|storage) flush|durable flush)$/,
  prerequisiteSubject:/\b(?:flush\w*|durab\w*|storage|log\w*|engine|persist\w*)\b/,
  requiredCondition:/(?:durable\s+(?:log|storage)\s+flush|durable\s+flush|durable\s+(?:log|storage))/,
  scope:/\b(?:crash|recovery|recover\w*|replay|durability|durable commit|persist\w* changes)\b/,
  prerequisites:/\b(?:(?:durable|storage|log)\s+(?:log\s+)?flush(?:\s+(?:behavior|behaviour|configuration|guarantees?))?[^.;?!]{0,40}\b(?:verified|guaranteed|confirmed|enabled|ensured)|(?:verified|guaranteed|confirmed)\s+(?:durable\s+)?(?:log|storage)\s+flush)\b/,
  exclusion:/\b(?:flush(?:\s+(?:behavior|guarantees?))?\s+(?:is\s+)?(?:disabled|not durable)|(?:volatile|non durable)\s+(?:log|storage))\b/,
  assertions:[{key:'durability',positive:/\b(?:log|logged (?:changes|records))\b[^.;?!]{0,65}\b(?:surviv\w*|withstand\w*)\s+(?:a\s+)?(?:power (?:loss|failure)|crash|restart)\b/,negative:/\b(?:log|logged (?:changes|records))\b[^.;?!]{0,65}\b(?:does not|do not|cannot|can not|fails? to)\s+(?:surviv\w*|withstand\w*)\b|\b(?:log|storage)\s+(?:(?:is|are|remains?|was)\s+)?(?:volatile|non durable)\b/}],
  requirement:'Durable log flush under the database engine and storage configuration.'
 },
 'Bloom filters': {
  prerequisiteSubject:/\b(?:filter\w*|insert\w*|counting|delet\w*|membership)\b/,
  requiredCondition:/(?:intact\s+filter|same\s+intact\s+filter|standard\s+insertion\s+only\s+(?:bloom\s+)?filter)/,
  scope:/\b(?:membership|member\w*|probabilistic (?:query|test|membership)|false positive\w*|false negative\w*)\b/,
  objectiveExclusion:/\b(?:proof\w*|trusted root|cryptographic verification)\b/,
  prerequisites:/\b(?:insertion only|insert only|intact filter|same intact filter)\b/,
  exclusion:/\b(?:delet\w*|remov\w*|(?:uses?|using|employs?|employing|has|is|with)\s+(?:a\s+)?counting\s+(?:variant|bloom filter))\b/,
  capabilityOnly:/\b(?:false positive\w*|probabilistic membership)\b/,
  unsupportedGuarantee:/\b(?:prov\w*|certif\w*|guarantee\w*|establish\w*)\b[^.;?!]{0,45}\b(?:membership|presence|present)\b[^.;?!]{0,35}\b(?:certainty|certain|conclusively|without (?:any )?false positives)\b/,
  requirement:'Standard insertion-only intact filter; deletion needs a different structure.'
 },
 'Vector clocks': {
  implicitModelOperation:'componentwise_partial_order',
  prerequisiteSubject:/\b(?:identit\w*|identifiers?|ids|participants?|replicas?|nodes?|processes)\b/,
  requiredCondition:/(?:(?:fixed|stable|managed|unique)\s+participant\s+identities|participant\s+identities)/,
  scope:/\b(?:causal|causality|concurrent events|partial order|event ordering)\b/,
  prerequisites:/\b(?:(?:fixed|stable|managed|unique)\s+participant identities|participant identities\s+(?:are\s+)?(?:fixed|stable|managed|unique)|identities\s+(?:are\s+)?(?:managed|fixed|stable))\b/,
  exclusion:/\b(?:(?:reused|colliding|unstable)\s+(?:participant\s+)?identities|(?:participant\s+)?identities\s+(?:are\s+|get\s+|were\s+|may be\s+)?(?:reused|colliding|unstable)|total order)\b/,
  assertions:[{key:'identity_stability',positive:/\b(?:replica|participant|node|process)\s+(?:identifiers|identities|ids)\s+(?:(?:are|remain|stay|were)\s+)?(?:stable|fixed|unique|unchanged)\b/,negative:/\b(?:identifiers|identities|ids)\s+(?:(?:are|were|get|have been)\s+)?(?:reused|reassigned|recycled)\b[^.;?!]{0,40}\b(?:without coordination|without management|uncoordinated)\b|\b(?:identifiers|identities|ids)\s+(?:(?:are|remain|stay|were)\s+)?(?:not (?:stable|fixed|unique|unchanged)|unstable|colliding)\b/}],
  requirement:'Fixed or correctly managed participant identities.'
 },
 'HTTP idempotency': {
  prerequisiteSubject:/\b(?:parameters?|outcomes?|binding|retention|contract|deduplicat\w*)\b/,
  requiredCondition:/(?:retained\s+outcomes?|bound\s+(?:request\s+)?parameters?|parameter\s+binding|outcome\s+retention)/,
  scope:/\b(?:repeat\w*|retr(?:y|ies|ied)|deduplicat\w*|intended effect)\b/,
  prerequisites:/\b(?:bind\w*[^.;?!]{0,45}parameters?[^.;?!]{0,65}retain\w*[^.;?!]{0,25}outcomes?|retain\w*[^.;?!]{0,25}outcomes?[^.;?!]{0,65}bind\w*[^.;?!]{0,45}parameters?)\b/,
  exclusion:/\b(?:payment\w*|charg\w*)\b/,
  prerequisiteExclusion:/\b(?:not|never|cannot|can not|unable to|fails? to)\s+(?:bind\w*|retain\w*)\b|\b(?:parameters?|outcomes?)\s+(?:are\s+|is\s+)?not\s+(?:bound|retained)\b/,
  requirement:'Payment retry deduplication requires a service contract binding parameters and retaining outcomes; method semantics alone are insufficient.'
 },
 'DNS negative caching': {
  prerequisiteSubject:/\b(?:ttl|lifetime|time to live|resolver|negative (?:response|answer))\b/,
  requiredCondition:/(?:(?:valid|unexpired)\s+(?:nxdomain\s+)?ttl)/,
  scope:/\b(?:nxdomain|negative (?:dns )?(?:cach\w*|response\w*|answer\w*)|dns resolver reuse)\b/,
  prerequisites:/\b(?:(?:valid|unexpired|verified|confirmed)\s+(?:nxdomain\s+)?ttl|ttl\s+(?:remains\s+|is\s+)?(?:valid|unexpired|verified|confirmed))\b/,
  exclusion:/\b(?:expired|invalid)\s+ttl\b/,
  assertions:[{key:'ttl_validity',positive:/\b(?:lifetime|ttl|time to live)\s+(?:has|have|had|is)\s+not\s+(?:yet\s+)?(?:elapsed|expired|run out)\b/,negative:/\b(?:ttl|lifetime|time to live)\s+(?:(?:has|have|had|is|was|now|already)\s+)*(?:expired|elapsed|run out)\b/}],
  temporalPrerequisite:{
   key:'ttl_validity',
   entity:/\b(?:new|replacement|fresh|subsequent)\s+(?:negative\s+)?(?:dns\s+)?(?:response|answer)\b/,
   current:/\b(?:now|currently|since|today)\b/,
   historical:/\b(?:yesterday|previously|earlier|last (?:week|month|night)|prior)\b/,
   differentEntity:/\b(?:different|another|unrelated)\s+(?:dns\s+)?(?:query|name|resolver|domain)\b/,
   assumption:'The new response is treated as relevant to the same query and resolver; this relationship is query-stated or assumed, not independently verified.'
  },
  requirement:'A negative DNS response within the resolver’s applicable TTL rules.'
 },
 'Transaction isolation': {
  prerequisiteSubject:/\b(?:isolation|serializ\w*|database|engine|semantics)\b/,
  requiredCondition:/(?:serializable\s+(?:semantics|isolation))/,
  scope:/\b(?:concurrent transaction\w*|transaction isolation|serial\w*|concurrent anomal\w*|isolation level)\b/,
  prerequisites:/\b(?:serializable\s+(?:semantics|isolation)\s+(?:are\s+|is\s+)?(?:verified|confirmed|enforced)|verified serializable\s+(?:semantics|isolation)|serializable[^.;?!]{0,100}\b(?:verified engine semantics|engine semantics\s+(?:are\s+|is\s+)?(?:verified|confirmed)))\b/,
  exclusion:/\b(?:read uncommitted|non serializable)\b/,
  requirement:'The actual database and its isolation-level semantics must support the requested guarantee.'
 },
 'TCP congestion control': {
  prerequisiteSubject:/\b(?:algorithm|implementation|congestion|sending rate)\b/,
  requiredCondition:/(?:congestion\s+(?:control\s+)?algorithm)/,
  scope:/\b(?:congestion|sending rate|congestion window)\b/,
  prerequisites:/\b(?:classic tcp congestion control|verified congestion algorithm)\b/,
  exclusion:/\b(?:receive window|receiver flow control)\b/,
  capabilityOnly:/\bcongestion window\b[^.;?!]{0,80}\bsending rate\b|\bsending rate\b[^.;?!]{0,80}\bcongestion window\b/,
  requirement:'Applicable TCP congestion-control implementation; receive-window flow control is separate.'
 },
 'Merkle trees': {
  prerequisiteSubject:/\b(?:root|trust|construction|hash (?:algorithm|scheme)|tree structure)\b/,
  requiredCondition:/(?:trusted\s+root)/,
  scope:/\b(?:membership|inclusion|leaf (?:proof\w*|integrity)|hash tree integrity)\b/,
  prerequisites:/\b(?:trusted root|root\s+(?:is\s+)?(?:trusted|verified))\b/,
  contradictedPrerequisite:/\b(?:untrusted root|root\s+(?:is\s+)?(?:not\s+trusted|untrusted))\b/,
  exclusion:/\b(?:source (?:data )?(?:truth|correctness|accurac\w*)|(?:original|input|source)\s+(?:input\s+)?(?:facts|data)\s+(?:were\s+|are\s+|is\s+)?(?:true|correct|accurate))\b/,
  assertions:[{key:'root_trust',positive:/\broot\s+(?:(?:has|have|had|is|was|been|independently|externally)\s+)*(?:authenticated|validated|verified|trusted)\b|\b(?:root )?trust\s+(?:is\s+)?(?:confirmed|established|verified)\b/},{key:'construction_match',negative:/\b(?:incompatible|mismatched|different)\s+(?:tree construction|hash (?:scheme|algorithm)|tree structure)\b|\b(?:tree construction|construction|hash (?:scheme|algorithm)|tree structure)\s+(?:(?:does|do|is|are)\s+)?(?:not match|not compatible|mismatch\w*|differs?|incompatible|different)\b/}],
  requirement:'A trusted root and matching tree construction support inclusion, not independent source truth.'
 },
 'HTTP caching': {
  prerequisiteSubject:/\b(?:freshness|cache control|http (?:cache|response)|revalidation|validation rules)\b/,
  requiredCondition:/(?:(?:valid|applicable)\s+freshness\s+rules)/,
  scope:/\b(?:http (?:response\w*|cach\w*)|cache control|cache freshness|freshness rules|response reuse|revalidation|conditional request\w*)\b/,
  prerequisites:/\b(?:freshness rules\s+(?:allow|permit|are satisfied)|freshness\s+(?:is\s+)?(?:verified|valid)|fresh\s+http response|http cache freshness|fresh http responses)\b/,
  prerequisiteExclusion:/\b(?:freshness rules\s+(?:do not|cannot|can not|never)\s+(?:allow|permit)|freshness rules\s+(?:forbid|prohibit)|freshness\s+(?:is\s+)?expired|cache control\s+(?:forbids|prohibits)\s+reuse)\b/,
  exclusion:/\b(?:non http|no http semantics|(?:arbitrary|unrelated|every|all)\s+(?:application\s+)?(?:memory\s+)?cach\w*|application (?:memory cache|map))\b/,
  requirement:'HTTP cache semantics and applicable freshness or validation rules, not arbitrary application caching.'
 }
});
const MISSING = /\b(?:unknown|unspecified|undisclosed|not (?:yet )?(?:established|known|verified|specified|confirmed)|not been (?:established|verified|confirmed)|no information|uncertain|not provided|not guaranteed|not durable|not trusted|not managed|not fixed|cannot verify|unverified|unconfirmed|never (?:established|verified|confirmed|known|specified)|not yet (?:established|verified|confirmed|known|specified))\b/;
const CONDITIONAL = /\b(?:if|provided that|assume|assuming|suppose|supposing|hypothetically|on condition that|as long as|subject to)\b/;
function assessmentText(s){return String(s).normalize('NFKC').toLowerCase().replace(/[-–—]/g,' ').replace(/[^a-z0-9 .?!;,]+/g,' ').replace(/\s+/g,' ').trim();}
function explicitRecord(q,r){return [r.title,...r.keywords].some(k=>(' '+norm(q)+' ').includes(' '+norm(k)+' '));}
// A comparison with a stated objective can rank competing mechanisms. Without
// an objective, a comparison alone says nothing about their applicability.
function comparisonObjective(q){const task=q.match(/\b(?:the )?(?:task|objective|goal|purpose)\s+is\s+([^.;?!]+)/);if(task)return task[1];const prefix=q.match(/^for\s+(.+?),?\s*\b(?:compare|contrast|differentiate|distinguish)\b/);if(prefix)return prefix[1].trim();const suffix=q.match(/^(?:compare|contrast|differentiate|distinguish)\s+[^.;?!]+?\s+(?:and|versus|vs|with)\s+[^.;?!]+?\s+for\s+([^.;?!]+)/);return suffix?suffix[1].trim():'';}
function localContext(q,record,records){
 // When independent named concepts have their own clauses, keep their
 // prerequisites local. Do not let another record's assumptions leak across.
 const parts=q.split(/\s+and\s+(?=(?:assess\s+)?[a-z])/);if(parts.length<2)return q;
 const named=parts.map(p=>({p,records:records.filter(r=>explicitRecord(p,r))}));
 if(named.filter(x=>x.records.length).length<2)return q;
 const local=named.filter(x=>x.records.some(r=>r.title===record.title));
 return local.length===1?local[0].p:q;
}
// A negative mention is not a request to perform the excluded operation.
// This is intentionally bounded lexical negation, not a general entailment engine.
function unnegatedMention(pattern,text){
 const re=new RegExp(pattern.source,pattern.flags.includes('g')?pattern.flags:pattern.flags+'g');
 return [...text.matchAll(re)].some(m=>!/(?:\bno|\bnot|\bnever|\bwithout|\bexcluding|\bavoid(?:ing)?)\s+(?:(?:any|the|a|an)\s+)?$/.test(text.slice(Math.max(0,m.index-48),m.index)));
}
// Prefer the explicit requested operation over preceding factual premises.
// Generic 'is it applicable?' follow-ups retain their local factual context.
function operationText(local){
 const clauses=local.split(/[.!?;]+/).map(p=>p.trim()).filter(Boolean);
 const last=clauses.at(-1)||local;
 if(clauses.length>1&&/^(?:can|could|does|do|is|are|will|would|should|how|what|why)\b/.test(last)&&
    !/^(?:is|are) (?:it|this|that|they|these|those|the (?:mechanism|evidence|technique)) (?:applicable|appropriate|supported|valid)$/.test(last))return last;
 return local;
}
// Shared explicit-absence grammar over the record's named required condition.
// Epistemic modifiers (unverified, unknown, no evidence of) do not mean absence.
function explicitAbsence(rule,local){
 if(!rule.requiredCondition)return false;
 const condition=rule.requiredCondition.source;
 const prefix=new RegExp('\\b(?:no|without|lack(?:s|ing)?)\\s+(?:(?:a|an|the|any)\\s+)?'+condition+'\\b','g');
 const suffix=new RegExp('\\b'+condition+'\\s+(?:(?:is|are)\\s+)?(?:absent|missing|unavailable)\\b','g');
 return [...local.matchAll(prefix),...local.matchAll(suffix)].some(m=>!/(?:\bnot|\bnever|\bnot known to be|\bnot confirmed to be)\s*$/.test(local.slice(Math.max(0,m.index-50),m.index)));
}
// Context operators apply to each local proposition, not to record IDs or
// benchmark sentences. Assertions are query-stated, never verified facts.
const UNCERTAIN_ASSERTION=/\b(?:no (?:evidence|proof|confirmation|assurance|guarantee) (?:of|for|that)|(?:whether|if)\b[^.;?!]{0,90}\b(?:unresolved|unknown|unclear|undetermined|unsettled)|(?:remains?|is) (?:unresolved|unclear|unsettled)|not (?:yet )?(?:guaranteed|established|verified|confirmed|known|proven)|cannot (?:confirm|establish|verify|guarantee)|(?:cannot|do not|does not) know)\b/;
const DENIED_ABSENCE=/\b(?:not (?:true|correct|established) that|deny that|it is false that)\s+(?:[a-z]+\s+){0,4}(?:lack\w*|(?:have|has) no|(?:do|does) not have)\b/;
// Resolve only an explicitly introduced current replacement of a prior entity.
// Keep the historical proposition in the internal ledger; do not reinterpret
// the expired entity as valid. Do not assume a different query's result, an
// uncertain replacement, or a hypothetical replacement supersedes anything.
function replaceHistoricalPrerequisite(rule,clause,modality,propositions,index){
 const t=rule.temporalPrerequisite;
 if(!t||modality!=='asserted'||!unnegatedMention(t.entity,clause)||!t.current.test(clause)||
    t.differentEntity.test(clause)||!rule.prerequisites.test(clause)||
    /\b(?:no|not|without)\s+(?:(?:a|an|the)\s+)?(?:new|replacement|fresh|subsequent)\b/.test(clause))return false;
 let replaced=false;
 for(const p of propositions){
  if(p.key===t.key&&p.state==='contradicted'&&p.temporal==='historical'&&p.supersededBy==null){
   p.supersededBy=index;replaced=true;
  }
 }
 return replaced;
}
function prerequisiteContext(rule,local){
 // Clause-level propositions retain their record-specific subject, assertion
 // modality and chronological position. An unrelated subject does not become
 // uncertainty about the required technical condition.
 const clauses=local.split(/(?:[.;?!]+|\b(?:but|however|nevertheless|although)\b)/).map(x=>x.trim()).filter(Boolean);
 const propositions=[];
 let replacementApplied=false;
 for(const [index,clause] of clauses.entries()){
  const epistemic=UNCERTAIN_ASSERTION.test(clause)||MISSING.test(clause);
  const hypothetical=CONDITIONAL.test(clause)||/\b(?:were|would be) available\b/.test(clause);
  const modality=epistemic?'unknown':hypothetical?'hypothetical':'asserted';
  if(replaceHistoricalPrerequisite(rule,clause,modality,propositions,index))replacementApplied=true;
  const deniedAbsence=DENIED_ABSENCE.test(clause);
  // A single, explicitly assumed named condition is hypothetical, not verified.
  const assumed=clause.match(/^(?:assume|assuming|suppose|supposing|hypothetically)\s+(?:that\s+)?(.+)$/);
  const atomic=!!(assumed&&hypothetical&&!epistemic&&rule.atomicHypothesis?.test(assumed[1]));
  const knownPositive=rule.prerequisites.test(clause)||atomic;
  const isAbsent=!deniedAbsence&&explicitAbsence(rule,clause);
  const contradicted=!UNCERTAIN_ASSERTION.test(clause)&&!!rule.contradictedPrerequisite?.test(clause);
  const add=(key,state,temporal='unspecified')=>propositions.push({key,state,modality,index,temporal,supersededBy:null});
  const affirmativeState=modality==='asserted'?'satisfied':modality;
  const negativeState=state=>hypothetical?'hypothetical_absence':state;
  if(isAbsent)add('required_condition',negativeState('absent'));
  if(contradicted)add('required_condition',negativeState('contradicted'));
  if(knownPositive&&!isAbsent&&!contradicted&&!deniedAbsence)add('required_condition',affirmativeState);
  for(const a of rule.assertions||[]){
   if(a.negative?.test(clause)&&!epistemic){
    const t=rule.temporalPrerequisite;
    const historical=t?.key===a.key&&t.historical.test(clause)&&!t.current.test(clause);
    add(a.key,negativeState('contradicted'),historical?'historical':'unspecified');
   }
   if(a.positive?.test(clause))add(a.key,affirmativeState);
  }
  // Epistemic qualifiers require a subject link. Generic references to a
  // required condition remain conservative; a separate unrelated clause does
  // not contaminate all evidence. This is bounded lexical binding, not full
  // syntactic analysis or reference resolution.
  if(epistemic){
   const linked=knownPositive||rule.requiredCondition?.test(clause)||rule.prerequisiteSubject.test(clause)||
      rule.assertions?.some(a=>a.positive?.test(clause)||a.negative?.test(clause))||/\b(?:prerequisites?|required conditions?)\b/.test(clause);
   if(linked)add('required_condition','unknown');
  }
 }
 const active=propositions.filter(p=>p.supersededBy==null);
 const has=state=>active.some(p=>p.state===state);
 return {propositions,replacementApplied,hypotheticalAbsence:has('hypothetical_absence'),positive:has('satisfied')||has('hypothetical'),unknown:has('unknown'),absent:has('absent'),contradicted:has('contradicted'),hypothetical:has('hypothetical')||has('hypothetical_absence')||CONDITIONAL.test(local)};
}
// A question can be answered at the level of a definition without evidence
// about a deployment. Match the whole request, never an embedded clause.
// Capability verbs must describe the specific relation in the source, not
// just an arbitrary operation sharing one of its nouns.
const capabilities = Object.freeze({
 'Bloom filters': /^(?:test|check) (?:for )?(?:set )?membership$/,
 'Vector clocks': /^(?:detect|identify) (?:concurrent events|concurrency)$/,
 'Write-ahead logging': /^support (?:crash )?recovery$/,
 'Merkle trees': /^support (?:inclusion|membership) proofs$/,
 'DNS negative caching': /^cache negative (?:dns )?(?:answers|responses)$/,
 'HTTP caching': /^support (?:conditional requests|revalidation)$/
});
function explanationKind(query,record){
 if(!eligibleRecord(record)||!Object.hasOwn(RULES,record.title)||
    typeof query!=='string'||query.length>400||/[\r\n]/.test(query))return null;
 const text=query.normalize('NFKC').toLowerCase().trim().replace(/[.?]$/,'')
   .replace(/[ \t]+/g,' ').replace(/^(?:(?:can|could|would) you )?(?:please |kindly )?/,'');
 if(!/^[a-z0-9 -]+$/.test(text))return null;
 const title=norm(record.title);
 const forms=[title];
 if(title.endsWith('s')&&record.keywords.includes(title.slice(0,-1))) forms.push(title.slice(0,-1));
 const subject=s=>forms.includes(s.replace(/^(?:a|an|the) /,'').replace(/-/g,' '));
 const definition=text.match(/^(?:define|describe|explain|what is|what are|give me a definition of) (.+)$/);
 const mechanism=text.match(/^(?:explain )?how (?:does |do )?(.+?) works?$/);
 if((definition&&subject(definition[1]))||(mechanism&&subject(mechanism[1])))return 'overview';
 if(text.startsWith('can ')&&Object.hasOwn(capabilities,record.title)){
   const words=text.slice(4).split(' ');
   for(let i=1;i<words.length;i++){
     if(subject(words.slice(0,i).join(' '))&&capabilities[record.title].test(words.slice(i).join(' ')))return 'capability';
   }
 }
 return null;
}
function assessApplicability(query,record,records=[record]){
 if(!eligibleRecord(record)||!Array.isArray(records)||!eligibleQuery(query)){
   return {version:'marion.technical.applicability/2',status:'undetermined',
     applicabilityState:'undetermined',basis:'invalid_input',
     reason:'A supported query and evidence record are required.',executionAuthorized:false};
 }
 records=records.filter(eligibleRecord);
 const rule=eligibleRecord(record)&&Object.hasOwn(RULES,record.title)?RULES[record.title]:null;
 const q=assessmentText(query),objective=comparisonObjective(q),local=objective?q:localContext(q,record,records);
 let state='undetermined',basis='unverified_prerequisite',why='No supported applicability conclusion can be established from the stated context.';
 if(rule){
  const context=prerequisiteContext(rule,local);
  const hasPrereq=rule.prerequisites.test(local)||context.positive,hypothetical=context.hypothetical,missing=context.unknown,absent=context.absent,contradicted=context.contradicted;
  const excluded=!!rule.prerequisiteExclusion?.test(local)||(unnegatedMention(rule.exclusion,local)&&!(record.title==='HTTP idempotency'&&hasPrereq));
  const operation=objective||operationText(local);
  // A complete typed comparison supplies an operation even without a redundant scope phrase.
  const modelTask=rule.implicitModelOperation==='componentwise_partial_order'&&!objective&&local===q?parseVectorTask(query,record.title):null;
  const supportedOperation=(!!modelTask&&!modelTask.purpose)||rule.scope.test(operation)||(local!==q&&/\brespectively\b/.test(q)&&rule.scope.test(q));
  if(objective&&(!rule.scope.test(objective)||rule.objectiveExclusion?.test(objective))){state='inapplicable';basis='unsupported_objective';why='The stated objective is outside the capability supported by this record.';}
  else if(absent||contradicted){state='inapplicable';basis=contradicted?'contradicted_prerequisite':'absent_prerequisite';why='The query explicitly states a missing or incompatible required condition.';}
  else if(excluded||rule.unsupportedGuarantee?.test(operation)){state='inapplicable';basis='stated_constraint_conflict';why='The requested guarantee exceeds the record’s supported scope or conflicts with a stated constraint.';}
  else if(context.hypotheticalAbsence&&supportedOperation&&!missing){state='conditional';basis='hypothetical_absence';why='A required prerequisite is hypothesized absent or incompatible; under that assumption the operation is inapplicable. The actual prerequisite is not established.';}
  else if(missing){state='undetermined';why='The query leaves a required condition unknown or unverified.';}
  else if(!supportedOperation){why='The requested operation is not established as a supported capability by this record.';}
  else if(hypothetical&&hasPrereq){state='conditional';basis='hypothetical_prerequisite';why='The stated prerequisite is hypothetical, not an established fact.';}
  else if(hasPrereq){state='applicable';basis='query_stated_prerequisite';why='The query states conditions consistent with the record’s applicability; those conditions have not been independently verified.'+(context.replacementApplied?' '+rule.temporalPrerequisite.assumption:'');}
  else if(!hypothetical && (objective && rule.scope.test(objective) || rule.capabilityOnly?.test(operation))){state='applicable';basis='capability_scope_only';why='The mechanism is applicable to the stated comparison objective at the capability level; actual deployment prerequisites remain unverified.';}
  else if(hypothetical){state='undetermined';why='The hypothetical statement does not establish the record’s required prerequisite.';}
  // Generic requests for explanations and comparisons do not establish actual
  // deployment conditions. Unknown is the default, not affirmative authority.
 }
 const kind=explanationKind(query,record);
 if(kind&&state==='undetermined') why='General explanation only. Deployment conditions have not been established.';
 const explanation=kind&&state!=='inapplicable'&&state!=='conditional'?
   {kind,scope:'general_only',contextVerified:false,executionAuthorized:false}:null;
 return {...(explanation?{explanation}:{}),version:'marion.technical.applicability/2',status:state==='inapplicable'||state==='conditional'?'conditional':state,applicabilityState:state,basis,reason:why+(rule?' '+rule.requirement:''),constraint:record.applicability,provenance:record.provenance,contextSource:'query_stated_unverified',executionAuthorized:false};
}
function applicabilityPriority(assessment){return ({applicable:3,conditional:2,undetermined:1,inapplicable:0})[assessment?.applicabilityState]??1;}

// One ordering contract for equivalent technical retrieval surfaces. The legacy
// domain score remains descriptive metadata rather than a second ranking authority.
function rankEvidence(query,records){
 const selected=select(query,records);
 return selected.map(record=>({record,assessment:assessApplicability(query,record,selected),relevance:relevance(query,record).score}))
 .sort((a,b)=>applicabilityPriority(b.assessment)-applicabilityPriority(a.assessment)||b.relevance-a.relevance||(a.record.id<b.record.id?-1:a.record.id>b.record.id?1:0));
}
module.exports={explanationKind,load,match,relevance,select,assessApplicability,applicabilityPriority,rankEvidence};
