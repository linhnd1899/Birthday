/**
 * Wave manager - 3 waves total, Yuumi boss on wave 3
 */

import { spawnEnemy, getSpawnPosition } from './enemies.js';
import { audio } from '../audio.js';

export class WaveManager {
  constructor() {
    this.wave = 1;
    this.timer = 25;
    this.spawnTimer = 0;
    this.spawnRate = 1.2;
    this.maxEnemies = 35;
    this.bossSpawned = false;
    this.paused = false;
    this.finalWave = 3;
  }

  reset() {
    this.wave = 1;
    this.timer = 25;
    this.spawnTimer = 0;
    this.spawnRate = 1.2;
    this.bossSpawned = false;
    this.paused = false;
  }

  isFinalBossWave() {
    return this.wave >= this.finalWave;
  }

  update(dt, game) {
    if (this.paused) return null;

    this.timer -= dt;
    this.spawnTimer -= dt;

    const isFinal = this.isFinalBossWave();
    const aliveBoss = game.enemies.some(e => e.isBoss);

    // Spawn regular enemies (not during final boss wave until boss dead)
    if (!isFinal && this.spawnTimer <= 0 && game.enemies.length < this.maxEnemies + this.wave * 3) {
      const pos = getSpawnPosition(game.player, game.width, game.height, game.camera);
      game.enemies.push(spawnEnemy(pos.x, pos.y, this.wave));
      this.spawnTimer = this.spawnRate / (1 + this.wave * 0.1);
    }

    // Final boss Yuumi at Baron pit
    if (isFinal && !this.bossSpawned && !aliveBoss) {
      this.bossSpawned = true;
      const spawn = game.map.bossSpawn;
      game.enemies.push(spawnEnemy(spawn.x, spawn.y, this.wave, true));
      audio.playSfx('boss');
      game.shake();
      return { type: 'boss', wave: this.wave };
    }

    // Advance wave (stop at final wave)
    if (this.timer <= 0 && this.wave < this.finalWave) {
      this.wave++;
      this.timer = Math.max(12, 22 - this.wave * 2);
      this.spawnRate = Math.max(0.5, 1.2 - this.wave * 0.1);
      audio.playSfx('wave');
      return { type: 'wave', wave: this.wave };
    }

    return null;
  }

  getHUD() {
    return {
      wave: this.wave,
      maxWave: this.finalWave,
      timer: Math.ceil(Math.max(0, this.timer)),
    };
  }
}
