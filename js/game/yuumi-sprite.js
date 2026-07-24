/**
 * Final boss sprite - Yuumi (8-direction rotations)
 * Draw size matches legacy birthday boss: 40px art × 2.2 scale = 88px
 */

export const BOSS_DRAW_SIZE = 88;

const SPRITE_BASE =
  'characters/yuumi_from_league_of_legends/yuumi_from_league_of_legends/rotations';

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

export const yuumiSprites = {
  loaded: false,
  images: {},
};

let loadPromise = null;

export function loadYuumiSprites() {
  if (yuumiSprites.loaded) return Promise.resolve();
  if (loadPromise) return loadPromise;

  loadPromise = Promise.all(
    DIRECTIONS.map(
      dir =>
        new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            yuumiSprites.images[dir] = img;
            resolve();
          };
          img.onerror = () => reject(new Error(`Failed to load Yuumi sprite: ${dir}`));
          img.src = `${SPRITE_BASE}/${dir}.png`;
        })
    )
  ).then(() => {
    yuumiSprites.loaded = true;
  });

  return loadPromise;
}

export function angleToDirection(angle) {
  const a = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const idx = Math.round(a / (Math.PI / 4)) % 8;
  return DIRECTIONS[idx];
}

export function drawYuumiBoss(ctx, enemy, bob) {
  const { facingAngle = 0, hitFlash, hp, maxHp, isBoss } = enemy;
  const half = BOSS_DRAW_SIZE / 2;

  if (hitFlash > 0) {
    ctx.globalAlpha = 0.7 + Math.sin((enemy.frame || 0) * 0.5) * 0.3;
  }

  const dir = angleToDirection(facingAngle);
  const img = yuumiSprites.images[dir];

  if (img) {
    ctx.drawImage(img, -half, -half + bob, BOSS_DRAW_SIZE, BOSS_DRAW_SIZE);
  } else {
    ctx.fillStyle = hitFlash > 0 ? '#fff' : '#74b9ff';
    ctx.fillRect(-half, -half + bob, BOSS_DRAW_SIZE, BOSS_DRAW_SIZE * 0.85);
  }

  if (isBoss && maxHp) {
    const pct = hp / maxHp;
    ctx.fillStyle = '#000';
    ctx.fillRect(-half, -half - 14 + bob, BOSS_DRAW_SIZE, 6);
    ctx.fillStyle = '#ff4757';
    ctx.fillRect(-half + 1, -half - 13 + bob, (BOSS_DRAW_SIZE - 2) * pct, 4);
  }

  ctx.globalAlpha = 1;
}
