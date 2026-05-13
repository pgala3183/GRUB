const express = require("express");
const { processVoiceManager, buildFallback } = require("../services/voiceAssistantManager");

const router = express.Router();

/**
 * POST /api/voice/manager/process
 * Body: { transcript, customer_name?, table_number?, session_id?, current_cart? }
 * Returns GRUB Voice Assistant JSON envelope (see prompts/voice-assistant-system.txt).
 */
router.post("/process", async (req, res) => {
  try {
    const body = req.body || {};
    const out = await processVoiceManager({
      transcript: body.transcript,
      customer_name: body.customer_name,
      table_number: body.table_number,
      session_id: body.session_id,
      current_cart: body.current_cart
    });
    res.json(out);
  } catch (e) {
    console.error("[voice-manager] /process error", e);
    const fb = buildFallback(req.body || {});
    res.status(500).json({
      ...fb,
      response_text: "Sorry, I had a hiccup — please try again in a moment."
    });
  }
});

module.exports = router;
