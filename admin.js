
const db = window.nerikaSupabase;
const $ = id => document.getElementById(id);
const loginPanel = $("login-panel"), dashboardPanel = $("dashboard-panel");
let currentProducts = [];

function status(id, message, isError=false) {
  const el = $(id); el.textContent = message;
  el.style.color = isError ? "#a13b2d" : "#785b28";
}
function escapeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));
}
function money(value) {
  return `KSh ${Number(value || 0).toLocaleString("en-KE")}`;
}
function showLogin() {
  loginPanel.classList.remove("hidden"); dashboardPanel.classList.add("hidden");
}
function showDashboard(user) {
  loginPanel.classList.add("hidden"); dashboardPanel.classList.remove("hidden");
  $("signed-in-as").textContent = `Signed in as ${user.email}`;
}
async function verifyAdmin() {
  const { data: { user } } = await db.auth.getUser();
  if (!user) { showLogin(); return; }
  const { data, error } = await db.rpc("is_admin");
  if (error || data !== true) {
    await db.auth.signOut();
    showLogin();
    status("login-status", "This account is not authorised to manage the store. Ask the project administrator to check its admin permission.", true);
    return;
  }
  showDashboard(user);
  await loadProducts();
  $("orders-panel").classList.remove("hidden");
  await loadOrders();
}
$("login-form").addEventListener("submit", async e => {
  e.preventDefault();
  status("login-status", "Signing in…");
  const { error } = await db.auth.signInWithPassword({
    email: $("login-email").value.trim(),
    password: $("login-password").value
  });
  if (error) { status("login-status", error.message, true); return; }
  $("login-password").value = "";
  await verifyAdmin();
});
$("sign-out").addEventListener("click", async () => {
  await db.auth.signOut(); showLogin(); status("login-status", "You have signed out.");
});
async function loadProducts() {
  $("admin-products").innerHTML = '<p class="admin-muted">Loading products…</p>';
  const { data, error } = await db.from("products")
    .select("id,name,category,description,price,image_url,available,created_at")
    .order("created_at", { ascending: false });
  if (error) {
    $("admin-products").innerHTML = `<p class="admin-muted">${escapeText(error.message)}</p>`;
    return;
  }
  currentProducts = data || [];
  if (!currentProducts.length) {
    $("admin-products").innerHTML = '<p class="admin-muted">No products yet. Add the first confirmed product using the form.</p>';
    return;
  }
  $("admin-products").innerHTML = currentProducts.map(p => `
    <article class="admin-product">
      ${p.image_url ? `<img src="${escapeText(p.image_url)}" alt="">` : `<div class="placeholder-mark">N.</div>`}
      <div><h4>${escapeText(p.name)}</h4><p>${escapeText(p.category)} · ${money(p.price)}</p>
      <p>${escapeText(p.description || "")}</p><span class="status-pill">${p.available ? "Available" : "Hidden"}</span></div>
      <div class="admin-product-actions">
        <button class="outline-button" data-edit="${escapeText(p.id)}">EDIT</button>
        <button class="outline-button" data-toggle="${escapeText(p.id)}">${p.available ? "HIDE" : "PUBLISH"}</button>
        <button class="outline-button" data-delete="${escapeText(p.id)}">DELETE</button>
      </div>
    </article>`).join("");
  $("admin-products").querySelectorAll("[data-edit]").forEach(b => b.addEventListener("click", () => editProduct(b.dataset.edit)));
  $("admin-products").querySelectorAll("[data-toggle]").forEach(b => b.addEventListener("click", () => toggleAvailability(b.dataset.toggle)));
  $("admin-products").querySelectorAll("[data-delete]").forEach(b => b.addEventListener("click", () => deleteProduct(b.dataset.delete)));
}
function editProduct(id) {
  const p = currentProducts.find(x => x.id === id); if (!p) return;
  $("product-id").value = p.id;
  $("product-name").value = p.name;
  const categorySelect = $("product-category");
  if (![...categorySelect.options].some(o => o.value === p.category)) {
    const extra = document.createElement("option"); extra.value = p.category; extra.textContent = p.category; categorySelect.appendChild(extra);
  }
  categorySelect.value = p.category;
  $("product-price").value = p.price;
  $("product-description").value = p.description || "";
  $("product-available").checked = p.available;
  $("product-image").value = "";
  $("form-heading").textContent = "Edit product";
  $("save-product").textContent = "UPDATE PRODUCT";
  $("cancel-edit").classList.remove("hidden");
  status("form-status", "Editing " + p.name + ". Choose a new photo only if you want to replace the current one.");
  $("product-name").focus();
}
function resetForm() {
  $("product-form").reset(); $("product-id").value = "";
  $("product-available").checked = true;
  $("form-heading").textContent = "Add a product";
  $("save-product").textContent = "SAVE PRODUCT";
  $("cancel-edit").classList.add("hidden");
}
$("cancel-edit").addEventListener("click", () => { resetForm(); status("form-status", "Edit cancelled."); });
$("refresh-products").addEventListener("click", loadProducts);

async function uploadPhoto(file) {
  if (!file) return null;
  if (file.size > 5 * 1024 * 1024) throw new Error("Photo must be 5 MB or smaller.");
  if (!["image/jpeg","image/png","image/webp"].includes(file.type)) throw new Error("Please choose a JPG, PNG or WebP image.");
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${Date.now()}-${crypto.randomUUID()}.${ext}`;
  const { error } = await db.storage.from("product-images").upload(path, file, { cacheControl: "3600", upsert: false });
  if (error) throw error;
  const { data } = db.storage.from("product-images").getPublicUrl(path);
  return data.publicUrl;
}
$("product-form").addEventListener("submit", async e => {
  e.preventDefault();
  const id = $("product-id").value;
  const file = $("product-image").files[0];
  const payload = {
    name: $("product-name").value.trim(),
    category: $("product-category").value,
    description: $("product-description").value.trim(),
    price: Number($("product-price").value),
    available: $("product-available").checked
  };
  if (!payload.name || !Number.isFinite(payload.price) || payload.price < 0) {
    status("form-status", "Enter a product name and a valid non-negative price.", true); return;
  }
  const saveButton = $("save-product"); saveButton.disabled = true;
  status("form-status", "Saving product…");
  try {
    if (file) payload.image_url = await uploadPhoto(file);
    let result;
    if (id) result = await db.from("products").update(payload).eq("id", id);
    else result = await db.from("products").insert(payload);
    if (result.error) throw result.error;
    status("form-status", id ? "Product updated." : "Product added.");
    resetForm(); await loadProducts();
  } catch(error) {
    status("form-status", error.message || "Could not save product.", true);
  } finally { saveButton.disabled = false; }
});
async function toggleAvailability(id) {
  const p = currentProducts.find(x => x.id === id); if (!p) return;
  const { error } = await db.from("products").update({available: !p.available}).eq("id", id);
  if (error) alert("Could not update availability: " + error.message);
  else await loadProducts();
}
async function deleteProduct(id) {
  const p = currentProducts.find(x => x.id === id); if (!p) return;
  if (!confirm(`Delete "${p.name}"? This removes it from the catalogue.`)) return;
  const { error } = await db.from("products").delete().eq("id", id);
  if (error) alert("Could not delete product: " + error.message);
  else { resetForm(); await loadProducts(); }
}
db.auth.onAuthStateChange((_event, session) => {
  if (!session) showLogin();
});
verifyAdmin();

// Customer order management
const orderLabels={pending:"Awaiting confirmation",confirmed:"Confirmed",preparing:"Preparing order",ready_for_pickup:"Ready for collection",completed:"Completed",cancelled:"Cancelled"};
async function loadOrders(){const box=$("admin-orders");if(!box)return;box.innerHTML='<p class="admin-muted">Loading orders…</p>';const {data,error}=await db.from("orders").select("id,order_number,created_at,status,payment_status,total_amount,customer_name,customer_phone,customer_note,order_items(product_name,quantity,unit_price,line_total)").order("created_at",{ascending:false});if(error){box.innerHTML=`<p class="admin-muted">Could not load orders: ${escapeText(error.message)}. Run supabase_orders_setup.sql in Supabase SQL Editor.</p>`;return;}window.nerikaOrders=data||[];renderOrders();}
function renderOrders(){const box=$("admin-orders"),f=$("order-filter")?.value||"all",orders=(window.nerikaOrders||[]).filter(o=>f==="all"||o.status===f);if(!orders.length){box.innerHTML='<div class="orders-empty"><h3>No orders in this view.</h3></div>';return;}box.innerHTML=orders.map(o=>`<article class="admin-order"><div class="admin-order-top"><div><span class="order-ref">${escapeText(o.order_number)}</span><p>${new Date(o.created_at).toLocaleString("en-KE",{dateStyle:"medium",timeStyle:"short"})}</p></div><strong>${money(o.total_amount)}</strong></div><div class="admin-order-customer"><p><b>Customer:</b> ${escapeText(o.customer_name)}</p><p><b>Phone:</b> ${escapeText(o.customer_phone)}</p><p><b>Payment:</b> Cash at pickup · ${escapeText(o.payment_status)}</p>${o.customer_note?`<p><b>Note:</b> ${escapeText(o.customer_note)}</p>`:""}</div><div class="order-items">${(o.order_items||[]).map(i=>`<div class="order-item"><span>${escapeText(i.quantity)} × ${escapeText(i.product_name)} (${money(i.unit_price)} each)</span><strong>${money(i.line_total)}</strong></div>`).join("")}</div><div class="admin-order-controls"><label>Status<select data-status="${escapeText(o.id)}">${Object.entries(orderLabels).map(([v,l])=>`<option value="${v}" ${o.status===v?"selected":""}>${l}</option>`).join("")}</select></label><label>Payment<select data-payment="${escapeText(o.id)}"><option value="unpaid" ${o.payment_status==="unpaid"?"selected":""}>Unpaid</option><option value="paid" ${o.payment_status==="paid"?"selected":""}>Paid</option><option value="refunded" ${o.payment_status==="refunded"?"selected":""}>Refunded</option></select></label><button class="gold-button" data-save="${escapeText(o.id)}">SAVE UPDATE</button></div></article>`).join("");box.querySelectorAll("[data-save]").forEach(btn=>btn.addEventListener("click",async()=>{const id=btn.dataset.save,status=box.querySelector(`[data-status="${CSS.escape(id)}"]`).value,payment_status=box.querySelector(`[data-payment="${CSS.escape(id)}"]`).value;btn.disabled=true;const {error}=await db.from("orders").update({status,payment_status}).eq("id",id);if(error){alert("Could not update order: "+error.message);btn.disabled=false;}else await loadOrders();}));}
$("refresh-orders-admin")?.addEventListener("click",loadOrders);$("order-filter")?.addEventListener("change",renderOrders);
