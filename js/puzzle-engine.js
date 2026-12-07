/**
 * Core Puzzle Engine (ES Module)
 * - Canvas 2D image optimization for budget Android devices & IndexedDB efficiency
 * - Zero-delay slot updates (updates only the 2 swapped DOM nodes)
 * - Unified Touch + Mouse Pointer Drag & Drop + Tap-to-Swap + Keyboard support
 * - Timer, Move counter, Score calculation, Hint system, Peek overlay, Save/Restore
 */

/**
 * Downscales huge device camera photos via Canvas 2D (max 1400px) so budget phones
 * and IndexedDB stay fast and crisp without losing puzzle sharpness.
 */
export function optimizeImageWithCanvas(fileOrDataUrl, maxDim = 1400) {
    return new Promise((resolve, reject) => {
        const loadImg = (src) => {
            const img = new Image();
            img.onload = () => {
                const natW = img.naturalWidth || 800;
                const natH = img.naturalHeight || 800;
                if (natW <= maxDim && natH <= maxDim && typeof fileOrDataUrl === 'string') {
                    resolve({ dataUrl: src, width: natW, height: natH });
                    return;
                }
                const scale = Math.min(1, maxDim / Math.max(natW, natH));
                const w = Math.max(1, Math.round(natW * scale));
                const h = Math.max(1, Math.round(natH * scale));
                try {
                    const canvas = document.createElement('canvas');
                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext('2d');
                    ctx.imageSmoothingEnabled = true;
                    ctx.imageSmoothingQuality = 'high';
                    ctx.drawImage(img, 0, 0, w, h);
                    const optimized = canvas.toDataURL('image/jpeg', 0.9);
                    resolve({ dataUrl: optimized, width: w, height: h });
                } catch {
                    resolve({ dataUrl: src, width: natW, height: natH });
                }
            };
            img.onerror = () => reject(new Error('Could not decode selected image.'));
            img.src = src;
        };

        if (typeof fileOrDataUrl === 'string') {
            loadImg(fileOrDataUrl);
        } else {
            const reader = new FileReader();
            reader.onload = (e) => loadImg(e.target.result);
            reader.onerror = () => reject(new Error('Failed to read image file.'));
            reader.readAsDataURL(fileOrDataUrl);
        }
    });
}

export function formatTime(totalSeconds) {
    const mins = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
    const secs = String(totalSeconds % 60).padStart(2, '0');
    return `${mins}:${secs}`;
}

export function calculateScore(gridSize, seconds, moves, hintsUsed = 0) {
    const total = gridSize * gridSize;
    const base = total * 120;
    const extraMoves = Math.max(0, moves - total);
    const movePenalty = extraMoves * 12;
    const timePenalty = Math.floor(seconds * 1.5);
    const hintPenalty = hintsUsed * 60;
    return Math.max(100, base - movePenalty - timePenalty - hintPenalty);
}

export class PuzzleEngine {
    constructor({
        boardEl,
        boardWrapperEl,
        timeEl,
        movesEl,
        placedEl,
        scoreEl,
        progressFillEl,
        guideEl,
        sound,
        confetti,
        onStateChange,
        onWin
    }) {
        this.board = boardEl;
        this.boardWrapper = boardWrapperEl;
        this.timeDisplay = timeEl;
        this.movesDisplay = movesEl;
        this.placedDisplay = placedEl;
        this.scoreDisplay = scoreEl;
        this.progressFill = progressFillEl;
        this.guideEl = guideEl;
        this.sound = sound;
        this.confetti = confetti;
        this.onStateChange = onStateChange;
        this.onWin = onWin;

        this.gridSize = 3;
        this.currentImageUrl = '';
        this.imageAspectRatio = 1;
        this.imageTitle = 'Puzzle';
        this.isDaily = false;
        this.dailyDate = null;

        this.tiles = [];
        this.tileElements = [];
        this.selectedTileIndex = null;
        this.moves = 0;
        this.seconds = 0;
        this.hintsUsed = 0;
        this.timerInterval = null;
        this.timerStarted = false;
        this.wasRunningBeforePause = false;
        this.isWon = false;

        this.ensurePeekOverlay();
        this.bindPointerInteractions();
    }

    ensurePeekOverlay() {
        if (!this.boardWrapper) return;
        this.peekOverlay = this.boardWrapper.querySelector('.peek-overlay');
        if (!this.peekOverlay) {
            this.peekOverlay = document.createElement('div');
            this.peekOverlay.className = 'peek-overlay';
            this.peekOverlay.innerHTML = `<img alt="Target Picture Peek"><span class="peek-badge">Target Picture</span>`;
            this.boardWrapper.appendChild(this.peekOverlay);
        }
    }

    setPeek(visible) {
        if (!this.peekOverlay) return false;
        const img = this.peekOverlay.querySelector('img');
        if (visible && this.currentImageUrl) {
            img.src = this.currentImageUrl;
            this.peekOverlay.classList.add('visible');
            return true;
        }
        this.peekOverlay.classList.remove('visible');
        return false;
    }

    setGuide(message) {
        if (this.guideEl) this.guideEl.textContent = message;
    }

    setDefaultGuide() {
        if (this.isWon) {
            this.setGuide('Amazing! Puzzle complete!');
        } else {
            this.setGuide('Drag any piece or tap 2 pieces to swap!');
        }
    }

    clearHints() {
        this.tileElements.forEach(el => {
            el.classList.remove('hint-source', 'hint-target');
        });
    }

    showHint() {
        if (this.isWon || !this.tiles.length) return false;
        this.clearHints();

        let wrongSlot = -1;
        for (let i = 0; i < this.tiles.length; i++) {
            if (this.tiles[i].origIndex !== i) {
                wrongSlot = i;
                break;
            }
        }
        if (wrongSlot === -1) return false;

        const targetSlot = this.tiles[wrongSlot].origIndex;
        const sourceEl = this.tileElements[wrongSlot];
        const targetEl = this.tileElements[targetSlot];

        if (sourceEl) sourceEl.classList.add('hint-source');
        if (targetEl) targetEl.classList.add('hint-target');

        this.hintsUsed++;
        this.sound?.playSelect();
        this.setGuide('Hint: Swap the glowing orange piece with the green spot!');
        this.updateStats();
        return true;
    }

    updateBoardDimensions() {
        if (!this.boardWrapper) return;
        const ratio = this.imageAspectRatio || 1;
        const viewportW = document.documentElement.clientWidth || window.innerWidth;
        const stage = document.querySelector('.app-stage');
        const arenaWidth = (stage && stage.clientWidth > 0) ? Math.min(stage.clientWidth, viewportW) : viewportW;
        const isDesktop = viewportW >= 900;

        let boardW, boardH;
        if (!isDesktop) {
            let mobileContentW = viewportW - 12;
            if (stage) {
                const cs = getComputedStyle(stage);
                const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
                if (stage.clientWidth > 0) {
                    mobileContentW = Math.min(viewportW - 10, Math.round(stage.clientWidth - padX));
                }
            }
            boardW = Math.max(260, mobileContentW);
            boardH = Math.round(boardW / ratio);
            const mobileMaxH = Math.round(boardW * 2.15);
            if (boardH > mobileMaxH) boardH = mobileMaxH;
        } else {
            const maxAllowedW = Math.min(arenaWidth - 32, 820);
            const maxAllowedH = Math.min(window.innerHeight * 0.66, 640);

            if (ratio >= 1) {
                boardW = maxAllowedW;
                boardH = Math.round(maxAllowedW / ratio);
                if (boardH > maxAllowedH) {
                    boardH = maxAllowedH;
                    boardW = Math.round(maxAllowedH * ratio);
                }
            } else {
                boardH = maxAllowedH;
                boardW = Math.round(maxAllowedH * ratio);
                if (boardW > maxAllowedW) {
                    boardW = maxAllowedW;
                    boardH = Math.round(maxAllowedW / ratio);
                }
            }
        }

        this.boardWrapper.style.width = `${boardW}px`;
        this.boardWrapper.style.height = `${boardH}px`;
        const controlWidth = isDesktop
            ? Math.max(310, Math.min(viewportW - 20, Math.max(boardW, 560)))
            : boardW;
        document.documentElement.style.setProperty('--board-max-width', `${controlWidth}px`);
    }

    startTimer() {
        if (this.timerStarted || this.isWon) return;
        this.timerStarted = true;
        this.timerInterval = setInterval(() => {
            this.seconds++;
            if (this.timeDisplay) this.timeDisplay.textContent = formatTime(this.seconds);
            if (this.scoreDisplay) {
                this.scoreDisplay.textContent = String(calculateScore(this.gridSize, this.seconds, this.moves, this.hintsUsed));
            }
        }, 1000);
    }

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        this.timerStarted = false;
    }

    pause() {
        this.wasRunningBeforePause = this.timerStarted;
        this.stopTimer();
    }

    resume() {
        if (this.wasRunningBeforePause && !this.isWon) {
            this.startTimer();
        }
        this.wasRunningBeforePause = false;
    }

    resetTimer() {
        this.stopTimer();
        this.wasRunningBeforePause = false;
        this.seconds = 0;
        if (this.timeDisplay) this.timeDisplay.textContent = '00:00';
    }

    startNewGame({
        imageUrl,
        aspectRatio = 1,
        gridSize = 3,
        title = 'Puzzle',
        isDaily = false,
        dailyDate = null,
        presetTiles = null,
        savedMoves = 0,
        savedSeconds = 0,
        savedHints = 0
    }) {
        this.resetTimer();
        this.currentImageUrl = imageUrl;
        this.imageAspectRatio = aspectRatio;
        this.gridSize = gridSize;
        this.imageTitle = title;
        this.isDaily = isDaily;
        this.dailyDate = dailyDate;

        this.moves = savedMoves;
        this.seconds = savedSeconds;
        this.hintsUsed = savedHints;
        this.selectedTileIndex = null;
        this.isWon = false;

        if (this.timeDisplay) this.timeDisplay.textContent = formatTime(this.seconds);
        if (this.movesDisplay) this.movesDisplay.textContent = String(this.moves);

        this.board?.classList.remove('puzzle-solved');
        this.boardWrapper?.classList.remove('puzzle-solved');
        this.setPeek(false);

        const size = this.gridSize;
        const total = size * size;
        this.board.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
        this.board.style.gridTemplateRows = `repeat(${size}, 1fr)`;

        if (Array.isArray(presetTiles) && presetTiles.length === total) {
            this.tiles = presetTiles.map(t => ({ ...t }));
        } else {
            const pieceData = [];
            for (let r = 0; r < size; r++) {
                for (let c = 0; c < size; c++) {
                    pieceData.push({ origIndex: r * size + c, origRow: r, origCol: c });
                }
            }
            const shuffled = [...pieceData];
            let attempts = 0;
            do {
                for (let i = shuffled.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
                }
                attempts++;
            } while (this.countCorrect(shuffled) > Math.min(2, Math.floor(total * 0.2)) && attempts < 20);
            this.tiles = shuffled;
        }

        this.updateBoardDimensions();
        this.renderBoard();
        this.updateStats();
        this.clearHints();
        this.setDefaultGuide();
    }

    countCorrect(arr = this.tiles) {
        return arr.reduce((acc, tile, idx) => acc + (tile.origIndex === idx ? 1 : 0), 0);
    }

    renderBoard() {
        this.board.innerHTML = '';
        this.tileElements = [];
        const size = this.gridSize;

        for (let i = 0; i < this.tiles.length; i++) {
            const tileEl = document.createElement('div');
            tileEl.className = 'puzzle-tile';
            tileEl.dataset.index = i;
            tileEl.setAttribute('tabindex', '0');
            tileEl.setAttribute('role', 'button');
            tileEl.setAttribute('aria-label', `Puzzle piece ${i + 1}`);
            tileEl.style.backgroundImage = `url("${this.currentImageUrl}")`;
            tileEl.style.backgroundSize = `${size * 100}% ${size * 100}%`;

            const numBadge = document.createElement('span');
            numBadge.className = 'tile-number';
            tileEl.appendChild(numBadge);

            this.board.appendChild(tileEl);
            this.tileElements.push(tileEl);
            this.updateTileElement(i);
        }
    }

    updateTileElement(index) {
        const tileEl = this.tileElements[index];
        if (!tileEl) return;
        const tile = this.tiles[index];
        const size = this.gridSize;

        const xPercent = size > 1 ? (tile.origCol / (size - 1)) * 100 : 0;
        const yPercent = size > 1 ? (tile.origRow / (size - 1)) * 100 : 0;
        tileEl.style.backgroundPosition = `${xPercent}% ${yPercent}%`;

        const numBadge = tileEl.querySelector('.tile-number');
        if (numBadge) numBadge.textContent = tile.origIndex + 1;
    }

    bindPointerInteractions() {
        const board = this.board;
        if (!board || board.dataset.uxBound === 'true') return;
        board.dataset.uxBound = 'true';

        let activePointerId = null;
        let sourceSlot = null;
        let sourceEl = null;
        let startX = 0;
        let startY = 0;
        let isDragging = false;
        let dragGhost = null;
        let currentHoverEl = null;
        let offsetX = 0;
        let offsetY = 0;

        const clearDragVisuals = () => {
            if (dragGhost?.parentNode) dragGhost.parentNode.removeChild(dragGhost);
            dragGhost = null;
            sourceEl?.classList.remove('dragging');
            currentHoverEl?.classList.remove('drag-hover');
            currentHoverEl = null;
            activePointerId = null;
            sourceSlot = null;
            sourceEl = null;
            isDragging = false;
        };

        const createGhost = (tileEl, rect) => {
            const ghost = document.createElement('div');
            ghost.className = 'puzzle-tile-ghost';
            ghost.style.width = `${rect.width}px`;
            ghost.style.height = `${rect.height}px`;
            ghost.style.left = `${rect.left}px`;
            ghost.style.top = `${rect.top}px`;
            ghost.style.backgroundImage = tileEl.style.backgroundImage;
            ghost.style.backgroundSize = tileEl.style.backgroundSize;
            ghost.style.backgroundPosition = tileEl.style.backgroundPosition;
            document.body.appendChild(ghost);
            return ghost;
        };

        board.addEventListener('pointerdown', (e) => {
            if (this.isWon) return;
            if (e.pointerType === 'mouse' && e.button !== 0) return;

            const tileEl = e.target.closest('.puzzle-tile');
            if (!tileEl || !board.contains(tileEl)) return;

            clearDragVisuals();
            activePointerId = e.pointerId;
            sourceEl = tileEl;
            sourceSlot = parseInt(tileEl.dataset.index, 10);
            startX = e.clientX;
            startY = e.clientY;

            const rect = tileEl.getBoundingClientRect();
            offsetX = e.clientX - rect.left;
            offsetY = e.clientY - rect.top;

            if (tileEl.setPointerCapture) {
                try { tileEl.setPointerCapture(e.pointerId); } catch {}
            }
        });

        board.addEventListener('pointermove', (e) => {
            if (activePointerId === null || e.pointerId !== activePointerId) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;

            if (!isDragging && Math.hypot(dx, dy) > 7) {
                isDragging = true;
                this.startTimer();
                this.sound?.playSelect();

                if (this.selectedTileIndex !== null) {
                    this.tileElements[this.selectedTileIndex]?.classList.remove('selected');
                    this.selectedTileIndex = null;
                }

                const rect = sourceEl.getBoundingClientRect();
                dragGhost = createGhost(sourceEl, rect);
                sourceEl.classList.add('dragging');
                this.setGuide('Drop it onto another piece to swap!');
            }

            if (isDragging && dragGhost) {
                dragGhost.style.left = `${e.clientX - offsetX}px`;
                dragGhost.style.top = `${e.clientY - offsetY}px`;

                const targetBelow = document.elementFromPoint(e.clientX, e.clientY);
                const hoverTile = targetBelow ? targetBelow.closest('.puzzle-tile') : null;

                if (currentHoverEl && currentHoverEl !== hoverTile) {
                    currentHoverEl.classList.remove('drag-hover');
                }
                if (hoverTile && hoverTile !== sourceEl && board.contains(hoverTile)) {
                    hoverTile.classList.add('drag-hover');
                    currentHoverEl = hoverTile;
                } else {
                    currentHoverEl = null;
                }
            }
        });

        const finishPointer = (e, cancelled) => {
            if (activePointerId === null || e.pointerId !== activePointerId) return;

            const wasDragging = isDragging;
            const slotA = sourceSlot;
            const hoveredTile = currentHoverEl;
            const tappedEl = !wasDragging ? sourceEl : null;

            clearDragVisuals();

            if (cancelled || this.isWon) {
                this.setDefaultGuide();
                return;
            }

            if (wasDragging) {
                const targetTile = hoveredTile || (() => {
                    const dropTarget = document.elementFromPoint(e.clientX, e.clientY);
                    return dropTarget ? dropTarget.closest('.puzzle-tile') : null;
                })();

                if (targetTile && board.contains(targetTile)) {
                    const slotB = parseInt(targetTile.dataset.index, 10);
                    if (!Number.isNaN(slotB) && slotA !== slotB) {
                        this.clearHints();
                        this.swapTiles(slotA, slotB);
                        this.setDefaultGuide();
                        return;
                    }
                }
                this.setDefaultGuide();
            } else if (tappedEl) {
                this.handleTapSlot(slotA);
            }
        };

        board.addEventListener('pointerup', (e) => finishPointer(e, false));
        board.addEventListener('pointercancel', (e) => finishPointer(e, true));

        board.addEventListener('keydown', (e) => {
            if (this.isWon) return;
            if (e.key !== 'Enter' && e.key !== ' ') return;
            const tileEl = e.target.closest('.puzzle-tile');
            if (!tileEl || !board.contains(tileEl)) return;
            e.preventDefault();
            this.handleTapSlot(parseInt(tileEl.dataset.index, 10));
        });
    }

    handleTapSlot(slot) {
        if (this.isWon || Number.isNaN(slot)) return;
        this.startTimer();

        if (this.selectedTileIndex === null) {
            this.selectedTileIndex = slot;
            this.tileElements[slot]?.classList.add('selected');
            this.sound?.playSelect();
            this.setGuide('Piece picked! Now tap where you want to place it');
        } else if (this.selectedTileIndex === slot) {
            this.tileElements[slot]?.classList.remove('selected');
            this.selectedTileIndex = null;
            this.sound?.playSelect();
            this.setDefaultGuide();
        } else {
            const firstSlot = this.selectedTileIndex;
            this.tileElements[firstSlot]?.classList.remove('selected');
            this.selectedTileIndex = null;
            this.clearHints();
            this.swapTiles(firstSlot, slot);
            this.setDefaultGuide();
        }
    }

    swapTiles(indexA, indexB) {
        const temp = this.tiles[indexA];
        this.tiles[indexA] = this.tiles[indexB];
        this.tiles[indexB] = temp;

        this.moves++;
        if (this.movesDisplay) this.movesDisplay.textContent = String(this.moves);

        this.updateTileElement(indexA);
        this.updateTileElement(indexB);

        this.sound?.playSwap();
        this.updateStats();
        this.checkWin();

        if (!this.isWon && this.onStateChange) {
            this.onStateChange(this.exportState());
        }
    }

    updateStats() {
        const total = this.gridSize * this.gridSize;
        const correct = this.countCorrect();
        if (this.placedDisplay) this.placedDisplay.textContent = `${correct}/${total}`;
        const percent = Math.round((correct / total) * 100);
        if (this.progressFill) this.progressFill.style.width = `${percent}%`;
        if (this.scoreDisplay) {
            this.scoreDisplay.textContent = String(calculateScore(this.gridSize, this.seconds, this.moves, this.hintsUsed));
        }
    }

    exportState() {
        return {
            imageUrl: this.currentImageUrl,
            aspectRatio: this.imageAspectRatio,
            gridSize: this.gridSize,
            title: this.imageTitle,
            isDaily: this.isDaily,
            dailyDate: this.dailyDate,
            tiles: this.tiles,
            moves: this.moves,
            seconds: this.seconds,
            hintsUsed: this.hintsUsed
        };
    }

    checkWin() {
        const total = this.gridSize * this.gridSize;
        const correct = this.countCorrect();
        if (correct === total && !this.isWon) {
            this.isWon = true;
            this.stopTimer();
            this.sound?.playWin();
            this.confetti?.fire();

            this.board?.classList.add('puzzle-solved');
            this.boardWrapper?.classList.add('puzzle-solved');
            this.clearHints();
            this.setDefaultGuide();

            const finalScore = calculateScore(this.gridSize, this.seconds, this.moves, this.hintsUsed);
            if (this.scoreDisplay) this.scoreDisplay.textContent = String(finalScore);

            if (this.onWin) {
                this.onWin({
                    gridSize: this.gridSize,
                    seconds: this.seconds,
                    formattedTime: formatTime(this.seconds),
                    moves: this.moves,
                    hintsUsed: this.hintsUsed,
                    score: finalScore,
                    isDaily: this.isDaily,
                    dailyDate: this.dailyDate,
                    imageTitle: this.imageTitle
                });
            }
        }
    }
}
