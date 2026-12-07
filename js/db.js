/**
 * Versioned IndexedDB Persistence Layer ("PhotoPuzzleMasterDB", v1)
 * Stores:
 *  - uploadedImages: local user-uploaded image references & dataUrls (stays 100% on-device)
 *  - gameProgress: current active puzzle state for resume-after-refresh
 *  - bestScores: highest score & fastest time per grid size
 *  - dailyRecords: deterministic daily challenge completions keyed by YYYY-MM-DD
 *  - gameHistory: recent completed puzzle runs
 */
const DB_NAME = 'PhotoPuzzleMasterDB';
const DB_VERSION = 1;

const STORES = {
    UPLOADED_IMAGES: 'uploadedImages',
    GAME_PROGRESS: 'gameProgress',
    BEST_SCORES: 'bestScores',
    DAILY_RECORDS: 'dailyRecords',
    GAME_HISTORY: 'gameHistory'
};

let dbPromise = null;
const memoryStore = {
    uploadedImages: new Map(),
    gameProgress: new Map(),
    bestScores: new Map(),
    dailyRecords: new Map(),
    gameHistory: []
};

function openDB() {
    if (dbPromise) return dbPromise;
    if (typeof indexedDB === 'undefined') {
        return Promise.resolve(null);
    }

    dbPromise = new Promise((resolve) => {
        try {
            const req = indexedDB.open(DB_NAME, DB_VERSION);

            req.onupgradeneeded = (event) => {
                const db = event.target.result;
                if (!db.objectStoreNames.contains(STORES.UPLOADED_IMAGES)) {
                    db.createObjectStore(STORES.UPLOADED_IMAGES, { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains(STORES.GAME_PROGRESS)) {
                    db.createObjectStore(STORES.GAME_PROGRESS, { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains(STORES.BEST_SCORES)) {
                    db.createObjectStore(STORES.BEST_SCORES, { keyPath: 'gridSize' });
                }
                if (!db.objectStoreNames.contains(STORES.DAILY_RECORDS)) {
                    db.createObjectStore(STORES.DAILY_RECORDS, { keyPath: 'date' });
                }
                if (!db.objectStoreNames.contains(STORES.GAME_HISTORY)) {
                    db.createObjectStore(STORES.GAME_HISTORY, { keyPath: 'id', autoIncrement: true });
                }
            };

            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve(null);
        } catch {
            resolve(null);
        }
    });

    return dbPromise;
}

async function withStore(storeName, mode, operation) {
    const db = await openDB();
    if (!db) return null;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction(storeName, mode);
            const store = tx.objectStore(storeName);
            const result = operation(store, tx);
            tx.oncomplete = () => resolve(result?._val !== undefined ? result._val : result);
            tx.onerror = () => resolve(null);
        } catch {
            resolve(null);
        }
    });
}

function getAllFromStore(storeName) {
    return openDB().then((db) => {
        if (!db) return null;
        return new Promise((resolve) => {
            try {
                const tx = db.transaction(storeName, 'readonly');
                const req = tx.objectStore(storeName).getAll();
                req.onsuccess = () => resolve(req.result || []);
                req.onerror = () => resolve([]);
            } catch {
                resolve([]);
            }
        });
    });
}

function getByKey(storeName, key) {
    return openDB().then((db) => {
        if (!db) return null;
        return new Promise((resolve) => {
            try {
                const tx = db.transaction(storeName, 'readonly');
                const req = tx.objectStore(storeName).get(key);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => resolve(null);
            } catch {
                resolve(null);
            }
        });
    });
}

export const GameDB = {
    async saveUploadedImage(record) {
        const entry = {
            id: record.id || `img_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            name: record.name || 'My Photo',
            dataUrl: record.dataUrl,
            width: record.width,
            height: record.height,
            createdAt: Date.now()
        };
        memoryStore.uploadedImages.set(entry.id, entry);
        await withStore(STORES.UPLOADED_IMAGES, 'readwrite', (store) => {
            store.put(entry);
        });
        return entry;
    },

    async getUploadedImages() {
        const list = await getAllFromStore(STORES.UPLOADED_IMAGES);
        const items = list !== null ? list : Array.from(memoryStore.uploadedImages.values());
        return items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    },

    async deleteUploadedImage(id) {
        memoryStore.uploadedImages.delete(id);
        await withStore(STORES.UPLOADED_IMAGES, 'readwrite', (store) => {
            store.delete(id);
        });
    },

    async saveGameProgress(progress) {
        const record = { id: 'current', ...progress, updatedAt: Date.now() };
        memoryStore.gameProgress.set('current', record);
        await withStore(STORES.GAME_PROGRESS, 'readwrite', (store) => {
            store.put(record);
        });
        return record;
    },

    async getGameProgress() {
        const res = await getByKey(STORES.GAME_PROGRESS, 'current');
        return res !== null ? res : (memoryStore.gameProgress.get('current') || null);
    },

    async clearGameProgress() {
        memoryStore.gameProgress.delete('current');
        await withStore(STORES.GAME_PROGRESS, 'readwrite', (store) => {
            store.delete('current');
        });
    },

    async getBestScore(gridSize) {
        const key = Number(gridSize);
        const res = await getByKey(STORES.BEST_SCORES, key);
        return res !== null ? res : (memoryStore.bestScores.get(key) || null);
    },

    async getAllBestScores() {
        const list = await getAllFromStore(STORES.BEST_SCORES);
        return list !== null ? list : Array.from(memoryStore.bestScores.values());
    },

    async updateBestScore(gridSize, score, seconds, moves) {
        const key = Number(gridSize);
        const existing = await this.getBestScore(key);
        const isNewBest = !existing || score > existing.bestScore || (score === existing.bestScore && seconds < existing.bestTime);

        const next = {
            gridSize: key,
            bestScore: existing ? Math.max(existing.bestScore, score) : score,
            bestTime: existing ? Math.min(existing.bestTime, seconds) : seconds,
            bestMoves: existing ? Math.min(existing.bestMoves, moves) : moves,
            wins: (existing?.wins || 0) + 1,
            updatedAt: Date.now()
        };

        memoryStore.bestScores.set(key, next);
        await withStore(STORES.BEST_SCORES, 'readwrite', (store) => {
            store.put(next);
        });
        return { record: next, isNewBest };
    },

    async getDailyRecord(dateStr) {
        const res = await getByKey(STORES.DAILY_RECORDS, dateStr);
        return res !== null ? res : (memoryStore.dailyRecords.get(dateStr) || null);
    },

    async getAllDailyRecords() {
        const list = await getAllFromStore(STORES.DAILY_RECORDS);
        const items = list !== null ? list : Array.from(memoryStore.dailyRecords.values());
        return items.sort((a, b) => b.date.localeCompare(a.date));
    },

    /**
     * Protects completed daily record: preserves completion and only upgrades bestScore/bestTime.
     */
    async saveDailyRecord(dateStr, { gridSize, score, seconds, moves }) {
        const existing = await this.getDailyRecord(dateStr);
        const next = {
            date: dateStr,
            completed: true,
            gridSize,
            bestScore: existing ? Math.max(existing.bestScore || 0, score) : score,
            bestTime: existing ? Math.min(existing.bestTime ?? seconds, seconds) : seconds,
            bestMoves: existing ? Math.min(existing.bestMoves ?? moves, moves) : moves,
            attempts: (existing?.attempts || 0) + 1,
            firstCompletedAt: existing?.firstCompletedAt || Date.now(),
            lastPlayedAt: Date.now()
        };
        memoryStore.dailyRecords.set(dateStr, next);
        await withStore(STORES.DAILY_RECORDS, 'readwrite', (store) => {
            store.put(next);
        });
        return next;
    },

    async addHistoryEntry(entry) {
        const item = { ...entry, completedAt: Date.now() };
        memoryStore.gameHistory.unshift(item);
        await withStore(STORES.GAME_HISTORY, 'readwrite', (store) => {
            store.add(item);
        });
        return item;
    },

    async clearAllData() {
        memoryStore.uploadedImages.clear();
        memoryStore.gameProgress.clear();
        memoryStore.bestScores.clear();
        memoryStore.dailyRecords.clear();
        memoryStore.gameHistory = [];

        const db = await openDB();
        if (!db) return;
        for (const storeName of Object.values(STORES)) {
            await withStore(storeName, 'readwrite', (store) => store.clear());
        }
    }
};
