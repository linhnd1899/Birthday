/**
 * SceneManager - handles scene transitions and global state
 */

import { audio } from './audio.js';
import {
  runSceneTransition,
  shouldCelebrateTransition,
  wait,
} from './scene-transitions.js';

export const gameState = {
  character: null, // 'mage' | 'sniper' | 'hunter'
  starsCollected: 0,
  crateOpened: false,
};

const scenes = new Map();

export function registerScene(name, handlers) {
  scenes.set(name, handlers);
}

export function getSceneEl(name) {
  return document.querySelector(`[data-scene="${name}"]`);
}

export async function goToScene(name, data = {}) {
  const current = document.querySelector('.scene--active');
  const next = getSceneEl(name);
  if (!next) return;

  const prevName = current?.dataset.scene;
  if (prevName && scenes.get(prevName)?.onLeave) {
    scenes.get(prevName).onLeave();
  }

  await runSceneTransition(current, next);

  if (shouldCelebrateTransition(name)) {
    spawnConfetti(18);
    await wait(120);
  }

  // Audio mode switch
  if (name === 'minigame') {
    audio.setMode('game');
  } else if (name === 'ending') {
    audio.setMode('site');
    audio.startBirthdayLoop();
    audio.playSfx('victory');
  } else if (name === 'intro') {
    audio.setMode('site');
  } else {
    audio.setMode('site');
  }

  const handler = scenes.get(name);
  if (handler?.onEnter) {
    await handler.onEnter(data);
  }
}

export function triggerScreenShake() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const el = document.getElementById('screen-shake');
  el.classList.remove('screen-shake--shake');
  void el.offsetWidth;
  el.classList.add('screen-shake--shake');
  setTimeout(() => el.classList.remove('screen-shake--shake'), 400);
}

export function spawnConfetti(count = 40) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#ff6b9d', '#ffd93d', '#6bcb77', '#9b5de5', '#4ecdc4'];
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.top = `${-10 - Math.random() * 20}px`;
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.animationDuration = `${2 + Math.random() * 2}s`;
    piece.style.animationDelay = `${Math.random() * 0.5}s`;
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 4000);
  }
}
