const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const express = require("express");
const cors = require("cors");
const menuRouter = require("./routes/menu");
const orderRouter = require("./routes/order");
const voiceRouter = require("./routes/voice");
const voiceManagerRouter = require("./routes/voiceManager");

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.get("/", (_req, res) => {
  const base = `http://localhost:${PORT}`;
  res.type("html").send(`<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>GRUB API</title></head>
<body style="font-family:system-ui,sans-serif;max-width:42rem;margin:2rem;line-height:1.5">
  <h1>GRUB API</h1>
  <p>This is the <strong>JSON API</strong>, not the Expo app. Use <code>${base}</code> (port <strong>${PORT}</strong>), not plain <code>http://localhost</code>.</p>
  <p><a href="/api">API index (JSON)</a></p>
  <h2>Routes</h2>
  <ul>
    <li><code>GET ${base}/api</code> — API index (JSON)</li>
    <li><code>GET ${base}/api/menu</code> — menu JSON</li>
    <li><code>GET ${base}/api/order</code> — current order</li>
    <li><code>POST ${base}/api/order/submit</code> — place order, email confirmation, clear cart</li>
    <li><code>GET ${base}/api/order/history</code> — past placed orders</li>
    <li><code>POST ${base}/api/voice/transcribe</code> — multipart <code>audio</code> → transcript</li>
    <li><code>POST ${base}/api/voice/process</code> — legacy voice JSON</li>
    <li><code>POST ${base}/api/voice/manager/process</code> — voice assistant manager (session + transcript)</li>
  </ul>
  <p>Voice manager test (terminal):</p>
  <pre style="background:#f4f4f4;padding:1rem;overflow:auto;font-size:12px">curl -sS -X POST ${base}/api/voice/manager/process \\
  -H "Content-Type: application/json" \\
  -d '{"transcript":"Add two fries","table_number":"12","current_cart":[]}'</pre>
</body></html>`);
});

app.get("/api", (_req, res) => {
  const base = `http://localhost:${PORT}`;
  res.json({
    service: "GRUB API",
    baseURL: `${base}/api`,
    note: "Expo app is separate — start it with: cd frontend && npm start",
    routes: {
      "GET /api": "this index",
      "GET /api/menu": `${base}/api/menu`,
      "GET /api/order": `${base}/api/order`,
      "POST /api/order/submit": `${base}/api/order/submit`,
      "GET /api/order/history": `${base}/api/order/history`,
      "POST /api/voice/transcribe": `${base}/api/voice/transcribe`,
      "POST /api/voice/process": `${base}/api/voice/process`,
      "POST /api/voice/manager/process": `${base}/api/voice/manager/process`
    }
  });
});

app.use("/api/menu", menuRouter);
app.use("/api/order", orderRouter);
app.use("/api/voice", voiceRouter);
app.use("/api/voice/manager", voiceManagerRouter);

app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});
