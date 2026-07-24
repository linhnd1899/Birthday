/**
 * Playable hero sprites — Ahri (mage), Kai'Sa (sniper), Jayce (hunter)
 */

export const HERO_DRAW_SIZE = 64;

const DIRECTIONS = [
  'east',
  'south-east',
  'south',
  'south-west',
  'west',
  'north-west',
  'north',
  'north-east',
];

export const HERO_PATHS = {
  mage: 'characters/A_nine-tailed_fox_woman_in/rotations',
  sniper: 'characters/A_sleek_female_void-hunter_warrior/A_sleek_female_void-hunter_warrior/rotations',
  hunter: 'characters/A_tall_elite_techno-knight_wielding/rotations',
};

export const heroSprites = {
  loaded: false,
  images: { mage: {}, sniper: {}, hunter: {} },
};

let loadPromise = null;

export function loadHeroSprites() {
  if (heroSprites.loaded) return Promise.resolve();
  if (loadPromise) return loadPromise;

  const jobs = [];
  for (const [hero, base] of Object.entries(HERO_PATHS)) {
    for (const dir of DIRECTIONS) {
      jobs.push(
        new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            heroSprites.images[hero][dir] = img;
            resolve();
          };
          img.onerror = () => reject(new Error(`Failed to load ${hero}/${dir}`));
          img.src = `${base}/${dir}.png`;
        })
      );
    }
  }

  loadPromise = Promise.all(jobs).then(() => {
    heroSprites.loaded = true;
  });
  return loadPromise;
}

export function angleToDirection(angle) {
  const a = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const idx = Math.round(a / (Math.PI / 4)) % 8;
  return DIRECTIONS[idx];
}

export function resolveFacingAngle(moveX, moveY, aimAngle, fallback = Math.PI / 2) {
  if (Math.abs(moveX) > 0.08 || Math.abs(moveY) > 0.08) {
    return Math.atan2(moveY, moveX);
  }
  if (typeof aimAngle === 'number' && !Number.isNaN(aimAngle)) return aimAngle;
  return fallback;
}

export function drawHeroSprite(ctx, heroType, facingAngle, bob = 0, opts = {}) {
  const { hitFlash = 0, invuln = 0, frame = 0, size = HERO_DRAW_SIZE } = opts;
  const half = size / 2;
  const dir = angleToDirection(facingAngle);
  const img = heroSprites.images[heroType]?.[dir];

  if (hitFlash > 0) {
    ctx.globalAlpha = 0.65 + Math.sin(frame * 0.8) * 0.25;
  }
  if (invuln > 0 && Math.floor(frame / 4) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }

  if (img) {
    ctx.drawImage(img, -half, -half + bob, size, size);
  } else {
    const colors = { mage: '#e84393', sniper: '#6c5ce7', hunter: '#74b9ff' };
    ctx.fillStyle = colors[heroType] || '#fff';
    ctx.fillRect(-half, -half + bob, size, size);
  }

  ctx.globalAlpha = 1;
}

export function drawHeroPreview(ctx, heroType, frame = 0, size = 56) {
  const bob = Math.sin(frame * 0.08) * 2;
  drawHeroSprite(ctx, heroType, Math.PI / 2, bob, { frame, size });
}
