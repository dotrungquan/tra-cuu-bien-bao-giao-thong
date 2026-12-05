// POST /api/report — nhận báo cáo sai sót rồi gửi mail qua Gmail SMTP.
// Biến môi trường (Vercel → Settings → Environment Variables):
//   GMAIL_USER, GMAIL_APP_PASSWORD, REPORT_TO
const nodemailer = require("nodemailer");

const TYPES = {
  sai: { label: "Biển báo này sai", color: "#dc2626" },
  cu: { label: "Thông tin mức phạt đã cũ", color: "#b45309" },
  khac: { label: "Lỗi khác", color: "#475569" }
};
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const nl2br = (s) => esc(s).replace(/\n/g, "<br>");

function mailHtml(o) {
  const t = TYPES[o.type] || TYPES.khac;
  const img = o.imgUrl ? '<div style="text-align:center;margin:0 0 16px;"><img src="' + o.imgUrl + '" alt="Biển ' + esc(o.code) + '" width="120" style="max-width:140px;height:auto;border:1px solid #e2e8f0;border-radius:10px;padding:8px;background:#ffffff;"></div>' : "";
  return '<div style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;">' +
  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;"><tr><td align="center" style="padding:24px 12px;">' +
  '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;">' +
  '<tr><td style="background:#0a1f33;padding:20px 24px;border-bottom:4px solid #f5b301;">' +
  '<div style="color:#f5b301;font-size:11px;font-weight:bold;letter-spacing:2px;">TRA CỨU BIỂN BÁO GIAO THÔNG</div>' +
  '<div style="color:#ffffff;font-size:20px;font-weight:bold;margin-top:6px;">Báo cáo sai sót biển báo</div>' +
  '</td></tr>' +
  '<tr><td style="padding:24px;">' + img +
  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' +
  '<tr><td style="color:#64748b;font-size:13px;padding:6px 0;width:90px;vertical-align:top;">Biển</td><td style="font-size:15px;padding:6px 0;"><span style="color:#dc2626;font-weight:bold;font-size:18px;">' + esc(o.code) + '</span>' + (o.name ? ' <span style="color:#0f172a;">— ' + esc(o.name) + '</span>' : '') + '</td></tr>' +
  '<tr><td style="color:#64748b;font-size:13px;padding:6px 0;vertical-align:top;">Loại lỗi</td><td style="font-size:15px;padding:6px 0;"><span style="display:inline-block;background:' + t.color + ';color:#ffffff;font-size:13px;font-weight:bold;padding:4px 12px;border-radius:999px;">' + t.label + '</span></td></tr>' +
  '</table>' +
  '<div style="color:#64748b;font-size:13px;margin:14px 0 6px;">Mô tả chi tiết</div>' +
  '<div style="background:#f8fafc;border-left:3px solid #0a1f33;border-radius:0 8px 8px 0;padding:12px 14px;font-size:15px;line-height:1.6;color:#0f172a;">' + (o.detail ? nl2br(o.detail) : '<i style="color:#94a3b8;">(không có mô tả)</i>') + '</div>' +
  '<div style="text-align:center;margin:22px 0 4px;"><a href="' + o.signUrl + '" style="display:inline-block;background:#0a1f33;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none;padding:12px 28px;border-radius:999px;">Xem biển ' + esc(o.code) + ' →</a></div>' +
  '</td></tr>' +
  '<tr><td style="background:#f8fafc;padding:14px 24px;border-top:1px solid #e2e8f0;color:#94a3b8;font-size:12px;text-align:center;">Email tự động từ website Tra cứu biển báo giao thông — vui lòng không trả lời trực tiếp.</td></tr>' +
  '</table></td></tr></table></div>';
}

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
  const name = String(body.name || "").slice(0, 200);
  const img = String(body.img || "");
  if (!code) { res.status(400).json({ ok: false, error: "missing_code" }); return; }
  const signUrl = "https://tra-cuu-bien-bao-giao-thong.vercel.app/bien/" + code.replace(/[^A-Za-z0-9]/g, "") + "/";
  const imgUrl = img.startsWith("https://tra-cuu-bien-bao-giao-thong.vercel.app/assets/signs/") ? img : "";
  const text = "Biển: " + code + (name ? " — " + name : "") + "\nLoại lỗi: " + TYPES[type].label + "\nMô tả: " + (detail || "(không có)") + "\nLink: " + signUrl;
  const html = mailHtml({ code: code, name: name, type: type, detail: detail, signUrl: signUrl, imgUrl: imgUrl });
  try {
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com", port: 465, secure: true,
      auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD.replace(/\s+/g, "") }
    });
    await transporter.sendMail({
      from: GMAIL_USER, to: REPORT_TO,
      subject: "Báo cáo sai sót biển " + code,
      text: text, html: html
    });
    res.status(200).json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: "send_failed" });
  }
};
