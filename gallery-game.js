import { loadSettings, saveSettings } from './js/storage.js';
import { GameDB } from './js/db.js';
import { parseImageLinks, getRatioLabel } from './js/presets.js';
import { SoundManager } from './js/sound.js';
import { ConfettiCannon } from './js/confetti.js';
import { PuzzleEngine } from './js/puzzle-engine.js';

class GalleryPageController {
    constructor() {
        this.settings = loadSettings();
        this.sound = new SoundManager(this.settings.soundEnabled);
        this.confetti = new ConfettiCannon(document.getElementById('confetti-canvas'));

        this.allImages = [];
        this.activeFilter = 'all';
        this.selectedGridSize = this.settings.lastDifficulty || 3;
        this.selectedImage = { url: '', width: 800, height: 800, title: 'Gallery Photo' };

        this.views = {
            gallery: document.getElementById('view-gallery'),
            setup: document.getElementById('view-setup'),
            play: document.getElementById('view-play')
        };

        this.galleryHeading = document.getElementById('gallery-heading');
        this.galleryGrid = document.getElementById('gallery-grid');
        this.gallerySearch = document.getElementById('gallery-search-input');
        this.galleryFilters = document.getElementById('gallery-filters');
        this.previewImg = document.getElementById('preview-image');
        this.ratioBadge = document.getElementById('ratio-badge');
        this.miniPreviewImg = document.getElementById('mini-preview-img');
        this.miniPreviewThumb = document.getElementById('mini-preview-thumb');
        this.togglePreviewCheck = document.getElementById('toggle-preview');
        this.soundToggle = document.getElementById('sound-toggle');
        this.soundIcon = document.getElementById('sound-icon');
        this.quickNumBtn = document.getElementById('btn-quick-numbers');
        this.peekBtn = document.getElementById('btn-peek');
        this.winBanner = document.getElementById('win-banner');

        this.engine = new PuzzleEngine({
            boardEl: document.getElementById('puzzle-board'),
            boardWrapperEl: document.getElementById('puzzle-board-wrapper'),
            timeEl: document.getElementById('time-display'),
            movesEl: document.getElementById('moves-display'),
            placedEl: document.getElementById('placed-display'),
            progressFillEl: document.getElementById('progress-fill'),
            sound: this.sound,
            confetti: this.confetti,
            onStateChange: (snap) => GameDB.saveGameProgress(snap),
            onWin: async (res) => {
                await GameDB.clearGameProgress();
                await GameDB.updateBestScore(res.gridSize, res.score, res.seconds, res.moves);
                document.getElementById('win-time').textContent = res.formattedTime;
                document.getElementById('win-moves').textContent = String(res.moves);
                document.getElementById('win-grid').textContent = `${res.gridSize}×${res.gridSize}`;
                this.winBanner?.classList.remove('hidden');
            }
        });

        this.bindEvents();
        this.syncWithImageLinks(true);
    }

    switchView(name) {
        if (!this.views[name]) return;
        if (name !== 'play') this.engine.pause();
        Object.entries(this.views).forEach(([k, el]) => el?.classList.toggle('active', k === name));
        document.body.classList.toggle('is-playing', name === 'play');
        window.scrollTo(0, 0);
    }

    async syncWithImageLinks(silent = false) {
        let items = [];
        try {
            const url = navigator.onLine === false ? 'image-links.js' : ('image-links.js?t=' + Date.now());
            const res = await fetch(url);
            if (res.ok) items = parseImageLinks(await res.text());
        } catch {}

        if (navigator.onLine === false && items.length > 0 && 'caches' in window) {
            const checks = await Promise.all(
                items.map(async (item) => {
                    try { return (await caches.match(item.src)) ? item : null; }
                    catch { return null; }
                })
            );
            items = checks.filter(Boolean);
        } else if (navigator.onLine === false) {
            items = [];
        } else if (items.length > 0 && !navigator.connection?.saveData && navigator.serviceWorker?.controller) {
            setTimeout(() => {
                navigator.serviceWorker.controller?.postMessage({
                    type: 'CACHE_GALLERY_URLS',
                    urls: items.map(i => i.src)
                });
            }, 1500);
        }

        this.allImages = items;
        if (this.galleryHeading) this.galleryHeading.textContent = `Photo Gallery (${items.length})`;
        this.buildFilters();
        this.renderGrid();
        if (!silent) this.sound.playSelect();
    }

    buildFilters() {
        if (!this.galleryFilters) return;
        const cats = [...new Set(this.allImages.map(i => i.category))];
        this.galleryFilters.innerHTML = '';
        const addChip = (label, val) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `gallery-chip ${this.activeFilter === val ? 'active' : ''}`;
            btn.dataset.filter = val;
            btn.textContent = label;
            this.galleryFilters.appendChild(btn);
        };
        addChip(`All (${this.allImages.length})`, 'all');
        cats.forEach(c => addChip(`${c} (${this.allImages.filter(i => i.category === c).length})`, c));
    }

    renderGrid() {
        if (!this.galleryGrid) return;
        this.galleryGrid.innerHTML = '';
        const q = (this.gallerySearch?.value || '').trim().toLowerCase();
        const filtered = this.allImages.filter(item => {
            const okCat = this.activeFilter === 'all' || item.category === this.activeFilter;
            const okSearch = !q || item.category.toLowerCase().includes(q) || item.title.toLowerCase().includes(q);
            return okCat && okSearch;
        });

        if (filtered.length === 0) {
            this.galleryGrid.innerHTML = `<div style="grid-column:1/-1; text-align:center; color:var(--text-muted); padding:2rem; font-weight:700;">No photos found.</div>`;
            return;
        }

        filtered.forEach(item => {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = `photo-thumb-card ${item.src === this.selectedImage.url ? 'active' : ''}`;
            card.innerHTML = `
                <img src="${item.src}" alt="${item.category}" loading="lazy" onerror="this.onerror=null;this.parentElement.style.opacity='0.45';">
                <span class="photo-check-badge" aria-hidden="true">✓</span>
                <span class="photo-thumb-label">${item.category}</span>
            `;
            card.addEventListener('click', () => {
                this.sound.playSelect();
                const img = new Image();
                const open = (w, h) => {
                    this.selectedImage = { url: item.src, width: w, height: h, title: item.category };
                    if (this.previewImg) this.previewImg.src = item.src;
                    if (this.miniPreviewImg) this.miniPreviewImg.src = item.src;
                    if (this.ratioBadge) this.ratioBadge.textContent = getRatioLabel(w, h);
                    this.switchView('setup');
                };
                img.onload = () => open(img.naturalWidth, img.naturalHeight);
                img.onerror = () => open(800, 800);
                img.src = item.src;
            });
            this.galleryGrid.appendChild(card);
        });
    }

    bindEvents() {
        document.getElementById('btn-refresh-links')?.addEventListener('click', () => this.syncWithImageLinks(false));
        this.gallerySearch?.addEventListener('input', () => this.renderGrid());
        this.galleryFilters?.addEventListener('click', (e) => {
            const chip = e.target.closest('.gallery-chip');
            if (!chip) return;
            this.activeFilter = chip.dataset.filter;
            this.buildFilters();
            this.renderGrid();
        });

        document.getElementById('btn-setup-back')?.addEventListener('click', () => this.switchView('gallery'));
        document.getElementById('btn-setup-change-photo')?.addEventListener('click', () => this.switchView('gallery'));
        document.getElementById('btn-back-gallery')?.addEventListener('click', () => this.switchView('gallery'));
        document.getElementById('btn-win-change-photo')?.addEventListener('click', () => this.switchView('gallery'));

        document.querySelectorAll('.grid-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.grid-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.selectedGridSize = parseInt(btn.dataset.size, 10);
                saveSettings({ lastDifficulty: this.selectedGridSize });
                this.sound.playSelect();
            });
        });

        const startPlay = () => {
            this.winBanner?.classList.add('hidden');
            this.switchView('play');
            requestAnimationFrame(() => {
                this.engine.startNewGame({
                    imageUrl: this.selectedImage.url,
                    aspectRatio: this.selectedImage.width / this.selectedImage.height,
                    gridSize: this.selectedGridSize,
                    title: this.selectedImage.title
                });
            });
        };

        document.getElementById('btn-start-puzzle')?.addEventListener('click', startPlay);
        document.getElementById('shuffle-btn')?.addEventListener('click', startPlay);
        document.getElementById('reset-game-btn')?.addEventListener('click', startPlay);
        document.getElementById('btn-next-game')?.addEventListener('click', startPlay);

        document.getElementById('btn-next-level')?.addEventListener('click', () => {
            this.sound.playSelect();
            if (!this.allImages.length) {
                startPlay();
                return;
            }
            const currentIdx = this.allImages.findIndex(item => item.src === this.selectedImage.url);
            const nextItem = this.allImages[(currentIdx + 1) % this.allImages.length];
            const img = new Image();
            const launch = (w, h) => {
                this.selectedImage = { url: nextItem.src, width: w, height: h, title: nextItem.category };
                if (this.previewImg) this.previewImg.src = nextItem.src;
                if (this.miniPreviewImg) this.miniPreviewImg.src = nextItem.src;
                if (this.ratioBadge) this.ratioBadge.textContent = getRatioLabel(w, h);
                startPlay();
            };
            img.onload = () => launch(img.naturalWidth || 800, img.naturalHeight || 800);
            img.onerror = () => launch(800, 800);
            img.src = nextItem.src;
        });

        document.getElementById('btn-hint')?.addEventListener('click', () => this.engine.showHint());

        let peekOn = false;
        const togglePeek = () => {
            peekOn = !peekOn;
            this.engine.setPeek(peekOn);
            this.peekBtn?.classList.toggle('active', peekOn);
        };
        this.peekBtn?.addEventListener('click', togglePeek);
        this.miniPreviewThumb?.addEventListener('click', togglePeek);

        const syncNums = (on) => {
            document.body.classList.toggle('show-numbers', on);
            if (this.quickNumBtn) {
                this.quickNumBtn.classList.toggle('active', on);
                this.quickNumBtn.innerHTML = `<svg class="ui-svg" aria-hidden="true"><use href="#ico-hash"/></svg><span class="action-label">${on ? 'Numbers: <b>ON</b>' : 'Numbers'}</span>`;
            }
        };
        this.quickNumBtn?.addEventListener('click', () => syncNums(!document.body.classList.contains('show-numbers')));

        this.togglePreviewCheck?.addEventListener('change', () => {
            if (this.miniPreviewThumb) this.miniPreviewThumb.classList.toggle('hidden', !this.togglePreviewCheck.checked);
        });

        this.soundToggle?.addEventListener('click', () => {
            this.sound.enabled = !this.sound.enabled;
            saveSettings({ soundEnabled: this.sound.enabled });
            this.soundToggle.setAttribute('aria-pressed', String(this.sound.enabled));
        });

        if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
            navigator.serviceWorker.register('./sw.js').catch(() => {});
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.galleryApp = new GalleryPageController();
});
