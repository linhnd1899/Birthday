/**
 * Game UI overlay - level up, pause, death, lives
 */

import { rollUpgrades } from './upgrades.js';
import { audio } from '../audio.js';

export class GameUI {
  constructor(overlayEl, panelEl) {
    this.overlay = overlayEl;
    this.panel = panelEl;
    this.takenUpgrades = new Set();
  }

  show() {
    this.overlay.hidden = false;
  }

  hide() {
    this.overlay.hidden = true;
    this.panel.innerHTML = '';
  }

  showLevelUp(player, charType, callback) {
    const options = rollUpgrades(3, this.takenUpgrades, charType);
    this.panel.innerHTML = `
      <div class="pixel-card pixel-card--overlay">
        <h3 class="overlay-panel__title">Lên Cấp ${player.level}!</h3>
        <p class="overlay-panel__sub">Chọn 1 nâng cấp (game tạm dừng)</p>
        <div class="upgrade-grid">
          ${options.map(u => `
            <button class="upgrade-card upgrade-card--${u.rarity}" data-upgrade="${u.id}">
              <div class="upgrade-card__rarity">${u.rarity}</div>
              <div class="upgrade-card__name">${u.name}</div>
              <div class="upgrade-card__desc">${u.desc}</div>
            </button>
          `).join('')}
        </div>
      </div>
    `;
    this.show();
    audio.playSfx('levelup');

    this.panel.querySelectorAll('[data-upgrade]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.takenUpgrades.add(btn.dataset.upgrade);
        this.hide();
        callback(btn.dataset.upgrade);
      });
    });
  }

  showPause(onResume, onRestart) {
    this.panel.innerHTML = `
      <div class="pixel-card pixel-card--overlay">
        <h3 class="overlay-panel__title">Tạm Dừng</h3>
        <p class="overlay-panel__sub">Hera cũng cần nghỉ giữa các wave!</p>
        <div class="overlay-actions">
          <button class="pixel-btn pixel-btn--primary" id="btn-resume">Tiếp tục</button>
          <button class="pixel-btn" id="btn-restart-game">Chơi lại</button>
        </div>
      </div>
    `;
    this.show();
    document.getElementById('btn-resume')?.addEventListener('click', () => { this.hide(); onResume(); });
    document.getElementById('btn-restart-game')?.addEventListener('click', onRestart);
  }

  showRevive(livesLeft, onContinue) {
    this.panel.innerHTML = `
      <div class="pixel-card pixel-card--overlay pixel-card--danger">
        <h3 class="overlay-panel__title">Bạn Bị Hạ!</h3>
        <p class="overlay-panel__sub">Còn <strong>${livesLeft}</strong> mạng · Hồi sinh ngay!</p>
        <button class="pixel-btn pixel-btn--primary" id="btn-revive">Hồi Sinh</button>
      </div>
    `;
    this.show();
    document.getElementById('btn-revive')?.addEventListener('click', () => { this.hide(); onContinue(); });
  }

  showGameOver(onRetry) {
    this.panel.innerHTML = `
      <div class="pixel-card pixel-card--overlay pixel-card--danger">
        <h3 class="overlay-panel__title">Hết Mạng!</h3>
        <p class="overlay-panel__sub">3 mạng đã dùng hết. Thử lại trận boss nhé Hera!</p>
        <button class="pixel-btn pixel-btn--primary" id="btn-retry">Thử Lại</button>
      </div>
    `;
    this.show();
    document.getElementById('btn-retry')?.addEventListener('click', onRetry);
  }

  showVictoryTransition() {
    this.panel.innerHTML = `
      <div class="pixel-card pixel-card--overlay pixel-card--gold">
        <h3 class="overlay-panel__title">Yuumi Đã Bị Hạ!</h3>
        <p class="overlay-panel__sub">Summoner's Rift đang biến thành tiệc sinh nhật...</p>
      </div>
    `;
    this.show();
  }

  showStart(onStart) {
    this.panel.innerHTML = `
      <div class="pixel-card pixel-card--overlay">
        <h3 class="overlay-panel__title">Trận Boss Summoner's Rift!</h3>
        <p class="overlay-panel__sub">WASD di chuyển · Chuột nhắm · Click/Space tấn công<br>3 sóng · Sóng cuối: Boss Yuumi · <strong>3 mạng</strong></p>
        <button class="pixel-btn pixel-btn--primary" id="btn-game-start">Chiến!</button>
      </div>
    `;
    this.show();
    document.getElementById('btn-game-start')?.addEventListener('click', onStart);
  }

  reset() {
    this.takenUpgrades.clear();
    this.hide();
  }
}

export function updateHUD(player, waveManager, lives) {
  const hpEl = document.getElementById('hud-hp');
  const expEl = document.getElementById('hud-exp');
  const waveEl = document.getElementById('hud-wave');
  const levelEl = document.getElementById('hud-level');
  const killsEl = document.getElementById('hud-kills');
  const timerEl = document.getElementById('hud-timer');
  const livesEl = document.getElementById('hud-lives');

  if (hpEl) hpEl.style.width = `${Math.max(0, (player.hp / player.maxHp) * 100)}%`;
  if (expEl) expEl.style.width = `${(player.exp / player.expToLevel) * 100}%`;
  const hud = waveManager.getHUD();
  if (waveEl) waveEl.textContent = `${hud.wave}/${hud.maxWave}`;
  if (levelEl) levelEl.textContent = player.level;
  if (killsEl) killsEl.textContent = player.kills;
  if (timerEl) timerEl.textContent = hud.timer;
  if (livesEl) livesEl.textContent = lives;
}
