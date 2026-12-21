import * as THREE from 'three';
import {
  PALETTE, toon, glowMat, box, cyl, sphere, snowSlab, snowBlob,
  place, group, inkLines, noise2, seeded, glowSprite,
} from './common.js';
import { crossingSignTexture, snowGroundTexture } from './textures.js';

export const TRACK_Z = -6.4;
export const RAIL_Z = [-5.65, -7.15];
export const PLATFORM_Y = 0.62;

export function buildBase(scene) {
  const root = group(scene);
  const S = 12; // half size
  const rand = seeded(1234);

  // ── Diorama plinth: dark stained wood frame with bevelled rim ──
  const plinth = box(S * 2 + 0.5, 1.05, S * 2 + 0.5, PALETTE.woodDark, {
    y: 0, inkOpacity: 0.7,
  });
  plinth.position.y = -0.68;
  root.add(plinth);

  const lowerTrim = box(S * 2 + 0.72, 0.14, S * 2 + 0.72, 0x2c211b, { inkOpacity: 0.7 });
  lowerTrim.position.y = -1.2;
  root.add(lowerTrim);

  const upperRim = box(S * 2 + 0.34, 0.12, S * 2 + 0.34, PALETTE.woodWarm, { inkOpacity: 0.5 });
  upperRim.position.y = -0.14;
  root.add(upperRim);

  // ── Sculpted snow ground with gentle height variation ──
  const gGeo = new THREE.PlaneGeometry(S * 2, S * 2, 72, 72);
  gGeo.rotateX(-Math.PI / 2);
  const pos = gGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    let h = (noise2(x * 0.22 + 4, z * 0.22 + 7) - 0.5) * 0.34
          + (noise2(x * 0.65, z * 0.65) - 0.5) * 0.09;
    // flatten track bed & platform footprint
    if (z > -8.6 && z < -4.6) h *= 0.18;
    if (x > -9.2 && x < 9 && z > -5 && z < 2.6) h *= 0.22;
    // gentle raised snowy hill at back corners
    const dBack = Math.max(0, (-z - 2) / 10);
    h += dBack * dBack * 0.55 * (0.4 + noise2(x * 0.3, z * 0.3));
    // raised snowy rim around the base edges
    const edge = Math.max(Math.abs(x), Math.abs(z)) / S;
    h += Math.pow(Math.max(0, edge - 0.78) / 0.22, 2) * 0.24;
    pos.setY(i, h);
  }
  gGeo.computeVertexNormals();
  const ground = new THREE.Mesh(gGeo, toon(PALETTE.snow, { map: snowGroundTexture() }));
  ground.receiveShadow = true;
  ground.castShadow = false;
  root.add(ground);

  // snow skirt overhanging the plinth edges
  for (const [w, d, x, z, seed] of [
    [S * 2, 0.42, 0, -S + 0.12, 1],
    [S * 2, 0.42, 0, S - 0.12, 2],
    [0.42, S * 2, -S + 0.12, 0, 3],
    [0.42, S * 2, S - 0.12, 0, 4],
  ]) {
    const s = snowSlab(w, d, 0.15, { seed });
    s.position.set(x, 0.04, z);
    root.add(s);
  }

  buildTrack(root, rand);
  buildSnowyPath(root, rand);
  const swayers = buildTrees(root, rand);
  buildPolesAndWires(root);
  buildCrossing(root);
  const signal = buildSignal(root);
  buildMiscProps(root, rand);

  return { root, signal, swayers };
}

function buildTrack(root, rand) {
  const g = group(root);
  // ballast bed
  const ballast = box(24, 0.16, 3.0, 0x69717e, { ink: false });
  ballast.position.set(0, 0.02, TRACK_Z);
  g.add(ballast);
  // snow shoulders on ballast
  for (const z of [TRACK_Z - 1.42, TRACK_Z + 1.42]) {
    const b = snowSlab(23.8, 0.42, 0.14, { seed: z * 3 });
    b.position.set(0, 0.09, z);
    g.add(b);
  }
  // sleepers
  const tieMat = toon(0x4a382b);
  const tieGeo = new THREE.BoxGeometry(0.24, 0.11, 2.18);
  const ties = new THREE.InstancedMesh(tieGeo, tieMat, 38);
  ties.castShadow = true; ties.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 38; i++) {
    dummy.position.set(-11.6 + i * 0.63, 0.13 + (rand() - 0.5) * 0.01, TRACK_Z);
    dummy.rotation.set(0, (rand() - 0.5) * 0.02, 0);
    dummy.updateMatrix();
    ties.setMatrixAt(i, dummy.matrix);
  }
  g.add(ties);

  // rails with metallic sheen and ink edge
  for (const rz of RAIL_Z) {
    const rail = box(24, 0.13, 0.085, 0x8e9bad, { material: toon(0x9aa8bc) });
    rail.position.set(0, 0.235, rz);
    g.add(rail);
    // thin bright top highlight
    const hl = box(24, 0.018, 0.045, 0xcdd9e8, { ink: false });
    hl.position.set(0, 0.303, rz);
    g.add(hl);
    // snow dusting along rail foot
    for (let i = 0; i < 14; i++) {
      const x = -11 + i * 1.7 + rand() * 0.5;
      const s = snowBlob(0.22 + rand() * 0.18, 0.045, 0.09, { seed: i + rz });
      s.position.set(x, 0.19, rz + (rand() > 0.5 ? 0.11 : -0.11));
      g.add(s);
    }
  }

  // railway guard fence along far side
  const f = group(g, 0, 0, -9.35);
  for (let x = -11.5; x <= 11.5; x += 1.9) {
    const post = box(0.09, 0.85, 0.09, PALETTE.metalDark, { inkOpacity: 0.4 });
    post.position.set(x, 0.52, 0);
    f.add(post);
    const cap = snowSlab(0.14, 0.14, 0.05, { seed: x });
    cap.position.set(x, 0.97, 0);
    f.add(cap);
  }
  for (const y of [0.42, 0.78]) {
    const bar = box(23.2, 0.055, 0.055, PALETTE.metal, { inkOpacity: 0.3 });
    bar.position.set(0, y, 0);
    f.add(bar);
  }
}

function buildSnowyPath(root, rand) {
  const g = group(root);
  // curved shoveled path from station side entrance toward front-right
  const pts = [
    [-0.8, 2.4], [0.4, 3.6], [1.9, 4.8], [3.6, 5.6], [5.6, 6.2], [7.6, 7.5], [9.2, 9.4], [10.2, 11.5],
  ];
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0.015, z)));
  const samples = curve.getPoints(48);
  for (let i = 0; i < samples.length - 1; i++) {
    const a = samples[i], b = samples[i + 1];
    const len = a.distanceTo(b) + 0.06;
    const ang = Math.atan2(b.x - a.x, b.z - a.z);
    const seg = box(1.55, 0.035, len, 0xd0ddf2, {
      ink: false, material: toon(0xd2def2),
    });
    seg.position.set((a.x + b.x) / 2, 0.025, (a.z + b.z) / 2);
    seg.rotation.y = ang;
    g.add(seg);
    // snow banks pushed to path sides
    if (i % 2 === 0) {
      for (const side of [-1, 1]) {
        const nx = Math.cos(ang) * side * 1.05;
        const nz = -Math.sin(ang) * side * 1.05;
        const bank = snowBlob(0.62 + rand() * 0.25, 0.24 + rand() * 0.1, 0.85, { seed: i + side });
        bank.position.set((a.x + b.x) / 2 + nx, 0.12, (a.z + b.z) / 2 + nz);
        bank.rotation.y = ang;
        g.add(bank);
      }
    }
  }
  // footprints along the path (paired indentations slightly darker blue)
  const footMat = toon(0xb3c7e6);
  for (let i = 3; i < samples.length - 2; i += 2) {
    const p = samples[i];
    const dir = samples[i + 1].clone().sub(samples[i - 1]).normalize();
    const side = (i % 4 === 3) ? 1 : -1;
    const perp = new THREE.Vector3(-dir.z, 0, dir.x);
    const fp = box(0.16, 0.018, 0.28, 0xb3c7e6, { material: footMat, ink: false });
    fp.position.set(p.x + perp.x * side * 0.16, 0.048, p.z + perp.z * side * 0.16);
    fp.rotation.y = Math.atan2(dir.x, dir.z);
    g.add(fp);
  }
}

function buildTrees(root, rand) {
  const g = group(root);
  const swayers = [];
  const spots = [
    [-10.2, -1.8, 1.0], [-10.4, 6.4, 1.1], [-9.8, 9.6, 0.85], [-7.2, 10.3, 0.9],
    [-3.4, 10.5, 0.72], [1.8, 10.6, 0.85], [6.4, 10.2, 0.9], [10.3, 8.6, 1.0],
    [10.6, 4.2, 0.85], [10.4, -2.2, 0.9], [-9.6, -10.2, 0.85], [-4.6, -10.6, 0.95],
    [2.4, -10.5, 0.85], [8.6, -10.2, 0.95], [-11.0, 9.8, 0.75], [10.6, 0.4, 0.7],
  ];
  spots.forEach(([x, z, sc], idx) => {
    const t = makePine(sc, idx + 10);
    t.position.set(x, 0.05, z);
    t.rotation.y = rand() * Math.PI * 2;
    g.add(t);
    swayers.push({ obj: t, phase: rand() * 6.28, amp: 0.012 + rand() * 0.012 });
  });
  // shrubs
  for (let i = 0; i < 24; i++) {
    const x = (rand() - 0.5) * 22;
    const z = (rand() - 0.5) * 22;
    if (z > -8.5 && z < -4.4) continue;
    if (x > -9 && x < 9 && z > -5 && z < 3) continue;
    if (Math.abs(x) < 3 && z > 2 && z < 9) continue;
    const r = 0.24 + rand() * 0.3;
    const b = group(g, x, 0.03, z);
    const bush = sphere(r, PALETTE.pine, { wseg: 8, hseg: 6 });
    bush.scale.set(1.2, 0.75, 1.1);
    bush.position.y = r * 0.55;
    b.add(bush);
    const cap = snowBlob(r * 1.18, r * 0.45, r * 1.05, { seed: i });
    cap.position.y = r * 1.02;
    b.add(cap);
  }
  // random wind-sculpted snow drifts
  for (let i = 0; i < 18; i++) {
    const x = (rand() - 0.5) * 22;
    const z = (rand() - 0.5) * 22;
    if (z > -8.5 && z < -4.4) continue;
    if (x > -9 && x < 9 && z > -5.2 && z < 2.6) continue;
    const d = snowBlob(0.7 + rand() * 0.9, 0.16 + rand() * 0.14, 0.5 + rand() * 0.6, { seed: 100 + i });
    d.position.set(x, 0.06, z);
    d.rotation.y = rand() * 3.14;
    g.add(d);
  }
  return swayers;
}

export function makePine(scale = 1, seed = 1) {
  const g = new THREE.Group();
  const rand = seeded(seed);
  const trunk = cyl(0.11 * scale, 0.16 * scale, 1.5 * scale, 7, PALETTE.woodDark);
  trunk.position.y = 0.75 * scale;
  g.add(trunk);
  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const y = (1.05 + i * 0.72) * scale;
    const r = (1.05 - i * 0.2) * scale;
    const h = (1.25 - i * 0.08) * scale;
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(r, h, 8),
      toon(i % 2 ? PALETTE.pine : PALETTE.pineLight)
    );
    cone.position.y = y;
    cone.rotation.y = rand() * 0.6;
    cone.castShadow = true; cone.receiveShadow = true;
    inkLines(cone, 0.42, 35);
    g.add(cone);
    // snow cap on each bough tier
    const snowCap = new THREE.Mesh(
      new THREE.ConeGeometry(r * 0.94, h * 0.48, 8),
      toon(PALETTE.snow)
    );
    snowCap.position.y = y + h * 0.27;
    snowCap.rotation.y = cone.rotation.y;
    snowCap.castShadow = true; snowCap.receiveShadow = true;
    g.add(snowCap);
    // drooping snow tufts on branch tips
    for (let k = 0; k < 5; k++) {
      const a = k / 5 * Math.PI * 2 + i * 0.7;
      const tuft = snowBlob(r * 0.28, r * 0.14, r * 0.24, { seed: seed + i * 10 + k });
      tuft.position.set(Math.cos(a) * r * 0.72, y - h * 0.36, Math.sin(a) * r * 0.72);
      g.add(tuft);
    }
  }
  const tip = snowBlob(0.16 * scale, 0.26 * scale, 0.16 * scale, { seed: seed + 99 });
  tip.position.y = (1.05 + (tiers - 1) * 0.72) * scale + 0.62 * scale;
  g.add(tip);
  return g;
}

function buildPolesAndWires(root) {
  const g = group(root);
  const poleXs = [-10.2, -8.6, 8.6, 10.0];
  const poleZ = -8.75;
  const tops = [];
  for (const x of poleXs) {
    const p = group(g, x, 0, poleZ);
    const post = cyl(0.11, 0.15, 6.4, 8, 0x5a4739);
    post.position.y = 3.2;
    p.add(post);
    // crossarm
    const arm = box(1.75, 0.11, 0.13, PALETTE.woodDark);
    arm.position.set(0, 5.95, 0.22);
    p.add(arm);
    const armSnow = snowSlab(1.78, 0.16, 0.08, { seed: x });
    armSnow.position.set(0, 6.04, 0.22);
    p.add(armSnow);
    for (const ox of [-0.72, 0.72]) {
      const ins = cyl(0.07, 0.08, 0.22, 8, 0xd8e3ec);
      ins.position.set(ox, 6.1, 0.22);
      p.add(ins);
    }
    // diagonal brace
    const brace = box(0.07, 0.9, 0.07, PALETTE.woodDark);
    brace.position.set(0, 5.5, 0.12);
    brace.rotation.x = 0.35;
    p.add(brace);
    // small snow cap on pole top
    const cap = snowBlob(0.14, 0.07, 0.14, { seed: x + 5 });
    cap.position.y = 6.42;
    p.add(cap);
    tops.push(p);
  }
  // catenary overhead wires (sagging curves)
  const wireMat = new THREE.LineBasicMaterial({ color: 0x1b263b, transparent: true, opacity: 0.78 });
  for (const ox of [-0.72, 0.72]) {
    for (let i = 0; i < tops.length - 1; i++) {
      const a = tops[i], b = tops[i + 1];
      const pts = [];
      for (let s = 0; s <= 16; s++) {
        const t = s / 16;
        const x = THREE.MathUtils.lerp(a.position.x + ox, b.position.x + ox, t);
        const y = 6.2 - Math.sin(t * Math.PI) * 0.52;
        pts.push(new THREE.Vector3(x, y, poleZ + 0.22));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(24)), wireMat));
    }
  }
  // trolley wire above track center, slightly lower
  const contactMat = new THREE.LineBasicMaterial({ color: 0x263349, transparent: true, opacity: 0.7 });
  const cpts = [];
  for (let x = -11.8; x <= 11.8; x += 0.4) {
    cpts.push(new THREE.Vector3(x, 5.05 - Math.cos(x * 0.45) * 0.06, TRACK_Z));
  }
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(cpts), contactMat));
  // dropper hangers from poles to contact wire
  for (const x of poleXs) {
    const pts = [new THREE.Vector3(x, 6.1, -7.9), new THREE.Vector3(x, 5.05, TRACK_Z)];
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
  }
}

function buildCrossing(root) {
  const g = group(root, 9.6, 0, TRACK_Z);
  // wooden plank crossing surface between rails
  const planks = box(1.55, 0.09, 2.4, PALETTE.woodDark, { inkOpacity: 0.5 });
  planks.position.set(0, 0.28, 0);
  g.add(planks);
  for (let i = -5; i <= 5; i++) {
    const p = box(1.5, 0.02, 0.035, 0x8b6d52, { ink: false });
    p.position.set(0, 0.33, i * 0.21);
    g.add(p);
  }
  // crossbuck posts on both sides
  for (const side of [-1, 1]) {
    const z = side * 2.65;
    const post = cyl(0.065, 0.075, 2.7, 8, PALETTE.metalDark);
    post.position.set(0, 1.35, z);
    g.add(post);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.95),
      glowMat(0xffffff, 1, crossingSignTexture())
    );
    sign.position.set(0, 2.25, z);
    sign.rotation.y = side > 0 ? 0 : Math.PI;
    g.add(sign);
    const back = box(1.0, 1.0, 0.06, 0x555d66);
    back.position.set(0, 2.25, z - side * 0.04);
    g.add(back);
    // warning light pair
    const bar = box(0.72, 0.14, 0.1, PALETTE.metalDark);
    bar.position.set(0, 1.65, z);
    g.add(bar);
    for (const ox of [-0.22, 0.22]) {
      const lamp = sphere(0.085, 0xff5a3c, { material: glowMat(0xff6a42) });
      lamp.position.set(ox, 1.65, z + side * 0.07);
      g.add(lamp);
    }
    const snow = snowSlab(0.2, 0.2, 0.06, { seed: side + 8 });
    snow.position.set(0, 2.76, z);
    g.add(snow);
  }
  // striped barrier on near side
  const barrier = group(g, 0.5, 1.1, 2.45);
  const arm = box(3.1, 0.11, 0.08, PALETTE.cream);
  arm.position.x = -1.55;
  barrier.add(arm);
  for (let i = 0; i < 5; i++) {
    const st = box(0.28, 0.115, 0.085, PALETTE.red, { ink: false });
    st.position.set(-0.3 - i * 0.62, 0, 0);
    barrier.add(st);
  }
  const snowArm = snowSlab(3.1, 0.1, 0.045, { seed: 55 });
  snowArm.position.set(-1.55, 0.075, 0);
  barrier.add(snowArm);
  // a short snowy approach road from crossing to front
  const road = box(1.9, 0.04, 4.6, 0xcfdcf0, { ink: false });
  road.position.set(0, 0.03, 5.0);
  g.add(road);
  for (const side of [-1, 1]) {
    const bank = snowSlab(0.45, 4.6, 0.22, { seed: side + 40 });
    bank.position.set(side * 1.15, 0.12, 5.0);
    g.add(bank);
  }
}

function buildSignal(root) {
  const g = group(root, -9.8, 0, -4.15);
  const post = cyl(0.08, 0.1, 3.1, 8, PALETTE.metalDark);
  post.position.y = 1.55;
  g.add(post);
  const housing = box(0.34, 0.92, 0.28, 0x252d38);
  housing.position.set(0, 2.75, 0);
  g.add(housing);
  const visor = cyl(0.16, 0.16, 0.14, 12, 0x1b222b, { open: true });
  visor.rotation.x = Math.PI / 2;
  visor.position.set(0, 2.98, 0.18);
  g.add(visor);
  const red = sphere(0.1, 0xff4b3a, { material: glowMat(0xff4b3a) });
  red.position.set(0, 2.98, 0.17);
  g.add(red);
  const green = sphere(0.1, 0x4fe08a, { material: glowMat(0x4fe08a) });
  green.position.set(0, 2.56, 0.17);
  g.add(green);
  const snow = snowSlab(0.4, 0.34, 0.08, { seed: 9 });
  snow.position.set(0, 3.25, 0);
  g.add(snow);
  const halo = glowSprite(0xff6a4a, 1.1, 0.45);
  halo.position.set(0, 2.98, 0.24);
  g.add(halo);
  const haloG = glowSprite(0x66ffb0, 1.1, 0.0);
  haloG.position.set(0, 2.56, 0.24);
  g.add(haloG);
  return { red, green, halo, haloG, greenMat: green.material, redMat: red.material };
}

function buildMiscProps(root, rand) {
  const g = group(root);
  // small wooden fence along left-front yard
  const fence = group(g, -9.6, 0, 4.4);
  fence.rotation.y = 0.18;
  for (let i = 0; i < 6; i++) {
    const p = box(0.11, 0.95, 0.11, PALETTE.woodDark);
    p.position.set(0, 0.48, i * 1.05);
    fence.add(p);
    const cap = snowSlab(0.16, 0.16, 0.06, { seed: i });
    cap.position.set(0, 0.98, i * 1.05);
    fence.add(cap);
  }
  for (const y of [0.35, 0.72]) {
    const r = box(0.06, 0.08, 5.4, PALETTE.wood);
    r.position.set(0, y, 2.6);
    fence.add(r);
  }

  // stacked firewood under a small snowy lean-to near station back
  const wood = group(g, -5.4, 0, 3.9);
  const base = box(1.3, 0.1, 0.85, PALETTE.woodDark);
  base.position.y = 0.05;
  wood.add(base);
  for (let row = 0; row < 3; row++) {
    for (let c = 0; c < 5; c++) {
      const log = cyl(0.11, 0.11, 0.78, 7, c % 2 ? 0x79563e : 0x8b6448);
      log.rotation.x = Math.PI / 2;
      log.position.set(-0.5 + c * 0.25, 0.22 + row * 0.2, 0);
      wood.add(log);
    }
  }
  const lean = snowSlab(1.55, 1.05, 0.12, { seed: 33 });
  lean.position.set(0, 0.95, 0);
  lean.rotation.x = 0.22;
  wood.add(lean);
  for (const x of [-0.65, 0.65]) {
    const p = box(0.08, 0.95, 0.08, PALETTE.woodDark);
    p.position.set(x, 0.48, 0.42);
    wood.add(p);
  }

  // snow-covered stone lantern (灯籠) by the path
  const lantern = group(g, 1.3, 0.05, 2.7);
  const lBase = cyl(0.22, 0.28, 0.18, 6, PALETTE.stone);
  lBase.position.y = 0.09; lantern.add(lBase);
  const shaft = cyl(0.1, 0.12, 0.65, 6, PALETTE.stone);
  shaft.position.y = 0.5; lantern.add(shaft);
  const firebox = box(0.36, 0.36, 0.36, PALETTE.stone);
  firebox.position.y = 1.0; lantern.add(firebox);
  const lamp = box(0.24, 0.22, 0.24, 0xffc874, { material: glowMat(0xffc874) });
  lamp.position.y = 1.0; lantern.add(lamp);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.26, 6), toon(PALETTE.stone));
  roof.position.y = 1.32; lantern.add(roof);
  const roofSnow = snowBlob(0.34, 0.11, 0.34, { seed: 71 });
  roofSnow.position.y = 1.43; lantern.add(roofSnow);
  const lglow = glowSprite(0xffba66, 1.4, 0.4);
  lglow.position.y = 1.02; lantern.add(lglow);
}
