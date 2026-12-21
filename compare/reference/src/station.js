import * as THREE from 'three';
import {
  PALETTE, toon, glowMat, box, cyl, sphere, snowSlab, snowBlob,
  place, group, inkLines, frostTexture, glowSprite, seeded,
} from './common.js';
import {
  stationSignTexture, stationBoardTexture, timetableTexture, posterTexture,
  vendingTexture, ticketMachineTexture, clockFaceTexture, lostAndFoundTexture,
} from './textures.js';
import { PLATFORM_Y } from './base.js';

export function buildStation(scene) {
  const root = group(scene, -1.2, 0, 0.5);
  const anim = {};

  const W = 7.6, D = 4.4; // waiting room footprint
  const wallH = 3.0;
  const x0 = -W / 2, x1 = W / 2, z0 = -D / 2, z1 = D / 2; // z1 faces platform (track side, -z direction? no)
  // Station sits at z ~ 0.5, platform is between station and track (track at z=-6.4).
  // So the station's +? Let's orient: platform edge near z = -4.85. Station front faces -z.
  // Thus "front" wall is z0 = -D/2 (faces track), "back" wall is z1 = +D/2 (faces road).
  // Internal floor raised slightly above ground.
  const floorY = 0.28;

  // ── Stone foundation & wooden floor ──
  const found = box(W + 0.3, 0.36, D + 0.3, PALETTE.stone);
  found.position.set(0, 0.10, 0);
  root.add(found);
  const floor = box(W, 0.12, D, PALETTE.woodWarm);
  floor.position.set(0, floorY, 0);
  root.add(floor);

  // ── Back wall (+z) with door to outside path ──
  const backWallL = box(2.6, wallH, 0.22, PALETTE.creamShade);
  backWallL.position.set(-2.5, floorY + wallH / 2, z1);
  root.add(backWallL);
  const backWallR = box(1.9, wallH, 0.22, PALETTE.creamShade);
  backWallR.position.set(2.85, floorY + wallH / 2, z1);
  root.add(backWallR);
  const backWallTop = box(3.1, 0.9, 0.22, PALETTE.creamShade);
  backWallTop.position.set(0.4, floorY + wallH - 0.45, z1);
  root.add(backWallTop);
  // wooden entrance door at x=-1.25..2.05 (glass opening with framing)
  for (const dx of [-1.25, 2.05]) {
    const jamb = box(0.16, 2.15, 0.26, PALETTE.woodDark);
    jamb.position.set(dx, floorY + 1.08, z1);
    root.add(jamb);
  }
  const lintel = box(3.35, 0.18, 0.26, PALETTE.woodDark);
  lintel.position.set(0.4, floorY + 2.06, z1);
  root.add(lintel);
  const doorGlass = box(2.9, 1.7, 0.26, 0xffd79a, {
    material: glowMat(0xffd79a, 0.16), ink: false,
  });
  doorGlass.position.set(0.4, floorY + 1.15, z1);
  root.add(doorGlass);
  for (const dx of [-1.1, 0.4, 1.9]) {
    const mull = box(0.08, 1.9, 0.28, PALETTE.woodDark);
    mull.position.set(dx, floorY + 1.1, z1);
    root.add(mull);
  }

  // ── Side walls ──
  for (const sx of [x0, x1]) {
    const wall = box(0.22, wallH, D, PALETTE.creamShade);
    wall.position.set(sx, floorY + wallH / 2, 0);
    root.add(wall);
    // timber framing
    for (const zz of [z0 + 0.15, 0, z1 - 0.15]) {
      const beam = box(0.28, wallH, 0.16, PALETTE.woodDark);
      beam.position.set(sx, floorY + wallH / 2, zz);
      root.add(beam);
    }
    const rail = box(0.26, 0.14, D, PALETTE.woodDark);
    rail.position.set(sx, floorY + 1.45, 0);
    root.add(rail);
  }

  // ── Front wall (-z, toward platform): large glass waiting-room windows ──
  // lower wainscot
  const wainscot = box(W, 1.0, 0.22, PALETTE.wood);
  wainscot.position.set(0, floorY + 0.5, z0);
  root.add(wainscot);
  const topBeam = box(W, 0.32, 0.24, PALETTE.woodDark);
  topBeam.position.set(0, floorY + wallH - 0.16, z0);
  root.add(topBeam);
  // big picture window across most of front
  const winW = W - 0.9, winH = 1.68;
  const winY = floorY + 1.0 + winH / 2;
  const winPane = box(winW, winH, 0.04, 0xffd79a, {
    material: glowMat(0xffd79a, 0.06), ink: false, castShadow: false,
  });
  winPane.position.set(0, winY, z0);
  root.add(winPane);
  // frost edges on glass
  const frost = new THREE.Mesh(
    new THREE.PlaneGeometry(winW, winH),
    new THREE.MeshBasicMaterial({
      map: frostTexture(5), transparent: true, opacity: 0.62,
      blending: THREE.NormalBlending, depthWrite: false, side: THREE.DoubleSide,
    })
  );
  frost.position.set(0, winY, z0 - 0.03);
  root.add(frost);
  anim.frost = frost;
  // wooden window mullions
  for (const mx of [-3.35, -1.68, 0, 1.68, 3.35]) {
    const m = box(0.11, winH + 0.08, 0.16, PALETTE.woodDark);
    m.position.set(mx, winY, z0 - 0.02);
    root.add(m);
  }
  const midBar = box(winW, 0.08, 0.14, PALETTE.woodDark);
  midBar.position.set(0, winY + 0.2, z0 - 0.02);
  root.add(midBar);
  const sill = box(winW + 0.2, 0.1, 0.32, PALETTE.woodWarm);
  sill.position.set(0, floorY + 1.0, z0 - 0.06);
  root.add(sill);
  const sillSnow = snowSlab(winW + 0.2, 0.26, 0.05, { seed: 4 });
  sillSnow.position.set(0, floorY + 1.07, z0 - 0.1);
  root.add(sillSnow);

  // ── Sloped gabled roof with deep eaves ──
  buildGableRoof(root, W, D, floorY + wallH);

  // ── Wooden posts along front veranda ──
  for (const px of [-3.5, -1.2, 1.2, 3.5]) {
    const p = box(0.16, wallH - 0.1, 0.16, PALETTE.woodDark);
    p.position.set(px, floorY + (wallH - 0.1) / 2, z0 - 0.95);
    root.add(p);
  }
  const verandaBeam = box(W + 0.4, 0.18, 0.2, PALETTE.woodDark);
  verandaBeam.position.set(0, floorY + wallH - 0.15, z0 - 0.95);
  root.add(verandaBeam);
  // veranda floor step
  const step = box(W + 0.4, 0.18, 1.1, PALETTE.woodWarm);
  step.position.set(0, 0.18, z0 - 0.55);
  root.add(step);

  // ── Interior: warm ceiling lights, wood bench, stove, clock, ticket window, posters, etc. ──
  const interior = group(root, 0, floorY + 0.07, 0);
  buildInterior(interior, anim);

  // ── Station name signboards (front & side) ──
  const signTex = stationSignTexture();
  const signBoard = box(2.75, 1.02, 0.12, PALETTE.woodDark);
  signBoard.position.set(0, floorY + wallH + 0.62, z0 - 0.05);
  root.add(signBoard);
  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.9),
    glowMat(0xffffff, 1, signTex)
  );
  signFace.position.set(0, floorY + wallH + 0.62, z0 - 0.115);
  root.add(signFace);
  const signSnow = snowSlab(2.75, 0.16, 0.07, { seed: 14 });
  signSnow.position.set(0, floorY + wallH + 1.16, z0 - 0.05);
  root.add(signSnow);

  // hanging enamel station board under eave
  const board = box(2.0, 0.5, 0.08, 0x1e3d30);
  board.position.set(0.1, floorY + wallH - 0.55, z0 - 1.0);
  root.add(board);
  const boardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 0.44),
    glowMat(0xffffff, 1, stationBoardTexture())
  );
  boardFace.position.set(0.1, floorY + wallH - 0.55, z0 - 1.045);
  root.add(boardFace);

  // ── Exterior props around station ──
  buildExteriorProps(root, anim, floorY, W, D);

  // interior warm glow light
  const key = new THREE.PointLight(0xffa84c, 20, 11, 1.6);
  key.position.set(0, floorY + 2.2, -0.4);
  root.add(key);
  anim.lamp = key;
  const halo = glowSprite(0xffb866, 5.5, 0.42);
  halo.position.set(0, floorY + 1.9, z0 - 0.3);
  root.add(halo);

  return anim;
}

function buildGableRoof(root, W, D, baseY) {
  const eaveW = W + 1.5, eaveD = D + 1.5;
  const ridgeY = baseY + 1.75;
  const eaveY = baseY + 0.18;
  const halfD = eaveD / 2;
  const slope = Math.atan2(ridgeY - eaveY, halfD);
  const slopeLen = Math.hypot(ridgeY - eaveY, halfD);

  for (const side of [-1, 1]) {
    const panel = box(eaveW, 0.18, slopeLen, PALETTE.roof);
    panel.position.set(0, (ridgeY + eaveY) / 2, side * halfD / 2);
    panel.rotation.x = side * slope;
    root.add(panel);
    // thick puffy snow blanket on roof
    const snow = snowSlab(eaveW - 0.06, slopeLen - 0.08, 0.34, { seed: side + 22 });
    snow.position.set(0, (ridgeY + eaveY) / 2 + 0.24, side * halfD / 2);
    snow.rotation.x = side * slope;
    root.add(snow);
    // overhanging snow lip at eave
    const lip = snowBlob(eaveW * 0.48, 0.13, 0.18, { seed: side + 44 });
    lip.position.set(0, eaveY + 0.07, side * (halfD + 0.02));
    root.add(lip);
  }
  // ridge cap + snow ridge
  const ridge = box(eaveW + 0.12, 0.16, 0.24, PALETTE.roofDark);
  ridge.position.set(0, ridgeY + 0.06, 0);
  root.add(ridge);
  const ridgeSnow = snowSlab(eaveW + 0.1, 0.34, 0.2, { seed: 91 });
  ridgeSnow.position.set(0, ridgeY + 0.24, 0);
  root.add(ridgeSnow);

  // gable end triangular infills (left/right)
  const triShape = new THREE.Shape();
  triShape.moveTo(-D / 2, 0);
  triShape.lineTo(D / 2, 0);
  triShape.lineTo(0, ridgeY - baseY - 0.08);
  triShape.closePath();
  const triGeo = new THREE.ExtrudeGeometry(triShape, { depth: 0.2, bevelEnabled: false });
  for (const sx of [-W / 2, W / 2 - 0.2]) {
    const g = new THREE.Mesh(triGeo, toon(PALETTE.woodWarm));
    g.rotation.y = Math.PI / 2;
    g.position.set(sx, baseY, 0);
    g.castShadow = true; g.receiveShadow = true;
    inkLines(g, 0.4, 30);
    root.add(g);
  }

  // chimney with slowly rising smoke
  const chim = group(root, -2.2, ridgeY - 0.45, 0.45);
  const stack = box(0.46, 1.25, 0.46, 0x8d7d70);
  stack.position.y = 0.5;
  chim.add(stack);
  const rim = box(0.56, 0.12, 0.56, PALETTE.woodDark);
  rim.position.y = 1.15;
  chim.add(rim);
  const cSnow = snowSlab(0.58, 0.58, 0.1, { seed: 77 });
  cSnow.position.set(0, 1.24, 0.04);
  chim.add(cSnow);
  return chim;
}

function buildInterior(g, anim) {
  const rand = seeded(42);
  const W = 7.2, D = 4.0;
  // warm wood plank floor lines
  for (let i = 0; i < 11; i++) {
    const line = box(W - 0.4, 0.008, 0.025, 0x5d3f2c, { ink: false });
    line.position.set(0, 0.065, -1.8 + i * 0.36);
    g.add(line);
  }
  // ceiling beams & warm ceiling lamps
  for (const x of [-2.4, 0, 2.4]) {
    const beam = box(0.14, 0.12, D, PALETTE.woodDark);
    beam.position.set(x, 2.85, 0);
    g.add(beam);
  }
  const lampMats = [];
  for (const lx of [-2.1, 1.9]) {
    const cord = cyl(0.012, 0.012, 0.35, 6, 0x2b2b2b);
    cord.position.set(lx, 2.65, 0);
    g.add(cord);
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.34, 0.22, 12, 1, true),
      toon(0x2d5a45, { side: THREE.DoubleSide })
    );
    shade.position.set(lx, 2.42, 0);
    g.add(shade);
    const bulb = sphere(0.12, 0xffe2a0, { material: glowMat(0xffe2a0) });
    bulb.position.set(lx, 2.31, 0);
    g.add(bulb);
    const glow = glowSprite(0xffc06a, 1.7, 0.45);
    glow.position.set(lx, 2.3, 0);
    g.add(glow);
    lampMats.push({ bulb, glow });
  }
  anim.interiorLamps = lampMats;

  // ── Wooden waiting bench in front of big window, facing into room ──
  const bench = group(g, -0.4, 0, -1.15);
  const seat = box(3.4, 0.1, 0.52, PALETTE.woodWarm);
  seat.position.set(0, 0.55, 0); bench.add(seat);
  const back = box(3.4, 0.42, 0.08, PALETTE.wood);
  back.position.set(0, 0.8, -0.22);
  back.rotation.x = -0.12; bench.add(back);
  for (const lx of [-1.5, 0, 1.5]) {
    const leg = box(0.09, 0.52, 0.42, PALETTE.woodDark);
    leg.position.set(lx, 0.28, 0); bench.add(leg);
  }
  // abandoned red scarf draped over the bench
  const scarf = group(bench, 1.0, 0.62, 0.02);
  const fold1 = box(0.55, 0.06, 0.44, 0xc44d43);
  fold1.position.y = 0.02; scarf.add(fold1);
  const drape = box(0.16, 0.42, 0.4, 0xc44d43);
  drape.position.set(0.2, -0.18, 0.02); drape.rotation.z = 0.12; scarf.add(drape);
  for (let i = 0; i < 3; i++) {
    const fr = box(0.03, 0.08, 0.04, 0xe2c99b);
    fr.position.set(0.2 + (i - 1) * 0.05, -0.42, 0.2); scarf.add(fr);
  }
  // a book on the bench
  const book = box(0.3, 0.045, 0.21, 0x2e5a7a);
  book.position.set(-0.85, 0.62, 0.04); book.rotation.y = 0.22; bench.add(book);
  const page = box(0.27, 0.01, 0.19, 0xf3e9d2);
  page.position.set(-0.85, 0.648, 0.04); page.rotation.y = 0.22; bench.add(page);
  // small hot-drink can
  const can = cyl(0.05, 0.05, 0.14, 10, 0xd8a24b, { ink: false });
  can.position.set(-0.45, 0.67, 0.08); bench.add(can);
  const steam = glowSprite(0xffe0b0, 0.28, 0.22);
  steam.position.set(-0.45, 0.82, 0.08); bench.add(steam);
  g.add(bench);

  // ── Kerosene stove (ストーブ) with glowing orange firebox ──
  const stove = group(g, -2.75, 0, 0.35);
  const sBase = cyl(0.3, 0.34, 0.12, 12, 0x3d3b38);
  sBase.position.y = 0.06; stove.add(sBase);
  const sBody = box(0.44, 0.52, 0.42, 0x3a3632);
  sBody.position.y = 0.36; stove.add(sBody);
  const sTop = cyl(0.24, 0.24, 0.05, 12, 0x706256);
  sTop.position.y = 0.65; stove.add(sTop);
  const chimney = cyl(0.075, 0.085, 1.85, 10, 0x353433);
  chimney.position.y = 1.55; stove.add(chimney);
  // firebox window
  const fire = box(0.26, 0.22, 0.03, 0xff7b32, { material: glowMat(0xff7b32) });
  fire.position.set(0, 0.36, 0.22); stove.add(fire);
  const fireCore = box(0.16, 0.12, 0.035, 0xffd166, { material: glowMat(0xffd166) });
  fireCore.position.set(0, 0.33, 0.235); stove.add(fireCore);
  const fireGlow = glowSprite(0xff7430, 1.7, 0.55);
  fireGlow.position.set(0, 0.38, 0.34); stove.add(fireGlow);
  // kettle on top
  const kettle = sphere(0.14, 0x8b7e6d, { wseg: 10, hseg: 8 });
  kettle.scale.set(1, 0.78, 1);
  kettle.position.set(0.04, 0.75, 0); stove.add(kettle);
  const kTop = cyl(0.06, 0.06, 0.04, 8, 0x4a4239);
  kTop.position.set(0.04, 0.86, 0); stove.add(kTop);
  // coal bucket next to stove
  const bucket = cyl(0.18, 0.15, 0.28, 10, 0x4a4d52);
  bucket.position.set(0.52, 0.14, -0.15); stove.add(bucket);
  anim.stove = { fire, fireCore, fireGlow };
  g.add(stove);

  // ── Wall clock on back wall ──
  const clock = group(g, 2.35, 2.05, 1.85);
  const cFrame = cyl(0.32, 0.32, 0.08, 20, PALETTE.woodDark);
  cFrame.rotation.x = Math.PI / 2;
  clock.add(cFrame);
  const cFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.28, 24),
    glowMat(0xffffff, 1, clockFaceTexture())
  );
  cFace.position.z = -0.046;
  clock.add(cFace);
  const hands = group(clock, 0, 0, -0.055);
  const hour = box(0.022, 0.14, 0.01, 0x2b2822, { ink: false });
  const hourPivot = group(hands); hour.position.y = 0.055; hourPivot.add(hour);
  const min = box(0.016, 0.21, 0.01, 0x2b2822, { ink: false });
  const minPivot = group(hands); min.position.y = 0.09; minPivot.add(min);
  const pin = sphere(0.025, 0xb54338, { material: glowMat(0xb54338) });
  pin.position.z = -0.01; hands.add(pin);
  anim.clock = { hourPivot, minPivot };
  // face toward -z (interior)
  clock.rotation.y = Math.PI;
  g.add(clock);

  // ── Ticket selling window (cutout counter) on back wall ──
  const counter = group(g, 0.45, 0, 1.72);
  const cDesk = box(2.1, 0.12, 0.48, PALETTE.woodWarm);
  cDesk.position.y = 1.05; counter.add(cDesk);
  for (const cx of [-0.95, 0.95]) {
    const leg = box(0.1, 1.0, 0.4, PALETTE.woodDark);
    leg.position.set(cx, 0.5, 0); counter.add(leg);
  }
  const cTop = box(2.1, 0.75, 0.14, PALETTE.woodDark);
  cTop.position.set(0, 1.52, 0.22); counter.add(cTop);
  const cWin = box(1.8, 0.62, 0.02, 0xffd89c, { material: glowMat(0xffd89c, 0.3), ink: false });
  cWin.position.set(0, 1.48, 0.14); counter.add(cWin);
  for (const mx of [-0.9, 0, 0.9]) {
    const m = box(0.06, 0.68, 0.08, PALETTE.woodDark);
    m.position.set(mx, 1.48, 0.13); counter.add(m);
  }
  const cSign = box(0.9, 0.26, 0.05, 0x244e3c);
  cSign.position.set(0, 2.02, 0.14); counter.add(cSign);
  const smallBell = sphere(0.06, PALETTE.brass, { material: toon(PALETTE.brass) });
  smallBell.position.set(0.72, 1.16, -0.05); counter.add(smallBell);
  g.add(counter);

  // ── Tourist posters & notice board on walls ──
  for (const [px, py, pz, kind, ry] of [
    [-2.2, 1.72, 1.86, 0, Math.PI],
    [-1.15, 1.68, 1.86, 1, Math.PI],
    [3.36, 1.7, -0.6, 2, -Math.PI / 2],
    [-3.36, 1.7, -0.3, 0, Math.PI / 2],
  ]) {
    const frame = box(0.72, 1.04, 0.04, PALETTE.woodDark);
    frame.position.set(px, py, pz);
    frame.rotation.y = ry;
    g.add(frame);
    const p = new THREE.Mesh(
      new THREE.PlaneGeometry(0.64, 0.96),
      glowMat(0xffffff, 1, posterTexture(kind))
    );
    p.position.set(px + Math.sin(ry) * 0.028, py, pz + Math.cos(ry) * 0.028);
    p.rotation.y = ry;
    g.add(p);
  }
  // notice board on side wall
  const nb = box(0.06, 0.85, 1.15, PALETTE.woodDark);
  nb.position.set(-3.37, 1.65, 1.0);
  g.add(nb);
  const nbp = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.75), glowMat(0xffffff, 1, posterTexture(2)));
  nbp.position.set(-3.32, 1.65, 1.0);
  nbp.rotation.y = Math.PI / 2;
  g.add(nbp);

  // ── Lost & found box, umbrella stand, lockers, old telephone ──
  const lf = box(0.6, 0.42, 0.35, PALETTE.wood);
  lf.position.set(2.85, 0.25, -1.55);
  g.add(lf);
  const lfSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.3),
    glowMat(0xffffff, 1, lostAndFoundTexture())
  );
  lfSign.position.set(2.85, 0.27, -1.73);
  lfSign.rotation.y = Math.PI;
  g.add(lfSign);

  // umbrella stand with a couple of umbrellas
  const umb = cyl(0.16, 0.17, 0.48, 10, 0x5b635e);
  umb.position.set(3.05, 0.24, 0.95);
  g.add(umb);
  for (const [ux, col, tilt] of [[-0.05, 0x395d82, 0.12], [0.06, 0xb44a42, -0.1]]) {
    const pole = cyl(0.012, 0.012, 0.82, 6, PALETTE.woodWarm);
    pole.position.set(3.05 + ux, 0.62, 0.95);
    pole.rotation.z = tilt;
    g.add(pole);
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 8), toon(col));
    canopy.position.set(3.05 + ux + tilt * 0.2, 0.92, 0.95);
    canopy.rotation.z = tilt;
    g.add(canopy);
  }

  // row of wooden coin lockers along right wall
  const lockers = group(g, 3.18, 0, -0.1);
  for (let i = 0; i < 3; i++) {
    const l = box(0.42, 0.9, 0.5, 0x9aa7a2);
    l.position.set(0, 0.46, -0.65 + i * 0.56);
    lockers.add(l);
    const handle = box(0.03, 0.09, 0.04, PALETTE.metalDark);
    handle.position.set(-0.22, 0.5, -0.65 + i * 0.56);
    lockers.add(handle);
    const num = box(0.03, 0.08, 0.12, 0x2f3b3a);
    num.position.set(-0.22, 0.75, -0.65 + i * 0.56);
    lockers.add(num);
  }
  g.add(lockers);

  // old-fashioned payphone on left wall
  const phone = group(g, -3.2, 1.15, 0.95);
  phone.rotation.y = Math.PI / 2;
  const pBody = box(0.28, 0.46, 0.2, 0xb54338);
  phone.add(pBody);
  const pDial = cyl(0.08, 0.08, 0.03, 12, 0xe8dfcc);
  pDial.rotation.x = Math.PI / 2;
  pDial.position.set(0, 0.02, 0.12);
  phone.add(pDial);
  const pHand = box(0.26, 0.05, 0.05, 0x2c2c2c);
  pHand.position.set(0, 0.24, 0.06);
  phone.add(pHand);
  g.add(phone);

  // snowy footprints on interior floor near door
  for (let i = 0; i < 4; i++) {
    const fp = box(0.14, 0.006, 0.22, 0xd8c9b4, { ink: false });
    fp.position.set(0.5 + (i % 2 ? 0.14 : -0.14), 0.075, 1.3 - i * 0.38);
    g.add(fp);
  }
}

function buildExteriorProps(root, anim, floorY, W, D) {
  const z0 = -D / 2;

  // ── Vending machine just outside the right side of the station ──
  const vm = group(root, 4.65, 0.2, -0.95);
  const body = box(1.05, 1.95, 0.72, 0xdce4ec);
  body.position.y = 0.98; vm.add(body);
  const front = new THREE.Mesh(
    new THREE.PlaneGeometry(0.96, 1.84),
    glowMat(0xffffff, 1, vendingTexture())
  );
  front.position.set(0, 0.98, -0.368);
  vm.add(front);
  const vmGlow = glowSprite(0xffe0a8, 2.4, 0.26);
  vmGlow.position.set(0, 1.2, -0.55);
  vm.add(vmGlow);
  const vmLight = new THREE.PointLight(0xffd28c, 3.2, 4.5, 2);
  vmLight.position.set(0, 1.2, -0.8);
  vm.add(vmLight);
  const vmSnow = snowSlab(1.12, 0.78, 0.11, { seed: 61 });
  vmSnow.position.set(0, 1.98, 0);
  vm.add(vmSnow);
  anim.vending = { front, vmGlow, vmLight, body };

  // small snow-covered trash bin beside vending machine
  const bin = cyl(0.2, 0.22, 0.56, 10, 0x6d7a84);
  bin.position.set(5.6, 0.5, -0.85);
  root.add(bin);
  const binCap = snowSlab(0.44, 0.44, 0.08, { seed: 62 });
  binCap.position.set(5.6, 0.8, -0.85);
  root.add(binCap);

  // ── Bicycle shed on left side of station ──
  const shed = group(root, -5.5, 0.05, 0.6);
  for (const sx of [-1.5, 1.5]) for (const sz of [-0.9, 0.9]) {
    const p = box(0.1, 2.05, 0.1, PALETTE.metalDark);
    p.position.set(sx, 1.02, sz);
    shed.add(p);
  }
  const sRoof = box(3.5, 0.1, 2.4, PALETTE.roofDark);
  sRoof.position.set(0, 2.08, 0);
  sRoof.rotation.z = -0.1;
  shed.add(sRoof);
  const sSnow = snowSlab(3.55, 2.5, 0.24, { seed: 88 });
  sSnow.position.set(0, 2.26, 0);
  sSnow.rotation.z = -0.1;
  shed.add(sSnow);
  // two bicycles under the shed
  for (const [bx, col] of [[-0.65, 0x3a6d8c], [0.65, 0xa55048]]) {
    const bike = group(shed, bx, 0, 0);
    for (const wx of [-0.42, 0.42]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.032, 6, 16), toon(0x2a2d33));
      wheel.position.set(wx, 0.3, 0);
      wheel.castShadow = true;
      bike.add(wheel);
      for (let s = 0; s < 6; s++) {
        const spoke = box(0.008, 0.46, 0.008, 0x9aa4b2, { ink: false });
        spoke.position.set(wx, 0.3, 0);
        spoke.rotation.z = s / 6 * Math.PI;
        bike.add(spoke);
      }
    }
    const frame = box(0.85, 0.055, 0.055, col);
    frame.position.set(0, 0.55, 0);
    frame.rotation.z = 0.14;
    bike.add(frame);
    const frame2 = box(0.6, 0.05, 0.05, col);
    frame2.position.set(-0.1, 0.45, 0);
    frame2.rotation.z = -0.5;
    bike.add(frame2);
    const seatP = box(0.05, 0.24, 0.05, 0x3a3a3a);
    seatP.position.set(-0.25, 0.66, 0);
    bike.add(seatP);
    const seat = box(0.22, 0.05, 0.12, 0x3b2d24);
    seat.position.set(-0.25, 0.78, 0);
    bike.add(seat);
    const bar = box(0.05, 0.24, 0.4, 0x9aa4b2);
    bar.position.set(0.38, 0.75, 0);
    bike.add(bar);
    const bsnow = snowSlab(0.28, 0.14, 0.05, { seed: bx * 10 });
    bsnow.position.set(-0.25, 0.83, 0);
    bike.add(bsnow);
  }
  root.add(shed);

  // ── Snow removal tools leaning on station wall (shovels, broom) ──
  const tools = group(root, -3.9, 0.25, z0 - 0.2);
  for (const [tx, tilt, col] of [[-0.2, 0.16, 0x8b6448], [0.16, -0.12, 0x8b6448], [0.5, 0.08, 0xa9825f]]) {
    const handle = cyl(0.025, 0.025, 1.65, 6, col);
    handle.position.set(tx, 0.82, -0.1);
    handle.rotation.z = tilt;
    tools.add(handle);
    const blade = box(0.42, 0.35, 0.04, col === 0xa9825f ? 0xb59a6e : 0x7d8b98);
    blade.position.set(tx - tilt * 0.4, 0.18, -0.1);
    blade.rotation.z = tilt;
    tools.add(blade);
  }
  root.add(tools);

  // ── Equipment / transformer box ──
  const eq = group(root, 6.5, 0.1, 2.2);
  const eqBody = box(0.85, 1.1, 0.62, 0x8a96a0);
  eqBody.position.y = 0.55; eq.add(eqBody);
  for (const ly of [0.25, 0.5, 0.75]) {
    const louver = box(0.5, 0.06, 0.04, 0x4f5965);
    louver.position.set(0, ly, 0.32); eq.add(louver);
  }
  const eqSnow = snowSlab(0.92, 0.7, 0.13, { seed: 66 });
  eqSnow.position.set(0, 1.14, 0); eq.add(eqSnow);
  root.add(eq);

  // ── Station clock on a post near the platform entrance ──
  const cp = group(root, 3.55, PLATFORM_Y, -3.2);
  const post = cyl(0.06, 0.075, 2.4, 8, PALETTE.metalDark);
  post.position.y = 1.2; cp.add(post);
  const cFrame = cyl(0.32, 0.32, 0.12, 20, 0x2a3542);
  cFrame.rotation.x = Math.PI / 2;
  cFrame.position.set(0, 2.28, 0);
  cp.add(cFrame);
  const cFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.28, 24),
    glowMat(0xffffff, 1, clockFaceTexture())
  );
  cFace.position.set(0, 2.28, 0.065);
  cp.add(cFace);
  const hp = group(cp, 0, 2.28, 0.075);
  const h = box(0.022, 0.14, 0.01, 0x25221c, { ink: false });
  const hpiv = group(hp); h.position.y = 0.055; hpiv.add(h);
  const m = box(0.016, 0.21, 0.01, 0x25221c, { ink: false });
  const mpiv = group(hp); m.position.y = 0.09; mpiv.add(m);
  const pin = sphere(0.024, 0xb54338, { material: glowMat(0xb54338) });
  pin.position.z = 0.01; hp.add(pin);
  const cSnow = snowSlab(0.68, 0.16, 0.07, { seed: 38 });
  cSnow.position.set(0, 2.62, 0); cp.add(cSnow);
  const cLamp = glowSprite(0xffd28a, 1.4, 0.3);
  cLamp.position.set(0, 2.28, 0.15); cp.add(cLamp);
  anim.platformClock = { hourPivot: hpiv, minPivot: mpiv };
  root.add(cp);
}
