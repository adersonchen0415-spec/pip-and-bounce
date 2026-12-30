'use strict';

(() => {
  const COLS = 20;
  const ROWS = 15;
  const MAX_QUEUE = 2;
  const COMBO_WINDOW_SEC = 4.2;
  const WARNING_SEC = 1.85;
  const SHIELD_INTERVAL = 6;
  const STORAGE_KEY_BEST = 'pip_bounce_best_v1';
  const STORAGE_KEY_THEME = 'pip_bounce_theme_v1';
  const STORAGE_KEY_MUTE = 'pip_bounce_mute_v1';

  const MODES = {
    easy: {
      label: 'Easy',
      summary: 'Easy · Wrap edges · 1 starter pinball',
      ruleNote: 'Edges wrap around',
      wrap: true,
      baseSpeed: 6.2,
      maxSpeed: 9.8,
      speedStep: 0.14,
      initialBalls: 1,
      maxBalls: 3,
      dotsPerBall: 6,
      ballSpeed: 3.15,
      ballMaxSpeed: 4.5,
      bumpers: []
    },
    normal: {
      label: 'Normal',
      summary: 'Normal · Wrap edges · 2 starter pinballs & bumpers',
      ruleNote: 'Edges wrap · 2 bumpers',
      wrap: true,
      baseSpeed: 7.4,
      maxSpeed: 11.4,
      speedStep: 0.18,
      initialBalls: 2,
      maxBalls: 5,
      dotsPerBall: 5,
      ballSpeed: 3.8,
      ballMaxSpeed: 5.5,
      bumpers: [
        { x: 6, y: 4, r: 0.62 },
        { x: 14, y: 11, r: 0.62 }
      ]
    },
    hard: {
      label: 'Hard',
      summary: 'Hard · Solid walls · 3 starter pinballs & bumpers',
      ruleNote: 'Solid walls · 2 bumpers',
      wrap: false,
      baseSpeed: 8.6,
      maxSpeed: 13.0,
      speedStep: 0.22,
      initialBalls: 3,
      maxBalls: 6,
      dotsPerBall: 4,
      ballSpeed: 4.45,
      ballMaxSpeed: 6.3,
      bumpers: [
        { x: 6, y: 4, r: 0.62 },
        { x: 14, y: 11, r: 0.62 }
      ]
    }
  };

  const DIRS = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  };

  const THEMES = {
    light: {
      feltA: '#fbf7ee',
      feltB: '#f2eadb',
      dotGrid: 'rgba(130, 112, 86, 0.13)',
      edgeDash: 'rgba(29, 127, 90, 0.35)',
      wallRim: '#9d8c74',
      snakeHead: '#186f4e',
      snakeMid: '#249468',
      snakeTail: '#43b888',
      snakeOutline: 'rgba(15, 62, 43, 0.22)',
      snakeBelly: 'rgba(255, 255, 255, 0.24)',
      dot: '#e24c2e',
      dotGlow: 'rgba(226, 76, 46, 0.24)',
      shield: '#0d9c8e',
      shieldGlow: 'rgba(13, 156, 142, 0.25)',
      bumperOuter: '#d48d28',
      bumperInner: '#f7e5be',
      bumperHit: '#ffcf6b',
      ballRing: '#b83227',
      ballShadow: 'rgba(40, 30, 18, 0.26)',
      ballTrail: 'rgba(184, 50, 39, 0.14)',
      warn: 'rgba(184, 50, 39, 0.72)',
      warnBg: 'rgba(184, 50, 39, 0.11)',
      popup: '#241f1a',
      popupCombo: '#c97f17',
      popupShield: '#0b8579'
    },
    dark: {
      feltA: '#282520',
      feltB: '#211e1a',
      dotGrid: 'rgba(230, 214, 186, 0.08)',
      edgeDash: 'rgba(44, 177, 125, 0.42)',
      wallRim: '#706556',
      snakeHead: '#27b07b',
      snakeMid: '#37c98f',
      snakeTail: '#58dba6',
      snakeOutline: 'rgba(0, 0, 0, 0.35)',
      snakeBelly: 'rgba(255, 255, 255, 0.22)',
      dot: '#ff694a',
      dotGlow: 'rgba(255, 105, 74, 0.28)',
      shield: '#2fd0be',
      shieldGlow: 'rgba(47, 208, 190, 0.26)',
      bumperOuter: '#e39e38',
      bumperInner: '#3e3322',
      bumperHit: '#ffcf6b',
      ballRing: '#e2574c',
      ballShadow: 'rgba(0, 0, 0, 0.5)',
      ballTrail: 'rgba(226, 87, 76, 0.18)',
      warn: 'rgba(255, 114, 98, 0.85)',
      warnBg: 'rgba(255, 114, 98, 0.14)',
      popup: '#f5efe5',
      popupCombo: '#efb04a',
      popupShield: '#4ee2d1'
    }
  };

  // DOM refs
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const canvasWrap = document.getElementById('canvas-wrap');

  const hudScore = document.getElementById('hud-score');
  const hudBest = document.getElementById('hud-best');
  const hudDots = document.getElementById('hud-dots');
  const hudBalls = document.getElementById('hud-balls');
  const hudCombo = document.getElementById('hud-combo');
  const hudComboWrap = document.getElementById('hud-combo-wrap');
  const hudShieldWrap = document.getElementById('hud-shield-wrap');
  const hudShield = document.getElementById('hud-shield');

  const overlayStart = document.getElementById('overlay-start');
  const overlayPause = document.getElementById('overlay-pause');
  const overlayOver = document.getElementById('overlay-over');
  const modeSummary = document.getElementById('mode-summary');
  const ruleNote = document.getElementById('rule-note');
  const overReason = document.getElementById('over-reason');
  const overTitle = document.getElementById('over-title');
  const overScore = document.getElementById('over-score');
  const overBest = document.getElementById('over-best');
  const overDots = document.getElementById('over-dots');
  const overTime = document.getElementById('over-time');

  const btnPlay = document.getElementById('btn-play');
  const btnResume = document.getElementById('btn-resume');
  const btnRestartPaused = document.getElementById('btn-restart-paused');
  const btnPlayAgain = document.getElementById('btn-play-again');
  const btnPause = document.getElementById('btn-pause');
  const btnMute = document.getElementById('btn-mute');
  const btnTheme = document.getElementById('btn-theme');
  const iconSoundOn = document.getElementById('icon-sound-on');
  const iconSoundOff = document.getElementById('icon-sound-off');
  const iconPause = document.getElementById('icon-pause');
  const iconResume = document.getElementById('icon-resume');
  const iconMoon = document.getElementById('icon-moon');
  const iconSun = document.getElementById('icon-sun');
  const modeBtns = Array.from(document.querySelectorAll('.mode-btn'));
  const dpadBtns = Array.from(document.querySelectorAll('.dpad-btn'));

  // Persistent helpers
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage blocked in private/sandbox contexts
    }
  }

  // Audio synthesizer
  let audioCtx = null;
  let muted = Boolean(loadJSON(STORAGE_KEY_MUTE, false));

  function ensureAudio() {
    if (muted) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type = 'sine', gainPeak = 0.08, endFreq = null, delay = 0) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const sfx = {
    eat(combo) {
      const base = 440 + Math.min(combo - 1, 6) * 58;
      playTone(base, 0.13, 'triangle', 0.1, base * 1.18);
      playTone(base * 1.5, 0.1, 'sine', 0.05, base * 1.65, 0.04);
    },
    shieldPickup() {
      playTone(523, 0.14, 'sine', 0.09, 659);
      playTone(659, 0.16, 'sine', 0.08, 784, 0.07);
      playTone(988, 0.22, 'triangle', 0.06, 1046, 0.13);
    },
    shieldDeflect() {
      playTone(320, 0.12, 'triangle', 0.11, 780);
      playTone(680, 0.16, 'sine', 0.07, 420, 0.06);
    },
    bounce(isBumper) {
      if (isBumper) {
        playTone(620, 0.09, 'sine', 0.055, 860);
      } else {
        playTone(260, 0.045, 'sine', 0.022, 180);
      }
    },
    ballSpawn() {
      playTone(392, 0.1, 'sine', 0.04, 440);
    },
    gameOver() {
      playTone(290, 0.18, 'sawtooth', 0.055, 190);
      playTone(210, 0.28, 'triangle', 0.075, 110, 0.1);
    },
    start() {
      playTone(392, 0.1, 'triangle', 0.075, 523);
      playTone(523, 0.14, 'triangle', 0.07, 659, 0.065);
    }
  };

  // Game state
  let modeKey = 'easy';
  let bestScores = loadJSON(STORAGE_KEY_BEST, { easy: 0, normal: 0, hard: 0 });
  if (typeof bestScores !== 'object' || bestScores === null) {
    bestScores = { easy: 0, normal: 0, hard: 0 };
  }

  let theme = loadJSON(STORAGE_KEY_THEME, null);
  if (theme !== 'light' && theme !== 'dark') {
    theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  let phase = 'idle'; // 'idle' | 'playing' | 'paused' | 'over'
  let timeSec = 0;
  let elapsedSec = 0;
  let score = 0;
  let dotsEaten = 0;
  let combo = 1;
  let comboTimer = 0;
  let hasShield = false;
  let shieldFlash = 0;
  let invulnTimer = 0;
  let screenShake = 0;
  let endReason = '';
  let beatBest = false;

  let snake = [];
  let prevSnake = [];
  let dir = DIRS.right;
  let inputQueue = [];
  let moveAccum = 0;
  let moveProgress = 0;
  let pendingGrow = 0;

  let dot = null;
  let shieldBerry = null;
  let balls = [];
  let bumperFlash = [];
  let particles = [];
  let popups = [];
  let ripplers = [];

  let canvasW = 800;
  let canvasH = 600;
  let dpr = 1;
  let cellSize = 40;
  let rafId = null;
  let lastTs = 0;

  function applyTheme(nextTheme) {
    theme = nextTheme;
    document.documentElement.setAttribute('data-theme', theme);
    iconMoon.classList.toggle('is-hidden', theme === 'dark');
    iconSun.classList.toggle('is-hidden', theme !== 'dark');
    saveJSON(STORAGE_KEY_THEME, theme);
  }

  function applyMute(nextMuted) {
    muted = nextMuted;
    btnMute.setAttribute('aria-pressed', String(muted));
    btnMute.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
    iconSoundOn.classList.toggle('is-hidden', muted);
    iconSoundOff.classList.toggle('is-hidden', !muted);
    saveJSON(STORAGE_KEY_MUTE, muted);
  }

  function updateHud(pulseScore = false) {
    const best = Math.max(bestScores[modeKey] || 0, score);
    hudScore.textContent = String(score);
    hudBest.textContent = String(best);
    hudDots.textContent = String(dotsEaten);
    hudBalls.textContent = String(balls.filter((b) => b.active).length);
    hudCombo.textContent = `×${combo}`;
    hudComboWrap.style.opacity = combo > 1 ? '1' : '0.68';
    hudShieldWrap.classList.toggle('is-hidden', !hasShield);
    hudShield.textContent = hasShield ? 'READY' : 'OFF';

    if (pulseScore) {
      hudScore.parentElement.classList.remove('is-pulse');
      void hudScore.parentElement.offsetWidth;
      hudScore.parentElement.classList.add('is-pulse');
    }
  }

  function setMode(nextMode) {
    if (!MODES[nextMode]) return;
    modeKey = nextMode;
    const cfg = MODES[modeKey];
    modeBtns.forEach((btn) => {
      const active = btn.dataset.mode === modeKey;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    modeSummary.textContent = cfg.summary;
    ruleNote.textContent = cfg.ruleNote;

    resetWorld(true);
    phase = 'idle';
    syncOverlays();
    updateHud();
  }

  function syncOverlays() {
    overlayStart.classList.toggle('is-hidden', phase !== 'idle');
    overlayPause.classList.toggle('is-hidden', phase !== 'paused');
    overlayOver.classList.toggle('is-hidden', phase !== 'over');

    const canPause = phase === 'playing' || phase === 'paused';
    btnPause.disabled = !canPause;
    btnPause.setAttribute('aria-pressed', String(phase === 'paused'));
    btnPause.setAttribute('aria-label', phase === 'paused' ? 'Resume game' : 'Pause game');
    iconPause.classList.toggle('is-hidden', phase === 'paused');
    iconResume.classList.toggle('is-hidden', phase !== 'paused');
  }

  function isCellNearBumper(cx, cy, extra = 0.25) {
    const cfg = MODES[modeKey];
    const px = cx + 0.5;
    const py = cy + 0.5;
    return cfg.bumpers.some((b) => Math.hypot(px - b.x, py - b.y) < b.r + 0.5 + extra);
  }

  function cellOccupiedBySnake(cx, cy) {
    return snake.some((s) => s.x === cx && s.y === cy);
  }

  function pickSafeDotCell(avoidOther = null, minBallDist = 1.35) {
    for (let attempt = 0; attempt < 250; attempt++) {
      const cx = 1 + Math.floor(Math.random() * (COLS - 2));
      const cy = 1 + Math.floor(Math.random() * (ROWS - 2));
      if (cellOccupiedBySnake(cx, cy)) continue;
      if (isCellNearBumper(cx, cy, 0.25)) continue;
      if (avoidOther && avoidOther.x === cx && avoidOther.y === cy) continue;
      const head = snake[0];
      if (head && Math.hypot(cx - head.x, cy - head.y) < 1.5) continue;
      const tooCloseToBall = balls.some(
        (b) => Math.hypot(cx + 0.5 - b.x, cy + 0.5 - b.y) < minBallDist
      );
      if (tooCloseToBall && attempt < 180) continue;
      return { x: cx, y: cy, born: timeSec };
    }
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (!cellOccupiedBySnake(x, y) && !isCellNearBumper(x, y, 0.1)) {
          return { x, y, born: timeSec };
        }
      }
    }
    return { x: 2, y: 2, born: timeSec };
  }

  function spawnPinball(immediate = false) {
    const cfg = MODES[modeKey];
    const head = snake[0] || { x: COLS / 2, y: ROWS / 2 };
    let sx = COLS - 2.5;
    let sy = 2.5;

    for (let attempt = 0; attempt < 140; attempt++) {
      const tx = 1.6 + Math.random() * (COLS - 3.2);
      const ty = 1.6 + Math.random() * (ROWS - 3.2);
      const nearHead = Math.hypot(tx - (head.x + 0.5), ty - (head.y + 0.5)) < 4.5;
      const nearBumper = cfg.bumpers.some((b) => Math.hypot(tx - b.x, ty - b.y) < b.r + 1.0);
      const nearOtherBall = balls.some((b) => Math.hypot(tx - b.x, ty - b.y) < 2.2);
      if (!nearHead && !nearBumper && !nearOtherBall) {
        sx = tx;
        sy = ty;
        break;
      }
    }

    // Diagonal launch angle that avoids pure horizontal/vertical trapping
    const baseAngles = [0.64, 0.85, 2.32, 2.52, -0.66, -0.86, -2.3, -2.5];
    const angle = baseAngles[Math.floor(Math.random() * baseAngles.length)] + (Math.random() - 0.5) * 0.22;
    const speed = cfg.ballSpeed;

    balls.push({
      x: sx,
      y: sy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: 0.36,
      active: immediate,
      warnTimer: immediate ? 0 : WARNING_SEC,
      trail: [],
      pulse: 0
    });

    if (!immediate) {
      sfx.ballSpawn();
    }
  }

  function resetWorld(forPreview = false) {
    const cfg = MODES[modeKey];
    const startX = 9;
    const startY = Math.floor(ROWS / 2);

    snake = [
      { x: startX, y: startY },
      { x: startX - 1, y: startY },
      { x: startX - 2, y: startY }
    ];
    prevSnake = snake.map((s) => ({ x: s.x, y: s.y }));
    dir = DIRS.right;
    inputQueue = [];
    moveAccum = 0;
    moveProgress = 0;
    pendingGrow = 0;

    elapsedSec = 0;
    score = 0;
    dotsEaten = 0;
    combo = 1;
    comboTimer = 0;
    hasShield = false;
    shieldFlash = 0;
    invulnTimer = 0;
    screenShake = 0;
    beatBest = false;
    endReason = '';

    balls = [];
    bumperFlash = cfg.bumpers.map(() => 0);
    particles = [];
    popups = [];
    ripplers = [];
    shieldBerry = null;

    for (let i = 0; i < cfg.initialBalls; i++) {
      spawnPinball(forPreview || i === 0);
    }
    if (!forPreview && cfg.initialBalls > 1) {
      // Let extra starter balls telegraph briefly so round starts fairly
      for (let i = 1; i < balls.length; i++) {
        balls[i].active = false;
        balls[i].warnTimer = 1.1 + (i - 1) * 0.45;
      }
    }

    dot = pickSafeDotCell(null, 1.2);
  }

  function startGame() {
    ensureAudio();
    resetWorld(false);
    phase = 'playing';
    syncOverlays();
    updateHud();
    sfx.start();
  }

  function togglePause() {
    if (phase === 'playing') {
      phase = 'paused';
      syncOverlays();
    } else if (phase === 'paused') {
      phase = 'playing';
      lastTs = performance.now();
      syncOverlays();
    }
  }

  function triggerGameOver(reason) {
    if (phase === 'over') return;
    phase = 'over';
    endReason = reason;
    screenShake = 0.28;
    sfx.gameOver();

    const prevBest = bestScores[modeKey] || 0;
    if (score > prevBest) {
      bestScores[modeKey] = score;
      saveJSON(STORAGE_KEY_BEST, bestScores);
      beatBest = true;
    }

    overReason.textContent = reason;
    overTitle.textContent = beatBest && score > 0 ? 'New Best!' : score >= 120 ? 'Awesome dodge!' : 'Good run!';
    overScore.textContent = String(score);
    overBest.textContent = String(Math.max(bestScores[modeKey] || 0, score));
    overDots.textContent = String(dotsEaten);
    overTime.textContent = `${Math.floor(elapsedSec)}s`;

    const head = snake[0];
    if (head) {
      spawnBurst(head.x + 0.5, head.y + 0.5, theme === 'dark' ? '#ff694a' : '#e24c2e', 16, 4.6);
    }

    syncOverlays();
    updateHud();
  }

  function enqueueDirection(name) {
    const next = DIRS[name];
    if (!next) return;
    if (phase === 'idle') {
      startGame();
    }
    if (phase !== 'playing') return;

    const lastDir = inputQueue.length > 0 ? inputQueue[inputQueue.length - 1] : dir;
    if (next.x === lastDir.x && next.y === lastDir.y) return;
    if (next.x === -lastDir.x && next.y === -lastDir.y) return;

    if (inputQueue.length < MAX_QUEUE) {
      inputQueue.push(next);
    }
  }

  function spawnBurst(gx, gy, color, count = 10, maxSpeed = 3.2) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (0.4 + Math.random() * 0.85) * maxSpeed;
      particles.push({
        x: gx,
        y: gy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        r: 0.08 + Math.random() * 0.08,
        color
      });
    }
  }

  function spawnPopup(gx, gy, text, kind = 'normal') {
    popups.push({
      x: gx,
      y: gy,
      text,
      kind,
      life: 0.78,
      maxLife: 0.78
    });
  }

  function spawnRipple(gx, gy, color) {
    ripplers.push({
      x: gx,
      y: gy,
      r: 0.25,
      maxR: 1.55,
      life: 0.42,
      maxLife: 0.42,
      color
    });
  }

  function currentSnakeSpeed() {
    const cfg = MODES[modeKey];
    return Math.min(cfg.maxSpeed, cfg.baseSpeed + dotsEaten * cfg.speedStep);
  }

  function currentBallSpeed() {
    const cfg = MODES[modeKey];
    return Math.min(cfg.ballMaxSpeed, cfg.ballSpeed + dotsEaten * 0.075);
  }

  function stepSnake() {
    const cfg = MODES[modeKey];
    prevSnake = snake.map((s) => ({ x: s.x, y: s.y }));

    if (inputQueue.length > 0) {
      dir = inputQueue.shift();
    }

    let nx = snake[0].x + dir.x;
    let ny = snake[0].y + dir.y;

    if (cfg.wrap) {
      nx = (nx + COLS) % COLS;
      ny = (ny + ROWS) % ROWS;
    } else if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) {
      triggerGameOver('Hit the wall');
      return;
    }

    // Check bumper collision for snake head
    if (cfg.bumpers.some((b) => Math.hypot(nx + 0.5 - b.x, ny + 0.5 - b.y) < b.r + 0.36)) {
      if (hasShield || invulnTimer > 0) {
        if (hasShield) {
          hasShield = false;
          shieldFlash = 0.5;
          invulnTimer = 0.85;
          sfx.shieldDeflect();
          spawnPopup(nx + 0.5, ny + 0.2, 'BLOCKED!', 'shield');
          updateHud();
        }
        return;
      }
      triggerGameOver('Bumped into a bumper');
      return;
    }

    const willEatDot = dot && nx === dot.x && ny === dot.y;
    const willEatShield = shieldBerry && nx === shieldBerry.x && ny === shieldBerry.y;
    const bodyCheckEnd = pendingGrow > 0 || willEatDot ? snake.length : snake.length - 1;

    for (let i = 0; i < bodyCheckEnd; i++) {
      if (snake[i].x === nx && snake[i].y === ny) {
        triggerGameOver('Ran into your own tail');
        return;
      }
    }

    snake.unshift({ x: nx, y: ny });
    if (pendingGrow > 0) {
      pendingGrow--;
    } else {
      snake.pop();
      // Keep prevSnake aligned with shifted length if needed
    }

    const p = THEMES[theme];

    if (willEatDot) {
      dotsEaten++;
      if (comboTimer > 0) {
        combo = Math.min(5, combo + 1);
      } else {
        combo = 1;
      }
      comboTimer = COMBO_WINDOW_SEC;
      const points = 10 * combo;
      score += points;
      pendingGrow++;

      spawnBurst(dot.x + 0.5, dot.y + 0.5, p.dot, 10, 3.1);
      spawnRipple(dot.x + 0.5, dot.y + 0.5, p.dot);
      spawnPopup(
        dot.x + 0.5,
        dot.y + 0.15,
        combo > 1 ? `+${points} ×${combo}` : `+${points}`,
        combo > 1 ? 'combo' : 'normal'
      );
      sfx.eat(combo);

      // Update live high score seamlessly
      if (score > (bestScores[modeKey] || 0)) {
        bestScores[modeKey] = score;
        saveJSON(STORAGE_KEY_BEST, bestScores);
        beatBest = true;
      }

      // Add another pinball as player progresses
      const targetBalls = Math.min(
        cfg.maxBalls,
        cfg.initialBalls + Math.floor(dotsEaten / cfg.dotsPerBall)
      );
      if (balls.length < targetBalls) {
        spawnPinball(false);
      }

      // Spawn a protective shield berry periodically if player doesn't have one
      if (!hasShield && !shieldBerry && dotsEaten % SHIELD_INTERVAL === 0) {
        shieldBerry = pickSafeDotCell(dot, 1.5);
      }

      dot = pickSafeDotCell(shieldBerry, 1.4);
      updateHud(true);
    }

    if (willEatShield) {
      hasShield = true;
      score += 25;
      spawnBurst(shieldBerry.x + 0.5, shieldBerry.y + 0.5, p.shield, 12, 3.4);
      spawnRipple(shieldBerry.x + 0.5, shieldBerry.y + 0.5, p.shield);
      spawnPopup(shieldBerry.x + 0.5, shieldBerry.y + 0.15, 'SHIELD +25', 'shield');
      shieldBerry = null;
      sfx.shieldPickup();
      updateHud(true);
    }
  }

  function updateBalls(dt, isPreview = false) {
    const cfg = MODES[modeKey];
    const targetSpeed = isPreview ? cfg.ballSpeed * 0.85 : currentBallSpeed();
    const p = THEMES[theme];

    for (let i = 0; i < balls.length; i++) {
      const b = balls[i];
      if (!b.active) {
        b.warnTimer -= dt;
        if (b.warnTimer <= 0) {
          b.active = true;
          b.pulse = 1;
          spawnRipple(b.x, b.y, p.warn);
        }
        continue;
      }

      b.pulse = Math.max(0, b.pulse - dt * 2.5);

      // Smoothly match current target speed while keeping direction
      const curSp = Math.hypot(b.vx, b.vy) || 1;
      const nextSp = curSp + (targetSpeed - curSp) * Math.min(1, dt * 1.4);
      b.vx = (b.vx / curSp) * nextSp;
      b.vy = (b.vy / curSp) * nextSp;

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      let bounced = false;
      let hitBumper = false;

      if (b.x - b.r < 0) {
        b.x = b.r;
        b.vx = Math.abs(b.vx);
        bounced = true;
      } else if (b.x + b.r > COLS) {
        b.x = COLS - b.r;
        b.vx = -Math.abs(b.vx);
        bounced = true;
      }

      if (b.y - b.r < 0) {
        b.y = b.r;
        b.vy = Math.abs(b.vy);
        bounced = true;
      } else if (b.y + b.r > ROWS) {
        b.y = ROWS - b.r;
        b.vy = -Math.abs(b.vy);
        bounced = true;
      }

      // Bumper reflection
      for (let k = 0; k < cfg.bumpers.length; k++) {
        const bm = cfg.bumpers[k];
        const dx = b.x - bm.x;
        const dy = b.y - bm.y;
        const dist = Math.hypot(dx, dy);
        const minD = b.r + bm.r;
        if (dist < minD && dist > 0.0001) {
          const nx = dx / dist;
          const ny = dy / dist;
          b.x = bm.x + nx * minD;
          b.y = bm.y + ny * minD;
          const dotN = b.vx * nx + b.vy * ny;
          if (dotN < 0) {
            b.vx -= 2 * dotN * nx;
            b.vy -= 2 * dotN * ny;
          }
          bumperFlash[k] = 1;
          bounced = true;
          hitBumper = true;
          spawnRipple(bm.x, bm.y, p.bumperHit);
        }
      }

      // Pinball-to-pinball gentle elastic bounce
      for (let j = i + 1; j < balls.length; j++) {
        const o = balls[j];
        if (!o.active) continue;
        const dx = o.x - b.x;
        const dy = o.y - b.y;
        const dist = Math.hypot(dx, dy);
        const minD = b.r + o.r;
        if (dist < minD && dist > 0.0001) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minD - dist) * 0.5;
          b.x -= nx * overlap;
          b.y -= ny * overlap;
          o.x += nx * overlap;
          o.y += ny * overlap;
          const dvx = b.vx - o.vx;
          const dvy = b.vy - o.vy;
          const vn = dvx * nx + dvy * ny;
          if (vn > 0) {
            b.vx -= vn * nx;
            b.vy -= vn * ny;
            o.vx += vn * nx;
            o.vy += vn * ny;
            bounced = true;
          }
        }
      }

      if (bounced && !isPreview) {
        sfx.bounce(hitBumper);
      }

      // Motion trail
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 8) b.trail.shift();

      if (isPreview || invulnTimer > 0) continue;

      // Forgiving snake-vs-pinball collision
      const snakeHitR = 0.28;
      const ballHitR = b.r * 0.78;
      const hitDist = snakeHitR + ballHitR;

      for (let sIdx = 0; sIdx < snake.length; sIdx++) {
        const pos = getInterpolatedSegment(sIdx);
        const dx = b.x - (pos.x + 0.5);
        const dy = b.y - (pos.y + 0.5);
        const d = Math.hypot(dx, dy);
        if (d < hitDist) {
          if (hasShield) {
            hasShield = false;
            shieldFlash = 0.65;
            invulnTimer = 0.9;
            screenShake = 0.16;
            const nx = d > 0.0001 ? dx / d : 1;
            const ny = d > 0.0001 ? dy / d : 0;
            const sp = Math.hypot(b.vx, b.vy) || targetSpeed;
            b.vx = nx * sp * 1.15;
            b.vy = ny * sp * 1.15;
            b.x = pos.x + 0.5 + nx * (hitDist + 0.35);
            b.y = pos.y + 0.5 + ny * (hitDist + 0.35);
            spawnBurst(b.x, b.y, p.shield, 12, 3.6);
            spawnRipple(pos.x + 0.5, pos.y + 0.5, p.shield);
            spawnPopup(pos.x + 0.5, pos.y + 0.15, 'DEFLECT!', 'shield');
            sfx.shieldDeflect();
            updateHud();
            break;
          } else {
            triggerGameOver('Hit by a pinball');
            return;
          }
        }
      }
    }
  }

  function getInterpolatedSegment(index) {
    const curr = snake[index];
    const prev = prevSnake[index] || curr;
    if (!curr) return { x: 0, y: 0 };
    let dx = curr.x - prev.x;
    let dy = curr.y - prev.y;
    // Across wrap edges, snap smoothly without flying across the arena
    if (Math.abs(dx) > 1.5) return curr;
    if (Math.abs(dy) > 1.5) return curr;
    const t = Math.min(1, moveProgress);
    return { x: prev.x + dx * t, y: prev.y + dy * t };
  }

  function updateEffects(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pp = popups[i];
      pp.y -= dt * 1.15;
      pp.life -= dt;
      if (pp.life <= 0) popups.splice(i, 1);
    }

    for (let i = ripplers.length - 1; i >= 0; i--) {
      const rp = ripplers[i];
      rp.life -= dt;
      rp.r += (rp.maxR - rp.r) * Math.min(1, dt * 8);
      if (rp.life <= 0) ripplers.splice(i, 1);
    }

    for (let i = 0; i < bumperFlash.length; i++) {
      bumperFlash[i] = Math.max(0, bumperFlash[i] - dt * 3.8);
    }

    shieldFlash = Math.max(0, shieldFlash - dt * 2.5);
    invulnTimer = Math.max(0, invulnTimer - dt);
    screenShake = Math.max(0, screenShake - dt);
  }

  function step(dt) {
    timeSec += dt;

    if (phase === 'idle') {
      updateBalls(dt, true);
      updateEffects(dt);
      return;
    }

    if (phase !== 'playing') {
      updateEffects(dt);
      return;
    }

    elapsedSec += dt;

    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) {
        combo = 1;
        comboTimer = 0;
        updateHud();
      }
    }

    const stepInterval = 1 / currentSnakeSpeed();
    moveAccum += dt;
    while (moveAccum >= stepInterval && phase === 'playing') {
      moveAccum -= stepInterval;
      stepSnake();
    }
    moveProgress = moveAccum / stepInterval;

    if (phase === 'playing') {
      updateBalls(dt, false);
    }

    updateEffects(dt);
  }

  // Rendering
  function drawRoundedBoard(p, cfg) {
    const grad = ctx.createLinearGradient(0, 0, canvasW, canvasH);
    grad.addColorStop(0, p.feltA);
    grad.addColorStop(1, p.feltB);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Subtle tabletop peg dots for spatial reference (no heavy grid lines)
    ctx.fillStyle = p.dotGrid;
    const dotR = Math.max(1.2, cellSize * 0.042);
    for (let y = 1; y < ROWS; y++) {
      for (let x = 1; x < COLS; x++) {
        ctx.beginPath();
        ctx.arc(x * cellSize, y * cellSize, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Edge cue: dashed jade seam for wrap mode, crisp rim for solid wall mode
    ctx.save();
    if (cfg.wrap) {
      ctx.strokeStyle = p.edgeDash;
      ctx.lineWidth = Math.max(2, cellSize * 0.06);
      ctx.setLineDash([cellSize * 0.25, cellSize * 0.35]);
      ctx.strokeRect(2, 2, canvasW - 4, canvasH - 4);
    } else {
      ctx.strokeStyle = p.wallRim;
      ctx.lineWidth = Math.max(4, cellSize * 0.14);
      ctx.strokeRect(2, 2, canvasW - 4, canvasH - 4);
    }
    ctx.restore();
  }

  function drawBumpers(p, cfg) {
    for (let i = 0; i < cfg.bumpers.length; i++) {
      const bm = cfg.bumpers[i];
      const flash = bumperFlash[i] || 0;
      const cx = bm.x * cellSize;
      const cy = bm.y * cellSize;
      const r = bm.r * cellSize * (1 + flash * 0.12);

      // Soft drop shadow
      ctx.beginPath();
      ctx.arc(cx + 2, cy + 4, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
      ctx.fill();

      // Outer brass/amber rubber ring
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = flash > 0.2 ? p.bumperHit : p.bumperOuter;
      ctx.fill();

      // Inner cap
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.68, 0, Math.PI * 2);
      ctx.fillStyle = p.bumperInner;
      ctx.fill();

      // Center rivet
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = p.bumperOuter;
      ctx.fill();
    }
  }

  function drawDot(p) {
    if (!dot) return;
    const age = timeSec - dot.born;
    const pop = age < 0.28 ? 0.4 + 0.6 * Math.sin((age / 0.28) * Math.PI * 0.6) : 1;
    const pulse = 1 + Math.sin(timeSec * 5) * 0.07;
    const cx = (dot.x + 0.5) * cellSize;
    const cy = (dot.y + 0.5) * cellSize;
    const r = cellSize * 0.31 * pop * pulse;

    // Warm halo
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.48, 0, Math.PI * 2);
    ctx.fillStyle = p.dotGlow;
    ctx.fill();

    // Shadow
    ctx.beginPath();
    ctx.arc(cx + 1, cy + 2.5, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.fill();

    // Main berry/dot
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = p.dot;
    ctx.fill();

    // Specular highlight
    ctx.beginPath();
    ctx.arc(cx - r * 0.3, cy - r * 0.32, r * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fill();
  }

  function drawShieldBerry(p) {
    if (!shieldBerry) return;
    const cx = (shieldBerry.x + 0.5) * cellSize;
    const cy = (shieldBerry.y + 0.5) * cellSize;
    const pulse = 1 + Math.sin(timeSec * 6.5) * 0.08;
    const r = cellSize * 0.32 * pulse;

    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.65, 0, Math.PI * 2);
    ctx.fillStyle = p.shieldGlow;
    ctx.fill();

    // Outer rotating ring
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(timeSec * 1.8);
    ctx.strokeStyle = p.shield;
    ctx.lineWidth = Math.max(2, cellSize * 0.06);
    ctx.setLineDash([r * 0.7, r * 0.45]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Core diamond-shield gem
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.85);
    ctx.lineTo(cx + r * 0.72, cy - r * 0.12);
    ctx.lineTo(cx, cy + r * 0.88);
    ctx.lineTo(cx - r * 0.72, cy - r * 0.12);
    ctx.closePath();
    ctx.fillStyle = p.shield;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx - r * 0.18, cy - r * 0.24, r * 0.19, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fill();
  }

  function drawSnake(p) {
    const pts = snake.map((_, idx) => getInterpolatedSegment(idx));
    if (pts.length === 0) return;

    // Split body into contiguous segments so wrap-around never streaks across screen
    const chains = [[pts[0]]];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      if (Math.abs(a.x - b.x) > 1.5 || Math.abs(a.y - b.y) > 1.5) {
        chains.push([b]);
      } else {
        chains[chains.length - 1].push(b);
      }
    }

    const bodyW = cellSize * 0.72;

    // Soft shadow pass
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
    ctx.lineWidth = bodyW;
    for (const ch of chains) {
      ctx.beginPath();
      ctx.moveTo((ch[0].x + 0.5) * cellSize + 1.5, (ch[0].y + 0.5) * cellSize + 3);
      for (let i = 1; i < ch.length; i++) {
        ctx.lineTo((ch[i].x + 0.5) * cellSize + 1.5, (ch[i].y + 0.5) * cellSize + 3);
      }
      if (ch.length === 1) {
        ctx.lineTo((ch[0].x + 0.5) * cellSize + 1.6, (ch[0].y + 0.5) * cellSize + 3);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Body stroke pass from tail to head
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = pts.length - 1; i >= 1; i--) {
      const a = pts[i];
      const b = pts[i - 1];
      if (Math.abs(a.x - b.x) > 1.5 || Math.abs(a.y - b.y) > 1.5) continue;
      const frac = i / Math.max(1, pts.length - 1);
      ctx.strokeStyle = frac > 0.55 ? p.snakeTail : p.snakeMid;
      ctx.lineWidth = bodyW * (1 - frac * 0.16);
      ctx.beginPath();
      ctx.moveTo((a.x + 0.5) * cellSize, (a.y + 0.5) * cellSize);
      ctx.lineTo((b.x + 0.5) * cellSize, (b.y + 0.5) * cellSize);
      ctx.stroke();
    }

    // Subtle sheen dots along back
    ctx.fillStyle = p.snakeBelly;
    for (let i = 1; i < pts.length; i += 2) {
      const seg = pts[i];
      ctx.beginPath();
      ctx.arc((seg.x + 0.5) * cellSize, (seg.y + 0.5) * cellSize - bodyW * 0.12, bodyW * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Head
    const head = pts[0];
    const hx = (head.x + 0.5) * cellSize;
    const hy = (head.y + 0.5) * cellSize;
    const hr = cellSize * 0.4;

    // Active shield bubble around snake head
    if (hasShield || shieldFlash > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(hx, hy, hr * (1.52 + Math.sin(timeSec * 8) * 0.06), 0, Math.PI * 2);
      ctx.strokeStyle = p.shield;
      ctx.lineWidth = Math.max(2, cellSize * 0.075);
      ctx.fillStyle = p.shieldGlow;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fillStyle = p.snakeHead;
    ctx.fill();
    ctx.strokeStyle = p.snakeOutline;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Eyes look nervously at very close pinball, else look forward or at dot
    let lookX = dir.x;
    let lookY = dir.y;
    let alarmed = false;
    let minBallD = 99;
    for (const b of balls) {
      if (!b.active) continue;
      const d = Math.hypot(b.x - (head.x + 0.5), b.y - (head.y + 0.5));
      if (d < minBallD) {
        minBallD = d;
        if (d < 2.8) {
          alarmed = true;
          lookX = (b.x - (head.x + 0.5)) / (d || 1);
          lookY = (b.y - (head.y + 0.5)) / (d || 1);
        }
      }
    }

    const perpX = -dir.y;
    const perpY = dir.x;
    const eyeOffsetFwd = hr * 0.25;
    const eyeOffsetSide = hr * 0.42;
    const eyeR = hr * (alarmed ? 0.29 : 0.24);
    const pupilR = eyeR * 0.52;

    for (const sign of [-1, 1]) {
      const ex = hx + dir.x * eyeOffsetFwd + perpX * eyeOffsetSide * sign;
      const ey = hy + dir.y * eyeOffsetFwd + perpY * eyeOffsetSide * sign;
      ctx.beginPath();
      ctx.arc(ex, ey, eyeR, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(ex + lookX * eyeR * 0.34, ey + lookY * eyeR * 0.34, pupilR, 0, Math.PI * 2);
      ctx.fillStyle = '#1b1917';
      ctx.fill();
    }
  }

  function drawBalls(p) {
    for (const b of balls) {
      const cx = b.x * cellSize;
      const cy = b.y * cellSize;
      const r = b.r * cellSize;

      if (!b.active) {
        // Pulsing entry warning ring before pinball drops into play
        const pulse = 0.5 + 0.5 * Math.sin(timeSec * 16);
        const pct = Math.max(0, Math.min(1, 1 - b.warnTimer / WARNING_SEC));
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r * (1.55 + pulse * 0.3), 0, Math.PI * 2);
        ctx.fillStyle = p.warnBg;
        ctx.fill();
        ctx.strokeStyle = p.warn;
        ctx.lineWidth = Math.max(2, cellSize * 0.06);
        ctx.setLineDash([6, 4]);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.9, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
        ctx.lineWidth = Math.max(2.5, cellSize * 0.07);
        ctx.stroke();

        ctx.fillStyle = p.warn;
        ctx.font = `700 ${Math.max(12, Math.round(cellSize * 0.34))}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', cx, cy + 0.5);
        ctx.restore();
        continue;
      }

      // Faint speed trail
      for (let i = 0; i < b.trail.length; i++) {
        const tp = b.trail[i];
        const alpha = (i + 1) / b.trail.length;
        ctx.beginPath();
        ctx.arc(tp.x * cellSize, tp.y * cellSize, r * (0.42 + alpha * 0.42), 0, Math.PI * 2);
        ctx.fillStyle = p.ballTrail;
        ctx.globalAlpha = alpha * 0.55;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Grounded drop shadow
      ctx.beginPath();
      ctx.arc(cx + 2, cy + 4, r, 0, Math.PI * 2);
      ctx.fillStyle = p.ballShadow;
      ctx.fill();

      // Brushed steel sphere
      const sg = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.45, '#c6ced6');
      sg.addColorStop(0.84, '#6e7985');
      sg.addColorStop(1, '#3d454f');

      ctx.beginPath();
      ctx.arc(cx, cy, r * (1 + b.pulse * 0.2), 0, Math.PI * 2);
      ctx.fillStyle = sg;
      ctx.fill();

      // Crisp crimson hazard band so pinball reads immediately as danger
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
      ctx.strokeStyle = p.ballRing;
      ctx.lineWidth = Math.max(1.8, r * 0.18);
      ctx.stroke();

      // Specular pin-light reflection
      ctx.beginPath();
      ctx.arc(cx - r * 0.32, cy - r * 0.32, r * 0.24, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.fill();
    }
  }

  function drawEffects(p) {
    // Ripples
    for (const rp of ripplers) {
      const a = Math.max(0, rp.life / rp.maxLife);
      ctx.save();
      ctx.globalAlpha = a * 0.55;
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = Math.max(1.5, cellSize * 0.06);
      ctx.beginPath();
      ctx.arc(rp.x * cellSize, rp.y * cellSize, rp.r * cellSize, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const pt of particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x * cellSize, pt.y * cellSize, pt.r * cellSize, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Score popups
    for (const pp of popups) {
      const a = Math.max(0, Math.min(1, (pp.life / pp.maxLife) * 1.4));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `800 ${Math.max(12, Math.round(cellSize * 0.34))}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = pp.kind === 'combo' ? p.popupCombo : pp.kind === 'shield' ? p.popupShield : p.popup;
      ctx.fillText(pp.text, pp.x * cellSize, pp.y * cellSize);
      ctx.restore();
    }
  }

  function render() {
    const p = THEMES[theme];
    const cfg = MODES[modeKey];

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (screenShake > 0) {
      const mag = screenShake * 14;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    drawRoundedBoard(p, cfg);
    drawBumpers(p, cfg);
    drawDot(p);
    drawShieldBerry(p);
    drawSnake(p);
    drawBalls(p);
    drawEffects(p);

    ctx.restore();
  }

  function resizeCanvas() {
    const rect = canvasWrap.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    canvasW = rect.width;
    canvasH = rect.height;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(canvasW * dpr);
    canvas.height = Math.round(canvasH * dpr);
    cellSize = Math.min(canvasW / COLS, canvasH / ROWS);
    render();
  }

  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;
    step(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  // Input listeners
  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      e.preventDefault();
    }

    if (key === 'arrowup' || key === 'w') enqueueDirection('up');
    else if (key === 'arrowdown' || key === 's') enqueueDirection('down');
    else if (key === 'arrowleft' || key === 'a') enqueueDirection('left');
    else if (key === 'arrowright' || key === 'd') enqueueDirection('right');
    else if (key === ' ' || key === 'enter') {
      if (phase === 'idle' || phase === 'over') startGame();
      else if (phase === 'paused') togglePause();
    } else if (key === 'p' || key === 'escape') {
      if (phase === 'playing' || phase === 'paused') togglePause();
    } else if (key === 'm') {
      applyMute(!muted);
    }
  }, { passive: false });

  // Touch swipe controls on the board
  let touchStart = null;
  canvasWrap.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });

  canvasWrap.addEventListener('touchmove', (e) => {
    if (!touchStart || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - touchStart.x;
    const dy = e.touches[0].clientY - touchStart.y;
    const minSwipe = 22;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < minSwipe) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      enqueueDirection(dx > 0 ? 'right' : 'left');
    } else {
      enqueueDirection(dy > 0 ? 'down' : 'up');
    }
    touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });

  canvasWrap.addEventListener('touchend', () => {
    touchStart = null;
  }, { passive: true });

  dpadBtns.forEach((btn) => {
    const handler = (e) => {
      e.preventDefault();
      enqueueDirection(btn.dataset.dir);
    };
    btn.addEventListener('pointerdown', handler);
  });

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });

  btnPlay.addEventListener('click', startGame);
  btnPlayAgain.addEventListener('click', startGame);
  btnRestartPaused.addEventListener('click', startGame);
  btnResume.addEventListener('click', togglePause);
  btnPause.addEventListener('click', togglePause);
  btnMute.addEventListener('click', () => applyMute(!muted));
  btnTheme.addEventListener('click', () => applyTheme(theme === 'dark' ? 'light' : 'dark'));

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && phase === 'playing') {
      phase = 'paused';
      syncOverlays();
    }
  });

  const ro = new ResizeObserver(resizeCanvas);
  ro.observe(canvasWrap);

  // Boot
  applyTheme(theme);
  applyMute(muted);
  resetWorld(true);
  updateHud();
  syncOverlays();
  resizeCanvas();
  rafId = requestAnimationFrame(loop);

  window.addEventListener('beforeunload', () => {
    if (rafId) cancelAnimationFrame(rafId);
  });
})();
