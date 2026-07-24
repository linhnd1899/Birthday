/**
 * AudioManager - Korean birthday melody for site scenes, game BGM + SFX for minigame
 */

const BIRTHDAY_MELODY = [
  { freq: 523.25, dur: 0.35 }, { freq: 523.25, dur: 0.15 }, { freq: 587.33, dur: 0.5 },
  { freq: 523.25, dur: 0.5 }, { freq: 698.46, dur: 0.5 }, { freq: 659.25, dur: 0.75 },
  { freq: 523.25, dur: 0.35 }, { freq: 523.25, dur: 0.15 }, { freq: 587.33, dur: 0.5 },
  { freq: 523.25, dur: 0.5 }, { freq: 783.99, dur: 0.5 }, { freq: 698.46, dur: 0.75 },
  { freq: 523.25, dur: 0.35 }, { freq: 523.25, dur: 0.15 }, { freq: 1046.5, dur: 0.5 },
  { freq: 880.0, dur: 0.5 }, { freq: 698.46, dur: 0.5 }, { freq: 659.25, dur: 0.5 }, { freq: 587.33, dur: 0.75 },
  { freq: 987.77, dur: 0.35 }, { freq: 987.77, dur: 0.15 }, { freq: 880.0, dur: 0.5 },
  { freq: 698.46, dur: 0.5 }, { freq: 783.99, dur: 0.5 }, { freq: 698.46, dur: 0.9 },
];

const GAME_BGM = [
  { freq: 196, dur: 0.2 }, { freq: 220, dur: 0.2 }, { freq: 262, dur: 0.2 }, { freq: 294, dur: 0.2 },
  { freq: 330, dur: 0.2 }, { freq: 294, dur: 0.2 }, { freq: 262, dur: 0.2 }, { freq: 220, dur: 0.2 },
  { freq: 196, dur: 0.2 }, { freq: 220, dur: 0.2 }, { freq: 247, dur: 0.2 }, { freq: 262, dur: 0.4 },
  { freq: 220, dur: 0.2 }, { freq: 247, dur: 0.2 }, { freq: 294, dur: 0.4 }, { freq: 262, dur: 0.4 },
];

class AudioManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.mode = 'site';
    this.birthdayLoop = false;
    this.birthdayTimeout = null;
    this.gameBgmLoop = false;
    this.gameBgmTimeout = null;
    this.initialized = false;
    this.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  init() {
    if (this.initialized) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.initialized = true;
  }

  setMuted(m) {
    this.muted = m;
    if (m) {
      this.stopBirthdayLoop();
      this.stopGameBgm();
    } else if (this.mode === 'game') {
      this.startGameBgm();
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === 'game') {
      this.stopBirthdayLoop();
    } else {
      this.stopGameBgm();
    }
  }

  startBirthdayLoop() {
    if (this.muted || this.reduceMotion || this.mode === 'game' || !this.ctx) return;
    this.stopBirthdayLoop();
    this._playBirthdayOnce();
  }

  stopBirthdayLoop() {
    this.birthdayLoop = false;
    if (this.birthdayTimeout) {
      clearTimeout(this.birthdayTimeout);
      this.birthdayTimeout = null;
    }
  }

  _playBirthdayOnce() {
    if (this.muted || this.mode === 'game' || !this.ctx) return;
    this.birthdayLoop = true;
    let time = this.ctx.currentTime + 0.05;
    const gap = 0.05;

    BIRTHDAY_MELODY.forEach(({ freq, dur }) => {
      this._tone(freq, time, dur, 'square', 0.06);
      time += dur + gap;
    });

    this.birthdayTimeout = setTimeout(() => {
      if (this.birthdayLoop && this.mode === 'site' && !this.muted) {
        this._playBirthdayOnce();
      }
    }, (time - this.ctx.currentTime) * 1000 + 1500);
  }

  startGameBgm() {
    if (this.muted || this.mode !== 'game' || !this.ctx) return;
    this.stopGameBgm();
    this._playGameBgmOnce();
  }

  stopGameBgm() {
    this.gameBgmLoop = false;
    if (this.gameBgmTimeout) {
      clearTimeout(this.gameBgmTimeout);
      this.gameBgmTimeout = null;
    }
  }

  _playGameBgmOnce() {
    if (this.muted || this.mode !== 'game' || !this.ctx) return;
    this.gameBgmLoop = true;
    let time = this.ctx.currentTime + 0.05;
    const gap = 0.04;

    GAME_BGM.forEach(({ freq, dur }) => {
      this._tone(freq, time, dur, 'triangle', 0.05);
      time += dur + gap;
    });

    this.gameBgmTimeout = setTimeout(() => {
      if (this.gameBgmLoop && this.mode === 'game' && !this.muted) {
        this._playGameBgmOnce();
      }
    }, (time - this.ctx.currentTime) * 1000 + 400);
  }

  _tone(freq, start, dur, type = 'square', vol = 0.08) {
    if (!this.ctx || this.muted) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  playSfx(name) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const sfx = {
      shoot: () => { this._tone(880, t, 0.05, 'square', 0.04); this._tone(1200, t + 0.02, 0.04, 'square', 0.03); },
      hit: () => { this._tone(150, t, 0.1, 'sawtooth', 0.08); this._tone(100, t + 0.05, 0.12, 'square', 0.06); },
      playerHit: () => { this._tone(120, t, 0.15, 'sawtooth', 0.09); this._tone(80, t + 0.08, 0.1, 'square', 0.07); },
      crit: () => { this._tone(660, t, 0.06, 'square', 0.07); this._tone(990, t + 0.05, 0.08, 'square', 0.06); },
      kill: () => { this._tone(440, t, 0.05, 'square', 0.05); this._tone(550, t + 0.05, 0.05, 'square', 0.04); this._tone(660, t + 0.1, 0.1, 'square', 0.04); },
      levelup: () => { [523, 659, 784, 1047].forEach((f, i) => this._tone(f, t + i * 0.08, 0.12, 'square', 0.07)); },
      revive: () => { [392, 494, 587, 784].forEach((f, i) => this._tone(f, t + i * 0.1, 0.15, 'sine', 0.07)); },
      explosion: () => { for (let i = 0; i < 5; i++) this._tone(80 + Math.random() * 120, t + i * 0.03, 0.1, 'sawtooth', 0.05); },
      boss: () => { [110, 87, 73].forEach((f, i) => this._tone(f, t + i * 0.2, 0.3, 'sawtooth', 0.08)); },
      victory: () => { [523, 587, 659, 784, 880, 1047].forEach((f, i) => this._tone(f, t + i * 0.12, 0.2, 'square', 0.08)); },
      click: () => this._tone(600, t, 0.04, 'square', 0.04),
      pickup: () => { this._tone(880, t, 0.06, 'sine', 0.05); this._tone(1100, t + 0.05, 0.08, 'sine', 0.04); },
      wave: () => { this._tone(330, t, 0.15, 'square', 0.06); this._tone(440, t + 0.15, 0.2, 'square', 0.06); },
    };
    (sfx[name] || sfx.click)();
  }
}

export const audio = new AudioManager();
