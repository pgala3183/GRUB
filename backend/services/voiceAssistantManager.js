const fs = require("fs");
const path = require("path");
const { Groq } = require("groq-sdk");

const CATALOGUE_PATH = path.join(__dirname, "../data/grub_catalogue.json");
const SYSTEM_PROMPT_PATH = path.join(__dirname, "../prompts/voice-assistant-system.txt");

/** Default uses fewer tokens per request than 70B; override with GROQ_VOICE_MODEL (e.g. llama-3.3-70b-versatile). */
function getVoiceModel() {
  const fromEnv = process.env.GROQ_VOICE_MODEL;
  if (fromEnv && String(fromEnv).trim()) return String(fromEnv).trim();
  return "llama-3.1-8b-instant";
}

const MAX_TOKENS = 800;

const ALLOWED_INTENTS = new Set([
  "add_to_cart",
  "remove_from_cart",
  "update_quantity",
  "clear_cart",
  "view_cart",
  "checkout",
  "special_request",
  "off_menu",
  "menu_question",
  "greeting",
  "farewell",
  "clarify"
]);

const SPECIAL_TYPES = new Set(["allergy", "table_note", "split_bill", "call_waiter", "special_occasion", "other"]);
const URGENCY = new Set(["low", "normal", "high"]);
const UI_ACTIONS = new Set([
  "navigate_to_order",
  "navigate_to_menu",
  "scroll_to_category",
  "highlight_item",
  "open_checkout",
  "none"
]);
const CART_ACTIONS = new Set(["add", "remove", "update_quantity", "clear"]);

let _catalogueCache;
let _priceByIdCache;
let _catalogueIdsCache;

function loadCatalogue() {
  if (_catalogueCache) return _catalogueCache;
  const raw = fs.readFileSync(CATALOGUE_PATH, "utf8");
  _catalogueCache = JSON.parse(raw);
  _priceByIdCache = Object.fromEntries(_catalogueCache.map((row) => [row.id, Number(row.price)]));
  _catalogueIdsCache = new Set(_catalogueCache.map((row) => row.id));
  return _catalogueCache;
}

/** Slim catalogue in the system prompt to cut input tokens (TPD / RPM limits). Full rows stay in memory for validation. */
function compactCatalogueForPrompt(rows) {
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    emoji: r.emoji ?? "",
    price: Number(r.price),
    category: r.category
  }));
}

function loadSystemPrompt() {
  const template = fs.readFileSync(SYSTEM_PROMPT_PATH, "utf8");
  const catalogue = loadCatalogue();
  const compact = compactCatalogueForPrompt(catalogue);
  return template.replace("{{CATALOGUE_JSON}}", JSON.stringify(compact));
}

function buildUserMessage({ transcript, customer_name, table_number, session_id, current_cart }) {
  const cartJson = JSON.stringify(current_cart == null ? [] : current_cart);
  const name = customer_name == null || customer_name === "" ? "(unknown)" : String(customer_name);
  const table = table_number == null || table_number === "" ? "(unknown)" : String(table_number);
  const sess = session_id == null || session_id === "" ? "(none)" : String(session_id);
  const said = String(transcript || "").trim();

  return `---SESSION---
customer_name: ${name}
table_number:  ${table}
session_id:    ${sess}
current_cart:  ${cartJson}
---END SESSION---
CUSTOMER SAID: "${said}"`;
}

function extractJsonObject(text) {
  const t = String(text || "").trim();
  const start = t.indexOf("{");
  const end = t.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(t.slice(start, end + 1));
  } catch {
    return null;
  }
}

function parseModelJson(raw) {
  if (raw == null) return null;
  try {
    return JSON.parse(String(raw));
  } catch {
    return extractJsonObject(String(raw));
  }
}

function buildFallback({ transcript, customer_name, table_number, session_id }) {
  return {
    intent: "clarify",
    confidence: 0,
    response_text: "Sorry, I didn't catch that — try holding the button and speaking again.",
    cart_actions: [],
    special_request: null,
    ui_hint: null,
    metadata: {
      raw_transcript: String(transcript || "").trim(),
      customer_name: customer_name == null || customer_name === "" ? null : String(customer_name),
      table_number: table_number == null || table_number === "" ? null : String(table_number),
      session_id: session_id == null || session_id === "" ? null : String(session_id)
    }
  };
}

function parseRateLimitRetryMinutes(err) {
  const h = err?.headers;
  if (h && h["retry-after"] != null) {
    const sec = parseInt(String(h["retry-after"]), 10);
    if (!Number.isNaN(sec) && sec > 0) return Math.max(1, Math.ceil(sec / 60));
  }
  const msg = String(err?.message || err?.error?.message || err?.error?.error?.message || "");
  const m = msg.match(/try again in (\d+)m/i);
  if (m) return parseInt(m[1], 10);
  return null;
}

function buildRateLimitFallback(params, err) {
  const mins = parseRateLimitRetryMinutes(err);
  const fb = buildFallback(params);
  fb.intent = "clarify";
  fb.confidence = 0;
  fb.response_text = mins
    ? `Voice ordering is paused for a bit (service usage limit). Try again in about ${mins} minute${mins === 1 ? "" : "s"}, or keep ordering from the Menu tab.`
    : "Voice ordering hit a temporary usage limit. Try again shortly, or use the Menu tab.";
  return fb;
}

function isNonEmptyString(s) {
  return typeof s === "string" && s.trim().length > 0;
}

function validateCustomization(c) {
  if (c == null || typeof c !== "object") return false;
  if (!("variant" in c)) return false;
  if (c.variant != null && typeof c.variant !== "string") return false;
  if (!Array.isArray(c.modifiers)) return false;
  if (!c.modifiers.every((m) => typeof m === "string")) return false;
  if (!("notes" in c)) return false;
  if (c.notes != null && typeof c.notes !== "string") return false;
  return true;
}

function validateCartActionEntry(entry, catalogueIds, priceById) {
  if (!entry || typeof entry !== "object") return false;
  const { action, item } = entry;
  if (!CART_ACTIONS.has(action)) return false;
  if (action === "clear") return true;
  if (!item || typeof item !== "object") return false;
  const { id, name, quantity, unit_price, currency, customization } = item;
  if (!isNonEmptyString(id) || !catalogueIds.has(id)) return false;
  if (!isNonEmptyString(name)) return false;
  if (!Number.isInteger(quantity) || quantity < 1) return false;
  if (currency !== "USD") return false;
  const expected = priceById[id];
  if (typeof unit_price !== "number" || Number.isNaN(unit_price)) return false;
  if (Math.abs(unit_price - expected) > 0.02) return false;
  return validateCustomization(customization);
}

function validateSpecialRequest(sr) {
  if (sr == null) return true;
  if (typeof sr !== "object") return false;
  if (!SPECIAL_TYPES.has(sr.type)) return false;
  if (!isNonEmptyString(sr.details)) return false;
  if (!URGENCY.has(sr.urgency)) return false;
  return true;
}

function validateUiHint(h) {
  if (h == null) return true;
  if (typeof h !== "object") return false;
  if (!UI_ACTIONS.has(h.action)) return false;
  if (h.target != null && typeof h.target !== "string") return false;
  return true;
}

function validateEnvelope(obj, catalogueIds, priceById) {
  if (!obj || typeof obj !== "object") return false;
  if (!ALLOWED_INTENTS.has(obj.intent)) return false;
  const conf = Number(obj.confidence);
  if (!Number.isFinite(conf) || conf < 0 || conf > 1) return false;
  if (!isNonEmptyString(obj.response_text)) return false;
  if (obj.response_text.length > 1200) return false;
  if (!Array.isArray(obj.cart_actions)) return false;
  for (const a of obj.cart_actions) {
    if (!validateCartActionEntry(a, catalogueIds, priceById)) return false;
  }
  if (!validateSpecialRequest(obj.special_request)) return false;
  if (!validateUiHint(obj.ui_hint)) return false;
  if (!obj.metadata || typeof obj.metadata !== "object") return false;
  if (!isNonEmptyString(obj.metadata.raw_transcript)) return false;
  return true;
}

function looksLikeOrderConfirmation(text) {
  const t = String(text || "").toLowerCase();
  return /\b(added|adding|i('ve| have) added|put (that|it) in|it'?s in your|in the cart|on the way|coming right up|got (it|that)|you got|one .* for you|two .* for you)\b/.test(
    t
  );
}

/**
 * Low confidence: never apply cart mutations.
 * Intent "clarify" alone does NOT strip cart — customers often mix a clear item (e.g. coffee)
 * with a vague one (e.g. "a salad"); those valid adds must still apply.
 */
function applySafetyRules(obj) {
  const conf = Number(obj.confidence);
  const intent = obj.intent;
  let nextIntent = intent;
  if (conf < 0.6 && intent !== "clarify") {
    nextIntent = "clarify";
  }
  const stripCart = conf < 0.6;
  const originalActions = Array.isArray(obj.cart_actions) ? obj.cart_actions : [];
  const hadMutatingAction = originalActions.some((a) => a && ["add", "remove", "update_quantity"].includes(a.action));
  const cart_actions = stripCart ? [] : originalActions;

  let response_text = obj.response_text;
  if (stripCart && hadMutatingAction && looksLikeOrderConfirmation(response_text)) {
    response_text =
      "I did not add anything yet — say which menu item you want by name, or open the menu tab and tap it.";
  }

  return {
    ...obj,
    intent: nextIntent,
    confidence: conf,
    cart_actions,
    response_text
  };
}

/** Keep only valid catalogue ids so clients can show chips without trusting the model blindly. */
/** Drop invalid note_target_catalog_id so clients only see trusted ids. */
function sanitizeNoteTargetCatalogId(obj) {
  const m = obj.metadata;
  if (!m || m.note_target_catalog_id == null || m.note_target_catalog_id === "") return obj;
  loadCatalogue();
  const id = String(m.note_target_catalog_id).trim();
  if (!_catalogueIdsCache.has(id)) {
    const metadata = { ...m };
    delete metadata.note_target_catalog_id;
    return { ...obj, metadata };
  }
  const metadata = { ...m, note_target_catalog_id: id };
  return { ...obj, metadata };
}

function sanitizeMenuSuggestionsInMeta(obj) {
  const m = obj.metadata;
  if (!m || !Array.isArray(m.menu_suggestions)) return obj;
  loadCatalogue();
  const ids = _catalogueIdsCache;
  const filtered = m.menu_suggestions.filter((x) => typeof x === "string" && ids.has(x)).slice(0, 12);
  const metadata = { ...m };
  if (filtered.length) metadata.menu_suggestions = filtered;
  else delete metadata.menu_suggestions;
  return { ...obj, metadata };
}

function mergeMetadata(obj, { transcript, customer_name, table_number, session_id }) {
  const meta = { ...(obj.metadata || {}) };
  meta.raw_transcript = String(transcript || "").trim();
  meta.customer_name = customer_name == null || customer_name === "" ? null : String(customer_name);
  meta.table_number = table_number == null || table_number === "" ? null : String(table_number);
  meta.session_id = session_id == null || session_id === "" ? null : String(session_id);
  return { ...obj, metadata: meta };
}

function isGroqRateLimitError(err) {
  if (!err) return false;
  if (err.status === 429) return true;
  const code = err?.error?.code ?? err?.error?.error?.code;
  if (code === "rate_limit_exceeded") return true;
  return String(err?.message || "").includes("Rate limit reached") || String(err?.message || "").includes("429");
}

async function callGroqCompletion(groq, model, system, user, temperature) {
  const completion = await groq.chat.completions.create({
    model,
    temperature,
    max_tokens: MAX_TOKENS,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user }
    ],
    response_format: { type: "json_object" }
  });
  return completion.choices[0]?.message?.content ?? "";
}

/**
 * GRUB Voice Assistant Manager — Groq JSON pipeline with validation + single retry.
 * @param {object} params
 * @param {string} params.transcript
 * @param {string|null} [params.customer_name]
 * @param {string|number|null} [params.table_number]
 * @param {string|null} [params.session_id]
 * @param {Array} [params.current_cart]
 * @returns {Promise<object>}
 */
async function processVoiceManager(params) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return buildFallback(params);
  }

  const transcript = String(params.transcript || "").trim();
  if (!transcript) {
    const fb = buildFallback({ ...params, transcript: "" });
    fb.intent = "clarify";
    fb.confidence = 0;
    fb.response_text = "Hold the button and tell me what you'd like!";
    return fb;
  }

  loadCatalogue();
  const catalogueIds = _catalogueIdsCache;
  const priceById = _priceByIdCache;
  const system = loadSystemPrompt();
  const user = buildUserMessage(params);
  const model = getVoiceModel();
  const groq = new Groq({ apiKey, timeout: 120000 });

  const attempt = async (temperature) => {
    const raw = await callGroqCompletion(groq, model, system, user, temperature);
    const parsed = parseModelJson(raw);
    return { raw, parsed };
  };

  try {
    let { raw, parsed } = await attempt(0.15);
    let merged = parsed && typeof parsed === "object" ? mergeMetadata(parsed, params) : null;
    let safe = merged ? applySafetyRules(merged) : null;
    let ok = safe && validateEnvelope(safe, catalogueIds, priceById);

    if (!ok) {
      console.error("[voice-manager] validation failed (attempt 1). raw=", String(raw).slice(0, 2000));
      ({ raw, parsed } = await attempt(0));
      merged = parsed && typeof parsed === "object" ? mergeMetadata(parsed, params) : null;
      safe = merged ? applySafetyRules(merged) : null;
      ok = safe && validateEnvelope(safe, catalogueIds, priceById);
    }

    if (!ok) {
      console.error("[voice-manager] validation failed (attempt 2). raw=", String(raw).slice(0, 2000));
      return buildFallback(params);
    }

    return sanitizeNoteTargetCatalogId(sanitizeMenuSuggestionsInMeta(safe));
  } catch (err) {
    if (isGroqRateLimitError(err)) {
      console.warn("[voice-manager] Groq rate limit:", err?.message || err);
      console.warn("[voice-manager] Using compact prompts + default llama-3.1-8b-instant; set GROQ_VOICE_MODEL or upgrade tier at https://console.groq.com/settings/billing");
      return buildRateLimitFallback(params, err);
    }
    throw err;
  }
}

module.exports = {
  processVoiceManager,
  loadCatalogue,
  loadSystemPrompt,
  buildUserMessage,
  buildFallback,
  buildRateLimitFallback,
  validateEnvelope,
  applySafetyRules,
  getVoiceModel,
  ALLOWED_INTENTS
};
