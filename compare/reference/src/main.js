import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { PALETTE, toon, glowMat, glowSprite } from './common.js';
import { buildBase, TRACK_Z } from './base.js';
import { buildStation } from './station.js';
import { buildTram } from './tram.js';
import { buildPlatform, buildSnowfall, buildSmoke } from './platform.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.14;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d1730);
scene.fog = new THREE.FogExp2(0x101d38, 0.013);

// Anime winter night sky gradient dome
{
  const c = document.createElement('canvas');
  c.width = 64; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#081127');
  g.addColorStop(0.38, '#122243');
  g.addColorStop(0.68, '#1e355e');
  g.addColorStop(0.88, '#2d4a75');
  g.addColorStop(1.0, '#3a5a82');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(240, 32, 20),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  scene.add(dome);
  // faint stars
  const starGeo = new THREE.BufferGeometry();
  const sp = [];
  for (let i = 0; i < 160; i++) {
    const t = Math.random() * Math.PI * 2;
    const y = 0.25 + Math.random() * 0.75;
    const r = Math.sqrt(1 - y * y) * 200;
    sp.push(Math.cos(t) * r, y * 200, Math.sin(t) * r);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({
    color: 0xd9e8ff, size: 0.62, transparent: true, opacity: 0.55, fog: false,
  })));
  // soft moon halo
  const moon = glowSprite(0xcfe2ff, 36, 0.28);
  moon.position.set(-72, 88, -120);
  scene.add(moon);
}

// ── Lighting: cool blue snowy night + warm interior contrast ──
const hemi = new THREE.HemisphereLight(0x9fc2ef, 0x2a3a5a, 1.28);
scene.add(hemi);

const moonLight = new THREE.DirectionalLight(0xa9c8f5, 1.65);
moonLight.position.set(-12, 18, 10);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);
moonLight.shadow.camera.left = -16;
moonLight.shadow.camera.right = 16;
moonLight.shadow.camera.top = 16;
moonLight.shadow.camera.bottom = -16;
moonLight.shadow.camera.near = 1;
moonLight.shadow.camera.far = 50;
moonLight.shadow.bias = -0.0005;
moonLight.shadow.normalBias = 0.02;
scene.add(moonLight);

const rimLight = new THREE.DirectionalLight(0x6e94d4, 0.55);
rimLight.position.set(10, 8, -14);
scene.add(rimLight);

// ── Build diorama ──
const { root: base, signal: baseSignal, swayers } = buildBase(scene);
const station = buildStation(scene);
const platform = buildPlatform(scene);
const tram = buildTram(scene);
const snow = buildSnowfall(scene);

// chimney smoke positioned at the station chimney top
const smoke = buildSmoke(scene, new THREE.Vector3(-3.4, 5.4, 0.95));

// ── Camera & OrbitControls (free drag / rotate / zoom, no UI) ──
const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 600);
camera.position.set(15.0, 12.5, -17.5);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(-0.3, 1.2, -2.0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 8;
controls.maxDistance = 42;
controls.maxPolarAngle = Math.PI * 0.485;
controls.minPolarAngle = 0.14;
controls.enablePan = false; // comparison embed keeps both cameras centred on their dioramas
controls.maxDistance = 140; // allow wide framing in tall phone panes while staying inside the enlarged sky dome
controls.panSpeed = 0.6;
controls.rotateSpeed = 0.65;
controls.zoomSpeed = 0.8;
controls.update();

// ── Comparison bridge (postMessage) ──
// The comparison shell maps (az, el, ratio) between scenes; home distance = 1.
const HOME_TARGET = controls.target.clone();
const HOME_DIST = camera.position.distanceTo(controls.target);
// Fit the whole diorama in any pane shape, mirroring the way the companion scene scales its home distance.
function fitScale() { return Math.max(1, 1.62 / camera.aspect) * 1.1; }
function fittedHomeDist() { return HOME_DIST * fitScale(); }
let applying = false;
let orbitArmed = false;
let lastOrbitKey = '';
let readySent = false;
function emitOrbit(force = false) {
  if (applying || !orbitArmed || window.parent === window) return;
  const off = camera.position.clone().sub(controls.target);
  const dist = off.length();
  const az = Math.atan2(off.x, off.z);
  const el = Math.asin(Math.max(-1, Math.min(1, off.y / dist)));
  const ratio = dist / fittedHomeDist();
  const key = `${az.toFixed(4)}|${el.toFixed(4)}|${ratio.toFixed(4)}`;
  if (!force && key === lastOrbitKey) return;
  lastOrbitKey = key;
  window.parent.postMessage({ source: 'yukimigaoka', type: 'orbit', az, el, ratio }, '*');
}
function setOrbit(az, el, ratio) {
  applying = true;
  const fs = fitScale();
  // keep the original crispness when the camera backs away to fit a narrow pane
  if (scene.fog) scene.fog.density = 0.013 / fs;
  const dist = Math.max(controls.minDistance, Math.min(controls.maxDistance, HOME_DIST * fs * ratio));
  const ce = Math.cos(el);
  camera.position.copy(HOME_TARGET).add(new THREE.Vector3(Math.sin(az) * ce * dist, Math.sin(el) * dist, Math.cos(az) * ce * dist));
  controls.target.copy(HOME_TARGET);
  controls.update();
  lastOrbitKey = `${az.toFixed(4)}|${el.toFixed(4)}|${(dist / fittedHomeDist()).toFixed(4)}`;
  applying = false;
}
window.addEventListener('message', (ev) => {
  const m = ev.data;
  if (!m || m.source !== 'compare') return;
  if (m.type === 'set-orbit') { setOrbit(m.az, m.el, m.ratio); orbitArmed = true; }
});
window.__YUKIMIGAOKA__ = { camera, controls, scene, renderer, setOrbit, emitOrbit };

// ── Animation state ──
const clockObj = new THREE.Clock();
let elapsed = 0;
let gust = 0;
let nextGust = 4.5;
let gustActive = 0;
let nextSlide = 8;
let slideT = -1;
let doorPhase = 0;
let signalToggle = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clockObj.getDelta(), 0.05);
  elapsed += dt;

  // wind gust envelope
  if (elapsed > nextGust) {
    gustActive = 2.4 + Math.random() * 2.2;
    nextGust = elapsed + 9 + Math.random() * 11;
    gust = (Math.random() > 0.5 ? 1 : -1) * (0.8 + Math.random() * 0.7);
  }
  let gustStrength = 0;
  if (gustActive > 0) {
    gustActive -= dt;
    gustStrength = gust * Math.sin(Math.min(1, (2.4 - gustActive) / 2.4) * Math.PI);
  }
  const baseWind = 0.18 * Math.sin(elapsed * 0.31) + 0.08 * Math.sin(elapsed * 0.77);

  // snowfall
  const pos = snow.positions;
  for (let i = 0; i < snow.COUNT; i++) {
    const i3 = i * 3;
    const ph = snow.phases[i];
    const sp = snow.speeds[i];
    const wx = (baseWind + gustStrength) * (0.65 + snow.sizes[i] * 3.5);
    pos[i3] += (wx + Math.sin(elapsed * 0.9 + ph) * 0.14) * dt;
    pos[i3 + 1] -= sp * dt;
    pos[i3 + 2] += (Math.cos(elapsed * 0.55 + ph * 1.3) * 0.11 + gustStrength * 0.18) * dt;
    if (pos[i3 + 1] < -0.4) {
      pos[i3 + 1] = 13.5 + Math.random() * 2;
      pos[i3] = (Math.random() - 0.5) * 26;
      pos[i3 + 2] = (Math.random() - 0.5) * 26;
    }
    if (pos[i3] > 13.5) pos[i3] = -13.5;
    if (pos[i3] < -13.5) pos[i3] = 13.5;
  }
  snow.pts.geometry.attributes.position.needsUpdate = true;

  // roof snow occasional slide from canopy lip
  if (slideT < 0 && elapsed > nextSlide) {
    slideT = 0;
    nextSlide = elapsed + 11 + Math.random() * 12;
  }
  if (slideT >= 0) {
    slideT += dt;
    const ss = platform.shedSnow;
    const t = Math.min(1, slideT / 1.3);
    ss.mesh.position.y = ss.baseY - t * t * 2.9;
    ss.mesh.position.z -= dt * 0.55;
    ss.mesh.rotation.z += dt * 0.8;
    if (t >= 1) {
      ss.mesh.position.y = ss.baseY;
      ss.mesh.position.z = -1.175;
      ss.mesh.rotation.z = 0;
      slideT = -1;
    }
  }

  // tram sliding doors: open slowly, hold, close slowly
  doorPhase += dt * 0.11;
  const cyc = doorPhase % 1;
  let open = 0;
  if (cyc < 0.16) open = ease(cyc / 0.16);
  else if (cyc < 0.42) open = 1;
  else if (cyc < 0.58) open = 1 - ease((cyc - 0.42) / 0.16);
  for (const d of tram.doors) {
    const slide = open * 0.52;
    d.left.position.x = d.baseL - slide;
    d.right.position.x = d.baseR + slide;
  }

  // interior tram light gentle variation
  const flick = 0.92 + Math.sin(elapsed * 1.3) * 0.04 + Math.sin(elapsed * 3.7) * 0.02
    + (Math.sin(elapsed * 17.3) > 0.985 ? -0.16 : 0);
  for (const l of tram.tramLights) l.intensity = 11.0 * flick;
  for (const s of tram.lightStrips) s.material.opacity = 0.9 + (flick - 0.92);

  // station interior lamp subtle warmth pulse
  station.lamp.intensity = 20 * (0.96 + Math.sin(elapsed * 0.85) * 0.04);
  for (const [i, o] of station.interiorLamps.entries()) {
    o.glow.material.opacity = 0.4 + Math.sin(elapsed * 1.1 + i * 2) * 0.05;
  }
  // kerosene stove orange-red glow flicker
  const sf = 0.82 + Math.sin(elapsed * 5.3) * 0.12 + Math.sin(elapsed * 11.7) * 0.06;
  station.stove.fire.material.color.setRGB(1.0, 0.43 * sf, 0.16 * sf);
  station.stove.fireCore.material.color.setRGB(1.0, 0.78 * sf, 0.34 * sf);
  station.stove.fireGlow.material.opacity = 0.42 + sf * 0.18;

  // vending machine sign occasional flicker
  const vf = (Math.sin(elapsed * 23) > 0.96 || Math.sin(elapsed * 7.1) > 0.995) ? 0.52 : 1.0;
  station.vending.front.material.opacity = vf;
  station.vending.vmGlow.material.opacity = 0.26 * vf;
  station.vending.vmLight.intensity = 3.2 * vf;

  // railway signal slow switching green <-> red
  signalToggle += dt;
  const isGreen = (signalToggle % 16) > 6;
  const sRed = baseSignal.red, sGreen = baseSignal.green;
  sRed.material.color.setHex(isGreen ? 0x5a2a24 : 0xff4b3a);
  sGreen.material.color.setHex(isGreen ? 0x4fe08a : 0x244f3a);
  baseSignal.halo.material.opacity = isGreen ? 0.0 : 0.45;
  baseSignal.haloG.material.opacity = isGreen ? 0.4 : 0.0;

  // clocks ticking (23:04 -> approaching last tram at 23:08)
  const minAngle = -(23 * 60 + 4 + elapsed / 18) / 60 * Math.PI * 2;
  const hourAngle = -((23 + (4 + elapsed / 18) / 60) / 12) * Math.PI * 2;
  station.clock.minPivot.rotation.z = minAngle;
  station.clock.hourPivot.rotation.z = hourAngle;
  station.platformClock.minPivot.rotation.z = minAngle;
  station.platformClock.hourPivot.rotation.z = hourAngle;

  // window frost / condensation slowly breathing
  const fOp = 0.36 + Math.sin(elapsed * 0.24) * 0.09;
  for (const f of tram.frostPanes) f.material.opacity = fOp;
  station.frost.material.opacity = 0.55 + Math.sin(elapsed * 0.19 + 1) * 0.09;

  // pine branches sway in the cold wind
  for (const s of swayers) {
    s.obj.rotation.z = Math.sin(elapsed * 1.15 + s.phase) * s.amp * (1 + Math.abs(gustStrength) * 2.5);
    s.obj.rotation.x = Math.cos(elapsed * 0.85 + s.phase) * s.amp * 0.6;
  }

  // chimney smoke rising and drifting
  for (const p of smoke.puffs) {
    p.t += dt * p.speed;
    if (p.t > 1) p.t -= 1;
    const t = p.t;
    p.sprite.position.set(
      smoke.origin.x + t * (1.1 + baseWind * 2.5 + gustStrength * 1.4) + Math.sin(elapsed * 1.5 + p.wobble) * 0.12 * t,
      smoke.origin.y + t * 3.4,
      smoke.origin.z + Math.cos(elapsed * 0.9 + p.wobble) * 0.18 * t
    );
    const sc = 0.35 + t * 1.35;
    p.sprite.scale.set(sc, sc, 1);
    p.sprite.material.opacity = Math.sin(t * Math.PI) * 0.34;
  }

  controls.update();
  renderer.render(scene, camera);
  if (!readySent) {
    readySent = true;
    if (window.parent !== window) window.parent.postMessage({ source: 'yukimigaoka', type: 'ready' }, '*');
  }
  emitOrbit();
}

function ease(t) { return t * t * (3 - 2 * t); }

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
