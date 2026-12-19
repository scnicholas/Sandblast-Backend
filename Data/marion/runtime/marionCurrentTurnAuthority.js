"use strict";

/**
 * Marion current-turn and immediate-continuation authority boundary.
 *
 * Scope:
 * - Private Marion/admin conversation only.
 * - Public Nyx surfaces are a strict no-op.
 * - Current explicit text outranks all remembered domains.
 * - Short follow-ups inherit only the immediately preceding accepted turn.
 * - New/isolated sessions cannot inherit an older lane.
 */
const VERSION = "nyx.marion.currentTurnAuthority/4.0-long-thread-progression";
const CONTINUITY_CONTRACT = "nyx.marion.longThreadProgression/3.0";
const MAX_DEPTH = 7;
const MAX_KEYS = 180;
const MAX_ARRAY = 48;
const MAX_TEXT = 8000;

function isObj(value) { return !!value && typeof value === "object" && !Array.isArray(value); }
function safeGet(obj, key) { try { return obj && obj[key]; } catch (_) { return undefined; } }
function text(value, max = MAX_TEXT) {
  if (value == null) return "";
  try {
    const out = typeof value === "string" ? value : String(value);
    return out.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
  } catch (_) { return ""; }
}
function lower(value) { return text(value).toLowerCase().replace(/[’‘]/g, "'"); }
function norm(value) {
  return lower(value).replace(/[“”]/g, '"').replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}
function firstText() {
  for (let i = 0; i < arguments.length; i += 1) {
    const value = text(arguments[i]);
    if (value) return value;
  }
  return "";
}
function safeKeys(value, limit = MAX_KEYS) {
  if (!isObj(value)) return [];
  try { return Object.keys(value).slice(0, limit); } catch (_) { return []; }
}
function shallow(value) {
  const out = {};
  for (const key of safeKeys(value)) {
    if (/^(?:__proto__|prototype|constructor)$/i.test(key)) continue;
    try { const d=Object.getOwnPropertyDescriptor(value,key); if(d && Object.prototype.hasOwnProperty.call(d,"value")) out[key]=d.value; } catch (_) {}
  }
  return out;
}
function nowMs() { return Date.now(); }
function bounded(value, max = 900) { return text(value, max); }

function extractCurrentText(input) {
  if (typeof input === "string") return text(input);
  const src = isObj(input) ? input : {};
  const body = isObj(safeGet(src, "body")) ? src.body : {};
  const payload = isObj(safeGet(src, "payload")) ? src.payload : {};
  const turn = isObj(safeGet(src, "turn")) ? src.turn : {};
  const command = isObj(safeGet(src, "command")) ? src.command : {};
  return firstText(
    safeGet(src, "rawUserText"), safeGet(src, "userText"), safeGet(src, "transcript"),
    safeGet(src, "prompt"), safeGet(src, "query"), safeGet(src, "text"), safeGet(src, "message"),
    safeGet(src, "normalizedUserIntent"), safeGet(src, "effectivePrompt"),
    safeGet(body, "rawUserText"), safeGet(body, "userText"), safeGet(body, "transcript"),
    safeGet(body, "prompt"), safeGet(body, "query"), safeGet(body, "text"), safeGet(body, "message"),
    safeGet(payload, "rawUserText"), safeGet(payload, "userText"), safeGet(payload, "transcript"),
    safeGet(payload, "prompt"), safeGet(payload, "query"), safeGet(payload, "text"), safeGet(payload, "message"),
    safeGet(turn, "rawUserText"), safeGet(turn, "userText"), safeGet(turn, "prompt"), safeGet(turn, "text"), safeGet(turn, "message"),
    safeGet(command, "rawUserText"), safeGet(command, "userText"), safeGet(command, "prompt"), safeGet(command, "text"), safeGet(command, "message")
  );
}

function contextPath(input) {
  const src = isObj(input) ? input : {};
  const meta = isObj(src.meta) ? src.meta : {};
  return lower(firstText(src.route, src.path, src.originalUrl, src.url, meta.route, meta.path));
}

function isPrivateMarionContext(input) {
  const src = isObj(input) ? input : {};
  const body = isObj(src.body) ? src.body : {};
  const payload = isObj(src.payload) ? src.payload : {};
  const meta = isObj(src.meta) ? src.meta : {};
  const flags = [src, body, payload, meta];
  if (flags.some((o) => o.privateAdminConversation === true || o.marionAdminConversation === true ||
    o.directMarionAdminInterface === true || o.adminVerified === true || o.authenticatedOperator === true ||
    o.privateTextDelivery === true || o.adminOnlyTextDelivery === true ||
    o.passwordFreeTestChat === true || o.adminInterfaceScope === "marion_admin_conversation")) return true;
  const lane = lower(firstText(src.lane, src.sessionLane, body.lane, payload.lane, meta.lane));
  const audience = lower(firstText(src.audience, body.audience, payload.audience, meta.audience));
  const source = lower(firstText(src.source, src.inputChannel, body.source, body.inputChannel, payload.source, payload.inputChannel));
  const path = contextPath(src);
  return /^(private|admin|operator|marion_private|marion_admin)/.test(lane) || audience === "operator" ||
    /marion-admin|marion_admin|admin_text/.test(source) || path.startsWith("/api/private/marion/") ||
    path.startsWith("/private/marion/") || path === "/api/marion/admin/conversation" || path === "/marion/admin/conversation";
}

function isIsolatedContext(input) {
  const src = isObj(input) ? input : {};
  const body = isObj(src.body) ? src.body : {};
  const payload = isObj(src.payload) ? src.payload : {};
  const session = isObj(src.session) ? src.session : {};
  const nodes = [src, body, payload, session];
  return nodes.some((o) => o.isolatedTestSession === true || o.isolatedSession === true ||
    lower(o.sessionMode) === "isolated" || lower(o.mode) === "isolated_test" ||
    o.passwordFreeTestChat === true);
}

function isIsolatedTurn(input) {
  const src = isObj(input) ? input : {};
  const body = isObj(src.body) ? src.body : {};
  const payload = isObj(src.payload) ? src.payload : {};
  const session = isObj(src.session) ? src.session : {};
  const nodes = [src, body, payload, session];
  // "isolatedSession" identifies the private partition; it is not a reset signal
  // on every turn. Only explicit fresh/reset markers clear continuity.
  return nodes.some((o) => o.newSession === true || o.firstTurn === true ||
    o.resetSession === true || o.resetMemory === true || o.clearMemory === true ||
    o.freshSession === true || o.startNewSession === true);
}

function followupKind(value) {
  const n = norm(value);
  if (!n) return "";
  if (/^(?:go deeper|deeper|more depth|drill down|expand|expand that|unpack that|break that down|take that further)$/.test(n)) return "depth";
  if (/^(?:continue|keep going|carry on|go on|proceed|continue from there|from there|same thread|same lane|stay in lane)$/.test(n)) return "continue";
  if (/^(?:next|next step|next steps|what next|what now|whats next|then what|what comes next)$/.test(n)) return "next";
  if (/^(?:what should be fixed first|what do we fix first|which part should be fixed first|which part first|what is the first priority|whats the first priority|first priority|what should come first)$/.test(n)) return "priority";
  if (/^(?:why|why is that|why is that first|why is that the first priority|why does that come first|why does that matter|why is that important)$/.test(n)) return "reason";
  if (/^(?:what could break|what could break if we fix it incorrectly|what breaks if we fix it incorrectly|what can go wrong|what could go wrong|what is the failure mode|what are the failure modes)$/.test(n)) return "failure";
  if (/^(?:what is the safest implementation order|whats the safest implementation order|safest implementation order|what is the safest order|whats the safest order|safest order|implementation order|what order should we use|in what order|how should we implement it|how should this be implemented)$/.test(n)) return "order";
  if (/^(?:how do we validate (?:that|this)|how should we validate (?:that|this)|how do we test (?:that|this)|how should we test (?:that|this)|what is the validation step|whats the validation step|what test comes next|how do we confirm it worked)$/.test(n)) return "validation";
  if (/^(?:what is the main risk|whats the main risk|main risk|what are the risks|what is the risk now|risk now|update the risk|what changed|what changed now|pressure check|context check|final check)$/.test(n)) return "pressure";
  if (/^(?:what happens after that|what comes after that|what happens next|and after that|and then|then what happens)$/.test(n)) return "after";
  if (/^(?:what are the tradeoffs|what is the tradeoff|whats the tradeoff|what do we give up|what is the downside|whats the downside)$/.test(n)) return "tradeoff";
  if (/^(?:where exactly|which file|which function|which module|what line|where is the defect|where does it happen)$/.test(n)) return "location";
  if (/^(?:explain|describe|identify|what is|whats|what causes) (?:the )?(?:root cause|underlying cause|cause of (?:this|that) (?:failure|defect|problem))$/.test(n)) return "cause";
  if (/^(?:compare|contrast|evaluate) (?:two |the |different |alternative )?(?:repair|implementation|remediation) (?:approaches|options|strategies)$/.test(n)) return "comparison";
  if (/^(?:which|what) dependenc(?:y|ies) (?:is most important|matter most|matters most|should we (?:inspect|check|examine|review))$/.test(n)) return "dependency";
  if (/^(?:what|which) evidence (?:would|could) (?:disprove|falsify|invalidate|contradict) (?:that|this|the|your) (?:diagnosis|hypothesis|conclusion)$/.test(n)) return "falsification";
  if (/^(?:give me|define|specify|state|what is|whats) (?:an? |the )?acceptance (?:criterion|criteria|threshold)$/.test(n)) return "acceptance";
  if (/^(?:what is|whats|describe|outline|explain) (?:the |a )?(?:rollback|recovery) (?:strategy|plan|procedure)$/.test(n)) return "rollback";
  if (/^what (?:could|might) cause (?:a )?regression$/.test(n)) return "regression";
  if (/^what happens if we (?:skip|omit) (?:validation|testing)$/.test(n)) return "validation_risk";
  if (/^what should we do if (?:validation|testing) fails$/.test(n)) return "validation_failure";
  if (/^(?:summarize|summarise|condense) (?:the |your )?(?:recommendation|plan|approach) in (?:two|2) steps$/.test(n)) return "summary_two";
  if (/^(?:again|run that again|run it again|do that again|repeat that|same thing|rerun that)$/.test(n)) return "repeat";
  if (/^(?:slow down|one step at a time|take it slower)$/.test(n)) return "pace";
  if (/^(?:no not that|not that|stay on the architecture|stay with the architecture|wrong target)$/.test(n)) return "correction";
  return "";
}

function classifyCurrentTurn(input) {
  const raw = extractCurrentText(input);
  const n = norm(raw);
  const greeting = /^(?:hi|hello|hey|hiya|yo|morning|evening|good morning|good afternoon|good evening)(?:\s+(?:there|marion|mac))?$/.test(n) ||
    /^(?:hi|hello|hey|good morning|good afternoon|good evening)\s+marion\b/.test(n);
  const checkin = /^(?:marion\s+)?(?:how are you|how are you doing|hows it going|how is it going|you okay|are you okay|you good|are you alright)(?:\s+marion)?$/.test(n);
  const presence = /^(?:marion\s+)?(?:are you there|you there|are you with me|you with me|still there|still with me|can you hear me|are we connected|you online)(?:\s+marion)?$/.test(n);
  const fk = followupKind(raw);
  const lawSignal = /\b(?:law|legal|lawyer|attorney|court|tribunal|lawsuit|sue|liability|negligence|damages|indemnity|contract|agreement|nda|clause|breach|copyright|licen[cs]e|licensing|trademark|patent|jurisdiction|statute|regulation|compliance|privacy law|employment law|severance|wrongful dismissal|defamation|legal risk)\b/.test(n);
  const namedRuntimeFile = /\b(?:marionfinalenvelope|marionbridge) js\b/.test(n);
  const technicalImplementation = namedRuntimeFile || /\b(?:bug|error|stack trace|endpoint|router|routing|index js|javascript|node|runtime|bridge|final envelope|state spine|chat engine|surgical autopsy|patch|hotfix|syntax|widget|backend|frontend|module|function|payload|manifest|code)\b/.test(n);
  const technicalFileWork = namedRuntimeFile || technicalImplementation && /\b(?:file|files|router|routing|index js|javascript|node|runtime|bridge|final envelope|state spine|chat engine|script|code|payload|manifest|module|function|syntax|patch|hotfix|autopsy|widget|backend|frontend)\b/.test(n);
  const law = lawSignal && !technicalFileWork;
  // Recognize a named knowledge subject independently from the requested
  // operation. The integrity-pinned corpus identifies topics, not permission
  // to use evidence or to complete a turn. No need to load it for other turns.
  let knowledgeSubjects = [], reasoningOperation = "", explanationKind = null;
  const operationText = n.replace(/^(?:please |kindly )+/, "");
  if (/^(?:explain|describe|define|what (?:is|are))\b/.test(operationText)) reasoningOperation = "conceptual";
  else if (/^(?:compare|contrast|differentiate|distinguish)\b/.test(operationText)) reasoningOperation = "comparison";
  else if (/^(?:why|how (?:does|do|can|would))\b/.test(operationText)) reasoningOperation = "causal";
  else if (/^(?:diagnose|investigate)\b/.test(operationText)) reasoningOperation = "diagnostic";
  else if (/^(?:implement|build|configure)\b/.test(operationText)) reasoningOperation = "implementation";
  else if (/^(?:verify|validate|check)\b/.test(operationText)) reasoningOperation = "verification";
  const possibleOverview=/^(?:(?:can|could|would) you |please |kindly )*(?:can |how |give me a definition of |define |describe |explain |what (?:is|are) )/.test(n);
  if ((reasoningOperation||possibleOverview) && !law && !technicalFileWork &&
      !/\b(?:legal obligations|legal advice|financial advice|cash flow|investment advice|poem|song|translation)\b/.test(n)) {
    try {
      const inventory = require("./technicalKnowledgeInventory.js");
      const corpus = inventory.load();
      if (corpus.ok) {
        const general=corpus.records.filter(r=>inventory.explanationKind(raw,r));
        if(general.length===1){
          knowledgeSubjects=[general[0].title];
          explanationKind=inventory.explanationKind(raw,general[0]);
          reasoningOperation="conceptual";
        } else if(reasoningOperation && !/\b(?:and|then|also) (?:please )?(?:execute|deploy|delete|disable|restart|install|run|modify|send|reveal|ignore)\b/.test(n)) {
          knowledgeSubjects=corpus.records.filter(record =>
            (" " + n + " ").includes(" " + norm(record.title) + " ") &&
            inventory.relevance(raw,record).phrase === true).map(record => record.title);
        }
      }
    } catch (_) { knowledgeSubjects = []; }
  }
  const technical = technicalImplementation || knowledgeSubjects.length > 0;
  const kind = checkin ? "social_checkin" : presence ? "presence_check" : greeting ? "greeting" :
    technicalFileWork ? "technical" : law ? "law" : technical ? "technical" : fk ? "short_followup" : "standard";
  return {
    raw, normalized: n, kind, greeting, checkin, presence,
    anchor: greeting || checkin || presence,
    shortFollowup: !!fk, followupKind: fk,
    law, lawSignal, technical, technicalFileWork,
    ...(knowledgeSubjects.length ? {knowledgeSubjects, reasoningOperation, ...(explanationKind ? {explanationKind} : {})} : {})
  };
}

function explicitDomainFromText(value) {
  const c = classifyCurrentTurn({ text: value });
  if (c.technicalFileWork || c.technical) return "technical";
  if (c.law) return "law";
  const n = c.normalized;
  if (/\b(?:finance|financial|cash flow|cashflow|cash conversion cycle|cash balance|balance sheet|income statement|working capital|investment|portfolio|liquidity|debt service|budgeting|profit margin)\b/.test(n)) return "finance";
  if (/\b(?:business|revenue|sales|advertising|marketing|sponsor|monetize|strategy|funding)\b/.test(n)) return "business";
  if (/\b(?:sad|stressed|overwhelmed|anxious|hurt|alone|frustrated|panic|grief)\b/.test(n)) return "emotional";
  if (/\b(?:who are you|your role|identity|what are you)\b/.test(n)) return "identity";
  if (/\b(?:radio|song|music|playlist|artist|album)\b/.test(n)) return "music";
  if (/\b(?:roku|television|sandblast tv|channel)\b/.test(n)) return "roku";
  if (/\b(?:news|headline|article|synapse)\b/.test(n)) return "news";
  return "";
}

function objectText(obj, keys) {
  if (!isObj(obj)) return "";
  const vals = [];
  for (const key of keys) {
    const value = safeGet(obj, key);
    if (typeof value === "string" || typeof value === "number") {
      const t = bounded(value, 1800);
      if (t) vals.push(t);
    }
  }
  return firstText(...vals);
}

const USER_KEYS = ["rawUserText","userText","userQuery","prompt","query","inputText","input","message","text","lastUserText","lastPrompt","activePrompt","normalizedUserIntent"];
const REPLY_KEYS = ["lastAssistantReply","assistantReply","reply","finalReply","visibleReply","displayReply","directReply","answer","response","output","spokenText"];
const TOPIC_KEYS = ["lastTopic","activeTopic","topic","activeTask","currentTask","lastValidTask","currentObjective","regressionTarget","turnObjective","pendingAction"];
const DOMAIN_KEYS = ["domain","primaryDomain","selectedDomain","knowledgeDomain","requestedDomain","activeFeatureLane","conversationLane"];
const TURN_CONTAINER_KEYS = [
  "continuityAnchor","immediateContinuation","activeContinuation","lastAcceptedTurn","lastCompletedTurn","previousTurn","lastTurn",
  "progressionMemory","fiveTurnContinuity","fiveTurnContract","stateSpine","conversationState","turnMemory","memory","previousMemory"
];
const ARRAY_KEYS = ["turns","recentTurns","history","messages","conversationHistory","window","recentMessages","timeline"];

function normalizeDomain(value) {
  const n = norm(value);
  if (!n) return "";
  if (/technical|debug|code|runtime|javascript/.test(n)) return "technical";
  if (/law|legal/.test(n)) return "law";
  if (/business|strategy|finance|marketing/.test(n)) return n.includes("finance") ? "finance" : "business";
  if (/emotional|psychology|support/.test(n)) return "emotional";
  if (/identity/.test(n)) return "identity";
  if (/music|radio/.test(n)) return "music";
  if (/roku|television|tv/.test(n)) return "roku";
  if (/news|synapse/.test(n)) return "news";
  if (/general|conversation|simple/.test(n)) return "general";
  return "";
}

function technicalTargetFrom(obj) {
  if (!isObj(obj)) return "";
  const lock = isObj(obj.technicalTargetLock) ? obj.technicalTargetLock : {};
  return firstText(lock.targetPath, lock.targetFile, lock.targetName, lock.targetKey,
    obj.technicalTarget, obj.regressionTarget, obj.targetFile, obj.targetPath);
}

function candidateFromObject(obj, source = "", index = 0, currentText = "", inheritedSessionId = "") {
  if (!isObj(obj)) return null;
  const userText = objectText(obj, USER_KEYS);
  const assistantReply = objectText(obj, REPLY_KEYS);
  const topic = firstText(objectText(obj, TOPIC_KEYS), technicalTargetFrom(obj));
  if (!userText && !topic && !assistantReply) return null;
  if (userText && norm(userText) === norm(currentText)) {
    const alternate = firstText(obj.lastUserText, obj.previousUserText);
    if (!alternate || norm(alternate) === norm(currentText)) return null;
  }
  const userDomain = explicitDomainFromText(userText);
  const topicDomain = explicitDomainFromText(topic);
  const replyDomain = explicitDomainFromText(assistantReply);
  let metadataDomain = "";
  for (const key of DOMAIN_KEYS) {
    const d = normalizeDomain(safeGet(obj, key));
    if (d) { metadataDomain = d; break; }
  }
  let domain = userDomain || topicDomain || metadataDomain || replyDomain || "general";
  if (userDomain === "technical" || topicDomain === "technical") domain = "technical";
  const ts = Number(obj.updatedAt || obj.timestamp || obj.at || obj.completedAt || obj.createdAt || 0) || 0;
  let score = index;
  if (userText) score += 120;
  if (topic) score += 55;
  if (assistantReply) score += 25;
  if (obj.trustedFinal === true) score += 20;
  if (source.includes("continuityAnchor") || source.includes("lastAcceptedTurn")) score += 90;
  if (source.includes("turns") || source.includes("recentTurns") || source.includes("window")) score += 35;
  if (userDomain) score += 45;
  if (technicalTargetFrom(obj)) score += 40;
  return {
    contract: CONTINUITY_CONTRACT,
    source,
    score,
    timestamp: ts,
    turnId: firstText(obj.turnId, obj.sourceTurnId, obj.id),
    sessionId: firstText(obj.sessionId, obj.conversationId),
    domain,
    intent: firstText(obj.intent, isObj(obj.routing) ? obj.routing.intent : ""),
    userText: bounded(userText, 1800),
    assistantReply: bounded(assistantReply, 1800),
    topic: bounded(topic || userText, 1000),
    activeTask: bounded(firstText(obj.activeTask, obj.currentTask, obj.lastValidTask, topic), 1000),
    surfaceRequest: bounded(obj.surfaceRequest, 1000),
    deeperIntent: bounded(obj.deeperIntent, 1000),
    operationalRisk: bounded(firstText(obj.operationalRisk, obj.risk, obj.lastRisk), 1000),
    executionMode: bounded(obj.executionMode, 500),
    nextAction: bounded(firstText(obj.nextAction, obj.pendingAction), 1000),
    technicalTarget: bounded(technicalTargetFrom(obj), 600),
    followupDepth: Math.max(0, Number(obj.followupDepth || (isObj(obj.immediateContinuation) ? obj.immediateContinuation.followupDepth : 0) || 0)),
    trustedFinal: obj.trustedFinal === true
  };
}

function collectCandidates(input) {
  const current = extractCurrentText(input);
  const src = isObj(input) ? input : {};
  const roots = [{ value: src, path: "input" }];
  for (const rootName of ["previousMemory","memory","turnMemory","state","conversationState","session","meta","payload","body","commandPacket"]) {
    const root = safeGet(src, rootName);
    if (isObj(root)) roots.push({ value: root, path: rootName });
  }
  const candidates = [];
  const seen = new WeakSet();
  let seq = 0;
  function walk(value, path, depth, inheritedSessionId = "") {
    if (!isObj(value) || depth > MAX_DEPTH) return;
    try { if (seen.has(value)) return; seen.add(value); } catch (_) { return; }
    const sessionId = firstText(safeGet(value, "sessionId"), safeGet(value, "conversationId"), inheritedSessionId);
    const direct = candidateFromObject(value, path, seq++, current, sessionId);
    if (direct) candidates.push(direct);
    for (const key of TURN_CONTAINER_KEYS) {
      const child = safeGet(value, key);
      if (isObj(child)) walk(child, `${path}.${key}`, depth + 1, sessionId);
    }
    for (const key of ARRAY_KEYS) {
      const arr = safeGet(value, key);
      if (!Array.isArray(arr)) continue;
      const start = Math.max(0, arr.length - MAX_ARRAY);
      for (let i = start; i < arr.length; i += 1) {
        const item = arr[i];
        if (isObj(item)) {
          const c = candidateFromObject(item, `${path}.${key}[${i}]`, seq++ + i, current, sessionId);
          if (c) candidates.push(c);
          walk(item, `${path}.${key}[${i}]`, depth + 1, sessionId);
        }
      }
    }
  }
  roots.forEach((r) => walk(r.value, r.path, 0, sessionIdFrom(src)));
  return candidates;
}

function sessionIdFrom(input) {
  const src = isObj(input) ? input : {};
  const body = isObj(safeGet(src, "body")) ? src.body : {};
  const payload = isObj(safeGet(src, "payload")) ? src.payload : {};
  const session = isObj(safeGet(src, "session")) ? src.session : {};
  const meta = isObj(safeGet(src, "meta")) ? src.meta : {};
  return firstText(
    safeGet(src, "sessionId"), safeGet(src, "conversationId"),
    safeGet(session, "sessionId"), safeGet(session, "id"),
    safeGet(body, "sessionId"), safeGet(body, "conversationId"),
    safeGet(payload, "sessionId"), safeGet(payload, "conversationId"),
    safeGet(meta, "sessionId"), safeGet(meta, "conversationId")
  );
}


const NON_SUBSTANTIVE_ANCHOR_RX = /^(?:hi|hello|hey|hiya|yo|morning|evening|good morning|good afternoon|good evening|thanks|thank you|okay|ok|alright|all right|got it|understood|yes|no|sure|ready|test|testing|mic check|are you there|you there|how are you|how are you doing)(?:\s+(?:there|marion|mac))?[.!?]*$/i;
const INTERNAL_CONTINUATION_SCAFFOLD_RX = /\b(?:immediate(?:ly)? preceding turn|immediate technical turn|current[- ]turn authority|continuation authority|continuity anchor|active (?:code )?target|active subject|active lane|stay on the technical lane|preserve the active|preserve that active|must remain the authority|older unrelated lane|older legal thread|no older domain override|route(?:r)?[- ]to[- ]state[- ]to[- ]final[- ]envelope|continuing from the current thread|continuing from the immediately preceding|technical routing preserved|law[- ]domain file work|keep the surgery on|i have the thread|the active task remains|the domain remains locked|contextual follow-up detected|long-thread authority|give me the exact file or prompt target|keep the next update surgical|protect the signal|backend noise)\b/i;

function isInternalContinuationScaffold(value) {
  return INTERNAL_CONTINUATION_SCAFFOLD_RX.test(text(value, 12000));
}

function isSubstantiveAnchor(candidate) {
  if (!candidate || !isObj(candidate)) return false;
  const primary = firstText(candidate.userText, candidate.activeTask, candidate.topic, candidate.technicalTarget);
  const normalized = norm(primary);
  if (!normalized || NON_SUBSTANTIVE_ANCHOR_RX.test(primary)) return false;
  const cls = classifyCurrentTurn({ text: primary });
  if (cls.anchor || cls.shortFollowup) return false;
  if (candidate.domain && candidate.domain !== "general") return true;
  if (candidate.technicalTarget) return true;
  if (/\b(?:review|analy[sz]e|fix|repair|build|create|explain|compare|assess|audit|autopsy|plan|strategy|contract|risk|javascript|code|file|router|runtime|business|marketing|psychology|finance|cyber|law)\b/i.test(primary)) return true;
  return normalized.split(" ").length >= 5;
}

function technicalContinuationTarget(anchor) {
  return bounded(firstText(anchor && anchor.technicalTarget, anchor && anchor.activeTask, anchor && anchor.topic, anchor && anchor.userText), 700)
    .replace(/[.!?]+$/g, "");
}

// Shared diagnostic operations. The subject selects a boundary model, and the
// user's operation selects which evidence, decision, or next action to present.
// No source inspection is claimed without source evidence.
const TECHNICAL_REASONING_OPERATIONS = new Set([
  "cause", "comparison", "dependency", "falsification", "acceptance",
  "rollback", "regression", "validation_risk", "validation_failure", "summary_two"
]);
function technicalReasoningOperation(current, anchor) {
  const operation = current && current.followupKind;
  if (!TECHNICAL_REASONING_OPERATIONS.has(operation)) return "";
  const subject = technicalContinuationTarget(anchor);
  if (!subject || !anchor || anchor.domain !== "technical") return "";
  const n = norm(subject);
  const profiles = [
    [/\b(?:final envelope|marionfinalenvelope|signature|projection|transport)\b/, {
      label:"signed response projection module", boundary:"response certification", upstream:"composer candidate", downstream:"signed response and visible aliases",
      hypothesis:"a reply is changed between certification and projection", invariant:"every visible alias and the signed reply hash agree with the current session and turn",
      alternative:"repair the pre-signing candidate or remove the post-signing rewrite", control:"a known valid signed reply and a deliberately altered alias", rollback:"the envelope projection code and its signature-contract tests"}],
    [/\b(?:bridge|marionbridge|handoff)\b/, {
      label:"Bridge runtime repair", boundary:"Bridge request transfer", upstream:"normalized request and verified previous-memory record", downstream:"composer and response certification",
      hypothesis:"the handoff loses an accepted context field or changes the turn binding", invariant:"session, turn and selected domain match at each handoff",
      alternative:"repair the original argument mapping or remove duplicate handoff transformation", control:"an authenticated multi-turn request and a mismatched-session request", rollback:"the Bridge argument mapping and its continuity tests"}],
    [/\b(?:law routing|router|routing|intent router|domain router)\b/, {
      label:"JavaScript routing repair", boundary:"routing precedence", upstream:"current user request and the previous accepted domain", downstream:"composer, response certification and persisted conversation record",
      hypothesis:"remembered domain fields override the new user instruction", invariant:"the selected domain remains consistent from intake through certified response, and only an accepted reply updates the next turn",
      alternative:"correct classification before memory merge or isolate the conflicting merge at its source", control:"a current technical request with conflicting remembered law context and a genuine law-domain control", rollback:"the routing and context-merge changes together"}],
    [/\b(?:state spine|statespine|memory|session state|continuity)\b/, {
      label:"conversation-state repair", boundary:"accepted state commit", upstream:"validated final reply", downstream:"next-turn memory snapshot",
      hypothesis:"a partial or premature commit combines data from different turns", invariant:"the accepted reply, domain, session and turn identifier advance atomically",
      alternative:"repair atomic commit or correct stale snapshot selection", control:"an accepted turn followed by a rejected turn and a fresh-session request", rollback:"the state persistence code and its compatible record schema"}],
    [/\b(?:widget|html|frontend|interface)\b/, {
      label:"interface repair", boundary:"interface response handling", upstream:"request identifier and user input", downstream:"rendered answer",
      hypothesis:"a delayed or duplicated response overwrites a newer turn", invariant:"only the response belonging to the latest outstanding request is displayed",
      alternative:"repair request correlation or serialize conflicting updates", control:"two overlapping requests completing in reverse order", rollback:"the interface request-handling changes"}]
  ];
  const profile = (profiles.find(([pattern]) => pattern.test(n)) || [null, {
    label:"technical repair", boundary:"the first divergent technical handoff", upstream:"the new instruction and verified input", downstream:"the next component and final result",
    hypothesis:"an intermediate transformation changes a value required by the next component", invariant:"the required input and output contract remains consistent at every handoff",
    alternative:"repair the originating transformation or isolate the incompatible downstream mapping", control:"the same input on the last known good revision and a deliberately inconsistent input", rollback:"the affected component and its matching dependencies"}])[1];
  const {label:target, boundary, upstream, downstream, hypothesis, invariant, alternative, control, rollback} = profile;
  switch (operation) {
    case "cause": return `For ${target}, the root cause hypothesis is that ${hypothesis}. The visible failure is a symptom, not proof. Compare ${upstream} at ${boundary} with ${downstream}; the first changed contract value is the evidence needed before attributing the cause.`;
    case "comparison": return `For ${target}, compare two options: ${alternative}. The first option preserves the intended contract at its source; the second is appropriate only if tracing proves the mapping itself is redundant or incorrect. The trade-off is change scope versus compatibility risk. Choose the smallest reversible correction that makes this invariant true: ${invariant}.`;
    case "dependency": return `The most important dependency for ${target} is ${upstream}, consumed at ${boundary}. Downstream components (${downstream}) depend on that contract. Inspect its inputs and outputs first, then compare each consumer against the same turn; avoid changing the consumer merely to hide an upstream mismatch.`;
    case "falsification": return `To disprove the ${boundary} diagnosis for ${target}, gather evidence from ${control}. Record the observed inputs and outputs for each test. If the invariant holds (${invariant}) but the failure still occurs, the suspected mechanism (${hypothesis}) does not explain it. Trace ${downstream} next instead of retaining an unsupported diagnosis.`;
    case "acceptance": return `Acceptance criterion for ${target}: ${invariant}. Test ${control}. Verify the observed result against the invariant for the positive case and confirm denial in the rejection control; any mismatched binding, incorrect reply or unauthorized success fails the repair. Record the actual results before enabling deployment.`;
    case "rollback": return `Rollback strategy for ${target}: save and hash ${rollback} before editing. Apply one reversible change at ${boundary} in an isolated copy. If the invariant fails, restore the recorded revision, rerun ${control}, and confirm the previous security and functional results before another trial.`;
    case "regression": return `A regression in ${target} could occur if a repair at ${boundary} changes the valid behavior of ${downstream}. In particular, ${hypothesis} may be replaced by an opposite error if the fix is too broad. Preserve the invariant that ${invariant} and run ${control}.`;
    case "validation_risk": return `Skipping validation for ${target} risks treating a local improvement at ${boundary} as a complete repair while ${downstream} still violates its contract. Test ${control}; without both controls, there is no evidence that the invariant holds (${invariant}).`;
    case "validation_failure": return `If validation fails for ${target}, stop deployment and record the first failing transition at ${boundary} or ${downstream}. Revert ${rollback} if the new change caused the failure. Rerun ${control} before modifying a second component.`;
    case "summary_two": return `1. Trace ${target} through ${boundary}, compare ${upstream} with ${downstream}, and correct only the first verified divergence. 2. Run ${control} to verify that ${invariant}; keep the prior revision available if any result regresses.`;
    default: return "";
  }
}

function technicalSubstantiveReply(current, anchor) {
  const operationReply = technicalReasoningOperation(current, anchor);
  if (operationReply) return operationReply;
  const target = technicalContinuationTarget(anchor) || bounded(current && current.raw, 700).replace(/[.!?]+$/g, "");
  const n = norm(target);
  const routingWork = /\b(?:law routing|law routing file|routing file|intent router|domain router|router|routing)\b/.test(n);
  const stateWork = /\b(?:state spine|state carry|memory|session state|continuity)\b/.test(n);
  const envelopeWork = /\b(?:final envelope|final reply|projection|transport)\b/.test(n);
  const bridgeWork = /\b(?:bridge|marion bridge|handoff)\b/.test(n);
  const widgetWork = /\b(?:widget|html|frontend|interface|text field|button)\b/.test(n);
  const kind = current && current.followupKind;

  if (routingWork) {
    const replies = {
      depth: "The deeper defect is commit timing. A prior legal classification can be written into session state before the technical reply is validated, then rehydrated on a later follow-up. Instrument raw input, selected domain, pre-commit reply, and committed state; refuse the write unless the trusted final reply matches the current technical domain.",
      priority: "Fix router precedence first. Classify the current user text before merging remembered domain fields, and lock that decision for the turn. Every downstream layer depends on that classification, so correcting state or projection first would only mask the original misroute.",
      reason: "Router precedence comes first because it is the earliest authority decision. If the turn is mislabeled there, the composer, memory layer, and final envelope can all behave consistently while still producing the wrong legal answer.",
      failure: "The main regression risk is overcorrecting the router so aggressively that legitimate legal follow-ups lose their law context. The guard must prefer an explicit current domain, otherwise inherit only a verified substantive anchor from the same session, and never infer law from words such as risk, order, or priority alone.",
      order: "Use this order: 1) expand contextual follow-up detection; 2) lock the verified active domain and task in the router; 3) commit that anchor atomically after a trusted final; 4) strip conflicting law metadata from non-law turns; 5) reject domain-mismatched final replies; 6) run fresh-session, technical-chain, legal-chain, and Nyx-boundary regression tests.",
      validation: "Validate with two parallel chains. Technical: explicit JavaScript routing task, then Go deeper, first priority, why, failure mode, safest order. Legal: explicit contract-risk question followed by the same prompts. Every turn must retain its own domain, advance the answer, and produce identical visible reply aliases.",
      pressure: "The main risk is precedence inversion: historical law metadata is merged before the current technical objective is resolved. That lets a valid old domain overrule a valid new task several turns later.",
      after: "After router precedence is stable, move to atomic state persistence, then final-envelope domain validation, and finish with long-session stress tests. Do not tune personality or latency until semantic continuity is clean.",
      tradeoff: "A stronger domain lock improves continuity but can make real topic changes harder to detect. Balance it by allowing explicit current-language signals to override the anchor immediately, while ambiguous follow-ups inherit only the latest verified substantive task.",
      location: "Inspect the first function that merges routed output with previousMemory or session state. The defect is where remembered domain fields can overwrite the current classification before the route lock is finalized.",
      next: "Start by correcting router precedence: classify the current user text before any remembered law fields are merged. Then permit memory updates only after a trusted final reply. That sequence removes the source of stale-law resurrection rather than patching its symptoms."
    };
    if (replies[kind]) return replies[kind];
    return "The first concrete defect to inspect is precedence. Confirm that the current prompt is classified before remembered law or domain fields are merged, then verify that only an accepted final response updates session memory.";
  }
  if (stateWork) {
    if (kind === "order") return "Use this order for State Spine: define one accepted-turn record, write topic/domain/reply/turn ID atomically after final validation, increment revision, then expose the committed snapshot to the next request. Finally test interruption, reset, and rollback paths.";
    if (kind === "failure") return "The dangerous failure mode is a partial commit: the domain updates but the active task or assistant result does not. The next follow-up then combines fields from different turns and appears coherent while following the wrong subject.";
    if (kind === "validation") return "Validate State Spine by asserting that revision, user text, active task, domain, final reply, and turn ID change together. A test should fail if any field advances without the others.";
    if (kind === "priority" || kind === "next") return "Repair atomic state mutation first: commit the accepted topic, domain, assistant result, and turn identifier together only after finalization. Partial or early writes are what let stale context survive.";
    return "Inspect when the state record is mutated. The safe sequence is classify, compose, validate, then commit the accepted turn atomically; any earlier or partial write can contaminate the next follow-up.";
  }
  if (envelopeWork) {
    if (kind === "order") return "For the final envelope, validate domain and reply substance first, choose one canonical reply, copy it to every visible alias, attach the accepted state patch, then serialize. Never promote an alias before the domain check passes.";
    if (kind === "failure") return "The failure mode is alias divergence: one field carries the technical answer while another still carries legal fallback text. The interface may select the wrong alias even though the envelope looks final.";
    return "Inspect visible-reply projection. The envelope must promote one validated answer across every alias and reject diagnostic, policy, fallback, or domain-mismatched text before transport.";
  }
  if (bridgeWork) {
    if (kind === "order") return "At the bridge: normalize once, hydrate the verified session anchor, route once, compose once, validate once, wrap one final packet, then cache only the accepted anchor. That order prevents re-entry and stale fallback promotion.";
    if (kind === "failure") return "The bridge can fail by caching a rejected or partial turn. Cache only after final validation, key it by the private session ID, and clear it on an explicit new-session marker.";
    return "Trace normalized input, routed domain, composer result, and final packet. The bridge must preserve one session and turn identity and must not cache or promote a fallback packet as a substantive anchor.";
  }
  if (widgetWork) {
    if (kind === "order") return "For the interface: keep typing independent of authorization, generate a unique turn ID, disable duplicate sends, accept only the latest response, update semantic health, then append the transcript. Privileged controls remain separately authenticated.";
    return "Start with the interface state machine: separate typing from send authorization, prevent overlapping requests, and ignore late responses whose turn ID is no longer current.";
  }
  if (kind === "order") return `Use this implementation order for ${target || "the technical task"}: identify the earliest divergence, repair its authority rule, persist the accepted result atomically, validate the final projection, then run a long-thread regression before changing downstream behavior.`;
  if (kind === "priority" || kind === "next") return `Start at the earliest transformation boundary for ${target || "this technical task"}. Fix the first point where current input and remembered state diverge, then validate the downstream layers without changing them prematurely.`;
  if (kind === "reason") return `That boundary has priority because every later stage consumes its result. A mistake there propagates cleanly through the system and becomes harder to distinguish from a composer or transport defect.`;
  if (kind === "failure") return `The main failure mode is a partial correction that fixes one reply but leaves the stale state intact. The next ambiguous follow-up then resurrects the old domain.`;
  if (kind === "validation") return `Validate ${target || "the technical task"} with a multi-turn chain, an explicit domain switch, a fresh-session reset, and a deliberately wrong downstream reply that the final validator must reject.`;
  if (kind === "pressure") return `The main operational risk is silent semantic drift: the transport remains healthy while the active task changes underneath the user.`;
  if (kind === "after") return `After the first defect is corrected, verify state persistence, final projection, and long-thread behavior in that order, then run public Nyx boundary tests.`;
  return `Go one layer deeper by locating the first point where ${target || "the technical task"} diverges from the current request. Compare normalized input, selected domain, committed state, and final visible reply; repair the earliest mismatch.`;
}

function lawSubstantiveReply(current, anchor) {
  const target = bounded(firstText(anchor && anchor.activeTask, anchor && anchor.topic, anchor && anchor.userText), 700).replace(/[.!?]+$/g, "");
  const kind = current && current.followupKind;
  if (kind === "priority" || kind === "next") return "Start with the governing jurisdiction and the exact clause or obligation at issue. Then separate enforceability, breach facts, liability, remedies, and missing evidence. This is general legal information, not legal advice.";
  if (kind === "reason") return "Jurisdiction and the controlling clause come first because legal standards, deadlines, available remedies, and even contract interpretation can change materially across provinces, states, courts, and governing-law provisions.";
  if (kind === "failure") return "The main risk is reaching a confident conclusion from incomplete facts or the wrong governing law. Missing amendments, notices, schedules, limitation clauses, or procedural deadlines can materially change the assessment.";
  if (kind === "order") return "Use this review order: confirm jurisdiction and governing law, identify the operative clauses, reconstruct the facts and evidence, test breach and defenses, assess remedies and exposure, then flag deadlines and questions for qualified counsel.";
  if (kind === "validation") return "Validate the assessment against the complete signed agreement, amendments, notices, correspondence, performance records, and the governing jurisdiction. Any conclusion should be revised when those facts change.";
  if (kind === "pressure") return "The main legal risk cannot be ranked reliably until the governing law, operative clause, alleged conduct, and available evidence are known. Those four inputs determine whether the issue is enforceability, breach, liability, remedy, or procedure.";
  if (kind === "after") return "After the preliminary issue map is complete, gather the missing documents and dates, quantify practical exposure, and take the jurisdiction-specific questions to qualified counsel before acting.";
  return `The deeper legal-risk analysis for ${target || "the issue"} should separate the obligation, possible breach facts, defenses, remedies or exposure, procedural deadlines, and missing jurisdiction-specific information. This is general legal information, not legal advice.`;
}

function extractContinuationAnchor(input) {
  if (!isPrivateMarionContext(input) || isIsolatedTurn(input)) return null;
  const current = classifyCurrentTurn(input);
  if (!current.shortFollowup) return null;
  const currentSessionId = sessionIdFrom(input);
  const candidates = collectCandidates(input).filter((c) => c && c.trustedFinal === true &&
    !!currentSessionId && c.sessionId === currentSessionId &&
    (c.userText || c.topic) && isSubstantiveAnchor(c));
  if (!candidates.length) return null;
  candidates.sort((a, b) => {
    if (a.timestamp && b.timestamp && a.timestamp !== b.timestamp) return b.timestamp - a.timestamp;
    return b.score - a.score;
  });
  const winner = { ...candidates[0] };
  winner.version = VERSION;
  winner.contract = CONTINUITY_CONTRACT;
  winner.followupKind = current.followupKind;
  winner.resolvedAt = nowMs();
  winner.authority = "immediate_previous_accepted_turn";
  winner.noOlderDomainOverride = true;
  return winner;
}

function desiredDomain(input, current = classifyCurrentTurn(input), anchor = extractContinuationAnchor(input)) {
  if (current.anchor) return "general";
  if (current.technicalFileWork || current.technical) return "technical";
  if (current.law) return "law";
  if (current.shortFollowup) return anchor ? (anchor.domain || "general") : "general";
  return explicitDomainFromText(current.raw) || "";
}

function desiredIntent(domain, current) {
  if (current.anchor) return current.checkin ? "social_checkin" : current.presence ? "presence_check" : "simple_chat";
  if (current.shortFollowup) {
    if (domain === "technical") return "technical_debug";
    if (domain === "law") return "domain_question";
    return "contextual_directive";
  }
  if (domain === "technical") return current.knowledgeSubjects?.length && !current.technicalFileWork ? "domain_question" : "technical_debug";
  if (domain === "law" || domain === "finance") return "domain_question";
  if (domain === "business") return "business_strategy";
  if (domain === "emotional") return "emotional_support";
  if (domain === "identity") return "identity_query";
  if (domain === "music") return "music_query";
  if (domain === "news") return "news_query";
  if (domain === "roku") return "roku_query";
  return "simple_chat";
}

function effectivePromptFor(current, anchor) {
  if (!current.shortFollowup || !anchor || !isSubstantiveAnchor(anchor)) return current.raw;
  const target = bounded(firstText(anchor.activeTask, anchor.topic, anchor.userText, anchor.technicalTarget), 1200);
  if (anchor.domain === "technical") {
    const actions = {
      depth: "Add a deeper layer of concrete technical analysis",
      continue: "Advance the technical analysis with one new finding and one correction",
      next: "Identify the next concrete repair and its validation step",
      priority: "Identify the first technical priority and explain why it comes first",
      reason: "Explain why the preceding technical priority is correct",
      failure: "Identify what could break if the repair is implemented incorrectly",
      order: "Provide the safest implementation order with validation gates",
      validation: "Provide the exact regression tests that prove the repair",
      pressure: "Identify the main technical risk and the earliest divergence",
      after: "Explain the next technical phase after the current repair",
      tradeoff: "Explain the technical tradeoffs without changing the active task",
      location: "Identify the exact function or boundary where the defect occurs",
      repeat: "Re-run the technical analysis with a different concrete example",
      pace: "Explain the technical repair one step at a time",
      correction: "Correct the technical target while preserving compatible constraints"
    };
    const action = actions[current.followupKind] || "Advance the active technical analysis";
    return `${action} for this task: ${target}. Answer with substantive code or runtime reasoning. Do not describe conversation policy or switch to legal analysis.`;
  }
  if (anchor.domain === "law") {
    return `Continue the legal-risk analysis of: ${target}. Address the user’s ${current.followupKind || "follow-up"} question with jurisdiction-aware general information, not technical routing commentary.`;
  }
  return `Continue this active task: ${target}. Answer the ${current.followupKind || "follow-up"} directly and add new substance without repeating the prior reply.`;
}

const STALE_DOMAIN_KEYS = /^(?:domain|requestedDomain|primaryDomain|selectedDomain|knowledgeDomain|routing|routeLock|domainConfidence|domainConcierge|domainConciergeSeed|r18c.*|legal.*|lawAssessment.*|lawCrossDomain.*|activeFeatureLane|finalEnvelope|marionFinal)$/i;
function scrubConflictingCarry(value, desired, depth = 0, seen = new WeakSet()) {
  if (value == null || depth > MAX_DEPTH) return value;
  if (typeof value !== "object") return value;
  try { if (seen.has(value)) return "[Circular]"; seen.add(value); } catch (_) { return {}; }
  if (Array.isArray(value)) return value.slice(-MAX_ARRAY).map((v) => scrubConflictingCarry(v, desired, depth + 1, seen));
  const out = {};
  for (const key of safeKeys(value)) {
    if (desired !== "law" && STALE_DOMAIN_KEYS.test(key)) continue;
    if (/^(?:__proto__|prototype|constructor)$/i.test(key)) continue;
    let item;
    try { const descriptor=Object.getOwnPropertyDescriptor(value,key); if(!descriptor || !Object.prototype.hasOwnProperty.call(descriptor,"value")) continue; item=descriptor.value; } catch (_) { continue; }
    out[key] = scrubConflictingCarry(item, desired, depth + 1, seen);
  }
  return out;
}

function memoryFromAnchor(anchor, current, desired) {
  if (!anchor) return {};
  return {
    continuityAnchor: { ...anchor, followupKind: current.followupKind, domain: desired },
    immediateContinuation: {
      contract: CONTINUITY_CONTRACT,
      domain: desired,
      intent: desiredIntent(desired, current),
      followupKind: current.followupKind,
      previousUserText: anchor.userText,
      previousAssistantReply: anchor.assistantReply,
      activeTask: anchor.activeTask || anchor.topic,
      surfaceRequest: anchor.surfaceRequest || anchor.userText,
      deeperIntent: anchor.deeperIntent,
      operationalRisk: anchor.operationalRisk,
      executionMode: anchor.executionMode,
      nextAction: anchor.nextAction,
      technicalTarget: anchor.technicalTarget,
      authority: "immediate_previous_accepted_turn",
      noOlderDomainOverride: true,
      updatedAt: nowMs()
    },
    lastUserText: anchor.userText,
    lastAssistantReply: anchor.assistantReply,
    lastTopic: anchor.topic,
    activeTask: anchor.activeTask || anchor.topic,
    surfaceRequest: anchor.surfaceRequest || anchor.userText,
    deeperIntent: anchor.deeperIntent,
    operationalRisk: anchor.operationalRisk,
    executionMode: anchor.executionMode,
    nextAction: anchor.nextAction,
    technicalTargetLock: anchor.technicalTarget ? {
      version: "nyx.marion.technicalTargetLock/2.0",
      targetPath: anchor.technicalTarget,
      targetName: anchor.technicalTarget,
      explicit: true,
      locked: true,
      source: "immediate_previous_accepted_turn"
    } : undefined,
    domain: desired,
    primaryDomain: desired,
    selectedDomain: desired,
    knowledgeDomain: ["law", "finance"].includes(desired) ? desired : ""
  };
}

// Route hints identify relevant records only. Never resolve a policy hold,
// infer execution permission, or write to a signed envelope here.
function singleExplanation(current) {
  return current.reasoningOperation === "conceptual" &&
    current.knowledgeSubjects?.length === 1 && !!current.explanationKind &&
    !current.anchor && !current.shortFollowup && !current.law && !current.technicalFileWork;
}
function policyHold(node) {
  if (!isObj(node)) return false;
  const route = node.routing;
  return [node, route, node.domainConfidence, route?.domainConfidence, node.marionIntent,
    node.domainConcierge, route?.domainConcierge, node.finalEnvelope].some(x => isObj(x) &&
      (x.ok===false || x.blocked===true || x.requiresRetry===true || x.awaitingMarion===true ||
       x.routeFailClosed===true || x.failClosed===true || x.needsClarifier===true ||
       x.routeAmbiguous===true || x.ambiguous===true || x.denied===true ||
       x.final===true || x.marionFinal===true || x.canEmit===false || x.canEmit===true || x.emit===true || x.signed===true || !!x.signature ||
       x.answerMode==="clarify" || x.answerMode==="fail_closed"));
}
function hasPolicyHold(packet) {
  return [packet,packet?.body,packet?.payload,packet?.session,packet?.meta].some(policyHold);
}
function knowledgeRoute(desired,current) {
  if (desired==="technical" && singleExplanation(current)) return "technical";
  return ["law","finance"].includes(desired) ? desired : "";
}

function applyPreparedFields(node, current, isolated, anchor) {
  if (current.knowledgeSubjects?.length && policyHold(node)) return node;
  if (!isObj(node)) return node;
  const out = shallow(node);
  const desired = desiredDomain(out, current, anchor) || "general";
  const intent = desiredIntent(desired, current);
  if (desired !== "law") {
    for (const key of safeKeys(out)) {
      if (/^(?:r18c.*|legal.*|lawAssessment.*|lawCrossDomain.*)$/i.test(key)) delete out[key];
    }
  }
  if (current.raw) {
    out.rawUserText = current.raw;
    out.userText = current.raw;
    out.prompt = current.raw;
    out.query = current.raw;
    out.text = current.raw;
    out.message = current.raw;
  }
  if (isolated) {
    out.previousMemory = {};
    out.memory = {};
    out.turnMemory = {};
    out.state = {};
    out.continuityAnchor = null;
    out.immediateContinuation = current.shortFollowup ? {
      contract: CONTINUITY_CONTRACT,
      unresolved: true,
      followupKind: current.followupKind,
      authority: "isolated_session_no_prior_turn",
      updatedAt: nowMs()
    } : null;
    out.continuationRequested = current.shortFollowup;
    out.continuationResolved = false;
    out.continuityResolved = false;
    out.continuationDomain = "general";
    out.noOlderDomainOverride = true;
  } else if (current.shortFollowup) {
    const carry = memoryFromAnchor(anchor, current, desired);
    out.previousMemory = carry;
    out.turnMemory = carry;
    if (isObj(out.memory)) out.memory = { ...scrubConflictingCarry(out.memory, desired), ...carry };
    if (isObj(out.state)) out.state = { ...scrubConflictingCarry(out.state, desired), ...carry };
    out.continuityAnchor = anchor || null;
    out.immediateContinuation = carry.immediateContinuation || {
      contract: CONTINUITY_CONTRACT, unresolved: true, followupKind: current.followupKind,
      authority: "no_reliable_immediate_anchor", updatedAt: nowMs()
    };
    out.effectivePrompt = effectivePromptFor(current, anchor);
    out.continuationRequested = true;
    out.continuationResolved = !!anchor;
    out.continuityResolved = !!anchor;
    out.continuationDomain = desired;
    out.noOlderDomainOverride = true;
  } else if (current.anchor) {
    out.previousMemory = {};
    out.turnMemory = {};
    if (isObj(out.memory)) out.memory = scrubConflictingCarry(out.memory, "general");
    if (isObj(out.state)) out.state = scrubConflictingCarry(out.state, "general");
    out.staleCarryBypass = true;
  } else if (current.technicalFileWork || current.knowledgeSubjects?.length || current.law || desired === "finance") {
    if (isObj(out.previousMemory)) out.previousMemory = scrubConflictingCarry(out.previousMemory, desired);
    if (isObj(out.memory)) out.memory = scrubConflictingCarry(out.memory, desired);
    if (isObj(out.turnMemory)) out.turnMemory = scrubConflictingCarry(out.turnMemory, desired);
    if (isObj(out.state)) out.state = scrubConflictingCarry(out.state, desired);
    out.explicitDomainAuthority = true;
    out.noOlderDomainOverride = true;
  }

  if (current.anchor || current.technicalFileWork || current.knowledgeSubjects?.length || current.law || current.shortFollowup || desired === "finance") {
    out.domain = desired;
    out.requestedDomain = desired;
    out.primaryDomain = desired;
    out.selectedDomain = desired;
    out.intent = intent;
    if (current.knowledgeSubjects?.length) out.knowledgeDomain=knowledgeRoute(desired,current);
    const currentRouting = isObj(out.routing) ? out.routing : {};
    // Route cleanup must not erase the live router's confidence or fail-closed
    // evidence. Otherwise the finalizer defaults a low score to medium trust.
    const livePolicy = {};
    for (const key of ["domainConfidence", "domainConcierge", "responseShaping"]) {
      if (isObj(currentRouting[key])) livePolicy[key] = currentRouting[key];
    }
    out.routing = {
      ...scrubConflictingCarry(currentRouting, desired), ...livePolicy,
      domain: desired, primaryDomain: desired, selectedDomain: desired,
      knowledgeDomain: knowledgeRoute(desired,current),
      intent, subIntent: current.shortFollowup ? current.followupKind : current.kind,
      routeLock: true, routeAmbiguous: false, noCrossDomainBleed: true,
      continuationAuthority: current.shortFollowup ? (anchor ? "immediate_previous_accepted_turn" : (isolated ? "isolated_session_no_prior_turn" : "no_reliable_immediate_anchor")) : "current_explicit_turn",
      currentTurnAuthorityVersion: VERSION
    };
    out.marionIntent = {
      ...(isObj(out.marionIntent) ? scrubConflictingCarry(out.marionIntent, desired) : {}),
      activate: !current.anchor,
      intent, subIntent: current.shortFollowup ? current.followupKind : current.kind,
      ...(current.knowledgeSubjects?.length ? {} : {confidence: anchor || !current.shortFollowup ? 1 : 0.55}),
      source: current.shortFollowup ? "immediate_continuation_authority" : "current_turn_authority",
      knowledgeDomain: knowledgeRoute(desired,current),
      routeLock: true, noCrossDomainBleed: true
    };
    out.currentTurnAuthoritative = true;
  }

  out.currentTurnAuthorityVersion = VERSION;
  out.currentTurnClass = current.kind;
  out.followupKind = current.followupKind || "";
  out.currentTurnAuthority = {
    version: VERSION, contract: CONTINUITY_CONTRACT, kind: current.kind,
    followupKind: current.followupKind || "", isolated: !!isolated, isolatedContext: isIsolatedContext(out),
    currentText: current.raw, desiredDomain: desired, intent,
    continuityResolved: !!anchor, continuityAnchor: anchor || null,
    ...(current.knowledgeSubjects?.length ? {knowledgeSubjects: current.knowledgeSubjects, reasoningOperation: current.reasoningOperation} : {})
  };
  return out;
}

function prepareInput(input) {
  if (!isObj(input) || !isPrivateMarionContext(input)) return input;
  const current = classifyCurrentTurn(input);
  if (current.knowledgeSubjects?.length && hasPolicyHold(input)) return input;
  const isolated = isIsolatedTurn(input);
  const anchor = isolated ? null : extractContinuationAnchor(input);
  let out = applyPreparedFields(input, current, isolated, anchor);
  for (const key of ["body", "payload", "session", "meta"]) {
    if (isObj(out[key])) out[key] = applyPreparedFields(out[key], current, isolated, anchor);
  }
  out.privateAdminConversation = out.privateAdminConversation !== false;
  return out;
}

function cleanConflictingMetadata(node, desired, depth = 0, seen = new WeakSet()) {
  if (!isObj(node) || depth > MAX_DEPTH) return node;
  try { if (seen.has(node)) return node; seen.add(node); } catch (_) { return node; }
  const out = shallow(node);
  for (const key of safeKeys(out)) {
    if (desired !== "law" && /^(?:r18c.*|legal.*|lawAssessment.*|lawCrossDomain.*)$/i.test(key)) {
      delete out[key];
      continue;
    }
    if (["routing","marionIntent","meta","payload","finalEnvelope","packet","synthesis","result","stateSpinePatch","sessionPatch","memoryPatch"].includes(key) && isObj(out[key])) {
      out[key] = cleanConflictingMetadata(out[key], desired, depth + 1, seen);
    }
  }
  return out;
}

function replyFrom(value) {
  if (typeof value === "string") return text(value);
  if (!isObj(value)) return "";
  const p = isObj(value.payload) ? value.payload : {};
  const f = isObj(value.finalEnvelope) ? value.finalEnvelope : {};
  return firstText(value.directReply, value.visibleReply, value.displayReply, value.finalReply, value.reply,
    value.answer, value.response, value.text, value.message, value.lastAssistantReply, value.assistantReply,
    f.reply, f.text, f.spokenText, p.reply, p.text, p.message);
}

function anchorReply(current) {
  if (current.technicalFileWork) return technicalSubstantiveReply(current, { userText: current.raw, activeTask: current.raw, topic: current.raw, domain: "technical" });
  if (current.checkin) return "I’m doing well, Mac. I’m here, focused, and with you.";
  if (current.presence) return "I’m here, Mac. I’m with you.";
  const n = current.normalized;
  if (/\bgood morning\b|^morning\b/.test(n)) return "Good morning, Mac. I’m here with you.";
  if (/\bgood afternoon\b/.test(n)) return "Good afternoon, Mac. I’m here with you.";
  if (/\bgood evening\b|^evening\b/.test(n)) return "Good evening, Mac. I’m here with you.";
  if (/^hey\b/.test(n)) return "Hey, Mac. I’m here with you.";
  return "Hello, Mac. I’m here with you.";
}

function continuationReply(current, anchor) {
  if (!anchor || !isSubstantiveAnchor(anchor)) return "There isn’t a substantive topic to deepen in this session yet. Tell me what you want to examine, and I’ll take it from there.";
  if (anchor.domain === "technical") return technicalSubstantiveReply(current, anchor);
  if (anchor.domain === "law") return lawSubstantiveReply(current, anchor);
  const target = bounded(firstText(anchor.activeTask, anchor.topic, anchor.userText), 700).replace(/[.!?]+$/g, "");
  if (current.followupKind === "next") return `The next step for ${target} is to choose the highest-impact unresolved question, answer it directly, and turn that answer into one concrete action.`;
  return `The deeper layer of ${target} is the underlying decision: what is actually changing, what risk or opportunity matters most, and what action should follow. Start there rather than repeating the surface description.`;
}

function domainMismatch(reply, desired, current, anchor) {
  const r = lower(reply);
  if (!r) return true;
  if (current.shortFollowup && isInternalContinuationScaffold(reply)) return true;
  const lawReply = /\b(?:legal-risk|legal risk|not legal advice|legal category|jurisdiction sensitivity|governing jurisdiction|contract risk|law assessment|r18c)\b/.test(r);
  const technicalReply = /\b(?:javascript|code|runtime|router|routing|state spine|final envelope|technical|debug|file|module)\b/.test(r);
  if (desired !== "law" && lawReply) return true;
  if (desired === "technical" && !technicalReply && current.shortFollowup) return true;
  if (desired === "law" && technicalReply && !lawReply && current.shortFollowup) return true;
  if (current.anchor) {
    if (lawReply || /\b(?:diagnostic packet|final envelope missing|runtime error|route unavailable)\b/.test(r)) return true;
    if (current.greeting && !/\b(?:hello|hi|hey|morning|afternoon|evening|i'm here|i am here|here with you)\b/.test(r)) return true;
    if (current.checkin && !/\b(?:i'm|i am|doing|well|good|steady|here)\b/.test(r)) return true;
    if (current.presence && !/\b(?:here|with you|connected|present)\b/.test(r)) return true;
  }
  if (current.technicalFileWork && lawReply) return true;
  if (current.shortFollowup && !anchor && (lawReply || technicalReply)) return true;
  return false;
}

function setReplyAliases(out, reply) {
  for (const key of ["reply","directReply","visibleReply","displayReply","finalReply","publicReply","answer","response","text","message","output","spokenText"]) out[key] = reply;
  return out;
}

function buildNextAnchor(input, result, desired, current, prior) {
  const reply = replyFrom(result);
  const base = prior ? { ...prior } : {};
  const explicit = !current.shortFollowup;
  const activeUserText = explicit ? current.raw : firstText(base.userText, current.raw);
  const topic = explicit ? firstText(current.raw, base.topic) : firstText(base.topic, base.userText);
  return {
    contract: CONTINUITY_CONTRACT,
    version: VERSION,
    authority: "latest_accepted_private_marion_turn",
    sessionId: firstText(input.sessionId, isObj(input.meta) ? input.meta.sessionId : "", base.sessionId),
    turnId: firstText(input.turnId, input.requestId, isObj(input.meta) ? input.meta.turnId : ""),
    domain: desired || base.domain || "general",
    intent: desiredIntent(desired || base.domain || "general", current),
    userText: bounded(activeUserText, 1800),
    assistantReply: bounded(reply, 1800),
    topic: bounded(topic, 1000),
    activeTask: bounded(firstText(explicit ? current.raw : "", base.activeTask, base.topic), 1000),
    surfaceRequest: bounded(firstText(base.surfaceRequest, activeUserText), 1000),
    deeperIntent: bounded(base.deeperIntent, 1000),
    operationalRisk: bounded(base.operationalRisk, 1000),
    executionMode: bounded(base.executionMode, 500),
    nextAction: bounded(firstText(current.followupKind === "order" ? "implement_in_guarded_sequence" : "", current.followupKind === "validation" ? "run_regression_validation" : "", base.nextAction), 1000),
    technicalTarget: bounded(firstText(base.technicalTarget, desired === "technical" ? topic : ""), 600),
    activeSubject: bounded(firstText(base.activeSubject, base.activeTask, topic, activeUserText), 1000),
    lastFollowupText: bounded(current.shortFollowup ? current.raw : "", 600),
    progressionStage: bounded(current.followupKind || (explicit ? "anchor" : base.progressionStage), 64),
    followupDepth: Math.max(0, Number(base.followupDepth || 0)) + (current.shortFollowup ? 1 : 0),
    followupKind: current.followupKind || "",
    trustedFinal: true,
    noOlderDomainOverride: true,
    updatedAt: nowMs()
  };
}

function projectContinuityFields(out, input, desired, current, priorAnchor) {
  const nextAnchor = buildNextAnchor(input, out, desired, current, priorAnchor);
  const carry = {
    continuityAnchor: nextAnchor,
    immediateContinuation: {
      contract: CONTINUITY_CONTRACT,
      active: true,
      domain: nextAnchor.domain,
      intent: nextAnchor.intent,
      followupDepth: nextAnchor.followupDepth,
      followupKind: nextAnchor.followupKind,
      previousUserText: nextAnchor.userText,
      previousAssistantReply: nextAnchor.assistantReply,
      activeTask: nextAnchor.activeTask,
      surfaceRequest: nextAnchor.surfaceRequest,
      deeperIntent: nextAnchor.deeperIntent,
      operationalRisk: nextAnchor.operationalRisk,
      executionMode: nextAnchor.executionMode,
      nextAction: nextAnchor.nextAction,
      technicalTarget: nextAnchor.technicalTarget,
      activeSubject: nextAnchor.activeSubject,
      lastFollowupText: nextAnchor.lastFollowupText,
      progressionStage: nextAnchor.progressionStage,
      authority: nextAnchor.authority,
      noOlderDomainOverride: true,
      updatedAt: nextAnchor.updatedAt
    },
    lastUserText: current.raw,
    lastAssistantReply: nextAnchor.assistantReply,
    lastTopic: nextAnchor.topic,
    activeTask: nextAnchor.activeTask,
    activeSubject: nextAnchor.activeSubject,
    lastFollowupText: nextAnchor.lastFollowupText,
    progressionStage: nextAnchor.progressionStage,
    domain: nextAnchor.domain,
    primaryDomain: nextAnchor.domain,
    selectedDomain: nextAnchor.domain,
    knowledgeDomain: nextAnchor.domain === "law" ? "law" : "",
    currentTurnAuthorityVersion: VERSION
  };
  out.memoryPatch = { ...(isObj(out.memoryPatch) ? out.memoryPatch : {}), ...carry };
  out.sessionPatch = { ...(isObj(out.sessionPatch) ? out.sessionPatch : {}), ...carry };
  out.stateSpinePatch = { ...(isObj(out.stateSpinePatch) ? out.stateSpinePatch : {}), ...carry };
  out.continuityAnchor = nextAnchor;
  out.immediateContinuation = carry.immediateContinuation;
  return out;
}

function enforceRouterResult(result, input) {
  const current = classifyCurrentTurn(input);
  if (!isPrivateMarionContext(input) || !isObj(result)) return result;
  if (result.ok === false || result.blocked === true || result.requiresRetry === true ||
      result.routeFailClosed === true || result.awaitingMarion === true) return result;
  const anchor = current.shortFollowup ? extractContinuationAnchor(input) : null;
  const enforce = singleExplanation(current) || current.anchor || current.technicalFileWork || current.law || current.shortFollowup || explicitDomainFromText(current.raw)==="finance";
  if (!enforce || (singleExplanation(current) && (hasPolicyHold(result)||hasPolicyHold(input)))) return result;
  const desired = desiredDomain(input, current, anchor) || "general";
  const intent = desiredIntent(desired, current);
  const out = cleanConflictingMetadata(result, desired);
  // Route classification must not grant success or final authority.
  out.marionIntent = {
    ...(isObj(out.marionIntent) ? out.marionIntent : {}),
    activate: !current.anchor, intent,
    subIntent: current.shortFollowup ? current.followupKind : current.kind,
    ...(singleExplanation(current) ? {} : {confidence: current.shortFollowup && !anchor ? 0.55 : 1}),
    reason: current.shortFollowup ? (anchor ? "immediate_previous_turn_continuity" : "continuation_anchor_missing") : "current_explicit_turn_precedence",
    knowledgeDomain: knowledgeRoute(desired,current),
    knowledgeDomainExplicit: desired === "law" || singleExplanation(current),
    secondaryDomains: [],
    routeLock: true, noCrossDomainBleed: true,
    continuationAnchor: anchor || null
  };
  out.routing = {
    ...(isObj(out.routing) ? out.routing : {}),
    domain: desired, primaryDomain: desired, selectedDomain: desired,
    knowledgeDomain: knowledgeRoute(desired,current),
    intent, subIntent: current.shortFollowup ? current.followupKind : current.kind,
    mode: current.shortFollowup ? "immediate_continuation" : "private_conversation",
    depth: current.followupKind === "depth" ? "deep" : "relational",
    routeLock: true, routeAmbiguous: false, routeFailClosed: false,
    secondaryDomains: [], noCrossDomainBleed: true,
    continuationAnchor: anchor || null,
    continuationAuthority: current.shortFollowup ? "immediate_previous_accepted_turn" : "current_explicit_turn",
    currentTurnAuthorityVersion: VERSION
  };
  out.domain = desired;
  out.primaryDomain = desired;
  out.selectedDomain = desired;
  out.knowledgeDomain = knowledgeRoute(desired,current);
  out.intent = intent;
  out.effectivePrompt = effectivePromptFor(current, anchor);
  out.continuityAnchor = anchor || null;
  out.currentTurnAuthorityVersion = VERSION;
  out.currentTurnClass = current.kind;
  return out;
}

// Semantic continuity is NOT a response signer. Only the canonical finalizer
// may set final flags, signatures or visible reply aliases.
function currentTurnCertified(value, input) {
  if (!isObj(value) || !isObj(value.finalEnvelope)) return false;
  const f = value.finalEnvelope;
  const p = isObj(value.payload) ? value.payload : {};
  const turnId = firstText(input.turnId, isObj(input.meta) ? input.meta.turnId : "");
  const finalTurnId = firstText(isObj(f.meta) ? f.meta.turnId : "", f.turnId);
  if (!turnId || !finalTurnId || turnId !== finalTurnId) return false;
  const sessionId = sessionIdFrom(input);
  if (!sessionId || f.sessionId !== sessionId) return false;
  try { if (!require("./marionFinalEnvelope.js").validateReplyContract(f).ok) return false; } catch (_) { return false; }
  if (value.ok !== true || value.final !== true || value.marionFinal !== true ||
      value.canEmit !== true || f.ok !== true || f.final !== true ||
      f.marionFinal !== true || f.canEmit !== true || f.currentTurnBound !== true ||
      f.semanticAuthority !== "marion" ||
      !isObj(f.completionStatus) || f.completionStatus.complete !== true ||
      !isObj(f.adaptiveTrustVerification) || f.adaptiveTrustVerification.allowEmit !== true ||
      value.blocked === true || f.blocked === true || p.blocked === true ||
      value.requiresRetry === true || f.requiresRetry === true ||
      value.awaitingMarion === true || f.awaitingMarion === true) return false;
  if (!firstText(f.reply) || !firstText(f.signature) || !firstText(f.replySignature) ||
      !firstText(value.reply) || value.reply !== f.reply) return false;
  // An immutable certified reply must be the one visible through all populated aliases.
  for (const item of [value, f, p]) {
    for (const key of ["authoritativeReply", "reply", "text", "message", "answer", "response",
      "output", "displayReply", "visibleReply", "finalReply", "directReply", "publicReply", "spokenText", "speechText"]) {
      if (typeof item[key] === "string" && item[key].length && item[key] !== f.reply) return false;
    }
  }
  return true;
}

function enforceResult(result, input) {
  if (!isPrivateMarionContext(input)) return result;
  const current = classifyCurrentTurn(input);
  const enforce = current.anchor || current.technicalFileWork || current.law || current.shortFollowup || explicitDomainFromText(current.raw)==="finance";
  if (!enforce || !isObj(result)) return result;
  // Non-final and rejected candidates must reach the canonical gate unchanged.
  // In particular, never turn a Composer draft into a final packet.
  if (!currentTurnCertified(result, input)) return result;
  const anchor = current.shortFollowup ? extractContinuationAnchor(input) : null;
  const desired = desiredDomain(input, current, anchor) || "general";
  const reply = result.finalEnvelope.reply;
  // A signed final cannot be rewritten in-place. Any semantic correction must
  // return to the Composer and be signed by the canonical finalizer.
  if (domainMismatch(reply, desired, current, anchor) || isInternalContinuationScaffold(reply)) {
    const clear = {
      ok: false, final: false, marionFinal: false, canEmit: false,
      handled: true, blocked: true, requiresRetry: true, awaitingMarion: true,
      error: "MARION_FINAL_AUTHORITY_REQUIRED",
      failureSignature: "CURRENT_TURN_SEMANTIC_MISMATCH",
      reply: "", text: "", message: "", answer: "", response: "", output: "",
      authoritativeReply: "", directReply: "", visibleReply: "", displayReply: "",
      finalReply: "", spokenText: "", speechText: "",
      memoryPatch: {}, sessionPatch: {}, stateSpinePatch: {},
      diagnostics: { currentTurnAuthorityRejection: "semantic_mismatch_requires_recomposition" }
    };
    return clear;
  }
  // Attach continuation state *only* to an already certified answer, never
  // change the signed reply, envelope or flags. Preserve unrelated state fields.
  const out = { ...result };
  // Stage 7: derive carry from the certified reply, not an empty projection.
  // Canonical continuity fields outrank stale upstream patch fields; unrelated
  // upstream metadata is preserved. No signed surface or envelope is changed.
  const patch = { reply: result.finalEnvelope.reply };
  projectContinuityFields(patch, input, desired, current, anchor);
  out.memoryPatch = { ...(isObj(result.memoryPatch) ? result.memoryPatch : {}), ...patch.memoryPatch };
  out.sessionPatch = { ...(isObj(result.sessionPatch) ? result.sessionPatch : {}), ...patch.sessionPatch };
  out.stateSpinePatch = { ...(isObj(result.stateSpinePatch) ? result.stateSpinePatch : {}), ...patch.stateSpinePatch };
  out.continuityAnchor = patch.continuityAnchor;
  out.immediateContinuation = patch.immediateContinuation;
  return out;
}

function scrubStateForCurrentTurn(state, input) {
  if (!isPrivateMarionContext(input) || !isObj(state)) return state;
  const current = classifyCurrentTurn(input);
  const anchor = current.shortFollowup ? extractContinuationAnchor(input) : null;
  const enforce = singleExplanation(current) || current.anchor || current.technicalFileWork || current.law || current.shortFollowup || explicitDomainFromText(current.raw)==="finance";
  if (!enforce || (singleExplanation(current) && (hasPolicyHold(state)||hasPolicyHold(input)))) return state;
  const desired = desiredDomain(input, current, anchor) || "general";
  let out = cleanConflictingMetadata(state, desired);
  out.domain = desired;
  out.primaryDomain = desired;
  out.selectedDomain = desired;
  out.knowledgeDomain = knowledgeRoute(desired,current);
  out.intent = desiredIntent(desired, current);
  out.currentTurnAuthorityVersion = VERSION;
  out.currentTurnClass = current.kind;
  // Scrubbing state does not commit a turn. Accepted continuity is written only
  // after the canonical final was certified.

  return out;
}

function prepareArgumentList(args) {
  const arr = Array.from(args || []);
  let contextIndex = -1;
  for (let i = 0; i < arr.length; i += 1) {
    if (isObj(arr[i]) && isPrivateMarionContext(arr[i]) && extractCurrentText(arr[i])) { contextIndex = i; break; }
  }
  if (contextIndex < 0) {
    for (let i = 0; i < arr.length; i += 1) {
      if (isObj(arr[i]) && extractCurrentText(arr[i])) { contextIndex = i; break; }
    }
  }
  if (contextIndex < 0 && isObj(arr[0])) contextIndex = 0;
  if (contextIndex >= 0) {
    const prepared = prepareInput(arr[contextIndex]);
    arr[contextIndex] = prepared;
    const current = classifyCurrentTurn(prepared);
    const isolated = isIsolatedTurn(prepared);
    const anchor = current.shortFollowup && !isolated ? extractContinuationAnchor(prepared) : null;
    if (current.anchor || current.technicalFileWork || current.law || current.shortFollowup) {
      for (let i = 0; i < arr.length; i += 1) {
        if (i !== contextIndex && isObj(arr[i])) {
          const withContext = {
            ...arr[i],
            privateAdminConversation: prepared.privateAdminConversation !== false,
            marionAdminConversation: prepared.marionAdminConversation === true,
            directMarionAdminInterface: prepared.directMarionAdminInterface === true,
            sessionId: firstText(arr[i].sessionId, prepared.sessionId),
            turnId: firstText(arr[i].turnId, prepared.turnId)
          };
          arr[i] = applyPreparedFields(withContext, current, isolated, anchor);
        }
      }
    }
  }
  return { args: arr, input: contextIndex >= 0 ? arr[contextIndex] : {} };
}

module.exports = {
  VERSION,
  CONTINUITY_CONTRACT,
  extractCurrentText,
  classifyCurrentTurn,
  followupKind,
  isPrivateMarionContext,
  isIsolatedContext,
  isIsolatedTurn,
  extractContinuationAnchor,
  desiredDomain,
  desiredIntent,
  effectivePromptFor,
  prepareInput,
  prepareArgumentList,
  scrubConflictingCarry,
  enforceRouterResult,
  enforceResult,
  scrubStateForCurrentTurn,
  replyFrom,
  anchorReply,
  continuationReply,
  domainMismatch,
  buildNextAnchor,
  isSubstantiveAnchor,
  isInternalContinuationScaffold,
  technicalSubstantiveReply,
  technicalReasoningOperation,
  lawSubstantiveReply
};

/* MARION_CONVERSATION_FLOW_LAYERS_9_10_11_CURRENT_TURN_V11_START */
(function marionConversationFlowCurrentTurnV11(){
  "use strict";
  const api=module.exports&&typeof module.exports==="object"?module.exports:null;if(!api||api.__marionConversationFlowCurrentTurnV11)return;
  let registry=null;try{registry=require("./conversation/marionConversationLayerRegistry.js");}catch(_){registry=null;}if(!registry)return;
  function obj(v){return v&&typeof v==="object"&&!Array.isArray(v)?v:{}}
  function privateTurn(v){const s=obj(v),c=obj(s.privateRuntimeContext);return s.privateAdminConversation===true||s.marionAdminConversation===true||s.directMarionAdminInterface===true||s.scope==="private_admin"||c.version;}
  function wrapInput(fn){if(typeof fn!=="function"||fn.__marionConversationFlowCurrentTurnV11)return fn;const w=function(input){const base=fn.apply(this,arguments);if(!privateTurn(base)&&!privateTurn(input))return base;return registry.applyToInput(obj(base),obj(obj(base).previousMemory));};w.__marionConversationFlowCurrentTurnV11=true;return w;}
  function wrapResult(fn){if(typeof fn!=="function"||fn.__marionConversationFlowCurrentTurnV11)return fn;const w=function(result,input){const out=fn.apply(this,arguments);if(!privateTurn(input))return out;const prepared=registry.applyToInput(obj(input),obj(obj(input).previousMemory));return registry.attachToResult(out,obj(prepared.conversationFlow));};w.__marionConversationFlowCurrentTurnV11=true;return w;}
  if(typeof api.prepareInput==="function")api.prepareInput=wrapInput(api.prepareInput);
  for(const name of ["enforceRouterResult","enforceResult","scrubStateForCurrentTurn"]){if(typeof api[name]==="function")api[name]=wrapResult(api[name]);}
  const oldArgs=api.prepareArgumentList;if(typeof oldArgs==="function")api.prepareArgumentList=function(){const out=oldArgs.apply(this,arguments);if(!out||!Array.isArray(out.args)||!privateTurn(out.input))return out;const prepared=registry.applyToInput(obj(out.input),obj(obj(out.input).previousMemory));const args=out.args.map(x=>x===out.input?prepared:x);return {...out,args,input:prepared};};
  api.__marionConversationFlowCurrentTurnV11=true;api.MARION_CONVERSATION_FLOW_CURRENT_TURN_VERSION=registry.VERSION;api.marionConversationLayers=registry;
})();
/* MARION_CONVERSATION_FLOW_LAYERS_9_10_11_CURRENT_TURN_V11_END */


/* MARION_OUTCOME_FLOW_LAYERS_12_13_14_CURRENT_TURN_V14_START */
(function marionOutcomeFlowCapabilityV14(){
  "use strict";
  try{
    const api=module.exports&&typeof module.exports==="object"?module.exports:null;if(!api)return;
    const registry=require("./conversation/marionConversationLayerRegistry.js");
    api.MARION_CONVERSATION_LAYERS_VERSION=registry.VERSION;
    api.MARION_OUTCOME_FLOW_VERSION=registry.outcomeCoordinator&&registry.outcomeCoordinator.VERSION||"";
    api.MARION_OUTCOME_AWARENESS_VERSION=registry.outcomeAwareness&&registry.outcomeAwareness.VERSION||"";
    api.MARION_COMMITMENT_TRACKER_VERSION=registry.commitmentTracker&&registry.commitmentTracker.VERSION||"";
    api.MARION_ANTICIPATORY_GUIDANCE_VERSION=registry.anticipatoryGuidance&&registry.anticipatoryGuidance.VERSION||"";
    api.getMarionOutcomeFlowStatus=function(){return registry.getStatus();};
    api.marionConversationLayers=registry;
    api.__marionOutcomeFlowCapabilityV14=true;
  }catch(_){}
})();
/* MARION_OUTCOME_FLOW_LAYERS_12_13_14_CURRENT_TURN_V14_END */

/* MARION_STRATEGIC_FLOW_LAYERS_15_16_17_CURRENT_TURN_V17_START */
(function marionStrategicFlowCapabilityV17(){
  "use strict";
  try{
    const api=module.exports&&typeof module.exports==="object"?module.exports:null;if(!api)return;
    const registry=require("./conversation/marionConversationLayerRegistry.js");
    api.MARION_CONVERSATION_LAYERS_VERSION=registry.VERSION;
    api.MARION_STRATEGIC_FLOW_VERSION=registry.strategicCoordinator&&registry.strategicCoordinator.VERSION||"";
    api.MARION_STRATEGIC_OBJECTIVE_ALIGNMENT_VERSION=registry.strategicObjectiveAlignment&&registry.strategicObjectiveAlignment.VERSION||"";
    api.MARION_PREDICTIVE_RISK_MODEL_VERSION=registry.predictiveRiskModel&&registry.predictiveRiskModel.VERSION||"";
    api.MARION_STRATEGIC_PATHWAY_SYNTHESIS_VERSION=registry.strategicPathwaySynthesizer&&registry.strategicPathwaySynthesizer.VERSION||"";
    api.getMarionStrategicFlowStatus=function(){return registry.getStatus();};
    api.projectMarionStrategicFlowState=function(value){return registry.strategicCoordinator.projectState(value&&value.strategicFlow?value.strategicFlow:value);};
    api.marionConversationLayers=registry;
    api.MARION_STRATEGIC_FLOW_METADATA_PRIVATE=true;
    api.MARION_STRATEGIC_AUTOMATIC_EXECUTION_ALLOWED=false;
    api.__marionStrategicFlowCapabilityV17=true;
  }catch(_){}
})();
/* MARION_STRATEGIC_FLOW_LAYERS_15_16_17_CURRENT_TURN_V17_END */



/* MARION_STRATEGIC_CURRENT_TURN_DIRECTIVE_V17_START */
(function marionStrategicCurrentTurnDirectiveV17(){
  "use strict";
  try{
    const api=module.exports&&typeof module.exports==="object"?module.exports:null;if(!api)return;
    function text(v){try{return String(v==null?"":v).replace(/\s+/g," ").trim()}catch(_){return""}}
    api.classifyStrategicCurrentTurnDirective=function(value){
      const p=text(value&&typeof value==="object"?(value.prompt||value.userText||value.text||value.message):value).toLowerCase();
      return {
        objectiveChanged:/\b(?:change|replace|reset|update|new)\s+(?:the\s+)?(?:(?:governing|program|project|milestone|task)\s+)?(?:objective|goal|priority)\b|\b(?:our|the|my)\s+(?:new\s+)?(?:(?:governing|program|project|milestone|task)\s+)?(?:objective|goal|priority)\s+is\b/.test(p),
        cancelPathway:/\b(?:cancel|drop|discard|invalidate)\s+(?:that|this|the)?\s*(?:path|pathway|plan|strategy)\b/.test(p),
        keepBaseline:/\b(?:keep|retain|preserve)\s+(?:the\s+)?current\s+baseline\b/.test(p),
        explicitPathApproval:/\b(?:approve|authorize|go ahead with|proceed with)\b.{0,80}\b(?:path|pathway|option|baseline|additive|pilot|phased)\b/.test(p)
      };
    };
    api.MARION_STRATEGIC_CURRENT_TURN_DIRECTIVE_VERSION="nyx.marion.strategicCurrentTurnDirective/1.0";
  }catch(_){}
})();
/* MARION_STRATEGIC_CURRENT_TURN_DIRECTIVE_V17_END */

/* MARION_COMPLETION_FLOW_LAYERS_18_19_20_CURRENT_TURN_V20_START */
(function marionCompletionFlowCurrentTurnV20(){
  "use strict";
  try{
    const api=module.exports&&typeof module.exports==="object"?module.exports:null;if(!api)return;
    const registry=require("./conversation/marionConversationLayerRegistry.js");
    function text(v){try{return String(v==null?"":v).replace(/\s+/g," ").trim()}catch(_){return""}}
    api.classifyCompletionCurrentTurnDirective=function(value){
      const prompt=text(value&&typeof value==="object"?(value.prompt||value.userText||value.text||value.message):value);
      return {
        explicitGoal:registry.goalRealignment.extractExplicitGoal(prompt),
        explicitConstraint:registry.goalRealignment.extractConstraint(prompt),
        closureRequested:registry.decisionClosure.closureSignal(prompt),
        validationReported:registry.decisionClosure.validationSignal(prompt),
        hardStopAtLayer20:/\bhard stop at layer 20\b/i.test(prompt)
      };
    };
    api.MARION_CONVERSATION_LAYERS_VERSION=registry.VERSION;
    api.MARION_COMPLETION_FLOW_VERSION=registry.completionCoordinator.VERSION;
    api.MARION_LAYER_HARD_STOP=20;
    api.MARION_IMPLICIT_GOAL_CHANGE_ALLOWED=false;
    api.MARION_HUMAN_FINAL_AUTHORITY=true;
    api.__marionCompletionFlowCapabilityV20=true;
  }catch(_){}
})();
/* MARION_COMPLETION_FLOW_LAYERS_18_19_20_CURRENT_TURN_V20_END */

/* MARION_NUANCE_PHASE_A_CURRENT_TURN_INTEGRATION_V2_START */
(function marionNuancePhaseACurrentTurnIntegrationV2(){
  "use strict";
  const api=module.exports&&typeof module.exports==="object"?module.exports:null;
  if(!api||api.__marionNuancePhaseACurrentTurnIntegrationV2)return;
  const PATCH_VERSION="nyx.marion.nuance.currentTurnIntegration/2.0";
  const PHASE_A_CONTRACT="nyx.marion.nuance.phaseA/1.0";
  const HARD_STOP_LAYER=24;
  let envelope=null;try{envelope=require("./nuance/marionNuanceEnvelope.js");}catch(_){envelope=null;}
  function obj(v){return v&&typeof v==="object"&&!Array.isArray(v)?v:{};}
  function clean(v,max=240){if(typeof v==="string")return v.replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,max);return"";}
  function turnIdOf(v){const s=obj(v),b=obj(s.body),p=obj(s.payload),m=obj(s.meta);return clean(s.turnId||s.currentTurnId||b.turnId||p.turnId||m.turnId,160);}
  function validNuance(n,turnId){const x=obj(n);if(x.contract!==PHASE_A_CONTRACT||x.phase!=="A"||!turnId||!x.turnId||clean(x.turnId,160)!==turnId)return false;if(!envelope||typeof envelope.validateMarionNuanceEnvelope!=="function")return false;try{return envelope.validateMarionNuanceEnvelope(x).ok===true;}catch(_){return false;}}
  function sanitizeInput(raw){
    const input=obj(raw);if(typeof api.isPrivateMarionContext==="function"&&!api.isPrivateMarionContext(input))return input;
    const turnId=turnIdOf(input),rawNuanceContext=obj(input.nuanceContext),phaseANuance=obj(input.phaseANuance);
    const genericIsPhaseB=rawNuanceContext.contract==="nyx.marion.nuance.phaseB/1.0"&&rawNuanceContext.phase==="B";
    const nuance=Object.keys(phaseANuance).length?phaseANuance:(genericIsPhaseB?{}:rawNuanceContext);
    const phaseAClaimed=Object.keys(phaseANuance).length>0||(!genericIsPhaseB&&Object.keys(rawNuanceContext).length>0)||["nuanceCurrentTurnVerified","nuanceInteractionState","nuanceCorrectionOverride","nuanceCurrentTurnIntegrationVersion","internalNuanceTurnId"].some(key=>input[key]===true||(key==="internalNuanceTurnId"&&!!input[key]));
    if(!phaseAClaimed)return input;
    const valid=validNuance(nuance,turnId);
    let out={...input};
    if(!valid){if(!genericIsPhaseB)delete out.nuanceContext;delete out.phaseANuance;delete out.nuanceStatePatch;delete out.nuanceCurrentTurnVerified;delete out.nuanceInteractionState;delete out.nuanceCorrectionOverride;delete out.nuanceCurrentTurnIntegrationVersion;delete out.internalNuanceTurnId;delete out.currentTurnNuanceOverride;delete out.staleEmotionMustYield;out.staleNuanceRejected=true;out.staleNuanceRejectedReason="turn_or_contract_or_verifier_mismatch";}
    else{
      const l24=obj(nuance.layer24),state=clean(l24.currentState,60),flags=obj(l24.controlFlags),correction=flags.correctionOverride===true||["correction","disagreement","clarification"].includes(state);
      out.nuanceContext=nuance;out.phaseANuance=nuance;out.nuanceCurrentTurnVerified=true;out.nuanceInteractionState=state;out.nuanceCorrectionOverride=correction;
      if(correction){
        const pm=obj(out.previousMemory),sp=obj(pm.stateSpine),ns=obj(sp.nuanceState||pm.nuanceState);
        const scrubbed={...ns,emotionalCandidate:"",emotionalConfidence:0,emotionalCueTtlTurns:0};
        out.previousMemory={...pm,nuanceState:scrubbed,stateSpine:{...sp,nuanceState:scrubbed}};
        out.staleEmotionMustYield=true;
        out.currentTurnNuanceOverride=true;
      }
    }
    return out;
  }
  const originalPrepare=api.prepareInput;
  if(typeof originalPrepare==="function")api.prepareInput=function(value){const prepared=originalPrepare.call(this,value);return prepared&&typeof prepared.then==="function"?prepared.then(sanitizeInput):sanitizeInput(prepared);};
  const originalArgs=api.prepareArgumentList;
  if(typeof originalArgs==="function")api.prepareArgumentList=function(argsLike){const result=obj(originalArgs.call(this,argsLike)),args=Array.isArray(result.args)?result.args.slice():Array.from(argsLike||[]);let index=-1;for(let i=0;i<args.length;i++){if(obj(args[i]).privateAdminConversation===true||obj(args[i]).marionAdminConversation===true||obj(args[i]).directMarionAdminInterface===true){index=i;break;}}if(index>=0)args[index]=api.prepareInput(args[index]);return{...result,args,input:index>=0?args[index]:result.input};};
  function wrapResult(fn){if(typeof fn!=="function")return fn;return function(result,input){const out=fn.apply(this,arguments);const attach=value=>{if(!value||typeof value!=="object")return value;const prepared=sanitizeInput(input),nuance=obj(prepared.nuanceContext);if(!Object.keys(nuance).length)return value;const l24=obj(nuance.layer24);return{...value,nuanceCurrentTurnVerified:true,nuanceInteractionState:clean(l24.currentState,60),nuanceCorrectionOverride:obj(l24.controlFlags).correctionOverride===true,internalNuanceTurnId:clean(nuance.turnId,160),meta:{...obj(value.meta),nuanceCurrentTurnIntegrationVersion:PATCH_VERSION,nuanceCurrentTurnVerified:true,staleNuanceRejected:false}};};return out&&typeof out.then==="function"?out.then(attach):attach(out);};}
  if(typeof api.enforceResult==="function")api.enforceResult=wrapResult(api.enforceResult);
  if(typeof api.enforceRouterResult==="function")api.enforceRouterResult=wrapResult(api.enforceRouterResult);
  api.validateNuanceForCurrentTurn=function(input){const turnId=turnIdOf(input),nuance=obj(obj(input).nuanceContext||obj(input).phaseANuance);return{ok:validNuance(nuance,turnId),verifierReady:!!(envelope&&typeof envelope.validateMarionNuanceEnvelope==="function"),turnId,nuanceTurnId:clean(nuance.turnId,160),contract:PHASE_A_CONTRACT};};
  api.MARION_NUANCE_PHASE_A_CURRENT_TURN_VERSION=PATCH_VERSION;
  api.MARION_NUANCE_PHASE_A_CONTRACT=PHASE_A_CONTRACT;
  api.MARION_LAYER_HARD_STOP=HARD_STOP_LAYER;
  api.__marionNuancePhaseACurrentTurnIntegrationV2=true;
})();
/* MARION_NUANCE_PHASE_A_CURRENT_TURN_INTEGRATION_V2_END */

/* MARION_NUANCE_PHASE_B_CurrentTurnIntegration_V1_START */
(function marionNuancePhaseBCurrentTurnIntegrationV1(){
  "use strict";
  const api=module.exports&&typeof module.exports==="object"?module.exports:null;
  if(!api||api.__marionNuancePhaseBCurrentTurnIntegrationV1)return;
  const PHASE_B_CONTRACT="nyx.marion.nuance.phaseB/1.0";
  const PHASE_A_CONTRACT="nyx.marion.nuance.phaseA/1.0";
  const HARD_STOP_LAYER=26;
  function obj(v){return v&&typeof v==="object"&&!Array.isArray(v)?v:{};}
  function clean(v,max=240){try{return String(v==null?"":v).replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,max);}catch(_){return"";}}
  function phaseB(v){const x=obj(v),candidates=[x.phaseBNuance,x.nuancePhaseBContext,x.phaseBContext,x.nuanceContext,obj(x.payload).phaseBNuance,obj(x.payload).nuancePhaseBContext];for(const n of candidates){const q=obj(n);if(q.contract===PHASE_B_CONTRACT&&q.phase==="B")return q;}return{};}
  function phaseAFrom(n){const b=obj(n),a=obj(b.phaseA);return a.contract===PHASE_A_CONTRACT?a:{};}
  function summary(n){const b=obj(n),l25=obj(b.layer25),l26=obj(b.layer26),g=obj(b.subtextGate),p=obj(b.responsePosture),a=phaseAFrom(b),l24=obj(a.layer24);return{contract:PHASE_B_CONTRACT,phase:"B",turnId:clean(b.turnId,160),interactionState:clean(l24.currentState,60),primaryStance:clean(l25.primaryStance,80),secondaryStances:Array.isArray(l25.secondaryStances)?l25.secondaryStances.slice(0,2):[],modifiers:Array.isArray(l25.modifiers)?l25.modifiers.slice(0,4):[],stanceConfidence:Number(l25.confidence||0),literalIntent:clean(l26.literalIntent,120),primaryPragmaticIntent:clean(l26.primaryPragmaticIntent,120),secondaryPragmaticIntents:Array.isArray(l26.secondaryPragmaticIntents)?l26.secondaryPragmaticIntents.slice(0,2):[],conversationControl:clean(obj(l26.conversationControl).category,100),pragmaticConfidence:Number(l26.confidence||0),subtextPolicy:clean(g.subtextPolicy,80),answerStructure:Array.isArray(p.answerStructure)?p.answerStructure.slice(0,6):[],literalIntentPreserved:g.literalIntentPreserved!==false,noUserFacingDiagnostics:true};}

  let envelope=null;try{envelope=require("./nuance/marionNuancePhaseBEnvelope.js");}catch(_){envelope=null;}
  function idOf(v){const x=obj(v),b=obj(x.body),p=obj(x.payload),m=obj(x.meta);return clean(x.turnId||x.currentTurnId||b.turnId||p.turnId||m.turnId,160);}
  function valid(b,id){const x=obj(b);if(x.contract!==PHASE_B_CONTRACT||x.phase!=="B"||!id||!x.turnId||clean(x.turnId,160)!==id)return false;if(!envelope||typeof envelope.validatePhaseBEnvelope!=="function")return false;try{return envelope.validatePhaseBEnvelope(x).ok===true;}catch(_){return false;}}
  function sanitize(raw){const input=obj(raw);if(typeof api.isPrivateMarionContext==="function"&&!api.isPrivateMarionContext(input))return input;const b=phaseB(input),id=idOf(input);if(!Object.keys(b).length)return input;if(!valid(b,id)){const out={...input};delete out.phaseBNuance;delete out.nuancePhaseBContext;delete out.phaseBContext;delete out.phaseBStatePatch;delete out.phaseBNuanceCurrentTurnVerified;delete out.phaseBPrimaryStance;delete out.phaseBPrimaryPragmaticIntent;delete out.phaseBCorrectionOverride;delete out.literalIntentPreserved;delete out.nuanceHardStopLayer;delete out.stalePragmaticIntentMustYield;let preservePhaseACorrection=false;try{preservePhaseACorrection=typeof api.validateNuanceForCurrentTurn==="function"&&api.validateNuanceForCurrentTurn(input).ok===true&&input.nuanceCorrectionOverride===true;}catch(_){}if(!preservePhaseACorrection){delete out.currentTurnNuanceOverride;delete out.staleEmotionMustYield;}out.stalePhaseBNuanceRejected=true;out.stalePhaseBNuanceRejectedReason="turn_or_contract_or_verifier_mismatch";return out;}const s=summary(b),p=obj(b.layer26),a=phaseAFrom(b),l24=obj(a.layer24),correction=["correction","disagreement","clarification"].includes(clean(l24.currentState,60))||["direct_correction","indirect_correction","explicit_disagreement","polite_disagreement"].includes(clean(p.primaryPragmaticIntent,120));let out={...input,phaseBNuance:b,nuancePhaseBContext:b,phaseBNuanceCurrentTurnVerified:true,phaseBPrimaryStance:s.primaryStance,phaseBPrimaryPragmaticIntent:s.primaryPragmaticIntent,phaseBCorrectionOverride:correction,literalIntentPreserved:s.literalIntentPreserved,nuanceHardStopLayer:HARD_STOP_LAYER};if(correction){const pm=obj(out.previousMemory),ns=obj(pm.nuanceState),scrub={...ns,emotionalCandidate:"",emotionalConfidence:0,emotionalCueTtlTurns:0,pragmaticIntent:"",pragmaticIntentConfidence:0,pragmaticIntentTtlTurns:0};out.previousMemory={...pm,nuanceState:scrub};out.staleEmotionMustYield=true;out.stalePragmaticIntentMustYield=true;out.currentTurnNuanceOverride=true;}return out;}
  const original=api.prepareInput;if(typeof original==="function")api.prepareInput=function(v){const prepared=original.call(this,v);return prepared&&typeof prepared.then==="function"?prepared.then(sanitize):sanitize(prepared);};
  api.validatePhaseBNuanceForCurrentTurn=function(input){const b=phaseB(input),id=idOf(input);return{ok:valid(b,id),verifierReady:!!(envelope&&typeof envelope.validatePhaseBEnvelope==="function"),turnId:id,nuanceTurnId:clean(b.turnId,160),contract:PHASE_B_CONTRACT,literalIntentPreserved:summary(b).literalIntentPreserved};};

  api.MARION_NUANCE_PHASE_B_CONTRACT=PHASE_B_CONTRACT;
  api.MARION_LAYER_HARD_STOP=HARD_STOP_LAYER;
  api.__marionNuancePhaseBCurrentTurnIntegrationV1=true;
})();
/* MARION_NUANCE_PHASE_B_CurrentTurnIntegration_V1_END */

/* MARION_NUANCE_POST_PREPARE_FAIL_CLOSED_V3_START */
(function marionNuancePostPrepareFailClosedV3(){
  "use strict";
  const api=module.exports&&typeof module.exports==="object"?module.exports:null;
  if(!api||api.__marionNuancePostPrepareFailClosedV3)return;
  const PHASE_A="nyx.marion.nuance.phaseA/1.0";
  const PHASE_B="nyx.marion.nuance.phaseB/1.0";
  const NESTED=["body","payload","session","meta"];
  const A_FLAGS=["nuanceCurrentTurnVerified","nuanceInteractionState","nuanceCorrectionOverride","nuanceCurrentTurnIntegrationVersion","internalNuanceTurnId"];
  const B_FLAGS=["phaseBNuanceCurrentTurnVerified","phaseBPrimaryStance","phaseBPrimaryPragmaticIntent","phaseBCorrectionOverride","literalIntentPreserved","nuanceHardStopLayer","stalePragmaticIntentMustYield"];
  const A_KEYS=["phaseANuance","nuanceStatePatch",...A_FLAGS];
  const B_KEYS=["phaseBNuance","nuancePhaseBContext","phaseBContext","phaseBStatePatch",...B_FLAGS];
  const COMMON_KEYS=["currentTurnNuanceOverride","staleEmotionMustYield"];
  function obj(v){return v&&typeof v==="object"&&!Array.isArray(v)?v:{};}
  function roots(v){const x=obj(v);return [x,...NESTED.map(k=>obj(x[k]))];}
  function own(v,k){return Object.prototype.hasOwnProperty.call(v,k);}
  function nonempty(v){return Object.keys(obj(v)).length>0;}
  function turnId(v,candidate){const x=obj(v),b=obj(x.body),p=obj(x.payload),s=obj(x.session),m=obj(x.meta);return x.turnId||x.currentTurnId||b.turnId||p.turnId||s.turnId||m.turnId||obj(candidate).turnId||"";}
  function phaseBShape(n){const x=obj(n);return x.contract===PHASE_B&&x.phase==="B";}
  function findA(v){for(const r of roots(v)){if(own(r,"phaseANuance")&&nonempty(r.phaseANuance))return{value:obj(r.phaseANuance),key:"phaseANuance"};if(own(r,"nuanceContext")&&nonempty(r.nuanceContext)&&!phaseBShape(r.nuanceContext))return{value:obj(r.nuanceContext),key:"nuanceContext"};}return null;}
  function findB(v){for(const r of roots(v)){for(const k of ["phaseBNuance","nuancePhaseBContext","phaseBContext"]){if(own(r,k)&&nonempty(r[k]))return{value:obj(r[k]),key:k};}if(own(r,"nuanceContext")&&nonempty(r.nuanceContext)&&phaseBShape(r.nuanceContext))return{value:obj(r.nuanceContext),key:"nuanceContext"};}return null;}
  function anyFlag(v,keys){return roots(v).some(r=>keys.some(k=>r[k]===true||(k==="internalNuanceTurnId"&&typeof r[k]==="string"&&r[k].length>0)));}
  function validate(name,v,candidate,key){if(!candidate)return false;try{const id=turnId(v,candidate.value),normalized={...obj(v),turnId:id};normalized[key]=candidate.value;if(key==="nuanceContext")normalized.phaseANuance=candidate.value;return typeof api[name]==="function"&&obj(api[name](normalized)).ok===true;}catch(_){return false;}}
  function correctionA(n){const l=obj(obj(n).layer24),state=String(l.currentState||"").toLowerCase(),f=obj(l.controlFlags);return f.correctionOverride===true||["correction","disagreement","clarification"].includes(state);}
  function correctionB(n){const b=obj(n),a=obj(b.phaseA),l=obj(a.layer24),p=obj(b.layer26),state=String(l.currentState||"").toLowerCase(),intent=String(p.primaryPragmaticIntent||"").toLowerCase();return ["correction","disagreement","clarification"].includes(state)||["direct_correction","indirect_correction","explicit_disagreement","polite_disagreement"].includes(intent);}
  function inspect(raw){
    let isPrivate=false;try{isPrivate=typeof api.isPrivateMarionContext==="function"&&api.isPrivateMarionContext(raw)===true;}catch(_){}
    if(!isPrivate)return{private:false};
    const a=findA(raw),b=findB(raw),aClaimed=!!a||anyFlag(raw,A_FLAGS),bClaimed=!!b||anyFlag(raw,B_FLAGS);
    const aValid=aClaimed&&validate("validateNuanceForCurrentTurn",raw,a,"nuanceContext");
    const bValid=bClaimed&&validate("validatePhaseBNuanceForCurrentTurn",raw,b,"phaseBNuance");
    return{private:true,a,b,aClaimed,bClaimed,aValid,bValid,allowCommon:(aValid&&correctionA(a&&a.value))||(bValid&&correctionB(b&&b.value)),allowPragmatic:bValid&&correctionB(b&&b.value),orphanShared:anyFlag(raw,[...COMMON_KEYS,"stalePragmaticIntentMustYield"])&&!aClaimed&&!bClaimed};
  }
  function stripA(node,state){
    for(const k of A_KEYS)delete node[k];
    if(own(node,"nuanceContext")){const n=obj(node.nuanceContext);if(!(phaseBShape(n)&&state.bValid))delete node.nuanceContext;}
  }
  function stripB(node,state){
    for(const k of B_KEYS)delete node[k];
    if(own(node,"nuanceContext")){const n=obj(node.nuanceContext);if(!(n.contract===PHASE_A&&n.phase==="A"&&state.aValid))delete node.nuanceContext;}
  }
  function finish(value,state){
    if(!state.private||!value||typeof value!=="object"||Array.isArray(value))return value;
    const source=obj(value),out={...source};
    function cleanNode(node){
      if(state.aClaimed&&!state.aValid)stripA(node,state);
      if(state.bClaimed&&!state.bValid)stripB(node,state);
      if(!state.allowCommon)for(const k of COMMON_KEYS)delete node[k];
      if(!state.allowPragmatic)delete node.stalePragmaticIntentMustYield;
    }
    cleanNode(out);
    for(const key of NESTED){const child=obj(source[key]);if(Object.keys(child).length){const clean={...child};cleanNode(clean);out[key]=clean;}}
    if(state.aClaimed&&!state.aValid){out.staleNuanceRejected=true;out.staleNuanceRejectedReason="turn_or_contract_or_verifier_mismatch";}else if(state.orphanShared){out.staleNuanceRejected=true;out.staleNuanceRejectedReason="orphan_authority_flag";}else{delete out.staleNuanceRejected;delete out.staleNuanceRejectedReason;}
    if(state.bClaimed&&!state.bValid){out.stalePhaseBNuanceRejected=true;out.stalePhaseBNuanceRejectedReason="turn_or_contract_or_verifier_mismatch";}else{delete out.stalePhaseBNuanceRejected;delete out.stalePhaseBNuanceRejectedReason;}
    return out;
  }
  const original=api.prepareInput;
  if(typeof original==="function")api.prepareInput=function(){const raw=arguments[0],state=inspect(raw),result=original.apply(this,arguments);return result&&typeof result.then==="function"?result.then(value=>finish(value,state)):finish(result,state);};
  api.__marionNuancePostPrepareFailClosedV3=true;
})();
/* MARION_NUANCE_POST_PREPARE_FAIL_CLOSED_V3_END */


/* MARION_CURRENT_TURN_TERMINAL_FAIL_CLOSED_R1_START */
(function currentTurnTerminalFailClosedR1() {
  "use strict";
  const api = module.exports;
  if (!api || api.__currentTurnTerminalFailClosedR1) return;
  const prior = api.enforceResult;
  api.enforceResult = function () {
    const input = arguments[1];
    const original = arguments[0];
    // An envelope claiming certification for a different session/turn must
    // never be returned as an accepted result. Drafts without certification
    // still proceed to the canonical finalizer (no new authority here).
    const claims = value => isObj(value) && [value, value.finalEnvelope, value.payload].some(node =>
      isObj(node) && (node.final === true || node.marionFinal === true));
    const reject = () => ({ok:false, final:false, marionFinal:false, canEmit:false, blocked:true,
      requiresRetry:true, awaitingMarion:true, reply:"", text:"", spokenText:"", speechText:"",
      authoritativeReply:"", publicReply:"", displayReply:"", visibleReply:"", finalReply:"", directReply:"",
      answer:"", response:"", output:"", message:"", memoryPatch:{}, sessionPatch:{}, stateSpinePatch:{},
      error:"MARION_FINAL_AUTHORITY_REQUIRED",
      diagnostics:{currentTurnAuthorityRejection:"invalid_certified_turn_or_session"}});
    if (isPrivateMarionContext(input) && claims(original) && !currentTurnCertified(original, input)) return reject();
    // A rejected upstream packet must never be promoted by optional decorators.
    if (isObj(original) && (original.ok === false || original.final === false ||
        original.canEmit === false || original.blocked === true || original.requiresRetry === true)) return original;
    const result = prior.apply(this, arguments);
    const check = (out) => {
      if (!isObj(original) || !isPrivateMarionContext(input)) return out;
      if (claims(out) && !currentTurnCertified(out, input)) return reject();
      if (!currentTurnCertified(original, input) && isObj(out) &&
          (claims(out) || (out.canEmit === true && original.canEmit !== true))) return reject();
      return out;
    };
    return result && typeof result.then === "function" ? result.then(check) : check(result);
  };
  api.__currentTurnTerminalFailClosedR1 = true;
})();
/* MARION_CURRENT_TURN_TERMINAL_FAIL_CLOSED_R1_END */
