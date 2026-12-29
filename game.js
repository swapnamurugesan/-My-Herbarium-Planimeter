/**
 * Herbarium Planimeter — 2D Botanical Strategy Adventure
 * Animated Explorer (Walk, Run, Turn), Responsive Keyboard + Mouse/Touch Controls,
 * Animated Trail Effects, Patrolling Creatures, and 4 Interactive Biome Levels.
 */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// HUD & Overlay Elements
const hudTop = document.getElementById("hud-top");
const hudBottom = document.getElementById("hud-bottom");
const levelSubtitle = document.getElementById("level-subtitle");
const specimenCountEl = document.getElementById("specimen-count");
const lifelinesEl = document.getElementById("lifelines-display");
const inkBarEl = document.getElementById("ink-bar");
const territoryBarEl = document.getElementById("territory-bar");
const territoryPctEl = document.getElementById("territory-pct");
const areaReadoutEl = document.getElementById("area-readout");
const hintTextEl = document.getElementById("hint-text");

const overlayMenu = document.getElementById("overlay-menu");
const overlayComplete = document.getElementById("overlay-complete");
const levelGrid = document.getElementById("level-grid");
const completeTitle = document.getElementById("complete-title");
const completeStats = document.getElementById("complete-stats");

const btnStart = document.getElementById("btn-start-expedition");
const btnReset = document.getElementById("btn-reset");
const btnLevels = document.getElementById("btn-levels");
const btnAudio = document.getElementById("btn-audio");
const btnReplay = document.getElementById("btn-replay");
const btnWorldMap = document.getElementById("btn-world-map");
const btnNextLevel = document.getElementById("btn-next-level");

// Persistent Progress (localStorage)
const STORAGE_KEY = "herbarium_planimeter_progress";
let progress = { unlockedLevel: 0, completedLevels: [] };
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  if (saved && typeof saved.unlockedLevel === "number") {
    progress = saved;
  }
} catch {
  // Ignore storage errors
}

function saveProgress(completedIdx) {
  if (!progress.completedLevels.includes(completedIdx)) {
    progress.completedLevels.push(completedIdx);
  }
  progress.unlockedLevel = Math.max(progress.unlockedLevel, Math.min(LEVELS.length - 1, completedIdx + 1));
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage errors
  }
}

// Audio Engine (Web Audio API procedural chimes)
let audioEnabled = true;
let audioCtx = null;

function playChime(freq = 523.25, duration = 0.25, type = "sine", vol = 0.08) {
  if (!audioEnabled) return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch {
    // Ignore audio context restrictions
  }
}

// 4 Unique Biome Levels
const LEVELS = [
  {
    id: 0,
    name: "Sunlit Conservatory",
    biome: "Emerald Garden",
    hint: "Drag with Mouse OR move with WASD/Arrows (+Shift to Run) & press Space to survey!",
    palette: {
      bgTop: "#0e3b2e",
      bgMid: "#134e40",
      bgBottom: "#0a2922",
      foliageBack: "#114235",
      foliageMid: "#185947",
      grass: "#2a7b5e",
      accent: "#f4b942",
      particle: "rgba(255, 226, 138, 0.65)",
      leafColors: ["#4fd19b", "#80ed99", "#f4b942", "#ff8fa3"],
      trail: "#f4b942",
    },
    wind: { x: 4, y: 0 },
    inkMax: 100,
    targetTerritory: 20,
    specimens: [
      { x: 0.25, y: 0.38, name: "Solaris Fern", color: "#ffd166", petals: 7 },
      { x: 0.72, y: 0.34, name: "Marigold Orchid", color: "#ff758f", petals: 5 },
      { x: 0.32, y: 0.72, name: "Amber Lotus", color: "#f4b942", petals: 8 },
      { x: 0.68, y: 0.70, name: "Sunburst Moss", color: "#64dfdf", petals: 6 },
    ],
    hazards: [
      { x: 0.50, y: 0.52, r: 26, name: "Bramble Thorn" },
      { x: 0.16, y: 0.58, r: 22, name: "Bramble Thorn" },
    ],
    enemies: [
      { x1: 0.35, y1: 0.32, x2: 0.62, y2: 0.44, speed: 0.35, detectR: 54, bodyR: 13, color: "#ff6b6b", name: "Thorn Beetle" },
      { x1: 0.45, y1: 0.76, x2: 0.58, y2: 0.62, speed: 0.42, detectR: 50, bodyR: 12, color: "#ff8fa3", name: "Pollen Wasp" },
    ],
  },
  {
    id: 1,
    name: "Enchanted Elderwood",
    biome: "Magical Forest",
    hint: "Survey 30% of the Magical Forest! Watch out for orbiting Forest Wisps & figure-8 Shadow Sprites.",
    palette: {
      bgTop: "#0b2e36",
      bgMid: "#11464d",
      bgBottom: "#071f24",
      foliageBack: "#0d383d",
      foliageMid: "#144d52",
      grass: "#237a73",
      accent: "#5ce1e6",
      particle: "rgba(140, 255, 235, 0.6)",
      leafColors: ["#5ce1e6", "#80ffdb", "#c77dff", "#72efdd"],
      trail: "#5ce1e6",
    },
    wind: { x: 6, y: 2 },
    inkMax: 95,
    targetTerritory: 30,
    specimens: [
      { x: 0.22, y: 0.34, name: "Moonlight Orchid", color: "#80ffdb", petals: 6 },
      { x: 0.50, y: 0.26, name: "Starlight Fern", color: "#5ce1e6", petals: 8 },
      { x: 0.78, y: 0.48, name: "Crystal Dewdrop", color: "#c77dff", petals: 5 },
      { x: 0.30, y: 0.74, name: "Aether Lotus", color: "#72efdd", petals: 7 },
      { x: 0.68, y: 0.72, name: "Sylvan Bloom", color: "#ff9ebb", petals: 6 },
    ],
    hazards: [
      { x: 0.38, y: 0.52, r: 24, name: "Eldritch Thorn" },
      { x: 0.64, y: 0.34, r: 22, name: "Eldritch Thorn" },
    ],
    enemies: [
      { type: "guardian", pattern: "orbit", cx: 0.48, cy: 0.52, rx: 0.16, ry: 0.14, speed: 0.65, detectR: 44, warnR: 78, bodyR: 14, color: "#5ce1e6", name: "Elder Guardian" },
      { type: "guardian", pattern: "figure8", cx: 0.70, cy: 0.62, rx: 0.14, ry: 0.12, speed: 0.55, detectR: 42, warnR: 74, bodyR: 13, color: "#c77dff", name: "Moss Sentinel" },
    ],
    magicalKeys: [
      { x: 0.16, y: 0.24, color: "#ffd166" },
      { x: 0.84, y: 0.26, color: "#80ffdb" },
      { x: 0.52, y: 0.82, color: "#c77dff" },
    ],
    gate: { x: 0.50, y: 0.16 },
    magicalSeeds: [
      { x: 0.18, y: 0.62, color: "#80ffdb" },
      { x: 0.82, y: 0.64, color: "#ffd166" },
      { x: 0.50, y: 0.40, color: "#ff9ebb" },
    ],
    plantingSpots: [
      { x: 0.25, y: 0.84 },
      { x: 0.50, y: 0.86 },
      { x: 0.75, y: 0.84 },
    ],
  },
  {
    id: 2,
    name: "Bioluminescent Cavern",
    biome: "Teal & Violet Grotto",
    hint: "Activate Plant Switches 1 → 2 → 3 in order to unlock the Specimen Chamber! Avoid Guard Lanterns.",
    palette: {
      bgTop: "#0e2938",
      bgMid: "#13364a",
      bgBottom: "#081724",
      foliageBack: "#102e40",
      foliageMid: "#164259",
      grass: "#1f6173",
      accent: "#c77dff",
      particle: "rgba(180, 140, 255, 0.55)",
      leafColors: ["#c77dff", "#56cfe1", "#80ffdb", "#e0aaff"],
      trail: "#c77dff",
    },
    wind: { x: -6, y: 4 },
    inkMax: 85,
    targetTerritory: 40,
    specimens: [
      { x: 0.20, y: 0.30, name: "Lumina Cap", color: "#c77dff", petals: 6 },
      { x: 0.50, y: 0.25, name: "Azure Mycelium", color: "#56cfe1", petals: 7 },
      { x: 0.80, y: 0.36, name: "Violet Morel", color: "#e0aaff", petals: 5 },
      { x: 0.28, y: 0.72, name: "Glow Truffle", color: "#80ffdb", petals: 8 },
      { x: 0.72, y: 0.74, name: "Starlight Fungi", color: "#ff758f", petals: 6 },
    ],
    hazards: [
      { x: 0.38, y: 0.48, r: 24, name: "Obsidian Spike" },
      { x: 0.62, y: 0.50, r: 24, name: "Obsidian Spike" },
    ],
    enemies: [
      { x1: 0.22, y1: 0.52, x2: 0.78, y2: 0.52, speed: 0.32, detectR: 58, bodyR: 14, color: "#f72585", name: "Grotto Moth" },
      { x1: 0.44, y1: 0.34, x2: 0.56, y2: 0.72, speed: 0.45, detectR: 50, bodyR: 12, color: "#4cc9f0", name: "Spore Crawler" },
    ],
    rareSpecimens: [
      { x: 0.16, y: 0.22, name: "Moonpetal", color: "#80ffdb" },
      { x: 0.84, y: 0.24, name: "Void Orchid", color: "#c77dff" },
      { x: 0.18, y: 0.80, name: "Crystal Fern", color: "#56cfe1" },
      { x: 0.82, y: 0.78, name: "Starlight Lily", color: "#ffd166" },
    ],
    plantSwitches: [
      { x: 0.26, y: 0.42, order: 1, color: "#80ffdb" },
      { x: 0.50, y: 0.68, order: 2, color: "#56cfe1" },
      { x: 0.74, y: 0.42, order: 3, color: "#c77dff" },
    ],
    specimenChamber: { x: 0.50, y: 0.20 },
  },
  {
    id: 3,
    name: "Lost Botanical Kingdom",
    biome: "Ancient Royal Garden",
    hint: "Final Biome: Survey 70% of the Lost Botanical Kingdom across the Magical River!",
    palette: {
      bgTop: "#0c3336",
      bgMid: "#144d47",
      bgBottom: "#082422",
      foliageBack: "#0f3d38",
      foliageMid: "#185e54",
      grass: "#2b8a78",
      accent: "#ffd166",
      particle: "rgba(255, 224, 138, 0.7)",
      leafColors: ["#ffd166", "#ff758f", "#80ffdb", "#c77dff"],
      trail: "#ffd166",
    },
    wind: { x: 10, y: -3 },
    inkMax: 95,
    targetTerritory: 70,
    specimens: [
      { x: 0.18, y: 0.26, name: "Royal Lotus", color: "#ffd166", petals: 9 },
      { x: 0.50, y: 0.22, name: "Crown Orchid", color: "#ff758f", petals: 6 },
      { x: 0.82, y: 0.28, name: "Jade Fern", color: "#80ffdb", petals: 7 },
      { x: 0.22, y: 0.74, name: "Sunburst Rose", color: "#ff9ebb", petals: 8 },
      { x: 0.52, y: 0.78, name: "Aether Lily", color: "#c77dff", petals: 6 },
      { x: 0.80, y: 0.72, name: "Golden Peony", color: "#f4b942", petals: 9 },
    ],
    hazards: [
      { x: 0.35, y: 0.36, r: 22, name: "Ancient Briar" },
      { x: 0.65, y: 0.64, r: 22, name: "Ancient Briar" },
    ],
    enemies: [
      { type: "kingdom_guardian", pattern: "orbit", cx: 0.32, cy: 0.52, rx: 0.14, ry: 0.12, speed: 0.72, detectR: 48, warnR: 86, bodyR: 14, color: "#ffd166", name: "Kingdom Guardian" },
      { type: "kingdom_guardian", pattern: "figure8", cx: 0.68, cy: 0.48, rx: 0.15, ry: 0.13, speed: 0.62, detectR: 48, warnR: 86, bodyR: 14, color: "#80ffdb", name: "Royal Sentinel" },
    ],
    ancientRelics: [
      { x: 0.14, y: 0.18, name: "Sun Chalice", color: "#ffd166" },
      { x: 0.86, y: 0.18, name: "Jade Crown", color: "#80ffdb" },
      { x: 0.14, y: 0.82, name: "Flora Seal", color: "#ff9ebb" },
      { x: 0.86, y: 0.82, name: "Elder Scroll", color: "#c77dff" },
    ],
  },
];

// Game State
let currentLevelIdx = 0;
let isPlaying = false;
let isDrawing = false;
let ink = 100;
let lifelines = 3;
let invulnTimer = 0;
let trail = [];
let trailSparkles = [];
let ripples = [];
let particles = [];
let floatingLeaves = [];
let trees = [];
let grasses = [];
let bgFlowers = [];
let specimens = [];
let rareSpecimens = [];
let ancientRelics = [];
let plantSwitches = [];
let nextSwitchOrder = 1;
let specimenChamber = null;
let hazards = [];
let enemies = [];
let magicalKeys = [];
let forestGate = null;
let magicalSeeds = [];
let plantingSpots = [];
let seedsHeld = 0;
let restorationAlpha = 0;
let butterflies = [];
let level2VictoryTimer = -1;
let level3VictoryTimer = -1;
let lastAreaCm2 = 0;
let capturedAreaPx = 0;
let totalLoops = 0;
let animTime = 0;
let lastTimestamp = 0;

// Keyboard State
const keys = {};
let mouseControlActive = false;

// Animated Player Explorer
const player = {
  x: window.innerWidth / 2,
  y: window.innerHeight / 2,
  vx: 0,
  vy: 0,
  targetX: window.innerWidth / 2,
  targetY: window.innerHeight / 2,
  facing: 0, // radians
  walkCycle: 0,
  speedRatio: 0, // 0 = idle, ~0.5 = walk, ~1.0 = run
};

// Resize & HiDPI setup
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", () => {
  resizeCanvas();
  initScenery();
  if (isPlaying) loadLevel(currentLevelIdx, false);
});
resizeCanvas();

// Build Level Select Cards (World Map)
function renderLevelGrid() {
  levelGrid.innerHTML = "";
  LEVELS.forEach((lvl, idx) => {
    const isUnlocked = idx <= progress.unlockedLevel;
    const isCompleted = progress.completedLevels.includes(idx);
    const card = document.createElement("div");
    card.className = `level-card ${idx === currentLevelIdx ? "active" : ""}`;
    if (!isUnlocked) card.style.opacity = "0.45";
    card.innerHTML = `
      <div class="level-num">Level ${idx + 1} ${isCompleted ? "✓" : isUnlocked ? "" : "🔒"}</div>
      <div class="level-name">${lvl.name}</div>
      <div class="level-biome">${lvl.biome}</div>
    `;
    card.addEventListener("click", () => {
      if (!isUnlocked) return;
      currentLevelIdx = idx;
      renderLevelGrid();
      playChime(440 + idx * 60, 0.15, "triangle", 0.05);
    });
    levelGrid.appendChild(card);
  });
}
renderLevelGrid();

function initScenery() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const lvl = LEVELS[currentLevelIdx];

  // Passive ink regeneration when not drawing
  if (isPlaying && !isDrawing && ink < lvl.inkMax) {
    ink = Math.min(lvl.inkMax, ink + 12 * dt);
    inkBarEl.style.width = `${Math.max(0, (ink / lvl.inkMax) * 100)}%`;
  }

  trees = [];
  const treeCount = Math.max(6, Math.floor(w / 180));
  for (let i = 0; i < treeCount; i++) {
    trees.push({
      x: (i / (treeCount - 1)) * w + (Math.random() - 0.5) * 60,
      height: h * (0.28 + Math.random() * 0.22),
      crownR: 55 + Math.random() * 45,
      swayOffset: Math.random() * Math.PI * 2,
      layer: i % 2,
    });
  }

  grasses = [];
  const grassCount = Math.max(40, Math.floor(w / 18));
  for (let i = 0; i < grassCount; i++) {
    grasses.push({
      x: (i / grassCount) * w + Math.random() * 14,
      h: 22 + Math.random() * 34,
      phase: Math.random() * Math.PI * 2,
    });
  }

  bgFlowers = [];
  for (let i = 0; i < 18; i++) {
    bgFlowers.push({
      x: Math.random() * w,
      y: h - 14 - Math.random() * 38,
      r: 4 + Math.random() * 4,
      color: lvl.palette.leafColors[i % lvl.palette.leafColors.length],
      phase: Math.random() * Math.PI * 2,
    });
  }

  floatingLeaves = [];
  for (let i = 0; i < 20; i++) {
    floatingLeaves.push({
      x: Math.random() * w,
      y: Math.random() * h,
      size: 5 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 1.8,
      vx: 12 + Math.random() * 18,
      vy: 14 + Math.random() * 18,
      color: lvl.palette.leafColors[i % lvl.palette.leafColors.length],
      phase: Math.random() * Math.PI * 2,
    });
  }
}

function initParticles(count = 45) {
  particles = [];
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 1.5 + Math.random() * 2.8,
      vx: (Math.random() - 0.5) * 14,
      vy: -8 - Math.random() * 14,
      phase: Math.random() * Math.PI * 2,
    });
  }
}

function loadLevel(idx, resetStats = true) {
  currentLevelIdx = idx;
  const lvl = LEVELS[idx];
  const w = window.innerWidth;
  const h = window.innerHeight;

  specimens = lvl.specimens.map((s) => ({
    ...s,
    px: s.x * w,
    py: s.y * h,
    collected: false,
    pulse: Math.random() * Math.PI * 2,
  }));

  rareSpecimens = (lvl.rareSpecimens || []).map((rs, i) => ({
    ...rs,
    px: rs.x * w,
    py: rs.y * h,
    collected: false,
    phase: i * 1.2,
  }));

  ancientRelics = (lvl.ancientRelics || []).map((ar, i) => ({
    ...ar,
    px: ar.x * w,
    py: ar.y * h,
    collected: false,
    phase: i * 1.4,
  }));

  plantSwitches = (lvl.plantSwitches || []).map((sw) => ({
    ...sw,
    px: sw.x * w,
    py: sw.y * h,
    activated: false,
  }));
  nextSwitchOrder = 1;
  specimenChamber = lvl.specimenChamber
    ? { px: lvl.specimenChamber.x * w, py: lvl.specimenChamber.y * h, unlocked: false, openProgress: 0 }
    : null;

  hazards = lvl.hazards.map((hz) => ({
    ...hz,
    px: hz.x * w,
    py: hz.y * h,
  }));

  enemies = lvl.enemies.map((en, i) => ({
    ...en,
    x1px: en.x1 * w,
    y1px: en.y1 * h,
    x2px: en.x2 * w,
    y2px: en.y2 * h,
    px: en.x1 * w,
    py: en.y1 * h,
    t: i * 0.4,
    dir: 1,
    alert: 0,
  }));

  magicalKeys = (lvl.magicalKeys || []).map((k, i) => ({
    ...k,
    px: k.x * w,
    py: k.y * h,
    collected: false,
    phase: i * 1.3,
  }));

  forestGate = lvl.gate
    ? { px: lvl.gate.x * w, py: lvl.gate.y * h, openProgress: 0, unlocked: false }
    : null;

  magicalSeeds = (lvl.magicalSeeds || []).map((sd, i) => ({
    ...sd,
    px: sd.x * w,
    py: sd.y * h,
    collected: false,
    phase: i * 1.1,
  }));

  plantingSpots = (lvl.plantingSpots || []).map((sp, i) => ({
    px: sp.x * w,
    py: sp.y * h,
    planted: false,
    growProgress: 0,
    phase: i * 0.9,
  }));
  seedsHeld = 0;
  restorationAlpha = 0;
  butterflies = [];
  level2VictoryTimer = -1;
  level3VictoryTimer = -1;

  if (resetStats) {
    ink = lvl.inkMax;
    lifelines = 3;
    invulnTimer = 0;
    lastAreaCm2 = 0;
    capturedAreaPx = 0;
    totalLoops = 0;
    trail = [];
    trailSparkles = [];
    ripples = [];
    player.x = w * 0.5;
    player.y = h * 0.5;
    player.targetX = player.x;
    player.targetY = player.y;
  }

  initScenery();
  initParticles(48);
  updateHUD();
}

function getTerritoryPct() {
  const boardArea = Math.max(1, window.innerWidth * window.innerHeight);
  return Math.min(100, (capturedAreaPx / boardArea) * 100);
}

function updateHUD() {
  const lvl = LEVELS[currentLevelIdx];

  // Passive ink regeneration when not drawing
  if (isPlaying && !isDrawing && ink < lvl.inkMax) {
    ink = Math.min(lvl.inkMax, ink + 12 * dt);
    inkBarEl.style.width = `${Math.max(0, (ink / lvl.inkMax) * 100)}%`;
  }
  const collected = rareSpecimens.length > 0
    ? rareSpecimens.filter((rs) => rs.collected).length
    : ancientRelics.length > 0
      ? ancientRelics.filter((ar) => ar.collected).length
      : specimens.filter((s) => s.collected).length;
  const totalSpecimens = rareSpecimens.length > 0
    ? rareSpecimens.length
    : ancientRelics.length > 0
      ? ancientRelics.length
      : specimens.length;
  const territoryPct = getTerritoryPct();
  levelSubtitle.textContent = `Level ${currentLevelIdx + 1}: ${lvl.name}`;
  lifelinesEl.textContent = "♥".repeat(Math.max(0, lifelines)) + "♡".repeat(Math.max(0, 3 - lifelines));
  specimenCountEl.textContent = `${collected} / ${totalSpecimens}`;
  inkBarEl.style.width = `${Math.max(0, (ink / lvl.inkMax) * 100)}%`;
  territoryBarEl.style.width = `${Math.min(100, (territoryPct / lvl.targetTerritory) * 100)}%`;
  territoryPctEl.textContent = `${territoryPct.toFixed(0)}% / ${lvl.targetTerritory}%`;
  areaReadoutEl.textContent = `${lastAreaCm2.toFixed(1)} cm²`;
  hintTextEl.textContent = lvl.hint;
}

// Geometry: Shoelace formula
function computePolygonArea(pts) {
  if (pts.length < 3) return 0;
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    area += pts[i].x * pts[j].y;
    area -= pts[j].x * pts[i].y;
  }
  return Math.abs(area) / 2;
}

// Geometry: Ray-casting point-in-polygon
function pointInPolygon(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x, yi = pts[i].y;
    const xj = pts[j].x, yj = pts[j].y;
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function spawnRipple(x, y, color, maxR = 75) {
  ripples.push({ x, y, r: 8, maxR, alpha: 0.9, color });
}

function disruptTrail(x, y, penalty = 16) {
  isDrawing = false;
  trail = [];
  ink = Math.max(0, ink - penalty);
  spawnRipple(x, y, "#ff6b6b", 85);
  playChime(185, 0.28, "sawtooth", 0.08);
  updateHUD();
}

function completeLoop() {
  if (trail.length < 8) {
    trail = [];
    return;
  }

  const areaPx = computePolygonArea(trail);
  const areaCm2 = areaPx / 1200;
  lastAreaCm2 = areaCm2;
  capturedAreaPx += areaPx;
  totalLoops++;

  let newlyCollected = 0;
  specimens.forEach((s) => {
    if (!s.collected && pointInPolygon(s.px, s.py, trail)) {
      s.collected = true;
      newlyCollected++;
      spawnRipple(s.px, s.py, s.color, 90);
    }
  });

  if (newlyCollected > 0) {
    playChime(587.33 + newlyCollected * 80, 0.35, "sine", 0.1);
    ink = Math.min(LEVELS[currentLevelIdx].inkMax, ink + newlyCollected * 20);
  } else if (areaCm2 > 5) {
    ink = Math.min(LEVELS[currentLevelIdx].inkMax, ink + 10);
    playChime(320, 0.15, "triangle", 0.04);
  } else {
    playChime(320, 0.15, "triangle", 0.04);
  }

  trail = [];
  updateHUD();

  const territoryPct = getTerritoryPct();
  const targetPct = LEVELS[currentLevelIdx].targetTerritory;
  // Level 2 requires 30% + 3 seeds; Level 3 requires 40% + 4 rare specimens
  if (currentLevelIdx !== 1 && currentLevelIdx !== 2 && territoryPct >= targetPct) {
    isPlaying = false;
    saveProgress(currentLevelIdx);
    playChime(783.99, 0.45, "sine", 0.12);
    completeTitle.textContent = `${LEVELS[currentLevelIdx].name} Cataloged`;
    completeStats.textContent = `Captured ${territoryPct.toFixed(1)}% territory (Target: ${targetPct}%) in ${totalLoops} loop(s). Last measured area: ${lastAreaCm2.toFixed(1)} cm².`;
    btnNextLevel.style.display = currentLevelIdx < LEVELS.length - 1 ? "inline-block" : "none";
    overlayComplete.classList.remove("hidden");
  }
  if (currentLevelIdx === 2) checkLevel3Victory();
}

function checkLevel3Victory() {
  if (!isPlaying || currentLevelIdx !== 2 || level3VictoryTimer >= 0) return;
  const territoryPct = getTerritoryPct();
  const allRare = rareSpecimens.length > 0 && rareSpecimens.every((rs) => rs.collected);
  if (territoryPct >= 40 && allRare) {
    level3VictoryTimer = 1.6;
    saveProgress(2);
    playChime(880, 0.5, "sine", 0.12);
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (let i = 0; i < 36; i++) {
      trailSparkles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 90,
        vy: -20 - Math.random() * 60,
        life: 1.5,
        maxLife: 1.5,
        r: 3 + Math.random() * 3,
      });
    }
  }
}

function addTrailPoint(x, y) {
  if (!isDrawing || ink <= 0) return;
  const last = trail[trail.length - 1];
  if (!last) {
    trail.push({ x, y });
    return;
  }
  const dist = Math.hypot(x - last.x, y - last.y);
  if (dist < 6) return;

  for (const hz of hazards) {
    if (Math.hypot(x - hz.px, y - hz.py) < hz.r) {
      disruptTrail(hz.px, hz.py, 18);
      return;
    }
  }

  for (const en of enemies) {
    if (Math.hypot(x - en.px, y - en.py) < en.detectR) {
      en.alert = 1.0;
      disruptTrail(en.px, en.py, 16);
      return;
    }
  }

  const wind = LEVELS[currentLevelIdx].wind;
  trail.push({
    x: x + wind.x * 0.04,
    y: y + wind.y * 0.04,
  });

  // Spawn animated trail sparkle
  trailSparkles.push({
    x,
    y,
    vx: (Math.random() - 0.5) * 24,
    vy: (Math.random() - 0.5) * 24,
    life: 0.6,
    maxLife: 0.6,
    r: 2 + Math.random() * 2.5,
  });

  ink = Math.max(0, ink - dist * 0.015);
  updateHUD();

  if (ink <= 0) {
    isDrawing = false;
    completeLoop();
  }
}

// Keyboard Controls (WASD / Arrows + Shift to Run + Space to Toggle Survey)
window.addEventListener("keydown", (e) => {
  const code = e.code;
  keys[code] = true;
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
    if (isPlaying) e.preventDefault();
  }
  if (code === "Space" && isPlaying && !e.repeat) {
    if (!isDrawing && ink > 0) {
      isDrawing = true;
      trail = [{ x: player.x, y: player.y }];
      playChime(480, 0.12, "sine", 0.05);
    } else if (isDrawing) {
      isDrawing = false;
      completeLoop();
    }
  }
});

window.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

// Mouse & Touch Controls
function getPointerPos(e) {
  const rect = canvas.getBoundingClientRect();
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const clientY = e.touches ? e.touches[0].clientY : e.clientY;
  return { x: clientX - rect.left, y: clientY - rect.top };
}

function startDraw(e) {
  mouseControlActive = true;
  const pos = getPointerPos(e);
  player.targetX = pos.x;
  player.targetY = pos.y;
  if (!isPlaying || ink <= 0) return;
  isDrawing = true;
  trail = [pos];
}

function moveDraw(e) {
  mouseControlActive = true;
  const pos = getPointerPos(e);
  player.targetX = pos.x;
  player.targetY = pos.y;
  if (isPlaying && isDrawing) {
    addTrailPoint(pos.x, pos.y);
  }
}

function endDraw() {
  mouseControlActive = false;
  if (!isDrawing) return;
  isDrawing = false;
  completeLoop();
}

canvas.addEventListener("mousedown", startDraw);
window.addEventListener("mousemove", moveDraw);
window.addEventListener("mouseup", endDraw);

canvas.addEventListener("touchstart", (e) => { e.preventDefault(); startDraw(e); }, { passive: false });
window.addEventListener("touchmove", (e) => { if (isDrawing) e.preventDefault(); moveDraw(e); }, { passive: false });
window.addEventListener("touchend", endDraw);

// UI Button Handlers
btnStart.addEventListener("click", () => {
  overlayMenu.classList.add("hidden");
  hudTop.classList.remove("hidden");
  hudBottom.classList.remove("hidden");
  isPlaying = true;
  loadLevel(currentLevelIdx, true);
  playChime(523.25, 0.25, "sine", 0.08);
});

btnReset.addEventListener("click", () => {
  loadLevel(currentLevelIdx, true);
  playChime(392, 0.18, "triangle", 0.06);
});

btnLevels.addEventListener("click", () => {
  isPlaying = false;
  renderLevelGrid();
  overlayMenu.classList.remove("hidden");
});

btnReplay.addEventListener("click", () => {
  overlayComplete.classList.add("hidden");
  isPlaying = true;
  loadLevel(currentLevelIdx, true);
});

btnWorldMap.addEventListener("click", () => {
  overlayComplete.classList.add("hidden");
  isPlaying = false;
  renderLevelGrid();
  overlayMenu.classList.remove("hidden");
});

btnNextLevel.addEventListener("click", () => {
  overlayComplete.classList.add("hidden");
  isPlaying = true;
  loadLevel(Math.min(LEVELS.length - 1, currentLevelIdx + 1), true);
});

btnAudio.addEventListener("click", () => {
  audioEnabled = !audioEnabled;
  btnAudio.textContent = audioEnabled ? "🔊" : "🔇";
});

// Rendering: Botanical Garden Forest Background
function drawBackground(lvl, w, h, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, lvl.palette.bgTop);
  grad.addColorStop(0.55, lvl.palette.bgMid);
  grad.addColorStop(1, lvl.palette.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Sunbeams
  ctx.save();
  const beamGrad = ctx.createLinearGradient(w * 0.2, 0, w * 0.65, h);
  beamGrad.addColorStop(0, "rgba(255, 238, 175, 0.09)");
  beamGrad.addColorStop(1, "rgba(255, 238, 175, 0)");
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(w * 0.12, 0);
  ctx.lineTo(w * 0.38, 0);
  ctx.lineTo(w * 0.72, h);
  ctx.lineTo(w * 0.34, h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Level 2 Magical Forest: Animated Waterfalls & Glowing Plants
  if (lvl.id === 1) {
    const wfPositions = [w * 0.14, w * 0.86];
    wfPositions.forEach((wx, idx) => {
      ctx.save();
      const wfGrad = ctx.createLinearGradient(wx, 0, wx, h);
      wfGrad.addColorStop(0, "rgba(92, 225, 230, 0.08)");
      wfGrad.addColorStop(0.5, "rgba(128, 255, 219, 0.22)");
      wfGrad.addColorStop(1, "rgba(92, 225, 230, 0.04)");
      ctx.fillStyle = wfGrad;
      ctx.fillRect(wx - 18, 0, 36, h);

      // Shimmering falling water streaks
      ctx.strokeStyle = "rgba(200, 255, 250, 0.42)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const sx = wx - 12 + i * 5;
        const offset = ((t * 140 + i * 45 + idx * 30) % h);
        ctx.beginPath();
        ctx.moveTo(sx, offset);
        ctx.lineTo(sx, offset + 28);
        ctx.stroke();
      }

      // Glowing mist pool at base
      const mistR = 34 + Math.sin(t * 3 + idx) * 5;
      const mist = ctx.createRadialGradient(wx, h - 10, 4, wx, h - 10, mistR);
      mist.addColorStop(0, "rgba(128, 255, 219, 0.35)");
      mist.addColorStop(1, "rgba(128, 255, 219, 0)");
      ctx.fillStyle = mist;
      ctx.beginPath();
      ctx.arc(wx, h - 10, mistR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // Level 4 Lost Botanical Kingdom: Magical Winding River & Animated Wildlife
  if (lvl.id === 3) {
    ctx.save();
    ctx.strokeStyle = "rgba(92, 225, 230, 0.32)";
    ctx.lineWidth = 34;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, h * 0.56);
    ctx.bezierCurveTo(w * 0.32, h * 0.42, w * 0.68, h * 0.68, w, h * 0.48);
    ctx.stroke();

    ctx.strokeStyle = "rgba(128, 255, 219, 0.45)";
    ctx.lineWidth = 4;
    ctx.setLineDash([18, 22]);
    ctx.lineDashOffset = -t * 45;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.56);
    ctx.bezierCurveTo(w * 0.32, h * 0.42, w * 0.68, h * 0.68, w, h * 0.48);
    ctx.stroke();
    ctx.setLineDash([]);

    // Animated Wildlife (Gliding Royal Birds)
    for (let i = 0; i < 4; i++) {
      const bx = ((t * 45 + i * 240) % (w + 60)) - 30;
      const by = h * 0.18 + Math.sin(t * 2 + i * 1.5) * 22 + i * 18;
      const flap = Math.sin(t * 10 + i) * 5;
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx - 8, by - flap);
      ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 4, bx + 8, by - flap);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Animated Forest Trees
  trees.forEach((tr) => {
    const sway = Math.sin(t * 1.1 + tr.swayOffset) * 8;
    ctx.save();
    ctx.fillStyle = tr.layer === 0 ? lvl.palette.foliageBack : lvl.palette.foliageMid;
    ctx.globalAlpha = tr.layer === 0 ? 0.55 : 0.7;

    ctx.beginPath();
    ctx.moveTo(tr.x - 10, h);
    ctx.lineTo(tr.x + 10, h);
    ctx.lineTo(tr.x + 4 + sway * 0.4, h - tr.height);
    ctx.lineTo(tr.x - 4 + sway * 0.4, h - tr.height);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(tr.x + sway, h - tr.height, tr.crownR, 0, Math.PI * 2);
    ctx.arc(tr.x - tr.crownR * 0.55 + sway * 0.8, h - tr.height + 18, tr.crownR * 0.72, 0, Math.PI * 2);
    ctx.arc(tr.x + tr.crownR * 0.55 + sway * 0.8, h - tr.height + 20, tr.crownR * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Swaying Grasses
  ctx.save();
  ctx.strokeStyle = lvl.palette.grass;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  grasses.forEach((g) => {
    const tipX = g.x + Math.sin(t * 2.2 + g.phase) * 7;
    ctx.beginPath();
    ctx.moveTo(g.x, h);
    ctx.quadraticCurveTo(g.x, h - g.h * 0.6, tipX, h - g.h);
    ctx.stroke();
  });
  ctx.restore();

  // Animated Background Garden Flowers
  bgFlowers.forEach((fl) => {
    const bob = Math.sin(t * 2 + fl.phase) * 2.5;
    ctx.save();
    ctx.translate(fl.x + bob * 0.4, fl.y + bob);
    ctx.fillStyle = fl.color;
    ctx.globalAlpha = 0.75;
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5 + t * 0.2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * fl.r * 0.7, Math.sin(a) * fl.r * 0.7, fl.r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#fff3b0";
    ctx.beginPath();
    ctx.arc(0, 0, fl.r * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawSpecimen(s, t) {
  const sway = Math.sin(t * 2.2 + s.pulse) * 3.5;
  ctx.save();
  ctx.translate(s.px, s.py);

  const glowR = s.collected ? 22 : 38 + Math.sin(t * 3.2 + s.pulse) * 6;
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, glowR);
  glow.addColorStop(0, s.collected ? "rgba(79, 209, 155, 0.5)" : `${s.color}66`);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(sway * 0.03);
  for (let i = 0; i < s.petals; i++) {
    ctx.save();
    ctx.rotate((Math.PI * 2 * i) / s.petals);
    ctx.fillStyle = s.collected ? "#4fd19b" : s.color;
    ctx.globalAlpha = s.collected ? 0.55 : 0.95;
    ctx.beginPath();
    ctx.ellipse(0, -12, 5.5, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = s.collected ? "#f4efe6" : "#102820";
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// Draw Unique Animated Kingdom Guardian (Level 4)
function drawKingdomGuardian(en, t) {
  const walk = Math.sin(t * 7.5) * 4.5;
  const lightAngle = en.lightAngle || 0;
  const lightRange = en.warnR || 86;
  const spread = 0.5;

  ctx.save();
  ctx.translate(en.px, en.py);

  // Sweeping Royal Staff Light Cone
  ctx.save();
  ctx.rotate(lightAngle);
  const coneGrad = ctx.createRadialGradient(10, 0, 4, 10, 0, lightRange);
  coneGrad.addColorStop(0, en.alert > 0.1 ? "rgba(255, 107, 107, 0.58)" : "rgba(128, 255, 219, 0.38)");
  coneGrad.addColorStop(1, "rgba(128, 255, 219, 0)");
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.arc(8, 0, lightRange, -spread, spread);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Royal Cloak & Animated Stride
  ctx.fillStyle = "#1b4332";
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.ellipse(walk, 11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(-walk, -11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden Crown Halo
  ctx.strokeStyle = en.alert > 0.1 ? "#ff6b6b" : "#ffd166";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR + 4, 0, Math.PI * 2);
  ctx.stroke();

  if (en.alert > 0.15) {
    ctx.fillStyle = "#ff6b6b";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚠ GUARDIAN!", 0, -24);
  }

  ctx.restore();
}

// Draw Rare Botanical Specimen with Clear Visual Marker (Level 3)
function drawRareSpecimen(rs, t) {
  if (rs.collected) return;
  const bob = Math.sin(t * 2.8 + rs.phase) * 3.5;
  ctx.save();
  ctx.translate(rs.px, rs.py + bob);

  // Clear Pulsing Visual Marker Ring
  const ringR = 24 + Math.sin(t * 4 + rs.phase) * 3;
  ctx.strokeStyle = rs.color;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, ringR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Glowing Aura
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, ringR);
  glow.addColorStop(0, `${rs.color}88`);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, ringR, 0, Math.PI * 2);
  ctx.fill();

  // Rare Diamond Blossom Core
  ctx.fillStyle = rs.color;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(8, 0);
  ctx.lineTo(0, 10);
  ctx.lineTo(-8, 0);
  ctx.closePath();
  ctx.fill();

  // Clear Label
  ctx.fillStyle = "#f4efe6";
  ctx.font = "600 10px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(rs.name, 0, -ringR - 6);

  ctx.restore();
}

// Draw Unique Animated Kingdom Guardian (Level 4)
function drawKingdomGuardian(en, t) {
  const walk = Math.sin(t * 7.5) * 4.5;
  const lightAngle = en.lightAngle || 0;
  const lightRange = en.warnR || 86;
  const spread = 0.5;

  ctx.save();
  ctx.translate(en.px, en.py);

  // Sweeping Royal Staff Light Cone
  ctx.save();
  ctx.rotate(lightAngle);
  const coneGrad = ctx.createRadialGradient(10, 0, 4, 10, 0, lightRange);
  coneGrad.addColorStop(0, en.alert > 0.1 ? "rgba(255, 107, 107, 0.58)" : "rgba(128, 255, 219, 0.38)");
  coneGrad.addColorStop(1, "rgba(128, 255, 219, 0)");
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.arc(8, 0, lightRange, -spread, spread);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Royal Cloak & Animated Stride
  ctx.fillStyle = "#1b4332";
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.ellipse(walk, 11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(-walk, -11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden Crown Halo
  ctx.strokeStyle = en.alert > 0.1 ? "#ff6b6b" : "#ffd166";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR + 4, 0, Math.PI * 2);
  ctx.stroke();

  if (en.alert > 0.15) {
    ctx.fillStyle = "#ff6b6b";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚠ GUARDIAN!", 0, -24);
  }

  ctx.restore();
}

// Draw Interactive Plant Switch & Locked Specimen Chamber (Level 3)
function drawPlantSwitch(sw, isNext, t) {
  ctx.save();
  ctx.translate(sw.px, sw.py);

  if (isNext && !sw.activated) {
    const pulse = 20 + Math.sin(t * 5) * 4;
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.fillStyle = sw.activated ? "#4fd19b" : sw.color;
  ctx.globalAlpha = sw.activated ? 0.95 : 0.65;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#102820";
  ctx.font = "bold 12px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(sw.activated ? "✓" : `${sw.order}`, 0, 1);

  ctx.restore();
}

// Draw Unique Animated Kingdom Guardian (Level 4)
function drawKingdomGuardian(en, t) {
  const walk = Math.sin(t * 7.5) * 4.5;
  const lightAngle = en.lightAngle || 0;
  const lightRange = en.warnR || 86;
  const spread = 0.5;

  ctx.save();
  ctx.translate(en.px, en.py);

  // Sweeping Royal Staff Light Cone
  ctx.save();
  ctx.rotate(lightAngle);
  const coneGrad = ctx.createRadialGradient(10, 0, 4, 10, 0, lightRange);
  coneGrad.addColorStop(0, en.alert > 0.1 ? "rgba(255, 107, 107, 0.58)" : "rgba(128, 255, 219, 0.38)");
  coneGrad.addColorStop(1, "rgba(128, 255, 219, 0)");
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.arc(8, 0, lightRange, -spread, spread);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Royal Cloak & Animated Stride
  ctx.fillStyle = "#1b4332";
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.ellipse(walk, 11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(-walk, -11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden Crown Halo
  ctx.strokeStyle = en.alert > 0.1 ? "#ff6b6b" : "#ffd166";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR + 4, 0, Math.PI * 2);
  ctx.stroke();

  if (en.alert > 0.15) {
    ctx.fillStyle = "#ff6b6b";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚠ GUARDIAN!", 0, -24);
  }

  ctx.restore();
}

function drawSpecimenChamber(ch) {
  if (!ch) return;
  ctx.save();
  ctx.translate(ch.px, ch.py);

  ctx.strokeStyle = ch.unlocked ? "#80ffdb" : "#56cfe1";
  ctx.lineWidth = 3;
  ctx.strokeRect(-26, -18, 52, 36);

  const slide = ch.openProgress * 24;
  ctx.fillStyle = "rgba(86, 207, 225, 0.28)";
  ctx.fillRect(-24 - slide, -16, 23, 32);
  ctx.fillRect(1 + slide, -16, 23, 32);

  ctx.fillStyle = "#f4efe6";
  ctx.font = "600 10px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(ch.unlocked ? "CHAMBER OPEN!" : "LOCKED CHAMBER", 0, -24);

  ctx.restore();
}

// Draw Unique Animated Kingdom Guardian (Level 4)
function drawKingdomGuardian(en, t) {
  const walk = Math.sin(t * 7.5) * 4.5;
  const lightAngle = en.lightAngle || 0;
  const lightRange = en.warnR || 86;
  const spread = 0.5;

  ctx.save();
  ctx.translate(en.px, en.py);

  // Sweeping Royal Staff Light Cone
  ctx.save();
  ctx.rotate(lightAngle);
  const coneGrad = ctx.createRadialGradient(10, 0, 4, 10, 0, lightRange);
  coneGrad.addColorStop(0, en.alert > 0.1 ? "rgba(255, 107, 107, 0.58)" : "rgba(128, 255, 219, 0.38)");
  coneGrad.addColorStop(1, "rgba(128, 255, 219, 0)");
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.arc(8, 0, lightRange, -spread, spread);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Royal Cloak & Animated Stride
  ctx.fillStyle = "#1b4332";
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.ellipse(walk, 11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(-walk, -11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden Crown Halo
  ctx.strokeStyle = en.alert > 0.1 ? "#ff6b6b" : "#ffd166";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR + 4, 0, Math.PI * 2);
  ctx.stroke();

  if (en.alert > 0.15) {
    ctx.fillStyle = "#ff6b6b";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚠ GUARDIAN!", 0, -24);
  }

  ctx.restore();
}

// Draw Hidden Ancient Botanical Relic (Level 4)
function drawAncientRelic(ar, t) {
  if (ar.collected) return;
  const bob = Math.sin(t * 2.6 + ar.phase) * 4;
  ctx.save();
  ctx.translate(ar.px, ar.py + bob);

  const glowR = 26 + Math.sin(t * 3.8 + ar.phase) * 4;
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, glowR);
  glow.addColorStop(0, `${ar.color}99`);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(t * 0.9);
  ctx.strokeStyle = ar.color;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-8, -8, 16, 16);

  ctx.fillStyle = "#f4efe6";
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// Draw Unique Animated Kingdom Guardian (Level 4)
function drawKingdomGuardian(en, t) {
  const walk = Math.sin(t * 7.5) * 4.5;
  const lightAngle = en.lightAngle || 0;
  const lightRange = en.warnR || 86;
  const spread = 0.5;

  ctx.save();
  ctx.translate(en.px, en.py);

  // Sweeping Royal Staff Light Cone
  ctx.save();
  ctx.rotate(lightAngle);
  const coneGrad = ctx.createRadialGradient(10, 0, 4, 10, 0, lightRange);
  coneGrad.addColorStop(0, en.alert > 0.1 ? "rgba(255, 107, 107, 0.58)" : "rgba(128, 255, 219, 0.38)");
  coneGrad.addColorStop(1, "rgba(128, 255, 219, 0)");
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.arc(8, 0, lightRange, -spread, spread);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Royal Cloak & Animated Stride
  ctx.fillStyle = "#1b4332";
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.ellipse(walk, 11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(-walk, -11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden Crown Halo
  ctx.strokeStyle = en.alert > 0.1 ? "#ff6b6b" : "#ffd166";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR + 4, 0, Math.PI * 2);
  ctx.stroke();

  if (en.alert > 0.15) {
    ctx.fillStyle = "#ff6b6b";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚠ GUARDIAN!", 0, -24);
  }

  ctx.restore();
}

function drawHazard(hz, t) {
  ctx.save();
  ctx.translate(hz.px, hz.py);
  ctx.rotate(t * 0.4);

  ctx.fillStyle = "rgba(224, 109, 83, 0.2)";
  ctx.beginPath();
  ctx.arc(0, 0, hz.r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#e06d53";
  ctx.lineWidth = 2;
  const spikes = 8;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? hz.r : hz.r * 0.52;
    const a = (Math.PI * i) / spikes;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

// Draw Unique Animated Kingdom Guardian (Level 4)
function drawKingdomGuardian(en, t) {
  const walk = Math.sin(t * 7.5) * 4.5;
  const lightAngle = en.lightAngle || 0;
  const lightRange = en.warnR || 86;
  const spread = 0.5;

  ctx.save();
  ctx.translate(en.px, en.py);

  // Sweeping Royal Staff Light Cone
  ctx.save();
  ctx.rotate(lightAngle);
  const coneGrad = ctx.createRadialGradient(10, 0, 4, 10, 0, lightRange);
  coneGrad.addColorStop(0, en.alert > 0.1 ? "rgba(255, 107, 107, 0.58)" : "rgba(128, 255, 219, 0.38)");
  coneGrad.addColorStop(1, "rgba(128, 255, 219, 0)");
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.arc(8, 0, lightRange, -spread, spread);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Royal Cloak & Animated Stride
  ctx.fillStyle = "#1b4332";
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.ellipse(walk, 11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(-walk, -11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden Crown Halo
  ctx.strokeStyle = en.alert > 0.1 ? "#ff6b6b" : "#ffd166";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR + 4, 0, Math.PI * 2);
  ctx.stroke();

  if (en.alert > 0.15) {
    ctx.fillStyle = "#ff6b6b";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚠ GUARDIAN!", 0, -24);
  }

  ctx.restore();
}

function drawEnemy(en, t) {
  ctx.save();
  ctx.translate(en.px, en.py);

  const pulse = Math.sin(t * 4) * 3;
  ctx.fillStyle = en.alert > 0.1 ? "rgba(255, 80, 80, 0.24)" : "rgba(255, 107, 107, 0.11)";
  ctx.beginPath();
  ctx.arc(0, 0, en.detectR + pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = en.alert > 0.1 ? "rgba(255, 107, 107, 0.85)" : "rgba(255, 140, 140, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.arc(0, 0, en.detectR + pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  const wingFlap = Math.sin(t * 16) * 0.45;
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  ctx.save();
  ctx.rotate(wingFlap);
  ctx.beginPath();
  ctx.ellipse(-10, -4, 9, 4.5, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.rotate(-wingFlap);
  ctx.beginPath();
  ctx.ellipse(10, -4, 9, 4.5, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = en.color;
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(-4, -3, 2.5, 0, Math.PI * 2);
  ctx.arc(4, -3, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// Draw Unique Animated Kingdom Guardian (Level 4)
function drawKingdomGuardian(en, t) {
  const walk = Math.sin(t * 7.5) * 4.5;
  const lightAngle = en.lightAngle || 0;
  const lightRange = en.warnR || 86;
  const spread = 0.5;

  ctx.save();
  ctx.translate(en.px, en.py);

  // Sweeping Royal Staff Light Cone
  ctx.save();
  ctx.rotate(lightAngle);
  const coneGrad = ctx.createRadialGradient(10, 0, 4, 10, 0, lightRange);
  coneGrad.addColorStop(0, en.alert > 0.1 ? "rgba(255, 107, 107, 0.58)" : "rgba(128, 255, 219, 0.38)");
  coneGrad.addColorStop(1, "rgba(128, 255, 219, 0)");
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.arc(8, 0, lightRange, -spread, spread);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Royal Cloak & Animated Stride
  ctx.fillStyle = "#1b4332";
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.ellipse(walk, 11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(-walk, -11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden Crown Halo
  ctx.strokeStyle = en.alert > 0.1 ? "#ff6b6b" : "#ffd166";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR + 4, 0, Math.PI * 2);
  ctx.stroke();

  if (en.alert > 0.15) {
    ctx.fillStyle = "#ff6b6b";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚠ GUARDIAN!", 0, -24);
  }

  ctx.restore();
}

// Draw Human Greenhouse Guard with Glowing Lantern Light
function drawGuardMan(en, t) {
  const walk = Math.sin(t * 7) * 4;
  const lightAngle = en.lightAngle || 0;
  const lightRange = en.warnR || 85;
  const spread = 0.48;

  ctx.save();
  ctx.translate(en.px, en.py);

  // Sweeping Lantern Light Cone
  ctx.save();
  ctx.rotate(lightAngle);
  const coneGrad = ctx.createRadialGradient(10, 0, 4, 10, 0, lightRange);
  coneGrad.addColorStop(0, en.alert > 0.1 ? "rgba(255, 107, 107, 0.55)" : "rgba(255, 230, 140, 0.42)");
  coneGrad.addColorStop(1, "rgba(255, 230, 140, 0)");
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.arc(8, 0, lightRange, -spread, spread);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Guard Body (Man in Greenhouse Coat)
  ctx.fillStyle = "#2d6a4f";
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();

  // Animated Feet
  ctx.fillStyle = "#1b1b1b";
  ctx.beginPath();
  ctx.ellipse(walk, 10, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(-walk, -10, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head & Keeper Cap
  ctx.fillStyle = "#f1c27d";
  ctx.beginPath();
  ctx.arc(0, -2, 6.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1b4332";
  ctx.beginPath();
  ctx.arc(0, -4, 7, Math.PI, 0);
  ctx.fill();

  // Handheld Glowing Lantern
  const lx = Math.cos(lightAngle) * 14;
  const ly = Math.sin(lightAngle) * 14;
  ctx.fillStyle = en.alert > 0.1 ? "#ff6b6b" : "#ffd166";
  ctx.beginPath();
  ctx.arc(lx, ly, 4, 0, Math.PI * 2);
  ctx.fill();

  if (en.alert > 0.15) {
    ctx.fillStyle = "#ff6b6b";
    ctx.font = "bold 14px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚠ LIGHT!", 0, -20);
  }

  ctx.restore();
}

// Draw Unique Animated Kingdom Guardian (Level 4)
function drawKingdomGuardian(en, t) {
  const walk = Math.sin(t * 7.5) * 4.5;
  const lightAngle = en.lightAngle || 0;
  const lightRange = en.warnR || 86;
  const spread = 0.5;

  ctx.save();
  ctx.translate(en.px, en.py);

  // Sweeping Royal Staff Light Cone
  ctx.save();
  ctx.rotate(lightAngle);
  const coneGrad = ctx.createRadialGradient(10, 0, 4, 10, 0, lightRange);
  coneGrad.addColorStop(0, en.alert > 0.1 ? "rgba(255, 107, 107, 0.58)" : "rgba(128, 255, 219, 0.38)");
  coneGrad.addColorStop(1, "rgba(128, 255, 219, 0)");
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.arc(8, 0, lightRange, -spread, spread);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Royal Cloak & Animated Stride
  ctx.fillStyle = "#1b4332";
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.ellipse(walk, 11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(-walk, -11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden Crown Halo
  ctx.strokeStyle = en.alert > 0.1 ? "#ff6b6b" : "#ffd166";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR + 4, 0, Math.PI * 2);
  ctx.stroke();

  if (en.alert > 0.15) {
    ctx.fillStyle = "#ff6b6b";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚠ GUARDIAN!", 0, -24);
  }

  ctx.restore();
}

// Check if player touches guard's lantern light cone
function playerInGuardLight(px, py, en) {
  const dx = px - en.px;
  const dy = py - en.py;
  const dist = Math.hypot(dx, dy);
  const range = en.warnR || 85;
  if (dist > range) return false;
  const angleToPlayer = Math.atan2(dy, dx);
  let diff = angleToPlayer - (en.lightAngle || 0);
  while (diff < -Math.PI) diff += Math.PI * 2;
  while (diff > Math.PI) diff -= Math.PI * 2;
  return Math.abs(diff) < 0.48;
}
function drawGuardian(en, t) {
  const bob = Math.sin(t * 2.5) * 3;
  ctx.save();
  ctx.translate(en.px, en.py + bob);

  // Outer glowing warning aura when noticing player
  if (en.alert > 0.05) {
    const warnGrad = ctx.createRadialGradient(0, 0, en.detectR * 0.5, 0, 0, en.warnR || 75);
    warnGrad.addColorStop(0, `rgba(255, 209, 102, ${0.35 * en.alert})`);
    warnGrad.addColorStop(1, "rgba(255, 107, 107, 0)");
    ctx.fillStyle = warnGrad;
    ctx.beginPath();
    ctx.arc(0, 0, en.warnR || 75, 0, Math.PI * 2);
    ctx.fill();
  }

  // Detection Zone
  const pulse = Math.sin(t * 3.5) * 2.5;
  ctx.fillStyle = en.alert > 0.1 ? "rgba(255, 209, 102, 0.2)" : "rgba(92, 225, 230, 0.1)";
  ctx.beginPath();
  ctx.arc(0, 0, en.detectR + pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = en.alert > 0.1 ? "rgba(255, 209, 102, 0.85)" : "rgba(92, 225, 230, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.arc(0, 0, en.detectR + pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Rotating Rune Halo
  ctx.save();
  ctx.rotate(t * 1.2);
  ctx.strokeStyle = en.alert > 0.1 ? "#ffd166" : en.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR + 5, 0, Math.PI * 1.4);
  ctx.stroke();
  ctx.restore();

  // Guardian Body & Mossy Crown
  ctx.fillStyle = "#1b4332";
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = en.alert > 0.1 ? "#ffd166" : en.color;
  ctx.beginPath();
  ctx.arc(-4.5, -2, 2.5, 0, Math.PI * 2);
  ctx.arc(4.5, -2, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Glowing Warning Indicator
  if (en.alert > 0.15) {
    ctx.fillStyle = "#ffd166";
    ctx.font = "bold 14px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("!", 0, -en.bodyR - 10);
  }

  ctx.restore();
}

// Draw Unique Animated Kingdom Guardian (Level 4)
function drawKingdomGuardian(en, t) {
  const walk = Math.sin(t * 7.5) * 4.5;
  const lightAngle = en.lightAngle || 0;
  const lightRange = en.warnR || 86;
  const spread = 0.5;

  ctx.save();
  ctx.translate(en.px, en.py);

  // Sweeping Royal Staff Light Cone
  ctx.save();
  ctx.rotate(lightAngle);
  const coneGrad = ctx.createRadialGradient(10, 0, 4, 10, 0, lightRange);
  coneGrad.addColorStop(0, en.alert > 0.1 ? "rgba(255, 107, 107, 0.58)" : "rgba(128, 255, 219, 0.38)");
  coneGrad.addColorStop(1, "rgba(128, 255, 219, 0)");
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.arc(8, 0, lightRange, -spread, spread);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Royal Cloak & Animated Stride
  ctx.fillStyle = "#1b4332";
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.ellipse(walk, 11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(-walk, -11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden Crown Halo
  ctx.strokeStyle = en.alert > 0.1 ? "#ff6b6b" : "#ffd166";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR + 4, 0, Math.PI * 2);
  ctx.stroke();

  if (en.alert > 0.15) {
    ctx.fillStyle = "#ff6b6b";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚠ GUARDIAN!", 0, -24);
  }

  ctx.restore();
}

// Draw Glowing Hidden Magical Key
function drawMagicalKey(k, t) {
  if (k.collected) return;
  const bob = Math.sin(t * 3 + k.phase) * 4;
  ctx.save();
  ctx.translate(k.px, k.py + bob);

  const glowR = 24 + Math.sin(t * 4 + k.phase) * 4;
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, glowR);
  glow.addColorStop(0, `${k.color}88`);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(Math.sin(t * 1.8 + k.phase) * 0.25);
  ctx.strokeStyle = k.color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, -6, 5, 0, Math.PI * 2);
  ctx.moveTo(0, -1);
  ctx.lineTo(0, 10);
  ctx.moveTo(0, 6);
  ctx.lineTo(4, 6);
  ctx.moveTo(0, 10);
  ctx.lineTo(5, 10);
  ctx.stroke();

  ctx.restore();
}

// Draw Unique Animated Kingdom Guardian (Level 4)
function drawKingdomGuardian(en, t) {
  const walk = Math.sin(t * 7.5) * 4.5;
  const lightAngle = en.lightAngle || 0;
  const lightRange = en.warnR || 86;
  const spread = 0.5;

  ctx.save();
  ctx.translate(en.px, en.py);

  // Sweeping Royal Staff Light Cone
  ctx.save();
  ctx.rotate(lightAngle);
  const coneGrad = ctx.createRadialGradient(10, 0, 4, 10, 0, lightRange);
  coneGrad.addColorStop(0, en.alert > 0.1 ? "rgba(255, 107, 107, 0.58)" : "rgba(128, 255, 219, 0.38)");
  coneGrad.addColorStop(1, "rgba(128, 255, 219, 0)");
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.arc(8, 0, lightRange, -spread, spread);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Royal Cloak & Animated Stride
  ctx.fillStyle = "#1b4332";
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.ellipse(walk, 11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(-walk, -11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden Crown Halo
  ctx.strokeStyle = en.alert > 0.1 ? "#ff6b6b" : "#ffd166";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR + 4, 0, Math.PI * 2);
  ctx.stroke();

  if (en.alert > 0.15) {
    ctx.fillStyle = "#ff6b6b";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚠ GUARDIAN!", 0, -24);
  }

  ctx.restore();
}

// Draw Ancient Forest Gate with Opening Animation
function drawForestGate(gate, keysCollected, totalKeys, t) {
  if (!gate) return;
  ctx.save();
  ctx.translate(gate.px, gate.py);

  // Stone Archway
  ctx.strokeStyle = gate.unlocked ? "#5ce1e6" : "#3a6b63";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 10, 28, Math.PI, 0);
  ctx.lineTo(28, 34);
  ctx.moveTo(-28, 10);
  ctx.lineTo(-28, 34);
  ctx.stroke();

  // Glowing Portal Interior when opening
  if (gate.openProgress > 0.02) {
    const portalGrad = ctx.createRadialGradient(0, 14, 2, 0, 14, 26 * gate.openProgress);
    portalGrad.addColorStop(0, "rgba(128, 255, 219, 0.9)");
    portalGrad.addColorStop(1, "rgba(92, 225, 230, 0)");
    ctx.fillStyle = portalGrad;
    ctx.beginPath();
    ctx.arc(0, 14, 26 * gate.openProgress, 0, Math.PI * 2);
    ctx.fill();
  }

  // Parting Vine/Rune Doors
  const slide = gate.openProgress * 22;
  ctx.fillStyle = "#1b4332";
  ctx.fillRect(-22 - slide, -12, 21, 44);
  ctx.fillRect(1 + slide, -12, 21, 44);

  // Key Lock Counter
  ctx.fillStyle = "#f4efe6";
  ctx.font = "600 11px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(gate.unlocked ? "GATE OPEN" : `🔑 ${keysCollected}/${totalKeys}`, 0, -24);

  ctx.restore();
}

// Draw Unique Animated Kingdom Guardian (Level 4)
function drawKingdomGuardian(en, t) {
  const walk = Math.sin(t * 7.5) * 4.5;
  const lightAngle = en.lightAngle || 0;
  const lightRange = en.warnR || 86;
  const spread = 0.5;

  ctx.save();
  ctx.translate(en.px, en.py);

  // Sweeping Royal Staff Light Cone
  ctx.save();
  ctx.rotate(lightAngle);
  const coneGrad = ctx.createRadialGradient(10, 0, 4, 10, 0, lightRange);
  coneGrad.addColorStop(0, en.alert > 0.1 ? "rgba(255, 107, 107, 0.58)" : "rgba(128, 255, 219, 0.38)");
  coneGrad.addColorStop(1, "rgba(128, 255, 219, 0)");
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.arc(8, 0, lightRange, -spread, spread);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Royal Cloak & Animated Stride
  ctx.fillStyle = "#1b4332";
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.ellipse(walk, 11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(-walk, -11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden Crown Halo
  ctx.strokeStyle = en.alert > 0.1 ? "#ff6b6b" : "#ffd166";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR + 4, 0, Math.PI * 2);
  ctx.stroke();

  if (en.alert > 0.15) {
    ctx.fillStyle = "#ff6b6b";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚠ GUARDIAN!", 0, -24);
  }

  ctx.restore();
}

// Draw Collectible Magical Seed (Level 2)
function drawMagicalSeed(sd, t) {
  if (sd.collected) return;
  const bob = Math.sin(t * 3.2 + sd.phase) * 3.5;
  ctx.save();
  ctx.translate(sd.px, sd.py + bob);

  const glowR = 20 + Math.sin(t * 4 + sd.phase) * 3;
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, glowR);
  glow.addColorStop(0, `${sd.color}88`);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = sd.color;
  ctx.beginPath();
  ctx.ellipse(0, 0, 5, 8, Math.sin(t * 2 + sd.phase) * 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// Draw Unique Animated Kingdom Guardian (Level 4)
function drawKingdomGuardian(en, t) {
  const walk = Math.sin(t * 7.5) * 4.5;
  const lightAngle = en.lightAngle || 0;
  const lightRange = en.warnR || 86;
  const spread = 0.5;

  ctx.save();
  ctx.translate(en.px, en.py);

  // Sweeping Royal Staff Light Cone
  ctx.save();
  ctx.rotate(lightAngle);
  const coneGrad = ctx.createRadialGradient(10, 0, 4, 10, 0, lightRange);
  coneGrad.addColorStop(0, en.alert > 0.1 ? "rgba(255, 107, 107, 0.58)" : "rgba(128, 255, 219, 0.38)");
  coneGrad.addColorStop(1, "rgba(128, 255, 219, 0)");
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.arc(8, 0, lightRange, -spread, spread);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Royal Cloak & Animated Stride
  ctx.fillStyle = "#1b4332";
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.ellipse(walk, 11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(-walk, -11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden Crown Halo
  ctx.strokeStyle = en.alert > 0.1 ? "#ff6b6b" : "#ffd166";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR + 4, 0, Math.PI * 2);
  ctx.stroke();

  if (en.alert > 0.15) {
    ctx.fillStyle = "#ff6b6b";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚠ GUARDIAN!", 0, -24);
  }

  ctx.restore();
}

// Draw Marked Planting Spot & Growing Magical Tree (Level 2)
function drawPlantingSpot(sp, t) {
  ctx.save();
  ctx.translate(sp.px, sp.py);

  // Marked Soil Ring
  ctx.strokeStyle = sp.planted ? "#4fd19b" : "rgba(128, 255, 219, 0.55)";
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.ellipse(0, 4, 18, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  if (!sp.planted) {
    ctx.fillStyle = "rgba(128, 255, 219, 0.75)";
    ctx.font = "600 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PLANT", 0, -8);
  } else {
    const g = sp.growProgress;
    const trunkH = 42 * g;

    // Growing Trunk
    ctx.strokeStyle = "#5c3d2e";
    ctx.lineWidth = 5 * Math.max(0.4, g);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(0, -trunkH);
    ctx.stroke();

    // Growing Canopy & Blooming Flowers
    if (g > 0.25) {
      const canopyR = 24 * ((g - 0.25) / 0.75);
      ctx.fillStyle = "rgba(79, 209, 155, 0.85)";
      ctx.beginPath();
      ctx.arc(0, -trunkH - 6, canopyR, 0, Math.PI * 2);
      ctx.arc(-canopyR * 0.55, -trunkH + 2, canopyR * 0.7, 0, Math.PI * 2);
      ctx.arc(canopyR * 0.55, -trunkH + 2, canopyR * 0.7, 0, Math.PI * 2);
      ctx.fill();

      // Blooming Flowers on Canopy
      if (g > 0.7) {
        const flowerAlpha = (g - 0.7) / 0.3;
        ctx.fillStyle = `rgba(255, 158, 187, ${flowerAlpha})`;
        for (let i = 0; i < 4; i++) {
          const a = (Math.PI * 2 * i) / 4 + t * 0.4;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * canopyR * 0.65, -trunkH - 4 + Math.sin(a) * canopyR * 0.5, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  ctx.restore();
}

// Draw Unique Animated Kingdom Guardian (Level 4)
function drawKingdomGuardian(en, t) {
  const walk = Math.sin(t * 7.5) * 4.5;
  const lightAngle = en.lightAngle || 0;
  const lightRange = en.warnR || 86;
  const spread = 0.5;

  ctx.save();
  ctx.translate(en.px, en.py);

  // Sweeping Royal Staff Light Cone
  ctx.save();
  ctx.rotate(lightAngle);
  const coneGrad = ctx.createRadialGradient(10, 0, 4, 10, 0, lightRange);
  coneGrad.addColorStop(0, en.alert > 0.1 ? "rgba(255, 107, 107, 0.58)" : "rgba(128, 255, 219, 0.38)");
  coneGrad.addColorStop(1, "rgba(128, 255, 219, 0)");
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.arc(8, 0, lightRange, -spread, spread);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Royal Cloak & Animated Stride
  ctx.fillStyle = "#1b4332";
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.ellipse(walk, 11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(-walk, -11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden Crown Halo
  ctx.strokeStyle = en.alert > 0.1 ? "#ff6b6b" : "#ffd166";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR + 4, 0, Math.PI * 2);
  ctx.stroke();

  if (en.alert > 0.15) {
    ctx.fillStyle = "#ff6b6b";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚠ GUARDIAN!", 0, -24);
  }

  ctx.restore();
}

// Draw Animated Botanical Explorer (Walking, Running, Turning)
function drawPlayerExplorer(lvl, t) {
  const bob = player.speedRatio > 0.05 ? Math.abs(Math.sin(player.walkCycle)) * (3 + player.speedRatio * 3) : Math.sin(t * 2.5) * 1.2;
  const stride = Math.sin(player.walkCycle) * (6 * player.speedRatio);

  ctx.save();
  ctx.translate(player.x, player.y - bob);

  // Soft ground shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
  ctx.beginPath();
  ctx.ellipse(0, 14 + bob, 11, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rotate character smoothly toward movement direction
  ctx.rotate(player.facing);

  // Animated Feet (Walking / Running stride)
  ctx.fillStyle = "#2b1d14";
  ctx.beginPath();
  ctx.ellipse(stride, -6, 4.5, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(-stride, 6, 4.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Explorer Cloak / Body
  ctx.fillStyle = "#2d8a68";
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();

  // Brass Planimeter Compass held forward
  ctx.fillStyle = isDrawing ? lvl.palette.trail : "#e9b44c";
  ctx.shadowColor = isDrawing ? lvl.palette.trail : "transparent";
  ctx.shadowBlur = isDrawing ? 12 : 0;
  ctx.beginPath();
  ctx.arc(12, 4, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Explorer Hat
  ctx.fillStyle = "#d9a05b";
  ctx.beginPath();
  ctx.ellipse(-1, 0, 8.5, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#b57c3c";
  ctx.beginPath();
  ctx.arc(-1, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// Draw Unique Animated Kingdom Guardian (Level 4)
function drawKingdomGuardian(en, t) {
  const walk = Math.sin(t * 7.5) * 4.5;
  const lightAngle = en.lightAngle || 0;
  const lightRange = en.warnR || 86;
  const spread = 0.5;

  ctx.save();
  ctx.translate(en.px, en.py);

  // Sweeping Royal Staff Light Cone
  ctx.save();
  ctx.rotate(lightAngle);
  const coneGrad = ctx.createRadialGradient(10, 0, 4, 10, 0, lightRange);
  coneGrad.addColorStop(0, en.alert > 0.1 ? "rgba(255, 107, 107, 0.58)" : "rgba(128, 255, 219, 0.38)");
  coneGrad.addColorStop(1, "rgba(128, 255, 219, 0)");
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.arc(8, 0, lightRange, -spread, spread);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Royal Cloak & Animated Stride
  ctx.fillStyle = "#1b4332";
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.ellipse(walk, 11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(-walk, -11, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden Crown Halo
  ctx.strokeStyle = en.alert > 0.1 ? "#ff6b6b" : "#ffd166";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, en.bodyR + 4, 0, Math.PI * 2);
  ctx.stroke();

  if (en.alert > 0.15) {
    ctx.fillStyle = "#ff6b6b";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚠ GUARDIAN!", 0, -24);
  }

  ctx.restore();
}

// Smooth angle interpolation
function lerpAngle(a, b, t) {
  let diff = b - a;
  while (diff < -Math.PI) diff += Math.PI * 2;
  while (diff > Math.PI) diff -= Math.PI * 2;
  return a + diff * t;
}

// Main Animation Loop
function loop(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000 || 0.016);
  lastTimestamp = timestamp;
  animTime += dt;

  const w = window.innerWidth;
  const h = window.innerHeight;
  const lvl = LEVELS[currentLevelIdx];

  // Passive ink regeneration when not drawing
  if (isPlaying && !isDrawing && ink < lvl.inkMax) {
    ink = Math.min(lvl.inkMax, ink + 12 * dt);
    inkBarEl.style.width = `${Math.max(0, (ink / lvl.inkMax) * 100)}%`;
  }

  // Keyboard Movement (WASD / Arrows + Shift to Run)
  if (isPlaying) {
    let kx = 0;
    let ky = 0;
    if (keys["KeyW"] || keys["ArrowUp"]) ky -= 1;
    if (keys["KeyS"] || keys["ArrowDown"]) ky += 1;
    if (keys["KeyA"] || keys["ArrowLeft"]) kx -= 1;
    if (keys["KeyD"] || keys["ArrowRight"]) kx += 1;

    if (kx !== 0 || ky !== 0) {
      mouseControlActive = false;
      const len = Math.hypot(kx, ky);
      const isRunning = keys["ShiftLeft"] || keys["ShiftRight"];
      const maxSpeed = isRunning ? 340 : 195;
      player.vx = (kx / len) * maxSpeed;
      player.vy = (ky / len) * maxSpeed;
      player.x = Math.max(20, Math.min(w - 20, player.x + player.vx * dt));
      player.y = Math.max(20, Math.min(h - 20, player.y + player.vy * dt));
      player.targetX = player.x;
      player.targetY = player.y;

      const targetAngle = Math.atan2(player.vy, player.vx);
      player.facing = lerpAngle(player.facing, targetAngle, Math.min(1, dt * 14));
      player.speedRatio = isRunning ? 1.0 : 0.55;
      player.walkCycle += dt * (isRunning ? 16 : 10);

      if (isDrawing) addTrailPoint(player.x, player.y);
    } else if (mouseControlActive) {
      const dx = player.targetX - player.x;
      const dy = player.targetY - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 2) {
        const moveFactor = Math.min(1, dt * 16);
        player.x += dx * moveFactor;
        player.y += dy * moveFactor;
        player.facing = lerpAngle(player.facing, Math.atan2(dy, dx), Math.min(1, dt * 15));
        player.speedRatio = Math.min(1, dist / 25);
        player.walkCycle += dt * (8 + player.speedRatio * 8);
      } else {
        player.speedRatio = 0;
      }
    } else {
      player.speedRatio *= 0.85;
    }
  }

  drawBackground(lvl, w, h, animTime);

  // Floating leaves
  floatingLeaves.forEach((lf) => {
    lf.x += (lf.vx + lvl.wind.x * 0.8) * dt;
    lf.y += (lf.vy + Math.sin(animTime * 2 + lf.phase) * 8) * dt;
    lf.rot += lf.rotSpeed * dt;
    if (lf.x > w + 20) lf.x = -20;
    if (lf.y > h + 20) {
      lf.y = -20;
      lf.x = Math.random() * w;
    }
    ctx.save();
    ctx.translate(lf.x, lf.y);
    ctx.rotate(lf.rot);
    ctx.fillStyle = lf.color;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(0, 0, lf.size, lf.size * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Ambient particles
  ctx.fillStyle = lvl.palette.particle;
  for (const p of particles) {
    p.x += (p.vx + lvl.wind.x * 0.6) * dt;
    p.y += (p.vy + lvl.wind.y * 0.6) * dt;
    if (p.x < 0) p.x = w;
    if (p.x > w) p.x = 0;
    if (p.y < 0) p.y = h;
    if (p.y > h) p.y = 0;

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Update patrolling enemies & Greenhouse Guards
  if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);

  enemies.forEach((en) => {
    const prevX = en.px;
    const prevY = en.py;
    if (en.pattern === "orbit") {
      en.t += en.speed * dt;
      en.px = en.cx * w + Math.cos(en.t) * (en.rx * w);
      en.py = en.cy * h + Math.sin(en.t) * (en.ry * h);
    } else if (en.pattern === "figure8") {
      en.t += en.speed * dt;
      en.px = en.cx * w + Math.sin(en.t) * (en.rx * w);
      en.py = en.cy * h + Math.sin(en.t * 2) * (en.ry * h * 0.6);
    } else {
      en.t += en.speed * dt * en.dir;
      if (en.t >= 1) {
        en.t = 1;
        en.dir = -1;
      } else if (en.t <= 0) {
        en.t = 0;
        en.dir = 1;
      }
      const smoothT = en.t * en.t * (3 - 2 * en.t);
      en.px = en.x1px + (en.x2px - en.x1px) * smoothT;
      en.py = en.y1px + (en.y2px - en.y1px) * smoothT;
    }
    en.lightAngle = Math.atan2(en.py - prevY, en.px - prevX);
    en.alert = Math.max(0, en.alert - dt * 1.5);

    if (isPlaying && invulnTimer <= 0 && playerInGuardLight(player.x, player.y, en)) {
      en.alert = 1.0;
      invulnTimer = 1.5;
      lifelines = Math.max(0, lifelines - 1);
      disruptTrail(player.x, player.y, 10);
      if (lifelines <= 0) {
        loadLevel(currentLevelIdx, true);
      }
    }
  });

  hazards.forEach((hz) => drawHazard(hz, animTime));
  specimens.forEach((s) => drawSpecimen(s, animTime));
  enemies.forEach((en) => (en.type === "kingdom_guardian" ? drawKingdomGuardian(en, animTime) : drawGuardMan(en, animTime)));

  // Level 3 Rare Botanical Specimens (touch to collect)
  if (rareSpecimens.length > 0) {
    rareSpecimens.forEach((rs) => {
      if (isPlaying && !rs.collected && Math.hypot(player.x - rs.px, player.y - rs.py) < 28) {
        rs.collected = true;
        spawnRipple(rs.px, rs.py, rs.color, 85);
        playChime(698.46, 0.32, "sine", 0.11);
        for (let i = 0; i < 12; i++) {
          trailSparkles.push({
            x: rs.px,
            y: rs.py,
            vx: (Math.random() - 0.5) * 80,
            vy: (Math.random() - 0.5) * 80,
            life: 0.7,
            maxLife: 0.7,
            r: 2.5 + Math.random() * 2,
          });
        }
        updateHUD();
        checkLevel3Victory();
      }
      drawRareSpecimen(rs, animTime);
    });
  }

  // Level 3 Interactive Plant Switches & Specimen Chamber
  if (plantSwitches.length > 0) {
    plantSwitches.forEach((sw) => {
      if (isPlaying && !sw.activated && Math.hypot(player.x - sw.px, player.y - sw.py) < 24) {
        if (sw.order === nextSwitchOrder) {
          sw.activated = true;
          nextSwitchOrder++;
          spawnRipple(sw.px, sw.py, "#4fd19b", 75);
          playChime(523.25 + sw.order * 90, 0.28, "sine", 0.1);
        }
      }
      drawPlantSwitch(sw, sw.order === nextSwitchOrder, animTime);
    });

    if (specimenChamber) {
      if (nextSwitchOrder > plantSwitches.length && !specimenChamber.unlocked) {
        specimenChamber.unlocked = true;
        spawnRipple(specimenChamber.px, specimenChamber.py, "#80ffdb", 110);
        playChime(880, 0.45, "sine", 0.12);
      }
      if (specimenChamber.unlocked && specimenChamber.openProgress < 1) {
        specimenChamber.openProgress = Math.min(1, specimenChamber.openProgress + dt * 0.9);
      }
      drawSpecimenChamber(specimenChamber);
    }
  }

  // Level 4 Hidden Ancient Botanical Relics
  if (ancientRelics.length > 0) {
    ancientRelics.forEach((ar) => {
      if (isPlaying && !ar.collected && Math.hypot(player.x - ar.px, player.y - ar.py) < 28) {
        ar.collected = true;
        spawnRipple(ar.px, ar.py, ar.color, 90);
        playChime(783.99, 0.35, "sine", 0.11);
        for (let i = 0; i < 12; i++) {
          trailSparkles.push({
            x: ar.px,
            y: ar.py,
            vx: (Math.random() - 0.5) * 85,
            vy: (Math.random() - 0.5) * 85,
            life: 0.75,
            maxLife: 0.75,
            r: 2.5 + Math.random() * 2,
          });
        }
        updateHUD();
      }
      drawAncientRelic(ar, animTime);
    });
  }

  // Level 2 Magical Keys & Ancient Forest Gate
  if (magicalKeys.length > 0) {
    magicalKeys.forEach((k) => {
      if (isPlaying && !k.collected && Math.hypot(player.x - k.px, player.y - k.py) < 26) {
        k.collected = true;
        spawnRipple(k.px, k.py, k.color, 70);
        playChime(659.25, 0.3, "sine", 0.1);
        for (let i = 0; i < 10; i++) {
          trailSparkles.push({
            x: k.px,
            y: k.py,
            vx: (Math.random() - 0.5) * 70,
            vy: (Math.random() - 0.5) * 70,
            life: 0.7,
            maxLife: 0.7,
            r: 2.5 + Math.random() * 2,
          });
        }
      }
      drawMagicalKey(k, animTime);
    });

    const keysCollected = magicalKeys.filter((k) => k.collected).length;
    if (forestGate) {
      if (keysCollected === magicalKeys.length && !forestGate.unlocked) {
        forestGate.unlocked = true;
        spawnRipple(forestGate.px, forestGate.py, "#80ffdb", 110);
        playChime(880, 0.45, "sine", 0.12);
      }
      if (forestGate.unlocked && forestGate.openProgress < 1) {
        forestGate.openProgress = Math.min(1, forestGate.openProgress + dt * 0.8);
      }
      drawForestGate(forestGate, keysCollected, magicalKeys.length, animTime);
    }
  }

  // Level 2 Tree Planting Mission
  if (magicalSeeds.length > 0) {
    magicalSeeds.forEach((sd) => {
      if (isPlaying && !sd.collected && Math.hypot(player.x - sd.px, player.y - sd.py) < 26) {
        sd.collected = true;
        seedsHeld++;
        spawnRipple(sd.px, sd.py, sd.color, 65);
        playChime(587.33, 0.25, "sine", 0.09);
      }
      drawMagicalSeed(sd, animTime);
    });

    plantingSpots.forEach((sp) => {
      if (isPlaying && !sp.planted && seedsHeld > 0 && Math.hypot(player.x - sp.px, player.y - sp.py) < 28) {
        sp.planted = true;
        seedsHeld--;
        spawnRipple(sp.px, sp.py, "#4fd19b", 95);
        playChime(740, 0.35, "sine", 0.11);
      }
      if (sp.planted && sp.growProgress < 1) {
        sp.growProgress = Math.min(1, sp.growProgress + dt * 0.55);
      }
      drawPlantingSpot(sp, animTime);
    });

    // Forest Restoration & Level 2 Victory Sequence (requires 30% territory AND all 3 planted seeds)
    const allTreesGrown = plantingSpots.length > 0 && plantingSpots.every((sp) => sp.planted && sp.growProgress >= 1);
    const territoryReady = getTerritoryPct() >= LEVELS[currentLevelIdx].targetTerritory;
    if (allTreesGrown && territoryReady) {
      restorationAlpha = Math.min(0.28, restorationAlpha + dt * 0.18);
      ctx.save();
      ctx.fillStyle = `rgba(79, 209, 155, ${restorationAlpha})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();

      if (level2VictoryTimer < 0 && isPlaying) {
        level2VictoryTimer = 1.6;
        saveProgress(1);
        playChime(783.99, 0.5, "sine", 0.12);
        for (let i = 0; i < 14; i++) {
          butterflies.push({
            x: Math.random() * w,
            y: h * (0.25 + Math.random() * 0.55),
            vx: (Math.random() - 0.5) * 90,
            vy: -20 - Math.random() * 35,
            color: ["#ffd166", "#ff9ebb", "#80ffdb", "#c77dff"][i % 4],
            phase: Math.random() * Math.PI * 2,
          });
        }
      }
    }
  }

  // Animated Victory Butterflies
  butterflies.forEach((bf) => {
    bf.x += bf.vx * dt;
    bf.y += (bf.vy + Math.sin(animTime * 4 + bf.phase) * 20) * dt;
    if (bf.x < 0) bf.x = w;
    if (bf.x > w) bf.x = 0;
    if (bf.y < 0) bf.y = h;

    const wing = Math.sin(animTime * 18 + bf.phase) * 5;
    ctx.save();
    ctx.translate(bf.x, bf.y);
    ctx.fillStyle = bf.color;
    ctx.beginPath();
    ctx.ellipse(-4, 0, 5, Math.max(1.5, 4 + wing * 0.4), -0.3, 0, Math.PI * 2);
    ctx.ellipse(4, 0, 5, Math.max(1.5, 4 + wing * 0.4), 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  if (level2VictoryTimer > 0) {
    level2VictoryTimer -= dt;
    if (level2VictoryTimer <= 0 && isPlaying) {
      isPlaying = false;
      completeTitle.textContent = `${LEVELS[currentLevelIdx].name} Restored!`;
      completeStats.textContent = `All 3 magical trees planted and the Enchanted Elderwood is thriving!`;
      btnNextLevel.style.display = "inline-block";
      overlayComplete.classList.remove("hidden");
    }
  }

  if (level3VictoryTimer > 0) {
    level3VictoryTimer -= dt;
    ctx.save();
    ctx.fillStyle = "rgba(199, 125, 255, 0.16)";
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    if (level3VictoryTimer <= 0 && isPlaying) {
      isPlaying = false;
      const names = rareSpecimens.map((rs) => rs.name).join(", ");
      completeTitle.textContent = `${LEVELS[2].name} Mastered!`;
      completeStats.textContent = `Captured ${getTerritoryPct().toFixed(1)}% territory & collected 4/4 rare specimens: ${names}.`;
      btnNextLevel.style.display = "inline-block";
      overlayComplete.classList.remove("hidden");
    }
  }

  // Ripples
  for (let i = ripples.length - 1; i >= 0; i--) {
    const rp = ripples[i];
    rp.r += 115 * dt;
    rp.alpha -= 1.4 * dt;
    if (rp.alpha <= 0) {
      ripples.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.strokeStyle = rp.color;
    ctx.globalAlpha = rp.alpha;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Animated Trail Sparkles
  for (let i = trailSparkles.length - 1; i >= 0; i--) {
    const sp = trailSparkles[i];
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
    sp.life -= dt;
    if (sp.life <= 0) {
      trailSparkles.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.fillStyle = lvl.palette.trail;
    ctx.globalAlpha = sp.life / sp.maxLife;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Animated Planimeter Trail
  if (trail.length > 1) {
    ctx.save();
    ctx.strokeStyle = lvl.palette.trail;
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.shadowColor = lvl.palette.trail;
    ctx.shadowBlur = 12;

    ctx.beginPath();
    ctx.moveTo(trail[0].x, trail[0].y);
    for (let i = 1; i < trail.length; i++) {
      ctx.lineTo(trail[i].x, trail[i].y);
    }
    ctx.stroke();

    // Animated dashed closing preview line
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -animTime * 28;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(trail[trail.length - 1].x, trail[trail.length - 1].y);
    ctx.lineTo(trail[0].x, trail[0].y);
    ctx.stroke();
    ctx.restore();
  }

  if (isPlaying) {
    drawPlayerExplorer(lvl, animTime);
  }

  requestAnimationFrame(loop);
}

initScenery();
requestAnimationFrame(loop);
