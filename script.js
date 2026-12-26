const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;

let lastTime = 0;
let elapsed = 0;

// Level definitions (Level 1 & Level 2)
const levels = {
  1: {
    id: 1,
    name: "The First Balance",
    crystalStart: { x: GAME_WIDTH / 2 - 40, y: 265 },
    activeBeam: 1,
    platforms: [
      { x1: 120, y1: 165, x2: 260, y2: 165, thickness: 14, dryTime: 999, remaining: 999, state: "wet", permanent: true },
      { x1: 260, y1: 165, x2: 680, y2: 245, thickness: 14, dryTime: 28, remaining: 28, state: "wet" },
      { x1: 680, y1: 245, x2: 810, y2: 245, thickness: 14, dryTime: 30, remaining: 30, state: "wet" },
      { x1: 700, y1: 270, x2: 240, y2: 350, thickness: 14, dryTime: 26, remaining: 26, state: "wet" },
      { x1: 130, y1: 350, x2: 240, y2: 350, thickness: 14, dryTime: 28, remaining: 28, state: "wet" },
      { x1: 240, y1: 375, x2: 640, y2: 455, thickness: 14, dryTime: 32, remaining: 32, state: "wet" },
      { x1: 640, y1: 455, x2: 820, y2: 455, thickness: 16, dryTime: 999, remaining: 999, state: "wet", permanent: true },
    ],
    checkpoints: [
      { id: 1, x: 745, y: 225, radius: 18, reached: false },
      { id: 2, x: 185, y: 330, radius: 18, reached: false },
    ],
    destination: { x: 740, y: 432, radius: 24, reached: false },
  },
  2: {
    id: 2,
    name: "Drying Plaster",
    crystalStart: { x: 155, y: 120 },
    activeBeam: 0,
    platforms: [
      { x1: 90, y1: 145, x2: 210, y2: 145, thickness: 14, dryTime: 999, remaining: 999, state: "wet", permanent: true },
      { x1: 210, y1: 145, x2: 760, y2: 205, thickness: 14, dryTime: 16, remaining: 16, state: "wet" },
      { x1: 760, y1: 205, x2: 870, y2: 205, thickness: 14, dryTime: 18, remaining: 18, state: "wet" },
      { x1: 780, y1: 230, x2: 180, y2: 295, thickness: 14, dryTime: 15, remaining: 15, state: "wet" },
      { x1: 90, y1: 295, x2: 180, y2: 295, thickness: 14, dryTime: 17, remaining: 17, state: "wet" },
      { x1: 180, y1: 320, x2: 750, y2: 390, thickness: 14, dryTime: 16, remaining: 16, state: "wet" },
      { x1: 750, y1: 390, x2: 860, y2: 390, thickness: 14, dryTime: 18, remaining: 18, state: "wet" },
      { x1: 750, y1: 415, x2: 320, y2: 468, thickness: 14, dryTime: 18, remaining: 18, state: "wet" },
      { x1: 160, y1: 468, x2: 320, y2: 468, thickness: 16, dryTime: 999, remaining: 999, state: "wet", permanent: true },
    ],
    checkpoints: [
      { id: 1, x: 815, y: 185, radius: 18, reached: false },
      { id: 2, x: 135, y: 275, radius: 18, reached: false },
      { id: 3, x: 805, y: 370, radius: 18, reached: false },
    ],
    destination: { x: 230, y: 445, radius: 24, reached: false },
  },
};

// Active level state
const currentLevel = {
  id: 1,
  name: "The First Balance",
  completed: false,
  score: 0,
  timer: 0,
  stability: 100,
};

// Crystal payload: position, movement, physics, and collision variables
const crystal = {
  x: GAME_WIDTH / 2 - 40,
  y: 265,
  vx: 0,
  vy: 0,
  radius: 16,
  gravity: 680,
  friction: 0.985,
  airDrag: 0.996,
  restitution: 0.25,
  angle: 0,
  pulsePhase: 0,
  isColliding: false,
  onBeam: false,
};

// Multiple interconnected balancing beams with independent angle & stability
const beams = [
  { id: 1, name: "West", x: 250, y: 235, length: 240, thickness: 12, angle: 0, targetAngle: 0, maxAngle: 0.55, angularSpeed: 1.8, mouseActive: false, stability: 100 },
  { id: 2, name: "Center", x: 480, y: 295, length: 260, thickness: 12, angle: 0, targetAngle: 0, maxAngle: 0.55, angularSpeed: 1.8, mouseActive: false, stability: 100 },
  { id: 3, name: "East", x: 710, y: 355, length: 240, thickness: 12, angle: 0, targetAngle: 0, maxAngle: 0.55, angularSpeed: 1.8, mouseActive: false, stability: 100 },
];
let activeBeamIndex = 1;

// Plaster-mosaic inclinometer nodes around the dome
const nodes = [
  { id: 1, name: "West Pier", x: 96, y: 310, radius: 22, tilt: 0.28, balanced: false },
  { id: 2, name: "NW Rib", x: 255, y: 155, radius: 22, tilt: -0.22, balanced: false },
  { id: 3, name: "Crown", x: GAME_WIDTH / 2, y: 108, radius: 24, tilt: 0.02, balanced: true },
  { id: 4, name: "NE Rib", x: 705, y: 155, radius: 22, tilt: 0.31, balanced: false },
  { id: 5, name: "East Pier", x: 864, y: 310, radius: 22, tilt: -0.04, balanced: true },
];
let selectedNodeIndex = 2;
const BALANCE_THRESHOLD = 0.08;

// Rapid inclinometer repositioning challenge state
const repositionChallenge = {
  active: false,
  nodeIndex: 0,
  timeLeft: 0,
  maxTime: 6.5,
  cooldown: 4.0,
  streak: 0,
  feedbackText: "",
  feedbackTimer: 0,
};

// Player control state & indicator variables
const controls = {
  left: false,
  right: false,
  up: false,
  down: false,
  tiltAngle: 0,
  maxTilt: 0.55,
};

// Connected steep switchback stone platforms with drying lime plaster timers
let switchbackPlatforms = levels[1].platforms.map((p) => ({ ...p }));

// Checkpoints along the switchback path
let checkpoints = levels[1].checkpoints.map((cp) => ({ ...cp }));

// Destination indicator at the end of the switchback path
let destination = { ...levels[1].destination };

// Ground floor collider
const platformColliders = [
  { x: 0, y: 500, w: GAME_WIDTH, h: 40 },
];

window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") controls.left = true;
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") controls.right = true;
  if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") controls.up = true;
  if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") controls.down = true;

  // Node selection with number keys 1-5 or Q/E
  if (e.key >= "1" && e.key <= "5") {
    selectedNodeIndex = Number(e.key) - 1;
  } else if (e.key === "q" || e.key === "Q") {
    selectedNodeIndex = (selectedNodeIndex - 1 + nodes.length) % nodes.length;
  } else if (e.key === "e" || e.key === "E") {
    selectedNodeIndex = (selectedNodeIndex + 1) % nodes.length;
  } else if (e.key === "Tab") {
    e.preventDefault();
    activeBeamIndex = (activeBeamIndex + 1) % beams.length;
  } else if (e.key === "r" || e.key === "R") {
    loadLevel(currentLevel.id);
  } else if ((e.key === "n" || e.key === "N") && currentLevel.completed && levels[currentLevel.id + 1]) {
    loadLevel(currentLevel.id + 1);
  }
});

function loadLevel(levelId) {
  const lvl = levels[levelId] || levels[1];
  currentLevel.id = lvl.id;
  currentLevel.name = lvl.name;
  currentLevel.completed = false;
  currentLevel.score = 0;
  currentLevel.timer = 0;
  currentLevel.stability = 100;

  crystal.x = lvl.crystalStart.x;
  crystal.y = lvl.crystalStart.y;
  crystal.vx = 0;
  crystal.vy = 0;

  beams.forEach((b) => {
    b.angle = 0;
    b.targetAngle = 0;
    b.mouseActive = false;
    b.stability = 100;
  });
  activeBeamIndex = lvl.activeBeam;

  switchbackPlatforms = lvl.platforms.map((p) => ({ ...p }));
  checkpoints = lvl.checkpoints.map((cp) => ({ ...cp }));
  destination = { ...lvl.destination };

  repositionChallenge.active = false;
  repositionChallenge.cooldown = 3.5;
  repositionChallenge.streak = 0;
  repositionChallenge.feedbackText = "";
  repositionChallenge.feedbackTimer = 0;
}

window.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") controls.left = false;
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") controls.right = false;
  if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") controls.up = false;
  if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") controls.down = false;
});

function updateMouseBeamAngle(e) {
  const activeBeam = beams[activeBeamIndex];
  const rect = canvas.getBoundingClientRect();
  const scaleX = GAME_WIDTH / rect.width;
  const mx = (e.clientX - rect.left) * scaleX;
  const normalized = Math.max(-1, Math.min(1, (mx - activeBeam.x) / (GAME_WIDTH * 0.35)));
  activeBeam.targetAngle = normalized * activeBeam.maxAngle;
  activeBeam.mouseActive = true;
}

canvas.addEventListener("mousemove", updateMouseBeamAngle);
canvas.addEventListener("mousedown", (e) => {
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (GAME_WIDTH / rect.width);
  const my = (e.clientY - rect.top) * (GAME_HEIGHT / rect.height);

  // Check if a plaster-mosaic node was clicked
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    const dx = mx - n.x;
    const dy = my - n.y;
    if (dx * dx + dy * dy <= (n.radius + 8) * (n.radius + 8)) {
      selectedNodeIndex = i;
      return;
    }
  }

  // Check if a balance beam pivot was clicked to switch beams
  for (let i = 0; i < beams.length; i++) {
    const b = beams[i];
    const dx = mx - b.x;
    const dy = my - b.y;
    if (dx * dx + dy * dy <= 34 * 34) {
      activeBeamIndex = i;
      return;
    }
  }

  updateMouseBeamAngle(e);
});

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

  // Connected steep switchback stone platforms
  switchbackPlatforms.forEach((seg) => {
    const dx = seg.x2 - seg.x1;
    const dy = seg.y2 - seg.y1;
    const len = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);

    ctx.save();
    ctx.translate(seg.x1, seg.y1);
    ctx.rotate(angle);

    // Stone body colored by lime plaster state
    if (seg.state === "hardened") {
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = "#3b322b";
    } else if (seg.state === "partial") {
      ctx.fillStyle = "#a67649";
    } else {
      ctx.fillStyle = "#7a6855";
    }
    ctx.fillRect(0, 0, len, seg.thickness);

    // Top travertine / warning highlight
    if (seg.state === "partial") {
      const flash = 0.55 + Math.sin(elapsed * 8) * 0.45;
      ctx.fillStyle = `rgba(255, 180, 70, ${flash})`;
    } else if (seg.state === "hardened") {
      ctx.fillStyle = "#5c4d42";
    } else {
      ctx.fillStyle = "#a6927b";
    }
    ctx.fillRect(0, 0, len, 3.5);

    // Bottom shadow
    ctx.fillStyle = "#4c3e31";
    ctx.fillRect(0, seg.thickness - 3.5, len, 3.5);

    // Ashlar block joints
    ctx.strokeStyle = "#4c3e31";
    ctx.lineWidth = 1.5;
    for (let bx = 36; bx < len; bx += 36) {
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx, seg.thickness);
      ctx.stroke();
    }

    ctx.restore();

    // Countdown timer & warning badge for drying platforms
    if (!seg.permanent) {
      const midX = (seg.x1 + seg.x2) / 2;
      const midY = (seg.y1 + seg.y2) / 2 - 8;
      ctx.save();
      ctx.font = "bold 10px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      if (seg.state === "hardened") {
        ctx.fillStyle = "#ff7b6b";
        ctx.fillText("HARDENED", midX, midY);
      } else if (seg.state === "partial") {
        ctx.fillStyle = "#ffd166";
        ctx.fillText(`DRYING ${seg.remaining.toFixed(1)}s!`, midX, midY);
      } else {
        ctx.fillStyle = "#d8cbb8";
        ctx.fillText(`${seg.remaining.toFixed(0)}s`, midX, midY);
      }
      ctx.restore();
    }
  });
}

function drawCheckpointsAndDestination() {
  // Checkpoints
  checkpoints.forEach((cp) => {
    ctx.save();
    ctx.translate(cp.x, cp.y);

    // Pedestal
    ctx.fillStyle = "#5c4938";
    ctx.fillRect(-10, 6, 20, 14);

    // Glowing checkpoint orb
    ctx.fillStyle = cp.reached ? "#5ce6a0" : "#e6c15a";
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = cp.reached ? "#b8ffd9" : "#fff2cc";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 13 + Math.sin(elapsed * 3) * 2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = "bold 9px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = cp.reached ? "#5ce6a0" : "#e6c15a";
    ctx.fillText(cp.reached ? `CP ${cp.id} OK` : `CP ${cp.id}`, 0, -18);

    ctx.restore();
  });

  // Destination altar & beacon
  ctx.save();
  ctx.translate(destination.x, destination.y);

  const pulse = 0.85 + Math.sin(elapsed * 3.5) * 0.15;
  const destGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, destination.radius * 1.8 * pulse);
  destGrad.addColorStop(0, destination.reached ? "rgba(92, 230, 160, 0.75)" : "rgba(230, 193, 90, 0.65)");
  destGrad.addColorStop(1, "rgba(230, 193, 90, 0)");
  ctx.fillStyle = destGrad;
  ctx.beginPath();
  ctx.arc(0, 0, destination.radius * 1.8 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Golden mosaic arch
  ctx.strokeStyle = destination.reached ? "#5ce6a0" : "#d4af37";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 4, 18, Math.PI, 0);
  ctx.lineTo(18, 22);
  ctx.lineTo(-18, 22);
  ctx.closePath();
  ctx.stroke();

  ctx.font = "bold 10px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = destination.reached ? "#5ce6a0" : "#f3e3b3";
  ctx.fillText(destination.reached ? "ARRIVED!" : "DESTINATION", 0, -22);

  ctx.restore();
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

function drawInclinometerNodes() {
  nodes.forEach((node, idx) => {
    const isSelected = idx === selectedNodeIndex;
    const isBalanced = Math.abs(node.tilt) <= BALANCE_THRESHOLD;
    node.balanced = isBalanced;

    ctx.save();
    ctx.translate(node.x, node.y);

    // Selection halo
    if (isSelected) {
      ctx.strokeStyle = "#4fd3ff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, node.radius + 7, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Rapid repositioning warning ring
    if (repositionChallenge.active && repositionChallenge.nodeIndex === idx) {
      const warnPulse = 0.4 + Math.abs(Math.sin(elapsed * 9)) * 0.6;
      ctx.strokeStyle = `rgba(255, 110, 80, ${warnPulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, node.radius + 11, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = "bold 10px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffd166";
      ctx.fillText(`ADJUST ${repositionChallenge.timeLeft.toFixed(1)}s!`, 0, -node.radius - 12);
    }

    // Plaster-mosaic outer ring
    ctx.fillStyle = "#d9c6a5";
    ctx.beginPath();
    ctx.arc(0, 0, node.radius + 2, 0, Math.PI * 2);
    ctx.fill();

    // Mosaic tesserae border
    const tileCount = 12;
    for (let t = 0; t < tileCount; t++) {
      const a = (t / tileCount) * Math.PI * 2;
      const tx = Math.cos(a) * (node.radius - 2);
      const ty = Math.sin(a) * (node.radius - 2);
      ctx.fillStyle = t % 2 === 0 ? "#d4af37" : "#234b7a";
      ctx.fillRect(tx - 2.5, ty - 2.5, 5, 5);
    }

    // Inner status dial
    ctx.fillStyle = isBalanced ? "#1e3a2f" : "#3d1e1a";
    ctx.beginPath();
    ctx.arc(0, 0, node.radius - 6, 0, Math.PI * 2);
    ctx.fill();

    // Tilting needle
    ctx.save();
    ctx.rotate(node.tilt);
    ctx.strokeStyle = isBalanced ? "#5ce6a0" : "#ff7b6b";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-(node.radius - 9), 0);
    ctx.lineTo(node.radius - 9, 0);
    ctx.stroke();
    ctx.restore();

    // Center pin
    ctx.fillStyle = "#f3e3b3";
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();

    // Status label below node
    ctx.font = "bold 10px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = isBalanced ? "#5ce6a0" : "#ff8a7a";
    ctx.fillText(
      `${node.id}: ${isBalanced ? "BALANCED" : "UNSTABLE"}`,
      0,
      node.radius + 18
    );

    ctx.restore();
  });
}

function drawBalanceBeam() {
  beams.forEach((b, idx) => {
    const isActive = idx === activeBeamIndex;

    ctx.save();
    ctx.translate(b.x, b.y);

    // Subtle brass degree arc behind pivot
    ctx.strokeStyle = isActive ? "rgba(79, 211, 255, 0.55)" : "rgba(201, 155, 102, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 44, -Math.PI + 0.3, -0.3);
    ctx.stroke();

    // Fulcrum / stone-and-brass pedestal
    ctx.fillStyle = "#5c4938";
    ctx.beginPath();
    ctx.moveTo(-16, 32);
    ctx.lineTo(16, 32);
    ctx.lineTo(6, 4);
    ctx.lineTo(-6, 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = isActive ? "#4fd3ff" : "#c99b66";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Rotated beam
    ctx.rotate(b.angle);
    const halfLen = b.length / 2;
    const halfThick = b.thickness / 2;

    const beamGrad = ctx.createLinearGradient(0, -halfThick, 0, halfThick);
    beamGrad.addColorStop(0, "#b88454");
    beamGrad.addColorStop(0.5, "#8b5e34");
    beamGrad.addColorStop(1, "#573920");
    ctx.fillStyle = beamGrad;
    ctx.fillRect(-halfLen, -halfThick, b.length, b.thickness);

    ctx.strokeStyle = isActive ? "#4fd3ff" : "#e6c15a";
    ctx.lineWidth = isActive ? 2 : 1.3;
    ctx.strokeRect(-halfLen, -halfThick, b.length, b.thickness);

    // Brass end caps
    ctx.fillStyle = "#c99b66";
    ctx.fillRect(-halfLen - 4, -halfThick - 2, 10, b.thickness + 4);
    ctx.fillRect(halfLen - 6, -halfThick - 2, 10, b.thickness + 4);

    // Center brass pivot ring
    ctx.fillStyle = isActive ? "#4fd3ff" : "#e6c15a";
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#3a2818";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();

    // Independent beam label & stability
    ctx.save();
    ctx.font = "bold 9px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = isActive ? "#4fd3ff" : "#b8ab9c";
    ctx.fillText(`B${b.id} (${Math.round(b.stability)}%)`, b.x, b.y + 44);
    ctx.restore();
  });
}

function drawCrystal() {
  const pulse = 0.85 + Math.sin(crystal.pulsePhase) * 0.15;
  const glowRadius = crystal.radius * 2.6 * pulse;

  ctx.save();
  ctx.translate(crystal.x, crystal.y);

  // Outer radial glow
  const glowGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, glowRadius);
  glowGrad.addColorStop(0, "rgba(120, 235, 255, 0.75)");
  glowGrad.addColorStop(0.45, "rgba(64, 180, 255, 0.28)");
  glowGrad.addColorStop(1, "rgba(64, 180, 255, 0)");
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(crystal.angle);

  // Main faceted crystal body
  ctx.beginPath();
  ctx.moveTo(0, -crystal.radius * 1.25);
  ctx.lineTo(crystal.radius * 0.85, -crystal.radius * 0.25);
  ctx.lineTo(crystal.radius * 0.65, crystal.radius * 0.85);
  ctx.lineTo(0, crystal.radius * 1.2);
  ctx.lineTo(-crystal.radius * 0.65, crystal.radius * 0.85);
  ctx.lineTo(-crystal.radius * 0.85, -crystal.radius * 0.25);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(-12, -18, 14, 18);
  bodyGrad.addColorStop(0, "#d8f9ff");
  bodyGrad.addColorStop(0.5, "#4fd3ff");
  bodyGrad.addColorStop(1, "#1e6fa8");
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  ctx.strokeStyle = crystal.isColliding ? "#ffd166" : "#b8f4ff";
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Inner facet highlights
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  ctx.beginPath();
  ctx.moveTo(0, -crystal.radius * 1.25);
  ctx.lineTo(crystal.radius * 0.35, -crystal.radius * 0.2);
  ctx.lineTo(0, crystal.radius * 0.45);
  ctx.lineTo(-crystal.radius * 0.35, -crystal.radius * 0.2);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawLevelHUD() {
  const activeBeam = beams[activeBeamIndex];
  const beamDeg = ((activeBeam.angle * 180) / Math.PI).toFixed(1);
  const balancedNodes = nodes.filter((n) => n.balanced).length;
  const reachedCheckpoints = checkpoints.filter((cp) => cp.reached).length;
  const mins = String(Math.floor(currentLevel.timer / 60)).padStart(2, "0");
  const secs = (currentLevel.timer % 60).toFixed(1).padStart(4, "0");

  ctx.save();

  // Top-left Level & Tutorial panel
  ctx.fillStyle = "rgba(25, 19, 15, 0.82)";
  ctx.fillRect(16, 14, 330, 74);
  ctx.strokeStyle = "#c99b66";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(16, 14, 330, 74);

  ctx.fillStyle = "#f3e3b3";
  ctx.font = "bold 14px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`Level ${currentLevel.id}: ${currentLevel.name}`, 28, 35);

  ctx.fillStyle = "#d8cbb8";
  ctx.font = "11px system-ui, -apple-system, sans-serif";
  ctx.fillText("Tilt: A/D, Arrows, Mouse • Tab: Switch Beam • R: Reset", 28, 54);
  ctx.fillStyle = "#8fd8ff";
  ctx.fillText(
    `Nodes: ${balancedNodes}/${nodes.length} Balanced  •  Checkpoints: ${reachedCheckpoints}/${checkpoints.length}`,
    28,
    73
  );

  // Top-right Telemetry HUD (Stability, Beam Angle, Score, Timer)
  ctx.fillStyle = "rgba(25, 19, 15, 0.82)";
  ctx.fillRect(GAME_WIDTH - 276, 14, 260, 74);
  ctx.strokeStyle = "#c99b66";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(GAME_WIDTH - 276, 14, 260, 74);

  const rx = GAME_WIDTH - 264;
  ctx.fillStyle = "#f3e3b3";
  ctx.font = "bold 12px system-ui, -apple-system, sans-serif";
  ctx.fillText(`Score: ${currentLevel.score}`, rx, 34);
  ctx.fillText(`Time: ${mins}:${secs}`, rx + 125, 34);

  ctx.fillStyle = "#d8cbb8";
  ctx.font = "11px system-ui, -apple-system, sans-serif";
  ctx.fillText(`Beam Angle: ${Number(beamDeg) >= 0 ? "+" : ""}${beamDeg}°`, rx, 54);

  // Crystal Stability bar
  const stab = Math.round(currentLevel.stability);
  const stabColor = stab >= 70 ? "#5ce6a0" : stab >= 40 ? "#e6c15a" : "#ff7b6b";
  ctx.fillStyle = stabColor;
  ctx.fillText(`Stability: ${stab}%`, rx, 73);

  ctx.fillStyle = "#3a2d22";
  ctx.fillRect(rx + 88, 64, 146, 9);
  ctx.fillStyle = stabColor;
  ctx.fillRect(rx + 88, 64, (146 * stab) / 100, 9);

  // Rapid repositioning challenge warning & reward banner
  if (repositionChallenge.active) {
    const targetNode = nodes[repositionChallenge.nodeIndex];
    ctx.fillStyle = "rgba(65, 22, 18, 0.88)";
    ctx.fillRect(GAME_WIDTH / 2 - 155, 14, 310, 28);
    ctx.strokeStyle = "#ff7b6b";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(GAME_WIDTH / 2 - 155, 14, 310, 28);

    ctx.fillStyle = "#ffd166";
    ctx.font = "bold 12px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      `REPOSITION NODE ${targetNode.id} (${targetNode.name}): ${repositionChallenge.timeLeft.toFixed(1)}s`,
      GAME_WIDTH / 2,
      32
    );
  } else if (repositionChallenge.feedbackTimer > 0) {
    ctx.fillStyle = "rgba(20, 42, 32, 0.88)";
    ctx.fillRect(GAME_WIDTH / 2 - 140, 14, 280, 28);
    ctx.strokeStyle = "#5ce6a0";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(GAME_WIDTH / 2 - 140, 14, 280, 28);

    ctx.fillStyle = "#5ce6a0";
    ctx.font = "bold 12px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(repositionChallenge.feedbackText, GAME_WIDTH / 2, 32);
  }

  // Level complete message banner
  if (currentLevel.completed) {
    ctx.fillStyle = "rgba(20, 38, 28, 0.92)";
    ctx.fillRect(GAME_WIDTH / 2 - 210, 18, 420, 62);
    ctx.strokeStyle = "#5ce6a0";
    ctx.lineWidth = 2;
    ctx.strokeRect(GAME_WIDTH / 2 - 210, 18, 420, 62);

    ctx.fillStyle = "#5ce6a0";
    ctx.font = "bold 16px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`Level ${currentLevel.id} Complete!`, GAME_WIDTH / 2, 42);

    ctx.fillStyle = "#d8f9ff";
    ctx.font = "12px system-ui, -apple-system, sans-serif";
    const nextHint = levels[currentLevel.id + 1] ? "Press N for Level 2  •  R to Replay" : "All Levels Complete!  •  R to Replay";
    ctx.fillText(
      `Score: ${currentLevel.score}  •  Time: ${mins}:${secs}  •  ${nextHint}`,
      GAME_WIDTH / 2,
      64
    );
  }
  ctx.restore();
}

function drawControlIndicator() {
  const ix = 92;
  const iy = GAME_HEIGHT - 56;
  const radius = 32;

  ctx.save();
  ctx.translate(ix, iy);

  // Brass inclinometer dial housing
  ctx.fillStyle = "rgba(25, 19, 15, 0.82)";
  ctx.beginPath();
  ctx.arc(0, 0, radius + 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#c99b66";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Tilting horizon bar
  ctx.save();
  ctx.rotate(controls.tiltAngle);
  ctx.strokeStyle = "#e6c15a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(22, 0);
  ctx.stroke();

  ctx.fillStyle = "#4fd3ff";
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Active directional input indicators
  const dirs = [
    { active: controls.up, x: 0, y: -radius + 7 },
    { active: controls.down, x: 0, y: radius - 7 },
    { active: controls.left, x: -radius + 7, y: 0 },
    { active: controls.right, x: radius - 7, y: 0 },
  ];
  dirs.forEach((d) => {
    ctx.fillStyle = d.active ? "#4fd3ff" : "rgba(201, 155, 102, 0.35)";
    ctx.beginPath();
    ctx.arc(d.x, d.y, 3, 0, Math.PI * 2);
    ctx.fill();
  });

  // Label
  ctx.fillStyle = "#d8cbb8";
  ctx.font = "11px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("WASD / Arrows", radius + 12, -4);
  ctx.fillStyle = crystal.isColliding ? "#ffd166" : "#8fd8ff";
  ctx.fillText(crystal.isColliding ? "Contact" : "Crystal Active", radius + 12, 12);

  ctx.restore();
}

function update(dt) {
  elapsed += dt;
  crystal.pulsePhase += dt * 4;
  if (!currentLevel.completed) {
    currentLevel.timer += dt;
    // Update drying lime plaster countdowns
    switchbackPlatforms.forEach((seg) => {
      if (seg.permanent) return;
      seg.remaining = Math.max(0, seg.remaining - dt);
      if (seg.remaining <= 0) {
        seg.state = "hardened";
      } else if (seg.remaining <= seg.dryTime * 0.45) {
        seg.state = "partial";
      } else {
        seg.state = "wet";
      }
    });

    // Update rapid inclinometer repositioning challenge
    if (repositionChallenge.feedbackTimer > 0) {
      repositionChallenge.feedbackTimer = Math.max(0, repositionChallenge.feedbackTimer - dt);
    }
    if (repositionChallenge.active) {
      repositionChallenge.timeLeft -= dt;
      const targetNode = nodes[repositionChallenge.nodeIndex];
      if (Math.abs(targetNode.tilt) <= BALANCE_THRESHOLD) {
        const bonus = 150 + Math.round(repositionChallenge.timeLeft * 25) + repositionChallenge.streak * 30;
        currentLevel.score += bonus;
        repositionChallenge.streak += 1;
        repositionChallenge.active = false;
        repositionChallenge.cooldown = 6.5;
        repositionChallenge.feedbackText = `QUICK BALANCE! +${bonus} (x${repositionChallenge.streak})`;
        repositionChallenge.feedbackTimer = 2.2;
      } else if (repositionChallenge.timeLeft <= 0) {
        repositionChallenge.active = false;
        repositionChallenge.streak = 0;
        repositionChallenge.cooldown = 5.5;
        repositionChallenge.feedbackText = "ADJUSTMENT MISSED!";
        repositionChallenge.feedbackTimer = 1.8;
      }
    } else {
      repositionChallenge.cooldown -= dt;
      if (repositionChallenge.cooldown <= 0) {
        const idx = Math.floor(Math.random() * nodes.length);
        const dir = Math.random() < 0.5 ? -1 : 1;
        nodes[idx].tilt = dir * (0.26 + Math.random() * 0.16);
        nodes[idx].balanced = false;
        repositionChallenge.nodeIndex = idx;
        repositionChallenge.timeLeft = repositionChallenge.maxTime;
        repositionChallenge.active = true;
      }
    }
  }

  // Update crystal stability based on speed and active beam tilt
  const activeBeam = beams[activeBeamIndex];
  const speed = Math.hypot(crystal.vx, crystal.vy);
  const targetStability = Math.max(0, Math.min(100, 100 - speed * 0.14 - Math.abs(activeBeam.angle) * 35));
  currentLevel.stability += (targetStability - currentLevel.stability) * Math.min(1, dt * 6);

  // Rotate active balance beam with A/D, ArrowLeft/ArrowRight, or mouse
  const keyRotate = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
  if (keyRotate !== 0) {
    activeBeam.mouseActive = false;
    activeBeam.angle += keyRotate * activeBeam.angularSpeed * dt;
    activeBeam.angle = Math.max(-activeBeam.maxAngle, Math.min(activeBeam.maxAngle, activeBeam.angle));
    activeBeam.targetAngle = activeBeam.angle;
  } else if (activeBeam.mouseActive) {
    activeBeam.angle += (activeBeam.targetAngle - activeBeam.angle) * Math.min(1, dt * 10);
  }

  // Update each beam's independent stability
  beams.forEach((b) => {
    const targetBStab = Math.max(0, Math.min(100, 100 - Math.abs(b.angle) * 85));
    b.stability += (targetBStab - b.stability) * Math.min(1, dt * 6);
  });

  // Apply gravity & air drag
  crystal.vy += crystal.gravity * dt;
  crystal.vx *= crystal.airDrag;
  crystal.vy *= crystal.airDrag;

  crystal.x += crystal.vx * dt;
  crystal.y += crystal.vy * dt;

  // Sync HUD tilt indicator & crystal tilt with active balance beam
  controls.tiltAngle = activeBeam.angle;
  crystal.angle = activeBeam.angle * 0.6;

  // Adjust selected node tilt when active beam is rotated
  const selectedNode = nodes[selectedNodeIndex];
  if (selectedNode && (keyRotate !== 0 || activeBeam.mouseActive)) {
    selectedNode.tilt = activeBeam.angle;
  }

  // Safe canvas boundary collision
  crystal.isColliding = false;
  crystal.onBeam = false;
  const pad = crystal.radius;
  if (crystal.x < pad) {
    crystal.x = pad;
    crystal.vx = Math.abs(crystal.vx) * crystal.restitution;
    crystal.isColliding = true;
  } else if (crystal.x > GAME_WIDTH - pad) {
    crystal.x = GAME_WIDTH - pad;
    crystal.vx = -Math.abs(crystal.vx) * crystal.restitution;
    crystal.isColliding = true;
  }
  if (crystal.y < pad) {
    crystal.y = pad;
    crystal.vy = Math.abs(crystal.vy) * crystal.restitution;
    crystal.isColliding = true;
  } else if (crystal.y > GAME_HEIGHT - pad) {
    crystal.y = GAME_HEIGHT - pad;
    crystal.vy = -Math.abs(crystal.vy) * crystal.restitution;
    crystal.vx *= crystal.friction;
    crystal.isColliding = true;
  }

  // Stone platform collision
  for (const p of platformColliders) {
    const closestX = Math.max(p.x, Math.min(crystal.x, p.x + p.w));
    const closestY = Math.max(p.y, Math.min(crystal.y, p.y + p.h));
    const dx = crystal.x - closestX;
    const dy = crystal.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq < crystal.radius * crystal.radius) {
      crystal.isColliding = true;
      const dist = Math.sqrt(distSq) || 0.001;
      const overlap = crystal.radius - dist;
      const nx = dx / dist;
      const ny = dy / dist;
      crystal.x += nx * overlap;
      crystal.y += ny * overlap;

      const vn = crystal.vx * nx + crystal.vy * ny;
      if (vn < 0) {
        crystal.vx -= (1 + crystal.restitution) * vn * nx;
        crystal.vy -= (1 + crystal.restitution) * vn * ny;
      }
      crystal.vx *= crystal.friction;
    }
  }
  // Balance beams collision (crystal slides with gravity, acceleration, and friction)
  for (const b of beams) {
    const relX = crystal.x - b.x;
    const relY = crystal.y - b.y;
    const cosA = Math.cos(-b.angle);
    const sinA = Math.sin(-b.angle);
    const localX = relX * cosA - relY * sinA;
    const localY = relX * sinA + relY * cosA;
    const halfLen = b.length / 2;
    const halfThick = b.thickness / 2;

    if (
      localX >= -halfLen - crystal.radius &&
      localX <= halfLen + crystal.radius &&
      Math.abs(localY) < halfThick + crystal.radius
    ) {
      crystal.isColliding = true;
      crystal.onBeam = true;
      const sign = localY >= 0 ? 1 : -1;
      const pushedLocalY = sign * (halfThick + crystal.radius);
      const invCos = Math.cos(b.angle);
      const invSin = Math.sin(b.angle);
      crystal.x = b.x + (localX * invCos - pushedLocalY * invSin);
      crystal.y = b.y + (localX * invSin + pushedLocalY * invCos);

      // Project velocity onto beam tangent & normal
      const tx = invCos;
      const ty = invSin;
      const nx = -invSin * sign;
      const ny = invCos * sign;

      let vt = crystal.vx * tx + crystal.vy * ty;
      const vn = crystal.vx * nx + crystal.vy * ny;

      // Tangential acceleration from gravity along the tilted beam + friction
      vt += crystal.gravity * Math.sin(b.angle) * dt;
      vt *= crystal.friction;

      const newVn = vn < 0 ? -vn * crystal.restitution : vn;
      crystal.vx = vt * tx + newVn * nx;
      crystal.vy = vt * ty + newVn * ny;
    }
  }

  // Switchback stone platform collision (skip hardened/unavailable platforms)
  for (const seg of switchbackPlatforms) {
    if (seg.state === "hardened") continue;
    const dx = seg.x2 - seg.x1;
    const dy = seg.y2 - seg.y1;
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    const nx = -ty;
    const ny = tx;

    const relX = crystal.x - seg.x1;
    const relY = crystal.y - seg.y1;
    const projT = relX * tx + relY * ty;
    const projN = relX * nx + relY * ny;

    if (projT >= -crystal.radius && projT <= len + crystal.radius && projN >= -crystal.radius && projN <= seg.thickness + crystal.radius) {
      crystal.isColliding = true;
      const clampedT = Math.max(0, Math.min(len, projT));
      const sign = projN < seg.thickness / 2 ? -1 : 1;
      const targetN = sign < 0 ? -crystal.radius : seg.thickness + crystal.radius;

      crystal.x = seg.x1 + clampedT * tx + targetN * nx;
      crystal.y = seg.y1 + clampedT * ty + targetN * ny;

      let vt = crystal.vx * tx + crystal.vy * ty;
      const vn = crystal.vx * nx + crystal.vy * ny;
      vt += crystal.gravity * ty * dt;
      vt *= crystal.friction;

      const newVn = (sign < 0 && vn > 0) || (sign > 0 && vn < 0) ? -vn * crystal.restitution : vn;
      crystal.vx = vt * tx + newVn * nx;
      crystal.vy = vt * ty + newVn * ny;
    }
  }

  // Checkpoint & destination detection
  for (const cp of checkpoints) {
    const dx = crystal.x - cp.x;
    const dy = crystal.y - cp.y;
    if (!cp.reached && dx * dx + dy * dy <= (crystal.radius + cp.radius) * (crystal.radius + cp.radius)) {
      cp.reached = true;
      currentLevel.score += 100;
    }
  }

  const destDx = crystal.x - destination.x;
  const destDy = crystal.y - destination.y;
  if (!destination.reached && destDx * destDx + destDy * destDy <= (crystal.radius + destination.radius) * (crystal.radius + destination.radius)) {
    destination.reached = true;
    currentLevel.completed = true;
    currentLevel.score += 500;
  }
}

function render() {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  drawBackground();
  drawDomeArchitecture();
  drawFrescoWalls();
  drawMosaicDecorations();
  drawInclinometerNodes();
  drawStonePlatforms();
  drawCheckpointsAndDestination();
  drawScaffolding();
  drawBalanceBeam();
  drawAtmosphere();
  drawCrystal();
  drawControlIndicator();
  drawLevelHUD();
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
