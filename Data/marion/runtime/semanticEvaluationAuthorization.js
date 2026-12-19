'use strict';
// R5.4B: offline host capability, never sourced from runtime input or environment flags alone.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{AsyncLocalStorage}=require('node:async_hooks');
const operatorPin='2bfbb8e86f11da5f6af4b51622625d5d8ba0ceec13ab75674759775d52132ecd';
const priorArchive='2553313c9b590bf253a2f023d86e74b53f5bc8c4c6dbeaae54695df7b8104c58';
const purpose='isolated-operation-aware-semantic-entailment-evaluation', maxAge=72*3600000;
const check=(v,m)=>{if(!v)throw Error(m)}, sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const file=(r,n)=>fs.readFileSync(path.join(r,n)), json=(r,n)=>JSON.parse(file(r,n).toString('utf8'));
function order(x){if(Array.isArray(x))return x.map(order);if(x&&typeof x==='object')return Object.fromEntries(Object.keys(x).sort().map(k=>[k,order(x[k])]));return x}
const canon=x=>Buffer.from(JSON.stringify(order(x)),'utf8'), hash=x=>sha(canon(x)), same=(a,b)=>canon(a).equals(canon(b));
const keys=(x,s)=>check(x&&typeof x==='object'&&!Array.isArray(x)&&same(Object.keys(x).sort(),s.split(' ').sort()),'unexpected fields');
const fp=k=>{check(k.asymmetricKeyType==='ed25519','Ed25519 required');return sha(k.export({type:'spki',format:'der'}))};
const fixed={
 'reference/candidateH.sha256':'46e8547a7a11f9b2f25b6301a85501fb30e184382c6064b5f01f1cb3cb2c511c',
 'reference/H2-authorization-request.json':'846f01936189906f3e163e40a83b2c8f579ac7bead46a547b802042361da552e',

 'reference/candidateG3.sha256':'7f86325039823303d553b9536bc13b44346a518700e3471c5aa6d942202547be',
 'reference/original-test-manifest.json':'26e45695a7088c9e2c4679d10a06653a7375623b90cca00eaba2f14cd0fdbf13',
 'reference/prior-review-request.json':'5ae2f257a4e144347b221e30cf634c64f175745edb234d0f59c2dd56de57adc7',
 'reference/reviewed-claim-catalog.json':'f1447ed2910a864b10ae9581180c2c925322b2dde0ca895d50c141825c27c278',
 'knowledge-review/knowledge.json':'b3aa68370f6f272fc5e3023c21481639c35857fcac509671c8e30c0312f38d54',
 'knowledge-review/manifest.json':'bb4b060e4e90cad81f3e848c1c2c3cbe222cd249495183bb98e093562d9987df',
 'knowledge-review/source-review.json':'09ed661e4662ac84971564a1870f4fc65caaf38a44b165b3556ef7ae86aa208a'
};
const rt='Data/marion/runtime/', changed=[rt+'operationSemanticEntailment.js',rt+'semanticEvaluationAuthorization.js',rt+'semanticEvidenceComposer.js'].sort();
const permissions={isolatedComposerEvaluation:true,isolatedHypotheticalModelEvaluation:true,isolatedExistingCanonicalValidatorEvaluation:true,liveRuntime:false,canonicalSigningAuthorityChanged:false,memoryCommit:false,installation:false,production:false,corpusPromotion:false};
function manifest(b){const m=new Map();for(const l of b.toString('utf8').trimEnd().split('\n')){const x=/^([a-f0-9]{64})  ([^\r\n]+)$/.exec(l);check(x&&!x[2].includes('\\')&&!x[2].split('/').some(p=>!p||p==='.'||p==='..')&&!m.has(x[2]),'invalid manifest');m.set(x[2],x[1]);}return m}
const controlPaths=['controls/frozen-prompts.json','controls/frozen-applicable-prompts.json','controls/frozen-operation-prompts.json','controls/frozen-scope-diagnostics.json'];
function build(root){
 root=fs.realpathSync(root);
 for(const [n,h] of Object.entries(fixed))check(sha(file(root,n))===h,'reference pin mismatch: '+n);
 const original=manifest(file(root,'reference/candidateH.sha256')),candidate=manifest(file(root,'reference/candidateI.sha256'));
 const diff=[...new Set([...original.keys(),...candidate.keys()])].filter(n=>original.get(n)!==candidate.get(n)).sort();
 check(original.size===1727&&candidate.size===1728&&same(diff,changed),'candidate inventory/delta mismatch');
 for(const n of changed)check(sha(file(root,'overlays/'+n))===candidate.get(n),'replacement pin '+n);
 for(const n of changed)if(original.has(n))check(sha(file(root,'originals/'+n))===original.get(n),'original backup mismatch: '+n);
 check(sha(fs.readFileSync(__filename))===candidate.get(rt+'semanticEvaluationAuthorization.js'),'executing verifier fingerprint mismatch');
 const pub=crypto.createPublicKey(file(root,'authorization/operator-public.pem'));check(fp(pub)===operatorPin,'operator key pin');
 const prior=json(root,'reference/prior-review-request.json'),catalog=json(root,'reference/reviewed-claim-catalog.json');
 check(prior.eligible.length===7&&prior.held.length===2&&same(catalog.records.map(x=>x.id),prior.eligible.map(x=>x.id)),'review partition');
 const paths=['reference/candidateI.sha256','reference/reviewed-claim-catalog.json','reference/operation-rule-review.json',...controlPaths,'scripts/authorized-live-harness.cjs','authorization/approval.cjs'];
 for(const n of paths)file(root,n);
 check(sha(file(root,'authorization/approval.cjs'))===candidate.get(rt+'semanticEvaluationAuthorization.js'),'signer/verifier mismatch');
 return {schema:'marion.r54b-isolated-operation-request/1',purpose,operatorKeySHA256:operatorPin,priorArchiveSHA256:priorArchive,pins:{...fixed,...Object.fromEntries(paths.map(n=>[n,sha(file(root,n))]))},changes:changed.map(n=>({path:n,originalSHA256:original.get(n)||null,replacementSHA256:candidate.get(n)})),eligible:prior.eligible,held:prior.held,permissions,maxValidityHours:72,scope:'Only exact I candidate, exact isolated harness and frozen prompts. Existing conceptual-applicable path; explicitly hypothetical conditional-only model reasoning under reviewed claim and calculus contract; no conversion of conditional/undetermined to applicable, no verified deployment or operational authorization. Existing finalizer tested solely inside disposable host; no live deployment or memory commit.'};
}
function request(root){const x=build(root);check(same(x,json(root,'authorization/request.json')),'request mismatch');return x}
const bindings=req=>req.eligible.map(({id,recordSHA256,scopeSHA256})=>({id,recordSHA256,scopeSHA256}));
function issue(req,key,now){check(fp(crypto.createPublicKey(key))===operatorPin,'not enrolled operator');const p={schema:'marion.r54b-isolated-operation-grant/1',purpose,requestSHA256:hash(req),operatorKeySHA256:operatorPin,records:bindings(req),permissions:req.permissions,issuedAt:now,expiresAt:now+maxAge,grantId:crypto.randomUUID()};return {payload:p,signature:crypto.sign(null,canon(p),key).toString('base64')}}
function verify(root,grantFile,trustFile){
 const req=request(root),pub=crypto.createPublicKey(file(root,'authorization/operator-public.pem')),g=JSON.parse(fs.readFileSync(grantFile,'utf8')),t=JSON.parse(fs.readFileSync(trustFile,'utf8')),now=Date.now();
 keys(t,'operatorKeySHA256 revokedGrantIds checkedAt');check(t.operatorKeySHA256===operatorPin&&Number.isSafeInteger(t.checkedAt)&&t.checkedAt<=now&&now-t.checkedAt<=3600000&&Array.isArray(t.revokedGrantIds)&&t.revokedGrantIds.every(x=>typeof x==='string'),'current independent trust required');
 keys(g,'payload signature');const p=g.payload;keys(p,'schema purpose requestSHA256 operatorKeySHA256 records permissions issuedAt expiresAt grantId');
 check(p.schema==='marion.r54b-isolated-operation-grant/1'&&p.purpose===purpose&&p.requestSHA256===hash(req)&&p.operatorKeySHA256===operatorPin&&same(p.records,bindings(req))&&same(p.permissions,permissions),'grant purpose/request/record/permission mismatch');
 check(typeof p.grantId==='string'&&/^[a-f0-9-]{36}$/.test(p.grantId)&&!t.revokedGrantIds.includes(p.grantId),'revoked or invalid grant');
 check(Number.isSafeInteger(p.issuedAt)&&Number.isSafeInteger(p.expiresAt)&&p.issuedAt<=now&&p.expiresAt>now&&p.expiresAt-p.issuedAt<=maxAge,'grant invalid or expired');
 check(typeof g.signature==='string'&&/^[A-Za-z0-9+/]{86}==$/.test(g.signature)&&crypto.verify(null,canon(p),pub,Buffer.from(g.signature,'base64')),'invalid signature');
 return {req,p};
}
function verifyCandidate(root,dir){
 const m=manifest(file(root,'reference/candidateI.sha256')),actual=new Map();dir=fs.realpathSync(dir);
 function walk(rel){for(const e of fs.readdirSync(path.join(dir,rel),{withFileTypes:true})){const n=(rel?rel+'/':'')+e.name;check(!e.isSymbolicLink(),'symlink rejected');if(e.isDirectory())walk(n);else{check(e.isFile(),'nonregular source');actual.set(n,sha(file(dir,n)));}}}
 walk('');check(actual.size===m.size&&[...m].every(([n,h])=>actual.get(n)===h),'candidate fingerprint mismatch');
}
const storage=new AsyncLocalStorage(),used=new Set();
async function withIsolatedTurn(c,b,fn){
 // Only a pinned standalone test harness may activate; this entry is not used by any live gateway.
 check(process.env.NODE_ENV==='test'&&require.main&&fs.realpathSync(require.main.filename)===fs.realpathSync(path.join(c.packageRoot,'scripts/authorized-live-harness.cjs')),'isolated harness required');
 check(!storage.getStore(),'nested experimental scope');const dir=path.resolve(__dirname,'../../..');
 check(fs.realpathSync(dir)===fs.realpathSync(path.join(c.packageRoot,'work/candidateI')),'disposable candidate location required');
 const valid=verify(c.packageRoot,c.grantFile,c.trustFile);verifyCandidate(c.packageRoot,dir);
 check(typeof b.prompt==='string'&&b.prompt.length<=4096&&/^[A-Za-z0-9_.:-]{1,160}$/.test(b.sessionId)&&/^[A-Za-z0-9_.:-]{1,160}$/.test(b.turnId),'invalid turn');
 const turns=controlPaths.flatMap(n=>json(c.packageRoot,n)).flatMap(c=>c.turns.map(t=>({id:c.id,prompt:t.prompt})));
 const index=turns.findIndex((t,i)=>b.sessionId==='r54b-'+t.id&&b.turnId===b.sessionId+'-'+(i+1)&&b.prompt===t.prompt);check(index>=0,'turn outside frozen scope');
 const turn=b.sessionId+'\0'+b.turnId;check(!used.has(turn),'replayed experimental turn');used.add(turn);
 const scope={c:{...c},b:{...b},grantId:valid.p.grantId,requestHash:hash(valid.req),active:true,consumed:false,events:[]};
 try{return await storage.run(scope,async()=>({result:await fn(),events:scope.events}))}finally{scope.active=false}
}
function active(){const s=storage.getStore();return !!s?.active}
function authorize(input,prompt){
 const s=storage.getStore();if(!s?.active||s.consumed)return null;
 const lock=require('./privateOperatorBoundaryLock.js'),b=lock.bindingFor(input);
 if(!lock.isVerifiedOperatorContext(input)||b.conflict||b.session!==s.b.sessionId||b.turn!==s.b.turnId||input.sessionId!==b.session||input.turnId!==b.turn||prompt!==s.b.prompt)return null;
 s.consumed=true;
 const v=verify(s.c.packageRoot,s.c.grantFile,s.c.trustFile);
 check(v.p.grantId===s.grantId&&hash(v.req)===s.requestHash,'grant changed during turn');
 const bytes=file(s.c.packageRoot,'reference/reviewed-claim-catalog.json');check(sha(bytes)===v.req.pins['reference/reviewed-claim-catalog.json'],'catalog changed during turn');
 const rules=file(s.c.packageRoot,'reference/operation-rule-review.json');check(sha(rules)===v.req.pins['reference/operation-rule-review.json'],'rule review changed during turn');
 return {request:v.req,grantId:v.p.grantId,catalog:JSON.parse(bytes.toString('utf8')),rules:JSON.parse(rules.toString('utf8')),sessionId:b.session,turnId:b.turn};
}
function observe(event){const s=storage.getStore();if(s?.active)s.events.push(structuredClone(event))}
if(require.main===module){try{const [cmd,root,...args]=process.argv.slice(2);
 if(cmd==='prepare'&&args.length===0){fs.writeFileSync(path.join(root,'authorization/request.json'),JSON.stringify(build(root),null,2)+'\n',{flag:'wx'});console.log('Request prepared; no grant issued.')}
 else if(cmd==='sign'&&args.length===2){const r=request(root);fs.writeFileSync(args[1],JSON.stringify(issue(r,crypto.createPrivateKey(fs.readFileSync(args[0])),Date.now()),null,2)+'\n',{flag:'wx',mode:0o600});console.log('Signed exact isolated I operation-aware evaluation grant. No installation or production authorization.')}
 else if(cmd==='verify'&&args.length===2){const z=verify(root,...args);console.log(JSON.stringify({grantId:z.p.grantId,records:z.p.records.map(x=>x.id),permissions:z.p.permissions},null,2))}
 else throw Error('usage: prepare ROOT | sign ROOT PRIVATE_KEY NEW_GRANT | verify ROOT GRANT CURRENT_TRUST')
}catch(e){console.error('BLOCKED:',e.message);process.exitCode=2}}
module.exports={build,request,verify,verifyCandidate,withIsolatedTurn,active,authorize,observe,hash};
