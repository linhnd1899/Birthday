/**
 * Summoner's Rift-inspired arena map
 * Blue base SW · Red base NE · 3 lanes · diagonal river · Baron/Dragon pits
 */

const TILE = 64;

const TILE_COLORS = {
  grass: ['#3d7a36', '#357030', '#2d6328'],
  brush: ['#2a5c24', '#245020', '#1e441c'],
  lane: ['#c4a574', '#b8956a', '#a88458'],
  river: ['#3d9be0', '#3589c9', '#2d78b2'],
  base_blue: ['#5b8fd4', '#4a7fbf', '#3d6fa8'],
  base_red: ['#c45b5b', '#b04a4a', '#9c3d3d'],
  pit_baron: ['#4a3d6b', '#3d335c', '#322a4d'],
  pit_dragon: ['#6b4a3d', '#5c3d33', '#4d322a'],
};

const MAP = {
  size: 2400,
  blueSpawn: { x: 560, y: 1980 },
  redSpawn: { x: 1920, y: 480 },
  bossSpawn: { x: 860, y: 640 },
  baronPit: { x: 860, y: 640, r: 110 },
  dragonPit: { x: 1540, y: 1760, r: 110 },
};

export function createArenaMap(size = MAP.size) {
  const cols = Math.floor(size / TILE);
  const rows = Math.floor(size / TILE);
  const tiles = [];

  for (let ty = 0; ty < rows; ty++) {
    for (let tx = 0; tx < cols; tx++) {
      const cx = tx * TILE + TILE / 2;
      const cy = ty * TILE + TILE / 2;
      tiles.push({
        tx,
        ty,
        x: tx * TILE,
        y: ty * TILE,
        kind: classifyTile(cx, cy, size),
      });
    }
  }

  const obstacles = buildObstacles(size);

  return {
    size,
    tileSize: TILE,
    tiles,
    obstacles,
    cols,
    rows,
    blueSpawn: { ...MAP.blueSpawn },
    redSpawn: { ...MAP.redSpawn },
    bossSpawn: { ...MAP.bossSpawn },
    baronPit: { ...MAP.baronPit },
    dragonPit: { ...MAP.dragonPit },
  };
}

function classifyTile(cx, cy, size) {
  if (dist(cx, cy, 480, 1920) < 250) return 'base_blue';
  if (dist(cx, cy, 1920, 480) < 250) return 'base_red';
  if (dist(cx, cy, MAP.baronPit.x, MAP.baronPit.y) < MAP.baronPit.r) return 'pit_baron';
  if (dist(cx, cy, MAP.dragonPit.x, MAP.dragonPit.y) < MAP.dragonPit.r) return 'pit_dragon';

  if (onLane(cx, cy)) return 'lane';

  const riverBand = Math.abs(cx + cy - size) < 92;
  if (riverBand && !inCornerBases(cx, cy)) return 'river';

  if (isBrush(cx, cy)) return 'brush';

  return 'grass';
}

function inCornerBases(cx, cy) {
  return dist(cx, cy, 480, 1920) < 320 || dist(cx, cy, 1920, 480) < 320;
}

function onLane(cx, cy) {
  const w = 72;
  const segments = [
    [450, 1950, 1950, 450],   // mid
    [450, 1950, 1950, 1950],  // bot horizontal
    [1950, 1950, 1950, 450],  // bot vertical (right)
    [450, 1950, 450, 450],    // top vertical (left)
    [450, 450, 1950, 450],    // top horizontal
  ];
  return segments.some(([x1, y1, x2, y2]) => distToSegment(cx, cy, x1, y1, x2, y2) < w);
}

function isBrush(cx, cy) {
  if (onLane(cx, cy)) return false;
  if (Math.abs(cx + cy - MAP.size) < 110) return false;
  if (dist(cx, cy, 480, 1920) < 340 || dist(cx, cy, 1920, 480) < 340) return false;
  if (dist(cx, cy, MAP.baronPit.x, MAP.baronPit.y) < 180) return false;
  if (dist(cx, cy, MAP.dragonPit.x, MAP.dragonPit.y) < 180) return false;
  const h = Math.abs(Math.sin(cx * 0.008) * Math.cos(cy * 0.007) * 1000) % 1;
  return h > 0.62;
}

function buildObstacles(size) {
  const list = [];

  addWallRing(list, size, 48);

  // Jungle wall segments (SR-style path blockers)
  const walls = [
    { x: 620, y: 1080, w: 36, h: 220 },
    { x: 1080, y: 620, w: 220, h: 36 },
    { x: 1740, y: 1080, w: 36, h: 220 },
    { x: 1080, y: 1740, w: 220, h: 36 },
    { x: 880, y: 920, w: 140, h: 32 },
    { x: 1380, y: 1380, w: 140, h: 32 },
    { x: 720, y: 820, w: 32, h: 160 },
    { x: 1640, y: 1420, w: 32, h: 160 },
    { x: 1420, y: 720, w: 32, h: 160 },
    { x: 820, y: 1640, w: 160, h: 32 },
    // River banks
    { x: 980, y: 1180, w: 32, h: 120 },
    { x: 1380, y: 1100, w: 120, h: 32 },
  ];
  walls.forEach(w => list.push(createObstacle({ type: 'wall', ...w })));

  // Baron pit ring
  addPitRing(list, MAP.baronPit.x, MAP.baronPit.y, 95, 28);
  addPitRing(list, MAP.dragonPit.x, MAP.dragonPit.y, 95, 28);

  // Turrets along lanes (blue → red)
  const turrets = [
    [420, 1280], [420, 920], [680, 420], [920, 420],
    [1280, 1950], [920, 1950], [1950, 1280], [1950, 920],
    [1720, 420], [420, 1720], [1580, 1950], [1950, 1580],
    [1050, 1050], [1350, 1350],
  ];
  turrets.forEach(([x, y]) => list.push(createObstacle({ type: 'turret', x: x - 20, y: y - 20 })));

  // Inhibitors near bases
  [
    [620, 1780], [780, 1920], [1920, 620], [1780, 480],
  ].forEach(([x, y]) => list.push(createObstacle({ type: 'inhibitor', x: x - 18, y: y - 18 })));

  // Nexus obelisks
  list.push(createObstacle({ type: 'nexus', x: 440, y: 1860, team: 'blue' }));
  list.push(createObstacle({ type: 'nexus', x: 1860, y: 440, team: 'red' }));

  // Jungle camp props
  const props = [
    { type: 'tree', x: 740, y: 1480 }, { type: 'tree', x: 820, y: 1560 },
    { type: 'rock', x: 1580, y: 740 }, { type: 'rock', x: 1660, y: 820 },
    { type: 'tree', x: 1480, y: 1580 }, { type: 'rock', x: 1560, y: 1660 },
    { type: 'tree', x: 680, y: 680 }, { type: 'rock', x: 760, y: 760 },
    { type: 'tree', x: 1680, y: 1680 }, { type: 'rock', x: 1760, y: 1760 },
  ];
  props.forEach(p => list.push(createObstacle(p)));

  return list;
}

function addPitRing(list, cx, cy, radius, thickness) {
  const segments = 12;
  for (let i = 0; i < segments; i++) {
    if (i === 3 || i === 9) continue; // openings toward river
    const a = (Math.PI * 2 * i) / segments;
    const px = cx + Math.cos(a) * radius - thickness / 2;
    const py = cy + Math.sin(a) * radius - thickness / 2;
    list.push(createObstacle({
      type: 'wall',
      x: px,
      y: py,
      w: thickness,
      h: thickness,
    }));
  }
}

function addWallRing(list, size, inset) {
  const t = 40;
  list.push({ type: 'wall', x: inset, y: inset, w: size - inset * 2, h: t, solid: true });
  list.push({ type: 'wall', x: inset, y: size - inset - t, w: size - inset * 2, h: t, solid: true });
  list.push({ type: 'wall', x: inset, y: inset, w: t, h: size - inset * 2, solid: true });
  list.push({ type: 'wall', x: size - inset - t, y: inset, w: t, h: size - inset * 2, solid: true });
}

function createObstacle(def) {
  const sizes = {
    tree: { w: 48, h: 48 },
    rock: { w: 44, h: 40 },
    turret: { w: 40, h: 40 },
    inhibitor: { w: 36, h: 36 },
    nexus: { w: 56, h: 56 },
    wall: { w: def.w || 64, h: def.h || 32 },
  };
  const s = sizes[def.type] || sizes.rock;
  return {
    type: def.type,
    x: def.x,
    y: def.y,
    w: def.w || s.w,
    h: def.h || s.h,
    solid: def.type !== 'inhibitor' || true,
    team: def.team,
  };
}

function dist(x1, y1, x2, y2) {
  return Math.hypot(x1 - x2, y1 - y2);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return dist(px, py, x1, y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return dist(px, py, x1 + t * dx, y1 + t * dy);
}

export function resolveCircleObstacles(x, y, radius, obstacles) {
  let px = x;
  let py = y;
  for (let iter = 0; iter < 4; iter++) {
    for (const o of obstacles) {
      if (!o.solid) continue;
      const res = resolveCircleAABB(px, py, radius, o);
      px = res.x;
      py = res.y;
    }
  }
  return { x: px, y: py };
}

function resolveCircleAABB(cx, cy, r, rect) {
  const left = rect.x;
  const top = rect.y;
  const right = rect.x + rect.w;
  const bottom = rect.y + rect.h;
  const nearX = clamp(cx, left, right);
  const nearY = clamp(cy, top, bottom);
  const dx = cx - nearX;
  const dy = cy - nearY;
  const d2 = dx * dx + dy * dy;
  if (d2 >= r * r || d2 === 0) return { x: cx, y: cy };
  const d = Math.sqrt(d2);
  const push = r - d;
  return { x: cx + (dx / d) * push, y: cy + (dy / d) * push };
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function circleHitsObstacle(cx, cy, r, obstacles) {
  for (const o of obstacles) {
    if (!o.solid) continue;
    const left = o.x;
    const top = o.y;
    const right = o.x + o.w;
    const bottom = o.y + o.h;
    const nearX = clamp(cx, left, right);
    const nearY = clamp(cy, top, bottom);
    const dx = cx - nearX;
    const dy = cy - nearY;
    if (dx * dx + dy * dy < r * r) return true;
  }
  return false;
}

export function drawArenaMap(ctx, map, camX, camY, viewW, viewH) {
  const { tiles, obstacles, tileSize: T, size, cols } = map;
  const startTx = Math.max(0, Math.floor(camX / T) - 1);
  const startTy = Math.max(0, Math.floor(camY / T) - 1);
  const endTx = Math.min(cols, Math.ceil((camX + viewW) / T) + 1);
  const endTy = Math.min(Math.floor(size / T), Math.ceil((camY + viewH) / T) + 1);

  for (let ty = startTy; ty < endTy; ty++) {
    for (let tx = startTx; tx < endTx; tx++) {
      const tile = tiles[ty * cols + tx];
      if (!tile) continue;
      const colors = TILE_COLORS[tile.kind] || TILE_COLORS.grass;
      const variant = (tx + ty) % 3;
      ctx.fillStyle = colors[variant];
      ctx.fillRect(tile.x, tile.y, T, T);

      if (tile.kind === 'lane') {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(tile.x + 4, tile.y + 4, T - 8, 4);
      }
      if (tile.kind === 'river') {
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(tile.x + 6, tile.y + 14, T - 12, 5);
      }
      if (tile.kind === 'brush') {
        ctx.fillStyle = '#1a4018';
        ctx.fillRect(tile.x + 20, tile.y + 18, 10, 14);
        ctx.fillRect(tile.x + 34, tile.y + 28, 8, 10);
      }
      if (tile.kind === 'base_blue') {
        ctx.fillStyle = 'rgba(91, 143, 212, 0.25)';
        ctx.fillRect(tile.x, tile.y, T, T);
      }
      if (tile.kind === 'base_red') {
        ctx.fillStyle = 'rgba(196, 91, 91, 0.25)';
        ctx.fillRect(tile.x, tile.y, T, T);
      }
    }
  }

  obstacles.forEach(o => drawObstacle(ctx, o));
}

export function drawMinimap(ctx, map, player, enemies, screenX, screenY, mapSize = 120) {
  const scale = mapSize / map.size;
  const pad = 4;
  const inner = mapSize - pad * 2;
  const ox = screenX + pad;
  const oy = screenY + pad;

  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.strokeStyle = '#2d3436';
  ctx.lineWidth = 3;
  ctx.fillRect(screenX, screenY, mapSize, mapSize);
  ctx.strokeRect(screenX, screenY, mapSize, mapSize);

  ctx.fillStyle = '#357030';
  ctx.fillRect(ox, oy, inner, inner);

  // Lanes
  ctx.strokeStyle = '#c4a574';
  ctx.lineWidth = Math.max(2, 4 * scale);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ox + 450 * scale, oy + 1950 * scale);
  ctx.lineTo(ox + 1950 * scale, oy + 450 * scale);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ox + 450 * scale, oy + 1950 * scale);
  ctx.lineTo(ox + 1950 * scale, oy + 1950 * scale);
  ctx.lineTo(ox + 1950 * scale, oy + 450 * scale);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ox + 450 * scale, oy + 1950 * scale);
  ctx.lineTo(ox + 450 * scale, oy + 450 * scale);
  ctx.lineTo(ox + 1950 * scale, oy + 450 * scale);
  ctx.stroke();

  // River diagonal
  ctx.strokeStyle = '#3d9be0';
  ctx.lineWidth = Math.max(3, 10 * scale);
  ctx.beginPath();
  ctx.moveTo(ox + 200 * scale, oy + (map.size - 200) * scale);
  ctx.lineTo(ox + (map.size - 200) * scale, oy + 200 * scale);
  ctx.stroke();

  // Bases
  ctx.fillStyle = 'rgba(91, 143, 212, 0.85)';
  ctx.beginPath();
  ctx.arc(ox + map.blueSpawn.x * scale, oy + map.blueSpawn.y * scale, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(196, 91, 91, 0.85)';
  ctx.beginPath();
  ctx.arc(ox + map.redSpawn.x * scale, oy + map.redSpawn.y * scale, 10, 0, Math.PI * 2);
  ctx.fill();

  // Pits
  ctx.fillStyle = '#4a3d6b';
  ctx.beginPath();
  ctx.arc(ox + map.baronPit.x * scale, oy + map.baronPit.y * scale, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4a3d';
  ctx.beginPath();
  ctx.arc(ox + map.dragonPit.x * scale, oy + map.dragonPit.y * scale, 8, 0, Math.PI * 2);
  ctx.fill();

  map.obstacles.forEach(o => {
    if (o.type === 'wall' || o.type === 'turret') {
      ctx.fillStyle = o.type === 'turret' ? '#636e72' : '#2d3436';
      ctx.fillRect(
        ox + o.x * scale,
        oy + o.y * scale,
        Math.max(1.5, o.w * scale),
        Math.max(1.5, o.h * scale)
      );
    }
  });

  enemies.forEach(e => {
    ctx.fillStyle = e.isBoss ? '#d63031' : '#e84393';
    ctx.fillRect(
      ox + e.x * scale - 2,
      oy + e.y * scale - 2,
      e.isBoss ? 5 : 3,
      e.isBoss ? 5 : 3
    );
  });

  ctx.fillStyle = '#0984e3';
  ctx.beginPath();
  ctx.arc(ox + player.x * scale, oy + player.y * scale, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2d3436';
  ctx.font = 'bold 8px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RIFT', screenX + mapSize / 2, screenY + mapSize - 5);
  ctx.restore();
}

function drawObstacle(ctx, o) {
  switch (o.type) {
    case 'tree':
      ctx.fillStyle = '#5d4037';
      ctx.fillRect(o.x + 18, o.y + 24, 12, 24);
      ctx.fillStyle = '#2ecc71';
      ctx.fillRect(o.x + 4, o.y + 4, 40, 28);
      break;
    case 'rock':
      ctx.fillStyle = '#95a5a6';
      ctx.fillRect(o.x + 4, o.y + 12, 36, 24);
      ctx.fillStyle = '#dfe6e9';
      ctx.fillRect(o.x + 8, o.y + 8, 20, 12);
      break;
    case 'turret':
      ctx.fillStyle = '#636e72';
      ctx.fillRect(o.x + 8, o.y + 16, 24, 24);
      ctx.fillStyle = '#ffd93d';
      ctx.fillRect(o.x + 14, o.y + 4, 12, 16);
      ctx.strokeStyle = '#2d3436';
      ctx.lineWidth = 2;
      ctx.strokeRect(o.x, o.y, o.w, o.h);
      break;
    case 'inhibitor':
      ctx.fillStyle = '#a29bfe';
      ctx.fillRect(o.x + 6, o.y + 6, 24, 24);
      ctx.fillStyle = '#fd79a8';
      ctx.fillRect(o.x + 12, o.y, 12, 10);
      break;
    case 'nexus':
      ctx.fillStyle = o.team === 'blue' ? '#0984e3' : '#d63031';
      ctx.beginPath();
      ctx.moveTo(o.x + o.w / 2, o.y);
      ctx.lineTo(o.x + o.w, o.y + o.h);
      ctx.lineTo(o.x, o.y + o.h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffeaa7';
      ctx.fillRect(o.x + o.w / 2 - 6, o.y + 12, 12, 20);
      break;
    case 'wall':
      ctx.fillStyle = '#636e72';
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = '#dfe6e9';
      ctx.fillRect(o.x + 2, o.y + 2, o.w - 4, 6);
      ctx.strokeStyle = '#2d3436';
      ctx.lineWidth = 2;
      ctx.strokeRect(o.x, o.y, o.w, o.h);
      break;
    default:
      break;
  }
}
