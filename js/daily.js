/**
 * Deterministic Daily Puzzle Challenge System
 * - Same calendar date produces the exact same featured puzzle for all users.
 * - Uses offline-ready built-in artworks so daily challenge works reliably offline too.
 * - Provides deterministic initial shuffle and countdown to the next challenge.
 */
import { PRESETS, svgToDataUrl } from './presets.js';

export function getTodayDateKey(dateObj = new Date()) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
        let t = (a += 0x6d2b79f5);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export function getDailyPuzzleInfo(dateStr = getTodayDateKey()) {
    const seed = hashString(`photo-puzzle-daily-${dateStr}`);
    const preset = PRESETS[seed % PRESETS.length];
    const difficulties = [3, 4, 5];
    const recommendedGrid = difficulties[seed % difficulties.length];

    return {
        date: dateStr,
        preset,
        recommendedGrid,
        imageUrl: svgToDataUrl(preset.svg),
        width: preset.width,
        height: preset.height,
        title: preset.name,
        category: preset.category
    };
}

export function createDeterministicDailyTiles(gridSize, dateStr = getTodayDateKey()) {
    const total = gridSize * gridSize;
    const pieces = [];
    for (let r = 0; r < gridSize; r++) {
        for (let c = 0; c < gridSize; c++) {
            pieces.push({ origIndex: r * gridSize + c, origRow: r, origCol: c });
        }
    }

    const rng = mulberry32(hashString(`shuffle-${dateStr}-${gridSize}`));
    const arr = [...pieces];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }

    // Ensure it is never pre-solved
    const correctCount = arr.reduce((acc, t, idx) => acc + (t.origIndex === idx ? 1 : 0), 0);
    if (correctCount === total && arr.length > 1) {
        [arr[0], arr[1]] = [arr[1], arr[0]];
    }
    return arr;
}

export function getTimeUntilNextChallenge(now = new Date()) {
    const nextMidnight = new Date(now);
    nextMidnight.setHours(24, 0, 0, 0);
    const diffMs = Math.max(0, nextMidnight.getTime() - now.getTime());
    const totalSecs = Math.floor(diffMs / 1000);
    const h = String(Math.floor(totalSecs / 3600)).padStart(2, '0');
    const m = String(Math.floor((totalSecs % 3600) / 60)).padStart(2, '0');
    const s = String(totalSecs % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
}
