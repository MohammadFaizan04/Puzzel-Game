/**
 * Versioned LocalStorage Manager for lightweight UI & audio preferences.
 * Gracefully degrades to in-memory defaults if localStorage is blocked or full.
 */
const STORAGE_KEY = 'ppm_settings_v1';

const DEFAULT_SETTINGS = Object.freeze({
    schemaVersion: 1,
    soundEnabled: true,
    showNumbers: false,
    previewEnabled: true,
    animationsEnabled: true,
    adsConsentGranted: true,
    lastDifficulty: 3
});

let memoryFallback = { ...DEFAULT_SETTINGS };

export function loadSettings() {
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return { ...DEFAULT_SETTINGS };
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_SETTINGS };
        return { ...DEFAULT_SETTINGS, ...parsed, schemaVersion: 1 };
    } catch {
        return { ...memoryFallback };
    }
}

export function saveSettings(partial) {
    const merged = { ...loadSettings(), ...partial, schemaVersion: 1 };
    memoryFallback = merged;
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    } catch {
        // Ignore quota / private-mode storage errors gracefully
    }
    return merged;
}

export function resetSettings() {
    memoryFallback = { ...DEFAULT_SETTINGS };
    try {
        window.localStorage.removeItem(STORAGE_KEY);
    } catch {
        // Ignore storage errors gracefully
    }
    return { ...DEFAULT_SETTINGS };
}
