/**
 * Main bootstrap - wires scenes, audio, and initial load
 */

import { audio } from './audio.js';
import { goToScene } from './scene-manager.js';
import './scenes.js';

function setupHelpPanel() {
  const panel = document.getElementById('help-panel');
  const openBtn = document.getElementById('btn-help');
  const closeBtn = document.getElementById('btn-help-close');
  const backdrop = document.getElementById('help-backdrop');
  if (!panel || !openBtn) return;

  const open = () => {
    panel.hidden = false;
    closeBtn?.focus();
  };

  const close = () => {
    panel.hidden = true;
    openBtn.focus();
  };

  openBtn.addEventListener('click', () => {
    audio.init();
    open();
  });

  closeBtn?.addEventListener('click', close);
  backdrop?.addEventListener('click', close);

  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !panel.hidden) close();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const muteBtn = document.getElementById('btn-mute');

  muteBtn.addEventListener('click', () => {
    audio.init();
    const muted = audio.toggleMute();
    muteBtn.textContent = muted ? '🔇' : '🔊';
    muteBtn.setAttribute('aria-label', muted ? 'Bật âm thanh' : 'Tắt âm thanh');
  });

  setupHelpPanel();

  // Init audio on first interaction anywhere
  document.body.addEventListener('click', () => audio.init(), { once: true });

  goToScene('intro');
});
