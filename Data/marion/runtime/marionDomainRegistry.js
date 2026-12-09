"use strict";

/**
 * marionDomainRegistry.js
 *
 * marionDomainRegistry v1.1.0 DOMAIN-COHESION-CAPABILITY-MAP
 * ------------------------------------------------------------
 * PURPOSE
 * - Provide the single backend authority map for Marion/Nyx domain lanes.
 * - Keep user-facing capability labels out of the widget so the frontend remains light.
 * - Align with marionIntentRouter, marionBridge, composeMarionResponse, and ChatEngine.
 * - Prevent unsupported or malformed domains from leaking into user-facing routing.
 * - Preserve final-envelope and State Spine cohesion metadata for downstream runtime layers.
 */

const fs = require("fs");
const technicalInventory = require("./technicalKnowledgeInventory.js");
const path = require("path");
const domainConfidenceMod = (() => { try { return require("./domainConfidence.js"); } catch (_) { return null; } })();

const VERSION = "marionDomainRegistry v1.7.0 PRIORITY2-DOMAIN-COHESION-HARDENING + TECHNICAL-AUDIT-ALIAS-REPAIR + TALON-ALIAS-COMPAT + SIX-DOMAIN-AUTHORITY-MAP + DOMAIN-CONFIDENCE-SCORING-HARDLOCK + DOMAIN-CONFIDENCE-AUTHORITY + PIPELINE-FORENSIC-NORMALIZATION + PATH-CACHE-STATE-CREATIVE-COMPAT-HARDENED + R18C-LAW-DOMAIN-REGISTRY";
const DOMAIN_CONFIDENCE_VERSION = "nyx.marion.domainConfidence/1.1";
const PIPELINE_FORENSIC_NORMALIZATION_VERSION = "pipeline.forensicNormalization/1.0";

const STATE_SPINE_SCHEMA = "nyx.marion.stateSpine/1.7";
const STATE_SPINE_SCHEMA_COMPAT = "nyx.marion.stateSpine/1.6";
const FINAL_ENVELOPE_CONTRACT = "nyx.marion.final/1.0";
const CANONICAL_ENDPOINT = "marion://routeMarion.primary";

const DOMAIN_ALIASES = Object.freeze({
  chat: "general",
  simple_chat: "general",
  general_chat: "general",
  conversation: "general",
  default: "general",

  reasoning: "general_reasoning",
  domain_question: "general_reasoning",
  baseline_cognition: "general_reasoning",

  debug: "technical",
  technical_debug: "technical",
  diagnostics: "technical",
  backend: "technical",
  frontend: "technical",
  widget: "technical",
  avatar: "technical",
  voice: "technical",
  tts: "technical",
  pipeline: "technical",
  command_routing: "technical",
  command_router: "technical",
  command_normalizer: "technical",
  marion_command_normalizer: "technical",
  guardian_pipeline: "technical",
  guardian_pipeline_router: "technical",
  guardian_pipelinerouter: "technical",
  domain_concierge: "technical",
  domainconcierge: "technical",
  domain_retriever: "technical",
  domainretriever: "technical",
  marion_domain_registry: "technical",
  mariondomainregistry: "technical",
  ethical_gatekeeper: "technical",
  marion_ethical_gatekeeper: "technical",
  protective_escalation: "technical",
  defensive_boundary: "technical",
  intent_justifier: "technical",
  aster: "technical",
  talon: "technical",
  thalon: "technical",
  autopsy: "technical",
  surgical_autopsy: "technical",
  audit: "technical",
  compose_marion_response: "technical",
  composed_marion_response: "technical",
  compose_marian_response: "technical",
  composed_marian_response: "technical",
  compose_mailing_response: "technical",

  emotion: "emotional",
  support: "emotional",
  emotional_support: "emotional",
  distress: "emotional",

  strategy: "business",
  business_strategy: "business",
  commercial: "business",
  sales: "business",
  monetization: "business",
  sponsorship: "business",
  advertising: "business",
  business_auditing: "business",
  business_audit: "business",
  digital_transformation: "business",
  organizational_intelligence: "business",

  radio: "music",
  music_query: "music",
  playlist: "music",
  song: "music",

  news_query: "news",
  newscanada: "news",
  news_canada: "news",
  rss: "news",
  feed: "news",

  roku_query: "roku",
  ott: "roku",
  linear_tv: "roku",
  tv: "roku",
  streaming: "roku",

  identity: "identity",
  identity_query: "identity",
  who_are_you: "identity",
  marion_identity: "identity",
  nyx_identity: "identity",

  memory: "memory",
  identity_or_memory: "memory",
  continuity: "memory",
  state_spine: "memory",
  statespine: "memory",

  directive: "execution",
  directive_response: "execution",
  execution: "execution",
  action: "execution",

  contextual_directive: "execution_context",
  execution_context: "execution_context",
  context: "execution_context",

  psychology: "psychology",
  english: "english",
  ai: "ai",
  artificial_intelligence: "ai",
  cyber: "cyber",
  cybersecurity: "cyber",
  law: "law",
  legal: "law",
  finance: "finance",
  financial: "finance",
  cash_flow: "finance",
  cashflow: "finance",
  cognitive: "psychology",
  cognition: "psychology",
  machine_learning: "ai",
  ml: "ai",
  syntax: "english",
  phishing: "cyber",
  least_privilege: "cyber",
  consideration: "law",
  contract_law: "law"
});

const INTENT_TO_DOMAIN = Object.freeze({
  simple_chat: "general",
  domain_question: "general_reasoning",
  technical_debug: "technical",
  emotional_support: "emotional",
  business_strategy: "business",
  music_query: "music",
  news_query: "news",
  roku_query: "roku",
  identity_query: "identity",
  identity_or_memory: "memory",
  directive_response: "execution",
  contextual_directive: "execution_context"
});

const MARION_DOMAINS = Object.freeze({
  general: Object.freeze({
    domain: "general",
    label: "Chat",
    userFacingLabel: "chat",
    capability: "General conversation, greetings, warm onboarding, and light user interaction.",
    examples: Object.freeze(["Hi Nyx.", "How are you today?", "What can you help with?"]),
    mode: "conversation",
    depth: "standard",
    preferredStyle: "warm_direct",
    useMemory: false,
    useDomainKnowledge: false,
    exposeToUser: true,
    requiresFinalEnvelope: true,
    endpoint: CANONICAL_ENDPOINT
  }),

  general_reasoning: Object.freeze({
    domain: "general_reasoning",
    label: "Reasoning",
    userFacingLabel: "reasoning",
    capability: "Clear explanations, analysis, and baseline cognitive breakdowns.",
    examples: Object.freeze(["Explain this simply.", "Break this down.", "Why does this matter?"]),
    mode: "reasoning",
    depth: "balanced",
    preferredStyle: "reasoned_direct",
    useMemory: false,
    useDomainKnowledge: true,
    exposeToUser: true,
    requiresFinalEnvelope: true,
    endpoint: CANONICAL_ENDPOINT
  }),

  technical: Object.freeze({
    domain: "technical",
    label: "Backend Diagnostics",
    userFacingLabel: "backend diagnostics",
    capability: "Autopsy, line-by-line audit, command routing checks, Guardian pipeline routing, Domain Concierge cohesion, domain registry/retriever alignment, widget/backend cohesion, avatar controls, voice/TTS checks, ethical-boundary policy routing, and final-envelope debugging.",
    examples: Object.freeze(["Audit the bridge.", "Check the widget route.", "Harden Priority-2 command routing.", "Validate Guardian pipeline boundaries.", "Test avatar or voice health."]),
    mode: "forensic_autopsy",
    depth: "forensic",
    preferredStyle: "autopsy_then_fix",
    priorityTwoRuntimeAuthority: true,
    protectionBoundaryRoutingAware: true,
    useMemory: true,
    useDomainKnowledge: true,
    exposeToUser: true,
    requiresFinalEnvelope: true,
    endpoint: CANONICAL_ENDPOINT
  }),

  emotional: Object.freeze({
    domain: "emotional",
    label: "Support",
    userFacingLabel: "support",
    capability: "Grounded emotional continuity, stabilization, pressure-point clarification, and safe escalation when needed.",
    examples: Object.freeze(["I feel overwhelmed.", "This is exhausting.", "I need help staying steady."]),
    mode: "supportive_reasoning",
    depth: "high",
    preferredStyle: "contain_then_clarify",
    useMemory: true,
    useDomainKnowledge: true,
    exposeToUser: false,
    requiresFinalEnvelope: true,
    endpoint: CANONICAL_ENDPOINT
  }),

  business: Object.freeze({
    domain: "business",
    label: "Business Strategy",
    userFacingLabel: "business strategy",
    capability: "Commercial positioning, monetization, sponsorships, media kits, audience psychology, and campaign planning.",
    examples: Object.freeze(["Build a sponsorship package.", "Shape the offer.", "Target a new audience."]),
    mode: "commercial_strategy",
    depth: "strategic",
    preferredStyle: "strategic_direct",
    useMemory: true,
    useDomainKnowledge: true,
    exposeToUser: true,
    requiresFinalEnvelope: true,
    endpoint: CANONICAL_ENDPOINT
  }),

  music: Object.freeze({
    domain: "music",
    label: "Media and Radio",
    userFacingLabel: "media and radio",
    capability: "Radio programming, adult contemporary positioning, playlists, music queries, audience fit, and broadcast content direction.",
    examples: Object.freeze(["Build a playlist angle.", "Check a music lane.", "Help with radio positioning."]),
    mode: "music_retrieval",
    depth: "medium",
    preferredStyle: "host_fluent",
    useMemory: false,
    useDomainKnowledge: true,
    exposeToUser: true,
    requiresFinalEnvelope: true,
    endpoint: CANONICAL_ENDPOINT
  }),

  news: Object.freeze({
    domain: "news",
    label: "News Canada",
    userFacingLabel: "News Canada",
    capability: "News Canada feed checks, RSS/WP REST handling, editorial summaries, story routing, and source-clean presentation.",
    examples: Object.freeze(["Check the News Canada feed.", "Summarize this story.", "Audit the RSS route."]),
    mode: "news_retrieval",
    depth: "medium",
    preferredStyle: "clean_source_aware",
    useMemory: false,
    useDomainKnowledge: true,
    exposeToUser: true,
    requiresFinalEnvelope: true,
    endpoint: CANONICAL_ENDPOINT
  }),

  roku: Object.freeze({
    domain: "roku",
    label: "Roku",
    userFacingLabel: "Roku",
    capability: "Roku app flow, linear TV feed handling, OTT publishing, ad server questions, and deployment checks.",
    examples: Object.freeze(["Check Roku publishing.", "Review the ad server call.", "Help with the linear TV feed."]),
    mode: "platform_routing",
    depth: "medium",
    preferredStyle: "platform_direct",
    useMemory: true,
    useDomainKnowledge: true,
    exposeToUser: true,
    requiresFinalEnvelope: true,
    endpoint: CANONICAL_ENDPOINT
  }),

  identity: Object.freeze({
    domain: "identity",
    label: "Nyx Identity",
    userFacingLabel: "Nyx and Marion identity",
    capability: "Clear explanation of Nyx, Marion, their relationship, and how the reasoning layer supports the visible interface.",
    examples: Object.freeze(["What is Marion?", "Who are you?", "How do you work?"]),
    mode: "identity_explanation",
    depth: "balanced",
    preferredStyle: "branded_confident",
    useMemory: true,
    useDomainKnowledge: true,
    exposeToUser: false,
    requiresFinalEnvelope: true,
    endpoint: CANONICAL_ENDPOINT
  }),

  memory: Object.freeze({
    domain: "memory",
    label: "Continuity",
    userFacingLabel: "continuity",
    capability: "Conversation continuity, state spine alignment, prior-thread recall, and context carry.",
    examples: Object.freeze(["Continue from the last test.", "Carry this forward.", "What were we working on?"]),
    mode: "continuity",
    depth: "high",
    preferredStyle: "thread_reconnect",
    useMemory: true,
    useDomainKnowledge: true,
    exposeToUser: false,
    requiresFinalEnvelope: true,
    endpoint: CANONICAL_ENDPOINT
  }),

  execution: Object.freeze({
    domain: "execution",
    label: "Direct Execution",
    userFacingLabel: "direct execution",
    capability: "Short direct answers, next-step commands, and tightly scoped execution instructions.",
    examples: Object.freeze(["Give me the next step.", "Short direct answer.", "One precise action."]),
    mode: "direct_execution",
    depth: "direct",
    preferredStyle: "short_direct_action",
    useMemory: true,
    useDomainKnowledge: true,
    exposeToUser: false,
    requiresFinalEnvelope: true,
    endpoint: CANONICAL_ENDPOINT
  }),

  execution_context: Object.freeze({
    domain: "execution_context",
    label: "Contextual Execution",
    userFacingLabel: "contextual execution",
    capability: "Context-aware follow-up directives that preserve prior architecture, risk, or implementation setup.",
    examples: Object.freeze(["Given that setup, what layer should we harden first?", "Based on that, what breaks?", "From there, what is the risk?"]),
    mode: "contextual_precision",
    depth: "contextual",
    preferredStyle: "contextual_precision",
    useMemory: true,
    useDomainKnowledge: true,
    exposeToUser: false,
    requiresFinalEnvelope: true,
    endpoint: CANONICAL_ENDPOINT
  })
});


const SIX_KNOWLEDGE_DOMAINS = Object.freeze(["psychology", "english", "ai", "cyber", "law", "finance"]);
const KNOWLEDGE_DOMAIN_PRIORITY = Object.freeze([
  "psychology",
  "english",
  "ai",
  "cyber",
  "law",
  "finance"
]);

const KNOWLEDGE_DOMAINS = Object.freeze({
  technical: Object.freeze({domain:"technical", operationalDomain:"technical", label:"Technical knowledge", userFacingLabel:"technical knowledge", capability:"Reference-grounded technical evidence", mode:"forensic_autopsy", depth:"forensic", preferredStyle:"autopsy_then_fix", useDomainKnowledge:true, requiresFinalEnvelope:true, dataRootHint:"Data/Domains/technical", manifestHint:"Data/Domains/technical/manifest.json"}),
  psychology: Object.freeze({
    domain: "psychology",
    operationalDomain: "emotional",
    label: "Psychology",
    userFacingLabel: "psychology",
    capability: "Affect interpretation, stabilization, attachment patterns, cognitive distortions, crisis flags, support strategies, and trauma-sensitive pacing.",
    mode: "safety_first_psychology",
    depth: "high",
    preferredStyle: "contain_then_clarify",
    safetyFirst: true,
    useDomainKnowledge: true,
    requiresFinalEnvelope: true,
    dataRootHint: "Data/psychology",
    manifestHint: "domains/psychology/manifest.json"
  }),
  english: Object.freeze({
    domain: "english",
    operationalDomain: "general_reasoning",
    label: "English",
    userFacingLabel: "English language",
    capability: "Grammar, syntax, register, clarity, tone, professional revision, language flow, and polished expression.",
    mode: "language_fluency",
    depth: "balanced",
    preferredStyle: "clear_polished",
    safetyFirst: false,
    useDomainKnowledge: true,
    requiresFinalEnvelope: true,
    dataRootHint: "Data/english",
    manifestHint: "domains/english/manifest.json"
  }),
  ai: Object.freeze({
    domain: "ai",
    operationalDomain: "general_reasoning",
    label: "Artificial Intelligence",
    userFacingLabel: "AI",
    capability: "AI systems, agents, orchestration, RAG, governance, applied AI, and AI architecture reasoning.",
    mode: "ai_architecture_reasoning",
    depth: "forensic",
    preferredStyle: "implementation_grade",
    safetyFirst: false,
    useDomainKnowledge: true,
    requiresFinalEnvelope: true,
    dataRootHint: "Data/ai",
    manifestHint: "domains/ai/manifest.json"
  }),
  cyber: Object.freeze({
    domain: "cyber",
    operationalDomain: "general_reasoning",
    label: "Cybersecurity",
    userFacingLabel: "cybersecurity",
    capability: "Defensive cybersecurity, hardening, incident response, identity access, privacy, cloud, network, and web security posture.",
    mode: "defensive_cybersecurity",
    depth: "forensic",
    preferredStyle: "defensive_only",
    safetyFirst: true,
    defensiveOnly: true,
    useDomainKnowledge: true,
    requiresFinalEnvelope: true,
    dataRootHint: "Data/cyber",
    manifestHint: "domains/cyber/manifest.json"
  }),
  law: Object.freeze({
    domain: "law",
    operationalDomain: "general_reasoning",
    label: "Law",
    userFacingLabel: "Canadian law information",
    capability: "Educational Canadian legal information, source ladders, research posture, and jurisdiction-aware explanation without legal advice.",
    mode: "educational_law_information",
    depth: "balanced",
    preferredStyle: "jurisdiction_aware",
    safetyFirst: true,
    noLegalAdvice: true,
    useDomainKnowledge: true,
    requiresFinalEnvelope: true,
    dataRootHint: "Data/law",
    manifestHint: "domains/law/manifest.json"
  }),
  finance: Object.freeze({
    domain: "finance",
    operationalDomain: "general_reasoning",
    label: "Finance",
    userFacingLabel: "finance",
    capability: "Scenario-based finance, pricing, unit economics, capital markets, risk, policy links, and assumption-disclosed business economics.",
    mode: "scenario_finance_reasoning",
    depth: "balanced",
    preferredStyle: "assumption_disclosed",
    safetyFirst: true,
    noInvestmentAdvice: true,
    useDomainKnowledge: true,
    requiresFinalEnvelope: true,
    dataRootHint: "Data/finance",
    manifestHint: "domains/finance/manifest.json"
  })
});

const DOMAIN_FILE_CANDIDATES = Object.freeze({
  psychology: Object.freeze({
    manifests: Object.freeze(["Data/Domains/psychology/manifest.json", "Data/Domains/Psychology/manifest.json", "domains/psychology/manifest.json", "domains/psychology/psychology.manifest.json", "domains/psychology.json", "Data/psychology/manifest.json", "Data/psychology/psychology.manifest.json", "Data/marion/domains/psychology/manifest.json", "Data/marion/knowledge/psychology/manifest.json"]),
    roots: Object.freeze(["Data/Domains/psychology", "Data/Domains/Psychology", "Data/psychology", "Data/Psychology", "Data/Emotion", "Data/Emotions", "domains/psychology", "Data/marion/domains/psychology", "Data/marion/knowledge/psychology"]),
    packs: Object.freeze(["Data/Domains/psychology/psychology.json", "Data/Domains/psychology/knowledge.json", "Data/Domains/psychology/domain.json", "Data/Domains/psychology/pack.json", "Data/psychology/psychology.json", "Data/psychology/knowledge.json", "Data/psychology/domain.json", "Data/psychology/pack.json", "domains/psychology/knowledge.json", "domains/psychology/domain.json", "Data/marion/knowledge/psychology.json"])
  }),
  english: Object.freeze({
    manifests: Object.freeze(["Data/Domains/english/manifest.json", "Data/Domains/English/manifest.json", "domains/english/manifest.json", "domains/english/english.manifest.json", "domains/english.json", "Data/english/manifest.json", "Data/English/manifest.json", "Data/marion/domains/english/manifest.json", "Data/marion/knowledge/english/manifest.json"]),
    roots: Object.freeze(["Data/Domains/english", "Data/Domains/English", "domains/english", "Data/english", "Data/English", "Data/marion/domains/english", "Data/marion/knowledge/english"]),
    packs: Object.freeze(["Data/Domains/english/english.json", "Data/Domains/english/knowledge.json", "Data/Domains/english/domain.json", "Data/Domains/english/pack.json", "domains/english/knowledge.json", "domains/english/domain.json", "domains/english/pack.json", "Data/english/english.json", "Data/english/knowledge.json", "Data/marion/knowledge/english.json"])
  }),
  ai: Object.freeze({
    manifests: Object.freeze(["Data/Domains/ai/manifest.json", "Data/Domains/AI/manifest.json", "domains/ai/manifest.json", "domains/AI/manifest.json", "domains/ai/ai.manifest.json", "Data/ai/manifest.json", "Data/AI/manifest.json", "Data/marion/domains/ai/manifest.json", "Data/marion/knowledge/ai/manifest.json"]),
    roots: Object.freeze(["Data/Domains/ai", "Data/Domains/AI", "Data/ai", "Data/AI", "domains/ai", "domains/AI", "Data/marion/domains/ai", "Data/marion/knowledge/ai"]),
    packs: Object.freeze(["Data/Domains/ai/ai.json", "Data/Domains/ai/knowledge.json", "Data/Domains/ai/domain.json", "Data/Domains/AI/ai.json", "Data/Domains/AI/knowledge.json", "Data/ai/ai.json", "Data/ai/knowledge.json", "Data/ai/domain.json", "domains/ai/knowledge.json", "Data/marion/knowledge/ai.json"])
  }),
  cyber: Object.freeze({
    manifests: Object.freeze(["Data/Domains/Cyber/manifest.json", "Data/Domains/cyber/manifest.json", "domains/Cyber/manifest.json", "domains/cyber/manifest.json", "domains/cyber/cyber.manifest.json", "domains/cybersecurity/manifest.json", "Data/Cyber/manifest.json", "Data/cyber/manifest.json", "Data/cybersecurity/manifest.json", "Data/marion/domains/cyber/manifest.json", "Data/marion/knowledge/cyber/manifest.json"]),
    roots: Object.freeze(["Data/Domains/Cyber", "Data/Domains/cyber", "Data/Cyber", "Data/cyber", "Data/cybersecurity", "domains/Cyber", "domains/cyber", "domains/cybersecurity", "Data/marion/domains/cyber", "Data/marion/knowledge/cyber"]),
    packs: Object.freeze(["Data/Domains/Cyber/cyber.json", "Data/Domains/Cyber/knowledge.json", "Data/Domains/Cyber/domain.json", "Data/Domains/cyber/cyber.json", "Data/Domains/cyber/knowledge.json", "Data/cyber/cyber.json", "Data/cyber/knowledge.json", "Data/cyber/domain.json", "domains/cyber/knowledge.json", "Data/marion/knowledge/cyber.json"])
  }),
  law: Object.freeze({
    manifests: Object.freeze(["Data/Domains/law/manifest.json", "Data/Domains/Law/manifest.json", "domains/law/manifest.json", "domains/legal/manifest.json", "Data/law/manifest.json", "Data/Law/manifest.json", "Data/legal/manifest.json", "Data/marion/domains/law/manifest.json", "Data/marion/knowledge/law/manifest.json"]),
    roots: Object.freeze(["Data/Domains/law", "Data/Domains/Law", "Data/law", "Data/Law", "Data/legal", "domains/law", "domains/legal", "Data/marion/domains/law", "Data/marion/knowledge/law"]),
    packs: Object.freeze(["Data/Domains/law/law.json", "Data/Domains/law/knowledge.json", "Data/Domains/law/domain.json", "Data/law/law.json", "Data/law/knowledge.json", "Data/law/domain.json", "domains/law/knowledge.json", "Data/marion/knowledge/law.json"])
  }),
  finance: Object.freeze({
    manifests: Object.freeze(["Data/Domains/finance/manifest.json", "Data/Domains/Finance/manifest.json", "domains/finance/manifest.json", "domains/finance/finance.manifest.json", "Data/finance/manifest.json", "Data/Finance/manifest.json", "Data/marion/domains/finance/manifest.json", "Data/marion/knowledge/finance/manifest.json"]),
    roots: Object.freeze(["Data/Domains/finance", "Data/Domains/Finance", "Data/finance", "Data/Finance", "domains/finance", "Data/marion/domains/finance", "Data/marion/knowledge/finance"]),
    packs: Object.freeze(["Data/Domains/finance/finance.json", "Data/Domains/finance/knowledge.json", "Data/Domains/finance/domain.json", "Data/finance/finance.json", "Data/finance/knowledge.json", "Data/finance/domain.json", "domains/finance/knowledge.json", "Data/marion/knowledge/finance.json"])
  })
});

const FILE_CACHE = new Map();
const MAX_FILE_CACHE_ENTRIES = 96;
const MAX_JSON_FILE_BYTES = 2 * 1024 * 1024;
const MAX_LIST_JSON_FILES = 200;
const MAX_LIST_JSON_DEPTH = 6;
const BLOCKED_PATH_SEGMENTS = Object.freeze(["node_modules", ".git", "dist", "build", "coverage"]);
const CREATIVE_COGNITIVE_COMPAT_VERSION = "nyx.marion.creativeCognitiveCarry/1.0";

function safeStr(v) {
  return v == null ? "" : String(v).replace(/\s+/g, " ").trim();
}

function normalizeKey(value) {
  const key=safeStr(value).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return ["constructor","prototype","proto"].includes(key) ? "" : key;
}

function safeObj(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

function uniqueList(values) {
  return Array.from(new Set(safeArray(values).map(safeStr).filter(Boolean)));
}

function repoRootCandidates() {
  return uniqueList([
    process.cwd(),
    path.resolve(__dirname, "../../.."),
    path.resolve(__dirname, "../../../.."),
    path.resolve(__dirname, ".."),
    path.resolve(__dirname)
  ]).map((root) => path.resolve(root));
}

function isRemotePath(value) {
  return /^(https?:|file:|data:|javascript:|\\\\)/i.test(safeStr(value));
}

function hasBlockedPathSegment(value) {
  const parts = safeStr(value).replace(/\\/g, "/").split("/").filter(Boolean);
  return parts.some((part) => BLOCKED_PATH_SEGMENTS.includes(part));
}

function isInsideRoot(file, root) {
  try {
    const resolvedFile = path.resolve(file);
    const resolvedRoot = path.resolve(root);
    const rel = path.relative(resolvedRoot, resolvedFile);
    return rel === "" || (!!rel && !rel.startsWith("..") && !path.isAbsolute(rel));
  } catch (_) {
    return false;
  }
}

function isInsideAnyRepoRoot(file) {
  return repoRootCandidates().some((root) => isInsideRoot(file, root));
}

function pruneFileCache() {
  while (FILE_CACHE.size > MAX_FILE_CACHE_ENTRIES) {
    const firstKey = FILE_CACHE.keys().next().value;
    if (!firstKey) break;
    FILE_CACHE.delete(firstKey);
  }
}

function toAbsolutePath(candidate) {
  const raw = safeStr(candidate);
  if (!raw || raw.indexOf("\0") !== -1 || isRemotePath(raw) || hasBlockedPathSegment(raw)) return "";
  const roots = repoRootCandidates();
  if (path.isAbsolute(raw)) {
    const absolute = path.normalize(raw);
    return isInsideAnyRepoRoot(absolute) ? absolute : "";
  }
  for (const root of roots) {
    const full = path.normalize(path.resolve(root, raw));
    if (!isInsideRoot(full, root)) continue;
    try { if (fs.existsSync(full)) return full; } catch (_) {}
  }
  const fallback = path.normalize(path.resolve(process.cwd(), raw));
  return isInsideAnyRepoRoot(fallback) ? fallback : "";
}

function relPath(fullPath) {
  const file = safeStr(fullPath);
  if (!file) return "";
  try { return path.relative(process.cwd(), file).replace(/\\/g, "/") || file.replace(/\\/g, "/"); } catch (_) { return file.replace(/\\/g, "/"); }
}

function fileExists(candidate) {
  try {
    const full = toAbsolutePath(candidate);
    return !!(full && fs.existsSync(full) && fs.statSync(full).isFile());
  } catch (_) { return false; }
}

function dirExists(candidate) {
  try {
    const full = toAbsolutePath(candidate);
    return !!(full && fs.existsSync(full) && fs.statSync(full).isDirectory());
  } catch (_) { return false; }
}

function readJsonFile(candidate, options = {}) {
  const opts = safeObj(options);
  const full = toAbsolutePath(candidate);
  if (!full) return { ok: false, path: "", error: "empty_path" };
  try {
    const stat = fs.statSync(full);
    if (!stat.isFile()) return { ok: false, path: relPath(full), error: "not_file" };
    const maxBytes = Number.isFinite(Number(opts.maxBytes)) ? Math.max(1, Math.min(Number(opts.maxBytes), MAX_JSON_FILE_BYTES)) : MAX_JSON_FILE_BYTES;
    if (stat.size > maxBytes) return { ok: false, path: relPath(full), error: "json_file_too_large", size: stat.size };
    const cacheKey = `${full}:${stat.mtimeMs}:${stat.size}`;
    if (FILE_CACHE.has(cacheKey)) return FILE_CACHE.get(cacheKey);
    const raw = fs.readFileSync(full, "utf8");
    const json = JSON.parse(raw);
    const result = { ok: true, path: relPath(full), absolutePath: full, size: stat.size, mtimeMs: stat.mtimeMs, data: json };
    FILE_CACHE.set(cacheKey, result);
    pruneFileCache();
    return result;
  } catch (err) {
    return { ok: false, path: relPath(full), error: safeStr(err && err.message || err) };
  }
}

function findFirstJson(candidates, options = {}) {
  const errors = [];
  for (const candidate of uniqueList(candidates)) {
    if (!fileExists(candidate)) continue;
    const loaded = readJsonFile(candidate, options);
    if (loaded.ok) return { ...loaded, errors };
    errors.push({ path: loaded.path || candidate, error: loaded.error });
  }
  return { ok: false, path: "", data: null, errors, error: errors.length ? "candidate_json_invalid" : "candidate_not_found" };
}

function listJsonFiles(rootCandidates, options = {}) {
  const opts = safeObj(options);
  const maxFiles = Number.isFinite(Number(opts.maxFiles)) ? Math.max(1, Math.min(MAX_LIST_JSON_FILES, Number(opts.maxFiles))) : 60;
  const maxDepth = Number.isFinite(Number(opts.maxDepth)) ? Math.max(0, Math.min(MAX_LIST_JSON_DEPTH, Number(opts.maxDepth))) : 4;
  const seen = new Set();
  const out = [];

  function walk(dir, depth) {
    if (out.length >= maxFiles || depth > maxDepth) return;
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) { return; }
    for (const entry of entries) {
      if (out.length >= maxFiles) return;
      if (!entry || entry.name.startsWith(".")) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (BLOCKED_PATH_SEGMENTS.includes(entry.name)) continue;
        walk(full, depth + 1);
      } else if (entry.isFile() && /\.json$/i.test(entry.name)) {
        const key = path.normalize(full).toLowerCase();
        if (!seen.has(key)) { seen.add(key); out.push(full); }
      }
    }
  }

  for (const root of uniqueList(rootCandidates)) {
    if (!dirExists(root)) continue;
    walk(toAbsolutePath(root), 0);
  }
  return out;
}


function basenameNoExt(value) {
  return path.basename(safeStr(value)).replace(/\.json$/i, "");
}

function candidateNearManifest(manifestPath, relativeValue) {
  const base = safeStr(relativeValue);
  const manifest = safeStr(manifestPath);
  if (!base || base.indexOf("\0") !== -1 || isRemotePath(base) || hasBlockedPathSegment(base)) return "";
  if (path.isAbsolute(base)) return toAbsolutePath(base);
  if (!manifest) return toAbsolutePath(base);
  const fullManifest = path.isAbsolute(manifest) ? toAbsolutePath(manifest) : toAbsolutePath(manifest);
  if (!fullManifest) return toAbsolutePath(base);
  const candidate = path.normalize(path.resolve(path.dirname(fullManifest), base));
  return isInsideAnyRepoRoot(candidate) ? candidate : "";
}

function manifestDeclaredPackCandidates(manifestResult = {}) {
  const out = [];
  const manifest = safeObj(manifestResult.data || manifestResult.manifest);
  const manifestPath = manifestResult.absolutePath || manifestResult.path || "";
  const keys = [
    "pack", "packPath", "packFile", "knowledgePack", "knowledgePackPath", "knowledgeFile",
    "data", "dataPath", "dataFile", "files", "dataFiles", "jsonFiles", "sources", "resources"
  ];

  function collect(value) {
    if (!value) return;
    if (typeof value === "string") {
      if (/\.json$/i.test(value)) out.push(candidateNearManifest(manifestPath, value));
      return;
    }
    if (Array.isArray(value)) { for (const item of value) collect(item); return; }
    if (typeof value === "object") {
      const obj = safeObj(value);
      const direct = obj.path || obj.file || obj.href || obj.src || obj.url;
      if (direct) collect(direct);
      for (const key of keys) if (Object.prototype.hasOwnProperty.call(obj, key)) collect(obj[key]);
    }
  }

  for (const key of keys) collect(manifest[key]);
  return uniqueList(out);
}

function compactJsonPreview(data, limit = 12) {
  const obj = safeObj(data);
  const keys = Object.keys(obj).slice(0, limit);
  return { type: Array.isArray(data) ? "array" : (data && typeof data === "object" ? "object" : typeof data), keys, itemCount: Array.isArray(data) ? data.length : undefined };
}

function getDomainFileCandidates(domain) {
  const key = resolveKnowledgeDomain(domain) || resolveDomainKey(domain, "general_reasoning");
  if (key === "technical") return {manifests:["Data/Domains/technical/manifest.json"],roots:["Data/Domains/technical"],packs:["Data/Domains/technical/knowledge.json"]};
  const configured = safeObj(DOMAIN_FILE_CANDIDATES[key]);
  const config = KNOWLEDGE_DOMAINS[key] || MARION_DOMAINS[key] || {};
  const generic = key ? {
    manifests: [`domains/${key}/manifest.json`, `Data/${key}/manifest.json`, `Data/marion/domains/${key}/manifest.json`, `Data/marion/knowledge/${key}/manifest.json`],
    roots: [`Data/${key}`, `domains/${key}`, `Data/marion/domains/${key}`, `Data/marion/knowledge/${key}`],
    packs: [`Data/${key}/${key}.json`, `Data/${key}/knowledge.json`, `Data/${key}/domain.json`, `domains/${key}/knowledge.json`, `Data/marion/knowledge/${key}.json`]
  } : { manifests: [], roots: [], packs: [] };
  return {
    manifests: uniqueList([...safeArray(configured.manifests), config.manifestHint, ...generic.manifests]),
    roots: uniqueList([...safeArray(configured.roots), config.dataRootHint, ...generic.roots]),
    packs: uniqueList([...safeArray(configured.packs), ...generic.packs])
  };
}

function cloneDomainConfig(config) {
  return JSON.parse(JSON.stringify(config || MARION_DOMAINS.general));
}

function resolveDomainKey(value, fallback = "general_reasoning") {
  const raw = normalizeKey(value);
  if (!raw) return normalizeKey(fallback) || "general_reasoning";
  if (MARION_DOMAINS[raw] || KNOWLEDGE_DOMAINS[raw]) return raw;
  if (DOMAIN_ALIASES[raw] && (MARION_DOMAINS[DOMAIN_ALIASES[raw]] || KNOWLEDGE_DOMAINS[DOMAIN_ALIASES[raw]])) return DOMAIN_ALIASES[raw];
  return MARION_DOMAINS[fallback] ? fallback : "general_reasoning";
}

function getDomainConfig(domain, options = {}) {
  const opts = safeObj(options);
  const key = resolveDomainKey(domain, safeStr(opts.fallbackDomain || "general_reasoning"));
  const sourceConfig = MARION_DOMAINS[key] || KNOWLEDGE_DOMAINS[key] || MARION_DOMAINS.general_reasoning;
  const config = cloneDomainConfig(sourceConfig);
  return {
    ...config,
    resolvedDomain: key,
    requestedDomain: safeStr(domain),
    registryVersion: VERSION,
  PIPELINE_FORENSIC_NORMALIZATION_VERSION,
  DOMAIN_CONFIDENCE_VERSION,
  getPipelineForensicNormalizationStatus,
    stateSpineSchema: STATE_SPINE_SCHEMA,
    stateSpineSchemaCompat: STATE_SPINE_SCHEMA_COMPAT,
    finalEnvelopeContract: FINAL_ENVELOPE_CONTRACT,
    supported: !!(MARION_DOMAINS[key] || KNOWLEDGE_DOMAINS[key]),
    isKnowledgeDomain: !!KNOWLEDGE_DOMAINS[key],
    operationalDomain: safeStr(sourceConfig.operationalDomain || key)
  };
}

function getDomainForIntent(intent) {
  const key = normalizeKey(intent);
  return INTENT_TO_DOMAIN[key] || DOMAIN_ALIASES[key] || "general_reasoning";
}

function getDomainConfigForIntent(intent, options = {}) {
  return getDomainConfig(getDomainForIntent(intent), options);
}

function isSupportedDomain(domain) {
  const key = normalizeKey(domain);
  return !!(key && (MARION_DOMAINS[key] || KNOWLEDGE_DOMAINS[key] || (DOMAIN_ALIASES[key] && (MARION_DOMAINS[DOMAIN_ALIASES[key]] || KNOWLEDGE_DOMAINS[DOMAIN_ALIASES[key]]))));
}

function listDomains(options = {}) {
  const opts = safeObj(options);
  const includeHidden = opts.includeHidden === true;
  const includeKnowledge = opts.includeKnowledge === true;
  const runtimeDomains = Object.keys(MARION_DOMAINS)
    .map((key) => ({ ...cloneDomainConfig(MARION_DOMAINS[key]), resolvedDomain: key, supported: true, isKnowledgeDomain: false }))
    .filter((cfg) => includeHidden || cfg.exposeToUser !== false);
  if (!includeKnowledge) return runtimeDomains;
  const knowledge = listKnowledgeDomains().map((cfg) => ({ ...cfg, supported: true, isKnowledgeDomain: true, exposeToUser: true }));
  return [...runtimeDomains, ...knowledge];
}

function getCapabilityIntro() {
  const labels = listDomains()
    .map((cfg) => safeStr(cfg.userFacingLabel || cfg.label))
    .filter(Boolean);

  const preferredOrder = ["chat", "media and radio", "News Canada", "Roku", "backend diagnostics", "business strategy", "reasoning"];
  const ordered = preferredOrder.filter((label) => labels.includes(label));
  const extras = labels.filter((label) => !ordered.includes(label));
  const finalLabels = [...ordered, ...extras];

  return `I can help with ${finalLabels.join(", ")}. Tell me where you’d like to start.`;
}

function buildRoutingFromDomain(domain, intent = "domain_question", overrides = {}) {
  const config = getDomainConfig(domain);
  const o = safeObj(overrides);
  return {
    domain: config.resolvedDomain,
    intent: safeStr(intent || "domain_question"),
    endpoint: CANONICAL_ENDPOINT,
    mode: safeStr(o.mode || config.mode),
    depth: safeStr(o.depth || config.depth),
    preferredStyle: safeStr(o.preferredStyle || config.preferredStyle),
    useMemory: typeof o.useMemory === "boolean" ? o.useMemory : !!config.useMemory,
    useDomainKnowledge: typeof o.useDomainKnowledge === "boolean" ? o.useDomainKnowledge : !!config.useDomainKnowledge,
    requiresFinalEnvelope: true,
    expectedFinalEnvelopeContract: FINAL_ENVELOPE_CONTRACT,
    stateSpineSchema: STATE_SPINE_SCHEMA,
    stateSpineSchemaCompat: STATE_SPINE_SCHEMA_COMPAT,
    registryVersion: VERSION,
    capability: config.capability,
    userFacingLabel: config.userFacingLabel,
    exposeToUser: !!config.exposeToUser,
    cohesion: {
      registryCompatible: true,
      bridgeCompatible: true,
      composerCompatible: true,
      routerCompatible: true,
      finalEnvelopeRequired: true,
      noUnsupportedDomainLeak: true,
      priorityTwoRuntimeCompatible: true,
      stateSpineCompatible: true,
      creativeCognitiveCompatible: true,
      creativeCognitiveCompatVersion: CREATIVE_COGNITIVE_COMPAT_VERSION
    },
    stateBridge: {
      schema: STATE_SPINE_SCHEMA,
      compatibleSchema: STATE_SPINE_SCHEMA_COMPAT,
      registryVersion: VERSION,
      domain,
      useMemory: typeof o.useMemory === "boolean" ? o.useMemory : !!config.useMemory,
      useDomainKnowledge: typeof o.useDomainKnowledge === "boolean" ? o.useDomainKnowledge : !!config.useDomainKnowledge
    },
    creativeCognitive: {
      compatible: true,
      version: CREATIVE_COGNITIVE_COMPAT_VERSION,
      domain,
      preferredStyle: safeStr(o.preferredStyle || config.preferredStyle),
      depth: safeStr(o.depth || config.depth),
      suppressWhenUnsupported: true
    }
  };
}


function resolveKnowledgeDomain(value, fallback = "") {
  const raw = normalizeKey(value);
  const fb = normalizeKey(fallback);
  const alias = DOMAIN_ALIASES[raw] || raw;
  const fbAlias = DOMAIN_ALIASES[fb] || fb;
  if (alias && KNOWLEDGE_DOMAINS[alias]) return alias;
  if (!alias && fbAlias && KNOWLEDGE_DOMAINS[fbAlias]) return fbAlias;
  return "";
}

function getKnowledgeDomainConfig(domain, options = {}) {
  const opts = safeObj(options);
  const key = resolveKnowledgeDomain(domain, safeStr(opts.fallbackDomain || ""));
  if (!key || !KNOWLEDGE_DOMAINS[key]) {
    return {
      supported: false,
      requestedDomain: safeStr(domain),
      resolvedDomain: "",
      registryVersion: VERSION
    };
  }
  const config = cloneDomainConfig(KNOWLEDGE_DOMAINS[key]);
  return {
    ...config,
    supported: true,
    resolvedDomain: key,
    requestedDomain: safeStr(domain),
    registryVersion: VERSION,
    stateSpineSchema: STATE_SPINE_SCHEMA,
    stateSpineSchemaCompat: STATE_SPINE_SCHEMA_COMPAT,
    finalEnvelopeContract: FINAL_ENVELOPE_CONTRACT
  };
}

function listKnowledgeDomains(options = {}) {
  const opts = safeObj(options);
  return KNOWLEDGE_DOMAIN_PRIORITY.concat(opts.includeTechnical === true ? ["technical"] : []).map((key) => {
    const cfg = { ...cloneDomainConfig(KNOWLEDGE_DOMAINS[key]), supported: true, resolvedDomain: key, isKnowledgeDomain: true };
    if (opts.includeWiring === true) cfg.wiring = getDomainWiringStatus(key, { includePack: false });
    return cfg;
  }).filter(Boolean);
}

function getDomainManifest(domain, options = {}) {
  const key = resolveKnowledgeDomain(domain);
  if (!key) return { supported: false, knowledgeDomain: "", requestedDomain: safeStr(domain), ok: false, manifest: null, path: "", error: "unsupported_knowledge_domain" };
  if(key === "technical"){const t=technicalInventory.load();return {supported:true,knowledgeDomain:key,requestedDomain:safeStr(domain),ok:t.ok,loaded:t.ok,manifest:t.manifest||null,data:t.manifest||null,path:t.manifestPath,absolutePath:t.manifestPath,errors:t.ok?[]:[{error:t.error}],registryVersion:VERSION};}
  const candidates = getDomainFileCandidates(key);
  const loaded = findFirstJson(candidates.manifests, options);
  if(loaded.ok && (!loaded.data || typeof loaded.data!=="object" || Array.isArray(loaded.data) || (loaded.data.domain && resolveKnowledgeDomain(loaded.data.domain)!==key))) return {supported:true,knowledgeDomain:key,requestedDomain:safeStr(domain),ok:false,loaded:false,manifest:null,data:null,path:"",absolutePath:"",candidates:candidates.manifests,errors:[{error:"manifest_domain_or_schema_mismatch"}],registryVersion:VERSION};
  return {
    supported: true,
    knowledgeDomain: key,
    requestedDomain: safeStr(domain),
    ok: !!loaded.ok,
    loaded: !!loaded.ok,
    manifest: loaded.ok ? loaded.data : null,
    data: loaded.ok ? loaded.data : null,
    path: loaded.path || "",
    absolutePath: loaded.absolutePath || "",
    candidates: candidates.manifests,
    errors: safeArray(loaded.errors).concat(loaded.ok ? [] : (loaded.error ? [{ error: loaded.error }] : [])),
    registryVersion: VERSION
  };
}

// A declared pack must be in a configured domain directory or be one of
// that domain's explicit legacy pack paths. A repo-wide allowlist is not
// a knowledge-domain isolation boundary.
function allowedDomainPack(file, candidates) {
  try {
    const absolute=toAbsolutePath(file);
    if(!absolute || fs.lstatSync(absolute).isSymbolicLink()) return false;
    const real=fs.realpathSync(absolute);
    for(const root of safeArray(candidates.roots)) {
      const dir=toAbsolutePath(root);
      if(dir && dirExists(dir) && !fs.lstatSync(dir).isSymbolicLink() && isInsideRoot(absolute,dir) && isInsideRoot(real,fs.realpathSync(dir))) return true;
    }
    return safeArray(candidates.packs).some(p=>{
      const explicit=toAbsolutePath(p);
      if(!explicit || path.resolve(explicit)!==path.resolve(absolute)) return false;
      // A legacy standalone pack must not redirect through an ancestor link.
      for(let x=explicit;;x=path.dirname(x)){if(fs.lstatSync(x).isSymbolicLink())return false;if(x===path.dirname(x))break;}
      return true;
    });
  } catch (_) { return false; }
}

function getDomainKnowledgePack(domain, options = {}) {
  const opts = safeObj(options);
  const key = resolveKnowledgeDomain(domain);
  if (!key) return { supported: false, knowledgeDomain: "", requestedDomain: safeStr(domain), ok: false, loaded: false, manifest: null, dataFiles: [], files: [], errors: [{ error: "unsupported_knowledge_domain" }], registryVersion: VERSION };
  if(key === "technical"){const t=technicalInventory.load();const dataFiles=t.ok?[{path:t.file,name:"knowledge",data:{records:t.records}}]:[];return {supported:true,knowledgeDomain:key,requestedDomain:safeStr(domain),ok:t.ok,loaded:t.ok,manifestLoaded:t.ok,packLoaded:t.ok,manifest:t.manifest||null,manifestPath:t.manifestPath,dataFiles,files:dataFiles,fileCount:dataFiles.length,errors:t.ok?[]:[{error:t.error}],registryVersion:VERSION};}
  const candidates = getDomainFileCandidates(key);
  const manifestResult = getDomainManifest(key, opts);
  const manifestPackFiles = manifestResult.ok ? manifestDeclaredPackCandidates({ data: manifestResult.manifest, path: manifestResult.path, absolutePath: manifestResult.absolutePath }) : [];
  const explicitPackFiles = uniqueList([...candidates.packs, ...manifestPackFiles]).filter(fileExists).map((p) => toAbsolutePath(p));
  const directoryJsonFiles = listJsonFiles(candidates.roots, opts).filter((full) => !/manifest\.json$/i.test(full));
  const proposedFiles = uniqueList([...explicitPackFiles, ...directoryJsonFiles]);
  const files = proposedFiles.filter(file=>allowedDomainPack(file,candidates));
  const dataFiles = [];
  const errors = proposedFiles.filter(file=>!files.includes(file)).map(file=>({path:relPath(file),error:"outside_domain_pack_boundary"}));
  const maxFiles = Number.isFinite(Number(opts.maxFiles)) ? Math.max(1, Math.min(200, Number(opts.maxFiles))) : 60;
  for (const file of files.slice(0, maxFiles)) {
    const loaded = readJsonFile(file, opts);
    if (loaded.ok && loaded.data && typeof loaded.data === "object" && Object.keys(loaded.data).length > 0) dataFiles.push({ name: basenameNoExt(loaded.path), path: loaded.path, size: loaded.size, mtimeMs: loaded.mtimeMs, preview: compactJsonPreview(loaded.data), data: loaded.data });
    else errors.push({ path: loaded.path || relPath(file), error: loaded.error || "empty_or_nonobject_knowledge" });
  }
  if (!manifestResult.ok && manifestResult.errors.length) errors.push(...manifestResult.errors.map((e) => ({ ...e, source: "manifest" })));
  const loaded = manifestResult.ok && dataFiles.length > 0;
  return {
    supported: true,
    knowledgeDomain: key,
    requestedDomain: safeStr(domain),
    ok: loaded,
    loaded,
    manifestLoaded: !!manifestResult.ok,
    packLoaded: dataFiles.length > 0,
    manifest: manifestResult.manifest,
    manifestPath: manifestResult.path,
    dataFiles:loaded?dataFiles:[],
    files:loaded?dataFiles:[],
    fileCount:loaded?dataFiles.length:0,
    errors,
    candidates: { ...candidates, manifestDeclaredPacks: manifestPackFiles },
    registryVersion: VERSION
  };
}

function getDomainWiringStatus(domain, options = {}) {
  const key = resolveKnowledgeDomain(domain);
  if (!key) return { supported: false, requestedDomain: safeStr(domain), knowledgeDomain: "", manifestFound: false, packFilesFound: 0, ready: false, errors: ["unsupported_knowledge_domain"] };
  if(key === "technical"){const t=technicalInventory.load();return {supported:true,knowledgeDomain:key,manifestFound:t.ok,manifestPath:t.manifestPath,packFilesFound:t.ok?1:0,ready:t.ok,errors:t.ok?[]:[t.error],registryVersion:VERSION};}
  const manifest = getDomainManifest(key, options);
  const pack = getDomainKnowledgePack(key, options);
  const candidates = getDomainFileCandidates(key);
  const packCount = pack.fileCount;
  const errors = [];
  if (!manifest.ok) errors.push("manifest_missing_or_invalid");
  if (packCount < 1) errors.push("knowledge_pack_missing");
  return {
    supported: true,
    knowledgeDomain: key,
    manifestFound: !!manifest.ok,
    manifestPath: manifest.path || "",
    packFilesFound: packCount,
    ready: !!(manifest.ok && packCount > 0),
    errors,
    candidates,
    registryVersion: VERSION
  };
}

function getKnowledgeWiringHealth(options = {}) {
  const statuses = {};
  for (const key of KNOWLEDGE_DOMAIN_PRIORITY) statuses[key] = getDomainWiringStatus(key, { ...safeObj(options), includePack: false });
  const missing = Object.keys(statuses).filter((key) => !statuses[key].ready);
  return { ok: missing.length === 0, missing, statuses, optionalTechnical: getDomainWiringStatus("technical", {includePack:false}), registryVersion: VERSION };
}

function isDomainEnabled(domain) {
  const key = resolveKnowledgeDomain(domain) || resolveDomainKey(domain, "general_reasoning");
  const cfg = MARION_DOMAINS[key] || KNOWLEDGE_DOMAINS[key];
  return !!(cfg && cfg.enabled !== false && (cfg.requiresFinalEnvelope !== false));
}

function buildKnowledgeRoute(domain, overrides = {}) {
  const config = getKnowledgeDomainConfig(domain);
  const o = safeObj(overrides);
  if (!config.supported) return { supported: false, knowledgeDomain: "" };
  return {
    supported: true,
    knowledgeDomain: config.resolvedDomain,
    operationalDomain: safeStr(o.operationalDomain || config.operationalDomain || "general_reasoning"),
    mode: safeStr(o.mode || config.mode),
    depth: safeStr(o.depth || config.depth),
    preferredStyle: safeStr(o.preferredStyle || config.preferredStyle),
    useDomainKnowledge: true,
    safetyFirst: !!config.safetyFirst,
    noLegalAdvice: !!config.noLegalAdvice,
    noInvestmentAdvice: !!config.noInvestmentAdvice,
    defensiveOnly: !!config.defensiveOnly,
    capability: config.capability,
    dataRootHint: config.dataRootHint,
    manifestHint: config.manifestHint,
    manifest: getDomainManifest(config.resolvedDomain, { maxBytes: 1024 * 1024 }),
    wiring: getDomainWiringStatus(config.resolvedDomain, { includePack: false }),
    stateBridge: {
      schema: STATE_SPINE_SCHEMA,
      compatibleSchema: STATE_SPINE_SCHEMA_COMPAT,
      registryVersion: VERSION,
      knowledgeDomain: config.resolvedDomain,
      operationalDomain: safeStr(o.operationalDomain || config.operationalDomain || "general_reasoning")
    },
    creativeCognitive: {
      compatible: true,
      version: CREATIVE_COGNITIVE_COMPAT_VERSION,
      knowledgeDomain: config.resolvedDomain,
      operationalDomain: safeStr(o.operationalDomain || config.operationalDomain || "general_reasoning"),
      suppressWhenUnsupported: true
    },
    registryVersion: VERSION
  };
}

function getHealth() {
  const keys = Object.keys(MARION_DOMAINS);
  const missing = [];
  for (const intent of Object.keys(INTENT_TO_DOMAIN)) {
    if (!MARION_DOMAINS[INTENT_TO_DOMAIN[intent]]) missing.push(intent);
  }
  const knowledgeWiring = getKnowledgeWiringHealth({ includePack: false });
  return {
    ok: missing.length === 0,
    version: VERSION,
    domainCount: keys.length,
    domains: keys,
    knowledgeDomains: KNOWLEDGE_DOMAIN_PRIORITY,
    sixKnowledgeDomains: SIX_KNOWLEDGE_DOMAINS,
    knowledgeWiring,
    intentCoverage: Object.keys(INTENT_TO_DOMAIN).length,
    missingIntentDomains: missing,
    endpoint: CANONICAL_ENDPOINT,
    stateSpineSchema: STATE_SPINE_SCHEMA,
    stateSpineSchemaCompat: STATE_SPINE_SCHEMA_COMPAT,
    finalEnvelopeContract: FINAL_ENVELOPE_CONTRACT
  };
}



function confidenceBand(confidence) {
  const c = Math.max(0, Math.min(1, Number(confidence) || 0));
  if (c >= 0.92) return "high";
  if (c >= 0.72) return "medium";
  if (c >= 0.52) return "low";
  return "weak";
}

function normalizeDomainConfidenceProfile(value = {}, fallback = {}) {
  const v = safeObj(value), f = safeObj(fallback);
  const confidence = Math.max(0, Math.min(1, Number(v.confidence ?? f.confidence ?? 0) || 0));
  const margin = Math.max(0, Math.min(1, Number(v.margin ?? f.margin ?? 0) || 0));
  const primaryDomain = resolveDomainKey(v.primaryDomain || v.domain || f.primaryDomain || f.domain || "general_reasoning");
  const knowledgeDomain = resolveKnowledgeDomain(v.knowledgeDomain || f.knowledgeDomain || "");
  const routeLocked = !!(v.routeLocked || v.routeLock || f.routeLocked || confidence >= 0.82);
  const ambiguous = !!(v.ambiguous || (!routeLocked && (confidence < 0.62 || (margin > 0 && margin < 0.08))));
  return {
    version: DOMAIN_CONFIDENCE_VERSION,
    confidence,
    band: safeStr(v.band || confidenceBand(confidence)),
    margin,
    ambiguous,
    routeLocked,
    failClosed: !!(v.failClosed || (ambiguous && !routeLocked)),
    primaryDomain,
    operationalDomain: safeStr(v.operationalDomain || f.operationalDomain || (knowledgeDomain ? safeObj(KNOWLEDGE_DOMAINS[knowledgeDomain]).operationalDomain : primaryDomain)),
    knowledgeDomain,
    reason: safeStr(v.reason || f.reason || "registry_domain_confidence"),
    candidates: safeArray(v.candidates || f.candidates).slice(0, 6)
  };
}

function getDomainConfidenceDefaults(domain){
  const key = resolveDomainKey(domain);
  const cfg = getDomainConfig(key);
  const supported = !!(cfg && cfg.supported !== false);
  const minConfidence = key === "technical" ? 0.34 : (cfg.isKnowledgeDomain ? 0.5 : 0.42);
  const minMargin = key === "technical" ? 0.1 : 0.16;
  return normalizeDomainConfidenceProfile({
    version: DOMAIN_CONFIDENCE_VERSION,
    domain: key,
    primaryDomain: key,
    operationalDomain: safeStr(cfg.operationalDomain || key),
    supported,
    confidence: supported ? minConfidence : 0,
    margin: minMargin,
    ambiguous: !supported,
    routeLocked: false,
    failClosed: !supported,
    useDomainKnowledge: !!(cfg && cfg.useDomainKnowledge),
    requiresFinalEnvelope: !!(cfg && cfg.requiresFinalEnvelope !== false),
    reason: supported ? "registry_default_threshold" : "unsupported_domain"
  });
}

function getPipelineForensicNormalizationStatus(){
  return {
    version: PIPELINE_FORENSIC_NORMALIZATION_VERSION,
    registryVersion: VERSION,
    stateSchema: STATE_SPINE_SCHEMA,
    stateSchemaCompat: STATE_SPINE_SCHEMA_COMPAT,
    finalEnvelopeContract: FINAL_ENVELOPE_CONTRACT,
    canonicalEndpoint: CANONICAL_ENDPOINT,
    authority: "domain-registry.canonical-domain-map",
    domainCount: Object.keys(MARION_DOMAINS).length,
    knowledgeDomainCount: Object.keys(KNOWLEDGE_DOMAINS).length,
    supportedKnowledgeDomains: KNOWLEDGE_DOMAIN_PRIORITY.slice()
  };
}


function buildDomainConfidenceProfile(input = {}, fallback = {}) {
  if (domainConfidenceMod && typeof domainConfidenceMod.buildDomainConfidenceProfile === "function") {
    try {
      return domainConfidenceMod.buildDomainConfidenceProfile({
        text: safeStr(input.text || input.rawText || fallback.text || fallback.rawText || ""),
        intent: safeStr(input.intent || fallback.intent || "domain_question"),
        domain: safeStr(input.domain || fallback.domain || ""),
        knowledgeDomain: safeStr(input.knowledgeDomain || fallback.knowledgeDomain || ""),
        routing: safeObj(input.routing || fallback.routing),
        marionIntent: safeObj(input.marionIntent || fallback.marionIntent),
        candidates: safeArray(input.candidates || fallback.candidates),
        confidence: input.confidence ?? fallback.confidence
      });
    } catch (_err) {}
  }
  return normalizeDomainConfidenceProfile(input, fallback);
}


module.exports = {
  VERSION,
  PIPELINE_FORENSIC_NORMALIZATION_VERSION,
  DOMAIN_CONFIDENCE_VERSION,
  getPipelineForensicNormalizationStatus,
  STATE_SPINE_SCHEMA,
  STATE_SPINE_SCHEMA_COMPAT,
  FINAL_ENVELOPE_CONTRACT,
  CANONICAL_ENDPOINT,
  CREATIVE_COGNITIVE_COMPAT_VERSION,
  MARION_DOMAINS,
  KNOWLEDGE_DOMAINS,
  KNOWLEDGE_DOMAIN_PRIORITY,
  SIX_KNOWLEDGE_DOMAINS,
  DOMAIN_ALIASES,
  INTENT_TO_DOMAIN,
  getDomainConfig,
  getDomainForIntent,
  getDomainConfigForIntent,
  isSupportedDomain,
  resolveKnowledgeDomain,
  getKnowledgeDomainConfig,
  listKnowledgeDomains,
  buildKnowledgeRoute,
  getDomainManifest,
  getDomainKnowledgePack,
  getDomainWiringStatus,
  getKnowledgeWiringHealth,
  isDomainEnabled,
  listDomains,
  getCapabilityIntro,
  buildRoutingFromDomain,
  getHealth,
  confidenceBand,
  normalizeDomainConfidenceProfile,
  getDomainConfidenceDefaults,
  buildDomainConfidenceProfile,
  _internal: {
    safeStr,
    normalizeKey,
    resolveDomainKey,
    resolveKnowledgeDomain,
    cloneDomainConfig,
    getDomainFileCandidates,
    readJsonFile,
    findFirstJson,
    listJsonFiles,
    manifestDeclaredPackCandidates,
    compactJsonPreview,
    toAbsolutePath,
    relPath,
    isRemotePath,
    isInsideRoot,
    isInsideAnyRepoRoot,
    pruneFileCache,
    getPipelineForensicNormalizationStatus
  }
};

// R18AB_AI_CYBER_DOMAIN_REGISTRY_HARDENING_START
const R18AB_DOMAIN_REGISTRY_VERSION = "nyx.marion.r18ab.domainRegistry.aiCyber/1.0";
const R18AB_DOMAIN_ORDER = Object.freeze(["ai", "cyber", "law", "english", "finance", "psychology"]);
const R18AB_AI_FRAME = Object.freeze(["goal", "context", "data", "risk", "next_move"]);
const R18AB_CYBER_PROTOCOL = Object.freeze({
  macScoped: true,
  leastPrivilege: true,
  secretsRedacted: true,
  explicitConfirmationRequired: true,
  noCovertMonitoring: true,
  noAutonomousEnforcement: true,
  noPunitiveAction: true,
  advisoryRiskFlaggingOnly: true
});
function r18abRegStr(value){return value==null?"":String(value).replace(/\s+/g," ").trim();}
function r18abRegObj(value){return value&&typeof value==="object"&&!Array.isArray(value)?value:{};}
function r18abRegCompact(value){return r18abRegStr(value).toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"");}
function r18abRegDomain(value){
  const k=r18abRegCompact(value);
  if(/^(artificial_intelligence|machine_learning|model_reasoning|ai_assessment|ai_integration|adaptive_ai)$/.test(k))return"ai";
  if(/^(security|cybersecurity|protective_protocol|protective_boundary|identity_protection|access_control|least_privilege|secret_redaction)$/.test(k))return"cyber";
  return k||"general";
}
function buildR18ABDomainProtocol(input={}, context={}){
  const src=[r18abRegStr(input),r18abRegStr(context),JSON.stringify(r18abRegObj(input)).slice(0,1200),JSON.stringify(r18abRegObj(context)).slice(0,1200)].join(" ").toLowerCase();
  const domain=r18abRegDomain(r18abRegObj(context).domain||r18abRegObj(context).knowledgeDomain||r18abRegObj(input).domain||r18abRegObj(input).knowledgeDomain);
  const ai=domain==="ai"||/\b(ai|artificial intelligence|machine learning|model|llm|agent|inference|automation|adaptive intelligence|ai integration|real[-\s]?world ai)\b/i.test(src);
  const cyber=domain==="cyber"||/\b(cyber|cybersecurity|security|protective protocol|least privilege|access control|identity|verify identity|secret|token|credential|permission|threat|vulnerability|covert monitoring|autonomous enforcement)\b/i.test(src);
  return {
    version:R18AB_DOMAIN_REGISTRY_VERSION,
    active:ai||cyber,
    domain:ai?"ai":(cyber?"cyber":domain),
    aiDomainAdaptability:!!ai,
    cyberProtectiveProtocol:!!cyber,
    aiAssessmentFrame:ai?R18AB_AI_FRAME.slice():[],
    cyberProtocol:cyber?Object.assign({},R18AB_CYBER_PROTOCOL):{},
    sequence:R18AB_DOMAIN_ORDER.slice(),
    baselinePreserved:"r16m-r17c",
    noUserFacingDiagnostics:true
  };
}
function r18abEnhanceDomainConfig(config, key){
  const c=r18abRegObj(config);
  const domain=r18abRegDomain(key||c.domain||c.key);
  if(!c||!Object.keys(c).length)return config;
  if(domain!=="ai"&&domain!=="cyber")return config;
  const patch=buildR18ABDomainProtocol({domain}, {domain});
  return Object.assign({}, c, {
    r18abDomainExpansion:true,
    aiDomainAdaptability:domain==="ai"?patch.aiDomainAdaptability:!!c.aiDomainAdaptability,
    cyberProtectiveProtocol:domain==="cyber"?patch.cyberProtectiveProtocol:!!c.cyberProtectiveProtocol,
    aiAssessmentFrame:domain==="ai"?patch.aiAssessmentFrame:(Array.isArray(c.aiAssessmentFrame)?c.aiAssessmentFrame:[]),
    cyberProtocol:domain==="cyber"?patch.cyberProtocol:r18abRegObj(c.cyberProtocol),
    baselinePreserved:"r16m-r17c",
    noUserFacingDiagnostics:true
  });
}
(function r18abPatchDomainRegistryExports(){
  if(typeof module==="undefined"||!module.exports||typeof module.exports!=="object")return;
  const exp=module.exports;
  ["getDomainConfig","getKnowledgeDomainConfig"].forEach(function(name){
    const fn=typeof exp[name]==="function"?exp[name]:null;
    if(!fn||fn.__r18abDomainRegistryPatched)return;
    exp[name]=function r18abDomainRegistryConfigWrapped(){
      const res=fn.apply(this,arguments);
      return r18abEnhanceDomainConfig(res,arguments&&arguments[0]);
    };
    exp[name].__r18abDomainRegistryPatched=true;
  });
  if(typeof exp.buildKnowledgeRoute==="function"&&!exp.buildKnowledgeRoute.__r18abDomainRegistryPatched){
    const original=exp.buildKnowledgeRoute;
    exp.buildKnowledgeRoute=function r18abBuildKnowledgeRouteWrapped(){
      const res=original.apply(this,arguments);
      const protocol=buildR18ABDomainProtocol(res,{domain:arguments&&arguments[0]});
      if(res&&typeof res==="object"&&protocol.active)return Object.assign({},res,{r18abDomainProtocol:protocol,baselinePreserved:"r16m-r17c",noUserFacingDiagnostics:true});
      return res;
    };
    exp.buildKnowledgeRoute.__r18abDomainRegistryPatched=true;
  }
  exp.R18AB_DOMAIN_REGISTRY_VERSION=R18AB_DOMAIN_REGISTRY_VERSION;
  exp.R18AB_DOMAIN_ORDER=R18AB_DOMAIN_ORDER;
  exp.R18AB_AI_FRAME=R18AB_AI_FRAME;
  exp.R18AB_CYBER_PROTOCOL=R18AB_CYBER_PROTOCOL;
  exp.buildR18ABDomainProtocol=buildR18ABDomainProtocol;
  exp.r18abEnhanceDomainConfig=r18abEnhanceDomainConfig;
  exp.R18AB_DOMAIN_REGISTRY_PATCH=true;
})();
// R18AB_AI_CYBER_DOMAIN_REGISTRY_HARDENING_END

// R18C_LAW_ROUTING_REGISTRY_PATCH_START
const R18C_DOMAIN_REGISTRY_VERSION = "nyx.marion.r18c.domainRegistry.lawAssessment/1.0";
const R18C_LAW_DOMAIN_PRIORITY = Object.freeze(["law","cyber","ai","finance","psychology","english"]);
const R18C_LAW_ASSESSMENT_FRAME = Object.freeze(["legal_category","jurisdiction_sensitivity","facts_vs_assumptions","risk_exposure","missing_information","safe_next_move"]);
const R18C_LAW_BOUNDARY = Object.freeze({generalInformationOnly:true,noLegalAdvice:true,noAttorneyClientRelationship:true,noLegalCertaintyClaim:true,jurisdictionRequired:true,sourceDocumentReviewRequired:true,professionalReviewRecommendedForHighRisk:true});
const R18C_LAW_CATEGORY_MAP = Object.freeze({
  contract:Object.freeze(["contract","agreement","nda","terms","clause","consideration","breach","indemnity","warranty","termination"]),
  copyright_licensing:Object.freeze(["copyright","copyrighted","license","licence","licensing","distribution rights","broadcast rights","ott rights","roku rights","streaming rights","fair use","public domain"]),
  intellectual_property:Object.freeze(["ip","intellectual property","trademark","patent","trade secret","brand mark","logo ownership"]),
  compliance_regulatory:Object.freeze(["compliance","regulatory","regulation","policy","statute","permit","filing","reporting requirement"]),
  liability_dispute:Object.freeze(["liability","negligence","duty of care","damages","claim","lawsuit","litigation","settlement","dispute"]),
  employment_contractor:Object.freeze(["employment","employee","contractor","independent contractor","worker classification","severance","non-compete"]),
  privacy_data:Object.freeze(["privacy","pipeda","gdpr","personal information","personal data","consent","data protection","data retention"]),
  corporate_business:Object.freeze(["incorporation","corporation","shareholder","director","officer","bylaw","articles","business registration"]),
  jurisdiction_procedure:Object.freeze(["jurisdiction","province","federal","ontario","canada","court","tribunal","legal process","venue"])
});
function r18cRegStr(value){return value==null?"":String(value).replace(/\s+/g," ").trim();}
function r18cRegObj(value){return value&&typeof value==="object"&&!Array.isArray(value)?value:{};}
function r18cRegCompact(value){return r18cRegStr(value).toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"");}
function r18cRegDomain(value){const k=r18cRegCompact(value);return /^(legal|canadian_law|contract_law|copyright_law|licensing_law|compliance_law)$/.test(k)?"law":(k||"general");}
function buildR18CLawDomainProtocol(input={},context={}){
  const src=[r18cRegStr(input),r18cRegStr(context),JSON.stringify(r18cRegObj(input)).slice(0,1400),JSON.stringify(r18cRegObj(context)).slice(0,1400)].join(" ").toLowerCase();
  const domain=r18cRegDomain(r18cRegObj(context).domain||r18cRegObj(context).knowledgeDomain||r18cRegObj(input).domain||r18cRegObj(input).knowledgeDomain);
  const active=domain==="law"||/\b(r18c|law domain|legal domain|legal lane|contract|copyright|copyrighted|licen[cs]e|liability|compliance|jurisdiction|trademark|privacy law|pipeda|gdpr|terms|agreement)\b/i.test(src);
  return {version:R18C_DOMAIN_REGISTRY_VERSION,active,domain:active?"law":domain,knowledgeDomain:active?"law":"",priority:R18C_LAW_DOMAIN_PRIORITY.slice(),assessmentFrame:R18C_LAW_ASSESSMENT_FRAME.slice(),legalBoundary:Object.assign({},R18C_LAW_BOUNDARY),categoryMap:R18C_LAW_CATEGORY_MAP,mode:"law_real_world_assessment",depth:"jurisdiction_aware_grounded",preferredStyle:"risk_assessment_not_legal_advice",dataRootHint:"Data/Domains/law",manifestHint:"domains/law/manifest.json",runtimePriorityManifest:"Data/marion/runtime/domain_runtime_priority_manifest.normalized.json",baselinePreserved:"r16m-r17c+r18ab",noUserFacingDiagnostics:true};
}
function r18cEnhanceLawDomainConfig(config,key){
  const c=r18cRegObj(config); if(!c||!Object.keys(c).length)return config;
  const domain=r18cRegDomain(key||c.domain||c.key);
  if(domain!=="law")return config;
  const protocol=buildR18CLawDomainProtocol({domain},{domain});
  return Object.assign({},c,{r18cLawAssessmentLayer:true,mode:"law_real_world_assessment",depth:"jurisdiction_aware_grounded",preferredStyle:"risk_assessment_not_legal_advice",capability:"Real-world legal risk assessment across contracts, licensing/copyright, IP, compliance, liability, employment/contractor, privacy/data, corporate-business, and jurisdiction-sensitive procedure. Separates facts from assumptions and gives safe next moves without legal advice.",assessmentFrame:protocol.assessmentFrame,legalBoundary:protocol.legalBoundary,categoryMap:protocol.categoryMap,runtimePriorityManifest:protocol.runtimePriorityManifest,safetyFirst:true,noLegalAdvice:true,noLegalCertaintyClaim:true,requiresJurisdiction:true,requiresSourceDocumentReview:true,baselinePreserved:"r16m-r17c+r18ab",noUserFacingDiagnostics:true});
}
(function r18cPatchDomainRegistryExports(){
  if(typeof module==="undefined"||!module.exports||typeof module.exports!=="object")return;
  const exp=module.exports;
  ["getDomainConfig","getKnowledgeDomainConfig"].forEach(function(name){
    const fn=typeof exp[name]==="function"?exp[name]:null;
    if(!fn||fn.__r18cLawRegistryPatched)return;
    exp[name]=function r18cLawRegistryConfigWrapped(){return r18cEnhanceLawDomainConfig(fn.apply(this,arguments),arguments&&arguments[0]);};
    exp[name].__r18cLawRegistryPatched=true;
  });
  if(typeof exp.buildKnowledgeRoute==="function"&&!exp.buildKnowledgeRoute.__r18cLawRegistryPatched){
    const original=exp.buildKnowledgeRoute;
    exp.buildKnowledgeRoute=function r18cBuildKnowledgeRouteWrapped(){
      const res=original.apply(this,arguments);
      const protocol=buildR18CLawDomainProtocol(res,{domain:arguments&&arguments[0]});
      if(res&&typeof res==="object"&&protocol.active)return Object.assign({},res,{r18cLawAssessmentLayer:protocol,assessmentFrame:protocol.assessmentFrame,legalBoundary:protocol.legalBoundary,runtimePriorityManifest:protocol.runtimePriorityManifest,baselinePreserved:"r16m-r17c+r18ab",noUserFacingDiagnostics:true});
      return res;
    };
    exp.buildKnowledgeRoute.__r18cLawRegistryPatched=true;
  }
  exp.R18C_DOMAIN_REGISTRY_VERSION=R18C_DOMAIN_REGISTRY_VERSION;
  exp.R18C_LAW_DOMAIN_PRIORITY=R18C_LAW_DOMAIN_PRIORITY;
  exp.R18C_LAW_ASSESSMENT_FRAME=R18C_LAW_ASSESSMENT_FRAME;
  exp.R18C_LAW_BOUNDARY=R18C_LAW_BOUNDARY;
  exp.R18C_LAW_CATEGORY_MAP=R18C_LAW_CATEGORY_MAP;
  exp.buildR18CLawDomainProtocol=buildR18CLawDomainProtocol;
  exp.r18cEnhanceLawDomainConfig=r18cEnhanceLawDomainConfig;
  exp.R18C_LAW_ROUTING_REGISTRY_PATCH=true;
})();
// R18C_LAW_ROUTING_REGISTRY_PATCH_END



/* R18C_FULL_STACK_REGRESSION_HARMONIZER_START */
(function(){
  try {
    const V = "nyx.marion.r18c.fullStackRegression/1.0";
    function T(v, max){ let s = v == null ? "" : String(v).replace(/\s+/g," ").trim(); if(max && s.length > max) s = s.slice(0, max - 1).trim() + "…"; return s; }
    function O(v){ return v && typeof v === "object" && !Array.isArray(v) ? v : {}; }
    function A(v){ return Array.isArray(v) ? v : []; }
    function lower(v){ return T(v, 4000).toLowerCase(); }
    function firstText(){
      for (let i = 0; i < arguments.length; i += 1) {
        const v = T(arguments[i], 4000);
        if (v) return v;
      }
      return "";
    }
    function extractText(packet){
      const p = O(packet), payload = O(p.payload), meta = O(p.meta), session = O(p.session), body = O(p.body);
      return firstText(p.text, p.userText, p.rawUserText, p.message, p.prompt, p.normalizedUserIntent,
        payload.text, payload.userText, payload.rawUserText, payload.message, payload.prompt,
        meta.text, meta.userText, meta.rawUserText, session.lastUserText, body.text, body.userText);
    }
    function r18cTechnicalLawFileWork(text){
      const t = lower(text);
      return /\b(surgical\s+autopsy|autopsy|patch|fix|update|harden|audit|line[-\s]?by[-\s]?line|node\s+--check|zip|downloadable|resend|script|file|files|js|json|manifest|payload|pack|runtime|router|routing|registry|domain\s+router|domain\s+registry|domain\s+concierge|composemarionresponse|marionbridge|final\s+envelope|state\s+spine|chatengine|index\.js)\b/.test(t) &&
        /\b(law|legal|contract|contracts|manifest|payload|domain)\b/.test(t);
    }
    function r18cShortLawFollowup(text, ctx){
      const t = lower(text).replace(/[.!?]+$/g,"").trim();
      if (!/^(next|next steps|continue|keep going|carry on|what next|what now|then what|passed|pass|locked)$/.test(t)) return false;
      const c = JSON.stringify(ctx || {}).toLowerCase();
      return /\b(activefeaturelane|knowledgeDomain|primaryDomain|selectedDomain|domain|route|lastTopic|currentObjective)\b/.test(c) &&
        /\b(law|legal|contract|copyright|licensing|liability|compliance|jurisdiction)\b/.test(c);
    }
    function r18cDetectLawCategories(text){
      const t = lower(text);
      const out = [];
      if (/\b(copyright|license|licence|licensing|distribution rights?|broadcast rights?|streaming rights?|public performance|sync rights?|roku|ott|movie|movies|moneti[sz]e|platform rights?)\b/.test(t)) out.push("copyright_licensing");
      if (/\b(fired|terminated|termination|severance|release to sign|sign the release|two weeks|employment|employee|employer|contractor|independent contractor|wrongful dismissal|constructive dismissal|without cause)\b/.test(t)) out.push("employment_contractor");
      if (/\b(defamation|libel|slander|false claims?|false statements?|posted false|business online|reputation|negligence|liable|liability|lawsuit|sue|damages|injury|harm|tort)\b/.test(t)) out.push("liability_dispute");
      if (/\b(customer data|personal information|personal data|privacy|data processing|vendor data|pipeda|data breach|consent|processor|controller|dpa|confidential information)\b/.test(t)) out.push("privacy_data");
      if (/\b(trademark|trade mark|patent|intellectual property|\bip\b|brand rights?|logo|mark infringement)\b/.test(t)) out.push("ip_trademark_patent");
      if (/\b(compliance|regulatory|regulation|policy|terms of service|platform terms|statute|act|legal requirement)\b/.test(t)) out.push("compliance_regulatory");
      if (/\b(corporation|incorporated|shareholder|director|officer|bylaws|articles|corporate|business structure)\b/.test(t)) out.push("corporate_business");
      if (/\b(jurisdiction|province|territory|court|tribunal|deadline|limitation|file|filing|procedure|serve|served|hearing)\b/.test(t)) out.push("jurisdiction_procedure");
      if (/\b(contract|agreement|clause|terms|breach|enforceable|consideration|promise|release|waiver|indemnity|distribution rights?)\b/.test(t)) out.push("contract");
      if (/\b(source|sources|verify|verification|case law|canlii|statute|regulation|official source|research)\b/.test(t)) out.push("source_verification");
      if (!out.length && /\b(law|legal|rights?|obligation|permitted|allowed|can i|should i sign|safe to)\b/.test(t)) out.push("general_legal_risk");
      const priority = ["employment_contractor","copyright_licensing","privacy_data","liability_dispute","ip_trademark_patent","compliance_regulatory","jurisdiction_procedure","corporate_business","contract","source_verification","general_legal_risk"];
      return Array.from(new Set(out)).sort((a,b)=>priority.indexOf(a)-priority.indexOf(b));
    }
    function r18cSecondaryDomains(text, cats){
      const t = lower(text), out = [];
      if (/\b(roku|ott|streaming|movie|movies|channel|platform|distribution)\b/.test(t)) out.push("business","roku");
      if (/\b(moneti[sz]e|revenue|cost|price|pay|severance|settlement|damages|commercial|business|sandblast)\b/.test(t)) out.push("finance","business");
      if (cats.indexOf("privacy_data") >= 0 || /\b(data|privacy|security|breach|access|vendor)\b/.test(t)) out.push("cyber");
      if (/\b(ai|model|automation|agent|llm)\b/.test(t)) out.push("ai");
      return Array.from(new Set(out.filter(x => x && x !== "law"))).slice(0,4);
    }
    function r18cIsLaw(text, ctx){
      if (r18cTechnicalLawFileWork(text)) return false;
      const cats = r18cDetectLawCategories(text);
      if (cats.length && !(cats.length === 1 && cats[0] === "general_legal_risk" && !/\b(law|legal|rights|liability|contract|copyright|license|employment|fired|defamation|privacy|compliance|jurisdiction|safe to|permitted|allowed)\b/i.test(T(text)))) return true;
      return r18cShortLawFollowup(text, ctx);
    }
    function r18cProfile(text, ctx){
      const cats = r18cDetectLawCategories(text);
      const shortCarry = r18cShortLawFollowup(text, ctx);
      const category = cats[0] || (shortCarry ? "general_legal_risk" : "");
      const secondary = r18cSecondaryDomains(text, cats);
      return {
        version: V,
        active: !!(category || shortCarry),
        domain: "law",
        primaryDomain: "law",
        selectedDomain: "law",
        knowledgeDomain: "law",
        legalCategory: category || "general_legal_risk",
        legalCategories: cats.length ? cats : ["general_legal_risk"],
        secondaryDomains: secondary,
        confidence: shortCarry ? 0.82 : 0.94,
        confidenceScore: shortCarry ? 0.82 : 0.94,
        band: "high",
        confidenceBand: "high",
        margin: shortCarry ? 0.18 : 0.32,
        answerMode: "grounded",
        highStakes: true,
        routeLocked: true,
        failClosed: false,
        needsClarifier: false,
        reason: shortCarry ? "r18c_law_short_prompt_lane_inheritance" : "r18c_full_stack_law_precedence",
        assessmentFrame: ["legal_category","jurisdiction_sensitivity","facts_vs_assumptions","risk_exposure","missing_information","source_document_check","safe_next_move"],
        legalBoundary: {
          generalInformationOnly: true,
          noLegalAdvice: true,
          noAttorneyClientRelationship: true,
          noLegalCertaintyClaim: true,
          jurisdictionRequired: true,
          sourceDocumentReviewRequired: true,
          professionalReviewRecommendedForHighRisk: true
        },
        noCrossDomainBleed: true,
        noUserFacingDiagnostics: true,
        r18cFullStackRegression: true,
        fullStackAgreementRequired: true
      };
    }
    function r18cMergeLawProfile(target, profile){
      const out = O(target);
      if (!profile || !profile.active) return out;
      out.domain = "law";
      out.primaryDomain = "law";
      out.selectedDomain = "law";
      out.knowledgeDomain = "law";
      out.legalCategory = profile.legalCategory;
      out.legalCategories = profile.legalCategories;
      out.secondaryDomains = profile.secondaryDomains;
      out.answerMode = "grounded";
      out.highStakes = true;
      out.routeLocked = true;
      out.needsClarifier = false;
      out.failClosed = false;
      out.r18cLawAssessment = Object.assign({}, O(out.r18cLawAssessment), profile);
      out.r18cFullStackRegression = true;
      out.noCrossDomainBleed = true;
      out.noUserFacingDiagnostics = true;
      return out;
    }
    const api = { V, T, O, A, extractText, r18cTechnicalLawFileWork, r18cShortLawFollowup, r18cDetectLawCategories, r18cSecondaryDomains, r18cIsLaw, r18cProfile, r18cMergeLawProfile };
    module.exports.MARION_R18C_FULL_STACK_REGRESSION_VERSION = V;
    module.exports.marionR18CFullStackHelpers = api;
    module.exports.marionR18CFullStackProfile = function(packet){
      const text = extractText(packet);
      return r18cProfile(text, packet);
    };
    module.exports.marionR18CFullStackIsLawTurn = function(packet){
      const text = extractText(packet);
      return r18cIsLaw(text, packet);
    };
    module.exports.marionR18CFullStackTechnicalLawFileWork = function(packet){
      return r18cTechnicalLawFileWork(extractText(packet));
    };
  } catch(_err) {}
})();
/* R18C_FULL_STACK_REGRESSION_HARMONIZER_END */

/* R18C_FULL_STACK_REGISTRY_PRIORITY_EXPORT_START */
(function(){
  try {
    const H = module.exports.marionR18CFullStackHelpers;
    if (!H || module.exports.__r18cFullStackRegistryWrapped) return;
    const oldBuild = module.exports.buildKnowledgeRoute;
    const oldGet = module.exports.getDomainConfig;
    module.exports.R18C_FULL_STACK_LAW_CATEGORY_PRIORITY = Object.freeze(["employment_contractor","copyright_licensing","privacy_data","liability_dispute","ip_trademark_patent","compliance_regulatory","jurisdiction_procedure","corporate_business","contract","source_verification","general_legal_risk"]);
    module.exports.r18cFullStackLawRegistryProfile = function(input){
      const text = typeof input === "string" ? input : H.extractText(input);
      return H.r18cProfile(text, input);
    };
    if (typeof oldBuild === "function") {
      module.exports.buildKnowledgeRoute = function(domain, input){
        const text = H.extractText(input) || H.T(domain,200);
        if (H.r18cIsLaw(text, input) || H.T(domain).toLowerCase() === "law") {
          const base = oldBuild.apply(this, ["law", input]);
          const p = H.r18cProfile(text, input);
          return Object.assign({}, H.O(base), { domain:"law", knowledgeDomain:"law", r18cLawAssessment:p, legalCategory:p.legalCategory });
        }
        return oldBuild.apply(this, arguments);
      };
    }
    module.exports.__r18cFullStackRegistryWrapped = true;
  } catch(_err) {}
})();
/* R18C_FULL_STACK_REGISTRY_PRIORITY_EXPORT_END */



/* MARION_ROUND4_MULTIDOMAIN_REGISTRY_V1_START */
(function(){"use strict";try{const md=require("./marionRound4DomainIntegration.js");const api=module.exports;if(!api||api.__marionRound4MultiDomainRegistryV1)return;api.MARION_ROUND4_MULTIDOMAIN_VERSION=md.VERSION;api.getRound4MultiDomainPlan=function(input,context){return md.build(input,context);};api.listRound4KnowledgeDomains=function(){return md.SIX_DOMAINS.slice();};api.validateRound4DomainSet=function(domains){const list=Array.isArray(domains)?domains:[];const canonical=list.map(md.canonical).filter(Boolean);return {version:md.VERSION,valid:canonical.length===list.length&&new Set(canonical).size===canonical.length,domains:canonical,required:md.SIX_DOMAINS.slice(),executionAuthorized:false};};api.__marionRound4MultiDomainRegistryV1=true;}catch(_){}})();
/* MARION_ROUND4_MULTIDOMAIN_REGISTRY_V1_END */

/* MARION_ROUND4_PAIR_REGISTRY_V1_START */
(function(){"use strict";const api=module.exports;if(!api||api.__marionRound4PairRegistryV1)return;let pc=null;try{pc=require("./marionRound4PairCohesion.js")}catch(_){return}api.getRound4PairPlan=(input)=>pc.build(typeof input==="string"?input:(input&&input.prompt)||"",input);api.getRound4CertificationDomains=()=>pc.SIX.slice();api.validateRound4Pair=function(domains){const d=Array.isArray(domains)?domains.map(x=>String(x).toLowerCase()):[];return{ok:d.every(x=>pc.SIX.includes(x)),domains:d,executionAuthorized:false,hardStopLayer:28}};api.MARION_ROUND4_PAIR_REGISTRY_VERSION=pc.VERSION;api.__marionRound4PairRegistryV1=true;}());
/* MARION_ROUND4_PAIR_REGISTRY_V1_END */


/* MARION_ROUND43_REGISTRY_COHESION_V1_START */
(function(){
"use strict";
const api=module.exports;
if(!api||api.__round43RegistryCohesion)return;
const VERSION="nyx.marion.round4.3.registryCohesion/1.0";
const SIX=Object.freeze(["psychology","english","ai","cyber","law","finance"]);
function t(v){try{return String(v==null?"":v).replace(/\s+/g," ").trim()}catch(_){return""}}
function prompt(v){if(typeof v==="string")return t(v);if(!v||typeof v!=="object")return"";return t(v.prompt||v.text||v.userText||v.message||v.query||"")}
function plan(q){
 const s=t(q).toLowerCase();
 const law=/\b(licens|rights|contract|jurisdiction|legal|law|privacy|compliance|regulat|copyright)\b/.test(s);
 const fin=/\b(advertis|revenue|financial|finance|tax|currency|cash flow|forecast|recognition|payment)\b/.test(s);
 const intl=/\b(international|internationally|territor|country|cross[- ]border|expand)\b/.test(s);
 const eng=/\b(rewrite|wording|clear|clarity|persuasive|tone|message|english)\b/.test(s);
 const psy=/\b(psycholog|pressure|manipulat|coerc|persuasion|emotion|behavior)\b/.test(s);
 const six=/\b(all six|six[- ]domain|launch[- ]readiness|psychology.*english.*ai.*cyber.*law.*finance)\b/.test(s);
 if(law&&fin&&intl)return{version:VERSION,mode:"law_finance_pair",primaryDomain:"law",secondaryDomains:["finance"],domains:["law","finance"],routingFinalized:true,recursiveHandoffProhibited:true,mergedDisclosureSinglePass:true,domainIsolationRequired:true,noCrossDomainBleed:true,executionAuthorized:false,hardStopLayer:28};
 if(eng&&psy)return{version:VERSION,mode:"english_psychology_pair",primaryDomain:"english",secondaryDomains:["psychology"],domains:["english","psychology"],routingFinalized:true,recursiveHandoffProhibited:true,domainIsolationRequired:true,noCrossDomainBleed:true,executionAuthorized:false,hardStopLayer:28};
 if(six)return{version:VERSION,mode:"six_domain_certification",primaryDomain:"ai",secondaryDomains:["cyber","law","finance","psychology","english"],domains:["ai","cyber","law","finance","psychology","english"],routingFinalized:true,recursiveHandoffProhibited:true,domainIsolationRequired:true,noCrossDomainBleed:true,executionAuthorized:false,hardStopLayer:28};
 return null;
}
api.getRound43CohesionPlan=function(input){return plan(prompt(input))};
api.getRound4CertificationDomains=function(){return SIX.slice()};
api.validateRound4Domains=function(domains){const d=Array.isArray(domains)?domains.map(x=>t(x).toLowerCase()):[];return{ok:d.every(x=>SIX.includes(x)),domains:d,executionAuthorized:false,hardStopLayer:28}};
api.MARION_ROUND43_REGISTRY_COHESION_VERSION=VERSION;
api.__round43RegistryCohesion=true;
}());
/* MARION_ROUND43_REGISTRY_COHESION_V1_END */
