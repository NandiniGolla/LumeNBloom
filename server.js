const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const PORT = Number(process.env.PORT || 4173);
const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || '';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';
const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || '';
const ROOT = __dirname;

// Keep this catalog in sync with the storefront. The server calculates the charge
// from these values; it never trusts a price sent by the browser.
const PRODUCTS = new Map([
  [1, { name: "Daisy Flower Candle", price: 209 }],
  [3, { name: "Little Bear Glow", price: 139 }],
  [4, { name: "Rose Flower", price: 209 }],
  [5, { name: "Blush Hour Jars", price: null, colors: ["Pink","Red","White","Ivory","Peach","Lavender","Sky blue","Orange"] }],
  [6, { name: "Hot Cocoa Comfort", price: null }],
  [7, { name: "Red Teddy Bear Candle", tiered: true }],
  [8, { name: "Pink Teddy Bear Candle", price: null }],
  [10, { name: "Tulip Flower", price: 229 }],
  [11, { name: "Sunflower", price: 189 }],
  [12, { name: "Single Rose Bouquet", price: 119 }],
  [13, { name: "Six Petal Mixed Bouquet", price: 399 }],
  [14, { name: "Sunny Stem Bouquet", price: 109 }],
  [15, { name: "Ribbed Pillar · Medium", price: 209, colors: ["Ivory","Light blue","Lavender","Peach"] }],
  [16, { name: "Ribbed Pillar · Small", price: 169, colors: ["Ivory","Light blue","Lavender","Peach"] }],
  [17, { name: "Petal Edge Pillar", price: 209, colors: ["Ivory","Light blue","Lavender","Peach"] }],
  [18, { name: "Flowing Form Pillar", price: 209, colors: ["Ivory","Light blue","Lavender","Peach"] }],
  [19, { name: "Cloud Nine Bubble Candle", price: 259 }],
  [20, { name: "Little Arrival Baby Candle", price: 89 }],
  [21, { name: "Coastal Daydream Candle", price: 239 }],
  [22, { name: "Playtime Pop Candle", price: 139 }],
  [23, { name: "Sunset Spritz Candle", price: 229 }],
  [24, { name: "Rosé Hour Candle", price: 229 }],
  [25, { name: "Golden Toast Candle", price: 269 }],
  [26, { name: "After Hours Candle", price: 269 }],
  [27, { name: "Coconut Spice Candle", price: 229 }],
  [28, { name: "Movie Night Popcorn Candle", price: 249 }],
  [29, { name: "Vanilla Latte Iced Coffee", price: 209 }],
  [30, { name: "Strawberry Matcha Iced Coffee", price: 239 }],
  [31, { name: "Strawberry Iced Latte", price: 209 }],
  [32, { name: "Strawberry Blush Gel Candle", price: 249 }],
  [33, { name: "Blueberry Blush", price: 229 }],
  [34, { name: "Mini Bloom Box", price: 189 }],
  [35, { name: "Petal Pop Minis", price: 189 }],
  [36, { name: "Little Light Quartet", price: 189 }],
  [37, { name: "Tiny Garden Glow", price: 189 }],
  [38, { name: "Berry Glow Minis", price: 189 }],
  [39, { name: "Pastel Petal Pack", price: 189 }],
  [40, { name: "Sweet Daylight Minis", price: 189 }],
  [41, { name: "Pocket Bloom Candles", price: 189 }],
  [42, { name: "Daisy Dot Minis", price: 189 }],
  [43, { name: "Petite Party Lights", price: 189 }],
  [44, { name: "Mini Moment Set", price: 189 }],
  [45, { name: "Little Wishes Minis", price: 189 }],
  [46, { name: "Christmas Fir Pair", price: 239 }],
  [47, { name: "Candy Cane Glow Pair", price: 179 }],
  [48, { name: "Snowflake Candle Pair", price: 189 }],
  [49, { name: "Christmas Star Duo", price: 119 }],
  [50, { name: "Holly Berry Duo", price: 119 }],
  [51, { name: "Merry Minis Pair", price: 139 }],
  [52, { name: "Winter Tree Duo", price: 179 }],
  [53, { name: "Marigold Diya Trio", price: 129 }],
  [54, { name: "Lotus Light", price: 169 }],
  [55, { name: "Festival Flower Glow", price: 179 }],
  [56, { name: "Golden Diwali Jar", price: 259 }],
  [57, { name: "Marigold Bowl of Six", price: 339 }],
  [58, { name: "Rangoli Glow", price: 289 }],
  [59, { name: "Rangoli Pair", price: 259 }],
  [60, { name: "Diwali Little Light", price: 139 }],
  [61, { name: "Midnight New Year Glow", price: 269 }],
  [62, { name: "New Year Spark Pair", price: 269 }],
  [63, { name: "Birthday Bloom", price: 149 }],
  [64, { name: "Party Pop Candle", price: 149 }],
  [65, { name: "Make a Wish Glow", price: 169 }],
  [66, { name: "Birthday Mini Quartet", price: 189 }],
  [67, { name: "Birthday Bloom Set of Six", price: 239 }]
]);

const json = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
};

async function readBody(req, maxBytes = 65536) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) throw Object.assign(new Error('Request is too large.'), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function readJson(req) {
  const raw = await readBody(req);
  try { return JSON.parse(raw.toString('utf8') || '{}'); }
  catch { throw Object.assign(new Error('Request body must be valid JSON.'), { status: 400 }); }
}

function requireProviders() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY) {
    throw Object.assign(new Error('Supabase is not configured on the server.'), { status: 503 });
  }
}

async function authenticatedUser(req) {
  requireProviders();
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) throw Object.assign(new Error('Please sign in first.'), { status: 401 });
  const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` }
  });
  if (!response.ok) throw Object.assign(new Error('Your session expired. Please sign in again.'), { status: 401 });
  return response.json();
}

async function supabaseRest(resource, { method = 'GET', body, prefer } = {}) {
  requireProviders();
  const headers = {
    apikey: SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
    'Content-Type': 'application/json'
  };
  if (prefer) headers.Prefer = prefer;
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${resource}`, {
    method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = data?.message || data?.details || 'Order storage request failed.';
    throw Object.assign(new Error(message), { status: 502 });
  }
  return data;
}

function razorpayReady() {
  return Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET);
}

async function razorpayRequest(endpoint, method = 'GET', body) {
  if (!razorpayReady()) throw Object.assign(new Error('Razorpay is not configured on the server.'), { status: 503 });
  const basic = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');
  const response = await fetch(`https://api.razorpay.com/v1/${endpoint}`, {
    method,
    headers: { Authorization: `Basic ${basic}`, 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data?.error?.description || 'Payment provider request failed.'), { status: 502 });
  return data;
}

function validDelivery(input) {
  if (!input || typeof input !== 'object') return null;
  const fields = ['name', 'phone', 'postal_code', 'address', 'city', 'state'];
  const value = {};
  for (const field of fields) {
    if (typeof input[field] !== 'string' || !input[field].trim() || input[field].length > 220) return null;
    value[field] = input[field].trim();
  }
  if (value.phone.replace(/\D/g, '').length < 7 || value.phone.replace(/\D/g, '').length > 15) return null;
  value.country = 'India';
  return value;
}

function verifyHex(expectedHex, receivedHex) {
  if (typeof receivedHex !== 'string' || !/^[a-f0-9]{64}$/i.test(receivedHex)) return false;
  const expected = Buffer.from(expectedHex, 'hex');
  const received = Buffer.from(receivedHex, 'hex');
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}

async function updateOrder(razorpayOrderId, patch) {
  return supabaseRest(`orders?razorpay_order_id=eq.${encodeURIComponent(razorpayOrderId)}`, {
    method: 'PATCH', body: { ...patch, updated_at: new Date().toISOString() }, prefer: 'return=minimal'
  });
}

async function handleApi(req, res, url) {
  if (['/api/create-order', '/api/verify-payment', '/api/razorpay-webhook'].includes(url.pathname)) {
    return json(res, 503, { error: 'Online payments are temporarily unavailable. Please contact Lume N Bloom to arrange payment.' });
  }

  if (req.method === 'GET' && url.pathname === '/api/config') {
    return json(res, 200, {
      supabaseUrl: SUPABASE_URL,
      supabaseAnonKey: SUPABASE_ANON_KEY,
      razorpayKeyId: RAZORPAY_KEY_ID,
      ready: Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && SUPABASE_SERVICE_ROLE_KEY && razorpayReady() && RAZORPAY_WEBHOOK_SECRET)
    });
  }

  if (req.method === 'POST' && url.pathname === '/api/create-order') {
    const user = await authenticatedUser(req);
    if (!razorpayReady()) throw Object.assign(new Error('Razorpay test keys are not configured.'), { status: 503 });
    const body = await readJson(req);
    const delivery = validDelivery(body.delivery);
    if (!delivery) throw Object.assign(new Error('Complete all delivery fields with a valid phone number.'), { status: 400 });
    if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 20) {
      throw Object.assign(new Error('Your bag is empty or has too many line items.'), { status: 400 });
    }
    const items = [];
    let amount = 0;
    for (const requested of body.items) {
      const product = PRODUCTS.get(Number(requested.id));
      const quantity = Number(requested.quantity);
      if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 500 || (product.price === null && !product.tiered)) {
        throw Object.assign(new Error('One of the items in your bag is invalid.'), { status: 400 });
      }
      if (product.colors && !product.colors.includes(requested.color)) throw Object.assign(new Error('Choose a listed candle colour.'), { status: 400 });
      if (!product.colors && requested.color) throw Object.assign(new Error('This candle does not have colour options.'), { status: 400 });
      if (product.colors && !product.colors.includes(requested.color)) throw Object.assign(new Error('Choose a listed candle colour.'), { status: 400 });
      if (!product.colors && requested.color) throw Object.assign(new Error('This candle does not have colour options.'), { status: 400 });
      if (product.colors && !product.colors.includes(requested.color)) throw Object.assign(new Error('Choose a listed candle colour.'), { status: 400 });
      if (!product.colors && requested.color) throw Object.assign(new Error('This candle does not have colour options.'), { status: 400 });
      if (product.colors && !product.colors.includes(requested.color)) throw Object.assign(new Error('Choose a listed candle colour.'), { status: 400 });
      if (!product.colors && requested.color) throw Object.assign(new Error('This candle does not have colour options.'), { status: 400 });
      if (product.colors && !product.colors.includes(requested.color)) throw Object.assign(new Error('Choose a listed candle colour.'), { status: 400 });
      if (!product.colors && requested.color) throw Object.assign(new Error('This candle does not have colour options.'), { status: 400 });
      if (product.colors && !product.colors.includes(requested.color)) throw Object.assign(new Error('Choose a listed candle colour.'), { status: 400 });
      if (!product.colors && requested.color) throw Object.assign(new Error('This candle does not have colour options.'), { status: 400 });
      if (product.colors && !product.colors.includes(requested.color)) throw Object.assign(new Error('Choose a listed candle colour.'), { status: 400 });
      if (!product.colors && requested.color) throw Object.assign(new Error('This candle does not have colour options.'), { status: 400 });
      if (product.colors && !product.colors.includes(requested.color)) throw Object.assign(new Error('Choose a listed candle colour.'), { status: 400 });
      if (!product.colors && requested.color) throw Object.assign(new Error('This candle does not have colour options.'), { status: 400 });
      if (product.colors && !product.colors.includes(requested.color)) throw Object.assign(new Error('Choose a listed candle colour.'), { status: 400 });
      if (!product.colors && requested.color) throw Object.assign(new Error('This candle does not have colour options.'), { status: 400 });
      if (product.colors && !product.colors.includes(requested.color)) throw Object.assign(new Error('Choose a listed candle colour.'), { status: 400 });
      if (!product.colors && requested.color) throw Object.assign(new Error('This candle does not have colour options.'), { status: 400 });
      if (product.colors && !product.colors.includes(requested.color)) throw Object.assign(new Error('Choose a listed candle colour.'), { status: 400 });
      if (!product.colors && requested.color) throw Object.assign(new Error('This candle does not have colour options.'), { status: 400 });
      if (product.colors && !product.colors.includes(requested.color)) throw Object.assign(new Error('Choose a listed candle colour.'), { status: 400 });
      if (!product.colors && requested.color) throw Object.assign(new Error('This candle does not have colour options.'), { status: 400 });
      const unitPrice = product.tiered ? quantity >= 26 ? 65 : quantity >= 10 ? 70 : 80 : product.price;
      items.push({ id: Number(requested.id), name: product.name, quantity, unit_price: unitPrice, ...(requested.color ? { color: requested.color } : {}) });
      amount += unitPrice * quantity * 100;
    }
    if (amount > 50000000) throw Object.assign(new Error('This order exceeds the demo checkout limit.'), { status: 400 });
    const receipt = `lnb-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const gatewayOrder = await razorpayRequest('orders', 'POST', { amount, currency: 'INR', receipt, notes: { user_id: user.id } });
    const stored = await supabaseRest('orders', {
      method: 'POST',
      body: {
        user_id: user.id, amount_paise: amount, currency: 'INR', items, delivery,
        status: 'pending', razorpay_order_id: gatewayOrder.id
      },
      prefer: 'return=representation'
    });
    if (!Array.isArray(stored) || !stored[0]) throw Object.assign(new Error('Could not save the order.'), { status: 502 });
    return json(res, 201, { amount: gatewayOrder.amount, currency: gatewayOrder.currency, razorpay_order_id: gatewayOrder.id });
  }

  if (req.method === 'POST' && url.pathname === '/api/verify-payment') {
    const user = await authenticatedUser(req);
    const body = await readJson(req);
    const orderId = body.razorpay_order_id;
    const paymentId = body.razorpay_payment_id;
    if (typeof orderId !== 'string' || typeof paymentId !== 'string' || !RAZORPAY_KEY_SECRET) {
      throw Object.assign(new Error('Payment confirmation is incomplete.'), { status: 400 });
    }
    const query = `orders?select=id,user_id,amount_paise,status,razorpay_order_id&razorpay_order_id=eq.${encodeURIComponent(orderId)}&user_id=eq.${encodeURIComponent(user.id)}&limit=1`;
    const rows = await supabaseRest(query);
    if (!Array.isArray(rows) || !rows[0]) throw Object.assign(new Error('Order not found for this account.'), { status: 404 });
    const signature = crypto.createHmac('sha256', RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest('hex');
    if (!verifyHex(signature, body.razorpay_signature)) throw Object.assign(new Error('Payment signature could not be verified.'), { status: 400 });
    const payment = await razorpayRequest(`payments/${encodeURIComponent(paymentId)}`);
    if (payment.order_id !== orderId || payment.amount !== rows[0].amount_paise || payment.currency !== 'INR') {
      throw Object.assign(new Error('Payment does not match this order amount.'), { status: 400 });
    }
    const status = payment.status === 'captured' ? 'paid' : payment.status === 'authorized' ? 'payment_verified' : 'payment_pending';
    await updateOrder(orderId, { status, razorpay_payment_id: paymentId });
    return json(res, 200, { verified: true, status, order_id: rows[0].id });
  }

  if (req.method === 'GET' && url.pathname === '/api/my-orders') {
    const user = await authenticatedUser(req);
    const rows = await supabaseRest(`orders?select=id,amount_paise,currency,items,status,created_at&user_id=eq.${encodeURIComponent(user.id)}&order=created_at.desc&limit=50`);
    return json(res, 200, { orders: rows || [] });
  }

  if (req.method === 'POST' && url.pathname === '/api/razorpay-webhook') {
    if (!RAZORPAY_WEBHOOK_SECRET) throw Object.assign(new Error('Webhook secret is not configured.'), { status: 503 });
    const raw = await readBody(req, 1024 * 1024);
    const expected = crypto.createHmac('sha256', RAZORPAY_WEBHOOK_SECRET).update(raw).digest('hex');
    if (!verifyHex(expected, req.headers['x-razorpay-signature'])) throw Object.assign(new Error('Invalid webhook signature.'), { status: 401 });
    const event = JSON.parse(raw.toString('utf8'));
    const payment = event.payload?.payment?.entity;
    const order = event.payload?.order?.entity;
    const orderId = payment?.order_id || order?.id;
    if (orderId && event.event === 'payment.captured') {
      await updateOrder(orderId, { status: 'paid', razorpay_payment_id: payment.id });
    } else if (orderId && event.event === 'payment.failed') {
      await updateOrder(orderId, { status: 'payment_failed', razorpay_payment_id: payment?.id || null });
    } else if (orderId && event.event === 'order.paid') {
      await updateOrder(orderId, { status: 'paid', ...(payment?.id ? { razorpay_payment_id: payment.id } : {}) });
    }
    return json(res, 200, { received: true });
  }

  return json(res, 404, { error: 'Not found.' });
}

function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Method not allowed.' });
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); }
  catch { return json(res, 400, { error: 'Invalid path.' }); }
  let relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  relative = path.normalize(relative);
  if (relative.startsWith('..') || relative.includes('..') || !(relative === 'index.html' || /^images[\\/][a-z0-9-]+\.(png|jpg|jpeg|webp)$/i.test(relative))) {
    return json(res, 404, { error: 'Not found.' });
  }
  const filePath = path.join(ROOT, relative);
  if (!filePath.startsWith(ROOT)) return json(res, 404, { error: 'Not found.' });
  fs.readFile(filePath, (error, content) => {
    if (error) return json(res, 404, { error: 'Not found.' });
    const ext = path.extname(filePath).toLowerCase();
    const types = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
    res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': ext === '.html' ? 'no-store' : 'public, max-age=86400' });
    res.end(req.method === 'HEAD' ? undefined : content);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
    return serveStatic(req, res, url);
  } catch (error) {
    const status = error.status || 500;
    if (status === 500) console.error('Request failed:', error.message);
    return json(res, status, { error: status === 500 ? 'The request could not be completed.' : error.message });
  }
});

server.listen(PORT, () => console.log(`Lume N Bloom storefront running at http://localhost:${PORT}`));
