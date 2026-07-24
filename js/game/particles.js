/**
 * Particle system for explosions, trails, effects
 */

import { randomRange } from './collision.js';

export class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  emit(x, y, opts = {}) {
    const count = opts.count || 8;
    const colors = opts.colors || ['#ffd93d', '#ff6b9d', '#fff'];
    for (let i = 0; i < count; i++) {
      const angle = randomRange(0, Math.PI * 2);
      const speed = randomRange(opts.speedMin || 1, opts.speedMax || 4);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: randomRange(opts.sizeMin || 2, opts.sizeMax || 6),
        color: colors[Math.floor(Math.random() * colors.length)],
        life: opts.life || 30,
        maxLife: opts.life || 30,
        gravity: opts.gravity || 0,
        shape: opts.shape || 'rect',
      });
    }
  }

  explosion(x, y, color = '#ffd93d') {
    this.emit(x, y, {
      count: 16,
      colors: [color, '#fff', '#ff6b9d'],
      speedMin: 2,
      speedMax: 7,
      life: 25,
    });
  }

  hit(x, y) {
    this.emit(x, y, { count: 5, colors: ['#fff', '#ff4757'], speedMax: 3, life: 15, sizeMax: 4 });
  }

  levelUp(x, y) {
    this.emit(x, y, {
      count: 24,
      colors: ['#ffd93d', '#4ecdc4', '#9b5de5'],
      speedMin: 1,
      speedMax: 5,
      life: 40,
    });
  }

  update() {
    this.particles = this.particles.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.life--;
      p.vx *= 0.96;
      p.vy *= 0.96;
      return p.life > 0;
    });
  }

  clear() {
    this.particles = [];
  }
}

export class FloatingTextManager {
  constructor() {
    this.texts = [];
  }

  add(x, y, text, opts = {}) {
    this.texts.push({
      x, y,
      text,
      color: opts.color || '#fff',
      size: opts.size || 14,
      life: 1,
      vy: opts.vy || -1.5,
      isCrit: opts.isCrit || false,
    });
  }

  update() {
    this.texts = this.texts.filter(t => {
      t.y += t.vy;
      t.life -= 0.025;
      return t.life > 0;
    });
  }

  clear() {
    this.texts = [];
  }
}
