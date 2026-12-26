const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;

let lastTime = 0;
let elapsed = 0;

// Precomputed dust motes for subtle oculus sunbeam atmosphere
const dustMotes = Array.from({ length: 28 }, (_, i) => ({
  x: 340 + ((i * 73) % 280),
  y: 70 + ((i * 137) % 380),
  r: 1 + (i % 3) * 0.6,
  speed: 8 + (i % 5) * 3,
  phase: i * 0.7,
}));

function drawBackground() {
  // Warm interior limestone & sunlit vault gradient
  const bgGrad = ctx.createRadialGradient(
    GAME_WIDTH / 2,
    60,
    30,
    GAME_WIDTH / 2,
    280,
    620
  );
  bgGrad.addColorStop(0, "#4a3b2c");
  bgGrad.addColorStop(0.45, "#2f241c");
  bgGrad.addColorStop(1, "#19130f");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // Distant Renaissance arcade / clerestory windows in the background
  ctx.save();
  ctx.fillStyle = "#221a14";
  ctx.fillRect(140, 210, 680, 290);

  for (let i = 0; i < 5; i++) {
    const wx = 195 + i * 135;
    const wy = 245;
    // Arched window recess
    ctx.fillStyle = "#3a2e23";
    ctx.beginPath();
    ctx.arc(wx, wy, 28, Math.PI, 0);
    ctx.lineTo(wx + 28, wy + 75);
    ctx.lineTo(wx - 28, wy + 75);
    ctx.closePath();
    ctx.fill();

    // Warm sky glow inside window
    const winGrad = ctx.createLinearGradient(wx, wy - 28, wx, wy + 75);
    winGrad.addColorStop(0, "#d8b47c");
    winGrad.addColorStop(1, "#7b5e3b");
    ctx.fillStyle = winGrad;
    ctx.beginPath();
    ctx.arc(wx, wy, 21, Math.PI, 0);
    ctx.lineTo(wx + 21, wy + 68);
    ctx.lineTo(wx - 21, wy + 68);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawDomeArchitecture() {
  const cx = GAME_WIDTH / 2;
  const oculusY = 58;

  // Outer dome shell & coffered ribs
  ctx.save();
  ctx.strokeStyle = "#5c4938";
  ctx.lineWidth = 3;

  // Main dome arch silhouette
  ctx.beginPath();
  ctx.moveTo(60, 500);
  ctx.quadraticCurveTo(95, 115, cx, oculusY);
  ctx.quadraticCurveTo(865, 115, 900, 500);
  ctx.stroke();

  // Converging stone ribs from oculus
  const ribTargets = [110, 210, 330, 480, 630, 750, 850];
  ribTargets.forEach((tx, idx) => {
    const ctrlX = cx + (tx - cx) * 0.65;
    const ctrlY = 120 + Math.abs(tx - cx) * 0.12;
    ctx.strokeStyle = idx === 3 ? "#6e5843" : "#4b3b2d";
    ctx.lineWidth = idx === 3 ? 6 : 4;
    ctx.beginPath();
    ctx.moveTo(cx + (tx - cx) * 0.08, oculusY + 12);
    ctx.quadraticCurveTo(ctrlX, ctrlY, tx, 275);
    ctx.stroke();
  });

  // Oculus (skylight) at the crown of the dome
  const oculusGrad = ctx.createRadialGradient(cx, oculusY, 6, cx, oculusY, 62);
  oculusGrad.addColorStop(0, "#fff5d6");
  oculusGrad.addColorStop(0.5, "#e6c387");
  oculusGrad.addColorStop(1, "#6b5239");
  ctx.fillStyle = oculusGrad;
  ctx.beginPath();
  ctx.ellipse(cx, oculusY, 58, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#8c7154";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();
}

function drawFrescoWalls() {
  // Left and right grand frescoed piers
  const panels = [
    { x: 36, y: 210, w: 120, h: 290, side: "left" },
    { x: 804, y: 210, w: 120, h: 290, side: "right" },
  ];

  panels.forEach((p) => {
    // Stone frame
    ctx.fillStyle = "#4d3e31";
    ctx.fillRect(p.x - 6, p.y - 6, p.w + 12, p.h + 12);

    // Fresco plaster base (warm intonaco)
    const plasterGrad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    plasterGrad.addColorStop(0, "#c8a97e");
    plasterGrad.addColorStop(0.55, "#b38d62");
    plasterGrad.addColorStop(1, "#8d6a46");
    ctx.fillStyle = plasterGrad;
    ctx.fillRect(p.x, p.y, p.w, p.h);

    // Painted celestial lapis lazuli upper arch inside fresco
    ctx.fillStyle = "#26466d";
    ctx.beginPath();
    ctx.arc(p.x + p.w / 2, p.y + 62, 44, Math.PI, 0);
    ctx.lineTo(p.x + p.w / 2 + 44, p.y + 130);
    ctx.lineTo(p.x + p.w / 2 - 44, p.y + 130);
    ctx.closePath();
    ctx.fill();

    // Gold leaf stars on lapis fresco
    ctx.fillStyle = "#e6c15a";
    const stars = [
      [0, -20],
      [-18, -6],
      [18, -8],
      [-10, 14],
      [14, 16],
    ];
    stars.forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(p.x + p.w / 2 + sx, p.y + 58 + sy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Terracotta & ochre lower fresco drapery/motif
    ctx.fillStyle = "#9c4330";
    ctx.fillRect(p.x + 14, p.y + 142, p.w - 28, 92);

    // Unfinished plaster patch (shows active fresco work)
    ctx.fillStyle = "#d9c6a5";
    ctx.beginPath();
    ctx.moveTo(p.x + 18, p.y + 205);
    ctx.lineTo(p.x + p.w - 22, p.y + 195);
    ctx.lineTo(p.x + p.w - 16, p.y + 234);
    ctx.lineTo(p.x + 14, p.y + 234);
    ctx.closePath();
    ctx.fill();
  });

  // Central lower fresco wall dado
  ctx.fillStyle = "#3a2d22";
  ctx.fillRect(160, 415, 640, 85);
}

function drawMosaicBand(x, y, width, height, tileSize) {
  const palette = ["#d4af37", "#234b7a", "#9e3729", "#e8dcc4", "#3c6e57"];
  const cols = Math.floor(width / tileSize);
  const rows = Math.floor(height / tileSize);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const color = palette[(r * 3 + c) % palette.length];
      ctx.fillStyle = color;
      ctx.fillRect(
        x + c * tileSize + 1,
        y + r * tileSize + 1,
        tileSize - 2,
        tileSize - 2
      );
    }
  }
}

function drawMosaicDecorations() {
  // Upper cornice mosaic frieze
  drawMosaicBand(160, 196, 640, 14, 7);

  // Lower dado mosaic border
  drawMosaicBand(160, 405, 640, 12, 6);

  // Central mosaic rosette medallion
  const cx = GAME_WIDTH / 2;
  const cy = 152;
  const rings = [
    { r: 26, color: "#5c4938" },
    { r: 22, color: "#d4af37" },
    { r: 16, color: "#234b7a" },
    { r: 10, color: "#9e3729" },
    { r: 4, color: "#f3e3b3" },
  ];
  rings.forEach((ring) => {
    ctx.fillStyle = ring.color;
    ctx.beginPath();
    ctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawStoneBlockRow(x, y, width, height, blockW) {
  ctx.fillStyle = "#7a6855";
  ctx.fillRect(x, y, width, height);

  // Top highlight
  ctx.fillStyle = "#9c8872";
  ctx.fillRect(x, y, width, 4);

  // Bottom shadow
  ctx.fillStyle = "#4c3e31";
  ctx.fillRect(x, y + height - 4, width, 4);

  // Ashlar stone joints
  ctx.strokeStyle = "#4c3e31";
  ctx.lineWidth = 1.5;
  for (let bx = x + blockW; bx < x + width; bx += blockW) {
    ctx.beginPath();
    ctx.moveTo(bx, y);
    ctx.lineTo(bx, y + height);
    ctx.stroke();
  }
}

function drawStonePlatforms() {
  // Ground floor stone pavement
  drawStoneBlockRow(0, 500, GAME_WIDTH, 40, 48);

  // Elevated stone ledges / cornices
  drawStoneBlockRow(160, 390, 180, 16, 36);
  drawStoneBlockRow(620, 390, 180, 16, 36);
  drawStoneBlockRow(380, 330, 200, 18, 40);
}

function drawScaffolding() {
  const poleColor = "#7b5434";
  const plankColor = "#9e7047";
  const ropeColor = "#c8b28c";

  // Vertical timber poles
  const poles = [210, 340, 480, 620, 750];
  ctx.strokeStyle = poleColor;
  ctx.lineWidth = 6;
  poles.forEach((px) => {
    ctx.beginPath();
    ctx.moveTo(px, 145);
    ctx.lineTo(px, 500);
    ctx.stroke();
  });

  // Diagonal cross-bracing
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#664429";
  const braces = [
    [210, 260, 340, 360],
    [340, 260, 210, 360],
    [620, 260, 750, 360],
    [750, 260, 620, 360],
    [340, 180, 480, 260],
    [620, 180, 480, 260],
  ];
  braces.forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  });

  // Horizontal wooden plank walkways
  const walkways = [
    { x: 195, y: 260, w: 570 },
    { x: 325, y: 180, w: 310 },
    { x: 195, y: 360, w: 165 },
    { x: 600, y: 360, w: 165 },
  ];
  walkways.forEach((w) => {
    ctx.fillStyle = plankColor;
    ctx.fillRect(w.x, w.y, w.w, 8);
    ctx.fillStyle = "#573920";
    ctx.fillRect(w.x, w.y + 8, w.w, 3);
  });

  // Rope lashings at pole/plank intersections
  ctx.fillStyle = ropeColor;
  walkways.forEach((w) => {
    poles.forEach((px) => {
      if (px >= w.x && px <= w.x + w.w) {
        ctx.fillRect(px - 4, w.y - 2, 8, 5);
      }
    });
  });

  // Small pigment pots on the mid-scaffolding plank
  const pots = [
    { x: 255, color: "#234b7a" },
    { x: 272, color: "#9e3729" },
    { x: 289, color: "#d4af37" },
  ];
  pots.forEach((pot) => {
    ctx.fillStyle = pot.color;
    ctx.fillRect(pot.x, 250, 10, 10);
    ctx.strokeStyle = "#3a2818";
    ctx.lineWidth = 1;
    ctx.strokeRect(pot.x, 250, 10, 10);
  });
}

function drawAtmosphere() {
  // Subtle oculus light beam
  const beamGrad = ctx.createLinearGradient(GAME_WIDTH / 2, 60, GAME_WIDTH / 2, 480);
  beamGrad.addColorStop(0, "rgba(255, 240, 195, 0.14)");
  beamGrad.addColorStop(1, "rgba(255, 240, 195, 0)");

  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(GAME_WIDTH / 2 - 48, 66);
  ctx.lineTo(GAME_WIDTH / 2 + 48, 66);
  ctx.lineTo(GAME_WIDTH / 2 + 170, 500);
  ctx.lineTo(GAME_WIDTH / 2 - 170, 500);
  ctx.closePath();
  ctx.fill();

  // Floating dust motes in the sunbeam
  ctx.fillStyle = "rgba(255, 242, 204, 0.45)";
  dustMotes.forEach((m) => {
    const my = ((m.y + elapsed * m.speed) % 420) + 70;
    const mx = m.x + Math.sin(elapsed * 0.8 + m.phase) * 6;
    ctx.beginPath();
    ctx.arc(mx, my, m.r, 0, Math.PI * 2);
    ctx.fill();
  });
}

function update(dt) {
  elapsed += dt;
}

function render() {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  drawBackground();
  drawDomeArchitecture();
  drawFrescoWalls();
  drawMosaicDecorations();
  drawStonePlatforms();
  drawScaffolding();
  drawAtmosphere();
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
