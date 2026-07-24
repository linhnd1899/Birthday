/**
 * Volumetric 3D birthday cake — Three.js lazy susan + drag spin + flickering flames
 */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

let renderer = null;
let scene = null;
let camera = null;
let cakeGroup = null;
let flames = [];
let animId = null;
let autoSpin = 0.004;
let userRotation = 0;
let isDragging = false;
let lastPointerX = 0;
let canvasEl = null;
let onClickHandler = null;
let reducedMotion = false;

function makeFrostingMaterial(color) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.55,
    metalness: 0.05,
  });
}

function addTier(group, radius, height, y, color, dripColor) {
  const geo = new THREE.CylinderGeometry(radius, radius * 1.02, height, 48);
  const mesh = new THREE.Mesh(geo, makeFrostingMaterial(color));
  mesh.position.y = y + height / 2;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  const dripGeo = new THREE.TorusGeometry(radius * 1.04, 0.06, 8, 48);
  const drip = new THREE.Mesh(dripGeo, makeFrostingMaterial(dripColor || color));
  drip.rotation.x = Math.PI / 2;
  drip.position.y = y + height - 0.02;
  group.add(drip);

  return mesh;
}

function addSprinkles(group, radius, y, count = 18) {
  const colors = [0xff7675, 0xfdcb6e, 0x74b9ff, 0xa29bfe, 0x55efc4, 0xffffff];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const r = radius * (0.55 + Math.random() * 0.4);
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.035 + Math.random() * 0.025, 8, 8),
      new THREE.MeshStandardMaterial({
        color: colors[Math.floor(Math.random() * colors.length)],
        roughness: 0.4,
      })
    );
    dot.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    group.add(dot);
  }
}

function addCandle(group, x, z, baseY) {
  const candle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.055, 0.55, 12),
    new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.6 })
  );
  candle.position.set(x, baseY + 0.28, z);
  candle.castShadow = true;
  group.add(candle);

  const wick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.06, 8),
    new THREE.MeshStandardMaterial({ color: 0x2d3436 })
  );
  wick.position.set(x, baseY + 0.58, z);
  group.add(wick);

  const flameGeo = new THREE.ConeGeometry(0.07, 0.18, 12);
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xff7675,
    emissive: 0xff9f43,
    emissiveIntensity: 1.2,
    transparent: true,
    opacity: 0.92,
    roughness: 0.2,
  });
  const flame = new THREE.Mesh(flameGeo, flameMat);
  flame.position.set(x, baseY + 0.72, z);
  group.add(flame);

  const glow = new THREE.PointLight(0xff9f43, 0.45, 2.5);
  glow.position.set(x, baseY + 0.75, z);
  group.add(glow);

  flames.push({ mesh: flame, light: glow, baseY: baseY + 0.72, phase: Math.random() * Math.PI * 2 });
}

function buildCake() {
  const group = new THREE.Group();

  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.6, 0.12, 48),
    new THREE.MeshStandardMaterial({ color: 0xeceff1, roughness: 0.35, metalness: 0.15 })
  );
  plate.position.y = 0.06;
  plate.receiveShadow = true;
  group.add(plate);

  addTier(group, 1.35, 0.55, 0.12, 0x55efc4, 0x00b894);
  addSprinkles(group, 1.35, 0.62, 22);
  addTier(group, 1.05, 0.5, 0.67, 0xfdcb6e, 0xe17055);
  addSprinkles(group, 1.05, 1.12, 16);
  addTier(group, 0.78, 0.42, 1.17, 0xff7675, 0xe84393);
  addSprinkles(group, 0.78, 1.55, 12);

  const topFrost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.78, 0.82, 0.08, 48),
    makeFrostingMaterial(0xffeaa7)
  );
  topFrost.position.y = 1.63;
  group.add(topFrost);

  [[-0.28, -0.22], [0, 0.26], [0.3, -0.18]].forEach(([x, z]) => addCandle(group, x, z, 1.55));

  group.position.y = -0.85;
  return group;
}

let dragDistance = 0;

function onPointerDown(e) {
  isDragging = true;
  dragDistance = 0;
  lastPointerX = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
}

function onPointerMove(e) {
  if (!isDragging) return;
  const x = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
  dragDistance += Math.abs(x - lastPointerX);
  userRotation += (x - lastPointerX) * 0.012;
  lastPointerX = x;
}

function onPointerUp() {
  isDragging = false;
}

function onResize() {
  if (!renderer || !camera || !canvasEl) return;
  const parent = canvasEl.parentElement;
  const w = parent?.clientWidth || 320;
  const h = parent?.clientHeight || 280;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

function animateFlames(time) {
  flames.forEach((f) => {
    const flicker = 0.85 + Math.sin(time * 0.012 + f.phase) * 0.12 + Math.random() * 0.06;
    f.mesh.scale.set(flicker, 1.05 + Math.sin(time * 0.018 + f.phase) * 0.15, flicker);
    f.mesh.material.emissiveIntensity = 0.9 + Math.sin(time * 0.02 + f.phase) * 0.35;
    f.light.intensity = 0.35 + Math.sin(time * 0.015 + f.phase) * 0.15;
    f.mesh.position.y = f.baseY + Math.sin(time * 0.01 + f.phase) * 0.015;
  });
}

function loop(time) {
  if (!renderer || !scene || !camera) return;
  animId = requestAnimationFrame(loop);

  if (cakeGroup) {
    if (!reducedMotion && !isDragging) {
      userRotation += autoSpin;
    }
    cakeGroup.rotation.y = userRotation;
  }

  animateFlames(time);
  renderer.render(scene, camera);
}

export function startCake3D(canvasId, { onClick } = {}) {
  stopCake3D();

  canvasEl = document.getElementById(canvasId);
  if (!canvasEl) return;

  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  flames = [];
  userRotation = 0;

  const parent = canvasEl.parentElement;
  const w = parent?.clientWidth || 320;
  const h = parent?.clientHeight || 280;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
  camera.position.set(0, 1.65, 4.2);
  camera.lookAt(0, 0.55, 0);

  renderer = new THREE.WebGLRenderer({ canvas: canvasEl, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);

  const ambient = new THREE.AmbientLight(0xffffff, 0.65);
  scene.add(ambient);

  const key = new THREE.DirectionalLight(0xfff5e6, 1.1);
  key.position.set(3, 6, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(512, 512);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xa29bfe, 0.45);
  rim.position.set(-4, 3, -2);
  scene.add(rim);

  const fill = new THREE.PointLight(0xfd79a8, 0.35, 12);
  fill.position.set(0, 2, 3);
  scene.add(fill);

  cakeGroup = buildCake();
  scene.add(cakeGroup);

  onClickHandler = () => {
    if (dragDistance > 8) return;
    onClick?.();
  };
  canvasEl.addEventListener('click', onClickHandler);
  canvasEl.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('resize', onResize);

  loop(0);
}

export function stopCake3D() {
  if (animId) {
    cancelAnimationFrame(animId);
    animId = null;
  }

  if (canvasEl) {
    canvasEl.removeEventListener('click', onClickHandler);
    canvasEl.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
  }
  window.removeEventListener('resize', onResize);

  if (renderer) {
    renderer.dispose();
    renderer = null;
  }

  scene = null;
  camera = null;
  cakeGroup = null;
  flames = [];
  canvasEl = null;
  onClickHandler = null;
}
