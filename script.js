const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;

let lastTime = 0;
let elapsed = 0;

function update(dt) {
  elapsed += dt;
}

function render() {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // Background
  ctx.fillStyle = "#26211c";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // Subtle horizon / inclinometer reference line
  const centerX = GAME_WIDTH / 2;
  const centerY = GAME_HEIGHT / 2;
  const tiltAngle = Math.sin(elapsed * 1.2) * 0.08;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(tiltAngle);

  ctx.strokeStyle = "#c99b66";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-180, 0);
  ctx.lineTo(180, 0);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Title
  ctx.fillStyle = "#f4efe6";
  ctx.font = "600 28px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Fresco Inclinometer", centerX, 80);

  ctx.fillStyle = "#b8ab9c";
  ctx.font = "14px system-ui, -apple-system, sans-serif";
  ctx.fillText("960 × 540 HTML5 Canvas", centerX, 110);
}

function gameLoop(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000, 0.1);
  lastTime = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame((timestamp) => {
  lastTime = timestamp;
  gameLoop(timestamp);
});
