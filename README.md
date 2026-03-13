# CampusRide — Metro Ticket App

College to Metro (700m) ticket booking with UPI payment auto-detection.

## Files
```
metro-ticket/
├── index.html      ← Main app
├── style.css       ← All styles
├── app.js          ← All logic
├── netlify.toml    ← Netlify config
├── vercel.json     ← Vercel config
└── README.md
```

## Deploy to Netlify (Free)
1. Go to https://netlify.com → Sign up free
2. Drag and drop the entire `metro-ticket/` folder onto the Netlify dashboard
3. Your app is live in 30 seconds! ✅

## Deploy to Vercel (Free)
1. Go to https://vercel.com → Sign up free
2. Install Vercel CLI: `npm i -g vercel`
3. Run `vercel` inside the `metro-ticket/` folder
4. Done ✅

## How Auto-Detection Works
When a student taps GPay/PhonePe:
1. Their UPI app opens with ₹10 pre-filled to `abdul2007abcd-1@oksbi`
2. App switches to "Waiting for Payment" screen
3. Three browser events are watched simultaneously:
   - `visibilitychange` — fires when student returns to browser tab
   - `pageshow`         — fires on back-navigation (bfcache)
   - `focus`            — fires on Android when browser regains focus
4. If student was away ≥ 4 seconds → ticket is generated automatically

## Fallback (if auto-detect doesn't work)
Student can enter the UTR/Transaction ID shown in GPay after payment.

## Customise
Edit `app.js` line 1–5 to change UPI ID, amount, or payee name:
```js
const UPI_ID = 'abdul2007abcd-1@oksbi';  // ← your UPI ID
const AMOUNT = '10';                       // ← ticket price
const PAYEE  = 'CampusRide';              // ← your name
```
