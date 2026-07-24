/**
 * Pixel sprite drawing - heroes, projectiles, effects
 */

import { drawYuumiBoss } from './yuumi-sprite.js';
import { drawHeroSprite, drawHeroPreview, resolveFacingAngle, HERO_DRAW_SIZE } from './hero-sprites.js';

export function drawPlayer(ctx, x, y, type, frame = 0, opts = {}) {
  const {
    aimAngle = 0,
    hitFlash = 0,
    invuln = 0,
    moveX = 0,
    moveY = 0,
  } = opts;

  const bob = Math.sin(frame * 0.2) * (Math.abs(moveX) + Math.abs(moveY) > 0.1 ? 2.5 : 1);
  const facingAngle = resolveFacingAngle(moveX, moveY, aimAngle);

  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(-14, 12 + bob, 28, 6);

  drawHeroSprite(ctx, type, facingAngle, bob, { hitFlash, invuln, frame, size: HERO_DRAW_SIZE });

  ctx.restore();
}

export function drawAimCursor(ctx, x, y) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 217, 61, 0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 10, y); ctx.lineTo(x + 10, y);
  ctx.moveTo(x, y - 10); ctx.lineTo(x, y + 10);
  ctx.stroke();
  ctx.restore();
}

export function drawMeleeArc(ctx, x, y, angle, range, flash) {
  if (flash <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = Math.min(1, flash * 4) * 0.55;
  ctx.fillStyle = '#74b9ff';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, range, -Math.PI * 0.36, Math.PI * 0.36);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffd93d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

export function drawEnemy(ctx, enemy) {
  const { x, y, type, hp, maxHp, frame, isBoss, hitFlash } = enemy;
  const bob = Math.sin((frame || 0) * 0.1 + x) * (isBoss ? 2 : 1.5);

  ctx.save();
  ctx.translate(x, y);

  if (type === 'yuumi') {
    drawYuumiBoss(ctx, enemy, bob);
    ctx.restore();
    return;
  }

  const scale = isBoss ? 2.2 : 1;

  if (hitFlash > 0) {
    ctx.globalAlpha = 0.7 + Math.sin(frame * 0.5) * 0.3;
  }

  const types = {
    slime: { color: '#6bcb77', shape: 'blob' },
    mushroom: { color: '#ff6b9d', shape: 'shroom' },
    ghost: { color: '#c8d6e5', shape: 'ghost' },
    bat: { color: '#576574', shape: 'bat' },
    skeleton: { color: '#dfe6e9', shape: 'skel' },
    pumpkin: { color: '#ff9f43', shape: 'pumpkin' },
    robot: { color: '#74b9ff', shape: 'robot' },
    zombie: { color: '#55efc4', shape: 'zombie' },
    blob: { color: '#fd79a8', shape: 'blob' },
    spirit: { color: '#ffeaa7', shape: 'ghost' },
    golem: { color: '#a29bfe', shape: 'golem' },
    birthday: { color: '#ffd93d', shape: 'boss' },
  };

  const t = types[type] || types.slime;
  ctx.scale(scale, scale);

  switch (t.shape) {
    case 'blob':
      ctx.fillStyle = hitFlash > 0 ? '#fff' : t.color;
      ctx.beginPath();
      ctx.ellipse(0, bob, 12, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#000';
      ctx.fillRect(-5, -2 + bob, 3, 3);
      ctx.fillRect(2, -2 + bob, 3, 3);
      break;
    case 'shroom':
      ctx.fillStyle = hitFlash > 0 ? '#fff' : t.color;
      ctx.fillRect(-8, 2 + bob, 16, 10);
      ctx.beginPath();
      ctx.arc(0, -2 + bob, 12, Math.PI, 0);
      ctx.fill();
      break;
    case 'ghost':
      ctx.fillStyle = t.color;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(0, -2 + bob, 10, Math.PI, 0);
      ctx.lineTo(10, 10 + bob);
      ctx.lineTo(0, 10 + bob);
      ctx.lineTo(-10, 10 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    case 'bat': {
      ctx.fillStyle = t.color;
      const wing = Math.sin((frame || 0) * 0.3) * 6;
      ctx.beginPath();
      ctx.moveTo(0, bob);
      ctx.lineTo(-16, -8 + wing + bob);
      ctx.lineTo(0, bob);
      ctx.lineTo(16, -8 + wing + bob);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'boss':
      ctx.fillStyle = hitFlash > 0 ? '#fff' : t.color;
      ctx.fillRect(-20, -10 + bob, 40, 30);
      ctx.fillStyle = '#ff6b9d';
      ctx.fillRect(-18, -18 + bob, 36, 10);
      ctx.fillStyle = '#000';
      ctx.fillRect(-12, -4 + bob, 6, 6);
      ctx.fillRect(6, -4 + bob, 6, 6);
      break;
    default:
      ctx.fillStyle = hitFlash > 0 ? '#fff' : t.color;
      ctx.fillRect(-10, -8 + bob, 20, 18);
      ctx.fillStyle = '#000';
      ctx.fillRect(-6, -4 + bob, 4, 4);
      ctx.fillRect(2, -4 + bob, 4, 4);
  }

  if (enemy.slowTimer > 0) {
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#fd79a8';
    ctx.beginPath();
    ctx.arc(0, bob, 18 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  if (isBoss && maxHp) {
    const pct = hp / maxHp;
    ctx.fillStyle = '#000';
    ctx.fillRect(-25, -35 + bob, 50, 6);
    ctx.fillStyle = '#ff4757';
    ctx.fillRect(-24, -34 + bob, 48 * pct, 4);
  }

  ctx.restore();
}

export function drawProjectile(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle || 0);

  if (p.type === 'charm') {
    ctx.fillStyle = '#fd79a8';
    ctx.beginPath();
    ctx.moveTo(0, -p.radius);
    ctx.bezierCurveTo(p.radius * 1.2, -p.radius * 0.5, p.radius * 1.2, p.radius * 0.8, 0, p.radius);
    ctx.bezierCurveTo(-p.radius * 1.2, p.radius * 0.8, -p.radius * 1.2, -p.radius * 0.5, 0, -p.radius);
    ctx.fill();
    ctx.fillStyle = '#ffeaa7';
    ctx.beginPath();
    ctx.arc(0, -p.radius * 0.15, p.radius * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e84393';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else if (p.type === 'beam') {
    ctx.fillStyle = '#a29bfe';
    ctx.shadowColor = '#00cec9';
    ctx.shadowBlur = 8;
    ctx.fillRect(-16, -2.5, 32, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-12, -1, 24, 2);
    ctx.shadowBlur = 0;
  } else if (p.type === 'cannon') {
    ctx.fillStyle = '#ffd93d';
    ctx.beginPath();
    ctx.arc(0, 0, p.radius || 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#74b9ff';
    ctx.beginPath();
    ctx.arc(0, 0, (p.radius || 5) * 0.55, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.type === 'rocket') {
    ctx.fillStyle = '#ff4757';
    ctx.fillRect(-6, -3, 12, 6);
  } else if (p.type === 'laser') {
    ctx.fillStyle = '#4ecdc4';
    ctx.fillRect(-12, -2, 24, 4);
  } else {
    const colors = {
      magic: '#9b5de5',
      bullet: '#ffd93d',
      shotgun: '#ff6b9d',
      fire: '#ff9f43',
    };
    ctx.fillStyle = colors[p.type] || colors.bullet;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius || 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawParticle(ctx, pt) {
  ctx.globalAlpha = pt.life / pt.maxLife;
  ctx.fillStyle = pt.color;
  if (pt.shape === 'rect') {
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  } else {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function animateCharSprite(canvas, type) {
  let frame = 0;
  const ctx = canvas.getContext('2d');
  const size = canvas.width || 64;
  const center = size / 2;
  const drawSize = Math.round(size * 0.875);

  function loop() {
    if (!canvas.isConnected) return;
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(center, center + 2);
    drawHeroPreview(ctx, type, frame, drawSize);
    ctx.restore();
    frame++;
    requestAnimationFrame(loop);
  }
  loop();
}

export function drawExpOrb(ctx, orb) {
  ctx.save();
  ctx.globalAlpha = 0.8 + Math.sin(orb.pulse) * 0.2;
  ctx.fillStyle = '#4ecdc4';
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawEnemyProjectile(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const colors = {
    bone: '#dfe6e9',
    spirit: '#ffeaa7',
    seed: '#ff9f43',
    laser: '#ff4757',
    fire: '#ff6b6b',
    confetti: '#ffd93d',
    cake: '#ff6b9d',
    candle: '#ff6b6b',
    enemy: '#ff4757',
  };
  ctx.fillStyle = colors[p.type] || colors.enemy;
  if (p.type === 'laser') {
    ctx.fillRect(-8, -2, 16, 4);
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, p.radius || 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

export function drawHazard(ctx, h) {
  ctx.save();
  ctx.globalAlpha = 0.35 + (h.type === 'stomp' ? 0.25 : 0);
  ctx.fillStyle = h.color || '#ff6b9d';
  ctx.beginPath();
  ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#000';
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (h.expanding) {
    ctx.globalAlpha = 0.2;
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.maxRadius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFloatingText(ctx, texts) {
  texts.forEach(t => {
    ctx.save();
    ctx.globalAlpha = Math.min(1, t.life / 0.3);
    ctx.font = `bold ${t.size || 12}px sans-serif`;
    ctx.fillStyle = t.color || '#fff';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.textAlign = 'center';
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillText(t.text, t.x, t.y);
    ctx.restore();
  });
}

export function drawChargeWarning(ctx, charge) {
  ctx.save();
  ctx.translate(charge.x, charge.y);
  ctx.rotate(charge.angle);
  ctx.globalAlpha = 0.4 + Math.sin(charge.timer * 12) * 0.3;
  ctx.fillStyle = '#ff4757';
  ctx.fillRect(0, -20, 200, 40);
  ctx.restore();
}
