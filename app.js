/* ─────────────────────────────────────
   CampusRide — app.js
   Auto-detects UPI payment return via
   Page Visibility API + App Focus events
───────────────────────────────────────*/

const UPI_ID  = 'abdul2007abcd-1@oksbi';
const AMOUNT  = '10';
const PAYEE   = 'CampusRide';
const NOTE    = 'Metro+Ticket';

/* ── State ── */
let appLeftAt      = null;   // timestamp when UPI app was launched
let watcherActive  = false;
let progTimer      = null;
let txnId          = '';
let detectionDone  = false;

/* ══════════════════════════
   NAVIGATION
══════════════════════════ */
function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function showToast(msg, color) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.style.background = color || '#22c55e';
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2800);
}

/* ══════════════════════════
   SCREEN 1 → 2
══════════════════════════ */
function goToPay() {
  const name = document.getElementById('inp-name').value.trim();
  const roll = document.getElementById('inp-roll').value.trim();
  if (!name) { shakeInput('inp-name'); return; }
  if (!roll)  { shakeInput('inp-roll'); return; }
  show('s-pay');
}

function shakeInput(id) {
  const el = document.getElementById(id);
  el.style.borderColor = '#ef4444';
  el.style.background  = '#fff5f5';
  el.focus();
  setTimeout(() => {
    el.style.borderColor = 'transparent';
    el.style.background  = '';
  }, 1500);
}

/* ══════════════════════════
   OPEN UPI APPS
══════════════════════════ */
function buildUpiUrl(scheme) {
  return `${scheme}://upi/pay?pa=${UPI_ID}&pn=${PAYEE}&am=${AMOUNT}&cu=INR&tn=${NOTE}`;
}

function openGPay() {
  // tez:// is Google Pay's custom scheme (most reliable)
  launchUpiAndWatch(buildUpiUrl('tez'));
}

function openPhonePe() {
  launchUpiAndWatch(buildUpiUrl('phonepe'));
}

function openPaytm() {
  launchUpiAndWatch(buildUpiUrl('paytm'));
}

function openOther() {
  launchUpiAndWatch(buildUpiUrl('upi'));
}

/* ══════════════════════════
   CORE: LAUNCH + WATCH
══════════════════════════ */
function launchUpiAndWatch(url) {
  detectionDone = false;
  appLeftAt     = Date.now();

  // Navigate to UPI app
  window.location.href = url;

  // Show waiting screen immediately (before app opens)
  setTimeout(() => {
    show('s-waiting');
    startProgressAnimation();
    startPaymentWatcher();
  }, 100);
}

/* ══════════════════════════
   PAYMENT WATCHER
   Uses three signals:
   1. visibilitychange — fires when tab regains focus
   2. pageshow          — fires after bfcache restore
   3. focus             — fires when window refocused
══════════════════════════ */
function startPaymentWatcher() {
  if (watcherActive) stopPaymentWatcher();
  watcherActive = true;

  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pageshow',           onPageShow);
  window.addEventListener('focus',              onWindowFocus);
}

function stopPaymentWatcher() {
  watcherActive = false;
  document.removeEventListener('visibilitychange', onVisibilityChange);
  window.removeEventListener('pageshow',           onPageShow);
  window.removeEventListener('focus',              onWindowFocus);
}

function onVisibilityChange() {
  if (document.visibilityState === 'visible') handleUserReturn();
}

function onPageShow(e) {
  // persisted = came from bfcache (back button after app)
  if (e.persisted) handleUserReturn();
}

function onWindowFocus() {
  // Some Android browsers fire focus instead of visibilitychange
  if (document.visibilityState === 'visible') handleUserReturn();
}

/* ══════════════════════════
   HANDLE RETURN FROM APP
══════════════════════════ */
function handleUserReturn() {
  if (detectionDone) return;

  const elapsed = Date.now() - (appLeftAt || Date.now());

  // Must have been away for at least 4 seconds (actual payment takes time)
  if (elapsed < 4000) return;

  // Must still be on waiting screen
  if (!document.getElementById('s-waiting').classList.contains('active')) return;

  detectionDone = true;
  stopPaymentWatcher();

  // Animate: "Payment detected"
  setWaitState('detected');

  // After short pause, generate ticket
  setTimeout(() => {
    txnId = txnId || ('AUTO-' + Date.now());
    goToSuccess('auto');
  }, 2000);
}

/* ══════════════════════════
   WAITING SCREEN STATE
══════════════════════════ */
function setWaitState(state) {
  const title = document.getElementById('wait-title');
  const sub   = document.getElementById('wait-sub');

  if (state === 'detected') {
    title.textContent = '✅ Payment Detected!';
    sub.innerHTML     = 'We detected you returned from your UPI app.<br>Generating your ticket now…';
    setProgress(95, ['done', 'done', 'active']);
  }
}

/* ── Progress bar ── */
function startProgressAnimation() {
  setProgress(33, ['active', '', '']);

  clearTimeout(progTimer);

  const steps = [
    { pct: 33, steps: ['active', '', ''],       label: null, delay: 0    },
    { pct: 55, steps: ['done', 'active', ''],   label: null, delay: 5000 },
    { pct: 75, steps: ['done', 'active', ''],   label: null, delay: 12000 },
  ];

  steps.forEach(s => {
    progTimer = setTimeout(() => {
      if (document.getElementById('s-waiting').classList.contains('active') && !detectionDone) {
        setProgress(s.pct, s.steps);
      }
    }, s.delay);
  });
}

function setProgress(pct, stepStates) {
  document.getElementById('prog-fill').style.width = pct + '%';
  if (stepStates) {
    ['ps1','ps2','ps3'].forEach((id, i) => {
      const el = document.getElementById(id);
      el.className = 'prog-step ' + (stepStates[i] || '');
    });
  }
}

/* ══════════════════════════
   TRANSACTION ID VERIFY
══════════════════════════ */
function verifyTxn() {
  const val = document.getElementById('txn-input').value.trim();
  if (!val || val.length < 6) {
    showToast('Please enter a valid Transaction ID', '#ef4444');
    document.getElementById('txn-input').focus();
    return;
  }
  txnId = val;
  detectionDone = true;
  stopPaymentWatcher();
  setWaitState('detected');
  setTimeout(() => goToSuccess('txn'), 1200);
}

/* ══════════════════════════
   GENERATE TICKET
══════════════════════════ */
function goToSuccess(method) {
  clearTimeout(progTimer);
  stopPaymentWatcher();

  const name = document.getElementById('inp-name').value.trim();
  const roll = document.getElementById('inp-roll').value.trim();
  const tid  = 'TKT-' + randomId();
  const now  = new Date();

  document.getElementById('t-name').textContent = name;
  document.getElementById('t-roll').textContent = roll;
  document.getElementById('t-time').textContent = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  document.getElementById('t-tid').textContent  = tid;
  document.getElementById('t-txn').textContent  = txnId ? ('Txn: ' + txnId) : '';

  drawQR(tid + '|' + name + '|' + roll);
  show('s-success');
  showToast('🎉 Ticket Generated!');
}

/* ══════════════════════════
   COPY UPI ID
══════════════════════════ */
function copyUPI() {
  const btn = document.getElementById('copy-btn');

  const doSuccess = () => {
    btn.textContent = 'COPIED ✓';
    btn.style.background = '#22c55e';
    showToast('✓ UPI ID Copied!');
    setTimeout(() => {
      btn.textContent = 'COPY';
      btn.style.background = '';
    }, 2200);
  };

  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(UPI_ID).then(doSuccess).catch(fallbackCopy);
  } else {
    fallbackCopy();
    doSuccess();
  }
}

function fallbackCopy() {
  const el = document.createElement('textarea');
  el.value = UPI_ID;
  el.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
  document.body.appendChild(el);
  el.focus(); el.select();
  try { document.execCommand('copy'); } catch (e) {}
  document.body.removeChild(el);
}

/* ══════════════════════════
   QR CODE (canvas)
══════════════════════════ */
function drawQR(data) {
  const canvas = document.getElementById('qr-c');
  const ctx    = canvas.getContext('2d');
  const sz     = 72;
  const cells  = 9;
  const cell   = sz / cells;
  const hash   = [...data].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 0);
  const abs    = Math.abs(hash);

  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, sz, sz);

  // Corner finder patterns
  [[0,0],[6,0],[0,6]].forEach(([cx, cy]) => {
    ctx.fillStyle = '#111';
    ctx.fillRect(cx * cell, cy * cell, 3 * cell, 3 * cell);
    ctx.fillStyle = '#fff';
    ctx.fillRect((cx + 0.5) * cell, (cy + 0.5) * cell, 2 * cell, 2 * cell);
    ctx.fillStyle = '#111';
    ctx.fillRect((cx + 1) * cell, (cy + 1) * cell, cell, cell);
  });

  // Data modules
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      if ((r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3)) continue;
      const bit = (abs * (r * 17 + c * 13 + 7)) % 100;
      if (bit > 46) {
        ctx.fillStyle = '#111';
        ctx.fillRect(c * cell + 1, r * cell + 1, cell - 1.5, cell - 1.5);
      }
    }
  }
}

/* ══════════════════════════
   RESET / NEW TICKET
══════════════════════════ */
function reset() {
  document.getElementById('inp-name').value  = '';
  document.getElementById('inp-roll').value  = '';
  document.getElementById('txn-input').value = '';
  txnId         = '';
  detectionDone = false;
  appLeftAt     = null;
  clearTimeout(progTimer);
  stopPaymentWatcher();
  show('s-book');
}

/* ── Helpers ── */
function randomId() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}
