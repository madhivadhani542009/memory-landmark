// Memory Landmark — 2D Adventure Environment

// ---------------------------------------------------------------------------
// 1. Canvas Setup & Dimensions
// ---------------------------------------------------------------------------
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const GAME_WIDTH = 960;
const GAME_HEIGHT = 600;

const WORLD_WIDTH = 1600;
const WORLD_HEIGHT = 1100;

const WALL_THICKNESS = 44;
const WORLD_BOUNDS = {
  left: WALL_THICKNESS,
  right: WORLD_WIDTH - WALL_THICKNESS,
  top: WALL_THICKNESS + 36,
  bottom: WORLD_HEIGHT - WALL_THICKNESS,
};

const camera = {
  x: 0,
  y: 0,
};

function setupCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = GAME_WIDTH * dpr;
  canvas.height = GAME_HEIGHT * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

setupCanvas();
window.addEventListener("resize", setupCanvas);

// ---------------------------------------------------------------------------
// 2. Game State & World Data
// ---------------------------------------------------------------------------
const GAME_STATES = {
  TITLE: "title",
  MEMORIZE: "memorize",
  PLAYING: "playing",
  PAUSED: "paused",
  LEVEL_COMPLETE: "level_complete",
  VICTORY: "victory",
  GAMEOVER: "gameover",
};

// ---------------------------------------------------------------------------
// Sound Effects (Web Audio API)
// ---------------------------------------------------------------------------
let audioCtx = null;
function playSound(type) {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === "select_ok") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.14);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    } else if (type === "select_bad" || type === "hit") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(type === "hit" ? 150 : 210, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.22);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (type === "level_complete" || type === "victory") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.1);
      osc.frequency.setValueAtTime(783.99, now + 0.2);
      osc.frequency.setValueAtTime(1046.5, now + 0.3);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.start(now);
      osc.stop(now + 0.5);
    } else if (type === "start") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(392, now);
      osc.frequency.exponentialRampToValueAtTime(523.25, now + 0.12);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    }
  } catch (_) {
    // Ignore audio errors if blocked by browser policy
  }
}

const LANDMARKS = [
  { id: "statue", name: "Ancient Statue", x: 800, y: 170, radius: 42, color: "#f59e0b" },
  { id: "fountain", name: "Old Fountain", x: 800, y: 550, radius: 46, color: "#38bdf8" },
  { id: "pillars", name: "Stone Pillars", x: 470, y: 550, radius: 40, color: "#cbd5e1" },
  { id: "foundations", name: "Ruined Foundations", x: 800, y: 920, radius: 42, color: "#a3e635" },
  { id: "tree", name: "Sacred Tree", x: 185, y: 210, radius: 40, color: "#4ade80" },
  { id: "mountains", name: "Twin Mountains", x: 1410, y: 195, radius: 44, color: "#93c5fd" },
  { id: "sundial", name: "Sun Dial", x: 210, y: 890, radius: 34, color: "#fbbf24" },
  { id: "obelisk", name: "Rune Obelisk", x: 1390, y: 890, radius: 34, color: "#f472b6" },
  { id: "sun_temple", name: "Sun Temple", x: 350, y: 260, radius: 48, color: "#fb923c" },
  { id: "moon_temple", name: "Moon Temple", x: 1240, y: 760, radius: 48, color: "#818cf8" },
  { id: "sunken_gate", name: "Sunken Gate", x: 1130, y: 310, radius: 38, color: "#2dd4bf" },
  { id: "crystal_altar", name: "Crystal Altar", x: 440, y: 810, radius: 38, color: "#e879f9" },
];

const TREES = [
  { x: 96, y: 135, r: 28, shade: 0 },
  { x: 102, y: 365, r: 27, shade: 1 },
  { x: 92, y: 540, r: 30, shade: 2 },
  { x: 98, y: 740, r: 28, shade: 0 },
  { x: 100, y: 980, r: 29, shade: 1 },
  { x: 560, y: 130, r: 25, shade: 1 },
  { x: 1040, y: 130, r: 26, shade: 2 },
  { x: 1500, y: 135, r: 28, shade: 0 },
  { x: 1495, y: 390, r: 27, shade: 2 },
  { x: 1505, y: 580, r: 30, shade: 1 },
  { x: 1495, y: 775, r: 26, shade: 0 },
  { x: 1498, y: 990, r: 28, shade: 2 },
  { x: 610, y: 990, r: 25, shade: 2 },
  { x: 990, y: 990, r: 26, shade: 1 },
  { x: 630, y: 390, r: 24, shade: 0 },
  { x: 970, y: 710, r: 24, shade: 2 },
];

const STATUES = [
  { x: 675, y: 465, r: 16, facing: 1 },
  { x: 925, y: 465, r: 16, facing: -1 },
  { x: 675, y: 635, r: 16, facing: 1 },
  { x: 925, y: 635, r: 16, facing: -1 },
  { x: 280, y: 260, r: 15, facing: 1 },
  { x: 1170, y: 760, r: 15, facing: 1 },
];

const RUIN_WALLS = [
  // Central courtyard broken walls
  { x: 550, y: 440, w: 68, h: 18 },
  { x: 550, y: 458, w: 18, h: 42 },
  { x: 982, y: 440, w: 68, h: 18 },
  { x: 1032, y: 458, w: 18, h: 42 },
  { x: 555, y: 610, w: 18, h: 48 },
  { x: 1027, y: 610, w: 18, h: 48 },
  // Narrow passage walls (West & East corridors)
  { x: 290, y: 475, w: 18, h: 95 },
  { x: 350, y: 530, w: 18, h: 95 },
  { x: 1210, y: 455, w: 18, h: 95 },
  { x: 1270, y: 525, w: 18, h: 95 },
  // Temple perimeter walls
  { x: 265, y: 175, w: 170, h: 16 },
  { x: 265, y: 330, w: 70, h: 16 },
  { x: 380, y: 330, w: 55, h: 16 },
  { x: 1155, y: 675, w: 170, h: 16 },
  { x: 1155, y: 830, w: 65, h: 16 },
  { x: 1265, y: 830, w: 60, h: 16 },
];

const RUIN_PILLARS = [
  { x: 720, y: 170, r: 12 },
  { x: 880, y: 170, r: 12 },
  { x: 720, y: 920, r: 11 },
  { x: 880, y: 920, r: 11 },
  { x: 1065, y: 310, r: 11 },
  { x: 1195, y: 310, r: 11 },
  { x: 375, y: 810, r: 11 },
  { x: 505, y: 810, r: 11 },
];

const FALLEN_TREES = [
  { x: 130, y: 645, w: 74, h: 16, bark: "#5c3d2e" },
  { x: 1350, y: 340, w: 72, h: 16, bark: "#4e342e" },
  { x: 530, y: 245, w: 18, h: 64, bark: "#5c3d2e" },
  { x: 1050, y: 815, w: 18, h: 64, bark: "#4e342e" },
];

const ROCKS = [
  { x: 165, y: 455, rx: 14, ry: 10 },
  { x: 420, y: 140, rx: 16, ry: 11 },
  { x: 1180, y: 145, rx: 15, ry: 10 },
  { x: 1410, y: 635, rx: 14, ry: 10 },
  { x: 710, y: 1005, rx: 13, ry: 9 },
  { x: 890, y: 1005, rx: 13, ry: 9 },
  { x: 590, y: 550, rx: 11, ry: 8 },
  { x: 1010, y: 550, rx: 11, ry: 8 },
  { x: 315, y: 710, rx: 13, ry: 9 },
  { x: 1295, y: 430, rx: 13, ry: 9 },
];

// Deterministic decorations (wildflowers, fireflies)
const FLOWERS = Array.from({ length: 34 }, (_, i) => ({
  x: WORLD_BOUNDS.left + 50 + ((i * 197) % (WORLD_WIDTH - 140)),
  y: WORLD_BOUNDS.top + 40 + ((i * 131) % (WORLD_HEIGHT - 140)),
  c: ["#fef08a", "#f9a8d4", "#bae6fd"][i % 3],
}));

const MOVING_OBSTACLES = [
  // Sliding stone blocks that physically block and redirect routes
  {
    id: "slider_center_n",
    x: 730,
    y: 420,
    w: 44,
    h: 22,
    waypoints: [{ x: 700, y: 420 }, { x: 856, y: 420 }],
    wpIndex: 1,
    speed: 75,
  },
  {
    id: "slider_center_s",
    x: 856,
    y: 660,
    w: 44,
    h: 22,
    waypoints: [{ x: 700, y: 660 }, { x: 856, y: 660 }],
    wpIndex: 0,
    speed: 80,
  },
];

const PATH_GATES = [
  // Temporary pathway restrictions that cycle open/closed
  { id: "gate_west", x: 520, y: 526, w: 18, h: 48, cycle: 9, closedFor: 4.5, timer: 0, isClosed: true },
  { id: "gate_east", x: 1062, y: 526, w: 18, h: 48, cycle: 9, closedFor: 4.5, timer: 4.5, isClosed: false },
  { id: "gate_north", x: 776, y: 245, w: 48, h: 18, cycle: 10, closedFor: 4.5, timer: 2.0, isClosed: true },
];

const HAZARDS = [
  // Patrolling Guards
  {
    id: "guard_north",
    name: "Temple Guard",
    type: "guard",
    pattern: "patrol",
    waypoints: [{ x: 640, y: 310 }, { x: 960, y: 310 }],
    speed: 95,
    radius: 15,
    x: 640,
    y: 310,
    wpIndex: 1,
    angle: 0,
  },
  {
    id: "guard_south",
    name: "Courtyard Guard",
    type: "guard",
    pattern: "patrol",
    waypoints: [{ x: 640, y: 760 }, { x: 960, y: 760 }],
    speed: 105,
    radius: 15,
    x: 960,
    y: 760,
    wpIndex: 0,
    angle: Math.PI,
  },
  // Rolling Stones
  {
    id: "boulder_west",
    name: "Rolling Stone",
    type: "boulder",
    pattern: "patrol",
    waypoints: [{ x: 210, y: 380 }, { x: 210, y: 720 }],
    speed: 130,
    radius: 16,
    x: 210,
    y: 380,
    wpIndex: 1,
    angle: 0,
  },
  {
    id: "boulder_east",
    name: "Rolling Stone",
    type: "boulder",
    pattern: "patrol",
    waypoints: [{ x: 1390, y: 360 }, { x: 1390, y: 730 }],
    speed: 135,
    radius: 16,
    x: 1390,
    y: 730,
    wpIndex: 0,
    angle: 0,
  },
  // Moving Traps (orbiting & oscillating)
  {
    id: "trap_plaza",
    name: "Spinning Trap",
    type: "trap",
    pattern: "orbit",
    cx: 800,
    cy: 550,
    rx: 128,
    ry: 128,
    speed: 1.35,
    phase: 0,
    radius: 14,
    x: 928,
    y: 550,
    angle: 0,
  },
  {
    id: "trap_temple",
    name: "Rune Blade",
    type: "trap",
    pattern: "patrol",
    waypoints: [{ x: 350, y: 400 }, { x: 560, y: 400 }],
    speed: 145,
    radius: 13,
    x: 350,
    y: 400,
    wpIndex: 1,
    angle: 0,
  },
];

const FIREFLIES = Array.from({ length: 36 }, (_, i) => ({
  x: WORLD_BOUNDS.left + 40 + ((i * 223) % (WORLD_WIDTH - 120)),
  y: WORLD_BOUNDS.top + 30 + ((i * 149) % (WORLD_HEIGHT - 120)),
  phase: i * 1.1,
  speed: 0.7 + (i % 5) * 0.18,
  radius: 1.5 + (i % 3) * 0.6,
}));

const gameState = {
  phase: GAME_STATES.TITLE,
  score: 0,
  highScore: 0,
  level: 1,
  lives: 3,
  elapsedTime: 0,
  objectiveTime: 0,
  visibilityDuration: 5,
  visibilityTimer: 5,
  recallDuration: 35,
  recallTimer: 35,
  failureReason: "",
  landmarkAlpha: 1,
  targetSequence: [], // [firstLandmark, secondLandmark]
  sequenceIndex: 0,
  foundLandmarks: new Set(),
  feedback: null, // { text, color, timer, x, y }
  selectionRings: [], // { x, y, color, timer, duration, isCorrect }
  victoryParticles: [], // { x, y, vx, vy, color, size, life, maxLife }
  lastClick: null,
  nearbyLandmark: null,
  player: {
    x: 800,
    y: 660,
    vx: 0,
    vy: 0,
    radius: 13,
    maxSpeed: 245,
    accel: 1550,
    friction: 11,
    facing: "down",
    isMoving: false,
    walkCycle: 0,
    invulnTimer: 0,
  },
  landmarks: LANDMARKS,
};

const LANDMARK_SLOTS = [
  { x: 800, y: 170 },
  { x: 800, y: 550 },
  { x: 470, y: 550 },
  { x: 800, y: 920 },
  { x: 185, y: 210 },
  { x: 1410, y: 195 },
  { x: 210, y: 890 },
  { x: 1390, y: 890 },
  { x: 350, y: 260 },
  { x: 1240, y: 760 },
  { x: 1130, y: 310 },
  { x: 440, y: 810 },
  { x: 1120, y: 550 },
  { x: 210, y: 550 },
];

function randomizeLandmarkPositions() {
  const slots = [...LANDMARK_SLOTS];
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  for (let i = 0; i < LANDMARKS.length; i++) {
    LANDMARKS[i].x = slots[i].x;
    LANDMARKS[i].y = slots[i].y;
  }
}
function spawnVictoryFireworks(cx, cy, count = 36) {
  const colors = ["#fbbf24", "#4ade80", "#38bdf8", "#f472b6", "#a78bfa", "#f87171"];
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.25;
    const speed = 70 + Math.random() * 190;
    const life = 0.9 + Math.random() * 0.8;
    gameState.victoryParticles.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color: colors[i % colors.length],
      size: 2.5 + Math.random() * 3,
      life,
      maxLife: life,
    });
  }
}

function pickNextTarget() {
  if (remaining.length === 0) {
    // Round complete: advance level and increase challenge intensity
    gameState.level += 1;
    gameState.foundLandmarks.clear();
    gameState.visibilityDuration = Math.max(2.5, 5 - (gameState.level - 1) * 0.5);
    gameState.visibilityTimer = gameState.visibilityDuration;
    gameState.recallDuration = Math.max(22, 35 - (gameState.level - 1) * 3);
    gameState.recallTimer = gameState.recallDuration;
    gameState.landmarkAlpha = 1;
    gameState.phase = GAME_STATES.MEMORIZE;
    gameState.feedback = {
      text: `Level ${gameState.level}! Faster hazards, shorter timer!`,
      color: "#38bdf8",
      timer: 2.2,
      x: GAME_WIDTH / 2,
      y: GAME_HEIGHT / 2 - 40,
    };
    gameState.targetSequence = [];
    gameState.sequenceIndex = 0;
    return;
  }

  // Pick 2 targets on Level 1, and 3-4 targets on higher levels
  const targetCount = Math.min(4, 2 + Math.floor((gameState.level - 1)));
  const pool = [...remaining];
  gameState.targetSequence = [];
  for (let i = 0; i < targetCount && pool.length > 0; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    gameState.targetSequence.push(pool.splice(idx, 1)[0]);
  }
  gameState.sequenceIndex = 0;
  gameState.objectiveTime = 0;
}

function submitRecallAttempt(gx, gy) {
  if (
    gameState.phase !== GAME_STATES.PLAYING ||
    gameState.targetSequence.length === 0
  ) {
    return;
  }

  const target = gameState.targetSequence[gameState.sequenceIndex];
  const dist = Math.hypot(gx - target.x, gy - target.y);

  if (dist <= target.radius + 28) {
    const accuracyBonus = Math.max(0, Math.round((target.radius + 28 - dist) * 2.1));
    const speedBonus = Math.max(0, Math.round(80 - gameState.objectiveTime * 5));
    gameState.foundLandmarks.add(target.id);

    const isFinalStep = gameState.sequenceIndex === gameState.targetSequence.length - 1;
    const healthBonus = isFinalStep ? gameState.lives * 30 : 0;
    const sequenceBonus = isFinalStep ? 150 : 0;
    const points = 100 + accuracyBonus + speedBonus + healthBonus + sequenceBonus;

    gameState.score += points;
    if (gameState.score > gameState.highScore) {
      gameState.highScore = gameState.score;
    }
    playSound("select_ok");
    gameState.selectionRings.push({
      x: target.x,
      y: target.y,
      color: "#4ade80",
      timer: 0.7,
      duration: 0.7,
      isCorrect: true,
    });

    if (!isFinalStep) {
      gameState.sequenceIndex += 1;
      gameState.objectiveTime = 0;
      const nextTarget = gameState.targetSequence[gameState.sequenceIndex];
      gameState.feedback = {
        text: `Step ${gameState.sequenceIndex}/${gameState.targetSequence.length} ✓  Next: ${nextTarget.name}`,
        color: "#4ade80",
        timer: 1.8,
        x: target.x,
        y: target.y - 44,
      };
    } else {
      if (gameState.level === 1) {
        gameState.phase = GAME_STATES.LEVEL_COMPLETE;
        gameState.landmarkAlpha = 1;
        playSound("level_complete");
        gameState.feedback = {
          text: `Level 1 Complete! +${points}`,
          color: "#4ade80",
          timer: 2.0,
          x: target.x,
          y: target.y - 44,
        };
      } else {
        gameState.phase = GAME_STATES.VICTORY;
        gameState.landmarkAlpha = 1;
        playSound("victory");
        spawnVictoryFireworks(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20, 65);
        gameState.feedback = {
          text: `Grand Victory! +${points}`,
          color: "#4ade80",
          timer: 2.2,
          x: target.x,
          y: target.y - 44,
        };
      }
    }
  } else {
    const outOfOrder = gameState.targetSequence.some(
      (lm, idx) => idx > gameState.sequenceIndex && Math.hypot(gx - lm.x, gy - lm.y) <= lm.radius + 28
    );
    gameState.lives -= 1;
    gameState.score = Math.max(0, gameState.score - 25);
    playSound("select_bad");
    gameState.selectionRings.push({
      x: gx,
      y: gy,
      color: "#f87171",
      timer: 0.75,
      duration: 0.75,
      isCorrect: false,
    });
    gameState.feedback = {
      text: outOfOrder
        ? `Wrong order! -25 pts (${gameState.lives} HP)`
        : `Wrong spot! -25 pts (${gameState.lives} HP)`,
      color: "#f87171",
      timer: 1.5,
      x: gx,
      y: gy - 26,
    };
    if (gameState.lives <= 0) {
      gameState.failureReason = outOfOrder ? "Visited landmarks out of order!" : "Out of attempts!";
      gameState.phase = GAME_STATES.GAMEOVER;
      gameState.landmarkAlpha = 1;
    }
  }
}

function startLevel(levelNum = 1, keepScore = false) {
  randomizeLandmarkPositions();
  gameState.phase = GAME_STATES.MEMORIZE;
  if (!keepScore) {
    gameState.score = 0;
  }
  gameState.level = levelNum;
  gameState.lives = 3;
  gameState.elapsedTime = 0;
  gameState.objectiveTime = 0;
  gameState.visibilityDuration = levelNum === 1 ? 6.0 : 4.5;
  gameState.visibilityTimer = gameState.visibilityDuration;
  gameState.recallDuration = levelNum === 1 ? 35 : 30;
  gameState.recallTimer = gameState.recallDuration;
  gameState.failureReason = "";
  gameState.landmarkAlpha = 1;
  gameState.targetSequence = [];
  gameState.sequenceIndex = 0;
  gameState.foundLandmarks.clear();
  pickNextTarget();
  gameState.feedback = null;
  gameState.selectionRings = [];
  gameState.victoryParticles = [];
  gameState.lastClick = null;
  gameState.nearbyLandmark = null;
  gameState.player.x = 800;
  gameState.player.y = 660;
  camera.x = Math.max(0, Math.min(WORLD_WIDTH - GAME_WIDTH, gameState.player.x - GAME_WIDTH / 2));
  camera.y = Math.max(0, Math.min(WORLD_HEIGHT - GAME_HEIGHT, gameState.player.y - GAME_HEIGHT / 2));
  gameState.player.vx = 0;
  gameState.player.vy = 0;
  gameState.player.facing = "down";
  gameState.player.isMoving = false;
  gameState.player.walkCycle = 0;
  gameState.player.invulnTimer = 0;
  playSound("start");
}

function resetGame() {
  startLevel(1, false);
}

// ---------------------------------------------------------------------------
// 3. Keyboard Input
// ---------------------------------------------------------------------------
const keys = new Set();

const PREVENT_DEFAULT_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
]);

window.addEventListener("keydown", (event) => {
  if (PREVENT_DEFAULT_KEYS.has(event.code)) {
    event.preventDefault();
  }

  keys.add(event.code);
  if (event.repeat) return;

  if (
    gameState.phase === GAME_STATES.TITLE &&
    (event.code === "Enter" || event.code === "Space" || event.code === "Digit1")
  ) {
    startLevel(1, false);
  } else if (gameState.phase === GAME_STATES.TITLE && event.code === "Digit2") {
    startLevel(2, false);
  } else if (
    gameState.phase === GAME_STATES.LEVEL_COMPLETE &&
    (event.code === "Enter" || event.code === "Space")
  ) {
    startLevel(2, true);
  } else if (
    (gameState.phase === GAME_STATES.VICTORY ||
      gameState.phase === GAME_STATES.GAMEOVER) &&
    (event.code === "Enter" || event.code === "Space")
  ) {
    resetGame();
  } else if (
    gameState.phase === GAME_STATES.MEMORIZE &&
    (event.code === "Enter" || event.code === "Space")
  ) {
    // Allow player to finish memorizing early
    gameState.visibilityTimer = 0;
    gameState.phase = GAME_STATES.PLAYING;
    pickNextTarget();
  } else if (
    gameState.phase === GAME_STATES.PLAYING &&
    (event.code === "KeyE" || event.code === "Enter" || event.code === "Space")
  ) {
    // Confirm the player's current remembered position
    submitRecallAttempt(gameState.player.x, gameState.player.y);
  } else if (event.code === "KeyP" || event.code === "Escape") {
    if (gameState.phase === GAME_STATES.PLAYING || gameState.phase === GAME_STATES.MEMORIZE) {
      gameState.previousPhase = gameState.phase;
      gameState.phase = GAME_STATES.PAUSED;
    } else if (gameState.phase === GAME_STATES.PAUSED) {
      gameState.phase = gameState.previousPhase || GAME_STATES.PLAYING;
    }
  } else if (event.code === "KeyR") {
    resetGame();
  }
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.code);
});

window.addEventListener("blur", () => {
  keys.clear();
  mouse.isDown = false;
});

// ---------------------------------------------------------------------------
// 4. Mouse Input
// ---------------------------------------------------------------------------
const mouse = {
  x: GAME_WIDTH / 2,
  y: GAME_HEIGHT / 2,
  isDown: false,
  button: 0,
  clicked: false,
};

function getCanvasMousePosition(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = GAME_WIDTH / rect.width;
  const scaleY = GAME_HEIGHT / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

canvas.addEventListener("mousemove", (event) => {
  const pos = getCanvasMousePosition(event);
  mouse.x = pos.x;
  mouse.y = pos.y;
});

canvas.addEventListener("mousedown", (event) => {
  const pos = getCanvasMousePosition(event);
  mouse.x = pos.x;
  mouse.y = pos.y;
  mouse.isDown = true;
  mouse.button = event.button;
  mouse.clicked = true;
});

window.addEventListener("mouseup", () => {
  mouse.isDown = false;
});

// ---------------------------------------------------------------------------
// 5. Collision & Update Logic
// ---------------------------------------------------------------------------
function resolveCircleObstacle(player, ox, oy, oradius) {
  const dx = player.x - ox;
  const dy = player.y - oy;
  const dist = Math.hypot(dx, dy);
  const minDist = player.radius + oradius;
  if (dist > 0 && dist < minDist) {
    const push = minDist - dist;
    player.x += (dx / dist) * push;
    player.y += (dy / dist) * push;
  }
}

function resolveRectObstacle(player, rect) {
  const nearestX = Math.max(rect.x, Math.min(player.x, rect.x + rect.w));
  const nearestY = Math.max(rect.y, Math.min(player.y, rect.y + rect.h));
  const dx = player.x - nearestX;
  const dy = player.y - nearestY;
  const dist = Math.hypot(dx, dy);
  if (dist > 0 && dist < player.radius) {
    const push = player.radius - dist;
    player.x += (dx / dist) * push;
    player.y += (dy / dist) * push;
  }
}

function update(dt) {
  if (gameState.phase === GAME_STATES.VICTORY) {
    gameState.elapsedTime += dt;
    // Animate grand victory fireworks
    if (Math.random() < dt * 2.2) {
      spawnVictoryFireworks(
        140 + Math.random() * (GAME_WIDTH - 280),
        100 + Math.random() * (GAME_HEIGHT - 220),
        28
      );
    }
    for (let i = gameState.victoryParticles.length - 1; i >= 0; i--) {
      const vp = gameState.victoryParticles[i];
      vp.x += vp.vx * dt;
      vp.y += vp.vy * dt;
      vp.vy += 120 * dt; // gentle gravity
      vp.life -= dt;
      if (vp.life <= 0) {
        gameState.victoryParticles.splice(i, 1);
      }
    }
    if (mouse.clicked) {
      resetGame();
    }
    return;
  }

  if (gameState.phase === GAME_STATES.TITLE) {
    if (mouse.clicked) {
      // Level 1 button: (270..460, 340..395), Level 2 button: (500..690, 340..395)
      if (mouse.y >= 340 && mouse.y <= 395 && mouse.x >= 500 && mouse.x <= 690) {
        startLevel(2, false);
      } else {
        startLevel(1, false);
      }
    }
    return;
  }

  if (gameState.phase === GAME_STATES.LEVEL_COMPLETE) {
    if (mouse.clicked) {
      startLevel(2, true);
    }
    return;
  }

  if (gameState.phase === GAME_STATES.GAMEOVER) {
    if (mouse.clicked) {
      startLevel(gameState.level, false);
    }
    return;
  }

  if (
    gameState.phase !== GAME_STATES.PLAYING &&
    gameState.phase !== GAME_STATES.MEMORIZE
  ) {
    return;
  }

  gameState.elapsedTime += dt;

  // Visibility timer countdown during memorize phase
  if (gameState.phase === GAME_STATES.MEMORIZE) {
    gameState.visibilityTimer = Math.max(0, gameState.visibilityTimer - dt);
    gameState.landmarkAlpha = 1;
    if (gameState.visibilityTimer <= 0) {
      gameState.phase = GAME_STATES.PLAYING;
      pickNextTarget();
    }
  } else if (gameState.phase === GAME_STATES.PLAYING) {
    // Gradually fade landmarks out into shadow after the observation period
    gameState.landmarkAlpha = Math.max(0, gameState.landmarkAlpha - dt * 0.45);
    if (gameState.landmarkAlpha < 0.85) {
      gameState.objectiveTime += dt;
      gameState.recallTimer = Math.max(0, gameState.recallTimer - dt);
      if (gameState.recallTimer <= 0) {
        gameState.failureReason = "Time's up!";
        gameState.phase = GAME_STATES.GAMEOVER;
        gameState.landmarkAlpha = 1;
      }
    }
  }

  // Update floating feedback timer
  if (gameState.feedback) {
    gameState.feedback.timer -= dt;
    if (gameState.feedback.timer <= 0) {
      gameState.feedback = null;
    }
  }

  // Update selection ring bursts
  for (let i = gameState.selectionRings.length - 1; i >= 0; i--) {
    gameState.selectionRings[i].timer -= dt;
    if (gameState.selectionRings[i].timer <= 0) {
      gameState.selectionRings.splice(i, 1);
    }
  }

  // Smooth player movement (acceleration + friction)
  let ix = 0;
  let iy = 0;
  if (keys.has("ArrowLeft") || keys.has("KeyA")) ix -= 1;
  if (keys.has("ArrowRight") || keys.has("KeyD")) ix += 1;
  if (keys.has("ArrowUp") || keys.has("KeyW")) iy -= 1;
  if (keys.has("ArrowDown") || keys.has("KeyS")) iy += 1;

  const player = gameState.player;
  if (ix !== 0 || iy !== 0) {
    const len = Math.hypot(ix, iy);
    ix /= len;
    iy /= len;

    player.vx += ix * player.accel * dt;
    player.vy += iy * player.accel * dt;

    // Update facing direction
    if (Math.abs(ix) > Math.abs(iy)) {
      player.facing = ix > 0 ? "right" : "left";
    } else {
      player.facing = iy > 0 ? "down" : "up";
    }
  } else {
    // Smooth exponential damping
    const damp = Math.exp(-player.friction * dt);
    player.vx *= damp;
    player.vy *= damp;
    if (Math.abs(player.vx) < 2) player.vx = 0;
    if (Math.abs(player.vy) < 2) player.vy = 0;
  }

  // Clamp to maxSpeed
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > player.maxSpeed) {
    const scale = player.maxSpeed / speed;
    player.vx *= scale;
    player.vy *= scale;
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Walking animation cycle
  const currentSpeed = Math.hypot(player.vx, player.vy);
  player.isMoving = currentSpeed > 12;
  if (player.isMoving) {
    player.walkCycle += (currentSpeed / player.maxSpeed) * dt * 13;
  } else {
    player.walkCycle = 0;
  }

  // Solid obstacle collisions
  for (const wall of RUIN_WALLS) {
    resolveRectObstacle(player, wall);
  }
  for (const pillar of RUIN_PILLARS) {
    resolveCircleObstacle(player, pillar.x, pillar.y, pillar.r);
  }
  for (const statue of STATUES) {
    resolveCircleObstacle(player, statue.x, statue.y, statue.r);
  }
  for (const tree of TREES) {
    resolveCircleObstacle(player, tree.x, tree.y, tree.r * 0.45);
  }
  for (const log of FALLEN_TREES) {
    resolveRectObstacle(player, log);
  }
  for (const rock of ROCKS) {
    resolveCircleObstacle(player, rock.x, rock.y, Math.max(rock.rx, rock.ry) * 0.85);
  }
  const levelSpeedMult = 1 + (gameState.level - 1) * 0.14;

  // Moving obstacles & temporary pathway gates
  for (const block of MOVING_OBSTACLES) {
    const wp = block.waypoints[block.wpIndex];
    const bdx = wp.x - block.x;
    const bdy = wp.y - block.y;
    const bdist = Math.hypot(bdx, bdy);
    if (bdist < 3) {
      block.wpIndex = (block.wpIndex + 1) % block.waypoints.length;
    } else {
      block.x += (bdx / bdist) * block.speed * levelSpeedMult * dt;
      block.y += (bdy / bdist) * block.speed * levelSpeedMult * dt;
    }
    resolveRectObstacle(player, block);
  }
  for (const gate of PATH_GATES) {
    gate.timer = (gate.timer + dt) % gate.cycle;
    gate.isClosed = gate.timer < gate.closedFor;
    if (gate.isClosed) {
      resolveRectObstacle(player, gate);
    }
  }
  // Fountain basin is solid at center
  resolveCircleObstacle(player, 800, 550, 30);

  // Clear movement boundaries
  player.x = Math.max(
    WORLD_BOUNDS.left + player.radius,
    Math.min(WORLD_BOUNDS.right - player.radius, player.x)
  );
  player.y = Math.max(
    WORLD_BOUNDS.top + player.radius,
    Math.min(WORLD_BOUNDS.bottom - player.radius, player.y)
  );

  // Update moving hazards
  if (player.invulnTimer > 0) {
    player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  }

  for (const h of HAZARDS) {
    if (h.pattern === "patrol") {
      const targetWp = h.waypoints[h.wpIndex];
      const hdx = targetWp.x - h.x;
      const hdy = targetWp.y - h.y;
      const dist = Math.hypot(hdx, hdy);
      if (dist < 4) {
        h.wpIndex = (h.wpIndex + 1) % h.waypoints.length;
      } else {
        h.x += (hdx / dist) * h.speed * levelSpeedMult * dt;
        h.y += (hdy / dist) * h.speed * levelSpeedMult * dt;
        if (h.type === "guard") {
          h.angle = Math.atan2(hdy, hdx);
        } else {
          h.angle += dt * 5 * levelSpeedMult;
        }
      }
    } else if (h.pattern === "orbit") {
      h.phase += h.speed * levelSpeedMult * dt;
      h.x = h.cx + Math.cos(h.phase) * h.rx;
      h.y = h.cy + Math.sin(h.phase) * h.ry;
      h.angle += dt * 7 * levelSpeedMult;
    }

    // Hazard collision with player during recall phase
    if (gameState.phase === GAME_STATES.PLAYING && player.invulnTimer <= 0) {
      const hitDist = Math.hypot(player.x - h.x, player.y - h.y);
      if (hitDist < player.radius + h.radius - 2) {
        gameState.lives -= 1;
        player.invulnTimer = 1.4;
        playSound("hit");
        // Knockback impulse away from hazard
        if (hitDist > 0) {
          player.vx = ((player.x - h.x) / hitDist) * 260;
          player.vy = ((player.y - h.y) / hitDist) * 260;
        }
        gameState.selectionRings.push({
          x: player.x,
          y: player.y,
          color: "#f87171",
          timer: 0.7,
          duration: 0.7,
          isCorrect: false,
        });
        gameState.feedback = {
          text: `Hit by ${h.name}! (${gameState.lives} left)`,
          color: "#f87171",
          timer: 1.5,
          x: player.x,
          y: player.y - 30,
        };
        if (gameState.lives <= 0) {
          gameState.failureReason = `Defeated by ${h.name}!`;
          gameState.phase = GAME_STATES.GAMEOVER;
          gameState.landmarkAlpha = 1;
        }
      }
    }
  }

  // Smooth camera follow
  const targetCamX = Math.max(0, Math.min(WORLD_WIDTH - GAME_WIDTH, player.x - GAME_WIDTH / 2));
  const targetCamY = Math.max(0, Math.min(WORLD_HEIGHT - GAME_HEIGHT, player.y - GAME_HEIGHT / 2));
  camera.x += (targetCamX - camera.x) * Math.min(1, dt * 8);
  camera.y += (targetCamY - camera.y) * Math.min(1, dt * 8);

  // Detect nearby landmark
  let closest = null;
  let closestDist = Infinity;
  for (const lm of LANDMARKS) {
    const d = Math.hypot(player.x - lm.x, player.y - lm.y);
    if (d < lm.radius + 36 && d < closestDist) {
      closest = lm;
      closestDist = d;
    }
  }
  gameState.nearbyLandmark = closest;

  if (mouse.clicked) {
    const worldMouseX = mouse.x + camera.x;
    const worldMouseY = mouse.y + camera.y;
    gameState.lastClick = { x: Math.round(worldMouseX), y: Math.round(worldMouseY) };
    if (gameState.phase === GAME_STATES.PLAYING && gameState.landmarkAlpha < 0.85) {
      submitRecallAttempt(worldMouseX, worldMouseY);
    }
  }
}

// ---------------------------------------------------------------------------
// 6. Environment Rendering
// ---------------------------------------------------------------------------
function drawGround() {
  // Base meadow across full world
  const grad = ctx.createRadialGradient(800, 550, 120, 800, 550, 950);
  grad.addColorStop(0, "#3b5e3d");
  grad.addColorStop(0.65, "#2d4a31");
  grad.addColorStop(1, "#1e3322");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // Subtle grass tufts
  ctx.fillStyle = "rgba(134, 189, 114, 0.14)";
  for (let i = 0; i < 120; i++) {
    const gx = 60 + ((i * 179) % (WORLD_WIDTH - 120));
    const gy = 95 + ((i * 113) % (WORLD_HEIGHT - 160));
    ctx.beginPath();
    ctx.ellipse(gx, gy, 10 + (i % 4) * 3, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStonePathways() {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const drawPathBase = (width, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;

    // Central vertical axis
    ctx.beginPath();
    ctx.moveTo(800, 170);
    ctx.lineTo(800, 920);
    ctx.stroke();

    // Central horizontal axis
    ctx.beginPath();
    ctx.moveTo(210, 550);
    ctx.lineTo(1390, 550);
    ctx.stroke();

    // West branch (Sun Dial <-> Sacred Tree via narrow passage)
    ctx.beginPath();
    ctx.moveTo(210, 890);
    ctx.lineTo(210, 550);
    ctx.lineTo(185, 210);
    ctx.stroke();

    // East branch (Rune Obelisk <-> Twin Mountains)
    ctx.beginPath();
    ctx.moveTo(1390, 890);
    ctx.lineTo(1390, 550);
    ctx.lineTo(1410, 195);
    ctx.stroke();

    // Sun Temple & Crystal Altar connectors
    ctx.beginPath();
    ctx.moveTo(350, 260);
    ctx.lineTo(800, 260);
    ctx.moveTo(440, 810);
    ctx.lineTo(800, 810);
    ctx.stroke();

    // Sunken Gate & Moon Temple connectors
    ctx.beginPath();
    ctx.moveTo(800, 310);
    ctx.lineTo(1130, 310);
    ctx.moveTo(800, 760);
    ctx.lineTo(1240, 760);
    ctx.stroke();
  };

  drawPathBase(54, "rgba(62, 54, 42, 0.7)");
  drawPathBase(44, "#7c7567");
  drawPathBase(36, "#968e7e");

  // Central plaza circle
  ctx.fillStyle = "rgba(62, 54, 42, 0.65)";
  ctx.beginPath();
  ctx.arc(800, 550, 110, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#8f8776";
  ctx.beginPath();
  ctx.arc(800, 550, 100, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#686255";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(800, 550, 76, 0, Math.PI * 2);
  ctx.stroke();
  // Health bar above player when damaged or invulnerable
  if (gameState.lives < 3 || p.invulnTimer > 0) {
    const barW = 28;
    const barH = 4;
    const ratio = Math.max(0, gameState.lives / 3);
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fillRect(-barW / 2 - 1, -28, barW + 2, barH + 2);
    ctx.fillStyle = ratio > 0.6 ? "#4ade80" : ratio > 0.3 ? "#fbbf24" : "#ef4444";
    ctx.fillRect(-barW / 2, -27, barW * ratio, barH);
  }

  ctx.restore();
}

function drawBoundaryWalls() {
  ctx.save();
  ctx.fillStyle = "#3f3c38";
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_BOUNDS.top);
  ctx.fillRect(0, WORLD_BOUNDS.bottom, WORLD_WIDTH, WORLD_HEIGHT - WORLD_BOUNDS.bottom);
  ctx.fillRect(0, 0, WORLD_BOUNDS.left, WORLD_HEIGHT);
  ctx.fillRect(WORLD_BOUNDS.right, 0, WORLD_WIDTH - WORLD_BOUNDS.right, WORLD_HEIGHT);

  ctx.strokeStyle = "#78716c";
  ctx.lineWidth = 6;
  ctx.strokeRect(
    WORLD_BOUNDS.left - 3,
    WORLD_BOUNDS.top - 3,
    WORLD_BOUNDS.right - WORLD_BOUNDS.left + 6,
    WORLD_BOUNDS.bottom - WORLD_BOUNDS.top + 6
  );

  ctx.strokeStyle = "#292524";
  ctx.lineWidth = 2;
  ctx.strokeRect(
    WORLD_BOUNDS.left,
    WORLD_BOUNDS.top,
    WORLD_BOUNDS.right - WORLD_BOUNDS.left,
    WORLD_BOUNDS.bottom - WORLD_BOUNDS.top
  );
  // Health bar above player when damaged or invulnerable
  if (gameState.lives < 3 || p.invulnTimer > 0) {
    const barW = 28;
    const barH = 4;
    const ratio = Math.max(0, gameState.lives / 3);
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fillRect(-barW / 2 - 1, -28, barW + 2, barH + 2);
    ctx.fillStyle = ratio > 0.6 ? "#4ade80" : ratio > 0.3 ? "#fbbf24" : "#ef4444";
    ctx.fillRect(-barW / 2, -27, barW * ratio, barH);
  }

  ctx.restore();
}

function drawDecorations() {
  // Mossy rocks
  for (const rock of ROCKS) {
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(rock.x + 2, rock.y + 3, rock.rx, rock.ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#71717a";
    ctx.beginPath();
    ctx.ellipse(rock.x, rock.y, rock.rx, rock.ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#65a30d";
    ctx.beginPath();
    ctx.ellipse(rock.x - 3, rock.y - 2, rock.rx * 0.45, rock.ry * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Wildflowers
  for (const f of FLOWERS) {
    ctx.fillStyle = f.c;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#78350f";
    ctx.beginPath();
    ctx.arc(f.x, f.y, 1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fallen trees (mossy logs)
  for (const log of FALLEN_TREES) {
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
    ctx.fillRect(log.x + 3, log.y + 4, log.w, log.h);

    ctx.fillStyle = log.bark;
    ctx.fillRect(log.x, log.y, log.w, log.h);

    // Bark highlight ridge
    ctx.fillStyle = "rgba(180, 130, 90, 0.35)";
    if (log.w > log.h) {
      ctx.fillRect(log.x + 2, log.y + 2, log.w - 4, 4);
      // Cut end rings
      ctx.fillStyle = "#a16207";
      ctx.fillRect(log.x + log.w - 5, log.y + 2, 4, log.h - 4);
      // Moss patch
      ctx.fillStyle = "rgba(101, 163, 13, 0.6)";
      ctx.fillRect(log.x + 12, log.y + 1, 16, 6);
    } else {
      ctx.fillRect(log.x + 2, log.y + 2, 4, log.h - 4);
      ctx.fillStyle = "#a16207";
      ctx.fillRect(log.x + 2, log.y + log.h - 5, log.w - 4, 4);
      ctx.fillStyle = "rgba(101, 163, 13, 0.6)";
      ctx.fillRect(log.x + 1, log.y + 12, 6, 14);
    }
    ctx.restore();
  }
}

function drawRuins() {
  // Broken walls
  for (const w of RUIN_WALLS) {
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
    ctx.fillRect(w.x + 4, w.y + 6, w.w, w.h);

    ctx.fillStyle = "#6b665c";
    ctx.fillRect(w.x, w.y, w.w, w.h);

    ctx.fillStyle = "#9c9487";
    ctx.fillRect(w.x + 2, w.y + 2, w.w - 4, Math.max(4, w.h - 6));

    // Moss patch
    ctx.fillStyle = "rgba(101, 163, 13, 0.45)";
    ctx.fillRect(w.x + 4, w.y + 2, 12, 6);
    ctx.restore();
  }

  // Ruin pillars
  for (const p of RUIN_PILLARS) {
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
    ctx.beginPath();
    ctx.arc(p.x + 3, p.y + 5, p.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#78716c";
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#d6d3d1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r - 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawStatues() {
  for (const s of STATUES) {
    ctx.save();
    // Shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
    ctx.beginPath();
    ctx.ellipse(s.x + 4, s.y + 6, 18, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pedestal
    ctx.fillStyle = "#57534e";
    ctx.fillRect(s.x - 14, s.y - 12, 28, 24);
    ctx.strokeStyle = "#a8a29e";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(s.x - 14, s.y - 12, 28, 24);

    // Statue figure silhouette
    ctx.fillStyle = "#d6d3d1";
    ctx.beginPath();
    ctx.arc(s.x, s.y - 6, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#a8a29e";
    ctx.fillRect(s.x - 6, s.y + 1, 12, 10);

    // Facing visor accent
    ctx.fillStyle = "#44403c";
    ctx.fillRect(s.x + s.facing * 2, s.y - 8, 3, 2);
    ctx.restore();
  }
}

function drawLandmarks(time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.5);

  for (const lm of LANDMARKS) {
    const isFound = gameState.foundLandmarks.has(lm.id);
    const alpha = isFound ? 1 : gameState.landmarkAlpha;
    const isNear = gameState.nearbyLandmark && gameState.nearbyLandmark.id === lm.id;

    // When hidden, draw only a subtle faded marker ring so players can still navigate
    if (alpha < 0.05) {
      ctx.save();
      ctx.strokeStyle = isNear ? "rgba(248, 250, 252, 0.35)" : "rgba(255, 255, 255, 0.06)";
      ctx.lineWidth = isNear ? 2 : 1;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      continue;
    }

    // Proximity glow ring
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = isNear || gameState.phase === GAME_STATES.MEMORIZE ? lm.color : "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = isNear || gameState.phase === GAME_STATES.MEMORIZE ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(lm.x, lm.y, lm.radius + (isNear ? pulse * 5 : 0), 0, Math.PI * 2);
    ctx.stroke();

    if (lm.id === "statue") {
      // Ancient Statue: stepped plinth + carved guardian with glowing halo
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.beginPath();
      ctx.ellipse(lm.x + 3, lm.y + 18, 28, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#57534e";
      ctx.fillRect(lm.x - 26, lm.y + 4, 52, 18);
      ctx.fillStyle = "#78716c";
      ctx.fillRect(lm.x - 20, lm.y - 4, 40, 14);
      // Guardian body & head
      ctx.fillStyle = "#d6d3d1";
      ctx.fillRect(lm.x - 10, lm.y - 22, 20, 22);
      ctx.beginPath();
      ctx.arc(lm.x, lm.y - 28, 8.5, 0, Math.PI * 2);
      ctx.fill();
      // Staff & golden emblem
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lm.x + 15, lm.y + 4);
      ctx.lineTo(lm.x + 15, lm.y - 28);
      ctx.stroke();
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(lm.x + 15, lm.y - 30, 4 + pulse * 1.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (lm.id === "pillars") {
      // Stone Pillars: cluster of 3 fluted ancient columns (one broken)
      const cols = [
        { dx: -16, dy: 4, h: 30, w: 12 },
        { dx: 0, dy: -6, h: 38, w: 14 },
        { dx: 16, dy: 6, h: 18, w: 12 },
      ];
      for (const c of cols) {
        const px = lm.x + c.dx;
        const py = lm.y + c.dy;
        ctx.fillStyle = "rgba(0,0,0,0.28)";
        ctx.beginPath();
        ctx.ellipse(px + 3, py + 8, c.w * 0.7, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(px - c.w / 2, py - c.h + 8, c.w, c.h);
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(px - c.w / 2 - 2, py - c.h + 5, c.w + 4, 6);
        ctx.fillStyle = "#64748b";
        ctx.fillRect(px - c.w / 2 - 2, py + 4, c.w + 4, 6);
      }
      // Moss accent
      ctx.fillStyle = "rgba(101, 163, 13, 0.55)";
      ctx.beginPath();
      ctx.arc(lm.x + 16, lm.y - 3, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (lm.id === "foundations") {
      // Ruined Foundations: sunken stone floor with cracked tiles & corner blocks
      ctx.fillStyle = "#44403c";
      ctx.fillRect(lm.x - 34, lm.y - 22, 68, 44);
      ctx.strokeStyle = "#a8a29e";
      ctx.lineWidth = 2;
      ctx.strokeRect(lm.x - 32, lm.y - 20, 64, 40);
      // Grid tiles
      ctx.strokeStyle = "rgba(214, 211, 209, 0.35)";
      ctx.lineWidth = 1;
      for (let gx = -16; gx <= 16; gx += 16) {
        ctx.beginPath();
        ctx.moveTo(lm.x + gx, lm.y - 20);
        ctx.lineTo(lm.x + gx, lm.y + 20);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(lm.x - 32, lm.y);
      ctx.lineTo(lm.x + 32, lm.y);
      ctx.stroke();
      // Glowing center rune
      ctx.fillStyle = "#a3e635";
      ctx.globalAlpha = 0.5 + pulse * 0.4;
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      // Corner stones
      ctx.fillStyle = "#78716c";
      ctx.fillRect(lm.x - 36, lm.y - 24, 10, 10);
      ctx.fillRect(lm.x + 26, lm.y - 24, 10, 10);
      ctx.fillRect(lm.x - 36, lm.y + 14, 10, 10);
      ctx.fillRect(lm.x + 26, lm.y + 14, 10, 10);
    } else if (lm.id === "tree") {
      // Sacred Tree: gnarled trunk + lush layered canopy + golden blossoms
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.beginPath();
      ctx.ellipse(lm.x + 4, lm.y + 16, 30, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#5c3d2e";
      ctx.fillRect(lm.x - 8, lm.y - 2, 16, 22);
      ctx.fillStyle = "#166534";
      ctx.beginPath();
      ctx.arc(lm.x, lm.y - 10, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#22c55e";
      ctx.beginPath();
      ctx.arc(lm.x - 10, lm.y - 14, 16, 0, Math.PI * 2);
      ctx.arc(lm.x + 11, lm.y - 12, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#86efac";
      ctx.beginPath();
      ctx.arc(lm.x, lm.y - 20, 12, 0, Math.PI * 2);
      ctx.fill();
      // Glowing blossoms
      ctx.fillStyle = "#fde047";
      for (const [bx, by] of [[-12, -8], [10, -16], [0, -24], [14, -4]]) {
        ctx.beginPath();
        ctx.arc(lm.x + bx, lm.y + by, 2.5 + pulse * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (lm.id === "mountains") {
      // Twin Mountains: rocky ridge with snow-capped peaks
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.beginPath();
      ctx.ellipse(lm.x, lm.y + 18, 38, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Back peak
      ctx.fillStyle = "#475569";
      ctx.beginPath();
      ctx.moveTo(lm.x - 6, lm.y + 18);
      ctx.lineTo(lm.x + 14, lm.y - 26);
      ctx.lineTo(lm.x + 36, lm.y + 18);
      ctx.closePath();
      ctx.fill();
      // Back snow cap
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.moveTo(lm.x + 14, lm.y - 26);
      ctx.lineTo(lm.x + 6, lm.y - 10);
      ctx.lineTo(lm.x + 14, lm.y - 13);
      ctx.lineTo(lm.x + 22, lm.y - 10);
      ctx.closePath();
      ctx.fill();
      // Front main peak
      ctx.fillStyle = "#64748b";
      ctx.beginPath();
      ctx.moveTo(lm.x - 36, lm.y + 18);
      ctx.lineTo(lm.x - 8, lm.y - 30);
      ctx.lineTo(lm.x + 20, lm.y + 18);
      ctx.closePath();
      ctx.fill();
      // Front snow cap
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.moveTo(lm.x - 8, lm.y - 30);
      ctx.lineTo(lm.x - 17, lm.y - 12);
      ctx.lineTo(lm.x - 8, lm.y - 16);
      ctx.lineTo(lm.x + 1, lm.y - 12);
      ctx.closePath();
      ctx.fill();
    } else if (lm.id === "fountain") {
      // Old Fountain: concentric stone basin + rippling water
      ctx.fillStyle = "#6b7280";
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0ea5e9";
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, 25, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(224, 242, 254, 0.65)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, 10 + pulse * 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#9ca3af";
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (lm.id === "tower") {
      // Watchtower: octagonal stone base + roof
      ctx.fillStyle = "#57534e";
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#6d28d9";
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#a78bfa";
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (lm.id === "arch") {
      // Stone Arch: twin pillars + curved keystone beam
      ctx.fillStyle = "#57534e";
      ctx.fillRect(lm.x - 28, lm.y - 16, 14, 34);
      ctx.fillRect(lm.x + 14, lm.y - 16, 14, 34);
      ctx.fillStyle = "#a8a29e";
      ctx.fillRect(lm.x - 32, lm.y - 22, 64, 12);
      ctx.fillStyle = "#34d399";
      ctx.beginPath();
      ctx.arc(lm.x, lm.y - 16, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (lm.id === "sundial") {
      // Sun Dial: carved disk + angled gnomon shadow
      ctx.fillStyle = "#d6d3d1";
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#92400e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, 17, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#451a03";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lm.x, lm.y);
      ctx.lineTo(lm.x + 11, lm.y - 11);
      ctx.stroke();
    } else if (lm.id === "sun_temple" || lm.id === "moon_temple") {
      // Ancient Temple: stepped stone sanctum + glowing brazier core
      const isSun = lm.id === "sun_temple";
      ctx.fillStyle = "#57534e";
      ctx.fillRect(lm.x - 36, lm.y - 28, 72, 56);
      ctx.fillStyle = "#78716c";
      ctx.fillRect(lm.x - 26, lm.y - 20, 52, 40);
      ctx.fillStyle = isSun ? "#fb923c" : "#818cf8";
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, 12 + pulse * 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (lm.id === "sunken_gate") {
      // Sunken Gate: twin stone archways
      ctx.fillStyle = "#57534e";
      ctx.fillRect(lm.x - 26, lm.y - 16, 12, 34);
      ctx.fillRect(lm.x + 14, lm.y - 16, 12, 34);
      ctx.fillStyle = "#a8a29e";
      ctx.fillRect(lm.x - 30, lm.y - 22, 60, 10);
      ctx.fillStyle = "#2dd4bf";
      ctx.beginPath();
      ctx.arc(lm.x, lm.y - 17, 4 + pulse, 0, Math.PI * 2);
      ctx.fill();
    } else if (lm.id === "crystal_altar") {
      // Crystal Altar: octagonal dais + floating crystal
      ctx.fillStyle = "#4c1d95";
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e879f9";
      ctx.beginPath();
      ctx.moveTo(lm.x, lm.y - 16);
      ctx.lineTo(lm.x + 11, lm.y);
      ctx.lineTo(lm.x, lm.y + 16);
      ctx.lineTo(lm.x - 11, lm.y);
      ctx.closePath();
      ctx.fill();
    } else if (lm.id === "obelisk") {
      // Rune Obelisk: stone base + glowing diamond rune
      ctx.fillStyle = "#52525b";
      ctx.fillRect(lm.x - 16, lm.y - 16, 32, 32);
      ctx.fillStyle = "#27272a";
      ctx.beginPath();
      ctx.moveTo(lm.x, lm.y - 12);
      ctx.lineTo(lm.x + 10, lm.y);
      ctx.lineTo(lm.x, lm.y + 12);
      ctx.lineTo(lm.x - 10, lm.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#f472b6";
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, 4 + pulse * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft dark mist/shadow shroud that gradually envelops the landmark as it hides
    if (alpha < 0.99) {
      const veilAlpha = (1 - alpha) * 0.72;
      const veilGrad = ctx.createRadialGradient(
        lm.x, lm.y, 8,
        lm.x, lm.y, lm.radius + 14
      );
      veilGrad.addColorStop(0, `rgba(15, 23, 42, ${veilAlpha.toFixed(2)})`);
      veilGrad.addColorStop(0.65, `rgba(15, 23, 42, ${(veilAlpha * 0.65).toFixed(2)})`);
      veilGrad.addColorStop(1, "rgba(15, 23, 42, 0)");

      ctx.save();
      ctx.fillStyle = veilGrad;
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, lm.radius + 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Landmark label
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = isNear ? "#ffffff" : "rgba(241, 245, 249, 0.85)";
    ctx.fillText(lm.name, lm.x, lm.y + lm.radius + 14);
    ctx.restore();
  }
}

function drawTrees(time) {
  const palettes = [
    ["#14532d", "#166534", "#22c55e"],
    ["#1b4332", "#2d6a4f", "#52b788"],
    ["#1e3a2f", "#2f5d42", "#4d9e64"],
  ];

  for (let i = 0; i < TREES.length; i++) {
    const t = TREES[i];
    const [dark, mid, light] = palettes[t.shade];
    const sway = Math.sin(time * 1.4 + i) * 1.8;

    ctx.save();
    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    ctx.beginPath();
    ctx.ellipse(t.x + 5, t.y + 7, t.r, t.r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Trunk hint
    ctx.fillStyle = "#5c3d2e";
    ctx.beginPath();
    ctx.arc(t.x, t.y + 3, t.r * 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Layered canopy
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(t.x + sway * 0.4, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = mid;
    ctx.beginPath();
    ctx.arc(t.x - 3 + sway * 0.7, t.y - 3, t.r * 0.78, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(t.x - 6 + sway, t.y - 6, t.r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawFireflies(time) {
  ctx.save();
  for (const f of FIREFLIES) {
    const fx = f.x + Math.sin(time * f.speed + f.phase) * 14;
    const fy = f.y + Math.cos(time * f.speed * 0.8 + f.phase) * 10;
    const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time * 2.2 + f.phase));

    ctx.fillStyle = `rgba(254, 240, 138, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(fx, fy, f.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  // Health bar above player when damaged or invulnerable
  if (gameState.lives < 3 || p.invulnTimer > 0) {
    const barW = 28;
    const barH = 4;
    const ratio = Math.max(0, gameState.lives / 3);
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fillRect(-barW / 2 - 1, -28, barW + 2, barH + 2);
    ctx.fillStyle = ratio > 0.6 ? "#4ade80" : ratio > 0.3 ? "#fbbf24" : "#ef4444";
    ctx.fillRect(-barW / 2, -27, barW * ratio, barH);
  }

  ctx.restore();
}

function drawMovingObstaclesAndGates(time) {
  // Sliding stone blocks
  for (const b of MOVING_OBSTACLES) {
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
    ctx.fillRect(b.x + 3, b.y + 5, b.w, b.h);
    ctx.fillStyle = "#57534e";
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = "#d6d3d1";
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
    ctx.restore();
  }

  // Temporary pathway restriction gates
  const pulse = 0.5 + 0.5 * Math.sin(time * 6);
  for (const g of PATH_GATES) {
    ctx.save();
    if (g.isClosed) {
      ctx.fillStyle = `rgba(239, 68, 68, ${(0.45 + pulse * 0.35).toFixed(2)})`;
      ctx.fillRect(g.x, g.y, g.w, g.h);
      ctx.strokeStyle = "#fca5a5";
      ctx.lineWidth = 2;
      ctx.strokeRect(g.x, g.y, g.w, g.h);
    } else {
      ctx.strokeStyle = "rgba(74, 222, 128, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(g.x, g.y, g.w, g.h);
    }
    ctx.restore();
  }
}

function drawHazards() {
  for (const h of HAZARDS) {
    ctx.save();
    ctx.translate(h.x, h.y);

    // Shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.ellipse(0, 10, h.radius * 0.9, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (h.type === "guard") {
      ctx.rotate(h.angle);
      // Guard armor & helmet
      ctx.fillStyle = "#991b1b";
      ctx.beginPath();
      ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fca5a5";
      ctx.lineWidth = 2;
      ctx.stroke();
      // Spear pointing forward
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(4, 6);
      ctx.lineTo(h.radius + 10, 6);
      ctx.stroke();
    } else if (h.type === "boulder") {
      ctx.rotate(h.angle);
      ctx.fillStyle = "#78716c";
      ctx.beginPath();
      ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#d6d3d1";
      ctx.lineWidth = 2;
      ctx.stroke();
      // Cracks to show rolling
      ctx.strokeStyle = "#44403c";
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(5, 6);
      ctx.moveTo(4, -7);
      ctx.lineTo(-3, 7);
      ctx.stroke();
    } else if (h.type === "trap") {
      ctx.rotate(h.angle);
      ctx.fillStyle = "#e11d48";
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, -h.radius - 4);
        ctx.lineTo(5, 0);
        ctx.lineTo(-5, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawPlayer() {
  const p = gameState.player;
  if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 12) % 2 === 0) {
    return; // Blink while invulnerable
  }
  const swing = p.isMoving ? Math.sin(p.walkCycle) : 0;
  const bob = p.isMoving
    ? Math.abs(Math.sin(p.walkCycle)) * 2.5
    : Math.sin(gameState.elapsedTime * 3) * 0.6;
  const stepX = swing * 4.5;
  const armSwing = swing * 4;

  ctx.save();
  ctx.translate(p.x, p.y);

  // Ground shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
  ctx.beginPath();
  ctx.ellipse(0, 12, p.radius * 0.9, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Apply bobbing to body
  ctx.translate(0, -bob);

  // Feet / boots (animated stride)
  ctx.fillStyle = "#451a03";
  if (p.facing === "left" || p.facing === "right") {
    ctx.beginPath();
    ctx.ellipse(stepX, 9, 4.5, 3.2, 0, 0, Math.PI * 2);
    ctx.ellipse(-stepX, 9, 4.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(-4.5, 8 + stepX * 0.6, 3.6, 4.2, 0, 0, Math.PI * 2);
    ctx.ellipse(4.5, 8 - stepX * 0.6, 3.6, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Backpack when facing up or side
  if (p.facing === "up") {
    ctx.fillStyle = "#7c2d12";
    ctx.fillRect(-7, -6, 14, 11);
  } else if (p.facing === "left") {
    ctx.fillStyle = "#7c2d12";
    ctx.fillRect(4, -5, 6, 10);
  } else if (p.facing === "right") {
    ctx.fillStyle = "#7c2d12";
    ctx.fillRect(-10, -5, 6, 10);
  }

  // Arms (animated swing)
  ctx.fillStyle = "#d97706";
  if (p.facing === "left" || p.facing === "right") {
    ctx.beginPath();
    ctx.ellipse(armSwing, 1, 3.8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(-10, 0 - armSwing * 0.6, 3.4, 4.8, 0, 0, Math.PI * 2);
    ctx.ellipse(10, 0 + armSwing * 0.6, 3.4, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tunic / torso
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.ellipse(0, 1, 9.5, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fef3c7";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Scarf accent
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(-7, -5, 14, 3.5);

  // Head
  ctx.fillStyle = "#fde68a";
  ctx.beginPath();
  ctx.arc(0, -10, 8.5, 0, Math.PI * 2);
  ctx.fill();

  // Hair / explorer cap
  ctx.fillStyle = "#78350f";
  ctx.beginPath();
  ctx.arc(0, -12, 8.6, Math.PI, Math.PI * 2);
  ctx.fill();

  // Eyes (directional)
  if (p.facing !== "up") {
    ctx.fillStyle = "#1c1917";
    if (p.facing === "down") {
      ctx.beginPath();
      ctx.arc(-3, -9, 1.3, 0, Math.PI * 2);
      ctx.arc(3, -9, 1.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.facing === "left") {
      ctx.beginPath();
      ctx.arc(-4.5, -9, 1.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.facing === "right") {
      ctx.beginPath();
      ctx.arc(4.5, -9, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Health bar above player when damaged or invulnerable
  if (gameState.lives < 3 || p.invulnTimer > 0) {
    const barW = 28;
    const barH = 4;
    const ratio = Math.max(0, gameState.lives / 3);
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fillRect(-barW / 2 - 1, -28, barW + 2, barH + 2);
    ctx.fillStyle = ratio > 0.6 ? "#4ade80" : ratio > 0.3 ? "#fbbf24" : "#ef4444";
    ctx.fillRect(-barW / 2, -27, barW * ratio, barH);
  }

  ctx.restore();
}

function drawHUD() {
  ctx.save();
  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  ctx.fillRect(0, 0, GAME_WIDTH, 40);

  ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
  ctx.beginPath();
  ctx.moveTo(0, 40);
  ctx.lineTo(GAME_WIDTH, 40);
  ctx.stroke();

  ctx.font = "600 13px system-ui, sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  // Score & Level
  ctx.fillStyle = "#f8fafc";
  ctx.fillText(`Score: ${gameState.score}`, 16, 20);
  ctx.fillStyle = "#94a3b8";
  ctx.fillText(`Lvl ${gameState.level}`, 110, 20);

  // Completed landmarks
  ctx.fillStyle = "#38bdf8";
  ctx.fillText(
    `Found: ${gameState.foundLandmarks.size}/${LANDMARKS.length}`,
    168,
    20
  );

  // Player Health indicator (hearts + bar)
  const maxLives = 3;
  const healthRatio = Math.max(0, gameState.lives / maxLives);
  const hearts = "♥".repeat(Math.max(0, gameState.lives)) + "♡".repeat(Math.max(0, maxLives - gameState.lives));
  ctx.fillStyle = gameState.lives <= 1 ? "#f87171" : "#fb7185";
  ctx.fillText(`Health: ${hearts}`, 270, 20);

  // Countdown / Objective Timer
  if (gameState.phase === GAME_STATES.MEMORIZE) {
    const ratio = gameState.visibilityTimer / gameState.visibilityDuration;
    ctx.fillStyle = ratio < 0.3 ? "#f87171" : "#fbbf24";
    ctx.fillText(`Timer: ${gameState.visibilityTimer.toFixed(1)}s`, 405, 20);
  } else if (gameState.phase === GAME_STATES.PLAYING) {
    ctx.fillStyle = gameState.recallTimer < 8 ? "#f87171" : "#cbd5e1";
    ctx.fillText(`Time Left: ${gameState.recallTimer.toFixed(1)}s`, 398, 20);
  }

  // Current Objective (right-aligned)
  ctx.textAlign = "right";
  const seqNames = gameState.targetSequence
    .map((lm, i) => (i < gameState.sequenceIndex ? `✓ ${lm.name}` : lm.name))
    .join(" → ");

  if (gameState.phase === GAME_STATES.MEMORIZE) {
    ctx.fillStyle = "#fbbf24";
    ctx.fillText(`Memorize Order: ${seqNames}`, GAME_WIDTH - 16, 20);
  } else if (gameState.phase === GAME_STATES.PLAYING) {
    if (gameState.landmarkAlpha > 0.05) {
      ctx.fillStyle = "#f59e0b";
      ctx.fillText("Landmarks Fading...", GAME_WIDTH - 16, 20);
    } else if (gameState.targetSequence.length > 0) {
      ctx.fillStyle = "#38bdf8";
      ctx.fillText(
        `Order (${gameState.sequenceIndex + 1}/${gameState.targetSequence.length}): ${seqNames}`,
        GAME_WIDTH - 16,
        20
      );
    }
  } else {
    ctx.fillStyle = "#94a3b8";
    ctx.fillText(`High Score: ${gameState.highScore}`, GAME_WIDTH - 16, 20);
  }

  // Visibility countdown bar along bottom of HUD during memorize phase
  if (gameState.phase === GAME_STATES.MEMORIZE) {
    const ratio = Math.max(0, gameState.visibilityTimer / gameState.visibilityDuration);
    ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
    ctx.fillRect(0, 37, GAME_WIDTH, 4);
    ctx.fillStyle = ratio < 0.3 ? "#ef4444" : "#f59e0b";
    ctx.fillRect(0, 37, GAME_WIDTH * ratio, 4);
  }
  // Health bar above player when damaged or invulnerable
  if (gameState.lives < 3 || p.invulnTimer > 0) {
    const barW = 28;
    const barH = 4;
    const ratio = Math.max(0, gameState.lives / 3);
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fillRect(-barW / 2 - 1, -28, barW + 2, barH + 2);
    ctx.fillStyle = ratio > 0.6 ? "#4ade80" : ratio > 0.3 ? "#fbbf24" : "#ef4444";
    ctx.fillRect(-barW / 2, -27, barW * ratio, barH);
  }

  ctx.restore();
}

function render() {
  const time = gameState.elapsedTime;

  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  drawGround();
  drawStonePathways();
  drawDecorations();
  drawBoundaryWalls();
  drawRuins();
  drawStatues();
  drawLandmarks(time);

  // Last click marker
  if (gameState.lastClick) {
    ctx.save();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(gameState.lastClick.x, gameState.lastClick.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawMovingObstaclesAndGates(time);
  drawHazards();
  drawPlayer();
  drawTrees(time);
  drawFireflies(time);

  // Selection ring bursts (correct = green pulse, incorrect = red X pulse)
  for (const ring of gameState.selectionRings) {
    const progress = 1 - ring.timer / ring.duration;
    const radius = 14 + progress * (ring.isCorrect ? 52 : 34);
    const alpha = Math.max(0, 1 - progress);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    if (!ring.isCorrect) {
      ctx.beginPath();
      ctx.moveTo(ring.x - 10, ring.y - 10);
      ctx.lineTo(ring.x + 10, ring.y + 10);
      ctx.moveTo(ring.x + 10, ring.y - 10);
      ctx.lineTo(ring.x - 10, ring.y + 10);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Floating feedback message
  if (gameState.feedback) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, gameState.feedback.timer * 1.5);
    ctx.font = "700 18px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.strokeStyle = "rgba(2, 6, 23, 0.85)";
    ctx.lineWidth = 4;
    ctx.strokeText(gameState.feedback.text, gameState.feedback.x, gameState.feedback.y);
    ctx.fillStyle = gameState.feedback.color;
    ctx.fillText(gameState.feedback.text, gameState.feedback.x, gameState.feedback.y);
    ctx.restore();
  }

  ctx.restore();

  // Interactive selection reticle at mouse position during recall phase (screen space)
  if (gameState.phase === GAME_STATES.PLAYING && gameState.landmarkAlpha < 0.85) {
    ctx.save();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.7)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(mouse.x - 6, mouse.y);
    ctx.lineTo(mouse.x + 6, mouse.y);
    ctx.moveTo(mouse.x, mouse.y - 6);
    ctx.lineTo(mouse.x, mouse.y + 6);
    ctx.stroke();
    ctx.restore();
  }

  // Grand victory fireworks (screen space)
  if (gameState.phase === GAME_STATES.VICTORY) {
    ctx.save();
    for (const vp of gameState.victoryParticles) {
      ctx.globalAlpha = Math.max(0, vp.life / vp.maxLife);
      ctx.fillStyle = vp.color;
      ctx.beginPath();
      ctx.arc(vp.x, vp.y, vp.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawHUD();

  if (gameState.phase === GAME_STATES.TITLE) {
    drawMainMenu();
  } else if (gameState.phase === GAME_STATES.PAUSED) {
    drawOverlay("Paused", "Press P or Escape to Resume");
  } else if (gameState.phase === GAME_STATES.LEVEL_COMPLETE) {
    drawOverlay(
      "Level 1 Complete!",
      `Score: ${gameState.score}  —  Press Enter, Space, or Click for Level 2`,
      "#38bdf8"
    );
  } else if (gameState.phase === GAME_STATES.VICTORY) {
    drawOverlay(
      "Grand Victory!",
      `Final Score: ${gameState.score}  •  High Score: ${gameState.highScore}  —  Press Enter, Space, or Click to Play Again`,
      "#4ade80"
    );
  } else if (gameState.phase === GAME_STATES.GAMEOVER) {
    drawOverlay(
      "Mission Failed",
      `${gameState.failureReason}  •  Score: ${gameState.score}  —  Press Enter, Space, R, or Click to Retry`,
      "#f87171"
    );
  }
}

function drawMainMenu() {
  ctx.save();
  ctx.fillStyle = "rgba(2, 6, 23, 0.78)";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 46px system-ui, sans-serif";
  ctx.fillText("Memory Landmark", GAME_WIDTH / 2, 200);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 17px system-ui, sans-serif";
  ctx.fillText("Memorize ancient landmarks before they fade, then navigate past hazards", GAME_WIDTH / 2, 250);

  // Level 1 Button
  ctx.fillStyle = "#1e293b";
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2;
  ctx.fillRect(270, 340, 190, 55);
  ctx.strokeRect(270, 340, 190, 55);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 16px system-ui, sans-serif";
  ctx.fillText("Level 1 (Press 1)", 365, 360);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 12px system-ui, sans-serif";
  ctx.fillText("Two-Step Sequence", 365, 380);

  // Level 2 Button
  ctx.fillStyle = "#1e293b";
  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 2;
  ctx.fillRect(500, 340, 190, 55);
  ctx.strokeRect(500, 340, 190, 55);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 16px system-ui, sans-serif";
  ctx.fillText("Level 2 (Press 2)", 595, 360);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 12px system-ui, sans-serif";
  ctx.fillText("3 Targets • Faster Hazards", 595, 380);

  ctx.restore();
}

function drawOverlay(title, subtitle, titleColor = "#f8fafc") {
  ctx.save();
  ctx.fillStyle = "rgba(2, 6, 23, 0.7)";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = titleColor;
  ctx.font = "700 44px system-ui, sans-serif";
  ctx.fillText(title, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "500 18px system-ui, sans-serif";
  ctx.fillText(subtitle, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 28);
  // Health bar above player when damaged or invulnerable
  if (gameState.lives < 3 || p.invulnTimer > 0) {
    const barW = 28;
    const barH = 4;
    const ratio = Math.max(0, gameState.lives / 3);
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fillRect(-barW / 2 - 1, -28, barW + 2, barH + 2);
    ctx.fillStyle = ratio > 0.6 ? "#4ade80" : ratio > 0.3 ? "#fbbf24" : "#ef4444";
    ctx.fillRect(-barW / 2, -27, barW * ratio, barH);
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// 7. Game Loop
// ---------------------------------------------------------------------------
let lastTimestamp = 0;

function gameLoop(timestamp) {
  const dt = lastTimestamp ? Math.min((timestamp - lastTimestamp) / 1000, 0.05) : 0;
  lastTimestamp = timestamp;

  update(dt);
  render();

  mouse.clicked = false;
  const restartBtn = document.getElementById("restartBtn");
if (restartBtn) {
  restartBtn.addEventListener("click", () => {
    resetGame();
  });
}

requestAnimationFrame(gameLoop);
}

const restartBtn = document.getElementById("restartBtn");
if (restartBtn) {
  restartBtn.addEventListener("click", () => {
    resetGame();
  });
}

requestAnimationFrame(gameLoop);
