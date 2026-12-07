# Photo Puzzle Master

A responsive, offline-capable Jigsaw Photo Puzzle game built with **HTML5, CSS3, Vanilla JavaScript (ES Modules), Canvas 2D, IndexedDB, LocalStorage, and a Service Worker PWA shell**. Designed around a clean **Sunny Cream Nature** UI across Desktop, Mobile Web, installable PWA, and Android TWA packaging.

---

## Features

- **12 Dedicated App Screens**:
  1. Splash Screen (`#splash-screen`)
  2. Home Screen (`#view-home`) with Resume Saved Game & Daily Challenge promo card
  3. Photo Gallery (`#view-gallery`) with category filter chips & keyword search
  4. Upload & Image URL Import (`#view-upload`) with drag-and-drop and persistent Saved Uploads
  5. Puzzle Setup (`#view-setup`) with aspect-ratio preview, difficulty selection (`2×2` to `8×8`, highlighted presets `3×3`, `4×4`, `5×5`), and helper toggles
  6. Gameplay Screen (`#view-play`) with timer, move counter, live score, peek preview, hint highlighter, shuffle, reset, and numbers toggle
  7. Native `<dialog closedby="any">` Pause Menu (`#pause-dialog`)
  8. Victory Card (`#win-banner`) displayed below the completed board with best-score badge, confetti celebration, Play Again, and Next Level
  9. Settings Screen (`#view-settings`) for sound, numbers, preview, animations, ad consent, PWA install trigger, and data reset
  10. How to Play Screen (`#view-howto`)
  11. Daily Challenge Screen (`#view-daily`) with deterministic date-based puzzle selection (`js/daily.js`), countdown timer, and local completion records
  12. About & Privacy Policy (`#view-about` and standalone [`privacy-policy.html`](privacy-policy.html))
- **Puzzle Gameplay**:
  - 0ms single-slot DOM swapping with unified Pointer Events (mouse + touch drag-and-drop + ghost preview + tap-to-swap + keyboard navigation).
  - Aspect-ratio-locked puzzle board supporting `1:1`, `3:4`, `4:3`, `9:16`, and `16:9` images without cropping.
  - Zero obstructive checkmarks on placed tiles; clean `1px` gaps during play collapsing to `0px` on completion.
  - 12 built-in offline SVG artworks (`js/presets.js`) + external links via `image-links.js` (auto-cached when online & filtered cleanly offline) + local Canvas 2D optimized photo uploads (`optimizeImageWithCanvas`).

---

## Project Architecture

```text
.
├── index.html                  # Main 12-screen SPA shell
├── gallery.html                # Standalone Photo Gallery & Quick Play page
├── privacy-policy.html         # Standalone Privacy Policy page
├── style.css                   # Responsive Sunny Cream Nature theme + safe-area mobile layout
├── manifest.webmanifest        # PWA Manifest (standalone, maskable icons, shortcuts)
├── sw.js                       # Offline-first Service Worker & runtime image cache
├── vercel.json                 # Vercel MIME Content-Type & cache headers
├── image-links.js              # Curated remote photo link list
├── gallery-game.js             # Controller for gallery.html using shared ES modules
├── .well-known/
│   └── assetlinks.json         # Android TWA Digital Asset Links template
├── icons/
│   ├── icon-192.png
│   ├── icon-512.png
│   └── icon-maskable-512.png
└── js/
    ├── app.js                  # Main SPA controller (PhotoPuzzleApp)
    ├── puzzle-engine.js        # Canvas optimization, scoring, timer, drag/tap PuzzleEngine
    ├── db.js                   # Versioned IndexedDB wrapper (PhotoPuzzleMasterDB v1)
    ├── storage.js              # Versioned LocalStorage preferences (ppm_settings_v1)
    ├── daily.js                # Deterministic date-seeded Daily Challenge logic
    ├── presets.js              # 8 offline SVG puzzles + ratio/link helpers
    ├── ads.js                  # Modular non-intrusive AdsManager (blocked during gameplay)
    ├── sound.js                # Web Audio API SoundManager
    └── confetti.js             # Canvas 2D ConfettiCannon
```

---

## Data Persistence

- **IndexedDB (`PhotoPuzzleMasterDB`, v1 — `js/db.js`)** with automatic in-memory fallback:
  - `uploadedImages`: User uploaded device photos (stored strictly on-device) and imported image URLs
  - `gameProgress`: Active in-progress puzzle board state for Resume Game
  - `bestScores`: High score, fastest time, and lowest moves keyed by grid size
  - `dailyRecords`: Per-date completion state, attempts, best score, and best time
  - `gameHistory`: Recent completed puzzle log
- **LocalStorage (`ppm_settings_v1` — `js/storage.js`)**:
  - Sound effects toggle, show numbers default, thumbnail preview default, animations toggle, last chosen grid size, and ad consent preference.

---

## Local Development

Because the app uses ES Modules (`type="module"`) and a Service Worker (`sw.js`), serve over HTTP rather than `file://`:

```bash
python -m http.server 8085
# or
npx serve . -p 8085
```

Then open `http://localhost:8085` (Desktop or DevTools Mobile Emulation).

---

## Monetization Integration

`AdsManager` in `js/ads.js` contains **no fake ads** and never injects banners into `play`, `setup`, or `upload` views. Register a real Web or Capacitor AdMob adapter via `ads.registerProvider(adapter)` when ready for production monetization.

---

## Deployment & Android Packaging

See [`PLAY_STORE_GUIDE.md`](PLAY_STORE_GUIDE.md) for complete Vercel HTTPS deployment, PWABuilder / Bubblewrap `.aab` generation, Digital Asset Links SHA-256 verification, and Google Play Console instructions.
