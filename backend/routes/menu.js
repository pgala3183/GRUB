const express = require("express");
const path = require("path");
const fs = require("fs");

const router = express.Router();

router.get("/", (_req, res) => {
  const p = path.join(__dirname, "../data/menu.json");
  const raw = fs.readFileSync(p, "utf8");
  res.json(JSON.parse(raw));
});

module.exports = router;
