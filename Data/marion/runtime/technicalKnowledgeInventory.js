"use strict";
const fs=require('fs'),path=require('path'),crypto=require('crypto');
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
function eligibleRecord(r){return r&&r.domain==='technical'&&typeof r.title==='string'&&Array.isArray(r.keywords)&&r.keywords.length>0&&r.keywords.every(k=>typeof k==='string'&&k.trim())&&typeof r.content==='string'&&typeof r.applicability==='string';}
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
   if(!subsumed)selected.add(hit.record);
  }
 }
 return pool.filter(record=>selected.has(record));
}
// Backwards-compatible individual-record relevance predicate. The two runtime
// technical retrieval surfaces use select() for corpus-relative discrimination.
function match(query,record){return relevance(query,record).matched;}
module.exports={load,match,relevance,select};
