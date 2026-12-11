/* Nivaas Realty - listings, filters, shortlist, EMI and visit-booking logic. */
const LOCS = ["Baner", "Balewadi", "Wakad", "Hinjewadi", "Aundh", "Kothrud"];
const L = (id, t, loc, type, mode, bhk, price, area, tags, desc, hue) => ({ id, t, loc, type, mode, bhk, price, area, tags, desc, hue });
const LISTINGS = [
  L(1, "Sky-facing 3 BHK", "Baner", "Apartment", "buy", 3, 13500000, 1380, ["Ready to move", "2 parking", "Clubhouse"], "Corner flat on the 14th floor with two balconies and a modular kitchen. Ten minutes from Baner High Street.", 190),
  L(2, "Compact 2 BHK near High Street", "Balewadi", "Apartment", "buy", 2, 9800000, 960, ["Ready to move", "Gym", "Lift"], "Well-planned 2 BHK in a gated society, walkable to shops and the Balewadi sports complex.", 25),
  L(3, "Garden-view 2 BHK", "Wakad", "Apartment", "buy", 2, 8200000, 905, ["Under 3 years old", "Garden", "Power backup"], "Quiet east-facing home overlooking the society garden, close to the Wakad-Hinjewadi bridge.", 140),
  L(4, "Row villa with terrace", "Aundh", "Villa", "buy", 4, 34000000, 2650, ["3 floors", "Private terrace", "2 parking"], "Four-bedroom row villa in a low-density lane with a private terrace and a small front garden.", 260),
  L(5, "Starter 1 BHK", "Hinjewadi", "Apartment", "buy", 1, 5200000, 610, ["Near IT park", "Ready to move"], "Efficient 1 BHK for first-time buyers, 1.5 km from Hinjewadi Phase 1.", 205),
  L(6, "NA plot, 1,800 sq ft", "Hinjewadi", "Plot", "buy", 0, 12000000, 1800, ["Clear title", "East-facing"], "Non-agricultural plot in a plotted layout with tar roads and water connection.", 50),
  L(7, "Furnished 2 BHK", "Baner", "Apartment", "rent", 2, 38000, 1010, ["Furnished", "Pets allowed", "Parking"], "Fully furnished 2 BHK with AC in both bedrooms. Eleven-month lease with a two-month deposit.", 175),
  L(8, "Semi-furnished 1 BHK", "Wakad", "Apartment", "rent", 1, 18000, 590, ["Semi-furnished", "Near bus stop"], "Bright 1 BHK with wardrobes and a modular kitchen, five minutes from Wakad chowk.", 120),
  L(9, "Spacious 3 BHK", "Kothrud", "Apartment", "rent", 3, 55000, 1450, ["Unfurnished", "2 parking", "Lift"], "Large family flat in a mature society near Karve Road and good schools.", 300),
  L(10, "Office, 650 sq ft", "Baner", "Office", "rent", 0, 42000, 650, ["Plug and play", "Power backup"], "Ready office on a main road with a reception, pantry and eight workstations.", 215),
  L(11, "Renovated 3 BHK", "Kothrud", "Apartment", "buy", 3, 16800000, 1320, ["Renovated", "Ready to move", "Lift"], "Recently renovated flat in a 12-year-old society with a large living room and a study nook.", 10),
  L(12, "Family 2 BHK", "Hinjewadi", "Apartment", "rent", 2, 28000, 940, ["Semi-furnished", "Gym", "Pool"], "Two-bedroom flat in a gated township with a pool and a children's play area.", 160)
];
const BUDGETS = { buy: [[0, "Any"], [6000000, "Up to ₹60 L"], [10000000, "Up to ₹1 Cr"], [20000000, "Up to ₹2 Cr"], [50000000, "Up to ₹5 Cr"]],
                  rent: [[0, "Any"], [20000, "Up to ₹20,000"], [40000, "Up to ₹40,000"], [60000, "Up to ₹60,000"], [100000, "Up to ₹1,00,000"]] };
const $ = (id) => document.getElementById(id);
const state = { mode: "buy", loc: "", type: "", bhk: "", budget: "", q: "", sort: "rel", saved: false };

/* storage that never throws */
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }
};
const saved = new Set(store.get("nr_saved", []));

function inr(n) {
  if (n >= 1e7) return "₹" + (n / 1e7).toFixed(2).replace(/\.?0+$/, "") + " Cr";
  if (n >= 1e5) return "₹" + Math.round(n / 1e5) + " L";
  return "₹" + n.toLocaleString("en-IN");
}
const priceText = (p) => inr(p.price) + (p.mode === "rent" ? " / month" : "");
const bhkText = (p) => (p.bhk ? p.bhk + " BHK" : p.type);

function art(p) {
  let b = "";
  for (let i = 0; i < 5; i++) {
    const w = 34 + ((p.id * 7 + i * 13) % 22), h = 50 + ((p.id * 11 + i * 17) % 70);
    b += `<rect x="${10 + i * 40}" y="${146 - h}" width="${w}" height="${h}" fill="hsl(${p.hue} 30% ${22 + i * 5}%)"/>`;
    for (let y = 146 - h + 8; y < 138; y += 14) b += `<rect x="${16 + i * 40}" y="${y}" width="6" height="7" fill="hsl(${p.hue} 60% 85%)"/>`;
  }
  return `<svg viewBox="0 0 220 150" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Illustration of a ${p.type.toLowerCase()} in ${p.loc}"><rect width="220" height="150" fill="hsl(${p.hue} 45% 88%)"/>${b}<rect y="146" width="220" height="4" fill="hsl(${p.hue} 30% 18%)"/></svg>`;
}

function filtered() {
  const s = state, q = s.q.trim().toLowerCase();
  const r = LISTINGS.filter((p) => p.mode === s.mode && (!s.loc || p.loc === s.loc) && (!s.type || p.type === s.type) &&
    (!s.bhk || (s.bhk === "4" ? p.bhk >= 4 : p.bhk === +s.bhk)) && (!+s.budget || p.price <= +s.budget) &&
    (!q || (p.t + " " + p.loc + " " + p.type).toLowerCase().includes(q)) && (!s.saved || saved.has(p.id)));
  if (s.sort === "lo") r.sort((a, b) => a.price - b.price);
  if (s.sort === "hi") r.sort((a, b) => b.price - a.price);
  return r;
}

function render() {
  const r = filtered();
  $("grid").innerHTML = r.map((p) => `<article class="card">${art(p)}<div class="body">
    <span class="price">${priceText(p)}</span><h3>${p.t}</h3>
    <p class="meta">${p.loc} · ${bhkText(p)} · ${p.area.toLocaleString("en-IN")} sq ft</p>
    <div class="actions"><button class="btn ghost" data-view="${p.id}" aria-label="View details of ${p.t}">Details</button>
    <button class="save" data-save="${p.id}" aria-pressed="${saved.has(p.id)}" aria-label="Save ${p.t}">${saved.has(p.id) ? "Saved" : "Save"}</button></div></div></article>`).join("");
  $("empty").hidden = r.length > 0;
  $("count").textContent = r.length + (r.length === 1 ? " home found" : " homes found");
  $("savedN").textContent = saved.size;
}

function fillBudget() {
  $("fBudget").innerHTML = BUDGETS[state.mode].map(([v, l]) => `<option value="${v || ""}">${l}</option>`).join("");
  state.budget = "";
}
function setMode(m) {
  state.mode = m;
  document.querySelectorAll("[data-mode]").forEach((b) => { const on = b.dataset.mode === m; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
  fillBudget();
}

function openDetails(id) {
  const p = LISTINGS.find((x) => x.id === id);
  $("dBody").innerHTML = `${art(p)}<div class="in"><h2 id="dTitle">${p.t}</h2><p class="price">${priceText(p)}</p>
    <p class="meta">${p.loc}, Pune · ${bhkText(p)} · ${p.area.toLocaleString("en-IN")} sq ft</p><p>${p.desc}</p>
    <ul class="tags">${p.tags.map((t) => `<li>${t}</li>`).join("")}</ul>
    <div class="actions"><button class="btn" data-book="${p.id}">Book a site visit</button><button class="btn ghost" data-close>Close</button></div></div>`;
  $("dlg").showModal();
}

/* EMI */
function emi() {
  const P = +$("eP").value, R = +$("eR").value, N = +$("eN").value, err = $("emiErr");
  if (!(P >= 100000) || !(R > 0 && R <= 20) || !(N >= 1 && N <= 30)) {
    err.textContent = "Enter a loan of at least ₹1,00,000, a rate between 0 and 20 percent, and a tenure of 1 to 30 years.";
    ["emiOut", "emiInt", "emiTot"].forEach((i) => ($(i).textContent = "-"));
    return null;
  }
  err.textContent = "";
  const r = R / 1200, n = N * 12, e = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  $("emiOut").textContent = "₹" + Math.round(e).toLocaleString("en-IN");
  $("emiInt").textContent = "₹" + Math.round(e * n - P).toLocaleString("en-IN");
  $("emiTot").textContent = "₹" + Math.round(e * n).toLocaleString("en-IN");
  return e;
}

/* Visit form */
const PHONE_RE = /^[6-9]\d{9}$/, EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const todayISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
function validateVisit(v) {
  const e = {};
  if (v.name.trim().length < 2) e.name = "Enter your full name.";
  if (!PHONE_RE.test(v.phone.trim())) e.phone = "Enter a valid 10-digit mobile number starting with 6, 7, 8 or 9.";
  if (!EMAIL_RE.test(v.email.trim())) e.email = "Enter a valid email address, like name@example.com.";
  if (!v.date) e.date = "Choose a visit date.";
  else if (v.date < todayISO()) e.date = "Choose today or a later date.";
  return e;
}
const makeRef = () => "NR-" + todayISO().replace(/-/g, "") + "-" + (Math.floor(Math.random() * 9000) + 1000);

function submitVisit(ev) {
  ev.preventDefault();
  const v = { name: $("cName").value, phone: $("cPhone").value, email: $("cEmail").value, date: $("cDate").value };
  const errs = validateVisit(v);
  [["name", "cName", "eName"], ["phone", "cPhone", "ePhone"], ["email", "cEmail", "eEmail"], ["date", "cDate", "eDate"]].forEach(([k, i, e]) => {
    $(e).textContent = errs[k] || ""; $(i).setAttribute("aria-invalid", !!errs[k]);
  });
  const first = Object.keys(errs)[0];
  if (first) { $({ name: "cName", phone: "cPhone", email: "cEmail", date: "cDate" }[first]).focus(); return false; }
  const ref = makeRef();
  const rec = { ref, prop: $("cProp").value, name: v.name.trim(), phone: v.phone.trim(), email: v.email.trim(), date: v.date, msg: $("cMsg").value.trim(), at: new Date().toISOString() };
  store.set("nr_visits", [...store.get("nr_visits", []), rec]);
  const c = $("confirm");
  c.textContent = "";
  const s = document.createElement("strong"); s.textContent = "Request received. Reference " + ref;
  const p = document.createElement("p"); p.textContent = `Thank you, ${rec.name}. We will call you on ${rec.phone} to confirm your visit on ${rec.date}. This is a request, not a confirmed slot.`;
  c.append(s, p); c.hidden = false; c.focus();
  $("visitForm").reset(); fillProps();
  return true;
}
function fillProps(sel) {
  $("cProp").innerHTML = '<option value="">General enquiry</option>' + LISTINGS.map((p) => `<option value="${p.t} (${p.loc})">${p.t}, ${p.loc}</option>`).join("");
  if (sel) $("cProp").value = sel;
}

function init() {
  const opts = LOCS.map((l) => `<option>${l}</option>`).join("");
  $("hLoc").insertAdjacentHTML("beforeend", opts); $("fLoc").insertAdjacentHTML("beforeend", opts);
  fillBudget(); fillProps(); $("cDate").min = todayISO(); emi(); render();

  document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => { setMode(b.dataset.mode); render(); }));
  [["fLoc", "loc"], ["fType", "type"], ["fBhk", "bhk"], ["fBudget", "budget"], ["fSort", "sort"]].forEach(([i, k]) => $(i).addEventListener("change", (e) => { state[k] = e.target.value; render(); }));
  $("fQ").addEventListener("input", (e) => { state.q = e.target.value; render(); });
  $("fSaved").addEventListener("change", (e) => { state.saved = e.target.checked; render(); });
  $("reset").addEventListener("click", () => {
    Object.assign(state, { loc: "", type: "", bhk: "", q: "", sort: "rel", saved: false });
    ["fLoc", "fType", "fBhk", "fSort", "fQ"].forEach((i) => ($(i).value = i === "fSort" ? "rel" : ""));
    $("fSaved").checked = false; fillBudget(); render();
  });
  $("heroSearch").addEventListener("submit", (e) => {
    e.preventDefault();
    const m = document.querySelector('input[name="hmode"]:checked').value;
    setMode(m); state.loc = $("hLoc").value; state.bhk = $("hBhk").value;
    $("fLoc").value = state.loc; $("fBhk").value = state.bhk; render();
    $("properties").scrollIntoView();
  });
  $("grid").addEventListener("click", (e) => {
    const v = e.target.closest("[data-view]"), s = e.target.closest("[data-save]");
    if (v) openDetails(+v.dataset.view);
    if (s) { const id = +s.dataset.save; saved.has(id) ? saved.delete(id) : saved.add(id); store.set("nr_saved", [...saved]); render(); }
  });
  $("dlg").addEventListener("click", (e) => {
    if (e.target.matches("[data-close]") || e.target === $("dlg")) $("dlg").close();
    const b = e.target.closest("[data-book]");
    if (b) { const p = LISTINGS.find((x) => x.id === +b.dataset.book); fillProps(`${p.t} (${p.loc})`); $("dlg").close(); $("contact").scrollIntoView(); $("cName").focus(); }
  });
  ["eP", "eR", "eN"].forEach((i) => $(i).addEventListener("input", emi));
  $("visitForm").addEventListener("submit", submitVisit);
  const nav = $("nav"), btn = $("menuBtn");
  btn.addEventListener("click", () => { const o = nav.classList.toggle("open"); btn.setAttribute("aria-expanded", o); });
  nav.addEventListener("click", (e) => { if (e.target.tagName === "A") { nav.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); } });
}
if (typeof document !== "undefined" && document.getElementById("grid")) init();
if (typeof module !== "undefined") module.exports = { inr, validateVisit, emi, filtered, state, LISTINGS };
