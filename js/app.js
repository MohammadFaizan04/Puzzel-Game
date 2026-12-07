import { loadSettings, saveSettings, resetSettings } from './storage.js';
import { GameDB } from './db.js';
import { PRESETS, svgToDataUrl, getRatioLabel, parseImageLinks } from './presets.js';
import {
    getTodayDateKey,
    getDailyPuzzleInfo,
    createDeterministicDailyTiles,
    getTimeUntilNextChallenge
} from './daily.js';
import { AdsManager } from './ads.js';
import { SoundManager } from './sound.js';
import { ConfettiCannon } from './confetti.js';
import { PuzzleEngine, optimizeImageWithCanvas, formatTime } from './puzzle-engine.js';

class PhotoPuzzleApp {
    constructor() {
        this.settings = loadSettings();
        this.sound = new SoundManager(this.settings.soundEnabled);
        this.confetti = new ConfettiCannon(document.getElementById('confetti-canvas'));
        this.ads = new AdsManager({ consentGranted: this.settings.adsConsentGranted });

        this.currentView = 'home';
        this.previousView = 'home';
        this.activeGalleryFilter = 'all';

        const initialPreset = PRESETS[4] || PRESETS[0];
        this.selectedPhoto = {
            url: svgToDataUrl(initialPreset.svg),
            width: initialPreset.width,
            height: initialPreset.height,
            title: initialPreset.name,
            isDaily: false,
            dailyDate: null
        };
        this.selectedGridSize = this.settings.lastDifficulty || 3;
        this.dailyGridSize = 3;

        this.galleryItems = [];
        this.uploadedItems = [];

        this.cacheDOM();
        this.applySettingsToUI();
        this.initEngine();
        this.initHomeAndDaily();
        this.bindAllEvents();
        this.initPWAAndDialogs();
        this.initScrollAnimations();

        this.dismissSplash();
        this.refreshPersistentData();
        this.syncGallerySources(true);
        this.switchView('home');
    }

    cacheDOM() {
        this.splashEl = document.getElementById('splash-screen');
        this.offlineBanner = document.getElementById('offline-status-banner');
        this.adBannerSlot = document.getElementById('ad-banner-slot');

        this.views = {
            home: document.getElementById('view-home'),
            gallery: document.getElementById('view-gallery'),
            upload: document.getElementById('view-upload'),
            setup: document.getElementById('view-setup'),
            play: document.getElementById('view-play'),
            daily: document.getElementById('view-daily'),
            settings: document.getElementById('view-settings'),
            howto: document.getElementById('view-howto'),
            about: document.getElementById('view-about')
        };

        // Header
        this.logoHomeLink = document.getElementById('logo-home-link');
        this.soundToggle = document.getElementById('sound-toggle');
        this.soundIcon = document.getElementById('sound-icon');

        // Home
        this.resumeBanner = document.getElementById('resume-banner');
        this.resumeThumb = document.getElementById('resume-thumb');
        this.resumeMeta = document.getElementById('resume-meta');
        this.heroPreviewImg = document.getElementById('hero-preview-img');
        this.popularGrid = document.getElementById('popular-presets-grid');
        this.btnHomeBrowseGallery = document.getElementById('btn-home-browse-gallery');
        this.homeDailyThumb = document.getElementById('home-daily-thumb');
        this.homeDailyStatus = document.getElementById('home-daily-status');
        this.homeDailyMeta = document.getElementById('home-daily-meta');

        // Gallery
        this.galleryHeading = document.getElementById('gallery-heading');
        this.gallerySearch = document.getElementById('gallery-search-input');
        this.galleryFilters = document.getElementById('gallery-filters');
        this.galleryGrid = document.getElementById('gallery-grid');

        // Upload Screen
        this.uploadZone = document.getElementById('upload-zone');
        this.fileInput = document.getElementById('file-upload');
        this.urlInput = document.getElementById('image-url-input');
        this.btnLoadUrl = document.getElementById('btn-load-url');
        this.urlFeedback = document.getElementById('url-feedback');
        this.savedUploadsGrid = document.getElementById('saved-uploads-grid');
        this.savedUploadsCount = document.getElementById('saved-uploads-count');

        // Setup Screen
        this.previewImg = document.getElementById('preview-image');
        this.ratioBadge = document.getElementById('ratio-badge');
        this.setupBestScore = document.getElementById('setup-best-score');
        this.togglePreviewCheck = document.getElementById('toggle-preview');

        // Play & Victory
        this.miniPreviewThumb = document.getElementById('mini-preview-thumb');
        this.miniPreviewImg = document.getElementById('mini-preview-img');
        this.quickNumBtn = document.getElementById('btn-quick-numbers');
        this.peekBtn = document.getElementById('btn-peek');
        this.winBanner = document.getElementById('win-banner');
        this.winSubtitle = document.getElementById('win-subtitle');
        this.winRecordBadge = document.getElementById('win-record-badge');
        this.winTime = document.getElementById('win-time');
        this.winMoves = document.getElementById('win-moves');
        this.winScore = document.getElementById('win-score');
        this.winGrid = document.getElementById('win-grid');

        // Daily Screen
        this.dailyPreviewImg = document.getElementById('daily-preview-img');
        this.dailyDateBadge = document.getElementById('daily-date-badge');
        this.dailyPuzzleTitle = document.getElementById('daily-puzzle-title');
        this.dailyStatusChip = document.getElementById('daily-status-chip');
        this.dailyCountdownPill = document.getElementById('daily-countdown-pill');
        this.dailyBestScore = document.getElementById('daily-best-score');
        this.dailyBestTime = document.getElementById('daily-best-time');
        this.dailyAttempts = document.getElementById('daily-attempts');
        this.dailyHistoryList = document.getElementById('daily-history-list');

        // Settings Screen
        this.prefSound = document.getElementById('pref-sound');
        this.prefNumbers = document.getElementById('pref-numbers');
        this.prefPreview = document.getElementById('pref-preview');
        this.prefAnimations = document.getElementById('pref-animations');
        this.prefAdsConsent = document.getElementById('pref-ads-consent');
        this.btnClearData = document.getElementById('btn-clear-data');
        this.settingsFeedback = document.getElementById('settings-feedback');

        // Pause Dialog
        this.pauseDialog = document.getElementById('pause-dialog');

        // Bottom Nav
        this.navButtons = {
            home: document.getElementById('nav-home'),
            gallery: document.getElementById('nav-gallery'),
            daily: document.getElementById('nav-daily'),
            settings: document.getElementById('nav-settings')
        };
    }

    dismissSplash() {
        if (!this.splashEl) return;
        const hide = () => this.splashEl.classList.add('hidden');
        this.splashEl.addEventListener('click', hide);
        setTimeout(hide, 420);
    }

    initEngine() {
        this.engine = new PuzzleEngine({
            boardEl: document.getElementById('puzzle-board'),
            boardWrapperEl: document.getElementById('puzzle-board-wrapper'),
            timeEl: document.getElementById('time-display'),
            movesEl: document.getElementById('moves-display'),
            placedEl: document.getElementById('placed-display'),
            scoreEl: document.getElementById('score-display'),
            progressFillEl: document.getElementById('progress-fill'),
            sound: this.sound,
            confetti: {
                fire: () => {
                    if (this.settings.animationsEnabled) this.confetti.fire();
                }
            },
            onStateChange: (snapshot) => {
                GameDB.saveGameProgress(snapshot).then(() => this.refreshResumeBanner());
            },
            onWin: (result) => this.handleVictory(result)
        });
    }

    applySettingsToUI() {
        this.sound.enabled = this.settings.soundEnabled;
        if (this.soundToggle) this.soundToggle.setAttribute('aria-pressed', String(this.settings.soundEnabled));

        if (this.prefSound) this.prefSound.checked = this.settings.soundEnabled;
        if (this.prefNumbers) this.prefNumbers.checked = this.settings.showNumbers;
        if (this.prefPreview) this.prefPreview.checked = this.settings.previewEnabled;
        if (this.prefAnimations) this.prefAnimations.checked = this.settings.animationsEnabled;
        if (this.prefAdsConsent) this.prefAdsConsent.checked = this.settings.adsConsentGranted;

        document.body.classList.toggle('reduce-animations', !this.settings.animationsEnabled);
        document.body.classList.toggle('show-numbers', this.settings.showNumbers);
        if (this.togglePreviewCheck) this.togglePreviewCheck.checked = this.settings.previewEnabled;
        if (this.miniPreviewThumb) this.miniPreviewThumb.classList.toggle('hidden', !this.settings.previewEnabled);
        this.syncQuickNumberButton();

        document.querySelectorAll('.grid-btn').forEach(btn => {
            btn.classList.toggle('active', parseInt(btn.dataset.size, 10) === this.selectedGridSize);
        });
    }

    syncQuickNumberButton() {
        if (!this.quickNumBtn) return;
        const on = document.body.classList.contains('show-numbers');
        this.quickNumBtn.classList.toggle('active', on);
        this.quickNumBtn.innerHTML = `<svg class="ui-svg" aria-hidden="true"><use href="#ico-hash"/></svg><span class="action-label">${on ? 'Numbers: <b>ON</b>' : 'Numbers'}</span>`;
    }

    switchView(viewName) {
        if (!this.views[viewName]) return;
        if (this.currentView === 'play' && viewName !== 'play') {
            this.engine.pause();
        }
        if (viewName !== 'setup') {
            this.previousView = this.currentView;
        }
        this.currentView = viewName;

        Object.entries(this.views).forEach(([key, el]) => {
            el?.classList.toggle('active', key === viewName);
        });
        document.body.classList.toggle('is-playing', viewName === 'play');

        Object.entries(this.navButtons).forEach(([key, btn]) => {
            if (!btn) return;
            if (key === viewName) btn.setAttribute('aria-current', 'page');
            else btn.removeAttribute('aria-current');
        });

        this.ads.syncViewBanner(viewName, this.adBannerSlot);
        window.scrollTo(0, 0);
    }

    initHomeAndDaily() {
        if (this.heroPreviewImg) this.heroPreviewImg.src = this.selectedPhoto.url;
        this.renderPopularPresets();
        this.renderDailyChallengeUI();
        setInterval(() => this.updateDailyCountdown(), 1000);
    }

    renderPopularPresets() {
        if (!this.popularGrid) return;
        this.popularGrid.innerHTML = '';
        const picks = [PRESETS[4], PRESETS[5], PRESETS[6], PRESETS[2]].filter(Boolean);
        picks.forEach(preset => {
            const url = svgToDataUrl(preset.svg);
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'photo-thumb-card';
            card.innerHTML = `
                <img src="${url}" alt="${preset.name}">
                <span class="photo-check-badge" aria-hidden="true">✓</span>
                <span class="photo-thumb-label">${preset.name}</span>
            `;
            card.addEventListener('click', () => {
                this.sound.playSelect();
                this.openSetupWithPhoto({
                    url,
                    width: preset.width,
                    height: preset.height,
                    title: preset.name
                });
            });
            this.popularGrid.appendChild(card);
        });
    }

    async refreshPersistentData() {
        await Promise.all([
            this.refreshResumeBanner(),
            this.refreshSavedUploads(),
            this.refreshDailyRecordsUI(),
            this.refreshSetupBestScore()
        ]);
    }

    async refreshResumeBanner() {
        if (!this.resumeBanner) return;
        const saved = await GameDB.getGameProgress();
        if (!saved || !saved.tiles || !saved.imageUrl) {
            this.resumeBanner.hidden = true;
            return;
        }
        this.resumeBanner.hidden = false;
        if (this.resumeThumb) this.resumeThumb.src = saved.imageUrl;
        if (this.resumeMeta) {
            this.resumeMeta.textContent = `${saved.gridSize}×${saved.gridSize} • ${saved.moves || 0} moves • ${formatTime(saved.seconds || 0)}`;
        }
    }

    async refreshSavedUploads() {
        this.uploadedItems = await GameDB.getUploadedImages();
        if (this.savedUploadsCount) {
            this.savedUploadsCount.textContent = `${this.uploadedItems.length} saved`;
        }
        if (!this.savedUploadsGrid) return;

        if (this.uploadedItems.length === 0) {
            this.savedUploadsGrid.innerHTML = `<div style="grid-column:1/-1; color:var(--text-muted); font-size:0.86rem; text-align:center; padding:1rem;">No uploaded photos saved yet. Upload a photo above to reuse it offline anytime!</div>`;
        } else {
            this.savedUploadsGrid.innerHTML = '';
            this.uploadedItems.forEach(item => {
                const wrap = document.createElement('div');
                wrap.className = 'saved-upload-item';

                const card = document.createElement('button');
                card.type = 'button';
                card.className = 'photo-thumb-card';
                card.style.width = '100%';
                card.innerHTML = `
                    <img src="${item.dataUrl}" alt="${item.name}">
                    <span class="photo-thumb-label">${item.name}</span>
                `;
                card.addEventListener('click', () => {
                    this.sound.playSelect();
                    this.openSetupWithPhoto({
                        url: item.dataUrl,
                        width: item.width,
                        height: item.height,
                        title: item.name
                    });
                });

                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'btn-delete-upload';
                delBtn.title = 'Remove saved photo';
                delBtn.setAttribute('aria-label', `Delete ${item.name}`);
                delBtn.textContent = '✕';
                delBtn.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    await GameDB.deleteUploadedImage(item.id);
                    await this.refreshSavedUploads();
                    this.syncGallerySources(true);
                });

                wrap.appendChild(card);
                wrap.appendChild(delBtn);
                this.savedUploadsGrid.appendChild(wrap);
            });
        }
    }

    async syncGallerySources(silent = false) {
        const presetItems = PRESETS.map(p => ({
            src: svgToDataUrl(p.svg),
            title: p.name,
            category: p.category,
            width: p.width,
            height: p.height
        }));

        const uploadGalleryItems = (this.uploadedItems || []).map(u => ({
            src: u.dataUrl,
            title: u.name,
            category: 'My Uploads',
            width: u.width,
            height: u.height
        }));

        let linkItems = [];
        try {
            const url = navigator.onLine === false ? 'image-links.js' : ('image-links.js?t=' + Date.now());
            const res = await fetch(url);
            if (res.ok) {
                const text = await res.text();
                linkItems = parseImageLinks(text);
            }
        } catch {
            // Gracefully ignore when offline without previously cached image-links.js
        }

        // In Offline Mode, keep only built-in presets, local uploads, AND external URLs actually present in Cache Storage
        if (navigator.onLine === false && linkItems.length > 0 && 'caches' in window) {
            const checks = await Promise.all(
                linkItems.map(async (item) => {
                    try {
                        const hit = await caches.match(item.src);
                        return hit ? item : null;
                    } catch {
                        return null;
                    }
                })
            );
            linkItems = checks.filter(Boolean);
        } else if (navigator.onLine === false) {
            linkItems = [];
        } else if (linkItems.length > 0) {
            this.precacheExternalGallery(linkItems.map(i => i.src));
        }

        this.galleryItems = [...uploadGalleryItems, ...presetItems, ...linkItems];

        if (this.galleryHeading) {
            this.galleryHeading.textContent = `Photo Gallery (${this.galleryItems.length})`;
        }

        this.buildGalleryFilters();
        this.renderGalleryGrid(this.activeGalleryFilter, this.gallerySearch ? this.gallerySearch.value.trim() : '');
        if (!silent) this.sound.playSelect();
    }

    precacheExternalGallery(urls) {
        if (navigator.onLine === false || navigator.connection?.saveData) return;
        const run = () => {
            if (navigator.serviceWorker?.controller) {
                navigator.serviceWorker.controller.postMessage({ type: 'CACHE_GALLERY_URLS', urls });
            }
        };
        if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 3000 });
        else setTimeout(run, 1500);
    }

    buildGalleryFilters() {
        if (!this.galleryFilters) return;
        const categories = [];
        const seen = new Set();

        this.galleryItems.forEach(item => {
            if (item.category && !seen.has(item.category.toLowerCase())) {
                seen.add(item.category.toLowerCase());
                categories.push(item.category);
            }
        });

        this.galleryFilters.innerHTML = '';
        const addChip = (label, filterVal) => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = `gallery-chip ${this.activeGalleryFilter === filterVal ? 'active' : ''}`;
            chip.dataset.filter = filterVal;
            chip.textContent = label;
            this.galleryFilters.appendChild(chip);
        };

        addChip(`All (${this.galleryItems.length})`, 'all');
        categories.forEach(cat => {
            const count = this.galleryItems.filter(i => i.category === cat).length;
            addChip(`${cat} (${count})`, cat);
        });
    }

    renderGalleryGrid(filter, search) {
        if (!this.galleryGrid) return;
        this.galleryGrid.innerHTML = '';
        const searchLower = (search || '').toLowerCase();

        const filtered = this.galleryItems.filter(item => {
            const matchesFilter = filter === 'all' || item.category.toLowerCase() === filter.toLowerCase();
            const matchesSearch = !searchLower || item.title.toLowerCase().includes(searchLower) || item.category.toLowerCase().includes(searchLower);
            return matchesFilter && matchesSearch;
        });

        if (filtered.length === 0) {
            this.galleryGrid.innerHTML = `<div style="grid-column:1/-1; text-align:center; color:var(--text-muted); padding:2rem; font-weight:700;">No photos match your filter.</div>`;
            return;
        }

        filtered.forEach(item => {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = `photo-thumb-card ${item.src === this.selectedPhoto.url ? 'active' : ''}`;
            card.innerHTML = `
                <img src="${item.src}" alt="${item.title}" loading="lazy" onerror="this.onerror=null;this.parentElement.style.opacity='0.45';">
                <span class="photo-check-badge" aria-hidden="true">✓</span>
                <span class="photo-thumb-label">${item.title}</span>
            `;
            card.addEventListener('click', () => {
                this.sound.playSelect();
                if (item.width && item.height) {
                    this.openSetupWithPhoto({ url: item.src, width: item.width, height: item.height, title: item.title });
                } else {
                    const img = new Image();
                    img.onload = () => this.openSetupWithPhoto({ url: item.src, width: img.naturalWidth, height: img.naturalHeight, title: item.title });
                    img.onerror = () => this.openSetupWithPhoto({ url: item.src, width: 800, height: 800, title: item.title });
                    img.src = item.src;
                }
            });
            this.galleryGrid.appendChild(card);
        });
    }

    openSetupWithPhoto({ url, width, height, title = 'Custom Photo', isDaily = false, dailyDate = null }) {
        this.selectedPhoto = { url, width, height, title, isDaily, dailyDate };
        if (this.previewImg) this.previewImg.src = url;
        if (this.ratioBadge) this.ratioBadge.textContent = getRatioLabel(width, height);
        if (this.miniPreviewImg) this.miniPreviewImg.src = url;
        this.refreshSetupBestScore();
        this.switchView('setup');
    }

    async refreshSetupBestScore() {
        if (!this.setupBestScore) return;
        const best = await GameDB.getBestScore(this.selectedGridSize);
        this.setupBestScore.textContent = best
            ? `Best (${this.selectedGridSize}×${this.selectedGridSize}): ${best.bestScore} pts`
            : `Best (${this.selectedGridSize}×${this.selectedGridSize}): --`;
    }

    renderDailyChallengeUI() {
        const info = getDailyPuzzleInfo();
        if (this.homeDailyThumb) this.homeDailyThumb.src = info.imageUrl;
        if (this.dailyPreviewImg) this.dailyPreviewImg.src = info.imageUrl;
        if (this.dailyDateBadge) this.dailyDateBadge.textContent = info.date;
        if (this.dailyPuzzleTitle) this.dailyPuzzleTitle.textContent = info.title;
        this.updateDailyCountdown();
    }

    updateDailyCountdown() {
        const countdown = getTimeUntilNextChallenge();
        if (this.dailyCountdownPill) {
            this.dailyCountdownPill.textContent = `Next: ${countdown}`;
        }
        const info = getDailyPuzzleInfo();
        if (this.homeDailyMeta) {
            this.homeDailyMeta.textContent = `${info.title} • Next puzzle in ${countdown}`;
        }
    }

    async refreshDailyRecordsUI() {
        const todayKey = getTodayDateKey();
        const todayRec = await GameDB.getDailyRecord(todayKey);

        if (this.homeDailyStatus) {
            if (todayRec?.completed) {
                this.homeDailyStatus.textContent = `Solved (${todayRec.bestScore})`;
                this.homeDailyStatus.className = 'status-chip done';
            } else {
                this.homeDailyStatus.textContent = 'Ready Today';
                this.homeDailyStatus.className = 'status-chip pending';
            }
        }

        if (this.dailyStatusChip) {
            if (todayRec?.completed) {
                this.dailyStatusChip.textContent = 'Completed Today';
                this.dailyStatusChip.className = 'status-chip done';
            } else {
                this.dailyStatusChip.textContent = 'Ready to Play';
                this.dailyStatusChip.className = 'status-chip pending';
            }
        }

        if (this.dailyBestScore) this.dailyBestScore.textContent = todayRec ? String(todayRec.bestScore) : '--';
        if (this.dailyBestTime) this.dailyBestTime.textContent = todayRec ? formatTime(todayRec.bestTime) : '--';
        if (this.dailyAttempts) this.dailyAttempts.textContent = todayRec ? String(todayRec.attempts) : '0';

        if (this.dailyHistoryList) {
            const allDaily = await GameDB.getAllDailyRecords();
            if (allDaily.length === 0) {
                this.dailyHistoryList.innerHTML = `<div style="color:var(--text-muted); font-size:0.86rem; font-weight:600;">Complete today's puzzle to start your daily record!</div>`;
            } else {
                this.dailyHistoryList.innerHTML = allDaily.slice(0, 7).map(rec => `
                    <div class="daily-history-item">
                        <span>${rec.date} (${rec.gridSize}×${rec.gridSize})</span>
                        <span style="color:var(--accent-hover);">${rec.bestScore} pts &bull; ${formatTime(rec.bestTime)}</span>
                    </div>
                `).join('');
            }
        }
    }

    async startPuzzle({ isDaily = false, customGridSize = null, resumeData = null } = {}) {
        this.winBanner?.classList.add('hidden');

        if (resumeData) {
            if (this.miniPreviewImg) this.miniPreviewImg.src = resumeData.imageUrl;
            this.selectedPhoto = {
                url: resumeData.imageUrl,
                width: 800,
                height: Math.round(800 / (resumeData.aspectRatio || 1)),
                title: resumeData.title || 'Saved Puzzle',
                isDaily: Boolean(resumeData.isDaily),
                dailyDate: resumeData.dailyDate || null
            };
            this.switchView('play');
            requestAnimationFrame(() => {
                this.engine.startNewGame({
                    imageUrl: resumeData.imageUrl,
                    aspectRatio: resumeData.aspectRatio || 1,
                    gridSize: resumeData.gridSize || 3,
                    title: resumeData.title || 'Saved Puzzle',
                    isDaily: Boolean(resumeData.isDaily),
                    dailyDate: resumeData.dailyDate || null,
                    presetTiles: resumeData.tiles,
                    savedMoves: resumeData.moves || 0,
                    savedSeconds: resumeData.seconds || 0,
                    savedHints: resumeData.hintsUsed || 0
                });
            });
            return;
        }

        if (isDaily) {
            const info = getDailyPuzzleInfo();
            const grid = customGridSize || this.dailyGridSize || 3;
            const dailyTiles = createDeterministicDailyTiles(grid, info.date);
            this.selectedPhoto = {
                url: info.imageUrl,
                width: info.width,
                height: info.height,
                title: `Daily: ${info.title}`,
                isDaily: true,
                dailyDate: info.date
            };
            if (this.miniPreviewImg) this.miniPreviewImg.src = info.imageUrl;
            this.switchView('play');
            requestAnimationFrame(() => {
                this.engine.startNewGame({
                    imageUrl: info.imageUrl,
                    aspectRatio: info.width / info.height,
                    gridSize: grid,
                    title: `Daily: ${info.title}`,
                    isDaily: true,
                    dailyDate: info.date,
                    presetTiles: dailyTiles
                });
            });
            return;
        }

        const grid = customGridSize || this.selectedGridSize || 3;
        if (this.miniPreviewImg) this.miniPreviewImg.src = this.selectedPhoto.url;
        this.switchView('play');
        requestAnimationFrame(() => {
            this.engine.startNewGame({
                imageUrl: this.selectedPhoto.url,
                aspectRatio: this.selectedPhoto.width / this.selectedPhoto.height,
                gridSize: grid,
                title: this.selectedPhoto.title,
                isDaily: false,
                dailyDate: null
            });
        });
    }

    async handleVictory(result) {
        await GameDB.clearGameProgress();
        await this.refreshResumeBanner();

        const { isNewBest } = await GameDB.updateBestScore(
            result.gridSize,
            result.score,
            result.seconds,
            result.moves
        );

        await GameDB.addHistoryEntry({
            title: result.imageTitle,
            gridSize: result.gridSize,
            score: result.score,
            seconds: result.seconds,
            moves: result.moves,
            isDaily: result.isDaily
        });

        if (result.isDaily && result.dailyDate) {
            await GameDB.saveDailyRecord(result.dailyDate, result);
            await this.refreshDailyRecordsUI();
        }
        await this.refreshSetupBestScore();

        if (this.winTime) this.winTime.textContent = result.formattedTime;
        if (this.winMoves) this.winMoves.textContent = String(result.moves);
        if (this.winScore) this.winScore.textContent = String(result.score);
        if (this.winGrid) this.winGrid.textContent = `${result.gridSize}×${result.gridSize}`;
        if (this.winSubtitle) {
            this.winSubtitle.textContent = result.isDaily
                ? `Daily Challenge (${result.dailyDate}) Complete!`
                : 'You Solved It! Look at your completed picture!';
        }
        if (this.winRecordBadge) {
            this.winRecordBadge.hidden = !isNewBest;
        }

        this.winBanner?.classList.remove('hidden');
        this.ads.syncViewBanner('victory', this.adBannerSlot);

        setTimeout(() => {
            this.winBanner?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 250);
    }

    async handleLocalFileUpload(file) {
        try {
            const optimized = await optimizeImageWithCanvas(file, 1400);
            const cleanName = file.name ? file.name.replace(/\.[^.]+$/, '') : 'My Photo';
            await GameDB.saveUploadedImage({
                name: cleanName,
                dataUrl: optimized.dataUrl,
                width: optimized.width,
                height: optimized.height
            });
            await this.refreshSavedUploads();
            await this.syncGallerySources(true);
            this.sound.playSelect();
            this.openSetupWithPhoto({
                url: optimized.dataUrl,
                width: optimized.width,
                height: optimized.height,
                title: cleanName
            });
        } catch {
            this.showUrlFeedback('Could not load that image file. Please try PNG, JPG, or WEBP.', 'error');
        }
    }

    handleUrlImport(url) {
        if (!url) {
            this.showUrlFeedback('Please paste an image URL first.', 'error');
            return;
        }
        if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('data:')) {
            this.showUrlFeedback('URL must start with https:// or http://', 'error');
            return;
        }
        this.showUrlFeedback('Loading image...', 'loading');
        if (this.btnLoadUrl) this.btnLoadUrl.disabled = true;

        const img = new Image();
        img.onload = () => {
            if (this.btnLoadUrl) this.btnLoadUrl.disabled = false;
            this.showUrlFeedback('Image imported!', 'success');
            this.sound.playSelect();
            this.openSetupWithPhoto({
                url,
                width: img.naturalWidth,
                height: img.naturalHeight,
                title: 'Web Image'
            });
        };
        img.onerror = () => {
            if (this.btnLoadUrl) this.btnLoadUrl.disabled = false;
            this.showUrlFeedback('Could not load image. Verify it is a direct public image link.', 'error');
        };
        img.src = url;
    }

    showUrlFeedback(text, type) {
        if (!this.urlFeedback) return;
        this.urlFeedback.textContent = text;
        this.urlFeedback.className = `url-feedback ${type}`;
    }

    bindAllEvents() {
        // Go Home shortcuts
        this.logoHomeLink?.addEventListener('click', (e) => {
            e.preventDefault();
            this.sound.playSelect();
            this.switchView('home');
        });
        document.querySelectorAll('[data-go-home]').forEach(btn => {
            btn.addEventListener('click', () => {
                this.sound.playSelect();
                this.switchView('home');
            });
        });

        // Header buttons
        document.getElementById('btn-header-daily')?.addEventListener('click', () => {
            this.sound.playSelect();
            this.switchView('daily');
        });
        document.getElementById('btn-header-howto')?.addEventListener('click', () => {
            this.sound.playSelect();
            this.switchView('howto');
        });
        document.getElementById('btn-open-settings')?.addEventListener('click', () => {
            this.sound.playSelect();
            this.switchView('settings');
        });

        // Sound toggle
        const updateSoundSetting = (enabled) => {
            this.settings = saveSettings({ soundEnabled: enabled });
            this.sound.enabled = enabled;
            if (this.soundToggle) this.soundToggle.setAttribute('aria-pressed', String(enabled));
            if (this.prefSound) this.prefSound.checked = enabled;
            if (enabled) this.sound.playSelect();
        };

        this.soundToggle?.addEventListener('click', () => updateSoundSetting(!this.sound.enabled));
        this.prefSound?.addEventListener('change', () => updateSoundSetting(this.prefSound.checked));

        // Home CTAs
        document.getElementById('btn-home-upload')?.addEventListener('click', () => {
            this.sound.playSelect();
            this.switchView('upload');
        });
        document.getElementById('btn-home-gallery')?.addEventListener('click', () => {
            this.sound.playSelect();
            this.switchView('gallery');
        });
        document.getElementById('btn-view-all-presets')?.addEventListener('click', () => {
            this.sound.playSelect();
            this.switchView('gallery');
        });
        this.btnHomeBrowseGallery?.addEventListener('click', () => {
            this.sound.playSelect();
            this.switchView('gallery');
        });
        document.getElementById('btn-home-daily')?.addEventListener('click', () => {
            this.sound.playSelect();
            this.switchView('daily');
        });
        document.getElementById('btn-home-open-daily')?.addEventListener('click', () => {
            this.sound.playSelect();
            this.switchView('daily');
        });

        // Resume Banner
        document.getElementById('btn-resume-saved')?.addEventListener('click', async () => {
            this.sound.playSelect();
            const saved = await GameDB.getGameProgress();
            if (saved) this.startPuzzle({ resumeData: saved });
        });
        document.getElementById('btn-discard-saved')?.addEventListener('click', async () => {
            await GameDB.clearGameProgress();
            await this.refreshResumeBanner();
        });

        // Gallery controls
        document.getElementById('btn-gallery-upload')?.addEventListener('click', () => {
            this.sound.playSelect();
            this.switchView('upload');
        });
        document.getElementById('btn-refresh-links')?.addEventListener('click', () => this.syncGallerySources(false));
        this.gallerySearch?.addEventListener('input', (e) => {
            this.renderGalleryGrid(this.activeGalleryFilter, e.target.value.trim());
        });
        this.galleryFilters?.addEventListener('click', (e) => {
            const chip = e.target.closest('.gallery-chip');
            if (!chip) return;
            this.activeGalleryFilter = chip.dataset.filter;
            this.galleryFilters.querySelectorAll('.gallery-chip').forEach(c => c.classList.toggle('active', c === chip));
            this.renderGalleryGrid(this.activeGalleryFilter, this.gallerySearch ? this.gallerySearch.value.trim() : '');
        });

        // Upload & URL Import Screen
        document.getElementById('btn-upload-to-gallery')?.addEventListener('click', () => {
            this.sound.playSelect();
            this.switchView('gallery');
        });
        this.fileInput?.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) this.handleLocalFileUpload(file);
            e.target.value = '';
        });
        if (this.uploadZone) {
            ['dragenter', 'dragover'].forEach(evt => {
                this.uploadZone.addEventListener(evt, (e) => {
                    e.preventDefault();
                    this.uploadZone.classList.add('drag-active');
                });
            });
            ['dragleave', 'drop'].forEach(evt => {
                this.uploadZone.addEventListener(evt, (e) => {
                    e.preventDefault();
                    this.uploadZone.classList.remove('drag-active');
                });
            });
            this.uploadZone.addEventListener('drop', (e) => {
                const file = e.dataTransfer.files[0];
                if (file && file.type.startsWith('image/')) this.handleLocalFileUpload(file);
            });
        }
        this.btnLoadUrl?.addEventListener('click', () => this.handleUrlImport(this.urlInput.value.trim()));
        this.urlInput?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') this.handleUrlImport(this.urlInput.value.trim());
        });
        document.querySelectorAll('.sample-pill').forEach(pill => {
            pill.addEventListener('click', () => {
                if (this.urlInput) this.urlInput.value = pill.dataset.url;
                this.handleUrlImport(pill.dataset.url);
            });
        });

        // Setup Screen
        document.getElementById('btn-setup-back')?.addEventListener('click', () => {
            this.sound.playSelect();
            this.switchView(this.previousView === 'gallery' || this.previousView === 'upload' ? this.previousView : 'home');
        });
        document.getElementById('btn-setup-change-photo')?.addEventListener('click', () => {
            this.sound.playSelect();
            this.switchView('gallery');
        });

        document.querySelectorAll('.grid-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.grid-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.selectedGridSize = parseInt(btn.dataset.size, 10);
                this.settings = saveSettings({ lastDifficulty: this.selectedGridSize });
                this.refreshSetupBestScore();
                this.sound.playSelect();
            });
        });

        this.togglePreviewCheck?.addEventListener('change', () => {
            if (this.miniPreviewThumb) this.miniPreviewThumb.classList.toggle('hidden', !this.togglePreviewCheck.checked);
        });
        document.getElementById('btn-start-puzzle')?.addEventListener('click', () => {
            this.sound.playSelect();
            this.startPuzzle({ isDaily: false });
        });

        // Daily Challenge Screen
        document.querySelectorAll('.daily-diff-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.daily-diff-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.dailyGridSize = parseInt(btn.dataset.size, 10);
                this.sound.playSelect();
            });
        });
        document.getElementById('btn-start-daily')?.addEventListener('click', () => {
            this.sound.playSelect();
            this.startPuzzle({ isDaily: true, customGridSize: this.dailyGridSize });
        });

        // Gameplay Controls
        let peekToggled = false;
        this.peekBtn?.addEventListener('click', () => {
            peekToggled = !peekToggled;
            this.engine.setPeek(peekToggled);
            this.peekBtn.classList.toggle('active', peekToggled);
            if (peekToggled) {
                clearTimeout(this.peekBtn._timer);
                this.peekBtn._timer = setTimeout(() => {
                    peekToggled = false;
                    this.engine.setPeek(false);
                    this.peekBtn.classList.remove('active');
                }, 3000);
            }
        });

        this.miniPreviewThumb?.addEventListener('click', () => {
            peekToggled = !peekToggled;
            this.engine.setPeek(peekToggled);
            this.peekBtn?.classList.toggle('active', peekToggled);
            if (peekToggled) {
                clearTimeout(this.miniPreviewThumb._timer);
                this.miniPreviewThumb._timer = setTimeout(() => {
                    peekToggled = false;
                    this.engine.setPeek(false);
                    this.peekBtn?.classList.remove('active');
                }, 3000);
            }
        });

        document.getElementById('btn-hint')?.addEventListener('click', async () => {
            const reward = await this.ads.requestHintReward();
            if (reward.rewarded) this.engine.showHint();
        });

        this.quickNumBtn?.addEventListener('click', () => {
            const next = !document.body.classList.contains('show-numbers');
            document.body.classList.toggle('show-numbers', next);
            this.sound.playSelect();
            this.syncQuickNumberButton();
        });

        document.getElementById('btn-play-photos')?.addEventListener('click', () => {
            this.sound.playSelect();
            this.switchView('gallery');
        });
        document.getElementById('shuffle-btn')?.addEventListener('click', () => {
            this.sound.playSelect();
            this.startPuzzle({ isDaily: this.engine.isDaily, customGridSize: this.engine.gridSize });
        });
        document.getElementById('reset-game-btn')?.addEventListener('click', () => {
            this.sound.playSelect();
            this.startPuzzle({ isDaily: this.engine.isDaily, customGridSize: this.engine.gridSize });
        });

        // Victory Buttons
        document.getElementById('btn-next-game')?.addEventListener('click', () => {
            this.startPuzzle({ isDaily: this.engine.isDaily, customGridSize: this.engine.gridSize });
        });
        document.getElementById('btn-next-level')?.addEventListener('click', () => {
            this.sound.playSelect();
            const keepGrid = this.engine.gridSize || this.selectedGridSize || 3;
            const pool = this.galleryItems.length > 0
                ? this.galleryItems
                : PRESETS.map(p => ({ src: svgToDataUrl(p.svg), title: p.name, width: p.width, height: p.height }));

            if (!pool.length) {
                this.startPuzzle({ isDaily: false, customGridSize: keepGrid });
                return;
            }

            const currentIdx = pool.findIndex(item => item.src === this.selectedPhoto.url);
            const nextItem = pool[(currentIdx + 1) % pool.length];

            const launchNext = (w, h, item = nextItem) => {
                this.selectedPhoto = {
                    url: item.src,
                    width: w,
                    height: h,
                    title: item.title || 'Next Photo',
                    isDaily: false,
                    dailyDate: null
                };
                if (this.previewImg) this.previewImg.src = item.src;
                if (this.ratioBadge) this.ratioBadge.textContent = getRatioLabel(w, h);
                if (this.miniPreviewImg) this.miniPreviewImg.src = item.src;
                this.startPuzzle({ isDaily: false, customGridSize: keepGrid });
            };

            if (nextItem.width && nextItem.height) {
                launchNext(nextItem.width, nextItem.height, nextItem);
            } else {
                const img = new Image();
                img.onload = () => launchNext(img.naturalWidth || 800, img.naturalHeight || 800, nextItem);
                img.onerror = () => {
                    const fallbackPreset = PRESETS[(Math.max(0, currentIdx) + 1) % PRESETS.length];
                    launchNext(fallbackPreset.width, fallbackPreset.height, {
                        src: svgToDataUrl(fallbackPreset.svg),
                        title: fallbackPreset.name
                    });
                };
                img.src = nextItem.src;
            }
        });
        document.getElementById('btn-win-change-photo')?.addEventListener('click', () => {
            this.sound.playSelect();
            this.switchView('gallery');
        });

        // Pause Dialog
        document.getElementById('btn-pause-game')?.addEventListener('click', () => {
            this.sound.playSelect();
            this.engine.pause();
            this.pauseDialog?.showModal();
        });
        document.getElementById('btn-pause-resume')?.addEventListener('click', () => {
            this.pauseDialog?.close();
            this.engine.resume();
        });
        document.getElementById('btn-pause-restart')?.addEventListener('click', () => {
            this.pauseDialog?.close();
            this.startPuzzle({ isDaily: this.engine.isDaily, customGridSize: this.engine.gridSize });
        });
        document.getElementById('btn-pause-settings')?.addEventListener('click', () => {
            this.pauseDialog?.close();
            this.switchView('settings');
        });
        document.getElementById('btn-pause-home')?.addEventListener('click', () => {
            this.pauseDialog?.close();
            this.switchView('home');
        });

        // Settings Screen Toggles
        this.prefNumbers?.addEventListener('change', () => {
            this.settings = saveSettings({ showNumbers: this.prefNumbers.checked });
            this.applySettingsToUI();
        });
        this.prefPreview?.addEventListener('change', () => {
            this.settings = saveSettings({ previewEnabled: this.prefPreview.checked });
            this.applySettingsToUI();
        });
        this.prefAnimations?.addEventListener('change', () => {
            this.settings = saveSettings({ animationsEnabled: this.prefAnimations.checked });
            this.applySettingsToUI();
        });
        this.prefAdsConsent?.addEventListener('change', () => {
            this.settings = saveSettings({ adsConsentGranted: this.prefAdsConsent.checked });
            this.ads.setConsent(this.settings.adsConsentGranted);
            this.ads.syncViewBanner(this.currentView, this.adBannerSlot);
        });

        document.getElementById('btn-settings-howto')?.addEventListener('click', () => this.switchView('howto'));
        document.getElementById('btn-settings-about')?.addEventListener('click', () => this.switchView('about'));
        document.getElementById('btn-footer-about')?.addEventListener('click', () => this.switchView('about'));

        const defaultClearHtml = '<svg class="ui-svg" aria-hidden="true"><use href="#ico-trash"/></svg> Clear Saved Progress &amp; Scores';
        let confirmClearArmed = false;
        this.btnClearData?.addEventListener('click', async () => {
            if (!confirmClearArmed) {
                confirmClearArmed = true;
                this.btnClearData.textContent = 'Tap again to confirm clearing all saved data';
                setTimeout(() => {
                    confirmClearArmed = false;
                    if (this.btnClearData) this.btnClearData.innerHTML = defaultClearHtml;
                }, 4000);
                return;
            }
            confirmClearArmed = false;
            this.btnClearData.innerHTML = defaultClearHtml;
            await GameDB.clearAllData();
            this.settings = resetSettings();
            this.applySettingsToUI();
            await this.refreshPersistentData();
            await this.syncGallerySources(true);
            if (this.settingsFeedback) {
                this.settingsFeedback.textContent = 'All local progress, scores, and saved uploads cleared.';
                setTimeout(() => { this.settingsFeedback.textContent = ''; }, 3500);
            }
        });

        // Bottom Nav
        this.navButtons.home?.addEventListener('click', () => {
            this.sound.playSelect();
            this.switchView('home');
        });
        this.navButtons.gallery?.addEventListener('click', () => {
            this.sound.playSelect();
            this.switchView('gallery');
        });
        this.navButtons.daily?.addEventListener('click', () => {
            this.sound.playSelect();
            this.switchView('daily');
        });
        this.navButtons.settings?.addEventListener('click', () => {
            this.sound.playSelect();
            this.switchView('settings');
        });

        window.addEventListener('resize', () => {
            if (this.currentView === 'play') this.engine.updateBoardDimensions();
        });
    }

    initPWAAndDialogs() {
        // 1. Offline Service Worker
        if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
            navigator.serviceWorker.register('./sw.js').catch(() => {});
        }

        // 2. Online / Offline banner
        const syncOnlineState = () => {
            if (this.offlineBanner) this.offlineBanner.hidden = navigator.onLine !== false;
        };
        window.addEventListener('online', () => { syncOnlineState(); this.syncGallerySources(true); });
        window.addEventListener('offline', () => { syncOnlineState(); this.syncGallerySources(true); });
        syncOnlineState();

        // 3. Install App triggers (Web Install API + beforeinstallprompt fallback)
        const installBtns = [
            document.getElementById('install-app-btn'),
            document.getElementById('settings-install-btn')
        ].filter(Boolean);

        const supportsWebInstall = typeof Navigator !== 'undefined' && typeof Navigator.prototype.install === 'function';
        let deferredPrompt = null;

        const revealInstall = () => installBtns.forEach(b => { b.hidden = false; });
        const hideInstall = () => installBtns.forEach(b => { b.hidden = true; });

        if (supportsWebInstall) revealInstall();

        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            deferredPrompt = e;
            if (!supportsWebInstall) revealInstall();
        });

        window.addEventListener('appinstalled', () => {
            hideInstall();
            deferredPrompt = null;
        });

        installBtns.forEach(btn => {
            btn.addEventListener('click', async () => {
                if (btn.getAttribute('aria-disabled') === 'true') return;
                btn.setAttribute('aria-disabled', 'true');
                try {
                    if (supportsWebInstall) {
                        await navigator.install();
                        hideInstall();
                    } else if (deferredPrompt) {
                        const promptEvent = deferredPrompt;
                        deferredPrompt = null;
                        await promptEvent.prompt();
                        await promptEvent.userChoice;
                        hideInstall();
                    }
                } catch {}
                finally {
                    btn.removeAttribute('aria-disabled');
                }
            });
        });

        // 4. Native <dialog closedby="any"> light-dismiss fallback & returnValue reset
        if (!('closedBy' in HTMLDialogElement.prototype) && this.pauseDialog) {
            const isOutside = (e, dlg) => {
                const r = dlg.getBoundingClientRect();
                return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
            };
            let pressedOutside = false;
            this.pauseDialog.addEventListener('pointerdown', (e) => { pressedOutside = isOutside(e, this.pauseDialog); });
            this.pauseDialog.addEventListener('pointerup', (e) => {
                if (pressedOutside && isOutside(e, this.pauseDialog)) {
                    this.pauseDialog.close();
                    this.engine.resume();
                }
            });
        }
        this.pauseDialog?.addEventListener('close', () => { this.pauseDialog.returnValue = ''; });
    }

    initScrollAnimations() {
        if (!('IntersectionObserver' in window)) return;
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const target = entry.target;
                    target.classList.remove('scroll-reveal-pop');
                    void target.offsetWidth;
                    target.classList.add('scroll-reveal-pop');
                    observer.unobserve(target);
                }
            });
        }, { threshold: 0.08, rootMargin: '0px 0px -16px 0px' });

        document.querySelectorAll('.surface-card, .daily-promo-card, .howto-card, .setup-grid-card, .daily-hero-card')
            .forEach(el => {
                if (!el.closest('#view-play')) observer.observe(el);
            });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.app = new PhotoPuzzleApp();
});
