const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { Groq, toFile } = require("groq-sdk");

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }
});

const MENU_PATH = path.join(__dirname, "../data/menu.json");

function getGroq() {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return null;
  return new Groq({ apiKey, timeout: 120000 });
}

function loadMenu() {
  return JSON.parse(fs.readFileSync(MENU_PATH, "utf8"));
}

router.post("/transcribe", upload.single("audio"), async (req, res) => {
  try {
    const groq = getGroq();
    if (!groq) {
      res.status(503).json({ error: "missing_api_key", detail: "Set GROQ_API_KEY in backend/.env for voice." });
      return;
    }
    if (!req.file?.buffer) {
      res.status(400).json({ error: "missing audio" });
      return;
    }
    const file = await toFile(req.file.buffer, req.file.originalname || "recording.m4a");
    const tr = await groq.audio.transcriptions.create({
      file,
      model: "whisper-large-v3-turbo",
      response_format: "json"
    });
    res.json({ transcript: tr.text || "" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "transcribe failed", detail: String(e.message) });
  }
});

const DEFAULT_VOICE_RESULT = {
  intent: "UNCLEAR",
  action: {},
  reply: "I did not quite catch that — try again?"
};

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

router.post("/process", async (req, res) => {
  try {
    const groq = getGroq();
    if (!groq) {
      res.status(503).json({ ...DEFAULT_VOICE_RESULT, reply: "Voice is not configured (missing GROQ_API_KEY)." });
      return;
    }
    const transcript = String(req.body?.transcript || "").trim();
    const currentOrder = req.body?.currentOrder || { items: [] };
    const menu = loadMenu();

    const menuLines = menu.map(
      (m) =>
        `- id:${m.id} name:${m.name} base:$${m.basePrice} groups:${JSON.stringify(
          m.optionGroups.map((g) => ({
            id: g.id,
            label: g.label,
            type: g.type,
            options: g.options.map((o) => ({ id: o.id, label: o.label }))
          }))
        )}`
    );

    const system = `You are a diner order assistant. Output ONLY valid JSON, no markdown.
Schema:
{
  "intent": "ADD_ITEM" | "MODIFY_ITEM" | "REMOVE_ITEM" | "VIEW_ORDER" | "CONFIRM_ORDER" | "UNCLEAR",
  "action": {
    "itemName": string (optional),
    "menuItemId": string (must match menu id when adding/modifying),
    "selectedOptions": [ { "groupId": string, "optionId": string } | { "groupId": string, "optionIds": string[] } ],
    "quantity": number,
    "targetItemId": string (for remove/modify — match an order line id from current order)
  },
  "reply": string (short, friendly diner host voice)
}

Rules:
- Use menuItemId from the menu list only.
- For ADD_ITEM with customizable items (non-empty optionGroups), include selectedOptions for required groups; if unsure use sensible defaults from menu.
- For REMOVE_ITEM, set targetItemId to the order item id from current order.
- For MODIFY_ITEM, include targetItemId and menuItemId and updated selectedOptions when changing options.
- VIEW_ORDER / CONFIRM_ORDER: leave action minimal; summarize in reply using current order.
- If ambiguous, use UNCLEAR.`;

    const user = `MENU:\n${menuLines.join("\n")}\n\nCURRENT_ORDER_JSON:\n${JSON.stringify(currentOrder)}\n\nTRANSCRIPT:\n${transcript}`;

    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      temperature: 0.2,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user }
      ],
      response_format: { type: "json_object" }
    });

    const raw = completion.choices[0]?.message?.content || "{}";
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = extractJsonObject(raw);
    }
    if (!parsed || typeof parsed !== "object") {
      res.json(DEFAULT_VOICE_RESULT);
      return;
    }
    const intents = new Set([
      "ADD_ITEM",
      "MODIFY_ITEM",
      "REMOVE_ITEM",
      "VIEW_ORDER",
      "CONFIRM_ORDER",
      "UNCLEAR"
    ]);
    const intent = intents.has(parsed.intent) ? parsed.intent : "UNCLEAR";
    const action = parsed.action && typeof parsed.action === "object" ? parsed.action : {};
    const reply = typeof parsed.reply === "string" && parsed.reply.trim() ? parsed.reply.trim() : DEFAULT_VOICE_RESULT.reply;

    res.json({ intent, action, reply });
  } catch (e) {
    console.error(e);
    res.json({
      ...DEFAULT_VOICE_RESULT,
      reply: "Something went wrong parsing that order."
    });
  }
});

module.exports = router;
