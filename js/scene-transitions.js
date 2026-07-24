/**
 * Scene transitions - blur, float-in, staggered card reveals
 */

const STORY_SCENES = new Set([
  'intro', 'title', 'characters', 'stage1', 'stage2', 'stage3', 'ending',
]);

const CARD_SELECTORS = [
  '.memory-card',
  '.dialog-box',
  '.title-card',
  '.title-board',
  '.scene-header',
  '.char-card',
  '.star-collect',
  '.crate-scene',
  '.crate-reveal',
  '.birthday-message',
  '.birthday-card',
  '.birthday-card-flip',
  '.achievement',
  '.birthday-cake-3d',
  '.intro-board',
].join(', ');

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function resetCardAnimations(sceneEl) {
  if (!sceneEl) return;
  sceneEl.querySelectorAll('.card-enter, .card-enter--active').forEach(el => {
    el.classList.remove('card-enter', 'card-enter--active');
    el.style.animationDelay = '';
  });
}

export function animateCardsIn(sceneEl) {
  if (!sceneEl) return;
  const cards = sceneEl.querySelectorAll(CARD_SELECTORS);
  const reduced = prefersReducedMotion();

  cards.forEach((el, i) => {
    el.classList.remove('card-enter', 'card-enter--active');
    if (reduced) return;
    el.classList.add('card-enter');
    el.style.animationDelay = `${0.1 + i * 0.13}s`;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => el.classList.add('card-enter--active'));
    });
  });
}

export function flashTransition() {
  if (prefersReducedMotion()) return;
  const flash = document.getElementById('scene-flash');
  if (!flash) return;
  flash.classList.remove('scene-flash--active');
  void flash.offsetWidth;
  flash.classList.add('scene-flash--active');
  setTimeout(() => flash.classList.remove('scene-flash--active'), 650);
}

export function shouldCelebrateTransition(sceneName) {
  return STORY_SCENES.has(sceneName) && sceneName !== 'intro';
}

export async function runSceneTransition(current, next) {
  const reduced = prefersReducedMotion();

  if (current && current !== next && !reduced) {
    current.classList.add('scene--exit');
    flashTransition();
    await wait(400);
  }

  if (current && current !== next) {
    current.classList.remove('scene--active', 'scene--exit');
  }

  resetCardAnimations(next);
  next.classList.add('scene--active');

  if (!reduced) {
    next.classList.add('scene--enter');
    await wait(30);
    next.classList.add('scene--enter-active');
    animateCardsIn(next);
    await wait(720);
    next.classList.remove('scene--enter', 'scene--enter-active');
  } else {
    animateCardsIn(next);
  }
}

export { wait };
