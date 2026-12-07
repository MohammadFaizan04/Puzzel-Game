# Vercel Deployment & Google Play Store (TWA) Guide

**Photo Puzzle Master** is structured as a Progressive Web App (PWA) built with Vanilla ES Modules, IndexedDB, LocalStorage, and a Service Worker (`sw.js`), with Vercel headers (`vercel.json`) and Android Digital Asset Links template (`.well-known/assetlinks.json`).

> **Important Pre-Submission Note:** Local Android SDK build tools (`java`, `gradle`, `adb`, `android` CLI) are not installed in this development environment, so an `.aab` binary has **not** been compiled locally. Follow the steps below once deployed over HTTPS to generate, sign, and test your `.aab` before submitting to Google Play Console.

---

## Step 1: Deploy to HTTPS on Vercel

Trusted Web Activity (TWA) requires a verified **HTTPS** production origin serving `manifest.webmanifest`, `sw.js`, `icons/`, and `.well-known/assetlinks.json` with valid headers (`vercel.json` already sets `Content-Type` and `Cache-Control`).

### Option A — Vercel CLI
```bash
npm i -g vercel
vercel --prod
```

### Option B — GitHub Integration (Recommended)
1. Commit and push all production files to your GitHub repository.
2. Open [vercel.com](https://vercel.com), click **Add New Project**, and import your repository.
3. Keep Framework Preset as **Other** (no build step required; root static files are served directly).
4. Click **Deploy** and note your HTTPS URL (for example, `https://photo-puzzle-master.vercel.app`).

After deployment, verify these URLs open cleanly in your browser:
- `https://<your-domain>/manifest.webmanifest`
- `https://<your-domain>/sw.js`
- `https://<your-domain>/.well-known/assetlinks.json`
- `https://<your-domain>/privacy-policy.html`

---

## Step 2: Generate Signed Android App Bundle (`.aab`)

### Option A — PWABuilder (No Android Studio Required)
1. Go to [https://www.pwabuilder.com/](https://www.pwabuilder.com/).
2. Enter your deployed **HTTPS Vercel URL** and click **Start**.
3. Open **Package For Stores → Android (Google Play) → Options**:
   - **Package ID**: `com.photopuzzlemaster.app`
   - **App Name**: `Photo Puzzle Master`
   - **Launcher Name**: `Photo Puzzle`
   - **Display Mode**: `standalone`
   - **Fallback Behavior**: `customtabs`
4. Generate and download the store package ZIP containing:
   - Signed `.aab` (upload to Play Console)
   - Test `.apk` (install on physical Android device)
   - Generated signing key + SHA-256 fingerprint

### Option B — Bubblewrap CLI
```bash
npm i -g @bubblewrap/cli
bubblewrap init --manifest=https://<your-domain>/manifest.webmanifest
bubblewrap build
```

---

## Step 3: Configure Digital Asset Links (Remove Browser URL Bar)

Without valid Digital Asset Links, Android opens TWA with a visible Chrome Custom Tab address bar.

1. Copy the **SHA-256 certificate fingerprint** from your PWABuilder output, Play Console (**App Integrity → App signing key certificate**), or `keytool -list -v -keystore android.keystore`.
2. Open `.well-known/assetlinks.json` and replace the placeholder string with your uppercase colon-separated SHA-256 fingerprint:
   ```json
   [
     {
       "relation": ["delegate_permission/common.handle_all_urls"],
       "target": {
         "namespace": "android_app",
         "package_name": "com.photopuzzlemaster.app",
         "sha256_cert_fingerprints": [
           "AA:BB:CC:DD:..."
         ]
       }
     }
   ]
   ```
3. Redeploy to Vercel and verify `https://<your-domain>/.well-known/assetlinks.json` returns HTTP `200` with `application/json`.
4. Confirm verification with Google's Statement List Generator or test installing the signed `.apk` on a real Android device.

---

## Step 4: Monetization Architecture (Web vs. Native Android)

`js/ads.js` exports `AdsManager`, which enforces consent gating (`adsConsentGranted`), blocks ads on active gameplay/setup/upload screens (`play`, `setup`, `upload`), and accepts a real provider via `registerProvider(adapter)`.

- **Website / PWA:** Register a Google AdSense / GPT web adapter for `#ad-banner-slot` on non-gameplay views (`home`, `gallery`, `daily`, `settings`, `howto`, `about`).
- **Android TWA Limitation:** TWA runs inside Chrome Custom Tabs and **does not** expose the native Google Mobile Ads (AdMob) Android SDK directly.
- **If Native AdMob SDK Is Required:** Wrap the web app using **Capacitor** (`@capacitor/core` + `@capacitor-community/admob`) and register an adapter calling `AdMob.showBanner` / `AdMob.showRewardVideoAd` through `AdsManager.registerProvider(adapter)` rather than breaking active gameplay rules.

---

## Step 5: Pre-Submission Play Store Readiness Checklist

Do not mark the app as Play-Store-ready until every item below passes on your live HTTPS origin and target Android device:

- [ ] Site deployed over HTTPS (Vercel or equivalent) with valid TLS.
- [ ] `manifest.webmanifest`, `icons/icon-192.png`, `icons/icon-512.png`, and `icons/icon-maskable-512.png` pass Chrome DevTools **Application → Manifest** checks.
- [ ] `sw.js` activates cleanly and loads Home + Gallery + 8 offline presets with **Offline** mode toggled in DevTools.
- [ ] Signed `.aab` generated via PWABuilder / Bubblewrap with `com.photopuzzlemaster.app`.
- [ ] `.well-known/assetlinks.json` updated with final Play App Signing SHA-256 fingerprint and verified fullscreen without URL bar on a physical Android device.
- [ ] Privacy Policy URL (`https://<your-domain>/privacy-policy.html`) linked in Google Play Console and Data Safety form accurately reflects local-only IndexedDB image storage.
- [ ] Real-device touch drag-and-drop, pause modal, upload picker, Daily Challenge, and score persistence verified across portrait and landscape orientations.
