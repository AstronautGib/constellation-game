// ---------------------------------------------------------
// constellation-game — core loop (MVP, keyboard controls)
//
// This file owns: canvas sizing, the cat's jetpack physics,
// background starfield, constellation star placement, and
// collision/collection logic. RL integration will hook in
// later by driving the same `applyThrust` control surface
// instead of keyboard input.
// ---------------------------------------------------------

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const fuelFillEl = document.getElementById('fuel-fill');
const starCountEl = document.getElementById('star-count');
const titleScreen = document.getElementById('title-screen');
const completeScreen = document.getElementById('complete-screen');
const completeSubtitle = document.getElementById('complete-subtitle');
const startButton = document.getElementById('start-button');
const nextButton = document.getElementById('next-button');

let width, height;
function resize() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// ---------------- Constellations ----------------
// Each constellation is a set of points in normalized (0-1) space,
// in the order the cat must collect them to "draw" the shape.
const CONSTELLATIONS = [
  {
    name: 'Ursa Minor',
    points: [
      [0.20, 0.30], [0.28, 0.38], [0.36, 0.34],
      [0.44, 0.42], [0.50, 0.30], [0.58, 0.22], [0.62, 0.32]
    ],
    facts: [
      'Ursa Minor means "Little Bear" in Latin.',
      'Its brightest star, Polaris, sits almost directly above Earth\'s north pole.',
      'Because Polaris barely moves in the sky, sailors have used it for navigation for centuries.'
    ]
  },
  {
    name: 'Orion',
    points: [
      [0.30, 0.20], [0.70, 0.20],
      [0.45, 0.45], [0.55, 0.45],
      [0.35, 0.75], [0.50, 0.75], [0.65, 0.75]
    ],
    facts: [
      'Orion is named after a hunter in Greek mythology.',
      'Its three-star "belt" is one of the most recognizable patterns in the night sky.',
      'The Orion Nebula, visible to the naked eye, is a stellar nursery where new stars are forming right now.'
    ]
  }
];

let constellationIndex = 0;
let stars = [];
let collectedCount = 0;

function loadConstellation(index) {
  const c = CONSTELLATIONS[index % CONSTELLATIONS.length];
  stars = c.points.map(([nx, ny]) => ({
    x: nx * width,
    y: ny * height,
    collected: false,
    pulse: Math.random() * Math.PI * 2
  }));
  collectedCount = 0;
  updateHud();
}

// ---------------- Background starfield (decorative) ----------------
const bgStars = Array.from({ length: 140 }, () => ({
  x: Math.random(),
  y: Math.random(),
  r: Math.random() * 1.4 + 0.3,
  twinkle: Math.random() * Math.PI * 2
}));

// ---------------- The cat ----------------
const cat = {
  x: 0, y: 0,
  vx: 0, vy: 0,
  radius: 16,
  fuel: 100,
  maxFuel: 100,
  thrustPower: 0.45,
  damping: 0.985,     // space drift: velocity decays slowly rather than stopping
  drift: 0.02,         // faint downward drift so idling isn't perfectly static
  thrusting: false
};

function resetCat() {
  cat.x = width * 0.1;
  cat.y = height * 0.85;
  cat.vx = 0;
  cat.vy = 0;
  cat.fuel = cat.maxFuel;
}

// ---------------- Input ----------------
const keys = { left: false, right: false, thrust: false };

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp') keys.thrust = true;
  if (e.code === 'ArrowLeft') keys.left = true;
  if (e.code === 'ArrowRight') keys.right = true;
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp') keys.thrust = false;
  if (e.code === 'ArrowLeft') keys.left = false;
  if (e.code === 'ArrowRight') keys.right = false;
});

// Control surface RL / any external controller can call instead of keys.
// dx, dy in [-1, 1]; thrust in [0, 1].
function applyThrust(dx, dy, thrust) {
  if (cat.fuel <= 0) return;
  cat.vx += dx * cat.thrustPower * thrust;
  cat.vy += dy * cat.thrustPower * thrust;
  cat.fuel = Math.max(0, cat.fuel - thrust * 0.6);
}

// ---------------- Game state ----------------
let running = false;

function startGame() {
  titleScreen.classList.add('hidden');
  completeScreen.classList.add('hidden');
  loadConstellation(constellationIndex);
  resetCat();
  running = true;
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

startButton.addEventListener('click', startGame);
nextButton.addEventListener('click', () => {
  constellationIndex++;
  startGame();
});

// ---------------- Update ----------------
let lastTime = 0;

function update(dt) {
  let dx = 0, dy = 0;
  if (keys.left) dx -= 1;
  if (keys.right) dx += 1;
  if (keys.thrust) dy -= 1;

  const thrusting = keys.thrust || keys.left || keys.right;
  if (thrusting && cat.fuel > 0) {
    applyThrust(dx, dy, 1);
  } else if (cat.fuel < cat.maxFuel) {
    cat.fuel = Math.min(cat.maxFuel, cat.fuel + 0.08); // slow passive regen
  }

  cat.vy += cat.drift;          // faint drift, not real gravity
  cat.vx *= cat.damping;
  cat.vy *= cat.damping;
  cat.x += cat.vx;
  cat.y += cat.vy;

  // Keep the cat on screen (soft bounce)
  if (cat.x < cat.radius) { cat.x = cat.radius; cat.vx *= -0.4; }
  if (cat.x > width - cat.radius) { cat.x = width - cat.radius; cat.vx *= -0.4; }
  if (cat.y < cat.radius) { cat.y = cat.radius; cat.vy *= -0.4; }
  if (cat.y > height - cat.radius) { cat.y = height - cat.radius; cat.vy *= -0.4; }

  // Collect the next uncollected star only if it's next in sequence
  const nextStar = stars.find(s => !s.collected);
  if (nextStar) {
    const d = Math.hypot(cat.x - nextStar.x, cat.y - nextStar.y);
    if (d < cat.radius + 10) {
      nextStar.collected = true;
      collectedCount++;
      updateHud();
      if (collectedCount === stars.length) {
        onConstellationComplete();
      }
    }
  }

  updateFuelBar();
}

function onConstellationComplete() {
  running = false;
  completeSubtitle.textContent =
    `${CONSTELLATIONS[constellationIndex % CONSTELLATIONS.length].name} charted.`;
  completeScreen.classList.remove('hidden');
}

function updateHud() {
  starCountEl.textContent = `${collectedCount} / ${stars.length}`;
}

function updateFuelBar() {
  const pct = (cat.fuel / cat.maxFuel) * 100;
  fuelFillEl.style.width = `${pct}%`;
  fuelFillEl.style.background = pct < 25 ? 'var(--danger)' : 'var(--flame)';
}

// ---------------- Draw ----------------
function draw(time) {
  ctx.clearRect(0, 0, width, height);

  // decorative background starfield
  ctx.save();
  for (const s of bgStars) {
    const twinkle = 0.5 + 0.5 * Math.sin(time * 0.001 + s.twinkle);
    ctx.globalAlpha = 0.3 + twinkle * 0.5;
    ctx.fillStyle = '#F4F1EA';
    ctx.beginPath();
    ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // constellation glow-thread between collected stars, in order (signature element)
  const collected = stars.filter(s => s.collected);
  if (collected.length > 1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(110, 231, 216, 0.8)';
    ctx.shadowColor = '#6EE7D8';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(collected[0].x, collected[0].y);
    for (let i = 1; i < collected.length; i++) {
      ctx.lineTo(collected[i].x, collected[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // constellation stars
  for (const s of stars) {
    const pulse = 0.6 + 0.4 * Math.sin(time * 0.003 + s.pulse);
    ctx.save();
    ctx.fillStyle = s.collected ? '#6EE7D8' : '#F4F1EA';
    ctx.globalAlpha = s.collected ? 0.9 : 0.4 + pulse * 0.3;
    ctx.shadowColor = s.collected ? '#6EE7D8' : '#F4F1EA';
    ctx.shadowBlur = s.collected ? 10 : 6;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.collected ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // the cat (placeholder: triangle body + flame when thrusting)
  ctx.save();
  ctx.translate(cat.x, cat.y);

  if (keys.thrust && cat.fuel > 0) {
    ctx.beginPath();
    ctx.fillStyle = '#FF7A45';
    ctx.moveTo(-6, cat.radius);
    ctx.lineTo(6, cat.radius);
    ctx.lineTo(0, cat.radius + 14 + Math.random() * 6);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#F4F1EA';
  ctx.beginPath();
  ctx.arc(0, 0, cat.radius, 0, Math.PI * 2);
  ctx.fill();

  // ears (very placeholder — swap for a sprite later)
  ctx.beginPath();
  ctx.moveTo(-cat.radius * 0.6, -cat.radius * 0.7);
  ctx.lineTo(-cat.radius * 0.9, -cat.radius * 1.5);
  ctx.lineTo(-cat.radius * 0.1, -cat.radius * 0.9);
  ctx.closePath();
  ctx.moveTo(cat.radius * 0.6, -cat.radius * 0.7);
  ctx.lineTo(cat.radius * 0.9, -cat.radius * 1.5);
  ctx.lineTo(cat.radius * 0.1, -cat.radius * 0.9);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

// ---------------- Loop ----------------
function loop(time) {
  if (!running) return;
  const dt = time - lastTime;
  lastTime = time;
  update(dt);
  draw(time);
  requestAnimationFrame(loop);
}

// Render a static frame behind the title screen before launch
loadConstellation(0);
resetCat();
draw(0);