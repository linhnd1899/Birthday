/**
 * Enemy types and spawning
 */

import { randomRange, angleBetween } from './collision.js';
import { initEnemyAbility } from './enemy-abilities.js';

export const ENEMY_TYPES = [
  { type: 'slime', hp: 20, speed: 0.8, damage: 8, exp: 5, color: '#6bcb77' },
  { type: 'mushroom', hp: 35, speed: 0.6, damage: 12, exp: 8, color: '#ff6b9d' },
  { type: 'ghost', hp: 25, speed: 1.2, damage: 10, exp: 7, color: '#c8d6e5' },
  { type: 'bat', hp: 15, speed: 2.0, damage: 6, exp: 4, color: '#576574' },
  { type: 'skeleton', hp: 45, speed: 1.0, damage: 15, exp: 10, color: '#dfe6e9' },
  { type: 'pumpkin', hp: 55, speed: 0.7, damage: 18, exp: 12, color: '#ff9f43' },
  { type: 'robot', hp: 60, speed: 0.9, damage: 14, exp: 14, color: '#74b9ff' },
  { type: 'zombie', hp: 40, speed: 1.1, damage: 12, exp: 9, color: '#55efc4' },
  { type: 'blob', hp: 80, speed: 0.5, damage: 20, exp: 15, color: '#fd79a8' },
  { type: 'spirit', hp: 30, speed: 1.5, damage: 11, exp: 8, color: '#ffeaa7' },
  { type: 'golem', hp: 100, speed: 0.4, damage: 25, exp: 20, color: '#a29bfe' },
];

let enemyId = 0;

export function spawnEnemy(x, y, wave, isBoss = false) {
  if (isBoss) {
    return createBoss(x, y, wave);
  }

  const pool = ENEMY_TYPES.slice(0, Math.min(ENEMY_TYPES.length, 2 + Math.floor(wave * 1.2)));
  const template = pool[Math.floor(Math.random() * pool.length)];
  const scale = 1 + wave * 0.08;

  const enemy = {
    id: enemyId++,
    x, y,
    type: template.type,
    hp: template.hp * scale,
    maxHp: template.hp * scale,
    speed: template.speed * (1 + wave * 0.02),
    damage: template.damage * (1 + wave * 0.05),
    exp: Math.floor(template.exp * (1 + wave * 0.1)),
    radius: 14,
    frame: Math.random() * 100,
    isBoss: false,
    hitFlash: 0,
    diveBoost: 0,
    diveTimer: 0,
  };
  initEnemyAbility(enemy);
  return enemy;
}

function createBoss(x, y, wave) {
  const isFinal = wave >= 3;
  const hp = isFinal ? 1160 : 200 + wave * 40;
  const boss = {
    id: enemyId++,
    x, y,
    type: isFinal ? 'yuumi' : 'golem',
    hp, maxHp: hp,
    speed: isFinal ? 0.55 : 0.7,
    damage: isFinal ? 28 : 20,
    exp: isFinal ? 500 : 100,
    radius: isFinal ? 28 : 22,
    frame: 0,
    isBoss: true,
    isFinalBoss: isFinal,
    hitFlash: 0,
    attackTimer: 1.5,
    diveBoost: 0,
    diveTimer: 0,
  };
  initEnemyAbility(boss);
  return boss;
}

export function updateEnemy(enemy, player, dt) {
  enemy.frame += dt;
  if (enemy.hitFlash > 0) enemy.hitFlash -= dt;
  if (enemy.slowTimer > 0) enemy.slowTimer -= dt;

  // Dive / lunge speed boost
  if (enemy.diveTimer > 0) {
    enemy.diveTimer -= dt;
    if (enemy.diveTimer <= 0) enemy.diveBoost = 0;
  }
  const speedMult = (enemy.diveBoost || 1) * (enemy.slowTimer > 0 ? (enemy.slowMult || 0.5) : 1);

  const angle = angleBetween(enemy.x, enemy.y, player.x, player.y);
  enemy.facingAngle = angle;
  enemy.x += Math.cos(angle) * enemy.speed * speedMult * dt * 60;
  enemy.y += Math.sin(angle) * enemy.speed * speedMult * dt * 60;
}

export function getSpawnPosition(player, canvasW, canvasH, camera) {
  const edge = Math.random() < 0.5 ? 'h' : 'v';
  const margin = 40;
  let x, y;
  if (edge === 'h') {
    x = Math.random() < 0.5 ? camera.x - margin : camera.x + canvasW + margin;
    y = camera.y + randomRange(0, canvasH);
  } else {
    x = camera.x + randomRange(0, canvasW);
    y = Math.random() < 0.5 ? camera.y - margin : camera.y + canvasH + margin;
  }
  return { x, y };
}
