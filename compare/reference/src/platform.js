import * as THREE from 'three';
import {
  PALETTE, toon, glowMat, box, cyl, sphere, snowSlab, snowBlob,
  group, inkLines, glowSprite, seeded, noise2,
} from './common.js';
import { timetableTexture, ticketMachineTexture, lostAndFoundTexture } from './textures.js';
import { PLATFORM_Y, TRACK_Z } from './base.js';

export function buildPlatform(scene) {
  const root = group(scene);
  const anim = {};
  const PZ0 = -4.95, PZ1 = -1.25; // platform z span (edge at -4.95 near track)
  const PX0 = -8.4, PX1 = 8.6;
  const PW = PX1 - PX0, PD = PZ1 - PZ0;
  const PCX = (PX0 + PX1) / 2, PCZ = (PZ0 + PZ1) / 2;

  // ── Raised platform concrete base + snow-dusted surface ──
  const base = box(PW, PLATFORM_Y, PD, 0x7a8391);
  base.position.set(PCX, PLATFORM_Y / 2, PCZ);
  root.add(base);

  // snowy top surface with subtle bumps
  const top = snowSlab(PW - 0.1, PD - 0.1, 0.12, { seed: 310 });
  top.position.set(PCX, PLATFORM_Y + 0.03, PCZ);
  root.add(top);

  // yellow tactile safety line along track edge
  const tactile = box(PW - 0.35, 0.025, 0.22, 0xdfb451, { ink: false });
  tactile.position.set(PCX, PLATFORM_Y + 0.095, PZ0 + 0.42);
  root.add(tactile);
  for (let x = PX0 + 0.3; x < PX1 - 0.2; x += 0.22) {
    const dot = cyl(0.035, 0.035, 0.02, 6, 0xc79a3e, { ink: false });
    dot.position.set(x, PLATFORM_Y + 0.112, PZ0 + 0.42);
    root.add(dot);
  }
  // cleared platformWalkway strip (shoveled, slightly bluish)
  const walk = box(PW - 0.6, 0.012, 1.35, 0xdde8f8, { ink: false });
  walk.position.set(PCX, PLATFORM_Y + 0.093, PZ0 + 1.25);
  root.add(walk);

  // swept footprints on platform
  const rand = seeded(222);
  for (let i = 0; i < 28; i++) {
    const x = -6.5 + rand() * 13;
    const z = PZ0 + 1.0 + rand() * 1.1;
    const fp = box(0.14, 0.009, 0.24, 0xb7cbe8, { ink: false });
    fp.position.set(x, PLATFORM_Y + 0.105, z);
    fp.rotation.y = (rand() - 0.5) * 0.5;
    root.add(fp);
  }
  // snow banks along platform back edge (pushed up by shoveling)
  for (let i = 0; i < 16; i++) {
    const x = PX0 + 0.6 + i * 1.05;
    if (x > -5 && x < 3) continue; // station entrance gap
    const b = snowBlob(0.65, 0.24, 0.48, { seed: i + 400 });
    b.position.set(x, PLATFORM_Y + 0.1, PZ1 - 0.15);
    root.add(b);
  }
  // platform edge snow lip / icicles
  const edgeSnow = snowSlab(PW, 0.32, 0.1, { seed: 311 });
  edgeSnow.position.set(PCX, PLATFORM_Y + 0.06, PZ0 - 0.06);
  root.add(edgeSnow);

  // ── Platform canopy over part of platform (in front of station) ──
  const canopy = group(root, -0.5, 0, -2.85);
  const canopyW = 9.4, canopyD = 2.45;
  for (const cx of [-4.3, -1.4, 1.4, 4.3]) {
    const post = box(0.13, 2.85, 0.13, PALETTE.woodDark);
    post.position.set(cx, PLATFORM_Y + 1.42, canopyD / 2 - 0.22);
    canopy.add(post);
    const foot = box(0.28, 0.12, 0.28, PALETTE.metalDark);
    foot.position.set(cx, PLATFORM_Y + 0.06, canopyD / 2 - 0.22);
    canopy.add(foot);
  }
  const cBeam = box(canopyW + 0.2, 0.16, 0.16, PALETTE.woodDark);
  cBeam.position.set(0, PLATFORM_Y + 2.85, canopyD / 2 - 0.22);
  canopy.add(cBeam);
  const cRoof = box(canopyW + 0.6, 0.12, canopyD, PALETTE.roof);
  cRoof.position.set(0, PLATFORM_Y + 2.95, 0);
  cRoof.rotation.x = -0.13;
  canopy.add(cRoof);
  const cSnow = snowSlab(canopyW + 0.65, canopyD + 0.1, 0.28, { seed: 312 });
  cSnow.position.set(0, PLATFORM_Y + 3.15, 0.02);
  cSnow.rotation.x = -0.13;
  canopy.add(cSnow);
  // front snow lip that occasionally sheds snow
  const shedSnow = snowBlob(canopyW * 0.22, 0.1, 0.14, { seed: 313 });
  shedSnow.position.set(2.2, PLATFORM_Y + 3.0, -canopyD / 2 + 0.05);
  canopy.add(shedSnow);
  anim.shedSnow = { mesh: shedSnow, baseY: PLATFORM_Y + 3.0, phase: 0 };
  // canopy hanging lamps
  for (const lx of [-2.8, 0, 2.8]) {
    const cord = cyl(0.012, 0.012, 0.28, 6, 0x2a2a2a);
    cord.position.set(lx, PLATFORM_Y + 2.72, -0.4);
    canopy.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.14, 10, 1, true), toon(0x2d5a45, { side: THREE.DoubleSide }));
    shade.position.set(lx, PLATFORM_Y + 2.52, -0.4);
    canopy.add(shade);
    const bulb = sphere(0.08, 0xffdf9c, { material: glowMat(0xffdf9c) });
    bulb.position.set(lx, PLATFORM_Y + 2.44, -0.4);
    canopy.add(bulb);
    const g = glowSprite(0xffbe6a, 1.5, 0.42);
    g.position.set(lx, PLATFORM_Y + 2.4, -0.4);
    canopy.add(g);
  }
  const canopyLight = new THREE.PointLight(0xffb866, 7, 9, 1.8);
  canopyLight.position.set(0, PLATFORM_Y + 2.4, -0.5);
  canopy.add(canopyLight);
  anim.canopyLight = canopyLight;
  root.add(canopy);

  // ── Vintage wooden bench on platform, with snow + forgotten book ──
  const bench = group(root, -6.4, PLATFORM_Y + 0.09, -2.8);
  bench.rotation.y = 0.06;
  const seat = box(1.9, 0.1, 0.48, PALETTE.woodWarm);
  seat.position.y = 0.5; bench.add(seat);
  const back = box(1.9, 0.44, 0.08, PALETTE.wood);
  back.position.set(0, 0.76, 0.2);
  back.rotation.x = 0.14; bench.add(back);
  for (const lx of [-0.82, 0.82]) {
    const leg = box(0.09, 0.5, 0.42, PALETTE.woodDark);
    leg.position.set(lx, 0.25, 0); bench.add(leg);
  }
  const bSnow = snowSlab(1.9, 0.48, 0.1, { seed: 314 });
  bSnow.position.set(0, 0.59, 0);
  bench.add(bSnow);
  const bBackSnow = snowSlab(1.9, 0.12, 0.07, { seed: 315 });
  bBackSnow.position.set(0, 1.0, 0.22);
  bench.add(bBackSnow);
  // small thermos left on the bench
  const thermos = cyl(0.055, 0.055, 0.22, 10, 0x3d6a5c, { ink: false });
  thermos.position.set(0.68, 0.72, -0.02);
  bench.add(thermos);
  root.add(bench);

  // ── Timetable board in a glass case on canopy post ──
  const tt = group(root, -4.3, PLATFORM_Y + 1.35, -1.76);
  const ttCase = box(0.7, 0.96, 0.1, PALETTE.woodDark);
  tt.add(ttCase);
  const ttFace = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.86), glowMat(0xffffff, 1, timetableTexture()));
  ttFace.position.z = 0.056;
  tt.add(ttFace);
  const ttSnow = snowSlab(0.75, 0.14, 0.06, { seed: 316 });
  ttSnow.position.set(0, 0.51, 0);
  tt.add(ttSnow);
  root.add(tt);

  // ── Ticket machine near platform entrance ──
  const tm = group(root, 7.25, PLATFORM_Y + 0.09, -1.95);
  const tmBody = box(0.82, 1.55, 0.58, 0x8e9aa6);
  tmBody.position.y = 0.78; tm.add(tmBody);
  const tmFace = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 1.42), glowMat(0xffffff, 1, ticketMachineTexture()));
  tmFace.position.set(0, 0.78, 0.296);
  tm.add(tmFace);
  const tmSnow = snowSlab(0.88, 0.64, 0.1, { seed: 317 });
  tmSnow.position.set(0, 1.58, 0);
  tm.add(tmSnow);
  const tmGlow = glowSprite(0xffd08a, 1.8, 0.24);
  tmGlow.position.set(0, 1.0, 0.5);
  tm.add(tmGlow);
  root.add(tm);

  // ── Small ticket gate / wicket posts at platform entrance ──
  const gate = group(root, 5.1, PLATFORM_Y + 0.09, -1.4);
  for (const gx of [-0.55, 0.55]) {
    const p = box(0.14, 1.0, 0.14, PALETTE.woodDark);
    p.position.set(gx, 0.5, 0); gate.add(p);
    const s = snowSlab(0.18, 0.18, 0.06, { seed: gx + 20 });
    s.position.set(gx, 1.03, 0); gate.add(s);
  }
  const bar = box(1.15, 0.09, 0.09, PALETTE.wood);
  bar.position.set(0, 0.9, 0); gate.add(bar);
  root.add(gate);

  // ── Platform railing along back edge (excluding station opening) ──
  for (const [a, b] of [[PX0, -4.4], [2.8, PX1]]) {
    const rg = group(root, 0, PLATFORM_Y + 0.08, PZ1 - 0.08);
    for (let x = a; x <= b; x += 1.35) {
      const p = box(0.08, 0.88, 0.08, PALETTE.metalDark);
      p.position.set(x, 0.44, 0); rg.add(p);
      const s = snowSlab(0.13, 0.13, 0.05, { seed: x * 3 });
      s.position.set(x, 0.9, 0); rg.add(s);
    }
    const rail = box(b - a, 0.06, 0.06, PALETTE.metal);
    rail.position.set((a + b) / 2, 0.78, 0); rg.add(rail);
    const rail2 = box(b - a, 0.05, 0.05, PALETTE.metal);
    rail2.position.set((a + b) / 2, 0.42, 0); rg.add(rail2);
    root.add(rg);
  }

  // ── Trash bin / lost&found box on platform ──
  const lf = box(0.5, 0.55, 0.4, PALETTE.wood);
  lf.position.set(-7.7, PLATFORM_Y + 0.36, -1.8);
  root.add(lf);
  const lfS = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.25), glowMat(0xffffff, 1, lostAndFoundTexture()));
  lfS.position.set(-7.7, PLATFORM_Y + 0.4, -2.01);
  root.add(lfS);
  const lfSnow = snowSlab(0.54, 0.44, 0.07, { seed: 318 });
  lfSnow.position.set(-7.7, PLATFORM_Y + 0.66, -1.8);
  root.add(lfSnow);

  // warm light bounce on platform snow from station windows
  const stationPool = new THREE.Mesh(
    new THREE.PlaneGeometry(7.8, 2.2),
    new THREE.MeshBasicMaterial({
      map: poolTex(), color: 0xffb45e, transparent: true,
      opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false,
    })
  );
  stationPool.rotation.x = -Math.PI / 2;
  stationPool.position.set(-1.2, PLATFORM_Y + 0.11, -1.65);
  root.add(stationPool);

  return anim;
}

function poolTex() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 64, 8, 128, 64, 126);
  g.addColorStop(0, 'rgba(255,225,170,0.85)');
  g.addColorStop(0.55, 'rgba(255,180,100,0.3)');
  g.addColorStop(1, 'rgba(255,150,70,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 128);
  return new THREE.CanvasTexture(c);
}

// ── Snowfall system: multi-layer flakes with wind gusts ──
export function buildSnowfall(scene) {
  const COUNT = 1400;
  const positions = new Float32Array(COUNT * 3);
  const sizes = new Float32Array(COUNT);
  const speeds = new Float32Array(COUNT);
  const phases = new Float32Array(COUNT);
  const rand = seeded(999);
  for (let i = 0; i < COUNT; i++) {
    positions[i * 3] = (rand() - 0.5) * 26;
    positions[i * 3 + 1] = rand() * 15;
    positions[i * 3 + 2] = (rand() - 0.5) * 26;
    sizes[i] = 0.035 + rand() * 0.09;
    speeds[i] = 0.45 + rand() * 0.85;
    phases[i] = rand() * 6.283;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: { uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) } },
    vertexShader: `
      attribute float aSize;
      uniform float uPixelRatio;
      varying float vAlpha;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * 520.0 * uPixelRatio / max(-mv.z, 1.0);
        gl_Position = projectionMatrix * mv;
        vAlpha = smoothstep(28.0, 8.0, -mv.z);
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.12, d) * 0.92 * vAlpha;
        vec3 col = mix(vec3(0.85, 0.93, 1.0), vec3(1.0), smoothstep(0.4, 0.0, d));
        gl_FragColor = vec4(col, a);
      }
    `,
    transparent: true, depthWrite: false, blending: THREE.NormalBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  scene.add(pts);

  return { pts, positions, sizes, speeds, phases, COUNT };
}

// ── Rising chimney smoke puffs ──
export function buildSmoke(scene, origin) {
  const puffs = [];
  const rand = seeded(515);
  const tex = (() => {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(235,242,255,0.52)');
    g.addColorStop(0.5, 'rgba(225,236,252,0.24)');
    g.addColorStop(1, 'rgba(215,230,250,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  for (let i = 0; i < 14; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, transparent: true, opacity: 0.4, depthWrite: false,
    }));
    s.position.copy(origin);
    scene.add(s);
    puffs.push({
      sprite: s, t: i / 14, speed: 0.11 + rand() * 0.06,
      drift: 0.35 + rand() * 0.3, wobble: rand() * 6.28,
    });
  }
  return { puffs, origin };
}
