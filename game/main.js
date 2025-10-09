const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const DPR = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
const BASE_WIDTH = 800;
const BASE_HEIGHT = 600;

canvas.width = BASE_WIDTH * DPR;
canvas.height = BASE_HEIGHT * DPR;
ctx.scale(DPR, DPR);

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

const input = {
  left: false,
  right: false,
  mouseX: null,
  useMouse: false,
};

window.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
  if (e.code === 'Space' || e.code === 'KeyP') togglePause();
  if (e.code === 'KeyR') restart();
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
});

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (BASE_WIDTH / rect.width);
  input.mouseX = x;
  input.useMouse = true;
});
canvas.addEventListener('touchmove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const touch = e.touches[0];
  const x = (touch.clientX - rect.left) * (BASE_WIDTH / rect.width);
  input.mouseX = x;
  input.useMouse = true;
}, { passive: true });

const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlaySubtitle = document.getElementById('overlaySubtitle');
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');

startBtn.addEventListener('click', () => togglePause(true));
restartBtn.addEventListener('click', restart);

const COLORS = {
  bgGrid: 'rgba(255,255,255,0.04)',
  paddle: '#6aa8ff',
  ball: '#ffd166',
  brick1: '#5dd39e',
  brick2: '#6aa8ff',
  brick3: '#ffd166',
  text: 'rgba(232,236,248,0.9)',
  shadow: 'rgba(0,0,0,0.3)'
};

class Paddle {
  constructor() {
    this.width = 110;
    this.height = 16;
    this.x = (BASE_WIDTH - this.width) / 2;
    this.y = BASE_HEIGHT - 44;
    this.speed = 560; // px/s keyboard
  }
  update(dt) {
    if (input.useMouse && input.mouseX != null) {
      this.x = clamp(input.mouseX - this.width / 2, 8, BASE_WIDTH - this.width - 8);
    } else {
      if (input.left) this.x -= this.speed * dt;
      if (input.right) this.x += this.speed * dt;
      this.x = clamp(this.x, 8, BASE_WIDTH - this.width - 8);
    }
  }
  draw(ctx) {
    ctx.fillStyle = COLORS.paddle;
    ctx.shadowColor = COLORS.shadow;
    ctx.shadowBlur = 10;
    ctx.fillRect(this.x, this.y, this.width, this.height);
    ctx.shadowBlur = 0;
  }
}

class Ball {
  constructor() {
    this.radius = 8;
    this.reset();
  }
  reset() {
    this.x = BASE_WIDTH / 2;
    this.y = BASE_HEIGHT - 80;
    const angle = rand(-Math.PI * 0.25, -Math.PI * 0.75);
    const speed = 360;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
  }
  update(dt, paddle, bricks, onBrickHit) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // walls
    if (this.x < this.radius) { this.x = this.radius; this.vx *= -1; }
    if (this.x > BASE_WIDTH - this.radius) { this.x = BASE_WIDTH - this.radius; this.vx *= -1; }
    if (this.y < this.radius + 24) { this.y = this.radius + 24; this.vy *= -1; }

    // paddle
    if (this.y + this.radius >= paddle.y && this.y - this.radius <= paddle.y + paddle.height && this.x >= paddle.x && this.x <= paddle.x + paddle.width && this.vy > 0) {
      this.y = paddle.y - this.radius;
      this.vy *= -1;
      const hitPos = (this.x - paddle.x) / paddle.width; // 0..1
      const angle = (hitPos - 0.5) * Math.PI * 0.7; // curve bounce
      const speed = Math.hypot(this.vx, this.vy) * 1.02; // slight speed-up
      this.vx = Math.cos(angle) * speed;
      this.vy = -Math.abs(Math.sin(angle) * speed);
    }

    // bricks
    for (let i = 0; i < bricks.length; i++) {
      const b = bricks[i];
      if (b.destroyed) continue;
      if (this.x + this.radius < b.x || this.x - this.radius > b.x + b.w || this.y + this.radius < b.y || this.y - this.radius > b.y + b.h) continue;
      const overlapLeft = (this.x + this.radius) - b.x;
      const overlapRight = (b.x + b.w) - (this.x - this.radius);
      const overlapTop = (this.y + this.radius) - b.y;
      const overlapBottom = (b.y + b.h) - (this.y - this.radius);
      const minOverlapX = Math.min(overlapLeft, overlapRight);
      const minOverlapY = Math.min(overlapTop, overlapBottom);
      if (minOverlapX < minOverlapY) {
        this.vx *= -1;
      } else {
        this.vy *= -1;
      }
      b.hp -= 1;
      if (b.hp <= 0) {
        b.destroyed = true;
        onBrickHit(b);
      }
      break;
    }
  }
  draw(ctx) {
    ctx.fillStyle = COLORS.ball;
    ctx.shadowColor = COLORS.shadow;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

function createLevel(cols = 10, rows = 6) {
  const marginTop = 60;
  const padding = 10;
  const brickAreaWidth = BASE_WIDTH - padding * 2;
  const brickWidth = Math.floor((brickAreaWidth - (cols - 1) * 8) / cols);
  const brickHeight = 24;

  const bricks = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = padding + c * (brickWidth + 8);
      const y = marginTop + r * (brickHeight + 8);
      const hp = 1 + Math.floor(r / 2);
      bricks.push({ x, y, w: brickWidth, h: brickHeight, hp, destroyed: false });
    }
  }
  return bricks;
}

function drawGrid(ctx) {
  ctx.strokeStyle = COLORS.bgGrid;
  ctx.lineWidth = 1;
  for (let x = 0; x <= BASE_WIDTH; x += 20) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 24);
    ctx.lineTo(x + 0.5, BASE_HEIGHT);
    ctx.stroke();
  }
  for (let y = 24; y <= BASE_HEIGHT; y += 20) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(BASE_WIDTH, y + 0.5);
    ctx.stroke();
  }
}

function drawBricks(ctx, bricks) {
  for (const b of bricks) {
    if (b.destroyed) continue;
    ctx.fillStyle = b.hp >= 3 ? COLORS.brick3 : b.hp === 2 ? COLORS.brick2 : COLORS.brick1;
    ctx.fillRect(b.x, b.y, b.w, b.h);
  }
}

function drawTopBar(ctx) {
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.fillRect(0, 0, BASE_WIDTH, 24);
}

let state = {
  score: 0,
  lives: 3,
  running: false,
  bricks: createLevel(),
  paddle: new Paddle(),
  ball: new Ball(),
  lastTime: 0,
  won: false,
  lost: false,
};

function setRunning(running) {
  state.running = running;
  overlay.classList.toggle('hidden', running);
  startBtn.textContent = running ? 'Pause' : 'Start';
}

function togglePause(forceStart = false) {
  if (forceStart && !state.running) {
    setRunning(true);
    return;
  }
  setRunning(!state.running);
}

function restart() {
  state.score = 0;
  state.lives = 3;
  state.bricks = createLevel();
  state.paddle = new Paddle();
  state.ball = new Ball();
  state.won = false;
  state.lost = false;
  scoreEl.textContent = String(state.score);
  livesEl.textContent = String(state.lives);
  overlayTitle.textContent = 'Breakout';
  overlaySubtitle.textContent = 'Press Start or Space to play';
  setRunning(false);
}

function onBrickDestroyed(brick) {
  state.score += 100;
  scoreEl.textContent = String(state.score);
  if (state.bricks.every(b => b.destroyed)) {
    state.won = true;
    overlayTitle.textContent = 'You Win!';
    overlaySubtitle.textContent = 'Press Restart (R) to play again';
    setRunning(false);
  }
}

function loseLife() {
  state.lives -= 1;
  livesEl.textContent = String(state.lives);
  if (state.lives <= 0) {
    state.lost = true;
    overlayTitle.textContent = 'Game Over';
    overlaySubtitle.textContent = 'Press Restart (R) to try again';
    setRunning(false);
  } else {
    state.ball = new Ball();
    state.paddle = new Paddle();
    setRunning(false);
    overlayTitle.textContent = 'Life Lost';
    overlaySubtitle.textContent = 'Press Start or Space to continue';
  }
}

function update(dt) {
  if (!state.running) return;
  state.paddle.update(dt);
  state.ball.update(dt, state.paddle, state.bricks, onBrickDestroyed);
  if (state.ball.y - state.ball.radius > BASE_HEIGHT) {
    loseLife();
  }
}

function draw() {
  ctx.clearRect(0, 0, BASE_WIDTH, BASE_HEIGHT);
  drawGrid(ctx);
  drawTopBar(ctx);
  drawBricks(ctx, state.bricks);
  state.paddle.draw(ctx);
  state.ball.draw(ctx);

  // HUD text on canvas for additional feedback
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 16px Nunito, sans-serif';
  ctx.fillText(`Score: ${state.score}`, 10, 18);
  const livesText = `Lives: ${state.lives}`;
  const livesWidth = ctx.measureText(livesText).width;
  ctx.fillText(livesText, BASE_WIDTH - livesWidth - 10, 18);
}

function loop(ts) {
  const now = ts || performance.now();
  const dt = Math.min(0.033, (now - state.lastTime) / 1000);
  state.lastTime = now;

  update(dt);
  draw();
  requestAnimationFrame(loop);
}

restart();
requestAnimationFrame(loop);
