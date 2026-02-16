/**
 * Endless Runner Game Engine
 *
 * This is the CAPSTONE — combining concepts from the entire course:
 * - Canvas rendering (Project 3: Pong)
 * - Game loop pattern (Project 3: Pong, Project 11: Space Shooter)
 * - Collision detection (Project 3, 10, 11)
 * - Procedural generation (Project 10: Dungeon Crawler)
 * - State management (all React projects)
 * - Class-like organization (Project 11: Python OOP → JS modules)
 */

// ---- CONSTANTS ----
const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 600;
const LANE_COUNT = 3;
const LANE_WIDTH = CANVAS_WIDTH / LANE_COUNT;
const PLAYER_WIDTH = 40;
const PLAYER_HEIGHT = 50;
const GROUND_Y = CANVAS_HEIGHT - 80;

// Colors
const COLORS = {
  sky: "#0f172a",
  ground: "#1e293b",
  lane: "#334155",
  laneLine: "#475569",
  player: "#22d3ee",
  playerGlow: "rgba(34, 211, 238, 0.3)",
  obstacle: "#ef4444",
  obstacleDark: "#991b1b",
  coin: "#fbbf24",
  coinGlow: "rgba(251, 191, 36, 0.4)",
  powerShield: "#22c55e",
  powerMagnet: "#a855f7",
  powerMultiplier: "#f97316",
  trap: "#dc2626",
  speedBoost: "#3b82f6",
  text: "#e2e8f0",
};

// ---- GAME STATE ----
// Using a plain object (not React state) for 60fps performance
function createGameState() {
  return {
    // Player
    player: {
      lane: 1, // 0, 1, 2 (left, center, right)
      targetX: LANE_WIDTH * 1 + LANE_WIDTH / 2,
      x: LANE_WIDTH * 1 + LANE_WIDTH / 2,
      y: GROUND_Y - PLAYER_HEIGHT,
      jumping: false,
      jumpVelocity: 0,
      baseY: GROUND_Y - PLAYER_HEIGHT,
      sliding: false,
      slideTimer: 0,
    },

    // Game
    score: 0,
    distance: 0,
    coins: 0,
    speed: 4,
    baseSpeed: 4,
    maxSpeed: 12,
    running: true,
    gameOver: false,

    // Entities
    obstacles: [],
    coinEntities: [],
    powerUps: [],
    particles: [],
    groundLines: [],

    // Power-up states
    shield: false,
    shieldTimer: 0,
    magnet: false,
    magnetTimer: 0,
    multiplier: 1,
    multiplierTimer: 0,

    // Spawning
    spawnTimer: 0,
    spawnInterval: 60, // frames between spawns
    coinSpawnTimer: 0,
    powerUpSpawnTimer: 0,

    // Animation
    frame: 0,
    runCycle: 0,
  };
}

// ---- LANE HELPERS ----
function laneX(lane) {
  return LANE_WIDTH * lane + LANE_WIDTH / 2;
}

// ---- SPAWN FUNCTIONS (Procedural generation!) ----

function spawnObstacle(state) {
  const lane = Math.floor(Math.random() * LANE_COUNT);
  const types = ["barrier", "tall_barrier"];
  if (state.speed > 6) types.push("moving");
  if (state.speed > 8) types.push("trap");

  const type = types[Math.floor(Math.random() * types.length)];

  const obs = {
    type,
    lane,
    x: laneX(lane),
    y: -60,
    width: type === "trap" ? LANE_WIDTH - 20 : 50,
    height: type === "tall_barrier" ? 60 : type === "trap" ? 15 : 40,
    movingDir: type === "moving" ? (Math.random() > 0.5 ? 1 : -1) : 0,
  };

  state.obstacles.push(obs);
}

function spawnCoinRow(state) {
  const lane = Math.floor(Math.random() * LANE_COUNT);
  const count = 3 + Math.floor(Math.random() * 3);
  for (let i = 0; i < count; i++) {
    state.coinEntities.push({
      lane,
      x: laneX(lane),
      y: -40 - i * 35,
      radius: 10,
      collected: false,
      bobOffset: Math.random() * Math.PI * 2,
    });
  }
}

function spawnPowerUp(state) {
  const lane = Math.floor(Math.random() * LANE_COUNT);
  const types = ["shield", "magnet", "multiplier", "speed_boost"];
  const type = types[Math.floor(Math.random() * types.length)];

  state.powerUps.push({
    type,
    lane,
    x: laneX(lane),
    y: -40,
    radius: 15,
    bobOffset: Math.random() * Math.PI * 2,
  });
}

function spawnParticle(state, x, y, color) {
  for (let i = 0; i < 6; i++) {
    state.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 4,
      vy: (Math.random() - 0.5) * 4 - 2,
      life: 30,
      maxLife: 30,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

// ---- COLLISION DETECTION (AABB — same as Pong!) ----
function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function circleRectOverlap(cx, cy, cr, rx, ry, rw, rh) {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < cr * cr;
}

// ---- UPDATE (runs every frame) ----
function update(state) {
  if (state.gameOver) return state;

  state.frame++;
  state.runCycle += 0.15;
  state.distance += state.speed * 0.1;
  state.score += Math.floor(state.speed * 0.5) * state.multiplier;

  // Increase speed over time (difficulty scaling!)
  if (state.frame % 120 === 0 && state.speed < state.maxSpeed) {
    state.speed += 0.15;
  }

  // ---- PLAYER MOVEMENT (smooth lane switching) ----
  state.player.targetX = laneX(state.player.lane);
  const dx = state.player.targetX - state.player.x;
  state.player.x += dx * 0.2; // Lerp — smooth interpolation

  // Jumping (same physics as Pong ball — velocity + gravity)
  if (state.player.jumping) {
    state.player.y += state.player.jumpVelocity;
    state.player.jumpVelocity += 0.6; // Gravity
    if (state.player.y >= state.player.baseY) {
      state.player.y = state.player.baseY;
      state.player.jumping = false;
      state.player.jumpVelocity = 0;
    }
  }

  // Sliding
  if (state.player.sliding) {
    state.player.slideTimer--;
    if (state.player.slideTimer <= 0) {
      state.player.sliding = false;
    }
  }

  // ---- POWER-UP TIMERS ----
  if (state.shield) {
    state.shieldTimer--;
    if (state.shieldTimer <= 0) state.shield = false;
  }
  if (state.magnet) {
    state.magnetTimer--;
    if (state.magnetTimer <= 0) state.magnet = false;
  }
  if (state.multiplier > 1) {
    state.multiplierTimer--;
    if (state.multiplierTimer <= 0) state.multiplier = 1;
  }

  // ---- SPAWNING ----
  state.spawnTimer++;
  state.coinSpawnTimer++;
  state.powerUpSpawnTimer++;

  // Decrease spawn interval as speed increases (more obstacles at higher speed)
  const currentInterval = Math.max(30, state.spawnInterval - Math.floor(state.speed * 2));

  if (state.spawnTimer >= currentInterval) {
    state.spawnTimer = 0;
    spawnObstacle(state);
  }
  if (state.coinSpawnTimer >= 45) {
    state.coinSpawnTimer = 0;
    spawnCoinRow(state);
  }
  if (state.powerUpSpawnTimer >= 300 + Math.floor(Math.random() * 200)) {
    state.powerUpSpawnTimer = 0;
    spawnPowerUp(state);
  }

  // ---- MOVE ENTITIES DOWN ----
  const playerW = PLAYER_WIDTH;
  const playerH = state.player.sliding ? PLAYER_HEIGHT / 2 : PLAYER_HEIGHT;
  const playerX = state.player.x - playerW / 2;
  const playerY = state.player.sliding
    ? state.player.y + PLAYER_HEIGHT / 2
    : state.player.y;

  // Obstacles
  state.obstacles = state.obstacles.filter((obs) => {
    obs.y += state.speed;

    // Moving obstacles sway between lanes
    if (obs.movingDir) {
      obs.x += obs.movingDir * 1.5;
      if (obs.x > CANVAS_WIDTH - 30 || obs.x < 30) obs.movingDir *= -1;
    }

    // Collision with player
    const obsX = obs.x - obs.width / 2;
    if (rectsOverlap(playerX, playerY, playerW, playerH, obsX, obs.y, obs.width, obs.height)) {
      if (state.shield) {
        state.shield = false;
        spawnParticle(state, obs.x, obs.y, COLORS.powerShield);
        return false; // Destroy obstacle
      }
      if (obs.type === "trap" && state.player.jumping) {
        return true; // Jump over traps
      }
      state.gameOver = true;
      spawnParticle(state, state.player.x, state.player.y, COLORS.obstacle);
    }

    return obs.y < CANVAS_HEIGHT + 60;
  });

  // Coins
  state.coinEntities = state.coinEntities.filter((coin) => {
    coin.y += state.speed;

    // Magnet effect — pull coins toward player
    if (state.magnet && !coin.collected) {
      const cdx = state.player.x - coin.x;
      const cdy = state.player.y - coin.y;
      const dist = Math.sqrt(cdx * cdx + cdy * cdy);
      if (dist < 150) {
        coin.x += (cdx / dist) * 5;
        coin.y += (cdy / dist) * 5;
      }
    }

    // Collection
    if (
      !coin.collected &&
      circleRectOverlap(coin.x, coin.y, coin.radius, playerX, playerY, playerW, playerH)
    ) {
      coin.collected = true;
      state.coins += 1 * state.multiplier;
      state.score += 50 * state.multiplier;
      spawnParticle(state, coin.x, coin.y, COLORS.coin);
      return false;
    }

    return coin.y < CANVAS_HEIGHT + 40;
  });

  // Power-ups
  state.powerUps = state.powerUps.filter((pu) => {
    pu.y += state.speed;

    if (circleRectOverlap(pu.x, pu.y, pu.radius, playerX, playerY, playerW, playerH)) {
      if (pu.type === "shield") {
        state.shield = true;
        state.shieldTimer = 300; // 5 seconds at 60fps
        spawnParticle(state, pu.x, pu.y, COLORS.powerShield);
      } else if (pu.type === "magnet") {
        state.magnet = true;
        state.magnetTimer = 360;
        spawnParticle(state, pu.x, pu.y, COLORS.powerMagnet);
      } else if (pu.type === "multiplier") {
        state.multiplier = 2;
        state.multiplierTimer = 300;
        spawnParticle(state, pu.x, pu.y, COLORS.powerMultiplier);
      } else if (pu.type === "speed_boost") {
        state.speed = Math.min(state.maxSpeed, state.speed + 2);
        spawnParticle(state, pu.x, pu.y, COLORS.speedBoost);
      }
      return false;
    }

    return pu.y < CANVAS_HEIGHT + 40;
  });

  // Particles
  state.particles = state.particles.filter((p) => {
    p.x += p.vx;
    p.y += p.vy;
    p.life--;
    return p.life > 0;
  });

  // Ground lines (scrolling road effect)
  if (state.frame % 8 === 0) {
    state.groundLines.push({ y: GROUND_Y });
  }
  state.groundLines = state.groundLines.filter((line) => {
    line.y += state.speed;
    return line.y < CANVAS_HEIGHT;
  });

  return state;
}

// ---- DRAW (renders everything to Canvas) ----
function draw(ctx, state) {
  const W = CANVAS_WIDTH;
  const H = CANVAS_HEIGHT;

  // ---- SKY ----
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, "#020617");
  gradient.addColorStop(0.6, "#0f172a");
  gradient.addColorStop(1, "#1e293b");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  // ---- STARS (parallax background) ----
  ctx.fillStyle = "rgba(255,255,255,0.3)";
  for (let i = 0; i < 30; i++) {
    const sx = (i * 47 + state.frame * 0.1) % W;
    const sy = (i * 73 + state.frame * 0.2) % (H * 0.6);
    ctx.fillRect(sx, sy, 1, 1);
  }

  // ---- GROUND / ROAD ----
  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);

  // Lane dividers
  ctx.strokeStyle = COLORS.laneLine;
  ctx.lineWidth = 1;
  ctx.setLineDash([15, 15]);
  for (let i = 1; i < LANE_COUNT; i++) {
    const lx = i * LANE_WIDTH;
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx, GROUND_Y);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Scrolling ground lines
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 2;
  state.groundLines.forEach((line) => {
    ctx.beginPath();
    ctx.moveTo(20, line.y);
    ctx.lineTo(W - 20, line.y);
    ctx.stroke();
  });

  // ---- OBSTACLES ----
  state.obstacles.forEach((obs) => {
    const ox = obs.x - obs.width / 2;
    if (obs.type === "trap") {
      // Spikes
      ctx.fillStyle = COLORS.trap;
      for (let i = 0; i < 4; i++) {
        const spikeX = ox + i * (obs.width / 4);
        ctx.beginPath();
        ctx.moveTo(spikeX, obs.y + obs.height);
        ctx.lineTo(spikeX + obs.width / 8, obs.y);
        ctx.lineTo(spikeX + obs.width / 4, obs.y + obs.height);
        ctx.fill();
      }
    } else if (obs.type === "moving") {
      // Moving obstacle (glowing)
      ctx.fillStyle = "#f97316";
      ctx.fillRect(ox, obs.y, obs.width, obs.height);
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 2;
      ctx.strokeRect(ox, obs.y, obs.width, obs.height);
    } else {
      // Standard barrier
      ctx.fillStyle = COLORS.obstacle;
      ctx.fillRect(ox, obs.y, obs.width, obs.height);
      ctx.fillStyle = COLORS.obstacleDark;
      ctx.fillRect(ox + 4, obs.y + 4, obs.width - 8, obs.height - 8);
      // X pattern
      ctx.strokeStyle = "#fca5a5";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ox + 8, obs.y + 8);
      ctx.lineTo(ox + obs.width - 8, obs.y + obs.height - 8);
      ctx.moveTo(ox + obs.width - 8, obs.y + 8);
      ctx.lineTo(ox + 8, obs.y + obs.height - 8);
      ctx.stroke();
    }
  });

  // ---- COINS ----
  state.coinEntities.forEach((coin) => {
    const bob = Math.sin(state.frame * 0.08 + coin.bobOffset) * 3;
    // Glow
    ctx.fillStyle = COLORS.coinGlow;
    ctx.beginPath();
    ctx.arc(coin.x, coin.y + bob, coin.radius + 4, 0, Math.PI * 2);
    ctx.fill();
    // Coin
    ctx.fillStyle = COLORS.coin;
    ctx.beginPath();
    ctx.arc(coin.x, coin.y + bob, coin.radius, 0, Math.PI * 2);
    ctx.fill();
    // Inner circle
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.arc(coin.x, coin.y + bob, coin.radius - 3, 0, Math.PI * 2);
    ctx.fill();
  });

  // ---- POWER-UPS ----
  state.powerUps.forEach((pu) => {
    const bob = Math.sin(state.frame * 0.06 + pu.bobOffset) * 4;
    let color;
    let label;
    if (pu.type === "shield") { color = COLORS.powerShield; label = "🛡"; }
    else if (pu.type === "magnet") { color = COLORS.powerMagnet; label = "🧲"; }
    else if (pu.type === "multiplier") { color = COLORS.powerMultiplier; label = "x2"; }
    else { color = COLORS.speedBoost; label = "⚡"; }

    // Glow
    ctx.fillStyle = color + "40";
    ctx.beginPath();
    ctx.arc(pu.x, pu.y + bob, pu.radius + 6, 0, Math.PI * 2);
    ctx.fill();
    // Circle
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(pu.x, pu.y + bob, pu.radius, 0, Math.PI * 2);
    ctx.fill();
    // Label
    ctx.fillStyle = "#fff";
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, pu.x, pu.y + bob);
  });

  // ---- PARTICLES ----
  state.particles.forEach((p) => {
    const alpha = p.life / p.maxLife;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  });
  ctx.globalAlpha = 1;

  // ---- PLAYER ----
  const px = state.player.x;
  const py = state.player.y;

  if (state.player.sliding) {
    // Sliding — flat rectangle
    ctx.fillStyle = COLORS.player;
    ctx.fillRect(px - PLAYER_WIDTH / 2, py + PLAYER_HEIGHT / 2, PLAYER_WIDTH, PLAYER_HEIGHT / 2);
  } else {
    // Running player (triangle/rocket shape)
    ctx.fillStyle = COLORS.playerGlow;
    ctx.beginPath();
    ctx.arc(px, py + PLAYER_HEIGHT / 2, 30, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLORS.player;
    ctx.beginPath();
    ctx.moveTo(px, py); // top
    ctx.lineTo(px - PLAYER_WIDTH / 2, py + PLAYER_HEIGHT); // bottom left
    ctx.lineTo(px + PLAYER_WIDTH / 2, py + PLAYER_HEIGHT); // bottom right
    ctx.closePath();
    ctx.fill();

    // Inner detail
    ctx.fillStyle = "#0e7490";
    ctx.beginPath();
    ctx.moveTo(px, py + 10);
    ctx.lineTo(px - 12, py + PLAYER_HEIGHT - 5);
    ctx.lineTo(px + 12, py + PLAYER_HEIGHT - 5);
    ctx.closePath();
    ctx.fill();

    // Thruster flame (animated)
    const flameSize = 8 + Math.sin(state.frame * 0.5) * 4;
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.moveTo(px - 8, py + PLAYER_HEIGHT);
    ctx.lineTo(px, py + PLAYER_HEIGHT + flameSize);
    ctx.lineTo(px + 8, py + PLAYER_HEIGHT);
    ctx.closePath();
    ctx.fill();
  }

  // Shield aura
  if (state.shield) {
    ctx.strokeStyle = COLORS.powerShield;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.5 + Math.sin(state.frame * 0.1) * 0.3;
    ctx.beginPath();
    ctx.arc(px, py + PLAYER_HEIGHT / 2, 35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

// ---- INPUT HANDLING ----
function handleInput(state, action) {
  if (state.gameOver) return;

  switch (action) {
    case "left":
      if (state.player.lane > 0) state.player.lane--;
      break;
    case "right":
      if (state.player.lane < LANE_COUNT - 1) state.player.lane++;
      break;
    case "jump":
      if (!state.player.jumping) {
        state.player.jumping = true;
        state.player.jumpVelocity = -12;
      }
      break;
    case "slide":
      if (!state.player.jumping) {
        state.player.sliding = true;
        state.player.slideTimer = 30;
      }
      break;
  }
}

// ---- EXPORTS ----
export {
  createGameState,
  update,
  draw,
  handleInput,
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
};
