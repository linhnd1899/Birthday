/**
 * Input handling - keyboard, mouse, mobile joystick
 */

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = {};
    this.mouse = { x: 0, y: 0, down: false, worldX: 0, worldY: 0 };
    this.joystick = { x: 0, y: 0, active: false };
    this._bind();
  }

  _bind() {
    window.addEventListener('keydown', e => {
      this.keys[e.code] = true;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', e => { this.keys[e.code] = false; });

    this.canvas.addEventListener('mousemove', e => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - rect.left;
      this.mouse.y = e.clientY - rect.top;
      this.mouse.active = true;
    });
    this.canvas.addEventListener('mouseleave', () => { this.mouse.active = false; });
    this.canvas.addEventListener('mousedown', () => { this.mouse.down = true; });
    this.canvas.addEventListener('mouseup', () => { this.mouse.down = false; });

    // Touch aim
    this.canvas.addEventListener('touchmove', e => {
      e.preventDefault();
      const t = e.touches[0];
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = t.clientX - rect.left;
      this.mouse.y = t.clientY - rect.top;
    }, { passive: false });

    this._setupJoystick();
  }

  _setupJoystick() {
    const base = document.getElementById('joystick');
    const stick = document.getElementById('joystick-stick');
    if (!base || !stick) return;

    let touchId = null;
    const maxDist = 40;

    const updateStick = (cx, cy) => {
      const rect = base.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      let dx = cx - centerX;
      let dy = cy - centerY;
      const dist = Math.hypot(dx, dy);
      if (dist > maxDist) {
        dx = (dx / dist) * maxDist;
        dy = (dy / dist) * maxDist;
      }
      stick.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      this.joystick.x = dx / maxDist;
      this.joystick.y = dy / maxDist;
      this.joystick.active = dist > 8;
    };

    const reset = () => {
      stick.style.transform = 'translate(-50%, -50%)';
      this.joystick.x = 0;
      this.joystick.y = 0;
      this.joystick.active = false;
      touchId = null;
    };

    base.addEventListener('touchstart', e => {
      e.preventDefault();
      touchId = e.changedTouches[0].identifier;
      updateStick(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
    }, { passive: false });

    base.addEventListener('touchmove', e => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === touchId) updateStick(t.clientX, t.clientY);
      }
    }, { passive: false });

    base.addEventListener('touchend', reset);
  }

  getMovement() {
    let mx = 0, my = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) my -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) my += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) mx -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) mx += 1;

    if (this.joystick.active) {
      mx = this.joystick.x;
      my = this.joystick.y;
    }

    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    return { x: mx, y: my };
  }

  updateWorldCoords(camera) {
    this.mouse.worldX = this.mouse.x + camera.x;
    this.mouse.worldY = this.mouse.y + camera.y;
  }

  /** True on touch devices for auto-fire toward aim */
  isMobile() {
    return window.matchMedia('(pointer: coarse)').matches;
  }

  destroy() {
    // listeners persist for page lifetime - acceptable for SPA
  }
}
