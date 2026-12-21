import * as THREE from 'three';
import {
  PALETTE, toon, glowMat, box, cyl, sphere, snowSlab, snowBlob,
  place, group, inkLines, frostTexture, glowSprite, seeded,
} from './common.js';
import {
  routeMapTexture, tramAdTexture, destinationTexture, clockFaceTexture,
} from './textures.js';
import { TRACK_Z, RAIL_Z, PLATFORM_Y } from './base.js';

export function buildTram(scene) {
  // Tram aligned along X on the tracks; platform is on +Z side.
  const root = group(scene, -0.4, 0.31, TRACK_Z);
  const anim = {};

  const L = 12.2, W = 2.52, H = 2.72;
  const floorY = 0.42;
  const halfW = W / 2;

  // ── Underframe, wheels, bogies ──
  const under = box(L - 0.3, 0.35, W - 0.2, 0x2b323c);
  under.position.y = 0.26; root.add(under);
  for (const bx of [-3.75, 3.75]) {
    const bogie = box(2.3, 0.26, W - 0.35, 0x1f2630);
    bogie.position.set(bx, 0.12, 0); root.add(bogie);
    for (const wx of [-0.78, 0.78]) {
      const axle = cyl(0.06, 0.06, W - 0.2, 8, 0x586272);
      axle.rotation.x = Math.PI / 2;
      axle.position.set(bx + wx, 0.22, 0);
      root.add(axle);
      for (const wz of RAIL_Z.map(z => z - TRACK_Z)) {
        const wheel = cyl(0.29, 0.29, 0.11, 16, 0x333c47);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(bx + wx, 0.29, wz);
        root.add(wheel);
        const hub = cyl(0.11, 0.11, 0.13, 10, 0x8e9bad);
        hub.rotation.x = Math.PI / 2;
        hub.position.set(bx + wx, 0.29, wz);
        root.add(hub);
      }
    }
  }
  // snow packed around wheels
  for (const bx of [-3.75, 3.75]) for (const wz of RAIL_Z.map(z => z - TRACK_Z)) {
    const s = snowBlob(0.7, 0.12, 0.24, { seed: bx + wz });
    s.position.set(bx, 0.08, wz);
    root.add(s);
  }

  // ── Lower body skirt: cream upper + deep green lower band ──
  const lowerGreen = box(L, 0.72, W, PALETTE.green);
  lowerGreen.position.y = floorY + 0.36 - 0.12;
  root.add(lowerGreen);
  const creamBand = box(L, 0.34, W + 0.02, PALETTE.cream);
  creamBand.position.y = floorY + 0.72;
  root.add(creamBand);
  const greenStripe = box(L + 0.02, 0.1, W + 0.04, PALETTE.greenDark);
  greenStripe.position.y = floorY + 0.56;
  root.add(greenStripe);
  const goldLine = box(L + 0.03, 0.028, W + 0.05, PALETTE.brass, { ink: false });
  goldLine.position.y = floorY + 0.64;
  root.add(goldLine);

  // floor inside
  const tFloor = box(L - 0.35, 0.08, W - 0.18, PALETTE.woodWarm);
  tFloor.position.y = floorY + 0.04;
  root.add(tFloor);

  // ── Side walls with large glazed windows and 2 door openings on platform side (+z) ──
  // Door positions along X
  const doorXs = [-3.55, 3.55];
  const doorW = 1.25;
  const winBottom = floorY + 0.78;
  const winTop = floorY + 2.24;
  const winH = winTop - winBottom;
  const winMid = (winBottom + winTop) / 2;
  const roofBase = floorY + H;
  const upperBandH = roofBase - winTop;

  // Roof-side far wall (-z): continuous upper band + window pillars + lower band already present
  const upperFar = box(L, upperBandH, 0.14, PALETTE.cream);
  upperFar.position.set(0, winTop + upperBandH / 2, -halfW + 0.06);
  root.add(upperFar);
  // near wall (+z) upper band
  const upperNear = box(L, upperBandH, 0.14, PALETTE.cream);
  upperNear.position.set(0, winTop + upperBandH / 2, halfW - 0.06);
  root.add(upperNear);

  // Window glass panes (subtle warm tint so interior stays clearly visible)
  const glassMat = new THREE.MeshBasicMaterial({
    color: 0xffe8c0, transparent: true, opacity: 0.07,
    side: THREE.DoubleSide, depthWrite: false,
  });
  const frostMat = new THREE.MeshBasicMaterial({
    map: frostTexture(12), transparent: true, opacity: 0.42,
    depthWrite: false, side: THREE.DoubleSide,
  });
  const frostPanes = [];

  function addWindow(x, width, side, seed) {
    const z = side * (halfW - 0.03);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(width, winH), glassMat);
    pane.position.set(x, winMid, z);
    root.add(pane);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(width, winH), frostMat.clone());
    f.material.map = frostTexture(seed);
    f.position.set(x, winMid, z + side * 0.012);
    root.add(f);
    frostPanes.push(f);
    // thin dark frame border
    const frameTop = box(width + 0.06, 0.05, 0.08, PALETTE.woodDark, { ink: false });
    frameTop.position.set(x, winTop, z);
    root.add(frameTop);
    const frameBot = box(width + 0.06, 0.05, 0.08, PALETTE.woodDark, { ink: false });
    frameBot.position.set(x, winBottom, z);
    root.add(frameBot);
  }

  // Far side: 6 windows
  const farWindows = [-4.95, -2.97, -0.99, 0.99, 2.97, 4.95];
  farWindows.forEach((x, i) => addWindow(x, 1.82, -1, 30 + i));
  for (let i = 0; i <= farWindows.length; i++) {
    const px = -5.94 + i * 1.98;
    const pillar = box(0.16, winH + 0.08, 0.14, PALETTE.cream);
    pillar.position.set(px, winMid, -halfW + 0.06);
    root.add(pillar);
  }

  // Near side (+z, platform side): windows excluding door bays
  const nearSegments = [
    [-5.9, -4.18], [-2.92, -1.05], [-1.05, 1.05], [1.05, 2.92], [4.18, 5.9],
  ];
  nearSegments.forEach(([a, b], i) => {
    addWindow((a + b) / 2, b - a - 0.06, 1, 50 + i);
    // vertical pillar at left edge of each window
    const pil = box(0.14, winH + 0.08, 0.14, PALETTE.cream);
    pil.position.set(a, winMid, halfW - 0.06);
    root.add(pil);
  });
  const pilEnd = box(0.14, winH + 0.08, 0.14, PALETTE.cream);
  pilEnd.position.set(5.9, winMid, halfW - 0.06);
  root.add(pilEnd);

  // ── Sliding passenger doors (animated) ──
  const doors = [];
  for (const dx of doorXs) {
    const frame = box(doorW + 0.16, winH + 0.24, 0.18, PALETTE.woodDark);
    frame.position.set(dx, winMid - 0.04, halfW - 0.02);
    root.add(frame);
    const opening = box(doorW, winH + 0.12, 0.2, 0x2b241d, { material: glowMat(0xffcb7c, 0.55), ink: false });
    opening.position.set(dx, winMid - 0.04, halfW - 0.01);
    root.add(opening);
    const left = group(root, dx - doorW / 4, 0, halfW + 0.01);
    const right = group(root, dx + doorW / 4, 0, halfW + 0.01);
    for (const [leaf, sgn] of [[left, -1], [right, 1]]) {
      const panel = box(doorW / 2 - 0.02, winH + 0.08, 0.06, PALETTE.cream);
      panel.position.set(0, winMid - 0.04, 0);
      leaf.add(panel);
      const dGlass = box(doorW / 2 - 0.2, winH * 0.68, 0.07, 0xffe6b8, {
        material: glowMat(0xffe6b8, 0.08), ink: false,
      });
      dGlass.position.set(0, winMid + 0.05, 0.01);
      leaf.add(dGlass);
      const border = box(doorW / 2 - 0.16, 0.05, 0.08, PALETTE.green);
      border.position.set(0, winBottom + 0.2, 0.02);
      leaf.add(border);
      const handle = box(0.03, 0.26, 0.04, PALETTE.brass, { ink: false });
      handle.position.set(sgn * 0.22, winMid - 0.1, 0.05);
      leaf.add(handle);
    }
    // door step / running board
    const step = box(doorW + 0.1, 0.08, 0.36, PALETTE.metal);
    step.position.set(dx, floorY - 0.06, halfW + 0.14);
    root.add(step);
    const stepSnow = snowSlab(doorW + 0.06, 0.24, 0.035, { seed: dx + 3 });
    stepSnow.position.set(dx, floorY, halfW + 0.14);
    root.add(stepSnow);
    doors.push({ left, right, baseL: dx - doorW / 4, baseR: dx + doorW / 4 });
  }
  anim.doors = doors;

  // ── End caps (driver cabs) ──
  for (const sx of [-1, 1]) {
    const ex = sx * (L / 2);
    const endLower = box(0.2, floorY + 0.78, W, PALETTE.green);
    endLower.position.set(ex, (floorY + 0.78) / 2, 0);
    root.add(endLower);
    const endUpper = box(0.2, roofBase - winTop, W, PALETTE.cream);
    endUpper.position.set(ex, (roofBase + winTop) / 2, 0);
    root.add(endUpper);
    // front cab window
    const cabWin = box(0.22, winH, W - 0.42, 0xffd89c, {
      material: glowMat(0xffe8c0, 0.08), ink: false,
    });
    cabWin.position.set(ex, winMid, 0);
    root.add(cabWin);
    for (const pz of [-halfW + 0.1, 0, halfW - 0.1]) {
      const p = box(0.24, winH + 0.08, 0.08, PALETTE.woodDark);
      p.position.set(ex, winMid, pz);
      root.add(p);
    }
    // rounded corner posts
    for (const sz of [-1, 1]) {
      const c = cyl(0.11, 0.11, roofBase - floorY - 0.3, 8, PALETTE.cream);
      c.position.set(ex - sx * 0.04, (roofBase + floorY) / 2 - 0.15, sz * (halfW - 0.05));
      root.add(c);
    }
    // headlight
    const lamp = sphere(0.13, 0xfff0c0, { material: glowMat(0xfff0c0) });
    lamp.position.set(ex + sx * 0.12, floorY + 0.62, 0);
    root.add(lamp);
    const lampGlow = glowSprite(0xffdca0, 1.4, 0.42);
    lampGlow.position.set(ex + sx * 0.25, floorY + 0.62, 0);
    root.add(lampGlow);
    // destination board above cab window
    const dest = box(0.24, 0.34, 1.25, 0x1b2820);
    dest.position.set(ex + sx * 0.02, roofBase - 0.28, 0);
    root.add(dest);
    const destFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.16, 0.28),
      glowMat(0xffffff, 1, destinationTexture())
    );
    destFace.position.set(ex + sx * 0.15, roofBase - 0.28, 0);
    destFace.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(destFace);
    // coupler
    const coupler = box(0.45, 0.14, 0.22, 0x333a44);
    coupler.position.set(ex + sx * 0.22, 0.24, 0);
    root.add(coupler);
  }

  // ── Arched roof + thick snow blanket ──
  const roofGeo = new THREE.CylinderGeometry(halfW + 0.06, halfW + 0.06, L, 20, 1, true, 0, Math.PI);
  roofGeo.rotateZ(Math.PI / 2);
  const roof = new THREE.Mesh(roofGeo, toon(PALETTE.creamShade, { side: THREE.DoubleSide }));
  roof.scale.set(1, 0.32, 1);
  roof.position.y = roofBase - 0.04;
  roof.castShadow = true; roof.receiveShadow = true;
  inkLines(roof, 0.28, 40);
  root.add(roof);
  // snow blanket following the roof crown
  const snowRoofGeo = new THREE.CylinderGeometry(halfW + 0.1, halfW + 0.1, L - 0.25, 20, 1, true, 0, Math.PI);
  snowRoofGeo.rotateZ(Math.PI / 2);
  const roofSnow = new THREE.Mesh(snowRoofGeo, toon(PALETTE.snow, { side: THREE.DoubleSide }));
  roofSnow.scale.set(1, 0.36, 1);
  roofSnow.position.y = roofBase + 0.12;
  roofSnow.castShadow = true; roofSnow.receiveShadow = true;
  root.add(roofSnow);
  // snow overhang along both eaves
  for (const sz of [-1, 1]) {
    const lip = snowBlob(L * 0.47, 0.09, 0.14, { seed: 202 + sz });
    lip.position.set(0, roofBase + 0.05, sz * (halfW + 0.02));
    root.add(lip);
  }
  // icicles along platform-side eave
  for (let i = 0; i < 14; i++) {
    const ix = -5.4 + i * 0.83 + (i % 2) * 0.1;
    const len = 0.1 + (i * 7 % 5) * 0.035;
    const ic = new THREE.Mesh(
      new THREE.ConeGeometry(0.022, len, 5),
      toon(0xdcedff, { transparent: true, opacity: 0.85 })
    );
    ic.rotation.z = Math.PI;
    ic.position.set(ix, roofBase + 0.07 - len / 2, halfW + 0.02);
    root.add(ic);
  }

  // ── Pantograph on roof ──
  const panto = group(root, 0.3, roofBase + 0.46, 0);
  const pBase = box(1.4, 0.1, 1.0, PALETTE.metalDark);
  panto.add(pBase);
  for (const sz of [-0.3, 0.3]) {
    const a = box(0.06, 1.05, 0.06, 0x596575);
    a.position.set(-0.25, 0.5, sz);
    a.rotation.z = -0.45;
    panto.add(a);
    const b = box(0.06, 1.05, 0.06, 0x596575);
    b.position.set(0.25, 0.5, sz);
    b.rotation.z = 0.45;
    panto.add(b);
  }
  const pHead = box(1.4, 0.06, 1.15, 0x677487);
  pHead.position.y = 1.05;
  panto.add(pHead);
  const pSnow = snowSlab(1.38, 1.12, 0.08, { seed: 22 });
  pSnow.position.y = 1.12;
  panto.add(pSnow);
  root.add(panto);

  // ── Interior: rows of vintage velvet seats, grab rails, hanging straps, ads, route map, luggage racks, lights, driver cab ──
  const interior = group(root, 0, floorY + 0.08, 0);
  buildTramInterior(interior, anim, winBottom - floorY - 0.08, winTop - floorY - 0.08, L);

  // interior glow lighting
  const lights = [];
  for (const lx of [-4.1, -1.4, 1.4, 4.1]) {
    const l = new THREE.PointLight(0xffab4e, 11.0, 7.5, 1.5);
    l.position.set(lx, floorY + 2.05, 0);
    root.add(l);
    lights.push(l);
  }
  anim.tramLights = lights;

  // warm exterior bounce halo toward platform
  const warmHalo = glowSprite(0xffb45e, 7.5, 0.22);
  warmHalo.position.set(0, floorY + 1.6, halfW + 0.4);
  root.add(warmHalo);

  // broad soft ground light pool on platform snow
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 3.6),
    new THREE.MeshBasicMaterial({
      map: glowTexturePool(), color: 0xffb768, transparent: true,
      opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false,
    })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, -0.28, halfW + 1.75);
  root.add(pool);

  anim.frostPanes = frostPanes;
  return anim;
}

function glowTexturePool() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 64, 10, 128, 64, 126);
  g.addColorStop(0, 'rgba(255,220,160,0.9)');
  g.addColorStop(0.5, 'rgba(255,180,100,0.35)');
  g.addColorStop(1, 'rgba(255,150,70,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  const t = new THREE.CanvasTexture(c);
  return t;
}

function buildTramInterior(g, anim, winBot, winTop, L) {
  const W = 2.36;
  const halfW = W / 2;
  const ceil = winTop + 0.34;

  // ceiling cream panel with warm strip lights
  const ceilPanel = box(L - 0.5, 0.08, W, PALETTE.cream);
  ceilPanel.position.y = ceil;
  g.add(ceilPanel);
  const lightStrips = [];
  for (const lx of [-4.2, -1.5, 1.5, 4.2]) {
    const strip = box(1.6, 0.05, 0.24, 0xfff0c8, { material: glowMat(0xfff0c8), ink: false });
    strip.position.set(lx, ceil - 0.06, 0);
    g.add(strip);
    lightStrips.push(strip);
  }
  anim.lightStrips = lightStrips;

  // longitudinal overhead luggage racks on both sides
  for (const sz of [-1, 1]) {
    for (const [a, b] of [[-5.6, -4.3], [-2.8, 2.8], [4.3, 5.6]]) {
      const rack = box(b - a, 0.04, 0.38, PALETTE.metal);
      rack.position.set((a + b) / 2, winTop - 0.06, sz * (halfW - 0.22));
      g.add(rack);
      for (const rx of [a + 0.2, (a + b) / 2, b - 0.2]) {
        const br = box(0.03, 0.2, 0.03, PALETTE.brass);
        br.position.set(rx, winTop - 0.16, sz * (halfW - 0.04));
        g.add(br);
      }
    }
    // a small suitcase on one luggage rack
    if (sz > 0) {
      const bag = box(0.52, 0.26, 0.3, 0x7b5b42);
      bag.position.set(1.1, winTop + 0.09, halfW - 0.22);
      g.add(bag);
      const strap = box(0.06, 0.28, 0.32, 0x453227, { ink: false });
      strap.position.set(1.1, winTop + 0.09, halfW - 0.22);
      g.add(strap);
    }
  }

  // ── Vintage velvet bench seats along both walls (green/burgundy) ──
  const seatCols = [0x9e3f38, 0x6b3230];
  for (const sz of [-1, 1]) {
    for (const [a, b] of [[-5.65, -4.32], [-2.85, -1.32], [0.25, 1.78], [2.5, 3.05], [4.32, 5.65]]) {
      if (b - a < 0.5) continue;
      const cx = (a + b) / 2;
      const sw = b - a;
      const seat = group(g, cx, 0, sz * (halfW - 0.34));
      const cushion = box(sw, 0.16, 0.58, seatCols[(Math.round(cx * 2) + 10) % 2]);
      cushion.position.set(0, 0.44, 0);
      seat.add(cushion);
      const back = box(sw, 0.62, 0.13, seatCols[(Math.round(cx * 2) + 10) % 2]);
      back.position.set(0, 0.78, sz * 0.25);
      back.rotation.x = -sz * 0.1;
      seat.add(back);
      // seat divider / wooden armrest
      for (const ex of [-sw / 2, sw / 2]) {
        const arm = box(0.06, 0.36, 0.54, PALETTE.woodWarm);
        arm.position.set(ex, 0.6, 0);
        seat.add(arm);
      }
      const base = box(sw - 0.06, 0.36, 0.5, PALETTE.woodDark);
      base.position.set(0, 0.2, 0);
      seat.add(base);
      g.add(seat);
    }
  }
  // transverse seats near cab ends
  for (const sx of [-5.35, 5.35]) {
    const seat = box(1.9, 0.16, 0.5, 0x9e3f38);
    seat.position.set(sx, 0.44, 0);
    g.add(seat);
    const back = box(1.9, 0.55, 0.1, 0x9e3f38);
    back.position.set(sx - Math.sign(sx) * 0.22, 0.76, 0);
    g.add(back);
  }

  // ── Metal grab rails + white hanging straps (つり革) ──
  for (const sz of [-1, 1]) {
    const rail = cyl(0.022, 0.022, L - 1.2, 6, 0xd5dde6);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, winTop - 0.18, sz * 0.62);
    g.add(rail);
    for (let x = -5.0; x <= 5.0; x += 0.62) {
      if (Math.abs(Math.abs(x) - 3.55) < 0.75) continue;
      const strap = cyl(0.009, 0.009, 0.36, 5, 0xe8ecf0, { ink: false });
      strap.position.set(x, winTop - 0.38, sz * 0.62);
      g.add(strap);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.014, 5, 12), toon(0xf3f6f9));
      ring.position.set(x, winTop - 0.61, sz * 0.62);
      g.add(ring);
    }
  }

  // ── Route map & car advertisements above windows ──
  const route = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55, 0.58),
    glowMat(0xffffff, 1, routeMapTexture())
  );
  route.position.set(0, winTop + 0.16, -halfW + 0.12);
  g.add(route);
  for (const [ax, kind] of [[-2.1, 0], [2.1, 1]]) {
    const ad = new THREE.Mesh(
      new THREE.PlaneGeometry(1.28, 0.64),
      glowMat(0xffffff, 1, tramAdTexture(kind))
    );
    ad.position.set(ax, winTop + 0.16, -halfW + 0.12);
    g.add(ad);
    const frame = box(1.34, 0.7, 0.03, PALETTE.woodDark, { ink: false });
    frame.position.set(ax, winTop + 0.16, -halfW + 0.1);
    g.add(frame);
  }
  // fare box & conductor area near door
  const fare = box(0.36, 0.62, 0.34, 0x5a646e);
  fare.position.set(-3.55, 0.35, -halfW + 0.35);
  g.add(fare);
  const fareGlass = box(0.24, 0.2, 0.02, 0xffd89c, { material: glowMat(0xffd89c, 0.5), ink: false });
  fareGlass.position.set(-3.55, 0.55, -halfW + 0.18);
  g.add(fareGlass);

  // small interior route clock
  const iclock = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16), glowMat(0xffffff, 1, clockFaceTexture()));
  iclock.position.set(0, winTop + 0.17, halfW - 0.12);
  iclock.rotation.y = Math.PI;
  g.add(iclock);
  const icFrame = cyl(0.18, 0.18, 0.04, 16, PALETTE.woodDark);
  icFrame.rotation.x = Math.PI / 2;
  icFrame.position.set(0, winTop + 0.17, halfW - 0.1);
  g.add(icFrame);

  // ── Driver's cab at the right end (+X): console, controller, brake handle, driver's seat, instrument gauges ──
  const cab = group(g, 5.2, 0, 0);
  const dash = box(0.62, 0.75, W - 0.2, PALETTE.woodDark);
  dash.position.set(0.42, 0.42, 0);
  cab.add(dash);
  const dashTop = box(0.72, 0.08, W - 0.16, 0x514034);
  dashTop.position.set(0.42, 0.83, 0);
  cab.add(dashTop);
  // slanted control panel
  const panel = box(0.48, 0.06, W - 0.4, 0x7b6852);
  panel.position.set(0.36, 0.88, 0);
  panel.rotation.z = -0.42;
  cab.add(panel);
  // master controller handle
  const ctrlBase = cyl(0.11, 0.13, 0.12, 10, 0x2f353b);
  ctrlBase.position.set(0.2, 0.96, 0.3);
  cab.add(ctrlBase);
  const ctrlLever = cyl(0.02, 0.02, 0.3, 6, 0xb9c2cc);
  ctrlLever.position.set(0.16, 1.12, 0.3);
  ctrlLever.rotation.z = 0.22;
  cab.add(ctrlLever);
  const ctrlKnob = sphere(0.045, 0x3c2d22);
  ctrlKnob.position.set(0.13, 1.26, 0.3);
  cab.add(ctrlKnob);
  // brake valve
  const brake = cyl(0.06, 0.06, 0.22, 8, 0x9aa4b2);
  brake.position.set(0.2, 1.0, -0.32);
  cab.add(brake);
  // glowing instrument gauges
  for (const gz of [-0.5, -0.25, 0]) {
    const gg = new THREE.Mesh(new THREE.CircleGeometry(0.075, 12), glowMat(0xffd88c));
    gg.position.set(0.43, 1.06, gz);
    gg.rotation.y = Math.PI / 2;
    gg.rotation.x = -0.3;
    cab.add(gg);
  }
  // driver's seat
  const dSeat = box(0.42, 0.12, 0.48, 0x6d4c3a);
  dSeat.position.set(-0.22, 0.48, 0.2);
  cab.add(dSeat);
  const dBack = box(0.1, 0.62, 0.48, 0x6d4c3a);
  dBack.position.set(-0.42, 0.8, 0.2);
  cab.add(dBack);
  const dLeg = cyl(0.04, 0.04, 0.44, 6, PALETTE.metalDark);
  dLeg.position.set(-0.22, 0.22, 0.2);
  cab.add(dLeg);
  g.add(cab);

  // left cab end (rear-facing console, simpler)
  const rearCab = group(g, -5.4, 0, 0);
  const rDash = box(0.55, 0.72, W - 0.25, PALETTE.woodDark);
  rDash.position.set(-0.3, 0.38, 0);
  rearCab.add(rDash);
  const rCtrl = cyl(0.09, 0.11, 0.24, 8, 0x2f353b);
  rCtrl.position.set(-0.1, 0.86, 0.25);
  rearCab.add(rCtrl);
  g.add(rearCab);
}
