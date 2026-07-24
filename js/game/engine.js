/**
 * Main game engine - Canvas survival mini-game
 */

import { Input } from './input.js';
import { WaveManager } from './waves.js';
import { GameUI, updateHUD } from './game-ui.js';
import { ParticleSystem, FloatingTextManager } from './particles.js';
import { createPlayerStats, UPGRADES } from './upgrades.js';
import { updateEnemy } from './enemies.js';
import { tickEnemyAbilities, getBossChargeLine } from './enemy-abilities.js';
import { createArenaMap, drawArenaMap, drawMinimap, resolveCircleObstacles, circleHitsObstacle } from './arena-map.js';
import { loadYuumiSprites } from './yuumi-sprite.js';
import { loadHeroSprites } from './hero-sprites.js';
import { circleCircle, angleBetween, dist, clamp } from './collision.js';
import {
  drawPlayer, drawEnemy, drawProjectile, drawParticle, drawExpOrb, drawFloatingText,
  drawAimCursor, drawEnemyProjectile, drawHazard, drawChargeWarning, drawMeleeArc
} from './sprites.js';
import { audio } from '../audio.js';
import { triggerScreenShake } from '../scene-manager.js';

const MAX_LIVES = 3;
const CONTACT_IFRAMES = 1.0;

export class GameEngine {
  constructor(canvas, charType, onVictory) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.charType = charType;
    this.onVictory = onVictory;

    this.running = false;
    this.paused = false;
    this.lastTime = 0;
    this.frame = 0;
    this.lives = MAX_LIVES;

    this.input = new Input(canvas);
    this.waves = new WaveManager();
    this.particles = new ParticleSystem();
    this.floatText = new FloatingTextManager();
    this.ui = new GameUI(
      document.getElementById('game-overlay'),
      document.getElementById('overlay-panel')
    );

    this.player = { x: 0, y: 0, facing: 'down', ...createPlayerStats(charType) };
    this.camera = { x: 0, y: 0 };
    this.enemies = [];
    this.projectiles = [];
    this.enemyProjectiles = [];
    this.hazards = [];
    this.expOrbs = [];
    this.rockets = [];

    this.arenaSize = 2400;
    this.map = createArenaMap(this.arenaSize);
    this.victoryTriggered = false;
    this.celebrationPhase = 0;
    this.lastMove = { x: 0, y: 0 };

    this._bindPause();
  }

  _bindPause() {
    window.addEventListener('keydown', e => {
      if (e.code === 'Escape' && this.running && !this.victoryTriggered) {
        if (this.paused && !this.ui.panel.querySelector('.upgrade-grid') && !this.ui.panel.querySelector('#btn-revive')) {
          this.resume();
        } else if (!this.paused && !this.ui.panel.querySelector('.upgrade-grid')) {
          this.paused = true;
          this.waves.paused = true;
          this.ui.showPause(() => this.resume(), () => this.fullRestart());
        }
      }
    });
  }

  resume() {
    this.paused = false;
    this.waves.paused = false;
    this.ui.hide();
  }

  resize() {
    const wrap = document.getElementById('game-wrap');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = wrap.clientWidth;
    this.height = wrap.clientHeight;
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  start() {
    this.resize();
    this.player.x = this.map.blueSpawn.x;
    this.player.y = this.map.blueSpawn.y;
    this.running = true;
    this.lastTime = performance.now();
    this.ui.reset();
    this.lives = MAX_LIVES;
    loadYuumiSprites().catch(() => {});
    loadHeroSprites().catch(() => {});
    window.addEventListener('resize', () => this.resize());
    requestAnimationFrame(t => this.loop(t));
  }

  fullRestart() {
    this.enemies = [];
    this.projectiles = [];
    this.enemyProjectiles = [];
    this.hazards = [];
    this.expOrbs = [];
    this.rockets = [];
    this.particles.clear();
    this.floatText.clear();
    this.victoryTriggered = false;
    this.celebrationPhase = 0;
    this.paused = false;
    this.lives = MAX_LIVES;
    Object.assign(this.player, createPlayerStats(this.charType), {
      x: this.map.blueSpawn.x,
      y: this.map.blueSpawn.y,
      facing: 'down',
    });
    this.waves.reset();
    this.ui.reset();
    this.waves.paused = false;
  }

  stop() {
    this.running = false;
    this.ui.hide();
    audio.stopGameBgm();
  }

  shake() {
    triggerScreenShake();
  }

  loop(now) {
    if (!this.running) return;
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.frame++;

    if (!this.paused) this.update(dt);
    this.render();
    requestAnimationFrame(t => this.loop(t));
  }

  update(dt) {
    const p = this.player;

    if (p.regen > 0) {
      p.hp = Math.min(p.maxHp, p.hp + p.regen * dt);
    }

    // Movement with directional facing
    const move = this.input.getMovement();
    this.lastMove = move;
    const speed = p.speed * p.speedMult;
    p.x += move.x * speed * dt * 60;
    p.y += move.y * speed * dt * 60;
    p.x = clamp(p.x, 56, this.arenaSize - 56);
    p.y = clamp(p.y, 56, this.arenaSize - 56);
    const resolved = resolveCircleObstacles(p.x, p.y, 14, this.map.obstacles);
    p.x = resolved.x;
    p.y = resolved.y;

    if (Math.abs(move.x) > 0.15 || Math.abs(move.y) > 0.15) {
      if (Math.abs(move.x) >= Math.abs(move.y)) {
        p.facing = move.x >= 0 ? 'right' : 'left';
      } else {
        p.facing = move.y >= 0 ? 'down' : 'up';
      }
    }

    this.camera.x = clamp(p.x - this.width / 2, 0, this.arenaSize - this.width);
    this.camera.y = clamp(p.y - this.height / 2, 0, this.arenaSize - this.height);
    this.input.updateWorldCoords(this.camera);

    if (p.meleeFlash > 0) p.meleeFlash -= dt;
    this.handleShooting();
    if (p.orbitSwords > 0) {
      p.orbitAngle = (p.orbitAngle || 0) + dt * 3;
      for (let i = 0; i < p.orbitSwords; i++) {
        const a = p.orbitAngle + (Math.PI * 2 * i) / p.orbitSwords;
        const sx = p.x + Math.cos(a) * 45;
        const sy = p.y + Math.sin(a) * 45;
        this.enemies.forEach(e => {
          if (circleCircle(sx, sy, 10, e.x, e.y, e.radius)) {
            this.damageEnemy(e, 8 * dt * 60, false);
          }
        });
      }
    }
    if (p.fireAura) {
      this.enemies.forEach(e => {
        if (dist(p.x, p.y, e.x, e.y) < 55) this.damageEnemy(e, 6 * dt * 60, false);
      });
    }

    this.updateProjectiles(dt);
    this.updateEnemyProjectiles(dt);
    this.updateHazards(dt);

    // Enemies: movement, abilities, contact
    this.enemies.forEach(e => {
      updateEnemy(e, p, dt);
      const er = resolveCircleObstacles(e.x, e.y, e.radius, this.map.obstacles);
      e.x = er.x;
      e.y = er.y;
      tickEnemyAbilities(e, this, dt);
      if (e.hitFlash > 0) e.hitFlash -= dt * 60;
      if (circleCircle(p.x, p.y, 14, e.x, e.y, e.radius) && p.invuln <= 0) {
        this.damagePlayer(Math.max(8, Math.round(e.damage)), e);
      }
    });

    if (p.invuln > 0) p.invuln -= dt;
    if (p.hitFlash > 0) p.hitFlash -= dt * 60;

    // EXP orbs
    this.expOrbs.forEach(orb => {
      orb.pulse += dt * 5;
      const d = dist(p.x, p.y, orb.x, orb.y);
      if (d < p.magnetRange) {
        const a = angleBetween(orb.x, orb.y, p.x, p.y);
        const pull = d < 30 ? 8 : 3;
        orb.x += Math.cos(a) * pull * dt * 60;
        orb.y += Math.sin(a) * pull * dt * 60;
      }
      if (d < 20) {
        orb.collected = true;
        p.exp += orb.value;
        audio.playSfx('pickup');
        if (p.exp >= p.expToLevel) this.levelUp();
      }
    });
    this.expOrbs = this.expOrbs.filter(o => !o.collected);

    const waveEvent = this.waves.update(dt, this);
    if (waveEvent?.type === 'boss') {
      this.floatText.add(p.x, p.y - 40, 'BOSS YUUMI!', { color: '#ffd93d', size: 18 });
    } else if (waveEvent?.type === 'wave') {
      this.floatText.add(p.x, p.y - 30, `WAVE ${waveEvent.wave}!`, { color: '#4ecdc4', size: 14 });
    }

    this.particles.update();
    this.floatText.update();
    updateHUD(p, this.waves, this.lives);

    if (this.victoryTriggered) {
      this.celebrationPhase += dt;
      if (this.celebrationPhase > 3 && this.onVictory) {
        this.stop();
        this.onVictory();
      }
    }
  }

  spawnHazard(x, y, opts) {
    this.hazards.push({
      x, y,
      radius: opts.radius || 40,
      maxRadius: opts.maxRadius || opts.radius || 40,
      life: opts.life || 3,
      damage: opts.damage || 8,
      type: opts.type || 'generic',
      color: opts.color || '#ff6b9d',
      expanding: opts.expanding || false,
      expandSpeed: opts.expandSpeed || 140,
      tickRate: opts.tickRate || 0.45,
      tickTimer: 0,
      delayedDamage: opts.delayedDamage || 0,
      popped: false,
    });
  }

  updateHazards(dt) {
    const p = this.player;
    this.hazards = this.hazards.filter(h => {
      h.life -= dt;
      if (h.expanding && h.radius < h.maxRadius) {
        h.radius = Math.min(h.maxRadius, h.radius + h.expandSpeed * dt);
      }
      if (h.expanding && h.delayedDamage && !h.popped && h.radius >= h.maxRadius * 0.95) {
        h.popped = true;
        if (circleCircle(p.x, p.y, 14, h.x, h.y, h.radius) && p.invuln <= 0) {
          this.damagePlayer(h.delayedDamage, null);
        }
        this.particles.explosion(h.x, h.y, h.color);
        h.life = Math.min(h.life, 0.3);
      }
      h.tickTimer -= dt;
      if (h.tickTimer <= 0 && h.damage > 0 && !h.expanding) {
        h.tickTimer = h.tickRate;
        if (circleCircle(p.x, p.y, 14, h.x, h.y, h.radius) && p.invuln <= 0) {
          this.damagePlayer(h.damage, null);
        }
      }
      if (h.expanding && h.damage > 0 && h.type === 'stomp') {
        if (circleCircle(p.x, p.y, 14, h.x, h.y, h.radius) && p.invuln <= 0 && h.life > 0.1) {
          this.damagePlayer(h.damage, null);
          h.damage = 0;
        }
      }
      return h.life > 0;
    });
  }

  updateEnemyProjectiles(dt) {
    const p = this.player;
    this.enemyProjectiles = this.enemyProjectiles.filter(proj => {
      if (proj.homing) {
        const a = angleBetween(proj.x, proj.y, p.x, p.y);
        const speed = Math.hypot(proj.vx, proj.vy) || 5;
        proj.vx = proj.vx * 0.92 + Math.cos(a) * speed * 0.08;
        proj.vy = proj.vy * 0.92 + Math.sin(a) * speed * 0.08;
      }
      proj.x += proj.vx * dt * 60;
      proj.y += proj.vy * dt * 60;
      proj.life--;
      if (proj.life <= 0) return false;
      if (proj.x < -50 || proj.x > this.arenaSize + 50 || proj.y < -50 || proj.y > this.arenaSize + 50) return false;
      if (circleHitsObstacle(proj.x, proj.y, proj.radius, this.map.obstacles)) return false;
      if (circleCircle(p.x, p.y, 14, proj.x, proj.y, proj.radius) && p.invuln <= 0) {
        this.damagePlayer(proj.damage, null);
        this.particles.hit(proj.x, proj.y);
        return false;
      }
      return true;
    });
  }

  damagePlayer(amount, enemy) {
    const p = this.player;
    p.hp -= amount;
    p.invuln = CONTACT_IFRAMES;
    p.hitFlash = 15;

    // Knockback away from enemy
    if (enemy) {
      const a = angleBetween(enemy.x, enemy.y, p.x, p.y);
      p.x += Math.cos(a) * 18;
      p.y += Math.sin(a) * 18;
      p.x = clamp(p.x, 30, this.arenaSize - 30);
      p.y = clamp(p.y, 30, this.arenaSize - 30);
    }

    this.particles.emit(p.x, p.y, { count: 10, colors: ['#ff4757', '#fff'], speedMax: 5, life: 20 });
    audio.playSfx('playerHit');
    this.shake();
    this.floatText.add(p.x, p.y - 18, `-${amount}`, { color: '#ff4757', size: 14 });

    if (p.hp <= 0) this.handleDeath();
  }

  handleDeath() {
    this.lives--;
    this.paused = true;
    this.waves.paused = true;
    this.projectiles = [];
    this.enemyProjectiles = [];
    this.hazards = [];
    this.particles.explosion(this.player.x, this.player.y, '#ff4757');

    if (this.lives > 0) {
      audio.playSfx('revive');
      this.ui.panel.innerHTML = `
        <div class="pixel-card pixel-card--overlay pixel-card--danger">
          <h3 class="overlay-panel__title">Bạn Bị Hạ!</h3>
          <p class="overlay-panel__sub">Hồi sinh... còn <strong>${this.lives}</strong> mạng</p>
        </div>
      `;
      this.ui.show();
      setTimeout(() => {
        this.player.hp = this.player.maxHp;
        this.player.invuln = 2.5;
        this.player.hitFlash = 0;
        this.floatText.add(this.player.x, this.player.y - 40, `HỒI SINH! (${this.lives} mạng)`, { color: '#4ecdc4', size: 15 });
        this.ui.hide();
        this.resume();
      }, 1200);
    } else {
      audio.stopGameBgm();
      this.ui.showGameOver(() => {
        this.fullRestart();
        audio.startGameBgm();
      });
    }
  }

  handleShooting() {
    const p = this.player;
    const now = performance.now();
    const aimAngle = angleBetween(p.x, p.y, this.input.mouse.worldX, this.input.mouse.worldY);
    p.aimAngle = aimAngle;

    const mobile = this.input.isMobile();
    const shouldShoot = mobile
      ? true
      : (this.input.mouse.down || this.input.keys['Space']);

    if (!shouldShoot) return;

    if (this.charType === 'hunter') {
      const aimDist = dist(p.x, p.y, this.input.mouse.worldX, this.input.mouse.worldY);
      const enemyNear = this.enemies.some(e => dist(p.x, p.y, e.x, e.y) < p.meleeRange);
      if (enemyNear || aimDist < p.meleeRange * 0.95) {
        const meleeInterval = p.meleeRate / (p.meleeRateMult || 1) / p.fireRateMult;
        if (now - p.lastMelee <= meleeInterval) return;
        p.lastMelee = now;
        this.performMeleeSwing(p, aimAngle);
        return;
      }
    }

    const interval = p.fireRate / p.fireRateMult;
    if (now - p.lastShot <= interval) return;

    p.lastShot = now;
    audio.playSfx('shoot');
    this.fireProjectiles(p, aimAngle);
  }

  fireProjectiles(p, aimAngle) {
    const count = p.projectileCount;
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) / 2) * p.spread;
      const angle = aimAngle + spread;
      this.projectiles.push({
        x: p.x + Math.cos(angle) * 16,
        y: p.y + Math.sin(angle) * 16,
        vx: Math.cos(angle) * p.projectileSpeed,
        vy: Math.sin(angle) * p.projectileSpeed,
        angle,
        damage: p.damage * p.damageMult,
        type: p.weaponType,
        radius: p.bulletSize,
        pierce: p.pierce,
        explosive: p.explosive,
        chain: p.chain,
        life: p.projectileLife,
        slowOnHit: p.slowOnHit || 0,
        slowDuration: p.slowDuration || 0,
        lifeSteal: p.lifeSteal || 0,
        hitIds: new Set(),
      });
    }

    if (p.homing) {
      this.rockets.push({
        x: p.x, y: p.y,
        damage: p.damage * p.damageMult * 1.5,
        speed: 5,
        life: 180,
        type: 'rocket',
      });
    }
  }

  performMeleeSwing(p, aimAngle) {
    const range = p.meleeRange || 90;
    const arc = p.meleeArc || Math.PI * 0.65;
    const dmgBase = (p.meleeDamage || 30) * (p.meleeDamageMult || 1) * p.damageMult;
    let hitAny = false;

    for (const e of this.enemies) {
      const a = angleBetween(p.x, p.y, e.x, e.y);
      const d = dist(p.x, p.y, e.x, e.y);
      let diff = a - aimAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (d <= range && Math.abs(diff) <= arc / 2) {
        const isCrit = Math.random() < p.critChance;
        this.damageEnemy(e, dmgBase * (isCrit ? p.critMult : 1), isCrit);
        hitAny = true;
      }
    }

    p.meleeFlash = 0.18;
    this.shake();
    audio.playSfx(hitAny ? 'hit' : 'shoot');
    this.particles.explosion(
      p.x + Math.cos(aimAngle) * 42,
      p.y + Math.sin(aimAngle) * 42,
      '#74b9ff'
    );
  }

  updateProjectiles(dt) {
    const p = this.player;

    this.projectiles = this.projectiles.filter(proj => {
      proj.x += proj.vx * dt * 60;
      proj.y += proj.vy * dt * 60;
      proj.life--;
      if (proj.life <= 0) return false;
      if (proj.x < 0 || proj.x > this.arenaSize || proj.y < 0 || proj.y > this.arenaSize) return false;
      if (circleHitsObstacle(proj.x, proj.y, proj.radius, this.map.obstacles)) return false;

      for (const e of this.enemies) {
        if (proj.hitIds.has(e.id)) continue;
        if (circleCircle(proj.x, proj.y, proj.radius, e.x, e.y, e.radius)) {
          const isCrit = Math.random() < p.critChance;
          const dmg = proj.damage * (isCrit ? p.critMult : 1);
          this.damageEnemy(e, dmg, isCrit);
          proj.hitIds.add(e.id);

          if (proj.slowOnHit) {
            e.slowTimer = proj.slowDuration || 1.5;
            e.slowMult = proj.slowOnHit;
          }
          if (proj.lifeSteal) {
            p.hp = Math.min(p.maxHp, p.hp + proj.lifeSteal);
          }

          if (proj.explosive) {
            this.particles.explosion(proj.x, proj.y, '#ff9f43');
            this.enemies.forEach(near => {
              if (dist(proj.x, proj.y, near.x, near.y) < 50) this.damageEnemy(near, proj.damage * 0.5, false);
            });
            audio.playSfx('explosion');
          }
          if (proj.chain && Math.random() < 0.15) {
            const next = this.enemies.find(o => o.id !== e.id && dist(e.x, e.y, o.x, o.y) < 100);
            if (next) this.damageEnemy(next, proj.damage * 0.6, false);
          }
          if (proj.pierce > 0) { proj.pierce--; return true; }
          return false;
        }
      }
      return true;
    });

    this.rockets = this.rockets.filter(r => {
      r.life--;
      if (r.life <= 0) return false;
      const target = this.enemies.reduce((best, e) => {
        const d = dist(r.x, r.y, e.x, e.y);
        return !best || d < best.d ? { e, d } : best;
      }, null);
      if (target) {
        const a = angleBetween(r.x, r.y, target.e.x, target.e.y);
        r.x += Math.cos(a) * r.speed * dt * 60;
        r.y += Math.sin(a) * r.speed * dt * 60;
        if (circleCircle(r.x, r.y, 6, target.e.x, target.e.y, target.e.radius)) {
          this.damageEnemy(target.e, r.damage, false);
          this.particles.explosion(r.x, r.y, '#ff4757');
          audio.playSfx('explosion');
          return false;
        }
      }
      return true;
    });
  }

  damageEnemy(enemy, dmg, isCrit) {
    enemy.hp -= dmg;
    enemy.hitFlash = 8;
    this.particles.hit(enemy.x, enemy.y);
    audio.playSfx(isCrit ? 'crit' : 'hit');
    this.floatText.add(enemy.x, enemy.y - 10, isCrit ? `${Math.round(dmg)}!` : `${Math.round(dmg)}`, {
      color: isCrit ? '#ffd93d' : '#fff',
      size: isCrit ? 16 : 12,
    });
    if (enemy.hp <= 0) this.killEnemy(enemy);
  }

  killEnemy(enemy) {
    const idx = this.enemies.indexOf(enemy);
    if (idx === -1) return;
    this.enemies.splice(idx, 1);
    this.player.kills++;
    this.particles.explosion(enemy.x, enemy.y, enemy.isBoss ? '#ffd93d' : '#6bcb77');
    audio.playSfx(enemy.isBoss ? 'explosion' : 'kill');
    this.shake();

    if (enemy.isFinalBoss) {
      this.triggerVictory(enemy.x, enemy.y);
      return;
    }

    this.expOrbs.push({
      x: enemy.x, y: enemy.y,
      value: Math.floor(enemy.exp * this.player.expMult),
      pulse: 0,
      collected: false,
    });
  }

  triggerVictory(x, y) {
    this.victoryTriggered = true;
    this.celebrationPhase = 0;
    this.enemies = [];
    this.enemyProjectiles = [];
    this.hazards = [];
    this.particles.explosion(x, y, '#ffd93d');
    this.floatText.add(x, y - 50, 'YUUMI ĐÃ BỊ HẠ!', { color: '#ffd93d', size: 20 });
    audio.playSfx('victory');
    audio.stopGameBgm();
    this.ui.showVictoryTransition();
  }

  levelUp() {
    const p = this.player;
    p.level++;
    p.exp -= p.expToLevel;
    p.expToLevel = Math.floor(p.expToLevel * 1.25 + 10);
    this.paused = true;
    this.waves.paused = true;
    this.particles.levelUp(p.x, p.y);
    this.ui.showLevelUp(p, this.charType, (upgradeId) => {
      const upgrade = UPGRADES.find(u => u.id === upgradeId);
      if (upgrade) upgrade.apply(p);
      this.resume();
    });
  }

  render() {
    const ctx = this.ctx;
    const cam = this.camera;
    const p = this.player;

    ctx.fillStyle = this.victoryTriggered
      ? `hsl(${280 + this.celebrationPhase * 20}, 70%, 75%)`
      : '#87CEEB';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.translate(-cam.x, -cam.y);

    drawArenaMap(ctx, this.map, cam.x, cam.y, this.width, this.height);

    this.expOrbs.forEach(o => drawExpOrb(ctx, o));
    this.hazards.forEach(h => drawHazard(ctx, h));
    this.enemies.forEach(e => {
      drawEnemy(ctx, e);
      const charge = getBossChargeLine(e);
      if (charge) drawChargeWarning(ctx, charge);
    });
    this.enemyProjectiles.forEach(ep => drawEnemyProjectile(ctx, ep));
    this.projectiles.forEach(pr => drawProjectile(ctx, pr));
    this.rockets.forEach(r => drawProjectile(ctx, { ...r, angle: 0, radius: 5 }));

    if (p.orbitSwords > 0) {
      for (let i = 0; i < p.orbitSwords; i++) {
        const a = p.orbitAngle + (Math.PI * 2 * i) / p.orbitSwords;
        ctx.save();
        ctx.translate(p.x + Math.cos(a) * 45, p.y + Math.sin(a) * 45);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillStyle = '#4ecdc4';
        ctx.fillRect(-3, -12, 6, 24);
        ctx.restore();
      }
    }

    if (p.fireAura) {
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = '#ff9f43';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 55, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    drawPlayer(ctx, p.x, p.y, this.charType, this.frame, {
      aimAngle: p.aimAngle || 0,
      hitFlash: p.hitFlash || 0,
      invuln: p.invuln || 0,
      moveX: this.lastMove.x,
      moveY: this.lastMove.y,
    });

    if (p.meleeFlash > 0) {
      drawMeleeArc(ctx, p.x, p.y, p.aimAngle || 0, p.meleeRange || 90, p.meleeFlash);
    }

    this.particles.particles.forEach(pt => drawParticle(ctx, pt));
    drawFloatingText(ctx, this.floatText.texts);
    ctx.restore();

    // Aim cursor (screen space)
    if (this.input.mouse.active && !this.input.isMobile()) {
      drawAimCursor(ctx, this.input.mouse.x, this.input.mouse.y);
    }

    if (this.victoryTriggered) {
      ctx.fillStyle = `rgba(255, 107, 157, ${Math.min(0.3, this.celebrationPhase * 0.1)})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    drawMinimap(ctx, this.map, p, this.enemies, this.width - 132, 12, 120);
  }
}

let activeGame = null;

export function startMinigame(charType, onVictory) {
  const canvas = document.getElementById('game-canvas');
  if (activeGame) activeGame.stop();
  activeGame = new GameEngine(canvas, charType, onVictory);
  activeGame.start();
  return activeGame;
}

export function stopMinigame() {
  if (activeGame) {
    activeGame.stop();
    activeGame = null;
  }
}
