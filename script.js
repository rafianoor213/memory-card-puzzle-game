/* ==========================================================================
   COSMIC NEBULA MEMORY PUZZLE GAME - GAME LOGIC
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // --- Configuration & Constants ---
    const EMOJIS = [
        '🪐', '🚀', '🛸', '👾', '🌟', 
        '☄️', '🌍', '🌞', '🌙', '🛰️', 
        '📡', '👽', '🔭', '🧑‍🚀', '🌌', 
        '🌀', '🌠', '🎆'
    ];

    const DIFF_SETTINGS = {
        easy: { pairs: 8, cols: 4, name: 'Easy', gridClass: 'grid-easy' },
        medium: { pairs: 12, cols: 4, name: 'Medium', gridClass: 'grid-medium' },
        hard: { pairs: 18, cols: 6, name: 'Hard', gridClass: 'grid-hard' }
    };

    // --- State Variables ---
    let state = {
        difficulty: 'easy',
        cards: [],
        flippedCards: [],
        moves: 0,
        matches: 0,
        score: 0,
        streak: 0,
        comboMultiplier: 1.0,
        elapsedTime: 0,
        isMuted: false,
        canFlip: true,
        gameStarted: false,
        timerInterval: null,
        comboInterval: null,
        comboTimeRemaining: 0, // Max 100%
        highScores: { easy: 0, medium: 0, hard: 0 }
    };

    // --- DOM Elements ---
    const dom = {
        grid: document.getElementById('game-grid'),
        timeDisplay: document.querySelector('#stat-time .stat-value'),
        movesDisplay: document.querySelector('#stat-moves .stat-value'),
        scoreDisplay: document.querySelector('#stat-score .stat-value'),
        bestDisplay: document.querySelector('#stat-best .stat-value'),
        comboMultiplier: document.getElementById('combo-multiplier'),
        comboBar: document.getElementById('combo-timer-bar'),
        
        btnSound: document.getElementById('btn-sound'),
        btnDifficulty: document.getElementById('btn-difficulty'),
        currentDiffDisplay: document.getElementById('current-diff-display'),
        btnReset: document.getElementById('btn-reset'),
        
        welcomeModal: document.getElementById('welcome-modal'),
        btnStartGame: document.getElementById('btn-start-game'),
        diffOptions: document.querySelectorAll('.diff-option'),
        
        victoryModal: document.getElementById('victory-modal'),
        victoryRank: document.getElementById('victory-rank'),
        vScore: document.getElementById('v-score'),
        vTime: document.getElementById('v-time'),
        vMoves: document.getElementById('v-moves'),
        vCombo: document.getElementById('v-combo'),
        highscoreBanner: document.getElementById('highscore-banner'),
        btnVictoryRestart: document.getElementById('btn-victory-restart'),
        btnVictoryChangeDiff: document.getElementById('btn-victory-change-diff'),

        starfieldCanvas: document.getElementById('starfield-canvas'),
        effectsCanvas: document.getElementById('effects-canvas')
    };

    // --- Audio Synthesis System (Web Audio API) ---
    let audioCtx = null;

    function initAudioContext() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    }

    function playSound(type) {
        if (state.isMuted) return;
        initAudioContext();
        if (!audioCtx) return;

        const now = audioCtx.currentTime;

        switch (type) {
            case 'flip': {
                // Soft sweeping synth pop
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(150, now);
                osc.frequency.exponentialRampToValueAtTime(320, now + 0.1);
                
                gain.gain.setValueAtTime(0.08, now);
                gain.gain.linearRampToValueAtTime(0, now + 0.1);
                
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(now);
                osc.stop(now + 0.1);
                break;
            }
            case 'match': {
                // Uplifting major arpeggio
                const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5
                notes.forEach((freq, idx) => {
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    const timeOffset = idx * 0.07;
                    
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, now + timeOffset);
                    
                    gain.gain.setValueAtTime(0, now + timeOffset);
                    gain.gain.linearRampToValueAtTime(0.06, now + timeOffset + 0.02);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + timeOffset + 0.35);
                    
                    osc.connect(gain);
                    gain.connect(audioCtx.destination);
                    osc.start(now + timeOffset);
                    osc.stop(now + timeOffset + 0.4);
                });
                break;
            }
            case 'mismatch': {
                // Soft space warning synth
                const osc1 = audioCtx.createOscillator();
                const osc2 = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                
                osc1.type = 'sawtooth';
                osc2.type = 'square';
                
                osc1.frequency.setValueAtTime(130, now);
                osc1.frequency.linearRampToValueAtTime(90, now + 0.22);
                
                osc2.frequency.setValueAtTime(128, now);
                osc2.frequency.linearRampToValueAtTime(88, now + 0.22);
                
                gain.gain.setValueAtTime(0.05, now);
                gain.gain.linearRampToValueAtTime(0, now + 0.25);
                
                osc1.connect(gain);
                osc2.connect(gain);
                gain.connect(audioCtx.destination);
                
                osc1.start(now);
                osc2.start(now);
                osc1.stop(now + 0.25);
                osc2.stop(now + 0.25);
                break;
            }
            case 'victory': {
                // Stardust chimes
                const baseFreq = 523.25; // C5
                const pattern = [0, 2, 4, 7, 9, 11, 12, 14, 16, 19]; // Pentatonic pattern
                pattern.forEach((interval, idx) => {
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    const delay = idx * 0.08;
                    const freq = baseFreq * Math.pow(2, interval / 12);
                    
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, now + delay);
                    
                    gain.gain.setValueAtTime(0, now + delay);
                    gain.gain.linearRampToValueAtTime(0.05, now + delay + 0.03);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.55);
                    
                    osc.connect(gain);
                    gain.connect(audioCtx.destination);
                    osc.start(now + delay);
                    osc.stop(now + delay + 0.6);
                });
                break;
            }
            case 'click': {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(600, now);
                osc.frequency.exponentialRampToValueAtTime(100, now + 0.05);
                gain.gain.setValueAtTime(0.03, now);
                gain.gain.linearRampToValueAtTime(0, now + 0.05);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(now);
                osc.stop(now + 0.05);
                break;
            }
        }
    }

    // --- Interactive Starfield Background Canvas ---
    const starfield = {
        ctx: dom.starfieldCanvas.getContext('2d'),
        stars: [],
        nebulae: [],
        init() {
            this.resize();
            window.addEventListener('resize', () => this.resize());
            
            // Build permanent stars
            this.stars = [];
            const count = Math.floor((this.width * this.height) / 8000);
            for (let i = 0; i < count; i++) {
                this.stars.push({
                    x: Math.random() * this.width,
                    y: Math.random() * this.height,
                    size: Math.random() * 1.8 + 0.4,
                    alpha: Math.random() * 0.7 + 0.3,
                    speed: Math.random() * 0.03 + 0.01,
                    glow: Math.random() > 0.85
                });
            }

            // Create fake nebulae glows
            this.nebulae = [
                { x: this.width * 0.2, y: this.height * 0.3, r: Math.min(this.width, this.height) * 0.35, color: 'rgba(138, 43, 226, 0.08)' },
                { x: this.width * 0.8, y: this.height * 0.7, r: Math.min(this.width, this.height) * 0.4, color: 'rgba(0, 191, 255, 0.06)' },
                { x: this.width * 0.5, y: this.height * 0.5, r: Math.min(this.width, this.height) * 0.25, color: 'rgba(255, 0, 128, 0.04)' }
            ];

            this.animate();
        },
        resize() {
            this.width = window.innerWidth;
            this.height = window.innerHeight;
            dom.starfieldCanvas.width = this.width;
            dom.starfieldCanvas.height = this.height;
        },
        animate() {
            const ctx = this.ctx;
            ctx.clearRect(0, 0, this.width, this.height);
            
            // Draw nebulas
            this.nebulae.forEach(n => {
                const grad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
                grad.addColorStop(0, n.color);
                grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
                ctx.fill();
            });

            // Draw Stars
            ctx.fillStyle = '#ffffff';
            this.stars.forEach(star => {
                // Star drifting
                star.y -= star.speed;
                if (star.y < 0) {
                    star.y = this.height;
                    star.x = Math.random() * this.width;
                }

                // Star Twinkling
                star.alpha += (Math.random() - 0.5) * 0.05;
                star.alpha = Math.max(0.2, Math.min(1.0, star.alpha));

                ctx.globalAlpha = star.alpha;
                ctx.beginPath();
                ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
                ctx.fill();

                if (star.glow) {
                    ctx.shadowBlur = 10;
                    ctx.shadowColor = '#ffffff';
                    ctx.beginPath();
                    ctx.arc(star.x, star.y, star.size + 1, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.shadowBlur = 0; // reset
                }
            });
            ctx.globalAlpha = 1.0;

            requestAnimationFrame(() => this.animate());
        }
    };

    // --- Interactive Effects Canvas (Particles, Matching Sparks, Victory Confetti) ---
    const fx = {
        ctx: dom.effectsCanvas.getContext('2d'),
        particles: [],
        init() {
            this.resize();
            window.addEventListener('resize', () => this.resize());
            this.animate();
        },
        resize() {
            this.width = window.innerWidth;
            this.height = window.innerHeight;
            dom.effectsCanvas.width = this.width;
            dom.effectsCanvas.height = this.height;
        },
        spawnCardMatch(cardEl1, cardEl2) {
            const r1 = cardEl1.getBoundingClientRect();
            const r2 = cardEl2.getBoundingClientRect();
            const centers = [
                { x: r1.left + r1.width / 2, y: r1.top + r1.height / 2 },
                { x: r2.left + r2.width / 2, y: r2.top + r2.height / 2 }
            ];

            const colors = ['#00d2ff', '#a154ff', '#ff007f', '#39ff14'];

            centers.forEach(c => {
                // Spawn 24 glowing sparks around center
                for (let i = 0; i < 24; i++) {
                    const angle = Math.random() * Math.PI * 2;
                    const speed = Math.random() * 4 + 2;
                    this.particles.push({
                        x: c.x,
                        y: c.y,
                        vx: Math.cos(angle) * speed,
                        vy: Math.sin(angle) * speed,
                        size: Math.random() * 4 + 2,
                        color: colors[Math.floor(Math.random() * colors.length)],
                        alpha: 1.0,
                        decay: Math.random() * 0.02 + 0.015,
                        gravity: 0.02,
                        glow: true
                    });
                }
            });
        },
        spawnVictory() {
            const colors = ['#00d2ff', '#a154ff', '#ff007f', '#39ff14', '#ffd700'];
            // Continuous showers from corners and top
            for (let i = 0; i < 150; i++) {
                const isLeft = Math.random() > 0.5;
                this.particles.push({
                    x: isLeft ? 0 : this.width,
                    y: this.height * 0.8,
                    vx: (isLeft ? 1 : -1) * (Math.random() * 8 + 4),
                    vy: -(Math.random() * 12 + 6),
                    size: Math.random() * 6 + 3,
                    color: colors[Math.floor(Math.random() * colors.length)],
                    alpha: 1.0,
                    decay: Math.random() * 0.01 + 0.005,
                    gravity: 0.25,
                    glow: Math.random() > 0.5
                });
            }
        },
        animate() {
            const ctx = this.ctx;
            ctx.clearRect(0, 0, this.width, this.height);

            for (let i = this.particles.length - 1; i >= 0; i--) {
                const p = this.particles[i];
                p.x += p.vx;
                p.y += p.vy;
                p.vy += p.gravity;
                p.alpha -= p.decay;

                if (p.alpha <= 0) {
                    this.particles.splice(i, 1);
                    continue;
                }

                ctx.globalAlpha = p.alpha;
                ctx.fillStyle = p.color;

                if (p.glow) {
                    ctx.shadowBlur = 15;
                    ctx.shadowColor = p.color;
                }

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
                ctx.shadowBlur = 0; // reset
            }
            ctx.globalAlpha = 1.0;

            requestAnimationFrame(() => this.animate());
        }
    };

    // --- Storage / Local Highscores ---
    function loadHighScores() {
        try {
            const saved = localStorage.getItem('cosmic_nebula_highscores');
            if (saved) {
                state.highScores = JSON.parse(saved);
            }
        } catch (e) {
            console.error('Failed to load highscores', e);
        }
        updateHighscoreDisplay();
    }

    function saveHighScore(diff, score) {
        if (score > state.highScores[diff]) {
            state.highScores[diff] = score;
            try {
                localStorage.setItem('cosmic_nebula_highscores', JSON.stringify(state.highScores));
            } catch (e) {
                console.error('Failed to save highscores', e);
            }
            updateHighscoreDisplay();
            return true; // New record
        }
        return false;
    }

    function updateHighscoreDisplay() {
        const best = state.highScores[state.difficulty];
        dom.bestDisplay.textContent = best > 0 ? best : '--';
    }


    // --- Game Logic Functions ---
    
    // Shuffle helper (Fisher-Yates)
    function shuffleArray(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    // Set up board cards
    function setupCards() {
        const setting = DIFF_SETTINGS[state.difficulty];
        const numPairs = setting.pairs;
        
        // Pick random unique symbols from the EMOJIS pool
        const pool = shuffleArray([...EMOJIS]).slice(0, numPairs);
        
        // Double the array to make matching pairs
        let list = [];
        pool.forEach((symbol, index) => {
            list.push({ id: `${index}-a`, symbol, isFlipped: false, isMatched: false });
            list.push({ id: `${index}-b`, symbol, isFlipped: false, isMatched: false });
        });

        state.cards = shuffleArray(list);
    }

    // Render cards to grid
    function renderBoard() {
        dom.grid.innerHTML = '';
        dom.grid.className = `game-grid ${DIFF_SETTINGS[state.difficulty].gridClass}`;
        
        state.cards.forEach((card, index) => {
            const cardEl = document.createElement('div');
            cardEl.className = 'card';
            cardEl.dataset.index = index;
            cardEl.setAttribute('role', 'button');
            cardEl.setAttribute('aria-label', `Card ${index + 1}`);
            
            cardEl.innerHTML = `
                <div class="card-face card-back">
                    <span class="card-back-symbol">🌟</span>
                </div>
                <div class="card-face card-front">
                    <span class="card-symbol">${card.symbol}</span>
                </div>
            `;
            
            cardEl.addEventListener('click', () => handleCardClick(index, cardEl));
            dom.grid.appendChild(cardEl);
        });
    }

    // Handle Card Click
    function handleCardClick(index, cardEl) {
        if (!state.canFlip || !state.gameStarted) return;
        
        const card = state.cards[index];
        
        // Prevent clicking already flipped or matched cards
        if (card.isFlipped || card.isMatched) return;

        // Sound effect
        playSound('flip');

        // Start timer on first move
        if (state.moves === 0 && state.elapsedTime === 0) {
            startTimer();
        }

        // Flip the card
        card.isFlipped = true;
        cardEl.classList.add('flipped');
        state.flippedCards.push({ card, el: cardEl });

        // Check if two cards are flipped
        if (state.flippedCards.length === 2) {
            state.moves++;
            dom.movesDisplay.textContent = state.moves;
            
            checkMatch();
        }
    }

    // Check Match
    function checkMatch() {
        state.canFlip = false;
        
        const [c1, c2] = state.flippedCards;
        const isMatch = c1.card.symbol === c2.card.symbol;

        if (isMatch) {
            handleMatch(c1, c2);
        } else {
            handleMismatch(c1, c2);
        }
    }

    // Successful Match
    function handleMatch(c1, c2) {
        c1.card.isMatched = true;
        c2.card.isMatched = true;
        
        c1.el.classList.add('matched');
        c2.el.classList.add('matched');

        // Sparkle visuals & Audio
        fx.spawnCardMatch(c1.el, c2.el);
        playSound('match');

        // Increment matches
        state.matches++;

        // Handle Combo system
        state.streak++;
        // Update multiplier: increases by +0.2x per streak, max 3.0x
        state.comboMultiplier = Math.min(3.0, 1.0 + (state.streak - 1) * 0.2);
        dom.comboMultiplier.textContent = `${state.comboMultiplier.toFixed(1)}x`;
        
        // Restart combo decay timer
        resetComboTimer();

        // Calculate score additions: 100 base score * multiplier
        const scoreGain = Math.round(100 * state.comboMultiplier);
        state.score += scoreGain;
        dom.scoreDisplay.textContent = state.score;

        // Flash combo multiplier
        dom.comboMultiplier.classList.add('pulse-glow');
        setTimeout(() => dom.comboMultiplier.classList.remove('pulse-glow'), 300);

        // Reset flipped state tracking
        state.flippedCards = [];
        state.canFlip = true;

        // Check Win Condition
        const totalPairs = DIFF_SETTINGS[state.difficulty].pairs;
        if (state.matches === totalPairs) {
            handleWin();
        }
    }

    // Mismatched Cards
    function handleMismatch(c1, c2) {
        c1.el.classList.add('mismatched');
        c2.el.classList.add('mismatched');
        
        playSound('mismatch');

        // Lose combo multiplier
        resetComboMultiplier();

        // Small score decay
        state.score = Math.max(0, state.score - 10);
        dom.scoreDisplay.textContent = state.score;

        setTimeout(() => {
            c1.card.isFlipped = false;
            c2.card.isFlipped = false;
            
            c1.el.classList.remove('flipped', 'mismatched');
            c2.el.classList.remove('flipped', 'mismatched');
            
            state.flippedCards = [];
            state.canFlip = true;
        }, 800);
    }

    // Combo system timers
    function resetComboTimer() {
        clearInterval(state.comboInterval);
        state.comboTimeRemaining = 100;
        dom.comboBar.style.width = '100%';

        // Combo bar decays over 6 seconds
        const decayRate = 1.5; // per 100ms
        state.comboInterval = setInterval(() => {
            state.comboTimeRemaining -= decayRate;
            if (state.comboTimeRemaining <= 0) {
                state.comboTimeRemaining = 0;
                resetComboMultiplier();
                clearInterval(state.comboInterval);
            }
            dom.comboBar.style.width = `${state.comboTimeRemaining}%`;
        }, 100);
    }

    function resetComboMultiplier() {
        state.streak = 0;
        state.comboMultiplier = 1.0;
        dom.comboMultiplier.textContent = '1.0x';
        dom.comboBar.style.width = '0%';
    }

    // Timer Controls
    function startTimer() {
        clearInterval(state.timerInterval);
        state.elapsedTime = 0;
        dom.timeDisplay.textContent = '00:00';
        
        state.timerInterval = setInterval(() => {
            state.elapsedTime++;
            const minutes = String(Math.floor(state.elapsedTime / 60)).padStart(2, '0');
            const seconds = String(state.elapsedTime % 60).padStart(2, '0');
            dom.timeDisplay.textContent = `${minutes}:${seconds}`;

            // Soft score decay as time goes by to favor speed runners
            if (state.elapsedTime % 10 === 0 && state.score > 10) {
                state.score = Math.max(0, state.score - 5);
                dom.scoreDisplay.textContent = state.score;
            }
        }, 1000);
    }

    function stopTimer() {
        clearInterval(state.timerInterval);
    }

    // Handle Victory State
    function handleWin() {
        stopTimer();
        clearInterval(state.comboInterval);
        
        playSound('victory');
        fx.spawnVictory();

        // Calculate Rank based on performance efficiency (Moves & Time compared to difficulty thresholds)
        let rank = 'B';
        const moves = state.moves;
        const time = state.elapsedTime;
        
        if (state.difficulty === 'easy') {
            if (moves <= 10 && time <= 20) rank = 'S';
            else if (moves <= 14 && time <= 35) rank = 'A';
            else if (moves <= 18 && time <= 50) rank = 'B';
            else rank = 'C';
        } else if (state.difficulty === 'medium') {
            if (moves <= 16 && time <= 40) rank = 'S';
            else if (moves <= 22 && time <= 65) rank = 'A';
            else if (moves <= 28 && time <= 90) rank = 'B';
            else rank = 'C';
        } else { // hard
            if (moves <= 26 && time <= 75) rank = 'S';
            else if (moves <= 36 && time <= 120) rank = 'A';
            else if (moves <= 46 && time <= 180) rank = 'B';
            else rank = 'C';
        }

        // Save High Score & check if it is a new record
        const isNewRecord = saveHighScore(state.difficulty, state.score);

        // Display results in Victory Modal
        dom.victoryRank.textContent = rank;
        // Color code rank
        if (rank === 'S') dom.victoryRank.style.color = '#39ff14'; // neon green
        else if (rank === 'A') dom.victoryRank.style.color = '#00d2ff'; // cyan
        else if (rank === 'B') dom.victoryRank.style.color = '#ffd700'; // gold
        else dom.victoryRank.style.color = '#ff007f'; // accent pink

        dom.vScore.textContent = state.score;
        dom.vMoves.textContent = state.moves;
        
        const min = String(Math.floor(time / 60)).padStart(2, '0');
        const sec = String(time % 60).padStart(2, '0');
        dom.vTime.textContent = `${min}:${sec}`;
        dom.vCombo.textContent = `${state.comboMultiplier.toFixed(1)}x`;

        if (isNewRecord) {
            dom.highscoreBanner.classList.remove('hidden');
        } else {
            dom.highscoreBanner.classList.add('hidden');
        }

        setTimeout(() => {
            dom.victoryModal.classList.add('active');
        }, 1000);
    }

    // Reset Game Settings
    function resetGame() {
        stopTimer();
        clearInterval(state.comboInterval);
        
        state.moves = 0;
        state.matches = 0;
        state.score = 0;
        state.streak = 0;
        state.comboMultiplier = 1.0;
        state.elapsedTime = 0;
        state.flippedCards = [];
        state.canFlip = true;
        
        dom.movesDisplay.textContent = '0';
        dom.timeDisplay.textContent = '00:00';
        dom.scoreDisplay.textContent = '0';
        dom.comboMultiplier.textContent = '1.0x';
        dom.comboBar.style.width = '0%';
        
        setupCards();
        renderBoard();
        loadHighScores();
    }


    // --- Interactivity & UI Click Handlers ---
    
    // Choose Difficulty in Modal
    dom.diffOptions.forEach(opt => {
        opt.addEventListener('click', () => {
            playSound('click');
            dom.diffOptions.forEach(o => o.classList.remove('active'));
            opt.classList.add('active');
            state.difficulty = opt.dataset.difficulty;
        });
    });

    // Launch Game Action
    dom.btnStartGame.addEventListener('click', () => {
        playSound('click');
        dom.welcomeModal.classList.remove('active');
        dom.currentDiffDisplay.textContent = DIFF_SETTINGS[state.difficulty].name;
        state.gameStarted = true;
        resetGame();
    });

    // Sound toggle button
    dom.btnSound.addEventListener('click', () => {
        state.isMuted = !state.isMuted;
        dom.btnSound.querySelector('.icon').textContent = state.isMuted ? '🔇' : '🔊';
        playSound('click');
    });

    // Top reset button
    dom.btnReset.addEventListener('click', () => {
        playSound('click');
        resetGame();
    });

    // Top difficulty button (returns to difficulty welcome modal)
    dom.btnDifficulty.addEventListener('click', () => {
        playSound('click');
        stopTimer();
        clearInterval(state.comboInterval);
        state.gameStarted = false;
        
        // Preset active selection in welcome modal
        dom.diffOptions.forEach(o => {
            if (o.dataset.difficulty === state.difficulty) {
                o.classList.add('active');
            } else {
                o.classList.remove('active');
            }
        });
        
        dom.welcomeModal.classList.add('active');
    });

    // Victory Restart
    dom.btnVictoryRestart.addEventListener('click', () => {
        playSound('click');
        dom.victoryModal.classList.remove('active');
        resetGame();
    });

    // Victory Change Difficulty
    dom.btnVictoryChangeDiff.addEventListener('click', () => {
        playSound('click');
        dom.victoryModal.classList.remove('active');
        dom.welcomeModal.classList.add('active');
    });

    // --- Bootstrapping ---
    starfield.init();
    fx.init();
    loadHighScores();
});
