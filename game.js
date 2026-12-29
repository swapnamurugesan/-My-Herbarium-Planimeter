/**
 * Herbarium Planimeter — 2D Botanical Strategy Adventure
 * Core HTML5 Canvas Engine + 4 Interactive Biome Levels
 */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// HUD & Overlay Elements
const hudTop = document.getElementById("hud-top");
const hudBottom = document.getElementById("hud-bottom");
const levelSubtitle = document.getElementById("level-subtitle");
const specimenCountEl = document.getElementById("specimen-count");
const inkBarEl = document.getElementById("ink-bar");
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
const btnNextLevel = document.getElementById("btn-next-level");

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
    // Ignore audio context restrictions if not yet interacted
  }
}

// 4 Unique Biome Levels
const LEVELS = [
  {
    id: 0,
    name: "Sunlit Conservatory",
    biome: "Warm Glasshouse",
    hint: "Trace a closed loop around golden Solaris Ferns & Orchids. Avoid Bramble Thorns!",
    palette: {
      bgTop: "#123526",
      bgBottom: "#0a1e16",
      accent: "#e9b44c",
      particle: "rgba(255, 224, 130, 0.55)",
      trail: "#e9b44c",
    },
    wind: { x: 0, y: 0 },
    inkMax: 100,
    specimens: [
      { x: 0.25, y: 0.38, name: "Solaris Fern", color: "#f6c957", petals: 7 },
      { x: 0.72, y: 0.34, name: "Marigold Orchid", color: "#f28b50", petals: 5 },
      { x: 0.32, y: 0.72, name: "Amber Lotus", color: "#ffd166", petals: 8 },
      { x: 0.68, y: 0.70, name: "Sunburst Moss", color: "#7be495", petals: 6 },
    ],
    hazards: [
      { x: 0.50, y: 0.52, r: 28, name: "Bramble Thorn" },
      { x: 0.16, y: 0.58, r: 22, name: "Bramble Thorn" },
    ],
  },
  {
    id: 1,
    name: "Misty Cloudforest",
    biome: "Highland Canopy",
    hint: "Drifting mist obscures the canopy. Enclose Dewdrop Pitchers cleanly to conserve ink.",
    palette: {
      bgTop: "#163a3d",
      bgBottom: "#0c2224",
      accent: "#5ce1e6",
      particle: "rgba(180, 240, 245, 0.4)",
      trail: "#5ce1e6",
    },
    wind: { x: 8, y: 2 },
    inkMax: 90,
    specimens: [
      { x: 0.22, y: 0.32, name: "Dewdrop Pitcher", color: "#5ce1e6", petals: 6 },
      { x: 0.52, y: 0.28, name: "Mist Bromeliad", color: "#72efdd", petals: 7 },
      { x: 0.78, y: 0.52, name: "Cloud Lichen", color: "#a8f9ff", petals: 5 },
      { x: 0.42, y: 0.74, name: "Emerald Epiphyte", color: "#4fd19b", petals: 8 },
    ],
    hazards: [
      { x: 0.36, y: 0.50, r: 26, name: "Spore Nettle" },
      { x: 0.64, y: 0.68, r: 26, name: "Spore Nettle" },
      { x: 0.76, y: 0.28, r: 22, name: "Spore Nettle" },
    ],
  },
  {
    id: 2,
    name: "Bioluminescent Cavern",
    biome: "Subterranean Grotto",
    hint: "Lumina Spores pulse in the dark. Survey all 5 glowing fungi without touching Obsidian Spikes.",
    palette: {
      bgTop: "#131c38",
      bgBottom: "#090d1c",
      accent: "#a682ff",
      particle: "rgba(166, 130, 255, 0.5)",
      trail: "#c77dff",
    },
    wind: { x: -6, y: 4 },
    inkMax: 85,
    specimens: [
      { x: 0.20, y: 0.30, name: "Lumina Cap", color: "#c77dff", petals: 6 },
      { x: 0.50, y: 0.25, name: "Azure Mycelium", color: "#56cfe1", petals: 7 },
      { x: 0.80, y: 0.36, name: "Violet Morel", color: "#e0aaff", petals: 5 },
      { x: 0.28, y: 0.72, name: "Glow Truffle", color: "#80ffdb", petals: 8 },
      { x: 0.72, y: 0.74, name: "Starlight Fungi", color: "#f72585", petals: 6 },
    ],
    hazards: [
      { x: 0.38, y: 0.48, r: 26, name: "Obsidian Spike" },
      { x: 0.62, y: 0.50, r: 26, name: "Obsidian Spike" },
      { x: 0.50, y: 0.76, r: 24, name: "Obsidian Spike" },
    ],
  },
  {
    id: 3,
    name: "Alpine Canopy",
    biome: "Frostbound Peaks",
    hint: "Strong alpine gusts gently push your planimeter! Time your loops around Frost Hazards.",
    palette: {
      bgTop: "#1b3440",
      bgBottom: "#0e1d26",
      accent: "#ffd166",
      particle: "rgba(235, 248, 255, 0.55)",
      trail: "#ffd166",
    },
    wind: { x: 22, y: -6 },
    inkMax: 80,
    specimens: [
      { x: 0.24, y: 0.30, name: "Edelweiss Crown", color: "#f8f9fa", petals: 9 },
      { x: 0.74, y: 0.28, name: "Glacier Gentian", color: "#4cc9f0", petals: 5 },
      { x: 0.50, y: 0.52, name: "Alpine Saxifrage", color: "#ffd166", petals: 6 },
      { x: 0.26, y: 0.75, name: "Frost Lichen", color: "#80ffdb", petals: 7 },
      { x: 0.75, y: 0.72, name: "Summit Rose", color: "#ff758f", petals: 8 },
    ],
    hazards: [
      { x: 0.38, y: 0.34, r: 25, name: "Ice Briar" },
      { x: 0.62, y: 0.38, r: 25, name: "Ice Briar" },
      { x: 0.38, y: 0.68, r: 25, name: "Ice Briar" },
      { x: 0.64, y: 0.66, r: 25, name: "Ice Briar" },
    ],
  },
];

// Game State
let currentLevelIdx = 0;
let isPlaying = false;
let isDrawing = false;
let ink = 100;
let trail = [];
let ripples = [];
let particles = [];
let specimens = [];
let hazards = [];
let lastAreaCm2 = 0;
let totalLoops = 0;
let animTime = 0;
let lastTimestamp = 0;

// Resize & HiDPI setup
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", () => {
  resizeCanvas();
  if (isPlaying) loadLevel(currentLevelIdx, false);
});
resizeCanvas();

// Build Level Select Cards
function renderLevelGrid() {
  levelGrid.innerHTML = "";
  LEVELS.forEach((lvl, idx) => {
    const card = document.createElement("div");
    card.className = `level-card ${idx === currentLevelIdx ? "active" : ""}`;
    card.innerHTML = `
      <div class="level-num">Level ${idx + 1}</div>
      <div class="level-name">${lvl.name}</div>
      <div class="level-biome">${lvl.biome}</div>
    `;
    card.addEventListener("click", () => {
      currentLevelIdx = idx;
      renderLevelGrid();
      playChime(440 + idx * 60, 0.15, "triangle", 0.05);
    });
    levelGrid.appendChild(card);
  });
}
renderLevelGrid();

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

  hazards = lvl.hazards.map((hz) => ({
    ...hz,
    px: hz.x * w,
    py: hz.y * h,
  }));

  if (resetStats) {
    ink = lvl.inkMax;
    lastAreaCm2 = 0;
    totalLoops = 0;
    trail = [];
    ripples = [];
  }

  initParticles(50);
  updateHUD();
}

function updateHUD() {
  const lvl = LEVELS[currentLevelIdx];
  const collected = specimens.filter((s) => s.collected).length;
  levelSubtitle.textContent = `Level ${currentLevelIdx + 1}: ${lvl.name}`;
  specimenCountEl.textContent = `${collected} / ${specimens.length}`;
  inkBarEl.style.width = `${Math.max(0, (ink / lvl.inkMax) * 100)}%`;
  areaReadoutEl.textContent = `${lastAreaCm2.toFixed(1)} cm²`;
  hintTextEl.textContent = lvl.hint;
}

// Geometry: Shoelace formula for polygon area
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

function spawnRipple(x, y, color) {
  ripples.push({ x, y, r: 8, maxR: 75, alpha: 0.9, color });
}

function completeLoop() {
  if (trail.length < 8) {
    trail = [];
    return;
  }

  const areaPx = computePolygonArea(trail);
  const areaCm2 = areaPx / 1200; // Scale pixels to botanical cm²
  lastAreaCm2 = areaCm2;
  totalLoops++;

  let newlyCollected = 0;
  specimens.forEach((s) => {
    if (!s.collected && pointInPolygon(s.px, s.py, trail)) {
      s.collected = true;
      newlyCollected++;
      spawnRipple(s.px, s.py, s.color);
    }
  });

  if (newlyCollected > 0) {
    playChime(587.33 + newlyCollected * 80, 0.35, "sine", 0.1);
    ink = Math.min(LEVELS[currentLevelIdx].inkMax, ink + newlyCollected * 15);
  } else {
    playChime(320, 0.15, "triangle", 0.04);
  }

  trail = [];
  updateHUD();

  // Check win condition
  if (specimens.every((s) => s.collected)) {
    isPlaying = false;
    playChime(783.99, 0.45, "sine", 0.12);
    completeTitle.textContent = `${LEVELS[currentLevelIdx].name} Cataloged`;
    completeStats.textContent = `All ${specimens.length} specimens surveyed in ${totalLoops} loop(s). Last measured area: ${lastAreaCm2.toFixed(1)} cm².`;
    btnNextLevel.style.display = currentLevelIdx < LEVELS.length - 1 ? "inline-block" : "none";
    overlayComplete.classList.remove("hidden");
  }
}

// Pointer Input
function getPointerPos(e) {
  const rect = canvas.getBoundingClientRect();
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const clientY = e.touches ? e.touches[0].clientY : e.clientY;
  return { x: clientX - rect.left, y: clientY - rect.top };
}

function startDraw(e) {
  if (!isPlaying || ink <= 0) return;
  isDrawing = true;
  const pos = getPointerPos(e);
  trail = [pos];
}

function moveDraw(e) {
  if (!isPlaying || !isDrawing) return;
  const pos = getPointerPos(e);
  const last = trail[trail.length - 1];
  const dist = Math.hypot(pos.x - last.x, pos.y - last.y);

  if (dist < 6) return;

  // Check hazard collision
  for (const hz of hazards) {
    if (Math.hypot(pos.x - hz.px, pos.y - hz.py) < hz.r) {
      isDrawing = false;
      trail = [];
      ink = Math.max(0, ink - 18);
      spawnRipple(hz.px, hz.py, "#e06d53");
      playChime(180, 0.3, "sawtooth", 0.08);
      updateHUD();
      return;
    }
  }

  // Apply biome wind drift
  const wind = LEVELS[currentLevelIdx].wind;
  trail.push({
    x: pos.x + wind.x * 0.04,
    y: pos.y + wind.y * 0.04,
  });

  ink = Math.max(0, ink - dist * 0.045);
  updateHUD();

  if (ink <= 0) {
    isDrawing = false;
    completeLoop();
  }
}

function endDraw() {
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

btnNextLevel.addEventListener("click", () => {
  overlayComplete.classList.add("hidden");
  isPlaying = true;
  loadLevel(Math.min(LEVELS.length - 1, currentLevelIdx + 1), true);
});

btnAudio.addEventListener("click", () => {
  audioEnabled = !audioEnabled;
  btnAudio.textContent = audioEnabled ? "🔊" : "🔇";
});

// Rendering Helpers
function drawBackground(lvl, w, h) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, lvl.palette.bgTop);
  grad.addColorStop(1, lvl.palette.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle botanical grid lines
  ctx.strokeStyle = "rgba(255, 255, 255, 0.035)";
  ctx.lineWidth = 1;
  const step = 64;
  for (let x = 0; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Sunbeams for Conservatory
  if (lvl.id === 0) {
    ctx.save();
    const beamGrad = ctx.createLinearGradient(w * 0.2, 0, w * 0.6, h);
    beamGrad.addColorStop(0, "rgba(255, 232, 160, 0.09)");
    beamGrad.addColorStop(1, "rgba(255, 232, 160, 0)");
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.15, 0);
    ctx.lineTo(w * 0.42, 0);
    ctx.lineTo(w * 0.72, h);
    ctx.lineTo(w * 0.35, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawSpecimen(s, t) {
  const sway = Math.sin(t * 2 + s.pulse) * 3;
  ctx.save();
  ctx.translate(s.px, s.py);

  // Glow
  const glowR = s.collected ? 20 : 34 + Math.sin(t * 3 + s.pulse) * 5;
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, glowR);
  glow.addColorStop(0, s.collected ? "rgba(79, 209, 155, 0.45)" : `${s.color}55`);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Petals
  ctx.rotate(sway * 0.03);
  for (let i = 0; i < s.petals; i++) {
    ctx.save();
    ctx.rotate((Math.PI * 2 * i) / s.petals);
    ctx.fillStyle = s.collected ? "#4fd19b" : s.color;
    ctx.globalAlpha = s.collected ? 0.55 : 0.9;
    ctx.beginPath();
    ctx.ellipse(0, -11, 5, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Center core
  ctx.fillStyle = s.collected ? "#f4efe6" : "#132219";
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawHazard(hz, t) {
  ctx.save();
  ctx.translate(hz.px, hz.py);
  ctx.rotate(t * 0.35);

  ctx.fillStyle = "rgba(224, 109, 83, 0.18)";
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

// Main Animation Loop
function loop(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000 || 0.016);
  lastTimestamp = timestamp;
  animTime += dt;

  const w = window.innerWidth;
  const h = window.innerHeight;
  const lvl = LEVELS[currentLevelIdx];

  drawBackground(lvl, w, h);

  // Update & draw ambient particles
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

  // Draw hazards & specimens
  hazards.forEach((hz) => drawHazard(hz, animTime));
  specimens.forEach((s) => drawSpecimen(s, animTime));

  // Draw ripples
  for (let i = ripples.length - 1; i >= 0; i--) {
    const rp = ripples[i];
    rp.r += 110 * dt;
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

  // Draw active planimeter trail
  if (trail.length > 1) {
    ctx.save();
    ctx.strokeStyle = lvl.palette.trail;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.shadowColor = lvl.palette.trail;
    ctx.shadowBlur = 10;

    ctx.beginPath();
    ctx.moveTo(trail[0].x, trail[0].y);
    for (let i = 1; i < trail.length; i++) {
      ctx.lineTo(trail[i].x, trail[i].y);
    }
    ctx.stroke();

    // Closing preview line
    ctx.setLineDash([5, 6]);
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(trail[trail.length - 1].x, trail[trail.length - 1].y);
    ctx.lineTo(trail[0].x, trail[0].y);
    ctx.stroke();
    ctx.restore();
  }

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
