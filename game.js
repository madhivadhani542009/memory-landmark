// Memory Landmark — HTML5 Canvas & JavaScript Foundation

// ---------------------------------------------------------------------------
// 1. Canvas Setup & Dimensions
// ---------------------------------------------------------------------------
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const GAME_WIDTH = 960;
const GAME_HEIGHT = 600;

function setupCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = GAME_WIDTH * dpr;
  canvas.height = GAME_HEIGHT * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

setupCanvas();
window.addEventListener("resize", setupCanvas);

// ---------------------------------------------------------------------------
// 2. Basic Game State Variables
// ---------------------------------------------------------------------------
const GAME_STATES = {
  TITLE: "title",
  PLAYING: "playing",
  PAUSED: "paused",
  GAMEOVER: "gameover",
};

const gameState = {
  phase: GAME_STATES.TITLE,
  score: 0,
  highScore: 0,
  level: 1,
  lives: 3,
  elapsedTime: 0,
  lastClick: null,
  player: {
    x: GAME_WIDTH / 2,
    y: GAME_HEIGHT / 2,
    radius: 16,
    speed: 240,
  },
  landmarks: [],
};

function resetGame() {
  gameState.phase = GAME_STATES.PLAYING;
  gameState.score = 0;
  gameState.level = 1;
  gameState.lives = 3;
  gameState.elapsedTime = 0;
  gameState.lastClick = null;
  gameState.player.x = GAME_WIDTH / 2;
  gameState.player.y = GAME_HEIGHT / 2;
  gameState.landmarks = [];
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
    (event.code === "Enter" || event.code === "Space")
  ) {
    resetGame();
  } else if (event.code === "KeyP" || event.code === "Escape") {
    if (gameState.phase === GAME_STATES.PLAYING) {
      gameState.phase = GAME_STATES.PAUSED;
    } else if (gameState.phase === GAME_STATES.PAUSED) {
      gameState.phase = GAME_STATES.PLAYING;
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
// 5. Update & Render Logic
// ---------------------------------------------------------------------------
function update(dt) {
  if (gameState.phase === GAME_STATES.TITLE) {
    if (mouse.clicked) {
      resetGame();
    }
    return;
  }

  if (gameState.phase !== GAME_STATES.PLAYING) {
    return;
  }

  gameState.elapsedTime += dt;

  // Move player marker with WASD or Arrow keys
  let dx = 0;
  let dy = 0;
  if (keys.has("ArrowLeft") || keys.has("KeyA")) dx -= 1;
  if (keys.has("ArrowRight") || keys.has("KeyD")) dx += 1;
  if (keys.has("ArrowUp") || keys.has("KeyW")) dy -= 1;
  if (keys.has("ArrowDown") || keys.has("KeyS")) dy += 1;

  if (dx !== 0 || dy !== 0) {
    const length = Math.hypot(dx, dy);
    gameState.player.x += (dx / length) * gameState.player.speed * dt;
    gameState.player.y += (dy / length) * gameState.player.speed * dt;

    const r = gameState.player.radius;
    gameState.player.x = Math.max(r, Math.min(GAME_WIDTH - r, gameState.player.x));
    gameState.player.y = Math.max(r, Math.min(GAME_HEIGHT - r, gameState.player.y));
  }

  // Record mouse click position
  if (mouse.clicked) {
    gameState.lastClick = { x: Math.round(mouse.x), y: Math.round(mouse.y) };
  }
}

function drawGrid() {
  ctx.save();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
  ctx.lineWidth = 1;

  const step = 48;
  for (let x = step; x < GAME_WIDTH; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, GAME_HEIGHT);
    ctx.stroke();
  }
  for (let y = step; y < GAME_HEIGHT; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(GAME_WIDTH, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHUD() {
  ctx.save();
  ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
  ctx.fillRect(16, 14, GAME_WIDTH - 32, 42);

  ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
  ctx.strokeRect(16, 14, GAME_WIDTH - 32, 42);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "600 14px system-ui, sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(`State: ${gameState.phase.toUpperCase()}`, 30, 35);
  ctx.fillText(`Score: ${gameState.score}`, 200, 35);
  ctx.fillText(`Level: ${gameState.level}`, 320, 35);
  ctx.fillText(`Lives: ${gameState.lives}`, 430, 35);

  ctx.textAlign = "right";
  const clickText = gameState.lastClick
    ? `Click: (${gameState.lastClick.x}, ${gameState.lastClick.y})`
    : "Click: none";
  ctx.fillText(
    `Mouse: (${Math.round(mouse.x)}, ${Math.round(mouse.y)})  |  ${clickText}`,
    GAME_WIDTH - 30,
    35
  );
  ctx.restore();
}

function render() {
  // Background
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  drawGrid();

  // Last click marker
  if (gameState.lastClick) {
    ctx.save();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(gameState.lastClick.x, gameState.lastClick.y, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Player marker
  ctx.save();
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.arc(
    gameState.player.x,
    gameState.player.y,
    gameState.player.radius,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.strokeStyle = "#fef3c7";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  drawHUD();

  // Overlays for Title / Paused / Game Over
  if (gameState.phase === GAME_STATES.TITLE) {
    drawOverlay("Memory Landmark", "Press Enter, Space, or Click to Start");
  } else if (gameState.phase === GAME_STATES.PAUSED) {
    drawOverlay("Paused", "Press P or Escape to Resume");
  } else if (gameState.phase === GAME_STATES.GAMEOVER) {
    drawOverlay("Game Over", "Press R to Restart");
  }
}

function drawOverlay(title, subtitle) {
  ctx.save();
  ctx.fillStyle = "rgba(2, 6, 23, 0.65)";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 44px system-ui, sans-serif";
  ctx.fillText(title, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 18px system-ui, sans-serif";
  ctx.fillText(subtitle, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 28);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 6. Game Loop
// ---------------------------------------------------------------------------
let lastTimestamp = 0;

function gameLoop(timestamp) {
  const dt = lastTimestamp ? Math.min((timestamp - lastTimestamp) / 1000, 0.05) : 0;
  lastTimestamp = timestamp;

  update(dt);
  render();

  // Reset single-frame input flags
  mouse.clicked = false;

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
