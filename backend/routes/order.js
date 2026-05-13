const express = require("express");
const path = require("path");
const fs = require("fs");
const { randomUUID } = require("crypto");
const { sendOrderConfirmationEmail } = require("../services/sendOrderEmail");

const router = express.Router();
const ORDER_PATH = path.join(__dirname, "../data/order.json");
const HISTORY_PATH = path.join(__dirname, "../data/order_history.json");

const round = (v) => Number(v.toFixed(2));

function readOrder() {
  const raw = fs.readFileSync(ORDER_PATH, "utf8");
  return JSON.parse(raw);
}

function writeOrder(order) {
  fs.writeFileSync(ORDER_PATH, JSON.stringify(order, null, 2));
}

function readHistory() {
  try {
    const raw = fs.readFileSync(HISTORY_PATH, "utf8");
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function appendHistory(entry) {
  const arr = readHistory();
  arr.unshift(entry);
  fs.writeFileSync(HISTORY_PATH, JSON.stringify(arr.slice(0, 200), null, 2));
}

function recalculateOrderItem(item) {
  const unitPrice = round(Number(item.unitPrice));
  const totalPrice = round(unitPrice * Number(item.quantity));
  return { ...item, unitPrice, totalPrice };
}

function recalculateOrder(order) {
  const items = (order.items || []).map(recalculateOrderItem);
  const subtotal = round(items.reduce((s, i) => s + i.totalPrice, 0));
  const tax = round(subtotal * 0.085);
  return {
    ...order,
    items,
    subtotal,
    tax,
    total: round(subtotal + tax)
  };
}

router.get("/history", (_req, res) => {
  try {
    res.json(readHistory());
  } catch (e) {
    res.status(500).json({ error: String(e.message) });
  }
});

router.post("/submit", async (req, res) => {
  try {
    const customer = req.body?.customer ?? null;
    const incoming = req.body?.order;
    if (!incoming || !Array.isArray(incoming.items) || incoming.items.length === 0) {
      res.status(400).json({ error: "empty_order", message: "Add at least one item before placing an order." });
      return;
    }

    const recalced = recalculateOrder({
      id: typeof incoming.id === "string" ? incoming.id : "local-order",
      tableNumber: Number(incoming.tableNumber) > 0 ? Number(incoming.tableNumber) : 12,
      items: incoming.items,
      subtotal: 0,
      tax: 0,
      total: 0
    });

    const receiptId = randomUUID();
    const placedAt = new Date().toISOString();

    appendHistory({
      receiptId,
      placedAt,
      customer,
      order: recalced
    });

    const empty = {
      id: recalced.id,
      tableNumber: recalced.tableNumber,
      items: [],
      subtotal: 0,
      tax: 0,
      total: 0
    };
    writeOrder(empty);

    let emailSent = false;
    let emailError = null;
    let emailSkipped = true;
    const emailTo = customer && typeof customer.email === "string" ? customer.email.trim() : "";
    if (emailTo) {
      emailSkipped = false;
      try {
        const r = await sendOrderConfirmationEmail({
          to: emailTo,
          customerName: customer?.name || "",
          receiptId,
          order: recalced
        });
        emailSent = !!r.sent;
        if (!r.sent) emailError = r.reason || "not_sent";
      } catch (e) {
        const err = e && typeof e === "object" ? e : {};
        emailError =
          typeof err.response === "string" && err.response.trim()
            ? err.response.trim()
            : typeof err.message === "string" && err.message.trim()
              ? err.message.trim()
              : String(e);
      }
    }

    console.log(
      `[order/submit] receipt=${receiptId} emailSent=${emailSent} emailSkipped=${emailSkipped} emailError=${emailError ?? ""}`
    );

    res.json({
      receiptId,
      placedAt,
      emailSent,
      emailSkipped,
      emailError,
      order: empty
    });
  } catch (e) {
    res.status(500).json({ error: String(e.message) });
  }
});

router.get("/", (_req, res) => {
  try {
    res.json(recalculateOrder(readOrder()));
  } catch (e) {
    res.status(500).json({ error: String(e.message) });
  }
});

router.post("/", (req, res) => {
  try {
    const order = readOrder();
    const item = recalculateOrderItem(req.body);
    order.items = [...order.items, item];
    const next = recalculateOrder(order);
    writeOrder(next);
    res.json(next);
  } catch (e) {
    res.status(500).json({ error: String(e.message) });
  }
});

router.patch("/:itemId", (req, res) => {
  try {
    const { itemId } = req.params;
    const order = readOrder();
    const idx = order.items.findIndex((i) => i.id === itemId);
    if (idx === -1) {
      res.status(404).json({ error: "item not found" });
      return;
    }
    const merged = { ...order.items[idx], ...req.body, id: itemId };
    order.items[idx] = recalculateOrderItem(merged);
    const next = recalculateOrder(order);
    writeOrder(next);
    res.json(next);
  } catch (e) {
    res.status(500).json({ error: String(e.message) });
  }
});

router.delete("/:itemId", (req, res) => {
  try {
    const { itemId } = req.params;
    const order = readOrder();
    order.items = order.items.filter((i) => i.id !== itemId);
    const next = recalculateOrder(order);
    writeOrder(next);
    res.json(next);
  } catch (e) {
    res.status(500).json({ error: String(e.message) });
  }
});

module.exports = router;
