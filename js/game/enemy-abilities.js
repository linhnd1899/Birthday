/**
 * Enemy & boss ability definitions and execution
 */

import { angleBetween, dist, randomRange } from './collision.js';
import { spawnEnemy } from './enemies.js';
import { audio } from '../audio.js';

/** Minion ability metadata keyed by enemy type */
export const MINION_ABILITIES = {
  mushroom: { id: 'spore_cloud', cooldown: 4.5, range: 120 },
  ghost: { id: 'phase_dash', cooldown: 3.2, range: 200 },
  skeleton: { id: 'bone_throw', cooldown: 2.6, range: 280 },
  spirit: { id: 'spirit_bolt', cooldown: 2.4, range: 320, homing: true },
  golem: { id: 'stomp', cooldown: 5.5, range: 100 },
  pumpkin: { id: 'seed_spray', cooldown: 3.0, range: 220 },
  robot: { id: 'laser_charge', cooldown: 4.8, range: 360 },
  bat: { id: 'dive_bomb', cooldown: 2.8, range: 180 },
  blob: { id: 'slime_trail', cooldown: 3.5, range: 80 },
  zombie: { id: 'lunge', cooldown: 3.8, range: 140 },
};

export function initEnemyAbility(enemy) {
  const meta = MINION_ABILITIES[enemy.type];
  if (!enemy.isBoss && meta) {
    enemy.ability = meta.id;
    enemy.abilityCd = meta.cooldown * (0.85 + Math.random() * 0.3);
    enemy.abilityTimer = randomRange(0.5, enemy.abilityCd);
    enemy.abilityRange = meta.range;
    enemy.abilityMeta = meta;
  }

  if (enemy.isBoss) {
    enemy.bossPhase = 1;
    enemy.attackTimer = 0;
    enemy.attackCd = enemy.isFinalBoss ? 2.2 : 3;
    enemy.charging = null;
    enemy.diveBoost = 0;
  }
}

export function updateBossPhase(enemy) {
  if (!enemy.isBoss) return;
  const pct = enemy.hp / enemy.maxHp;
  if (enemy.isFinalBoss) {
    if (pct <= 0.33) enemy.bossPhase = 3;
    else if (pct <= 0.66) enemy.bossPhase = 2;
    else enemy.bossPhase = 1;
  }
}

/**
 * Run minion + boss ability logic each frame.
 * Mutates game (projectiles, hazards, enemies) via callbacks.
 */
export function tickEnemyAbilities(enemy, game, dt) {
  if (enemy.charging) {
    enemy.charging.timer -= dt;
    if (enemy.charging.timer <= 0) {
      const a = enemy.charging.angle;
      fireProjectile(game, enemy, enemy.x + Math.cos(a) * 350, enemy.y + Math.sin(a) * 350, {
        speed: 10, damage: enemy.isBoss ? 18 : 15, radius: 5, type: 'laser', life: 55,
      });
      enemy.charging = null;
      audio.playSfx('shoot');
    }
    return;
  }

  if (enemy.isBoss) {
    updateBossAbilities(enemy, game, dt);
    return;
  }

  const meta = enemy.abilityMeta;
  if (!meta || !enemy.ability) return;

  enemy.abilityTimer -= dt;
  const d = dist(enemy.x, enemy.y, game.player.x, game.player.y);
  if (enemy.abilityTimer > 0 || d > enemy.abilityRange) return;

  enemy.abilityTimer = enemy.abilityCd;

  switch (enemy.ability) {
    case 'spore_cloud':
      game.spawnHazard(enemy.x, enemy.y, {
        type: 'spore', radius: 55, life: 4, damage: 6, color: '#ff6b9d',
      });
      game.particles.emit(enemy.x, enemy.y, { count: 12, colors: ['#ff6b9d', '#6bcb77'], life: 25 });
      break;

    case 'phase_dash': {
      const a = angleBetween(enemy.x, enemy.y, game.player.x, game.player.y);
      enemy.x += Math.cos(a) * 70;
      enemy.y += Math.sin(a) * 70;
      game.particles.emit(enemy.x, enemy.y, { count: 8, colors: ['#c8d6e5', '#fff'], speedMax: 4, life: 15 });
      break;
    }

    case 'bone_throw':
      fireProjectile(game, enemy, game.player.x, game.player.y, {
        speed: 7, damage: 12, radius: 5, type: 'bone', life: 90,
      });
      break;

    case 'spirit_bolt':
      fireProjectile(game, enemy, game.player.x, game.player.y, {
        speed: 5.5, damage: 10, radius: 6, type: 'spirit', life: 120, homing: true,
      });
      break;

    case 'stomp':
      game.spawnHazard(enemy.x, enemy.y, {
        type: 'stomp', radius: 20, life: 0.35, damage: 18, expanding: true, maxRadius: 90, color: '#a29bfe',
      });
      game.shake();
      audio.playSfx('explosion');
      break;

    case 'seed_spray':
      for (let i = -2; i <= 2; i++) {
        const a = angleBetween(enemy.x, enemy.y, game.player.x, game.player.y) + i * 0.22;
        fireProjectile(game, enemy, enemy.x + Math.cos(a) * 100, enemy.y + Math.sin(a) * 100, {
          speed: 6, damage: 8, radius: 4, type: 'seed', life: 70,
        });
      }
      break;

    case 'laser_charge':
      if (!enemy.charging) {
        enemy.charging = { timer: 0.9, angle: angleBetween(enemy.x, enemy.y, game.player.x, game.player.y) };
      }
      break;

    case 'dive_bomb':
      enemy.diveBoost = 2.8;
      enemy.diveTimer = 0.6;
      break;

    case 'slime_trail':
      game.spawnHazard(enemy.x, enemy.y, {
        type: 'slime', radius: 40, life: 3.5, damage: 5, color: '#fd79a8',
      });
      break;

    case 'lunge':
      enemy.diveBoost = 2.2;
      enemy.diveTimer = 0.5;
      break;
  }
}

function updateBossAbilities(enemy, game, dt) {
  updateBossPhase(enemy);

  enemy.attackTimer -= dt;
  if (enemy.attackTimer > 0) return;

  const phase = enemy.bossPhase;
  const cd = enemy.isFinalBoss
    ? (phase === 3 ? 1.6 : phase === 2 ? 2.0 : 2.4)
    : 2.8;
  enemy.attackTimer = cd;

  if (enemy.isFinalBoss) {
    runBirthdayBossPattern(enemy, game, phase);
  } else {
    runMiniBossPattern(enemy, game);
  }
}

function runMiniBossPattern(boss, game) {
  const roll = Math.random();
  if (roll < 0.4) {
    ringBurst(game, boss, 6, 5, 14);
  } else if (roll < 0.7) {
    summonMinions(game, boss, 3);
  } else {
    game.spawnHazard(boss.x, boss.y, {
      type: 'stomp', radius: 30, life: 0.4, damage: 20, expanding: true, maxRadius: 110, color: '#a29bfe',
    });
    game.shake();
  }
  game.floatText.add(boss.x, boss.y - 50, 'MINI BOSS!', { color: '#ff4757', size: 14 });
}

function runBirthdayBossPattern(boss, game, phase) {
  const px = game.player.x;
  const py = game.player.y;

  switch (phase) {
    case 1:
      // Candle flame ring
      ringBurst(game, boss, 10, 4.5, 12);
      game.floatText.add(boss.x, boss.y - 55, 'VÒNG LỬA NẾN!', { color: '#ff9f43', size: 13 });
      break;

    case 2:
      if (Math.random() < 0.5) {
        summonMinions(game, boss, 5);
        game.floatText.add(boss.x, boss.y - 55, 'GỌI QUÁI!', { color: '#6bcb77', size: 13 });
      } else {
        // Frosting splash at player feet
        game.spawnHazard(px, py, {
          type: 'frosting', radius: 30, life: 0.5, damage: 0, expanding: true, maxRadius: 95,
          color: '#ff6b9d', delayedDamage: 16,
        });
        game.floatText.add(px, py - 30, 'KEM TUNG TÓE!', { color: '#ff6b9d', size: 13 });
        game.shake();
      }
      break;

    case 3:
      if (Math.random() < 0.35) {
        // Confetti bomb - wide fan toward player
        const base = angleBetween(boss.x, boss.y, px, py);
        for (let i = -4; i <= 4; i++) {
          fireProjectile(game, boss, px, py, {
            speed: 5 + Math.random() * 2,
            angle: base + i * 0.15,
            damage: 14,
            radius: 5,
            type: 'confetti',
            life: 100,
          });
        }
        game.floatText.add(boss.x, boss.y - 55, 'CONFETTI!', { color: '#ffd93d', size: 14 });
      } else if (Math.random() < 0.5) {
        // Spinning cake slices - orbiting outward
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI * 2 * i) / 8 + game.frame * 0.05;
          fireProjectile(game, boss, boss.x + Math.cos(a) * 200, boss.y + Math.sin(a) * 200, {
            speed: 8, damage: 16, radius: 7, type: 'cake', life: 80,
          });
        }
        if (!boss.enraged) {
          boss.speed *= 1.12;
          boss.enraged = true;
        }
        game.floatText.add(boss.x, boss.y - 55, 'BÁNH QUAY!', { color: '#ffd93d', size: 14 });
      } else {
        // Triple homing candle missiles
        const base = angleBetween(boss.x, boss.y, px, py);
        for (let i = -1; i <= 1; i++) {
          fireProjectile(game, boss, px, py, {
            speed: 4.5, damage: 18, radius: 8, type: 'candle', life: 140, homing: true,
            angle: base + i * 0.25,
          });
        }
        game.floatText.add(boss.x, boss.y - 55, 'TÊN LỬA NẾN!', { color: '#ff6b6b', size: 13 });
      }
      break;
  }
}

function ringBurst(game, source, count, speed, damage) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count;
    game.enemyProjectiles.push({
      x: source.x,
      y: source.y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      radius: 6,
      damage,
      life: 100,
      type: 'fire',
      homing: false,
      ownerId: source.id,
    });
  }
  audio.playSfx('shoot');
}

function fireProjectile(game, source, tx, ty, opts) {
  const angle = opts.angle ?? angleBetween(source.x, source.y, tx, ty);
  game.enemyProjectiles.push({
    x: source.x,
    y: source.y,
    vx: Math.cos(angle) * opts.speed,
    vy: Math.sin(angle) * opts.speed,
    radius: opts.radius,
    damage: opts.damage,
    life: opts.life,
    type: opts.type || 'enemy',
    homing: opts.homing || false,
    ownerId: source.id,
  });
}

function summonMinions(game, boss, count) {
  for (let i = 0; i < count; i++) {
    const a = randomRange(0, Math.PI * 2);
    const distOff = randomRange(40, 90);
    const minion = spawnEnemy(
      boss.x + Math.cos(a) * distOff,
      boss.y + Math.sin(a) * distOff,
      game.waves.wave
    );
    initEnemyAbility(minion);
    game.enemies.push(minion);
  }
  game.particles.explosion(boss.x, boss.y, '#6bcb77');
}

export function getBossChargeLine(enemy) {
  if (!enemy.charging) return null;
  return { x: enemy.x, y: enemy.y, angle: enemy.charging.angle, timer: enemy.charging.timer };
}
