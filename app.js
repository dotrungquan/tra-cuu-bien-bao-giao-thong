// Dữ liệu biển báo + mức phạt nằm ở data.json (sinh bởi build.py từ data/fines.json + data/images.json).
// Không sửa tay: cập nhật dữ liệu rồi chạy lại `python3 build.py`.
let SIGNS = [];
const GROUPS = [{"id": "cam", "short": "Cấm", "badge": "Biển báo cấm", "color": "#ef2b2b", "caption": "Hình tròn, viền đỏ, nền trắng (có biển nền xanh); biểu thị điều cấm. Mã DP là biển hết cấm."}, {"id": "canhbao", "short": "Cảnh báo", "badge": "Biển nguy hiểm và cảnh báo", "color": "#f5b301", "caption": "Phần lớn hình tam giác đều, viền đỏ, nền vàng; cảnh báo tình huống nguy hiểm có thể xảy ra."}, {"id": "hieulenh", "short": "Hiệu lệnh", "badge": "Biển hiệu lệnh", "color": "#1e88e5", "caption": "Phần lớn hình tròn, nền xanh lam, hình vẽ màu trắng; báo điều bắt buộc phải thi hành. Gồm cả biển mã R.E."}, {"id": "chidan", "short": "Chỉ dẫn", "badge": "Biển chỉ dẫn", "color": "#2196f3", "caption": "Hình vuông hoặc chữ nhật, nền xanh lam; chỉ dẫn hướng đi, địa điểm, những điều cần biết."}, {"id": "caotoc", "short": "Cao tốc", "badge": "Biển chỉ dẫn trên đường cao tốc", "color": "#34a853", "caption": "Nền xanh lá, chữ và hình màu trắng; chỉ dẫn lối vào, lối ra, khoảng cách, dịch vụ trên đường cao tốc."}, {"id": "bienphu", "short": "Biển phụ", "badge": "Biển phụ", "color": "#78909c", "caption": "Hình chữ nhật, đặt dưới biển chính để thuyết minh, bổ sung phạm vi, thời gian, loại xe…"}];
const REPORT_EMAIL = ""; /* TODO: Quân điền email nhận báo cáo (vd lienhe@...). Để trống = mailto mở ra chưa có người nhận. */

const $ = (s) => document.querySelector(s);
const grid = $("#grid"), searchInput = $("#search"), suggestBox = $("#suggest"),
      chipsBox = $("#chips"), resultCount = $("#resultCount"), emptyMsg = $("#empty"),
      backdrop = $("#backdrop"), modal = $("#modal"), modalBody = $("#modalBody"),
      reportBackdrop = $("#reportBackdrop"),
      fineList = $("#fineList"), groupCaption = $("#groupCaption");

let activeGroup = "all";
let activeTab = "signs";
let query = "";
let activeVeh = "all";

/* Biển yêu thích — lưu localStorage, khóa bienbao-fav (mảng mã biển). */
let favs = new Set();
try { favs = new Set(JSON.parse(localStorage.getItem("bienbao-fav") || "[]")); } catch (e) {}
function saveFavs() { try { localStorage.setItem("bienbao-fav", JSON.stringify([...favs])); } catch (e) {} }
function toggleFav(code) {
  if (favs.has(code)) { favs.delete(code); } else { favs.add(code); }
  saveFavs();
  renderChips();
  if (activeTab === "signs") renderGrid();
}

const norm = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const normCode = (s) => (s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function signImg(s, cls) {
  if (s.img) {
    const dims = (s.imgW && s.imgH) ? ' width="' + s.imgW + '" height="' + s.imgH + '"' : "";
    return '<img src="' + esc(s.img) + '" alt="Biển ' + esc(s.code) + " — " + esc(s.name) + '" loading="lazy" decoding="async"' + dims + ' class="' + (cls || "") + '">';
  }
  return '<div class="img-missing"><span class="m-code">' + esc(s.code) + '</span><span class="m-cap">Chưa có ảnh</span></div>';
}

function matchSign(s) {
  if (activeGroup === "fav") { if (!favs.has(s.code)) return false; }
  else if (activeGroup !== "all" && s.group !== activeGroup) return false;
  if (!query) return true;
  const q = norm(query), qc = normCode(query);
  return norm(s.name).includes(q) || norm(s.code).includes(q) ||
         (qc && normCode(s.code).includes(qc)) || norm(s.meaning).includes(q);
}

function renderChips() {
  const total = SIGNS.length;
  let html = '<button class="chip' + (activeGroup === "all" ? " active" : "") +
    '" data-group="all">Tất cả<span class="n">' + total + "</span></button>" +
    '<button class="chip' + (activeGroup === "fav" ? " active" : "") +
    '" data-group="fav" style="--cc:#e11d48">♥ Yêu thích<span class="n">' + favs.size + "</span></button>";
  for (const g of GROUPS) {
    const n = SIGNS.filter((s) => s.group === g.id).length;
    html += '<button class="chip' + (activeGroup === g.id ? " active" : "") +
      '" data-group="' + g.id + '" style="--cc:' + g.color + '">' + esc(g.short) + '<span class="n">' + n + "</span></button>";
  }
  chipsBox.innerHTML = html;
}

function captionInfo() {
  if (activeGroup !== "all") {
    const g = GROUPS.find((x) => x.id === activeGroup);
    return g ? {title: g.badge, color: g.color, text: g.caption} : null;
  }
  return null;
}

function renderCaption() {
  const c = captionInfo();
  if (!c || activeTab !== "signs") { groupCaption.hidden = true; groupCaption.innerHTML = ""; return; }
  const n = document.querySelectorAll("#grid .card").length;
  const onColor = c.color === "#f5b301" ? "#3f2d00" : "#fff";
  groupCaption.hidden = false;
  groupCaption.innerHTML =
    '<div class="gc-top" style="background:' + c.color + '"></div><div class="gc-body">' +
    '<div class="gc-head"><h2>' + esc(c.title) + '</h2><span class="gc-count" style="background:' + c.color + ";color:" + onColor + '">' + n + " biển</span></div>" +
    "<p>" + esc(c.text) + "</p></div>";
}

function renderGrid() {
  const list = SIGNS.filter(matchSign);
  grid.innerHTML = list.map((s) => {
    const g = GROUPS.find((x) => x.id === s.group);
    const hasFine = s.fines !== "none";
    const fav = favs.has(s.code);
    return '<article class="card" data-code="' + esc(s.code) + '" tabindex="0" role="button" aria-label="Biển ' + esc(s.code) + " " + esc(s.name) + '">' +
    '<button type="button" class="fav-btn' + (fav ? " on" : "") + '" data-fav="' + esc(s.code) + '" aria-label="' + (fav ? "Bỏ yêu thích biển " : "Lưu yêu thích biển ") + esc(s.code) + '" aria-pressed="' + (fav ? "true" : "false") + '">' + (fav ? "♥" : "♡") + "</button>" +
    (hasFine ? '<span class="fine-badge">Có mức phạt</span>' : "") +
    '<div class="card-img">' + signImg(s) + "</div>" +
    '<div class="card-code" style="color:' + esc(g.color) + '">' + esc(s.code) + "</div>" +
    '<div class="card-name">' + esc(s.name) + "</div></article>";
  }).join("");
  emptyMsg.hidden = list.length > 0;
  emptyMsg.textContent = activeGroup === "fav" && !list.length ? "Bạn chưa lưu biển yêu thích nào. Bấm ♡ trên thẻ biển để lưu lại." : "Không tìm thấy biển báo nào khớp với tìm kiếm của bạn.";
  resultCount.textContent = "Hiển thị " + list.length + " / " + SIGNS.length + " biển";
  renderCaption();
}

function fineEntries() {
  const out = [];
  for (const s of SIGNS) {
    if (s.fines === "none") continue;
    for (const f of s.fines) out.push({sign: s, fine: f});
  }
  return out;
}

function vehicleKey(label) {
  const l = label || "";
  if (/xe đạp|thô sơ/i.test(l)) return "bicycle";
  if (/xe máy/i.test(l)) return "motorbike";
  if (/đi bộ/i.test(l)) return "pedestrian";
  if (/ô tô/i.test(l)) return "car";
  return "other";
}
const VEH_FILTERS = [["all", "", "Tất cả"], ["car", "🚘", "Ô tô"], ["motorbike", "🛵", "Xe máy"], ["bicycle", "🚲", "Xe đạp"], ["pedestrian", "🚶‍♂️", "Người đi bộ"]];
function renderVehFilter() {
  const vf = $("#vehFilter");
  if (!vf) return;
  vf.innerHTML = VEH_FILTERS.map(([k, icon, label]) =>
    '<button type="button" data-veh="' + k + '"' + (activeVeh === k ? ' class="active"' : "") + ' aria-pressed="' + (activeVeh === k) + '">' + (icon ? '<span class="vi">' + icon + "</span>" : "") + label + "</button>"
  ).join("");
}

function renderFines() {
  const q = norm(query);
  const list = fineEntries().filter((e) => {
    if (activeVeh !== "all" && vehicleKey(e.fine.label) !== activeVeh) return false;
    if (!q) return true;
    const hay = norm(e.sign.code) + " " + norm(e.sign.name) + " " + norm(e.sign.behavior) + " " +
                norm(e.fine.label) + " " + norm(e.fine.amount);
    return hay.includes(q);
  });
  fineList.innerHTML = list.map((e) => {
    const points = e.fine.points ? '<span class="fine-item-points">Trừ ' + e.fine.points + " điểm GPLX</span>" : "";
    return '<button type="button" class="fine-item" data-code="' + esc(e.sign.code) + '">' +
      '<span class="fine-item-img">' + signImg(e.sign) + "</span>" +
      '<span class="fine-item-body"><span class="fine-item-code">' + esc(e.sign.code) + " · " + esc(e.sign.name) + "</span>" +
      '<span class="fine-item-behavior">' + esc(e.sign.behavior) + "</span>" +
      '<span class="fine-item-amount"><span class="vi">' + vehicleIcon(e.fine.label) + "</span>" + esc(e.fine.label) + ": " + esc(e.fine.amount) + "</span>" + points +
      '<span class="fine-item-cite">' + esc(e.fine.citation) + "</span></span></button>";
  }).join("");
  emptyMsg.hidden = list.length > 0;
  emptyMsg.textContent = "Không tìm thấy lỗi vi phạm nào khớp với tìm kiếm của bạn.";
  resultCount.textContent = "Hiển thị " + list.length + " / 361 mức phạt";
  renderCaption();
}

function setTab(tab) {
  activeTab = tab;
  document.querySelectorAll(".tab[data-tab]").forEach((t) => {
    const on = t.dataset.tab === tab;
    t.classList.toggle("active", on);
    t.setAttribute("aria-selected", on ? "true" : "false");
  });
  const signs = tab === "signs";
  chipsBox.style.display = signs ? "" : "none";
  grid.style.display = signs ? "" : "none";
  const vf = $("#vehFilter");
  if (vf) { vf.hidden = signs; if (!signs) renderVehFilter(); }
  fineList.hidden = signs;
  suggestBox.hidden = true;
  searchInput.placeholder = signs ? "Nhập mã biển (P.102), tên biển hoặc hành vi (vượt đèn đỏ, đi ngược chiều…)" :
    "Tìm lỗi vi phạm (vd quá tốc độ, vượt đèn đỏ)…";
  if (signs) { renderGrid(); } else { renderFines(); }
}

function renderSuggest() {
  const q = searchInput.value.trim();
  if (!q) { suggestBox.hidden = true; suggestBox.innerHTML = ""; return; }
  const qn = norm(q), qc = normCode(q);
  const hits = SIGNS.filter((s) =>
    norm(s.name).includes(qn) || norm(s.code).includes(qn) ||
    (qc && normCode(s.code).includes(qc))
  ).slice(0, 8);
  if (!hits.length) { suggestBox.hidden = true; suggestBox.innerHTML = ""; return; }
  suggestBox.innerHTML = hits.map((s) =>
    '<button type="button" data-code="' + esc(s.code) + '">' + signImg(s) +
    '<span class="s-code">' + esc(s.code) + '</span><span class="s-name">' + esc(s.name) + "</span></button>"
  ).join("");
  suggestBox.hidden = false;
}

const VEHICLE_ICONS = {
  car: "🚘",
  motorbike: "🛵",
  bicycle: "🚲",
  pedestrian: "🚶‍♂️"
};
function vehicleIcon(label) {
  const l = label || "";
  if (/xe đạp|thô sơ/i.test(l)) return VEHICLE_ICONS.bicycle;
  if (/xe máy/i.test(l)) return VEHICLE_ICONS.motorbike;
  if (/đi bộ/i.test(l)) return VEHICLE_ICONS.pedestrian;
  if (/ô tô/i.test(l)) return VEHICLE_ICONS.car;
  return "";
}

function fineRowsHtml(s) {
  if (s.fines === "none") {
    return '<div class="fine-none">' + esc(s.behavior) + "</div>";
  }
  // TODO: khi có dữ liệu Điều/Khoản/Điểm + ngày hiệu lực của từng mức phạt,
  // gắn link tới văn bản gốc vào .fine-cite và hiển thị ngày hiệu lực ở đây.
  const head = '<div class="fine-head"><span>Loại phương tiện</span><span>Mức phạt</span><span>Căn cứ</span></div>';
  const rows = s.fines.map((f) => {
    const icon = vehicleIcon(f.label);
    const points = f.points ? '<div class="fine-points">Trừ ' + f.points + " điểm GPLX</div>" : "";
    return '<div class="fine-row"><div class="fine-label">' + esc(f.label) +
      (icon ? '<span class="fine-icon">' + icon + "</span>" : "") + '</div>' +
      '<div class="fine-right"><div class="fine-amount">' + esc(f.amount) + points + '</div>' +
      '<div class="fine-cite">' + esc(f.citation) + "</div></div></div>";
  }).join("");
  return '<div class="fine-table">' + head + rows + "</div>";
}

/* Biển dễ nhầm: cùng nhóm + (cùng họ mã hoặc trùng từ khóa trong tên). */
function confusableSigns(s) {
  const fam = s.code.replace(/[^A-Za-z]/g, "") + s.code.replace(/[^0-9]/g, "").slice(0, 1);
  const words = norm(s.name).split(/[^a-z0-9]+/).filter((w) => w.length > 3);
  const scored = [];
  for (const o of SIGNS) {
    if (o.code === s.code) continue;
    let score = 0;
    if (o.group === s.group) score += 1;
    if ((o.code.replace(/[^A-Za-z]/g, "") + o.code.replace(/[^0-9]/g, "").slice(0, 1)) === fam) score += 2;
    const ow = norm(o.name).split(/[^a-z0-9]+/).filter((w) => w.length > 3);
    if (words.some((w) => ow.includes(w))) score += 2;
    if (score >= 3) scored.push({s: o, score});
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 3).map((x) => x.s);
}
function confusableHtml(s) {
  const list = confusableSigns(s);
  if (!list.length) return "";
  return '<div class="confusable"><div class="sec-label">Biển dễ nhầm</div><div class="confusable-links">' +
    list.map((o) => '<a href="#" data-code="' + esc(o.code) + '">' + esc(o.code) + " — " + esc(o.name) + "</a>").join("") + "</div></div>";
}

function signSlug(s) {
  if (s.img) { const base = s.img.split("/").pop(); return base.replace(/\.svg$/i, ""); }
  return s.code.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function signUrl(code) {
  const url = new URL(location.href);
  url.searchParams.set("bien", code);
  return url.toString();
}

function fallbackCopy(text, done) {
  const ta = document.createElement("textarea");
  ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select();
  try { document.execCommand("copy"); done(); } catch (e) {}
  document.body.removeChild(ta);
}

function copySignLink(code, btn) {
  const url = signUrl(code);
  const done = () => {
    btn.textContent = "Đã sao chép link";
    btn.classList.add("done");
    setTimeout(() => { btn.textContent = "Sao chép link biển này"; btn.classList.remove("done"); }, 2000);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(done).catch(() => fallbackCopy(url, done));
  } else fallbackCopy(url, done);
}

/* ---------- Nghe đọc: file MP3 thu sẵn giọng nam trầm ---------- */
let listenAudio = null;
let listenBtn = null;

function stopListening() {
  if (listenAudio) { listenAudio.pause(); listenAudio = null; }
  if (listenBtn) { listenBtn.innerHTML = "🔊 Nghe đọc"; listenBtn.classList.remove("speaking"); listenBtn = null; }
}

function toggleListen(s, btn) {
  if (listenBtn === btn && listenAudio) { stopListening(); return; }
  stopListening();
  if (!s.audio) { btn.style.display = "none"; return; }
  listenBtn = btn;
  btn.innerHTML = "⏹ Dừng";
  btn.classList.add("speaking");
  const a = new Audio(s.audio);
  listenAudio = a;
  a.onended = () => stopListening();
  a.onerror = () => stopListening();
  a.play().catch(() => stopListening());
}

function openSign(code) {
  stopListening();
  const s = SIGNS.find((x) => x.code === code);
  if (!s) return;
  const g = GROUPS.find((x) => x.id === s.group);
  modalBody.innerHTML =
    '<div class="modal-head"><div class="modal-img">' + signImg(s) + "</div>" +
    '<div class="modal-title"><span class="badge" style="background:' + g.color + '">' + esc(g.badge) + "</span>" +
    '<div class="modal-code" id="modalCode">' + esc(s.code) + "</div>" +
    '<div class="modal-name">' + esc(s.name) + "</div>" +
    '<button type="button" class="listen-btn" id="listenBtn">🔊 Nghe đọc</button></div></div>' +
    '<div class="sec-label">Ý nghĩa</div><div class="meaning">' + esc(s.meaning) + "</div>" +
    '<div class="sec-label">Mức phạt khi vi phạm</div>' +
    (s.fines === "none" ? "" : '<div class="behavior">' + esc(s.behavior) + "</div>") +
    fineRowsHtml(s) +
    confusableHtml(s) +
    '<div class="modal-share"><button type="button" class="share-btn primary" id="shareCopy">Sao chép link biển này</button>' +
    (navigator.share ? '<button type="button" class="share-btn" id="shareNative">Chia sẻ…</button>' : "") + "</div>" +
    '<button type="button" class="share-btn" id="favBtn">' + (favs.has(s.code) ? "♥ Đã lưu yêu thích" : "♡ Lưu yêu thích") + "</button>" +
    '<button type="button" class="report-btn" id="reportBtn">🚩 Báo cáo sai sót</button>' +
    '<div class="modal-divider"></div><div class="modal-cite">' + esc(s.citation) + "</div>" +
    '<p class="modal-static"><a href="bien/' + signSlug(s) + '/">Trang riêng của biển ' + esc(s.code) + "</a></p>";
  backdrop.hidden = false;
  document.body.style.overflow = "hidden";
  modal.scrollTop = 0;
  const url = new URL(location.href);
  url.searchParams.set("bien", code);
  history.replaceState(null, "", url);
  const copyBtn = $("#shareCopy");
  if (copyBtn) copyBtn.addEventListener("click", () => copySignLink(code, copyBtn));
  const nativeBtn = $("#shareNative");
  if (nativeBtn) nativeBtn.addEventListener("click", () => {
    navigator.share({title: "Biển " + s.code + " — " + s.name, text: "Biển " + s.code + " (" + s.name + ")", url: signUrl(code)}).catch(() => {});
  });
  const reportBtn = $("#reportBtn");
  if (reportBtn) reportBtn.addEventListener("click", () => openReport(s.code, s.name));
  const favBtn = $("#favBtn");
  if (favBtn) favBtn.addEventListener("click", () => {
    toggleFav(s.code);
    favBtn.textContent = favs.has(s.code) ? "♥ Đã lưu yêu thích" : "♡ Lưu yêu thích";
  });
  modalBody.querySelectorAll(".confusable-links a").forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    openSign(a.dataset.code);
  }));
  const listenBtn = $("#listenBtn");
  if (listenBtn) {
    if (!s.audio) { listenBtn.style.display = "none"; }
    else listenBtn.addEventListener("click", () => toggleListen(s, listenBtn));
  }
}

function openReport(code, name) {
  $("#reportCode").textContent = code;
  $("#reportName").textContent = name;
  $("#reportMailNote").hidden = true;
  $("#reportForm").reset();
  reportBackdrop.hidden = false;
}

function closeReport() {
  reportBackdrop.hidden = true;
}

function closeModal() {
  stopListening();
  backdrop.hidden = true;
  document.body.style.overflow = "";
  const url = new URL(location.href);
  url.searchParams.delete("bien");
  history.replaceState(null, "", url.pathname + url.search);
}

grid.addEventListener("click", (e) => {
  const fav = e.target.closest(".fav-btn");
  if (fav) { e.stopPropagation(); toggleFav(fav.dataset.fav); return; }
  const card = e.target.closest(".card");
  if (card) openSign(card.dataset.code);
});
grid.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    const card = e.target.closest(".card");
    if (card) { e.preventDefault(); openSign(card.dataset.code); }
  }
});
suggestBox.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-code]");
  if (b) { suggestBox.hidden = true; openSign(b.dataset.code); }
});
chipsBox.addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  activeGroup = chip.dataset.group;
  renderChips();
  renderGrid();
});
document.querySelectorAll(".tab[data-tab]").forEach((t) => t.addEventListener("click", () => setTab(t.dataset.tab)));
const vehFilterBox = $("#vehFilter");
if (vehFilterBox) vehFilterBox.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-veh]");
  if (!b) return;
  activeVeh = b.dataset.veh;
  renderVehFilter();
  renderFines();
});
fineList.addEventListener("click", (e) => {
  const item = e.target.closest(".fine-item");
  if (item) openSign(item.dataset.code);
});
searchInput.addEventListener("input", () => {
  query = searchInput.value.trim();
  if (activeTab === "signs") { renderGrid(); } else { renderFines(); }
  renderSuggest();
});
searchInput.addEventListener("focus", renderSuggest);
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { searchInput.value = ""; query = ""; if (activeTab === "signs") { renderGrid(); } else { renderFines(); } renderSuggest(); searchInput.blur(); }
});
document.addEventListener("click", (e) => {
  if (!e.target.closest(".search-wrap")) { suggestBox.hidden = true; }
});
$("#modalClose").addEventListener("click", closeModal);
backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeModal(); });
$("#reportClose").addEventListener("click", closeReport);
$("#reportCancel").addEventListener("click", closeReport);
reportBackdrop.addEventListener("click", (e) => { if (e.target === reportBackdrop) closeReport(); });
$("#reportForm").addEventListener("submit", (e) => {
  e.preventDefault();
  /* Chưa có backend: mở ứng dụng email của người dùng với nội dung báo cáo
     đã điền sẵn. TODO: Quân cho email nhận báo cáo để điền vào REPORT_EMAIL
     trong build.py (hiện để trống nên mailto mở ra chưa có người nhận). */
  const type = (document.querySelector('input[name="reportType"]:checked') || {}).value || "khac";
  const typeLabel = {sai: "Biển báo này sai", cu: "Thông tin mức phạt đã cũ", khac: "Lỗi khác"}[type] || "Lỗi khác";
  const detail = $("#reportDetail").value.trim();
  const code = $("#reportCode").textContent;
  const subject = encodeURIComponent("Báo cáo sai sót biển " + code);
  const body = encodeURIComponent(
    "Biển: " + code + " — " + $("#reportName").textContent + "\n" +
    "Loại lỗi: " + typeLabel + "\n" +
    "Mô tả: " + (detail || "(không có)") + "\n" +
    "Link: " + location.origin + "/bien/" + code.replace(/[^A-Za-z0-9]/g, "") + "/\n"
  );
  const to = (typeof REPORT_EMAIL !== "undefined" && REPORT_EMAIL) ? REPORT_EMAIL : "";
  window.location.href = "mailto:" + to + "?subject=" + subject + "&body=" + body;
  $("#reportMailNote").hidden = false;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !reportBackdrop.hidden) { closeReport(); return; }
  if (e.key === "Escape" && !backdrop.hidden) closeModal();
});

/* ---------- Chế độ tối ---------- */
const themeBtn = $("#themeToggle");
function setTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  try { localStorage.setItem("bienbao-theme", t); } catch (e) {}
  const mc = document.querySelector('meta[name="theme-color"]');
  if (mc) mc.setAttribute("content", t === "dark" ? "#0b1220" : "#0a1f33");
  if (themeBtn) {
    themeBtn.textContent = t === "dark" ? "☀️" : "🌙";
    themeBtn.setAttribute("aria-label", t === "dark" ? "Chế độ sáng" : "Chế độ tối");
  }
}
if (themeBtn) {
  themeBtn.textContent = document.documentElement.getAttribute("data-theme") === "dark" ? "☀️" : "🌙";
  themeBtn.addEventListener("click", () => {
    setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });
}

/* ---------- Service worker (dùng offline sau lần mở đầu tiên) ---------- */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

/* ---------- Nạp dữ liệu rồi mới vẽ giao diện ---------- */
function boot() {
  renderChips();
  renderGrid();
  const params = new URLSearchParams(location.search);
  const q = params.get("q");
  if (q) { searchInput.value = q; query = q.trim(); renderGrid(); }
  const code = params.get("bien");
  if (code) openSign(code);
}
fetch("data.json").then((r) => {
  if (!r.ok) throw new Error("data.json " + r.status);
  return r.json();
}).then((data) => {
  SIGNS = data;
  boot();
}).catch(() => {
  grid.innerHTML = "";
  emptyMsg.hidden = false;
  emptyMsg.textContent = "Không tải được dữ liệu biển báo. Kiểm tra mạng rồi tải lại trang.";
});
