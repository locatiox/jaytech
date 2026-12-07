// Nerika Beauty & Hair — storefront. Products load from Supabase (see config.js).
const whatsappNumber = "254183158699";
const MAX_QTY = 20, BAG_KEY = "nerika-bag-v1";
let PRODUCTS = [];
let cart = [];                       // [{ id, quantity }]
const state = { filter: "All", query: "", sort: "newest" };
const $ = id => document.getElementById(id);
const money = n => `KSh ${Number(n).toLocaleString("en-KE")}`;
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));
const getP = id => PRODUCTS.find(p => String(p.id) === String(id));
function sendWhatsApp(msg){ window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer"); }

/* ---------- Image helper ---------- */
const imgOrMark = (p, cls="") => p.image
  ? `<img class="${cls}" src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'img-fallback',textContent:'N.'}))">`
  : `<div class="img-fallback">N.</div>`;

/* ---------- Catalogue ---------- */
function visibleProducts(){
  const q = state.query.trim().toLowerCase();
  let items = PRODUCTS.filter(p => (state.filter === "All" || String(p.category || "").trim().toLowerCase() === state.filter.trim().toLowerCase()) &&
    (!q || `${p.name} ${p.category} ${p.description}`.toLowerCase().includes(q)));
  if (state.sort === "price-asc") items.sort((a,b) => a.price - b.price);
  else if (state.sort === "price-desc") items.sort((a,b) => b.price - a.price);
  else if (state.sort === "name") items.sort((a,b) => a.name.localeCompare(b.name));
  return items;
}
function renderProducts(){
  const grid = $("product-grid"), items = visibleProducts(), count = $("result-count");
  if (!items.length){
    count.textContent = "";
    const searching = state.query.trim() || (PRODUCTS.length && state.filter !== "All");
    grid.innerHTML = `<div class="product-placeholder"><div class="placeholder-mark">N.</div><h3>${searching ? "No matches found" : "Your next favourite belongs here."}</h3><p>${searching ? "Try a different search or browse all products." : "We're preparing the Nerika catalogue. Product photos and prices will appear here soon."}</p>${searching ? '<button class="outline-button" id="clear-filters">CLEAR SEARCH</button>' : ""}</div>`;
    const c = $("clear-filters"); if (c) c.onclick = () => { state.query = ""; state.filter = "All"; $("search-input").value = ""; syncFilters(); renderProducts(); };
    return;
  }
  count.textContent = `${items.length} product${items.length === 1 ? "" : "s"}`;
  grid.innerHTML = items.map(p => `<article class="product-card">
    <button class="product-media" data-view="${esc(p.id)}" aria-label="View details for ${esc(p.name)}">${imgOrMark(p)}<span class="quick-view">VIEW DETAILS</span></button>
    <div class="product-info"><span class="product-category">${esc(p.category)}</span><h3><button class="link-btn" data-view="${esc(p.id)}">${esc(p.name)}</button></h3>
    <p class="product-desc">${esc(p.description)}</p><p class="product-price">${money(p.price)}</p>
    <button class="add-button" data-add="${esc(p.id)}">ADD TO BAG +</button></div></article>`).join("");
}
$("product-grid").addEventListener("click", e => {
  const add = e.target.closest("[data-add]"), view = e.target.closest("[data-view]");
  if (add) addToCart(add.dataset.add, 1);
  else if (view) openProduct(view.dataset.view);
});
function syncFilters(){ document.querySelectorAll(".filter-btn").forEach(b => b.classList.toggle("active", b.dataset.filter === state.filter)); }
function bindCategoryFilters(){
  const wrap = $("category-filters");
  if (!wrap) return;
  const standard = ["Braids", "Wigs", "Hair Products", "Perfumes", "Beauty Products", "Accessories"];
  const existing = PRODUCTS.map(p => String(p.category || "").trim()).filter(Boolean);
  const categories = [...standard, ...existing.filter(c => !standard.some(s => s.toLowerCase() === c.toLowerCase()))];
  const current = state.filter;
  wrap.innerHTML = `<button class="filter-btn${current === "All" ? " active" : ""}" data-filter="All" type="button">All</button>` +
    categories.map(c => `<button class="filter-btn${current.toLowerCase() === c.toLowerCase() ? " active" : ""}" data-filter="${esc(c)}" type="button">${esc(c)}</button>`).join("");
  wrap.querySelectorAll(".filter-btn").forEach(b => b.addEventListener("click", () => { state.filter = b.dataset.filter; syncFilters(); renderProducts(); }));
}
bindCategoryFilters();
document.querySelectorAll(".order-link").forEach(a => a.addEventListener("click", () => { state.filter = a.dataset.category; syncFilters(); renderProducts(); }));
$("search-input").addEventListener("input", e => { state.query = e.target.value; renderProducts(); });
$("sort-select").addEventListener("change", e => { state.sort = e.target.value; renderProducts(); });

/* ---------- Product details ---------- */
let modalQty = 1, lastFocus = null;
function openProduct(id){
  const p = getP(id); if (!p) return; modalQty = 1; lastFocus = document.activeElement;
  $("modal-body").innerHTML = `<div class="modal-media">${imgOrMark(p)}</div><div class="modal-info"><span class="product-category">${esc(p.category)}</span><h2 id="modal-name">${esc(p.name)}</h2><p class="modal-price">${money(p.price)}</p><p class="modal-desc">${esc(p.description) || "Ask us for more details about this product."}</p>
    <div class="modal-buy"><div class="quantity-controls big"><button id="m-minus" aria-label="Decrease quantity">−</button><span id="m-qty">1</span><button id="m-plus" aria-label="Increase quantity">+</button></div><button class="gold-button" id="m-add">ADD TO BAG +</button></div>
    <button class="text-link as-btn" id="m-ask">ASK ABOUT THIS ON WHATSAPP ↗</button><p class="fine-print">Availability and final price confirmed by the store.</p></div>`;
  const setQ = d => { modalQty = Math.min(MAX_QTY, Math.max(1, modalQty + d)); $("m-qty").textContent = modalQty; };
  $("m-minus").onclick = () => setQ(-1); $("m-plus").onclick = () => setQ(1);
  $("m-add").onclick = () => { closeModal(false); addToCart(p.id, modalQty); };
  $("m-ask").onclick = () => sendWhatsApp(`Hello Nerika Beauty & Hair! I'd like to ask about: ${p.name} (${money(p.price)}). Is it available?`);
  $("product-modal").classList.add("open"); $("modal-backdrop").classList.add("open"); $("product-modal").setAttribute("aria-hidden","false");
  document.body.classList.add("lock"); $("modal-close").focus();
}
function closeModal(restore = true){
  $("product-modal").classList.remove("open"); $("modal-backdrop").classList.remove("open"); $("product-modal").setAttribute("aria-hidden","true");
  if (!$("cart-drawer").classList.contains("open")) document.body.classList.remove("lock");
  if (restore && lastFocus) lastFocus.focus();
}
$("modal-close").addEventListener("click", () => closeModal()); $("modal-backdrop").addEventListener("click", () => closeModal());

/* ---------- Bag ---------- */
function saveCart(){ try { localStorage.setItem(BAG_KEY, JSON.stringify(cart)); } catch(e){} }
function loadSavedCart(){ try { const s = JSON.parse(localStorage.getItem(BAG_KEY) || "[]"); return Array.isArray(s) ? s : []; } catch(e){ return []; } }
function addToCart(id, qty = 1){
  const p = getP(id); if (!p) return;
  const line = cart.find(x => String(x.id) === String(id));
  if (line) line.quantity = Math.min(MAX_QTY, line.quantity + qty); else cart.push({ id: p.id, quantity: Math.min(MAX_QTY, qty) });
  renderCart(); openCart();
}
function updateQuantity(id, delta){
  const line = cart.find(x => String(x.id) === String(id)); if (!line) return;
  line.quantity = Math.min(MAX_QTY, line.quantity + delta);
  if (line.quantity <= 0) cart.splice(cart.indexOf(line), 1);
  renderCart();
}
function removeFromCart(id){ cart = cart.filter(x => String(x.id) !== String(id)); renderCart(); }
function cartDetails(){ return cart.map(l => ({ p: getP(l.id), q: l.quantity })).filter(x => x.p); }
function renderCart(){
  const lines = cartDetails(), qty = lines.reduce((s,x) => s + x.q, 0), total = lines.reduce((s,x) => s + x.p.price * x.q, 0);
  $("cart-count").textContent = qty; $("cart-total").textContent = money(total); $("sum-subtotal").textContent = money(total);
  $("sum-items").textContent = `${qty} item${qty === 1 ? "" : "s"}`; $("checkout-button").disabled = !lines.length;
  $("cart-items").innerHTML = !lines.length
    ? '<div class="empty-cart"><div class="placeholder-mark">N.</div><p>Your bag is currently empty.</p><a href="#shop" class="outline-button" id="empty-shop">BROWSE THE SHOP</a></div>'
    : lines.map(({p,q}) => `<div class="cart-line"><div class="cart-thumb">${imgOrMark(p)}</div><div class="cart-line-main"><h3>${esc(p.name)}</h3><p>${money(p.price)} each</p>
      <div class="quantity-controls"><button data-id="${esc(p.id)}" data-delta="-1" aria-label="Decrease quantity of ${esc(p.name)}">−</button><span>${q}</span><button data-id="${esc(p.id)}" data-delta="1" aria-label="Increase quantity of ${esc(p.name)}">+</button></div>
      <button class="remove-btn" data-remove="${esc(p.id)}">Remove</button></div><span class="cart-line-price">${money(p.price * q)}</span></div>`).join("");
  saveCart();
}
$("cart-items").addEventListener("click", e => {
  const b = e.target.closest("button"), s = e.target.closest("#empty-shop");
  if (s) closeCart();
  else if (b && b.dataset.remove) removeFromCart(b.dataset.remove);
  else if (b && b.dataset.id) updateQuantity(b.dataset.id, Number(b.dataset.delta));
});
function openCart(){ lastFocus = document.activeElement; $("cart-drawer").classList.add("open"); $("cart-backdrop").classList.add("open"); $("cart-drawer").setAttribute("aria-hidden","false"); document.body.classList.add("lock"); $("close-cart").focus(); }
function closeCart(){ $("cart-drawer").classList.remove("open"); $("cart-backdrop").classList.remove("open"); $("cart-drawer").setAttribute("aria-hidden","true"); if (!$("product-modal").classList.contains("open")) document.body.classList.remove("lock"); }
$("open-cart").addEventListener("click", openCart); $("close-cart").addEventListener("click", closeCart); $("cart-backdrop").addEventListener("click", closeCart);
document.addEventListener("keydown", e => { if (e.key === "Escape"){ closeModal(); closeCart(); } });

/* ---------- Secure customer checkout: store pickup + WhatsApp order notification ---------- */
$("checkout-button").addEventListener("click", async () => {
  const lines = cartDetails(); if (!lines.length) return;
  const name = $("cust-name").value.trim(), phone = $("cust-phone").value.trim(), note = $("cust-note").value.trim();
  const status = $("checkout-status"), button = $("checkout-button");
  if (name.length < 2 || phone.replace(/\D/g, "").length < 8) { status.textContent = "Please enter your full name and a valid phone number."; status.className = "checkout-status is-error"; return; }

  // Open a tab directly from the click so popup blockers are less likely to block WhatsApp
  // after the asynchronous Supabase order has been saved.
  const whatsappTab = window.open("about:blank", "_blank");
  button.disabled = true; button.textContent = "PLACING ORDER…"; status.textContent = "Securely submitting your order…"; status.className = "checkout-status";
  try {
    const { data: { user }, error: userError } = await window.nerikaSupabase.auth.getUser();
    if (userError || !user) throw new Error("Please sign in again before placing your order.");
    const items = lines.map(({p,q}) => ({ product_id:p.id, quantity:q }));
    const { data, error } = await window.nerikaSupabase.rpc("create_customer_order", { p_customer_name:name, p_customer_phone:phone, p_customer_note:note, p_items:items });
    if (error) throw error;

    const order = Array.isArray(data) ? data[0] : data;
    const ref = order && order.order_number ? order.order_number : "Order received";
    const total = lines.reduce((sum, {p,q}) => sum + Number(p.price) * q, 0);
    const itemLines = lines.map(({p,q}) => `• ${p.name} x ${q} — ${money(Number(p.price) * q)}`).join("\n");
    const whatsappMessage = [
      "*NEW WEBSITE ORDER — NERIKA BEAUTY & HAIR*",
      `Order reference: ${ref}`,
      "",
      `Customer: ${name}`,
      `Phone: ${phone}`,
      "",
      "*Items:*",
      itemLines,
      "",
      `*Total: ${money(total)}*`,
      "Collection: Store pickup",
      "Payment: Cash on pickup",
      note ? `Customer note: ${note}` : "",
      "",
      "Please confirm receipt of this order."
    ].filter(Boolean).join("\n");
    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`;

    cart=[]; saveCart(); renderCart(); button.textContent="ORDER PLACED";
    if (whatsappTab && !whatsappTab.closed) {
      whatsappTab.location.href = whatsappUrl;
      status.textContent = `Order ${ref} saved successfully. WhatsApp is opening with the order details — please tap Send to notify the store.`;
      status.className = "checkout-status is-success";
      setTimeout(()=>{ closeCart(); location.href="account.html"; },2600);
    } else {
      status.innerHTML = `Order ${esc(ref)} saved successfully. <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer">Open WhatsApp to send the order details</a>. Please tap Send in WhatsApp.`;
      status.className = "checkout-status is-success";
      button.disabled = false;
      button.textContent = "ORDER PLACED";
    }
  } catch(error) {
    if (whatsappTab && !whatsappTab.closed) whatsappTab.close();
    console.error(error); status.textContent=error.message||"We couldn't place your order. Please try again."; status.className="checkout-status is-error"; button.disabled=false; button.textContent="PLACE ORDER";
  }
});
$("whatsapp-button").addEventListener("click", e => { e.preventDefault(); sendWhatsApp("Hello Nerika Beauty & Hair! I'd like to enquire about your products."); });
$("floating-whatsapp").addEventListener("click", e => { e.preventDefault(); sendWhatsApp("Hello Nerika Beauty & Hair! I'd like to make an enquiry."); });

/* ---------- Opening hours (Nairobi time) ---------- */
function updateHours(){
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Nairobi", weekday: "short", hour: "numeric", minute: "numeric", hour12: false }).formatToParts(new Date());
  const get = t => parts.find(p => p.type === t).value;
  const day = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(get("weekday")), mins = Number(get("hour")) * 60 + Number(get("minute"));
  const open = day >= 1 && day <= 5 ? [510, 1080] : day === 6 ? [540, 1080] : null;
  document.querySelectorAll("#hours-table tr").forEach(tr => tr.classList.toggle("today", tr.dataset.days.split(",").includes(String(day))));
  const badge = $("open-badge");
  if (!open){ badge.textContent = "Sunday — please enquire"; badge.className = "open-badge"; }
  else if (mins >= open[0] && mins < open[1]){ badge.textContent = "Open now · until 6:00 PM"; badge.className = "open-badge is-open"; }
  else { badge.textContent = "Closed now"; badge.className = "open-badge is-closed"; }
}

/* ---------- Admin-only footer link ---------- */
const ownerDashboardLink = document.querySelector(".owner-dashboard-link");
async function updateOwnerDashboardLink() {
  if (!ownerDashboardLink) return;
  ownerDashboardLink.hidden = true;
  try {
    const { data: { user }, error: userError } = await window.nerikaSupabase.auth.getUser();
    if (userError || !user) return;
    const { data, error } = await window.nerikaSupabase.rpc("is_admin");
    ownerDashboardLink.hidden = Boolean(error || data !== true);
  } catch (error) {
    ownerDashboardLink.hidden = true;
    console.warn("Could not verify owner access:", error);
  }
}
updateOwnerDashboardLink();
window.nerikaSupabase.auth.onAuthStateChange(() => {
  // Run after the auth callback completes to avoid nesting Supabase requests inside it.
  setTimeout(updateOwnerDashboardLink, 0);
});

/* ---------- Page chrome ---------- */
$("year").textContent = new Date().getFullYear();
window.addEventListener("scroll", () => document.querySelector(".navbar").classList.toggle("scrolled", window.scrollY > 40));
const toggle = $("menu-toggle"), nav = $("main-nav");
toggle.addEventListener("click", () => { const x = toggle.getAttribute("aria-expanded") === "true"; toggle.setAttribute("aria-expanded", String(!x)); nav.classList.toggle("open"); });
nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => { nav.classList.remove("open"); toggle.setAttribute("aria-expanded","false"); }));
const reveal = document.querySelectorAll(".intro,.section-heading,.collection-card,.visit-banner,.contact-intro,.contact-details,.shop-toolbar,.about-copy,.pillars");
if ("IntersectionObserver" in window){ const ob = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add("visible"); ob.unobserve(e.target); } }), { threshold: .12 }); reveal.forEach(el => { el.classList.add("reveal"); ob.observe(el); }); }
else reveal.forEach(el => el.classList.add("visible"));

/* ---------- Load catalogue from Supabase ---------- */
async function loadCatalog(){
  try {
    const { data, error } = await window.nerikaSupabase.from("products")
      .select("id,name,category,description,price,image_url,available").eq("available", true).order("created_at", { ascending: false });
    if (error) throw error;
    PRODUCTS = (data || []).map(p => ({ id: p.id, name: p.name, category: p.category, description: p.description || "", price: Number(p.price) || 0, image: p.image_url || "" }));
    cart = loadSavedCart().filter(l => getP(l.id) && l.quantity > 0).map(l => ({ id: getP(l.id).id, quantity: Math.min(MAX_QTY, l.quantity) }));
    bindCategoryFilters(); renderProducts(); renderCart();
  } catch (error) {
    console.error("Could not load Nerika catalogue:", error);
    $("product-grid").innerHTML = '<div class="product-placeholder"><div class="placeholder-mark">N.</div><h3>Our collection is being prepared.</h3><p>Please contact Nerika directly for current product availability.</p></div>';
  }
}
updateHours(); setInterval(updateHours, 60000); renderCart(); loadCatalog();

/* ---------- Hero: floating gold sparks + gentle pointer tilt ---------- */
(function(){
  const bg=$("hero-bg"),em=$("hero-emblem"),reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(reduce)return;
  for(let i=0;i<22;i++){const s=document.createElement("span");s.className="spark";const size=2+Math.random()*4;
    s.style.cssText=`left:${Math.random()*100}%;width:${size}px;height:${size}px;animation-duration:${7+Math.random()*9}s;animation-delay:${-Math.random()*14}s`;bg.appendChild(s);}
  const hero=document.getElementById("home");
  hero.addEventListener("pointermove",e=>{const r=hero.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;em.style.transform=`perspective(900px) rotateY(${x*9}deg) rotateX(${-y*9}deg)`;});
  hero.addEventListener("pointerleave",()=>{em.style.transform="";});
})();

/* ---------- Install as app (PWA) ---------- */
if("serviceWorker"in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("sw.js").catch(()=>{});
let installEvt=null;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installEvt=e;$("install-btn").hidden=false;});
$("install-btn").addEventListener("click",async()=>{if(!installEvt)return;installEvt.prompt();await installEvt.userChoice;installEvt=null;$("install-btn").hidden=true;});
window.addEventListener("appinstalled",()=>{$("install-btn").hidden=true;});
