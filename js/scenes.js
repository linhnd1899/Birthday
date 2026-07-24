/**
 * Scene handlers - intro through ending
 */

import { registerScene, goToScene, gameState, spawnConfetti } from './scene-manager.js';
import { audio } from './audio.js';
import { animateCharSprite } from './game/sprites.js';
import { startMinigame, stopMinigame } from './game/engine.js';
import { loadYuumiSprites } from './game/yuumi-sprite.js';
import { loadHeroSprites } from './game/hero-sprites.js';
import { startCake3D, stopCake3D } from './ending-cake-3d.js';

/** Intro - fake loading bar then start button */
registerScene('intro', {
  onEnter() {
    const fill = document.getElementById('loading-bar-fill');
    const text = document.getElementById('loading-text');
    const btn = document.getElementById('btn-start');
    const messages = [
      'Đang tải ký ức...',
      'Đang nấu bánh kem pixel...',
      'Đang mời quái dễ thương...',
      'Đang tải bài hát sinh nhật...',
      'Sẵn sàng!',
    ];
    let progress = 0;
    btn.hidden = true;
    fill.style.width = '0%';
    fill.classList.remove('loading-bar__fill--complete');

    const interval = setInterval(() => {
      progress = Math.min(100, progress + 4 + Math.random() * 8);
      fill.style.width = `${progress}%`;

      if (progress >= 100) {
        fill.style.width = '100%';
        fill.classList.add('loading-bar__fill--complete');
        clearInterval(interval);
        text.textContent = messages[messages.length - 1];
        btn.hidden = false;
      } else {
        text.textContent = messages[Math.min(Math.floor(progress / 25), messages.length - 2)];
      }
    }, 120);

    btn.onclick = () => {
      audio.init();
      audio.playSfx('click');
      audio.startBirthdayLoop();
      goToScene('title');
    };
  },
});

/** Title card - stop birthday music before character select */
registerScene('title', {
  onEnter() {
    document.getElementById('btn-title-continue').onclick = () => {
      audio.playSfx('click');
      audio.stopBirthdayLoop();
      goToScene('characters');
    };
  },
});

/** Character selection */
registerScene('characters', {
  onEnter() {
    loadHeroSprites().catch(() => {});
    document.querySelectorAll('[data-char-sprite]').forEach(canvas => {
      animateCharSprite(canvas, canvas.dataset.charSprite);
    });

    document.querySelectorAll('.char-card').forEach(card => {
      card.onclick = () => {
        gameState.character = card.dataset.char;
        audio.playSfx('click');
        goToScene('stage1');
      };
    });
  },
});

/** Stage 1 - Forest NPC */
registerScene('stage1', {
  onEnter() {
    document.getElementById('btn-stage1-next').onclick = () => {
      audio.playSfx('click');
      goToScene('stage2');
    };
  },
});

/** Stage 2 - Star collection + portal particles */
let portalAnim = null;

registerScene('stage2', {
  onEnter() {
    gameState.starsCollected = 0;
    const field = document.getElementById('star-field');
    const countEl = document.getElementById('star-count');
    field.innerHTML = '';

    for (let i = 0; i < 6; i++) {
      const star = document.createElement('span');
      star.className = 'star-item';
      star.textContent = '⭐';
      star.style.left = `${10 + Math.random() * 75}%`;
      star.style.top = `${10 + Math.random() * 70}%`;
      star.style.animationDelay = `${Math.random()}s`;
      star.addEventListener('click', () => {
        if (star.classList.contains('star-item--collected')) return;
        star.classList.add('star-item--collected');
        gameState.starsCollected++;
        countEl.textContent = gameState.starsCollected;
        audio.playSfx('pickup');
        if (gameState.starsCollected >= 6) {
          setTimeout(() => goToScene('stage3'), 800);
        }
      });
      field.appendChild(star);
    }

    startPortalParticles();
  },
  onLeave() {
    if (portalAnim) cancelAnimationFrame(portalAnim);
  },
});

function startPortalParticles() {
  const canvas = document.getElementById('portal-particles');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const particles = Array.from({ length: 40 }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    vx: (Math.random() - 0.5) * 0.5,
    vy: -0.5 - Math.random(),
    size: 2 + Math.random() * 3,
    hue: 260 + Math.random() * 40,
  }));

  function draw() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < 0) { p.y = canvas.height; p.x = Math.random() * canvas.width; }
      ctx.fillStyle = `hsla(${p.hue}, 80%, 70%, 0.7)`;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    });
    portalAnim = requestAnimationFrame(draw);
  }
  draw();
}

/** Stage 3 - Supply crate */
registerScene('stage3', {
  onEnter() {
    const crate = document.getElementById('crate-btn');
    const reveal = document.getElementById('crate-reveal');
    const lid = document.getElementById('crate-lid');
    reveal.hidden = true;
    crate.classList.remove('crate--open');

    crate.onclick = () => {
      if (gameState.crateOpened) return;
      gameState.crateOpened = true;
      crate.classList.add('crate--open');
      audio.playSfx('explosion');
      reveal.hidden = false;
    };

    document.getElementById('btn-stage3-next').onclick = () => {
      audio.playSfx('click');
      goToScene('minigame');
    };
  },
});

/** Stage 4 - Minigame */
registerScene('minigame', {
  onEnter() {
    audio.stopBirthdayLoop();
    audio.setMode('game');
    loadYuumiSprites().catch(() => {});
    loadHeroSprites().catch(() => {});

    const game = startMinigame(gameState.character || 'mage', () => {
      stopMinigame();
      goToScene('ending');
    });

    game.paused = true;
    game.waves.paused = true;
    game.ui.showStart(() => {
      game.ui.hide();
      game.paused = false;
      game.waves.paused = false;
      audio.startGameBgm();
      audio.playSfx('wave');
    });
  },
  onLeave() {
    stopMinigame();
    audio.stopGameBgm();
  },
});

/** Ending celebration */
let endingAnim = null;
let endingConfettiInterval = null;
let endingFireworkInterval = null;

registerScene('ending', {
  onEnter() {
    spawnConfetti(60);
    audio.setMode('site');
    audio.startBirthdayLoop();
    audio.playSfx('victory');
    startEndingEffects();
    initBirthdayCard();
    initBirthdayCake();

    document.getElementById('btn-replay').onclick = () => {
      gameState.crateOpened = false;
      gameState.starsCollected = 0;
      audio.playSfx('click');
      goToScene('intro');
    };
  },
  onLeave() {
    if (endingAnim) cancelAnimationFrame(endingAnim);
    endingAnim = null;
    if (endingConfettiInterval) {
      clearInterval(endingConfettiInterval);
      endingConfettiInterval = null;
    }
    if (endingFireworkInterval) {
      clearInterval(endingFireworkInterval);
      endingFireworkInterval = null;
    }
    stopCake3D();
  },
});

function initBirthdayCard() {
  const pages = [...document.querySelectorAll('.birthday-card__page')];
  const prevBtn = document.getElementById('btn-card-prev');
  const nextBtn = document.getElementById('btn-card-next');
  const indicator = document.getElementById('card-page-indicator');
  const flipInner = document.getElementById('birthday-card-inner');
  const flipWrap = document.getElementById('birthday-card-flip');
  const openBtn = document.getElementById('birthday-card-open');
  const cover = document.getElementById('birthday-card-cover');
  if (!pages.length || !prevBtn || !nextBtn || !flipInner) return;

  let current = 0;
  let isOpen = false;

  flipInner.classList.remove('is-open');
  flipWrap?.classList.remove('is-open');
  if (openBtn) openBtn.hidden = false;

  function showPage(index) {
    current = Math.max(0, Math.min(index, pages.length - 1));
    pages.forEach((page, i) => {
      const active = i === current;
      page.hidden = !active;
      page.classList.toggle('birthday-card__page--active', active);
    });
    if (indicator) indicator.textContent = `${current + 1} / ${pages.length}`;
    prevBtn.disabled = current === 0;
    nextBtn.disabled = current >= pages.length - 1;
  }

  function openCard() {
    if (isOpen) return;
    isOpen = true;
    flipInner.classList.add('is-open');
    flipWrap?.classList.add('is-open');
    if (openBtn) openBtn.hidden = true;
    audio.playSfx('pickup');
    showPage(0);
  }

  openBtn.onclick = (e) => {
    e.stopPropagation();
    openCard();
  };

  cover.onclick = () => {
    if (!isOpen) openCard();
  };

  prevBtn.onclick = () => {
    if (!isOpen || current <= 0) return;
    audio.playSfx('click');
    showPage(current - 1);
  };

  nextBtn.onclick = () => {
    if (!isOpen || current >= pages.length - 1) return;
    audio.playSfx('click');
    showPage(current + 1);
  };

  showPage(0);
}

function initBirthdayCake() {
  startCake3D('birthday-cake-canvas', {
    onClick: () => {
      spawnConfetti(90);
      audio.playSfx('levelup');
      document.getElementById('birthday-cake-wrap')?.classList.add('birthday-cake-3d--pop');
      setTimeout(() => {
        document.getElementById('birthday-cake-wrap')?.classList.remove('birthday-cake-3d--pop');
      }, 450);
    },
  });
}

function startEndingEffects() {
  const canvas = document.getElementById('ending-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const fireworks = [];
  const fallingConfetti = [];
  const colors = ['#ff6b9d', '#ffd93d', '#6bcb77', '#9b5de5', '#4ecdc4', '#ffeaa7'];

  function spawnFirework() {
    fireworks.push({
      x: Math.random() * window.innerWidth,
      y: window.innerHeight,
      targetY: 80 + Math.random() * (window.innerHeight * 0.4),
      vy: -6 - Math.random() * 4,
      exploded: false,
      particles: [],
      hue: Math.random() * 360,
    });
  }

  function spawnFallingConfetti() {
    fallingConfetti.push({
      x: Math.random() * window.innerWidth,
      y: -12 - Math.random() * 40,
      vx: (Math.random() - 0.5) * 1.8,
      vy: 1.2 + Math.random() * 2.2,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.12,
      w: 5 + Math.random() * 5,
      h: 4 + Math.random() * 4,
      color: colors[Math.floor(Math.random() * colors.length)],
    });
  }

  const fireworkInterval = setInterval(spawnFirework, 650);
  endingFireworkInterval = fireworkInterval;
  endingConfettiInterval = setInterval(spawnFallingConfetti, 110);

  for (let i = 0; i < 24; i++) spawnFallingConfetti();

  function loop() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let i = fallingConfetti.length - 1; i >= 0; i--) {
      const piece = fallingConfetti[i];
      piece.x += piece.vx;
      piece.y += piece.vy;
      piece.rot += piece.vr;
      ctx.save();
      ctx.translate(piece.x, piece.y);
      ctx.rotate(piece.rot);
      ctx.fillStyle = piece.color;
      ctx.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
      ctx.restore();
      if (piece.y > canvas.height + 20) fallingConfetti.splice(i, 1);
    }

    fireworks.forEach((fw, i) => {
      if (!fw.exploded) {
        fw.y += fw.vy;
        ctx.fillStyle = '#ffd93d';
        ctx.fillRect(fw.x, fw.y, 4, 4);
        if (fw.y <= fw.targetY) {
          fw.exploded = true;
          for (let j = 0; j < 24; j++) {
            const a = (Math.PI * 2 * j) / 24;
            fw.particles.push({
              x: fw.x, y: fw.y,
              vx: Math.cos(a) * (2 + Math.random() * 3),
              vy: Math.sin(a) * (2 + Math.random() * 3),
              life: 40 + Math.random() * 20,
            });
          }
        }
      } else {
        fw.particles = fw.particles.filter(p => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.05;
          p.life--;
          ctx.fillStyle = `hsl(${fw.hue}, 80%, 60%)`;
          ctx.fillRect(p.x, p.y, 3, 3);
          return p.life > 0;
        });
        if (fw.particles.length === 0) fireworks.splice(i, 1);
      }
    });

    endingAnim = requestAnimationFrame(loop);
  }

  loop();
}
