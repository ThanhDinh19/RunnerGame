const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const coinsEl = document.getElementById("coins");
const speedEl = document.getElementById("speed");
const finalScoreEl = document.getElementById("finalScore");
const finalCoinsEl = document.getElementById("finalCoins");

const startScreen = document.getElementById("startScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");

const W = canvas.width;
const H = canvas.height;

const lanes = [W * 0.28, W * 0.5, W * 0.72];

let gameRunning = false;
let animationId = null;

let score = 0;
let coins = 0;
let speed = 6;
let roadOffset = 0;
let spawnTimer = 0;
let coinSpawnTimer = 0;
let difficultyTimer = 0;

let obstacles = [];
let coinItems = [];

const player = {
  lane: 1,
  x: lanes[1],
  y: H - 140,
  width: 46,
  height: 70,
  vy: 0,
  gravity: 0.8,
  jumpPower: -15,
  isJumping: false
};

function resetGame() {
  score = 0;
  coins = 0;
  speed = 6;
  roadOffset = 0;
  spawnTimer = 0;
  coinSpawnTimer = 0;
  difficultyTimer = 0;
  obstacles = [];
  coinItems = [];

  player.lane = 1;
  player.x = lanes[1];
  player.y = H - 140;
  player.vy = 0;
  player.isJumping = false;

  updateHUD();
}

function updateHUD() {
  scoreEl.textContent = score;
  coinsEl.textContent = coins;
  speedEl.textContent = speed.toFixed(1);
}

function startGame() {
  resetGame();
  gameRunning = true;
  startScreen.classList.add("hidden");
  gameOverScreen.classList.add("hidden");
  loop();
}

function endGame() {
  gameRunning = false;
  cancelAnimationFrame(animationId);
  finalScoreEl.textContent = score;
  finalCoinsEl.textContent = coins;
  gameOverScreen.classList.remove("hidden");
}

function spawnObstacle() {
  const lane = Math.floor(Math.random() * 3);
  const types = ["barrier", "train"];
  const type = types[Math.floor(Math.random() * types.length)];

  obstacles.push({
    lane,
    x: lanes[lane],
    y: -120,
    width: type === "train" ? 90 : 56,
    height: type === "train" ? 160 : 60,
    type
  });
}

function spawnCoin() {
  const lane = Math.floor(Math.random() * 3);
  coinItems.push({
    lane,
    x: lanes[lane],
    y: -40,
    radius: 14
  });
}

function drawBackground() {
  // Bầu trời
  ctx.fillStyle = "#8ed6ff";
  ctx.fillRect(0, 0, W, H);

  // Nhà 2 bên
  ctx.fillStyle = "#f2c57c";
  ctx.fillRect(0, 100, 80, 250);
  ctx.fillRect(W - 80, 100, 80, 250);

  ctx.fillStyle = "#e76f51";
  ctx.fillRect(10, 130, 24, 24);
  ctx.fillRect(46, 130, 24, 24);
  ctx.fillRect(W - 70, 130, 24, 24);
  ctx.fillRect(W - 34, 130, 24, 24);

  // Đường ray
  ctx.fillStyle = "#7f8c8d";
  ctx.beginPath();
  ctx.moveTo(90, H);
  ctx.lineTo(180, 200);
  ctx.lineTo(300, 200);
  ctx.lineTo(390, H);
  ctx.closePath();
  ctx.fill();

  // 3 lane guideline
  for (let i = 0; i < 3; i++) {
    const x = lanes[i];
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.lineTo(x, 220);
    ctx.stroke();
  }

  // Thanh ray giả chạy
  ctx.strokeStyle = "#5c6770";
  ctx.lineWidth = 4;
  for (let i = 0; i < 20; i++) {
    const y = ((i * 50 + roadOffset) % (H + 50)) - 50;
    ctx.beginPath();
    ctx.moveTo(120, y);
    ctx.lineTo(360, y);
    ctx.stroke();
  }
}

function drawPlayer() {
  // bóng
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  ctx.beginPath();
  ctx.ellipse(player.x, H - 60, 28, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // người
  ctx.fillStyle = "#6d4c41"; // đầu
  ctx.beginPath();
  ctx.arc(player.x, player.y - 28, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#3f88c5"; // áo
  ctx.fillRect(player.x - 18, player.y - 10, 36, 42);

  ctx.fillStyle = "#1d3557"; // chân
  ctx.fillRect(player.x - 16, player.y + 32, 12, 28);
  ctx.fillRect(player.x + 4, player.y + 32, 12, 28);

  ctx.fillStyle = "#f4a261"; // tay
  ctx.fillRect(player.x - 24, player.y, 8, 24);
  ctx.fillRect(player.x + 16, player.y, 8, 24);
}

function drawObstacle(obs) {
  if (obs.type === "barrier") {
    ctx.fillStyle = "#d62828";
    ctx.fillRect(obs.x - obs.width / 2, obs.y, obs.width, obs.height);
    ctx.fillStyle = "#fcbf49";
    ctx.fillRect(obs.x - obs.width / 2, obs.y + 18, obs.width, 10);
  } else {
    ctx.fillStyle = "#e63946";
    ctx.fillRect(obs.x - obs.width / 2, obs.y, obs.width, obs.height);
    ctx.fillStyle = "#a8dadc";
    ctx.fillRect(obs.x - 24, obs.y + 20, 48, 42);
  }
}

function drawCoin(coin) {
  ctx.fillStyle = "#ffd60a";
  ctx.beginPath();
  ctx.arc(coin.x, coin.y, coin.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#f48c06";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#ff9f1c";
  ctx.beginPath();
  ctx.arc(coin.x, coin.y, 5, 0, Math.PI * 2);
  ctx.fill();
}

function updatePlayer() {
  if (player.isJumping) {
    player.vy += player.gravity;
    player.y += player.vy;

    const groundY = H - 140;
    if (player.y >= groundY) {
      player.y = groundY;
      player.vy = 0;
      player.isJumping = false;
    }
  }

  player.x += (lanes[player.lane] - player.x) * 0.25;
}

function updateObstacles() {
  for (let i = obstacles.length - 1; i >= 0; i--) {
    obstacles[i].y += speed;

    if (obstacles[i].y > H + 200) {
      obstacles.splice(i, 1);
      score += 10;
    }
  }
}

function updateCoins() {
  for (let i = coinItems.length - 1; i >= 0; i--) {
    coinItems[i].y += speed;

    if (coinItems[i].y > H + 50) {
      coinItems.splice(i, 1);
    }
  }
}

function rectsCollide(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function checkCollisions() {
  const playerBox = {
    x: player.x - player.width / 2,
    y: player.y - 40,
    width: player.width,
    height: player.height
  };

  // va chạm obstacle
  for (const obs of obstacles) {
    const obsBox = {
      x: obs.x - obs.width / 2,
      y: obs.y,
      width: obs.width,
      height: obs.height
    };

    if (rectsCollide(playerBox, obsBox)) {
      endGame();
      return;
    }
  }

  // ăn coin
  for (let i = coinItems.length - 1; i >= 0; i--) {
    const coin = coinItems[i];
    const dx = player.x - coin.x;
    const dy = (player.y - 10) - coin.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < 28) {
      coins += 1;
      score += 5;
      coinItems.splice(i, 1);
    }
  }
}

function updateDifficulty() {
  difficultyTimer++;
  if (difficultyTimer % 300 === 0) {
    speed += 0.3;
  }
}

function handleSpawning() {
  spawnTimer++;
  coinSpawnTimer++;

  if (spawnTimer > Math.max(45, 95 - speed * 4)) {
    spawnObstacle();
    spawnTimer = 0;
  }

  if (coinSpawnTimer > 40) {
    spawnCoin();
    coinSpawnTimer = 0;
  }
}

function draw() {
  drawBackground();

  for (const coin of coinItems) drawCoin(coin);
  for (const obs of obstacles) drawObstacle(obs);

  drawPlayer();
}

function update() {
  roadOffset += speed;
  updatePlayer();
  updateObstacles();
  updateCoins();
  handleSpawning();
  checkCollisions();
  updateDifficulty();
  updateHUD();
}

function loop() {
  if (!gameRunning) return;

  update();
  draw();

  animationId = requestAnimationFrame(loop);
}

document.addEventListener("keydown", (e) => {
  if (!gameRunning) return;

  if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") {
    if (player.lane > 0) player.lane--;
  }

  if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") {
    if (player.lane < 2) player.lane++;
  }

  if ((e.key === "ArrowUp" || e.key === " " || e.code === "Space") && !player.isJumping) {
    player.isJumping = true;
    player.vy = player.jumpPower;
  }
});

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", startGame);

draw();



let touchStartX = 0;
let touchStartY = 0;
let touchEndX = 0;
let touchEndY = 0;

canvas.addEventListener("touchstart", (e) => {
  const touch = e.changedTouches[0];
  touchStartX = touch.clientX;
  touchStartY = touch.clientY;
}, { passive: true });

canvas.addEventListener("touchend", (e) => {
  const touch = e.changedTouches[0];
  touchEndX = touch.clientX;
  touchEndY = touch.clientY;

  handleSwipe();
}, { passive: true });

function handleSwipe() {
  const dx = touchEndX - touchStartX;
  const dy = touchEndY - touchStartY;

  // tránh chạm nhẹ bị nhận nhầm
  const minSwipeDistance = 30;

  if (Math.abs(dx) > Math.abs(dy)) {
    // swipe ngang
    if (dx > minSwipeDistance) {
      if (player.lane < 2) player.lane++;
    } else if (dx < -minSwipeDistance) {
      if (player.lane > 0) player.lane--;
    }
  } else {
    // swipe dọc
    if (dy < -minSwipeDistance && !player.isJumping) {
      player.isJumping = true;
      player.vy = player.jumpPower;
    }
  }
}