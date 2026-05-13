const nodemailer = require("nodemailer");

/**
 * Configure SMTP via env (example Gmail with app password):
 *   SMTP_HOST=smtp.gmail.com
 *   SMTP_PORT=587
 *   SMTP_SECURE=false
 *   SMTP_USER=you@gmail.com
 *   SMTP_PASS=app-password
 *   SMTP_FROM="GRUB <you@gmail.com>"
 * If SMTP_HOST or SMTP_FROM is missing, sendOrderConfirmationEmail returns { sent: false }.
 */
function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** First segment of UUID for human-friendly reference (full id still in plain-text body). */
function receiptCode(receiptId) {
  const s = String(receiptId || "").split("-")[0] || "";
  return s.slice(0, 8).toUpperCase();
}

function buildItemLines(order) {
  return (order.items || []).map((item) => {
    const mods = (item.selectedOptions || [])
      .flatMap((g) => g.optionLabels || [])
      .filter(Boolean)
      .join(", ");
    const note = item.lineNote ? ` · Note: ${item.lineNote}` : "";
    const modStr = mods ? ` (${mods})` : "";
    return `${item.emoji || ""} ${item.name}${modStr} × ${item.quantity}  $${Number(item.totalPrice).toFixed(2)}${note}`;
  });
}

/**
 * @param {{ to: string; customerName: string; receiptId: string; order: object }} params
 * @returns {Promise<{ sent: boolean; reason?: string }>}
 */
async function sendOrderConfirmationEmail({ to, customerName, receiptId, order }) {
  const host = process.env.SMTP_HOST?.trim();
  const from = process.env.SMTP_FROM?.trim();
  if (!host || !from) {
    return { sent: false, reason: "smtp_not_configured" };
  }

  const port = Number(process.env.SMTP_PORT) || 587;
  const secure = String(process.env.SMTP_SECURE || "").toLowerCase() === "true";
  const user = process.env.SMTP_USER?.trim();
  const pass = String(process.env.SMTP_PASS ?? "").trim();

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    // Port 587: upgrade with STARTTLS (Gmail and most relays).
    requireTLS: !secure && port === 587,
    auth: user ? { user, pass } : undefined
  });

  const lines = buildItemLines(order);
  const code = receiptCode(receiptId);
  const textBody = [
    `Hi ${customerName || "Guest"},`,
    "",
    "Thanks for dining with GRUB. Here is your order confirmation.",
    "",
    `Receipt: ${receiptId}`,
    `Reference: #${code}`,
    `Table: ${order.tableNumber}`,
    "",
    ...lines,
    "",
    `Subtotal: $${Number(order.subtotal).toFixed(2)}`,
    `Tax (8.5%): $${Number(order.tax).toFixed(2)}`,
    `Total: $${Number(order.total).toFixed(2)}`,
    "",
    "We will get this to the kitchen. See you at the table!"
  ].join("\n");

  const rowsHtml = (order.items || [])
    .map((item, idx) => {
      const mods = (item.selectedOptions || [])
        .flatMap((g) => g.optionLabels || [])
        .filter(Boolean)
        .join(" · ");
      const note = item.lineNote
        ? `<br/><span style="display:inline-block;margin-top:6px;padding:6px 10px;background-color:#F2DEB8;border-radius:6px;font-size:13px;color:#5C4328;font-style:normal;">Note: ${escapeHtml(
            item.lineNote
          )}</span>`
        : "";
      const rowBg = idx % 2 === 0 ? "#FFF8EC" : "#F2DEB8";
      return `<tr>
<td style="padding:14px 12px;border-bottom:1px solid #E8CC9A;background-color:${rowBg};vertical-align:top;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:15px;color:#3D2B1F;">
  <span style="font-size:18px;line-height:1;vertical-align:middle;margin-right:4px;">${escapeHtml(item.emoji)}</span>
  <span style="font-weight:600;vertical-align:middle;">${escapeHtml(item.name)}</span>
  ${mods ? `<br/><span style="display:block;margin-top:6px;font-size:13px;color:#7A5C3A;line-height:1.35;">${escapeHtml(mods)}</span>` : ""}
  ${note}
</td>
<td style="padding:14px 12px;border-bottom:1px solid #E8CC9A;background-color:${rowBg};text-align:center;vertical-align:middle;font-family:system-ui,-apple-system,sans-serif;font-size:15px;font-weight:700;color:#3D2B1F;width:48px;">${item.quantity}</td>
<td style="padding:14px 12px;border-bottom:1px solid #E8CC9A;background-color:${rowBg};text-align:right;vertical-align:middle;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:15px;font-weight:600;color:#3D2B1F;white-space:nowrap;width:88px;">$${Number(
        item.totalPrice
      ).toFixed(2)}</td>
</tr>`;
    })
    .join("");

  const htmlBody = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<meta http-equiv="x-ua-compatible" content="ie=edge">
<title>GRUB — order confirmed</title>
</head>
<body style="margin:0;padding:0;background-color:#E8CC9A;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#E8CC9A;">
  <tr>
    <td align="center" style="padding:28px 14px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:560px;border:3px solid #3D2B1F;border-radius:14px;overflow:hidden;background-color:#FFF8EC;">
        <tr>
          <td style="background-color:#F5A623;padding:20px 22px;border-bottom:3px solid #3D2B1F;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td style="vertical-align:middle;">
                  <div style="font-family:Georgia,'Times New Roman',serif;font-size:26px;font-weight:700;color:#3D2B1F;line-height:1.1;letter-spacing:0.04em;">GRUB</div>
                  <div style="font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:14px;font-weight:600;color:#3D2B1F;margin-top:8px;opacity:0.92;">Order confirmed · Table ${order.tableNumber}</div>
                </td>
                <td align="right" style="vertical-align:middle;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;font-weight:700;color:#3D2B1F;background-color:rgba(255,255,255,0.35);padding:10px 12px;border-radius:8px;border:2px solid #3D2B1F;">#${code}</td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:24px 22px 8px 22px;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#3D2B1F;font-size:16px;line-height:1.55;">
            <p style="margin:0 0 8px 0;">Hi <strong>${escapeHtml(customerName || "Guest")}</strong>,</p>
            <p style="margin:0;color:#7A5C3A;font-size:15px;">Thanks for your order. We have sent this to the kitchen. Your full receipt id is below for your records.</p>
          </td>
        </tr>
        <tr>
          <td style="padding:0 22px 20px 22px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:2px solid #3D2B1F;border-radius:10px;overflow:hidden;">
              <thead>
                <tr>
                  <th align="left" style="padding:12px 12px;background-color:#3D2B1F;color:#F2DEB8;font-family:system-ui,-apple-system,sans-serif;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">Item</th>
                  <th style="padding:12px 8px;background-color:#3D2B1F;color:#F2DEB8;font-family:system-ui,-apple-system,sans-serif;font-size:12px;font-weight:700;width:48px;">Qty</th>
                  <th align="right" style="padding:12px 12px;background-color:#3D2B1F;color:#F2DEB8;font-family:system-ui,-apple-system,sans-serif;font-size:12px;font-weight:700;width:88px;">Price</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:0 22px 24px 22px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F2DEB8;border:2px solid #3D2B1F;border-radius:10px;">
              <tr>
                <td style="padding:16px 18px;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                    <tr><td style="padding:4px 0;font-size:14px;color:#7A5C3A;">Subtotal</td><td align="right" style="padding:4px 0;font-size:14px;color:#3D2B1F;font-weight:600;">$${Number(order.subtotal).toFixed(2)}</td></tr>
                    <tr><td style="padding:4px 0;font-size:14px;color:#7A5C3A;">Tax (8.5%)</td><td align="right" style="padding:4px 0;font-size:14px;color:#3D2B1F;font-weight:600;">$${Number(order.tax).toFixed(2)}</td></tr>
                    <tr><td style="padding:14px 0 0 0;font-size:17px;font-weight:800;color:#3D2B1F;border-top:2px solid #E8CC9A;">Total</td><td align="right" style="padding:14px 0 0 0;font-size:20px;font-weight:800;color:#D4820A;border-top:2px solid #E8CC9A;">$${Number(order.total).toFixed(2)}</td></tr>
                  </table>
                  <p style="margin:14px 0 0 0;font-size:12px;color:#7A5C3A;line-height:1.45;">Receipt ID<br/><span style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11px;color:#3D2B1F;word-break:break-all;">${escapeHtml(
                    receiptId
                  )}</span></p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:0 22px 22px 22px;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:13px;color:#A8845A;line-height:1.5;text-align:center;">
            This message was sent because you placed an order in the GRUB app.<br/>
            <span style="color:#7A5C3A;">Questions at the table? Just ask your server.</span>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;

  await transporter.sendMail({
    from,
    to: String(to).trim(),
    subject: `GRUB order confirmed · Table ${order.tableNumber}`,
    text: textBody,
    html: htmlBody
  });

  return { sent: true };
}

module.exports = { sendOrderConfirmationEmail, buildItemLines };
