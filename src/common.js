import * as THREE from 'three';

export const PALETTE = {
  ink: 0x182338,
  inkSoft: 0x26334d,
  snow: 0xeaf1ff,
  snowShade: 0xc4d5f0,
  snowBright: 0xf7fbff,
  woodDark: 0x4a3428,
  wood: 0x6d4c37,
  woodWarm: 0x8b6448,
  woodLight: 0xa9825f,
  cream: 0xf3ead4,
  creamShade: 0xdcd0b5,
  green: 0x244e3c,
  greenLight: 0x346a50,
  greenDark: 0x183629,
  roof: 0x3b4357,
  roofDark: 0x2a3142,
  metal: 0x6f7d92,
  metalDark: 0x3a4558,
  brass: 0xc9a05b,
  warmGlow: 0xffb45c,
  warmBright: 0xffe0a3,
  red: 0xc84a42,
  blueSign: 0x285886,
  stone: 0x6c7484,
  concrete: 0x8a92a2,
  pine: 0x234a3c,
  pineLight: 0x35634c,
  yellow: 0xe6bd55,
};

// 4-step toon ramp for crisp cel shading
export const gradientMap = (() => {
  const data = new Uint8Array([88, 148, 208, 255]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
})();

const matCache = new Map();
export function toon(color, opts = {}) {
  const key = JSON.stringify([color, opts]);
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshToonMaterial({
    color,
    gradientMap,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    map: opts.map ?? null,
    alphaMap: opts.alphaMap ?? null,
    depthWrite: opts.depthWrite ?? true,
  });
  matCache.set(key, m);
  return m;
}

export function glowMat(color, opacity = 1, map = null) {
  return new THREE.MeshBasicMaterial({
    color, transparent: opacity < 1, opacity, map,
    side: THREE.DoubleSide, toneMapped: false,
  });
}

export function seeded(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// deterministic smooth 2D value noise
function hash2(x, z) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
export function noise2(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z);
  const xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi), b = hash2(xi + 1, zi);
  const c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

const edgeCache = new Map();
function edgeGeo(geo, threshold) {
  const key = geo.uuid + ':' + threshold;
  if (!edgeCache.has(key)) edgeCache.set(key, new THREE.EdgesGeometry(geo, threshold));
  return edgeCache.get(key);
}
const lineMatCache = new Map();
function lineMat(color, opacity) {
  const key = color + ':' + opacity;
  if (!lineMatCache.has(key)) lineMatCache.set(key, new THREE.LineBasicMaterial({
    color, transparent: opacity < 1, opacity, depthWrite: false,
  }));
  return lineMatCache.get(key);
}

export function inkLines(mesh, opacity = 0.55, threshold = 28, color = PALETTE.ink) {
  const lines = new THREE.LineSegments(edgeGeo(mesh.geometry, threshold), lineMat(color, opacity));
  lines.renderOrder = 1;
  lines.scale.setScalar(1.0015);
  mesh.add(lines);
  return lines;
}

export function box(w, h, d, color, opts = {}) {
  const geo = opts.geo || new THREE.BoxGeometry(w, h, d, opts.sx || 1, opts.sy || 1, opts.sz || 1);
  const m = new THREE.Mesh(geo, opts.material || toon(color, opts));
  m.castShadow = opts.castShadow ?? true;
  m.receiveShadow = opts.receiveShadow ?? true;
  if (opts.ink !== false) inkLines(m, opts.inkOpacity ?? 0.45, opts.inkThreshold ?? 30, opts.inkColor ?? PALETTE.ink);
  return m;
}

export function cyl(rt, rb, h, seg, color, opts = {}) {
  const geo = new THREE.CylinderGeometry(rt, rb, h, seg || 12, opts.hseg || 1, opts.open ?? false);
  const m = new THREE.Mesh(geo, opts.material || toon(color, opts));
  m.castShadow = opts.castShadow ?? true;
  m.receiveShadow = opts.receiveShadow ?? true;
  if (opts.ink) inkLines(m, opts.inkOpacity ?? 0.4, 40);
  return m;
}

export function sphere(r, color, opts = {}) {
  const geo = new THREE.SphereGeometry(r, opts.wseg || 12, opts.hseg || 8);
  const m = new THREE.Mesh(geo, opts.material || toon(color, opts));
  m.castShadow = opts.castShadow ?? true;
  m.receiveShadow = opts.receiveShadow ?? true;
  return m;
}

// Puffy snow slab with rounded drooping edges and soft irregular top surface
export function snowSlab(w, d, thickness = 0.16, opts = {}) {
  const sx = Math.max(2, Math.round(w * 3));
  const sz = Math.max(2, Math.round(d * 3));
  const geo = new THREE.BoxGeometry(w, thickness, d, sx, 2, sz);
  const pos = geo.attributes.position;
  const seed = opts.seed || 1;
  const edgeRound = opts.edgeRound ?? 0.055;
  const roundness = Math.min(edgeRound, thickness * 0.45, w * 0.2, d * 0.2);
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = x / (w * 0.5), nz = z / (d * 0.5);
    const edge = Math.max(Math.abs(nx), Math.abs(nz));
    // soften outer rim
    if (edge > 0.7) {
      const t = (edge - 0.7) / 0.3;
      const squeeze = 1 - roundness * t * t / Math.max(thickness * 0.5, 0.001) * 0.35;
      y *= squeeze;
      x *= 1 - 0.015 * t * t;
      z *= 1 - 0.015 * t * t;
    }
    if (y > 0) {
      const n = noise2(x * 1.7 + seed * 13.7, z * 1.7 + seed * 7.3);
      const n2 = noise2(x * 4.1 + seed * 3.1, z * 4.1 + seed * 19.7);
      y += (n - 0.5) * thickness * 0.42 + (n2 - 0.5) * thickness * 0.16;
      // gentle puff up toward center
      y += (1 - edge * edge) * thickness * 0.2;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, toon(opts.color ?? PALETTE.snow, opts));
  m.castShadow = opts.castShadow ?? true;
  m.receiveShadow = true;
  return m;
}

// Irregular snow mound / pillow
export function snowBlob(rx, ry, rz, opts = {}) {
  const geo = new THREE.SphereGeometry(1, opts.wseg || 16, opts.hseg || 10);
  const pos = geo.attributes.position;
  const seed = opts.seed || 3;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n = noise2(x * 2.2 + seed, z * 2.2 + seed * 2.3);
    const k = 0.86 + n * 0.28;
    pos.setXYZ(i, x * rx * k, y * ry * (y > 0 ? 0.9 + n * 0.25 : 0.5), z * rz * k);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, toon(opts.color ?? PALETTE.snow));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function canvasTexture(w, h, draw, opts = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (opts.anisotropy) t.anisotropy = opts.anisotropy;
  t.needsUpdate = true;
  return t;
}

export const JP_FONT = '"Hiragino Kaku Gothic ProN", "Hiragino Sans", "Yu Gothic", "PingFang SC", sans-serif';
export const SERIF_FONT = '"Hiragino Mincho ProN", "Yu Mincho", serif';

// Frost/condensation texture for window panes (alpha)
export function frostTexture(seed = 1) {
  const rand = seeded(seed);
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // soft edge fog
    const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.18, w / 2, h / 2, w * 0.72);
    g.addColorStop(0, 'rgba(230,244,255,0.02)');
    g.addColorStop(0.6, 'rgba(225,240,255,0.18)');
    g.addColorStop(1, 'rgba(235,248,255,0.62)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // frost crystals creeping in from edges
    ctx.strokeStyle = 'rgba(245,252,255,0.42)';
    ctx.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const side = i % 4;
      let x = side === 0 ? rand() * w : side === 1 ? w : side === 2 ? rand() * w : 0;
      let y = side === 0 ? 0 : side === 1 ? rand() * h : side === 2 ? h : rand() * h;
      const ang = Math.atan2(h / 2 - y, w / 2 - x) + (rand() - 0.5) * 1.1;
      const len = 16 + rand() * 44;
      ctx.lineWidth = 0.6 + rand() * 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
      ctx.lineTo(ex, ey);
      ctx.stroke();
      for (let b = 1; b <= 3; b++) {
        const t = b / 4;
        const bx = x + Math.cos(ang) * len * t, by = y + Math.sin(ang) * len * t;
        for (const s of [-1, 1]) {
          const ba = ang + s * (0.55 + rand() * 0.35);
          const bl = len * (0.16 + rand() * 0.14);
          ctx.beginPath(); ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(ba) * bl, by + Math.sin(ba) * bl);
          ctx.stroke();
        }
      }
    }
    // tiny sparkle dots
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 160; i++) {
      ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 1.6, 1 + rand() * 1.6);
    }
  });
}

// Soft radial glow sprite texture
export function radialGlowTexture() {
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.22, 'rgba(255,235,195,0.55)');
    g.addColorStop(0.55, 'rgba(255,190,110,0.16)');
    g.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

export function glowSprite(color, size, opacity = 0.6) {
  const mat = new THREE.SpriteMaterial({
    map: radialGlowTexture(), color, transparent: true,
    opacity, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const s = new THREE.Sprite(mat);
  s.scale.set(size, size, 1);
  return s;
}

export function place(obj, x, y, z, rx = 0, ry = 0, rz = 0) {
  obj.position.set(x, y, z);
  obj.rotation.set(rx, ry, rz);
  return obj;
}

export function group(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
