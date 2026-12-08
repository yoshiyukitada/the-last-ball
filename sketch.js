
const GRID = 8;
const RED_INDEX = 37;

let cell;
let boardX, boardY;
let ball;
let targets = [];

let gravityX = 0;
let gravityY = 0;
let cleared = 0;
let gameClear = false;

let lastTap = 0;
let tiltEnabled = false;

// サウンド
let audioCtx = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  rectMode(CENTER);
  resetGame();
}

function resetGame() {
  cell = min(width * 0.82 / GRID, height * 0.68 / GRID);

  boardX = (width - cell * GRID) / 2;
  boardY = (height - cell * GRID) / 2;

  targets = [];

  for (let i = 0; i < GRID * GRID; i++) {
    let r = floor(i / GRID);
    let c = i % GRID;

    targets.push({
      x: boardX + c * cell + cell / 2,
      y: boardY + r * cell + cell / 2,
      red: i === RED_INDEX,
      active: true
    });
  }

  // 球は1個だけ。グリッドの右側
  ball = {
    x: boardX + GRID * cell + cell * 0.59,
    y: boardY + GRID * cell / 2,
    vx: 0,
    vy: 0,
    radius: cell / 2
  };

  gravityX = 0;
  gravityY = 0;
  cleared = 0;
  gameClear = false;
}

function draw() {
  background(255);

  // 固定された8×8の四角形
  noStroke();

  for (let t of targets) {
    if (!t.active) continue;

    fill(t.red ? "#ed1c24" : "#111111");
    rect(t.x, t.y, cell * 0.92, cell * 0.92);
  }

  if (!gameClear) {
    moveBall();
    checkCollision();
  }

  // 動く黒い球は1個だけ
  noStroke();
  fill(0);
  circle(ball.x, ball.y, cell);

  // カウンター
  fill(20);
  textAlign(CENTER, CENTER);
  textSize(12);
  text(cleared + " / 63", width / 2, height - 25);

  if (gameClear) {
    fill("#ed1c24");
    textSize(34);
    textStyle(BOLD);
    text("CLEAR", width / 2, height / 2);
    textStyle(NORMAL);
  }
}

// 球の移動
function moveBall() {
  // 傾きに対する反応を強くする
  ball.vx += gravityX * 0.65;
  ball.vy += gravityY * 0.65;

  // 摩擦
  ball.vx *= 0.992;
  ball.vy *= 0.992;

  // 最高速度を制限
  ball.vx = constrain(ball.vx, -12, 12);
  ball.vy = constrain(ball.vy, -12, 12);

  ball.x += ball.vx;
  ball.y += ball.vy;

  // 画面端で反射
  if (ball.x < ball.radius) {
    ball.x = ball.radius;
    ball.vx = abs(ball.vx) * 0.6;
  }

  if (ball.x > width - ball.radius) {
    ball.x = width - ball.radius;
    ball.vx = -abs(ball.vx) * 0.6;
  }

  if (ball.y < ball.radius) {
    ball.y = ball.radius;
    ball.vy = abs(ball.vy) * 0.6;
  }

  if (ball.y > height - ball.radius) {
    ball.y = height - ball.radius;
    ball.vy = -abs(ball.vy) * 0.6;
  }
}

  if (ball.x > width - ball.radius) {
    ball.x = width - ball.radius;
    ball.vx = -abs(ball.vx) * 0.55;
  }

  if (ball.y < ball.radius) {
    ball.y = ball.radius;
    ball.vy = abs(ball.vy) * 0.55;
  }

  if (ball.y > height - ball.radius) {
    ball.y = height - ball.radius;
    ball.vy = -abs(ball.vy) * 0.55;
  }
}

// 衝突判定
function checkCollision() {
  for (let t of targets) {
    if (!t.active) continue;

    let half = cell * 0.46;

    let closestX = constrain(
      ball.x, t.x - half, t.x + half
    );

    let closestY = constrain(
      ball.y, t.y - half, t.y + half
    );

    let dx = ball.x - closestX;
    let dy = ball.y - closestY;
    let distance = sqrt(dx * dx + dy * dy);

    if (distance < ball.radius) {

      // 最後の赤い四角形
      if (t.red) {
        if (cleared === 63) {
          gameClear = true;
          playHitSound(true);
        }
        continue;
      }

      // 黒い四角形を消す
      t.active = false;
      cleared++;

      // 衝突音
      playHitSound(false);

      // 球を少し反発させる
      let angle = atan2(
        ball.y - t.y,
        ball.x - t.x
      );

      ball.x += cos(angle) * 3;
      ball.y += sin(angle) * 3;

      ball.vx += cos(angle) * 1.5;
      ball.vy += sin(angle) * 1.5;
    }
  }
}

// オーディオを有効にする
function unlockAudio() {
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }

  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

// 控えめな衝突音
function playHitSound(isRed) {
  if (!audioCtx || audioCtx.state !== "running") return;

  let osc = audioCtx.createOscillator();
  let gain = audioCtx.createGain();

  osc.type = "sine";

  // 黒は乾いた短い音、赤は少し低い音
  osc.frequency.setValueAtTime(
    isRed ? 165 : 260,
    audioCtx.currentTime
  );

  osc.frequency.exponentialRampToValueAtTime(
    isRed ? 110 : 180,
    audioCtx.currentTime + 0.07
  );

  gain.gain.setValueAtTime(
    isRed ? 0.10 : 0.055,
    audioCtx.currentTime
  );

  gain.gain.exponentialRampToValueAtTime(
    0.001,
    audioCtx.currentTime + 0.09
  );

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start();
  osc.stop(audioCtx.currentTime + 0.10);
}

// スマートフォンの傾き操作
function enableTilt() {
  unlockAudio();

  if (
    typeof DeviceOrientationEvent !== "undefined" &&
    typeof DeviceOrientationEvent.requestPermission === "function"
  ) {
    DeviceOrientationEvent.requestPermission()
      .then(response => {
        if (response === "granted") {
          window.addEventListener(
            "deviceorientation",
            handleOrientation
          );
          tiltEnabled = true;
        }
      })
      .catch(error => console.log(error));

  } else {
    window.addEventListener(
      "deviceorientation",
      handleOrientation
    );
    tiltEnabled = true;
  }
}

function handleOrientation(event) {
  if (event.gamma === null || event.beta === null) return;

  gravityX = constrain(event.gamma / 25, -1, 1);
  gravityY = constrain(event.beta / 25, -1, 1);
}

// PC用マウス操作
function mouseMoved() {
  if (!tiltEnabled) {
    gravityX = map(mouseX, 0, width, -1, 1);
    gravityY = map(mouseY, 0, height, -1, 1);
  }
}

function mousePressed() {
  unlockAudio();
}

// ダブルタップでリセット
function touchStarted() {
  unlockAudio();

  let now = millis();

  if (now - lastTap < 350) {
    resetGame();
  }

  lastTap = now;
  return false;
}

function doubleClicked() {
  resetGame();
  return false;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  resetGame();
}
