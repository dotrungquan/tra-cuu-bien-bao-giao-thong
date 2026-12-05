// POST /api/report — nhận báo cáo sai sót rồi gửi mail qua Gmail SMTP.
// Biến môi trường (Vercel → Settings → Environment Variables):
//   GMAIL_USER, GMAIL_APP_PASSWORD, REPORT_TO
const nodemailer = require("nodemailer");

const TYPES = { sai: "Biển báo này sai", cu: "Thông tin mức phạt đã cũ", khac: "Lỗi khác" };

module.exports = async (req, res) => {
  res.setHeader("Content-Type", "application/json");
  if (req.method !== "POST") { res.status(405).json({ ok: false, error: "method_not_allowed" }); return; }
  const { GMAIL_USER, GMAIL_APP_PASSWORD, REPORT_TO } = process.env;
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD || !REPORT_TO) {
    res.status(500).json({ ok: false, error: "missing_config" });
    return;
  }
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  body = body || {};
  const code = String(body.code || "").slice(0, 20);
  const type = TYPES[body.type] ? body.type : "khac";
  const detail = String(body.detail || "").slice(0, 2000);
  if (!code) { res.status(400).json({ ok: false, error: "missing_code" }); return; }
  const lines = [
    "Biển: " + code,
    "Loại lỗi: " + TYPES[type],
    "Mô tả: " + (detail || "(không có)"),
    "Link: https://tra-cuu-bien-bao-giao-thong.vercel.app/bien/" + code.replace(/[^A-Za-z0-9]/g, "") + "/"
  ];
  try {
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com", port: 465, secure: true,
      auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD.replace(/\s+/g, "") }
    });
    await transporter.sendMail({
      from: GMAIL_USER, to: REPORT_TO,
      subject: "Báo cáo sai sót biển " + code,
      text: lines.join("\n")
    });
    res.status(200).json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: "send_failed" });
  }
};
