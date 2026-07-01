/* ============================================================
   DEMO DATA LAYER — in-memory only (no localStorage in artifacts).
   In production this entire block is replaced by API calls to a
   real backend (orders DB, payment gateway, notification service).
   ============================================================ */
let products = [
  {id:'p1', name:'Raw Edge Bomber', category:'Outerwear', price:48000, cost:26000, img:'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&q=80', tile:'tall',
    sizes:[{s:'S',stock:2},{s:'M',stock:5},{s:'L',stock:0},{s:'XL',stock:4}]},
  {id:'p2', name:'Signal Cargo Pant', category:'Bottoms', price:32000, cost:17000, img:'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=800&q=80', tile:'',
    sizes:[{s:'S',stock:6},{s:'M',stock:1},{s:'L',stock:3},{s:'XL',stock:0}]},
  {id:'p3', name:'Acid Wash Denim Jacket', category:'Outerwear', price:55000, cost:31000, img:'https://images.unsplash.com/photo-1551537482-f2075a1d41f2?w=800&q=80', tile:'',
    sizes:[{s:'S',stock:0},{s:'M',stock:2},{s:'L',stock:6},{s:'XL',stock:5}]},
  {id:'p4', name:'Blackout Knit Tee', category:'Tops', price:18000, cost:8000, img:'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800&q=80', tile:'wide',
    sizes:[{s:'S',stock:9},{s:'M',stock:9},{s:'L',stock:7},{s:'XL',stock:3}]},
  {id:'p5', name:'Frayed Hem Skirt', category:'Bottoms', price:27000, cost:14000, img:'https://images.unsplash.com/photo-1583496661160-fb5886a13d77?w=800&q=80', tile:'',
    sizes:[{s:'S',stock:1},{s:'M',stock:4},{s:'L',stock:2},{s:'XL',stock:0}]},
  {id:'p6', name:'Volt Track Jacket', category:'Outerwear', price:41000, cost:22000, img:'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800&q=80', tile:'',
    sizes:[{s:'S',stock:5},{s:'M',stock:5},{s:'L',stock:5},{s:'XL',stock:5}]},
];

let socialPosts = [
  {id:'s1', platform:'instagram', img:'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=500&q=80', productId:'p1'},
  {id:'s2', platform:'tiktok', img:'https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=500&q=80', productId:'p4'},
  {id:'s3', platform:'instagram', img:'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=500&q=80', productId:'p3'},
  {id:'s4', platform:'tiktok', img:'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=500&q=80', productId:'p2'},
  {id:'s5', platform:'instagram', img:'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=500&q=80', productId:'p6'},
];

let cart = [];          // {productId, size, qty}
let orders = [];         // {id, items, customer, total, payment, status, referralUsed, code generated...}
let referralCodes = {};  // code -> {ownerName, uses, earned}
let appliedReferral = null;
let selectedPayment = 'card';
let orderCounter = 1;
let currentModalProduct = null;
let currentModalSize = null;

const money = n => '₦' + n.toLocaleString('en-NG');

/* ---------- RENDER: LOOKBOOK ---------- */
function renderLookbook(){
  const grid = document.getElementById('lookbookGrid');
  grid.innerHTML = '';
  products.forEach(p=>{
    const totalStock = p.sizes.reduce((a,s)=>a+s.stock,0);
    const isLow = totalStock>0 && totalStock<=6;
    const isOut = totalStock===0;
    const tile = document.createElement('div');
    tile.className = 'tile ' + (p.tile||'');
    tile.onclick = ()=>openProductModal(p.id);
    tile.innerHTML = `
      <img src="${p.img}" alt="${p.name}">
      ${isLow?`<div class="low-stock-badge">${isOut?'SOLD OUT':'LOW STOCK'}</div>`:''}
      <div class="price-tag">${money(p.price)}</div>
      <div class="tile-info"><span class="tile-name">${p.name}</span></div>
    `;
    grid.appendChild(tile);
  });
}

/* ---------- RENDER: SOCIAL FEED ---------- */
function renderSocial(){
  const strip = document.getElementById('socialStrip');
  strip.innerHTML = '';
  socialPosts.forEach(post=>{
    const prod = products.find(p=>p.id===post.productId);
    const card = document.createElement('div');
    card.className = 'social-card';
    card.onclick = ()=>openProductModal(post.productId);
    card.innerHTML = `
      <img src="${post.img}" alt="">
      <div class="social-badge ${post.platform==='tiktok'?'tiktok':''}">${post.platform==='tiktok'?'TIKTOK':'INSTAGRAM'}</div>
      <div class="social-shop">Shop ${prod.name} →</div>
    `;
    strip.appendChild(card);
  });
}

/* ---------- PRODUCT MODAL ---------- */
function openProductModal(id){
  const p = products.find(x=>x.id===id);
  currentModalProduct = p;
  currentModalSize = null;
  document.getElementById('modalImg').src = p.img;
  document.getElementById('modalCategory').textContent = p.category.toUpperCase();
  document.getElementById('modalName').textContent = p.name;
  document.getElementById('modalPrice').textContent = money(p.price);
  const sizesEl = document.getElementById('modalSizes');
  sizesEl.innerHTML = '';
  p.sizes.forEach(sz=>{
    const pill = document.createElement('div');
    pill.className = 'size-pill' + (sz.stock===0?' out':'');
    pill.textContent = sz.s;
    if(sz.stock>0){
      pill.onclick = ()=>{
        document.querySelectorAll('.size-pill').forEach(el=>el.classList.remove('active'));
        pill.classList.add('active');
        currentModalSize = sz.s;
        updateModalStockNote();
      };
    }
    sizesEl.appendChild(pill);
  });
  document.getElementById('modalStock').textContent = 'Select a size to see stock level.';
  document.getElementById('productOverlay').classList.add('open');
}
function updateModalStockNote(){
  const sz = currentModalProduct.sizes.find(s=>s.s===currentModalSize);
  const note = document.getElementById('modalStock');
  if(sz.stock<=3){
    note.textContent = `Only ${sz.stock} left in size ${sz.s} — almost gone.`;
    note.className = 'stock-note low';
  } else {
    note.textContent = `${sz.stock} in stock — size ${sz.s}.`;
    note.className = 'stock-note';
  }
}
function closeProductModal(){ document.getElementById('productOverlay').classList.remove('open'); }
function addToCartFromModal(){
  if(!currentModalSize){ toast('Pick a size first','To add this to your cart, choose a size.'); return; }
  const existing = cart.find(c=>c.productId===currentModalProduct.id && c.size===currentModalSize);
  if(existing) existing.qty++;
  else cart.push({productId:currentModalProduct.id, size:currentModalSize, qty:1});
  closeProductModal();
  renderCart();
  openDrawer();
  toast('Added to cart', `${currentModalProduct.name} (${currentModalSize})`);
}

/* ---------- CART / CHECKOUT DRAWER ---------- */
function openDrawer(){
  document.getElementById('cartDrawer').classList.add('open');
  document.getElementById('drawerOverlay').classList.add('open');
}
function closeDrawer(){
  document.getElementById('cartDrawer').classList.remove('open');
  document.getElementById('drawerOverlay').classList.remove('open');
}
function renderCart(){
  document.getElementById('cartCount').textContent = cart.reduce((a,c)=>a+c.qty,0);
  const zone = document.getElementById('cartItemsZone');
  const fields = document.getElementById('checkoutFields');
  if(cart.length===0){
    zone.innerHTML = '<div class="empty-cart">Your cart is empty.<br>Tap any look to start shopping.</div>';
    fields.style.display = 'none';
    document.getElementById('placeOrderBtn').disabled = true;
  } else {
    fields.style.display = 'block';
    zone.innerHTML = cart.map((c,i)=>{
      const p = products.find(x=>x.id===c.productId);
      return `
      <div class="cart-item">
        <img src="${p.img}" alt="">
        <div class="cart-item-info">
          <div class="name">${p.name}</div>
          <div class="meta">Size ${c.size} · ${money(p.price)}</div>
          <div class="qty-controls">
            <button onclick="changeQty(${i},-1)">−</button>
            <span>${c.qty}</span>
            <button onclick="changeQty(${i},1)">+</button>
          </div>
          <div class="remove-btn" onclick="removeFromCart(${i})">Remove</div>
        </div>
      </div>`;
    }).join('');
  }
  updateTotals();
}
function changeQty(i,delta){
  cart[i].qty += delta;
  if(cart[i].qty<=0) cart.splice(i,1);
  renderCart();
}
function removeFromCart(i){ cart.splice(i,1); renderCart(); }

function subtotal(){
  return cart.reduce((sum,c)=>{
    const p = products.find(x=>x.id===c.productId);
    return sum + p.price*c.qty;
  },0);
}
function updateTotals(){
  const sub = subtotal();
  let discount = 0;
  if(appliedReferral) discount = Math.round(sub*0.1);
  document.getElementById('sumSubtotal').textContent = money(sub);
  document.getElementById('discountRow').style.display = appliedReferral ? 'flex' : 'none';
  document.getElementById('sumDiscount').textContent = '-' + money(discount);
  document.getElementById('sumTotal').textContent = money(sub-discount);
  document.getElementById('placeOrderBtn').disabled = cart.length===0;
}

/* ---------- REFERRAL APPLY ---------- */
function applyReferral(){
  const input = document.getElementById('referralInput');
  const code = input.value.trim().toUpperCase();
  const msg = document.getElementById('referralMsg');
  if(!code){ msg.textContent=''; return; }
  if(referralCodes[code]){
    appliedReferral = code;
    msg.textContent = `Code applied — 10% off this order. Thanks to ${referralCodes[code].ownerName}!`;
    msg.className = 'referral-msg ok';
  } else {
    appliedReferral = null;
    msg.textContent = "We couldn't find that code — double check and try again.";
    msg.className = 'referral-msg err';
  }
  updateTotals();
}

/* ---------- PAYMENT SELECT ---------- */
function selectPayment(method){
  selectedPayment = method;
  document.querySelectorAll('.pay-option').forEach(el=>el.classList.remove('active'));
  document.querySelectorAll('.pay-option input').forEach(el=>el.checked=false);
  document.querySelectorAll('.pay-detail').forEach(el=>el.classList.remove('show'));
  const opt = document.querySelector(`.pay-option[onclick="selectPayment('${method}')"]`);
  opt.classList.add('active');
  opt.querySelector('input').checked = true;
  document.getElementById('payDetail-'+method).classList.add('show');
}

/* ---------- PLACE ORDER ---------- */
function placeOrder(){
  if(cart.length===0) return;
  const name = document.getElementById('custName').value.trim() || 'Guest Customer';
  const phone = document.getElementById('custPhone').value.trim();
  const address = document.getElementById('custAddress').value.trim();

  // Deduct stock
  cart.forEach(c=>{
    const p = products.find(x=>x.id===c.productId);
    const sz = p.sizes.find(s=>s.s===c.size);
    sz.stock = Math.max(0, sz.stock - c.qty);
  });

  const sub = subtotal();
  const discount = appliedReferral ? Math.round(sub*0.1) : 0;
  const total = sub - discount;
  const orderId = 'FR-' + String(1000+orderCounter).slice(-4);
  orderCounter++;

  const order = {
    id: orderId,
    customer: name,
    phone, address,
    items: cart.map(c=>{
      const p = products.find(x=>x.id===c.productId);
      return {name:p.name, size:c.size, qty:c.qty, price:p.price, cost:p.cost||0};
    }),
    total,
    payment: selectedPayment,
    status: 'placed',
    referralUsed: appliedReferral,
    referralCredited: false,
    time: new Date()
  };
  orders.unshift(order);

  // Referral commission is only credited once payment is actually confirmed —
  // see creditReferral(), called from finalizeOrder() and advanceStatus().

  // Generate a brand-new referral code for THIS buyer, revealed post-purchase
  const newCode = 'FRAY-' + Math.random().toString(36).slice(2,6).toUpperCase();
  referralCodes[newCode] = {ownerName:name, uses:0, earned:0};
  order.ownCode = newCode;

  // Owner notification (simulated push/email/WhatsApp alert)
  toast('🔔 New order placed', `${orderId} · ${name} · ${money(total)}`);

  // Handle payment path
  if(selectedPayment === 'whatsapp'){
    const msg = `Hi FRAY! Order ${orderId}: ${order.items.map(i=>`${i.qty}x ${i.name} (${i.size})`).join(', ')}. Total ${money(total)}.`;
    setTimeout(()=>openWhatsApp(msg), 300);
    finalizeOrder(order, false);
  } else {
    // Simulate instant gateway / bank webhook confirmation
    setTimeout(()=>finalizeOrder(order, true), 900);
  }

  cart = [];
  appliedReferral = null;
  renderCart();
  closeDrawer();
}

function finalizeOrder(order, autoConfirmPaid){
  if(autoConfirmPaid){
    order.status = 'paid';
    creditReferral(order);
    toast('✅ Payment confirmed', `${order.id} — instant confirmation, no screenshot needed.`);
  }
  showConfirmation(order);
  renderDashboardData();
}

// Only pays out referral commission once, the moment an order is confirmed paid —
// unpaid/pending orders should never count toward what a referrer has earned.
function creditReferral(order){
  if(order.referralCredited) return;
  if(order.referralUsed && referralCodes[order.referralUsed]){
    referralCodes[order.referralUsed].uses++;
    referralCodes[order.referralUsed].earned += Math.round(order.total*0.05);
    order.referralCredited = true;
  }
}

function showConfirmation(order){
  document.getElementById('confirmOrderId').textContent = 'ORDER #' + order.id;
  document.getElementById('confirmCode').textContent = order.ownCode;
  document.getElementById('statUses').textContent = '0';
  document.getElementById('statEarned').textContent = '₦0';
  document.getElementById('confirmOverlay').classList.add('open');
}
function closeConfirm(){ document.getElementById('confirmOverlay').classList.remove('open'); }

/* ---------- WHATSAPP ---------- */
function openWhatsApp(message){
  const phone = '2348000000000'; // owner's WhatsApp business number
  const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank');
  toast('🔔 WhatsApp opened', 'Owner is notified the same way as any new order.');
}

/* ---------- TOASTS ---------- */
function toast(title, body){
  const zone = document.getElementById('toastZone');
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<b>${title}</b>${body}`;
  zone.appendChild(el);
  setTimeout(()=>el.remove(), 4000);
}

/* ---------- OWNER DASHBOARD ---------- */
function toggleDashboard(open){
  document.getElementById('dashboard').classList.toggle('open', open);
  document.getElementById('storefront').style.display = open ? 'none' : 'block';
  document.querySelector('.nav').style.display = open ? 'none' : 'flex';
  document.querySelector('.marquee').style.display = open ? 'none' : 'block';
  if(open) renderDashboardData();
}
function switchDashTab(tab){
  document.querySelectorAll('.dash-tab').forEach(t=>t.classList.toggle('active', t.dataset.tab===tab));
  document.querySelectorAll('.dash-panel').forEach(p=>p.classList.toggle('active', p.id==='panel-'+tab));
}
function advanceStatus(orderId){
  const order = orders.find(o=>o.id===orderId);
  const flow = ['placed','paid','fulfilled'];
  const idx = flow.indexOf(order.status);
  if(idx < flow.length-1) order.status = flow[idx+1];
  if(order.status==='paid') creditReferral(order);
  renderDashboardData();
}
function renderDashboardData(){
  // Stats
  const totalOrders = orders.length;

  // Only orders that are actually confirmed paid count as real money —
  // an order sitting at "placed" (esp. WhatsApp orders awaiting manual confirmation)
  // is not money in hand yet.
  const paidOrders = orders.filter(o=>o.status==='paid' || o.status==='fulfilled');
  const pendingOrders = orders.filter(o=>o.status==='placed');
  const moneyIn = paidOrders.reduce((s,o)=>s+o.total,0);
  const awaitingPayment = pendingOrders.reduce((s,o)=>s+o.total,0);
  const avgSale = paidOrders.length ? Math.round(moneyIn / paidOrders.length) : 0;

  // Profit = money in, minus what the goods actually cost you, minus what you've
  // paid out in referral commission (only commission tied to confirmed-paid orders).
  const costOfGoods = paidOrders.reduce((s,o)=>s + o.items.reduce((is,i)=>is + (i.cost*i.qty), 0), 0);
  const referralPayouts = Object.values(referralCodes).reduce((s,c)=>s+c.earned, 0);
  const estimatedProfit = moneyIn - costOfGoods - referralPayouts;

  // Sold out vs. running low are two different urgency levels — don't merge them.
  const soldOutCount = products.reduce((c,p)=>c + p.sizes.filter(s=>s.stock===0).length, 0);
  const runningLowCount = products.reduce((c,p)=>c + p.sizes.filter(s=>s.stock>0 && s.stock<=3).length, 0);

  const totalReferralCodes = Object.keys(referralCodes).length;

  document.getElementById('statRow').innerHTML = `
    <div class="stat-card"><div class="num">${totalOrders}</div><div class="lbl">Total Orders</div></div>
    <div class="stat-card"><div class="num">${money(moneyIn)}</div><div class="lbl">Money In (Paid Orders)</div></div>
    <div class="stat-card" style="border-color:#999;"><div class="num">${money(awaitingPayment)}</div><div class="lbl">Awaiting Payment (${pendingOrders.length} order${pendingOrders.length===1?'':'s'})</div></div>
    <div class="stat-card"><div class="num">${money(estimatedProfit)}</div><div class="lbl">Estimated Profit</div></div>
    <div class="stat-card"><div class="num">${money(avgSale)}</div><div class="lbl">Average Sale Size</div></div>
    <div class="stat-card" style="border-color:var(--signal);"><div class="num">${soldOutCount}</div><div class="lbl">Sold Out</div></div>
    <div class="stat-card" style="border-color:var(--signal);"><div class="num">${runningLowCount}</div><div class="lbl">Running Low</div></div>
    <div class="stat-card"><div class="num">${money(referralPayouts)}</div><div class="lbl">Referral Payouts</div></div>
    <div class="stat-card"><div class="num">${totalReferralCodes}</div><div class="lbl">Referral Codes Active</div></div>
  `;

  // Orders table
  document.getElementById('ordersTableBody').innerHTML = orders.map(o=>`
    <tr>
      <td class="mono">${o.id}</td>
      <td>${o.customer}</td>
      <td>${o.items.map(i=>`${i.qty}× ${i.name} (${i.size})`).join('<br>')}</td>
      <td class="mono">${money(o.total)}</td>
      <td>${o.payment}</td>
      <td><span class="status-pill status-${o.status}">${o.status}</span></td>
      <td>${o.status!=='fulfilled'?`<button class="advance-btn" onclick="advanceStatus('${o.id}')">Advance →</button>`:'—'}</td>
    </tr>`).join('') || `<tr><td colspan="7" style="color:#888;">No orders yet.</td></tr>`;

  // Stock table
  let stockRows = '';
  products.forEach(p=>{
    p.sizes.forEach((s,sIdx)=>{
      const low = s.stock>0 && s.stock<=3;
      const out = s.stock===0;
      const unitProfit = (p.price||0) - (p.cost||0);
      stockRows += `<tr class="${low||out?'stock-low-row':''}">
        <td>${sIdx===0?p.name:''}</td>
        <td>${sIdx===0?p.category:''}</td>
        <td class="mono">${sIdx===0?money(p.price):''}</td>
        <td class="mono" style="${sIdx===0 && unitProfit<0?'color:var(--signal);':''}">${sIdx===0?(p.cost?money(unitProfit):'—'):''}</td>
        <td>${s.s}</td>
        <td>
          <div class="stock-adjust">
            <button onclick="adjustStock('${p.id}','${s.s}',-1)">−</button>
            <input type="number" min="0" value="${s.stock}" onchange="setStock('${p.id}','${s.s}',this.value)">
            <button onclick="adjustStock('${p.id}','${s.s}',1)">+</button>
          </div>
        </td>
        <td>${out?'<span class="status-pill" style="background:#444;">Sold out</span>':low?'<span class="status-pill status-paid" style="background:var(--signal);">Low stock</span>':'<span style="color:#888;">OK</span>'}</td>
        <td>${sIdx===0?`<button class="row-action" onclick="openProductForm('${p.id}')">Edit</button><button class="row-action danger" onclick="deleteProduct('${p.id}')">Delete</button>`:''}</td>
      </tr>`;
    });
  });
  document.getElementById('stockTableBody').innerHTML = stockRows || `<tr><td colspan="8" style="color:#888;">No products yet — add your first one.</td></tr>`;

  // Social admin list
  document.getElementById('socialAdminList').innerHTML = socialPosts.map(post=>{
    const prod = products.find(p=>p.id===post.productId);
    return `<div class="social-admin-row">
      <img src="${post.img}" alt="">
      <div class="sa-info"><b>${post.platform==='tiktok'?'TikTok':'Instagram'}</b>Linked to: ${prod?prod.name:'—'}</div>
      <button class="row-action danger" onclick="deleteSocialPost('${post.id}')">Delete</button>
    </div>`;
  }).join('') || `<div style="color:#888; font-size:13px;">No social posts yet — add your first one.</div>`;

  // Referrals table
  document.getElementById('referralsTableBody').innerHTML = Object.entries(referralCodes).map(([code,d])=>`
    <tr><td class="mono">${code}</td><td>${d.ownerName}</td><td>${d.uses}</td><td class="mono">${money(d.earned)}</td></tr>
  `).join('') || `<tr><td colspan="4" style="color:#888;">No referral codes generated yet — they appear after the first order.</td></tr>`;
}

/* ---------- ADMIN: STOCK ADJUST ---------- */
function adjustStock(productId, sizeCode, delta){
  const p = products.find(x=>x.id===productId);
  const sz = p.sizes.find(s=>s.s===sizeCode);
  sz.stock = Math.max(0, sz.stock + delta);
  renderDashboardData();
  renderLookbook();
}
function setStock(productId, sizeCode, value){
  const p = products.find(x=>x.id===productId);
  const sz = p.sizes.find(s=>s.s===sizeCode);
  sz.stock = Math.max(0, parseInt(value)||0);
  renderDashboardData();
  renderLookbook();
}

/* ---------- ADMIN: PRODUCT FORM ---------- */
function openProductForm(productId){
  const overlay = document.getElementById('productFormOverlay');
  document.getElementById('pfId').value = productId || '';
  if(productId){
    const p = products.find(x=>x.id===productId);
    document.getElementById('productFormTitle').textContent = 'Edit Product';
    document.getElementById('pfName').value = p.name;
    document.getElementById('pfCategory').value = p.category;
    document.getElementById('pfPrice').value = p.price;
    document.getElementById('pfCost').value = p.cost ?? 0;
    document.getElementById('pfImg').value = p.img;
    document.getElementById('pfStockS').value = p.sizes.find(s=>s.s==='S')?.stock ?? 0;
    document.getElementById('pfStockM').value = p.sizes.find(s=>s.s==='M')?.stock ?? 0;
    document.getElementById('pfStockL').value = p.sizes.find(s=>s.s==='L')?.stock ?? 0;
    document.getElementById('pfStockXL').value = p.sizes.find(s=>s.s==='XL')?.stock ?? 0;
  } else {
    document.getElementById('productFormTitle').textContent = 'Add Product';
    ['pfName','pfCategory','pfPrice','pfCost','pfImg'].forEach(id=>document.getElementById(id).value='');
    ['pfStockS','pfStockM','pfStockL','pfStockXL'].forEach(id=>document.getElementById(id).value=0);
  }
  overlay.classList.add('open');
}
function closeProductForm(){ document.getElementById('productFormOverlay').classList.remove('open'); }
function saveProduct(){
  const id = document.getElementById('pfId').value;
  const name = document.getElementById('pfName').value.trim();
  const category = document.getElementById('pfCategory').value.trim();
  const price = parseInt(document.getElementById('pfPrice').value) || 0;
  const cost = parseInt(document.getElementById('pfCost').value) || 0;
  const img = document.getElementById('pfImg').value.trim();
  const sizes = [
    {s:'S', stock: parseInt(document.getElementById('pfStockS').value)||0},
    {s:'M', stock: parseInt(document.getElementById('pfStockM').value)||0},
    {s:'L', stock: parseInt(document.getElementById('pfStockL').value)||0},
    {s:'XL', stock: parseInt(document.getElementById('pfStockXL').value)||0},
  ];
  if(!name || !price || !img){
    toast('⚠️ Missing info', 'Name, price, and image URL are required.');
    return;
  }
  if(cost > price){
    toast('⚠️ Check your numbers', 'Cost price is higher than selling price — you\'d be losing money on this item.');
  }
  if(id){
    const p = products.find(x=>x.id===id);
    Object.assign(p, {name, category, price, cost, img, sizes});
    toast('✅ Product updated', name);
  } else {
    const newId = 'p' + (Date.now().toString(36));
    products.push({id:newId, name, category, price, cost, img, tile:'', sizes});
    toast('✅ Product added', name);
  }
  closeProductForm();
  renderDashboardData();
  renderLookbook();
  renderSocial();
}
function deleteProduct(productId){
  const p = products.find(x=>x.id===productId);
  if(!p) return;
  if(!confirm(`Delete "${p.name}"? This also removes any social posts linked to it.`)) return;
  products = products.filter(x=>x.id!==productId);
  socialPosts = socialPosts.filter(x=>x.productId!==productId);
  renderDashboardData();
  renderLookbook();
  renderSocial();
}

/* ---------- ADMIN: SOCIAL POST FORM ---------- */
function openSocialForm(){
  const select = document.getElementById('sfProduct');
  select.innerHTML = products.map(p=>`<option value="${p.id}">${p.name}</option>`).join('');
  document.getElementById('sfImg').value = '';
  document.getElementById('sfPlatform').value = 'instagram';
  document.getElementById('socialFormOverlay').classList.add('open');
}
function closeSocialForm(){ document.getElementById('socialFormOverlay').classList.remove('open'); }
function saveSocialPost(){
  const platform = document.getElementById('sfPlatform').value;
  const img = document.getElementById('sfImg').value.trim();
  const productId = document.getElementById('sfProduct').value;
  if(!img || !productId){
    toast('⚠️ Missing info', 'Image URL and a linked product are required.');
    return;
  }
  const newId = 's' + Date.now().toString(36);
  socialPosts.push({id:newId, platform, img, productId});
  toast('✅ Social post added', products.find(p=>p.id===productId)?.name || '');
  closeSocialForm();
  renderDashboardData();
  renderSocial();
}
function deleteSocialPost(postId){
  socialPosts = socialPosts.filter(x=>x.id!==postId);
  renderDashboardData();
  renderSocial();
}

/* ---------- INIT ---------- */
renderLookbook();
renderSocial();
renderCart();
selectPayment('card');
renderDashboardData();
