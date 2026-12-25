// City builder and destructible skyline for TITAN RAMPAGE.
import * as THREE from '../lib/three.module.js';
import { STAGES, GROUND_Y, GRID_POS, PLAY_LIMIT, ROAD_LINES, TOWER_NAMES, TAU, clamp, mulberry32, pick } from './config.js';

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _col = new THREE.Color();

function canvasTex(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function paintFacade(pal, rng, style, isHq) {
  const C = 64, S = 256;
  const cC = document.createElement('canvas'), cE = document.createElement('canvas');
  cC.width = cC.height = cE.width = cE.height = S;
  const g = cC.getContext('2d'), e = cE.getContext('2d');
  g.fillStyle = pal.wall; g.fillRect(0, 0, S, S);
  e.fillStyle = '#000'; e.fillRect(0, 0, S, S);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const x = i * C, y = j * C;
    // wall tint variation per bay
    g.globalAlpha = 0.12 + rng() * 0.22; g.fillStyle = rng() < 0.5 ? pal.wallDark : '#ffffff';
    g.fillRect(x, y, C, C); g.globalAlpha = 1;
    // horizontal floor shadow line
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, y + C - 3, C, 3);
    g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(x, y, 2, C);
    let wx, wy, ww, wh;
    if (style === 'glass') { wx = x + 3; wy = y + 3; ww = C - 6; wh = C - 8; }
    else if (style === 'bands') { wx = x + 2; wy = y + 14; ww = C - 4; wh = C - 28; }
    else { wx = x + 10; wy = y + 9; ww = C - 20; wh = C - 22; }
    const litRoll = rng();
    const lit = litRoll < pal.litChance;
    // glass
    const litColor = isHq && rng() < 0.45 ? pal.accent2 || '#ff3fd4' : pal.lit;
    const glassCol = isHq && rng() < 0.45 ? pal.accent : '#3e6d8a';
    const grad = g.createLinearGradient(wx, wy, wx + ww, wy + wh);
    if (lit) {
      grad.addColorStop(0, litColor); grad.addColorStop(1, isHq && rng() < 0.5 ? glassCol : '#d59a55');
    } else {
      grad.addColorStop(0, glassCol); grad.addColorStop(0.55, pal.glass); grad.addColorStop(1, '#0a111c');
    }
    g.fillStyle = grad; g.fillRect(wx, wy, ww, wh);
    // reflection streak
    g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip();
    g.globalAlpha = lit ? 0.22 : 0.18; g.fillStyle = '#cfe8ff';
    g.beginPath(); g.moveTo(wx + ww * 0.1, wy + wh); g.lineTo(wx + ww * 0.55, wy); g.lineTo(wx + ww * 0.8, wy); g.lineTo(wx + ww * 0.35, wy + wh); g.closePath(); g.fill();
    if (lit && rng() < 0.4) { // blinds / silhouette
      g.globalAlpha = 0.35; g.fillStyle = '#2b1a10';
      if (rng() < 0.5) { for (let k = 0; k < 4; k++) g.fillRect(wx, wy + (k * wh) / 5 + 3, ww, 3); }
      else g.fillRect(wx, wy + wh * (0.45 + rng() * 0.3), ww, wh); 
    }
    g.restore(); g.globalAlpha = 1;
    // mullions
    g.fillStyle = pal.wallDark;
    if (style === 'bands') { for (let k = 1; k < 4; k++) g.fillRect(wx + (ww * k) / 4 - 1, wy, 2, wh); }
    else if (style === 'glass') { g.fillRect(wx + ww / 2 - 1, wy, 2, wh); g.fillRect(wx, wy + wh / 2 - 1, ww, 2); }
    else { g.fillRect(wx + ww / 2 - 1, wy, 2, wh); g.fillRect(wx, wy + wh * 0.38, ww, 2); }
    // window frame highlight
    g.strokeStyle = 'rgba(255,255,255,.10)'; g.lineWidth = 1; g.strokeRect(wx + 0.5, wy + 0.5, ww - 1, wh - 1);
    // emissive
    if (lit) {
      e.fillStyle = litColor; e.fillRect(wx, wy, ww, wh);
      e.globalAlpha = 0.5; e.fillStyle = '#000';
      if (style === 'bands') { for (let k = 1; k < 4; k++) e.fillRect(wx + (ww * k) / 4 - 1, wy, 2, wh); }
      else if (style === 'glass') { e.fillRect(wx + ww / 2 - 1, wy, 2, wh); e.fillRect(wx, wy + wh / 2 - 1, ww, 2); }
      else { e.fillRect(wx + ww / 2 - 1, wy, 2, wh); e.fillRect(wx, wy + wh * 0.38, ww, 2); }
      e.globalAlpha = 1;
    }
  }
  // grime and weather streaks
  for (let k = 0; k < 14; k++) {
    const x = rng() * S, y = rng() * S * 0.5, len = 20 + rng() * 80;
    const gr = g.createLinearGradient(0, y, 0, y + len);
    gr.addColorStop(0, 'rgba(15,12,10,.18)'); gr.addColorStop(1, 'rgba(15,12,10,0)');
    g.fillStyle = gr; g.fillRect(x, y, 2 + rng() * 5, len);
  }
  if (isHq) {
    // glowing tech seams at floor boundaries
    for (let j = 0; j < 4; j++) {
      e.fillStyle = pal.accent; e.globalAlpha = 0.55; e.fillRect(0, j * C + C - 4, S, 2);
      e.fillStyle = pal.accent2; e.globalAlpha = 0.35; e.fillRect(0, j * C + 2, S, 1);
      g.fillStyle = pal.accent; g.globalAlpha = 0.35; g.fillRect(0, j * C + C - 4, S, 2);
    }
    e.globalAlpha = 1; g.globalAlpha = 1;
  }
  const map = new THREE.CanvasTexture(cC), em = new THREE.CanvasTexture(cE);
  map.colorSpace = THREE.SRGBColorSpace; em.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = em.wrapS = em.wrapT = THREE.RepeatWrapping;
  return { map, em };
}

function makeFacadeMat(stage, pal, rng, cols, rows, aniso, isHq) {
  const { map, em } = paintFacade(pal, rng, pal.style, isHq);
  for (const t of [map, em]) { t.repeat.set(cols / 4, rows / 4); t.anisotropy = aniso; }
  const sky = stage.sky;
  const mat = new THREE.MeshStandardMaterial({
    map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: stage.emissive * (isHq ? 1.25 : 1),
    roughness: isHq ? 0.4 : 0.68, metalness: isHq ? 0.55 : 0.18
  });
  return mat;
}

function makeNoiseGround(stage) {
  const rng = mulberry32(stage.seed + 12);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = stage.ground; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      g.globalAlpha = 0.06 + rng() * 0.16; g.fillStyle = rng() < 0.5 ? stage.groundSpec : '#000000';
      const s = 1 + rng() * 4; g.fillRect(rng() * w, rng() * h, s, s);
    }
    g.globalAlpha = 0.07; g.strokeStyle = '#000'; g.lineWidth = 2;
    for (let i = 0; i <= w; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
    for (let i = 0; i < 7; i++) { g.globalAlpha = 0.06; g.fillStyle = '#000'; g.beginPath(); g.ellipse(rng() * w, rng() * h, 10 + rng() * 26, 5 + rng() * 12, rng() * 3, 0, TAU); g.fill(); }
  });
}

function makeSidewalkTex(stage) {
  const rng = mulberry32(stage.seed + 22);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = stage.sidewalk; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1100; i++) { g.globalAlpha = 0.05 + rng() * 0.1; g.fillStyle = rng() < 0.5 ? '#ffffff' : '#000000'; g.fillRect(rng() * w, rng() * h, 1 + rng() * 3, 1 + rng() * 3); }
    g.globalAlpha = 0.5; g.strokeStyle = stage.sidewalkLine; g.lineWidth = 2;
    for (let i = 0; i <= w; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
  });
}

function makeRingTexture() {
  return canvasTex(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  });
}

function makeSignTexture(text, colorA = '#ff3fd4', colorB = '#2be7ff') {
  return canvasTex(512, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.font = '900 88px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = colorB; g.shadowBlur = 22; g.fillStyle = '#0a0d18'; g.fillText(text, w / 2, h / 2 + 4);
    g.shadowColor = colorA; g.shadowBlur = 14; g.lineWidth = 4; g.strokeStyle = colorA; g.strokeText(text, w / 2, h / 2 + 4);
    g.shadowBlur = 0; g.fillStyle = '#ffe9fb'; g.fillText(text, w / 2, h / 2 + 4);
  });
}

// ---------- tower perimeter helpers ----------
export function rectPoint(tower, u) {
  const a = tower.w / 2, b = tower.d / 2, P = 4 * (a + b);
  u = ((u % P) + P) % P;
  const s0 = 2 * a, s1 = s0 + 2 * b, s2 = s1 + 2 * a;
  if (u < s0) return { x: tower.x - a + u, z: tower.z + b, nx: 0, nz: 1 };
  if (u < s1) { const t = u - s0; return { x: tower.x + a, z: tower.z + b - t, nx: 1, nz: 0 }; }
  if (u < s2) { const t = u - s1; return { x: tower.x + a - t, z: tower.z - b, nx: 0, nz: -1 }; }
  return { x: tower.x - a, z: tower.z - b + (u - s2), nx: -1, nz: 0 };
}

export function rectNearest(tower, px, pz) {
  const a = tower.w / 2, b = tower.d / 2, x = tower.x, z = tower.z;
  const cands = [];
  { const t = clamp(px - (x - a), 0, 2 * a); cands.push({ u: t, x: x - a + t, z: z + b, nx: 0, nz: 1 }); }
  { const t = clamp((z + b) - pz, 0, 2 * b); cands.push({ u: 2 * a + t, x: x + a, z: z + b - t, nx: 1, nz: 0 }); }
  { const t = clamp((x + a) - px, 0, 2 * a); cands.push({ u: 2 * a + 2 * b + t, x: x + a - t, z: z - b, nx: 0, nz: -1 }); }
  { const t = clamp(pz - (z - b), 0, 2 * b); cands.push({ u: 4 * a + 2 * b + t, x: x - a, z: z - b + t, nx: -1, nz: 0 }); }
  let best = cands[0], bd = Infinity;
  for (const c of cands) { const d = Math.hypot(c.x - px, c.z - pz); if (d < bd) { bd = d; best = c; } }
  return { ...best, dist: bd };
}

export function distToTower(tower, px, pz) {
  const dx = Math.max(Math.abs(px - tower.x) - tower.w / 2, 0);
  const dz = Math.max(Math.abs(pz - tower.z) - tower.d / 2, 0);
  return Math.hypot(dx, dz);
}

const SKY_VERT = `
varying vec3 vDir;
void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SKY_FRAG = `
varying vec3 vDir;
uniform vec3 uTop, uMid, uHorizon, uLow, uSunColor, uSunDir, uAuroraA, uAuroraB;
uniform float uNight, uAurora, uTime;
float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main(){
  vec3 d = normalize(vDir);
  float y = d.y;
  vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.2, y));
  col = mix(col, uTop, smoothstep(0.12, 0.72, y));
  col = mix(uLow, col, smoothstep(-0.16, 0.025, y));
  float sd = max(dot(d, uSunDir), 0.0);
  col += uSunColor * (pow(sd, 420.0) * 3.0 + pow(sd, 22.0) * 0.38 + pow(sd, 4.0) * 0.1);
  float st = hash(floor(d * 460.0));
  float star = smoothstep(0.9972, 1.0, st) * uNight * smoothstep(0.06, 0.3, y);
  col += vec3(0.8, 0.9, 1.0) * star * 1.1;
  if (uAurora > 0.01) {
    float wave = sin(d.x * 5.2 + sin(d.z * 3.0 + uTime * 0.035) * 2.2 + uTime * 0.02);
    float band = smoothstep(0.25, 0.95, wave) * smoothstep(0.08, 0.42, y) * smoothstep(0.88, 0.35, y);
    float rays = 0.55 + 0.45 * sin(d.x * 36.0 + sin(d.z * 11.0 + uTime * 0.12) * 2.0 + uTime * 0.16);
    float a = pow(band, 1.7) * rays * uAurora;
    col += mix(uAuroraA, uAuroraB, smoothstep(0.16, 0.7, y)) * a * 0.95;
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SHIELD_VERT = `
varying vec3 vPos; varying vec3 vNormal; varying vec3 vView;
void main(){ vPos = position; vNormal = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vView = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const SHIELD_FRAG = `
varying vec3 vPos; varying vec3 vNormal; varying vec3 vView;
uniform float uTime, uHit; uniform vec3 uA, uB;
float hex(vec2 p){ p.x *= 1.1547; p.y += mod(floor(p.x), 2.0) * 0.5; p = abs(fract(p) - 0.5); return abs(max(p.x * 1.5 + p.y, p.y * 2.0) - 1.0); }
void main(){
  float fres = pow(1.0 - abs(dot(vNormal, vView)), 2.0);
  float h = smoothstep(0.86, 0.98, hex(vec2(atan(vPos.z, vPos.x) * 2048.0, vPos.y * 3.4 + uTime * 0.7)));
  float scan = smoothstep(0.75, 1.0, sin(vPos.y * 2.6 - uTime * 4.0) * 0.5 + 0.5);
  float pulse = 0.65 + 0.35 * sin(uTime * 2.3);
  vec3 col = mix(uA, uB, 0.5 + 0.5 * sin(atan(vPos.z, vPos.x) * 3.0 + uTime * 0.8));
  float a = fres * 0.85 + h * 0.4 + scan * 0.1 + uHit * 0.4 + 0.06;
  gl_FragColor = vec4(col * (0.8 + fres * 1.4 + uHit * 2.0) * pulse, clamp(a, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const CAR_COLORS = ['#e8b62a', '#c8483c', '#2f7fa8', '#e9e1d0', '#3f8f6b', '#dc7a35', '#6a5b8f'];

export class World {
  constructor(scene, effects, aniso, lowQuality = false) {
    this.scene = scene; this.effects = effects; this.aniso = Math.min(8, aniso || 4); this.lowQuality = lowQuality;
    this.root = null; this.towers = []; this.cars = []; this.beacons = []; this.clouds = null;
    this.hooks = {};
    this.stage = STAGES[0]; this.stageIndex = 0; this.time = 0;
    this.sky = null; this.sun = null; this.sunDir = new THREE.Vector3(0, 1, 0); this.snow = null; this.snowVel = null; this.weatherGroup = null;
    this._clampOut = new THREE.Vector3();
  }

  build(stageIndex) {
    this.clear();
    this.stageIndex = stageIndex;
    const stage = this.stage = STAGES[stageIndex];
    const skyT = stage.sky;
    this.root = new THREE.Group(); this.root.name = 'city'; this.scene.add(this.root);
    this.scene.background = new THREE.Color(skyT.top);
    this.scene.fog = new THREE.FogExp2(new THREE.Color(skyT.fog), skyT.fogDensity);
    this.sunDir.set(...skyT.sunDir).normalize();

    // ---- sky dome ----
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG,
      uniforms: {
        uTop: { value: new THREE.Color(skyT.top) }, uMid: { value: new THREE.Color(skyT.mid) }, uHorizon: { value: new THREE.Color(skyT.horizon) },
        uLow: { value: new THREE.Color(skyT.low) }, uSunColor: { value: new THREE.Color(skyT.sunColor) }, uSunDir: { value: this.sunDir.clone() },
        uAuroraA: { value: new THREE.Color('#39ffb0') }, uAuroraB: { value: new THREE.Color('#9a5cff') },
        uNight: { value: skyT.night }, uAurora: { value: skyT.aurora }, uTime: { value: 0 }
      }
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(650, 32, 20), skyMat);
    this.sky.renderOrder = -10; this.sky.frustumCulled = false;
    this.scene.add(this.sky);
    this.root.userData.extraDispose = [this.sky];

    // ---- lights ----
    const hemi = new THREE.HemisphereLight(skyT.hemiSky, skyT.hemiGround, skyT.hemiIntensity);
    const sun = this.sun = new THREE.DirectionalLight(skyT.sunColor, skyT.sunIntensity);
    sun.castShadow = true;
    const mapSize = this.lowQuality ? 1024 : 2048;
    sun.shadow.mapSize.set(mapSize, mapSize);
    sun.shadow.camera.left = -62; sun.shadow.camera.right = 62; sun.shadow.camera.top = 62; sun.shadow.camera.bottom = -62;
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 320; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.9;
    this.root.add(hemi, sun, sun.target);
    const rim = new THREE.DirectionalLight(skyT.rim, skyT.rimIntensity);
    rim.position.set(-this.sunDir.x * 60, 40, -this.sunDir.z * 60);
    this.root.add(rim);

    this.createGround();
    this.createTowers();
    this.createBackdrop();
    this.createTraffic();
    this.createWeather();
    return this.towers;
  }

  clear() {
    this.effects.reset();
    if (this.sky) { this.scene.remove(this.sky); if (this.sky.geometry) this.sky.geometry.dispose(); if (this.sky.material) this.sky.material.dispose(); this.sky = null; }
    if (this.root) {
      const mats = new Set(), texs = new Set(), geos = new Set();
      this.root.traverse(o => {
        if (o.geometry) geos.add(o.geometry);
        const ms = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
        for (const m of ms) {
          mats.add(m);
          for (const k of ['map', 'emissiveMap', 'alphaMap', 'bumpMap', 'roughnessMap']) if (m[k]) texs.add(m[k]);
        }
      });
      for (const m of mats) m.dispose();
      for (const t of texs) t.dispose();
      for (const g of geos) g.dispose();
      this.scene.remove(this.root);
      this.root = null;
    }
    this.towers = []; this.cars = []; this.beacons = []; this.clouds = null; this.weatherGroup = null; this.snow = null; this.hq = null; this.time = 0;
  }

  createGround() {
    const stage = this.stage, T = stage.sky;
    const gTex = makeNoiseGround(stage); gTex.repeat.set(46, 46); gTex.anisotropy = this.aniso;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(760, 760), new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.94, metalness: 0.02, color: 0xffffff }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.position.y = 0; this.root.add(ground);

    const swTex = makeSidewalkTex(stage); swTex.repeat.set(6, 6); swTex.anisotropy = this.aniso;
    const swMat = new THREE.MeshStandardMaterial({ map: swTex, roughness: 0.9, metalness: 0.02 });
    const curbMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(stage.sidewalkLine).multiplyScalar(0.72), roughness: 0.95 });
    const swGeo = new THREE.BoxGeometry(42, GROUND_Y - 0.02, 42), curbGeo = new THREE.BoxGeometry(43.3, 0.07, 43.3);
    for (const cx of GRID_POS) for (const cz of GRID_POS) {
      const curb = new THREE.Mesh(curbGeo, curbMat); curb.position.set(cx, 0.035, cz); curb.receiveShadow = true; this.root.add(curb);
      const slab = new THREE.Mesh(swGeo, swMat); slab.position.set(cx, GROUND_Y / 2 + 0.01, cz); slab.receiveShadow = true; this.root.add(slab);
    }

    // road dashes (instanced)
    const dashGeo = new THREE.PlaneGeometry(0.28, 2.8); dashGeo.rotateX(-Math.PI / 2);
    const dashMat = new THREE.MeshBasicMaterial({ color: stage.roadLine, transparent: true, opacity: 0.82 });
    const items = [];
    const skipAt = (v) => ROAD_LINES.some(c => Math.abs(v - c) < 6.5);
    for (const c of ROAD_LINES) for (let t = -108; t <= 108; t += 7.2) {
      if (!skipAt(t)) { items.push({ x: c, z: t, ry: 0 }); items.push({ x: t, z: c, ry: Math.PI / 2 }); }
    }
    const dashes = new THREE.InstancedMesh(dashGeo, dashMat, items.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    items.forEach((it, i) => { q.setFromEuler(new THREE.Euler(0, it.ry, 0)); p.set(it.x, 0.035, it.z); m.compose(p, q, s); dashes.setMatrixAt(i, m); });
    dashes.frustumCulled = false; this.root.add(dashes);

    // street furniture: lamps and trees
    const poleGeo = new THREE.CylinderGeometry(0.11, 0.16, 5.8, 6);
    const lampGeo = new THREE.SphereGeometry(0.34, 8, 6);
    const poleMat = new THREE.MeshStandardMaterial({ color: '#2a2c33', roughness: 0.6, metalness: 0.5 });
    const lampMat = new THREE.MeshBasicMaterial({ color: stage.lamp });
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 3.4, 6);
    const crownGeo = new THREE.IcosahedronGeometry(2.1, 1);
    const trunkMat = new THREE.MeshStandardMaterial({ color: stage.trunk, roughness: 0.95 });
    const crownMat = new THREE.MeshStandardMaterial({ color: stage.leaf, roughness: 0.9, flatShading: true });
    const poles = [], lamps = [], trunks = [], crowns = [];
    const rng = mulberry32(stage.seed + 31);
    for (const cx of GRID_POS) for (const cz of GRID_POS) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        poles.push([cx + sx * 19.6, GROUND_Y + 2.9, cz + sz * 19.6]);
        lamps.push([cx + sx * 19.6, GROUND_Y + 5.85, cz + sz * 19.6]);
      }
      // 2 trees per block along the outer strip
      const spots = [[cx - 17.5, cz - 5], [cx + 17.5, cz + 5], [cx - 5, cz + 17.5], [cx + 5, cz - 17.5]];
      for (let k = 0; k < 2; k++) {
        const sp = spots[(k + (rng() < 0.5 ? 1 : 0)) % spots.length];
        const sc = 0.85 + rng() * 0.3;
        trunks.push([sp[0], GROUND_Y + 1.7, sp[1], sc]); crowns.push([sp[0], GROUND_Y + 4.4 * sc, sp[1], sc, rng() * TAU]);
      }
    }
    const iPole = new THREE.InstancedMesh(poleGeo, poleMat, poles.length), iLamp = new THREE.InstancedMesh(lampGeo, lampMat, lamps.length);
    const iTrunk = new THREE.InstancedMesh(trunkGeo, trunkMat, trunks.length), iCrown = new THREE.InstancedMesh(crownGeo, crownMat, crowns.length);
    poles.forEach((v, i) => { m.makeTranslation(v[0], v[1], v[2]); iPole.setMatrixAt(i, m); });
    lamps.forEach((v, i) => { m.makeTranslation(v[0], v[1], v[2]); iLamp.setMatrixAt(i, m); });
    trunks.forEach((v, i) => { q.identity(); s.setScalar(v[3]); p.set(v[0], v[1], v[2]); m.compose(p, q, s); iTrunk.setMatrixAt(i, m); });
    crowns.forEach((v, i) => { q.setFromEuler(new THREE.Euler(0, v[4], 0)); s.set(v[3] * 1.05, v[3] * 1.15, v[3] * 1.05); p.set(v[0], v[1], v[2]); m.compose(p, q, s); iCrown.setMatrixAt(i, m); });
    iPole.castShadow = true; iCrown.castShadow = true; iTrunk.castShadow = true;
    for (const im of [iPole, iLamp, iTrunk, iCrown]) { im.frustumCulled = false; this.root.add(im); }
  }

  createTowers() {
    const stage = this.stage, rng = mulberry32(stage.seed + 5);
    const cells = [];
    for (const gx of GRID_POS) for (const gz of GRID_POS) cells.push({ gx, gz });
    const regular = cells.filter(c => !(c.gx === 0 && c.gz === 0));
    for (let i = regular.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [regular[i], regular[j]] = [regular[j], regular[i]]; }
    const names = [...TOWER_NAMES]; for (let i = names.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [names[i], names[j]] = [names[j], names[i]]; }
    let nameI = 0, id = 0;
    const all = [{ gx: 0, gz: 0, hq: true }, ...regular.map(c => ({ ...c, hq: false }))];
    for (const cell of all) {
      const isHQ = cell.hq;
      const cx = cell.gx, cz = cell.gz;
      const w = isHQ ? 22 : 15.5 + rng() * 3.6, d = isHQ ? 22 : 15.5 + rng() * 3.6;
      const totalH = isHQ ? 78 + stage.index * 8 : 43 + rng() * 22 + stage.index * 2;
      const pal = isHQ ? { ...stage.hq, style: 'glass' } : pick(rng, stage.facades);
      const cols = Math.max(3, Math.round(w / 3.4)), rows = Math.max(3, Math.round((totalH / 4) / 3.0));
      const sideMat = makeFacadeMat(stage, pal, rng, cols, rows, this.aniso, isHQ);
      const roofMat = new THREE.MeshStandardMaterial({ color: '#3d3f49', roughness: 0.9, metalness: 0.2 });
      const group = new THREE.Group(); group.position.set(cx, GROUND_Y, cz); this.root.add(group);
      const tower = {
        id: id++, name: isHQ ? ['Helix HQ', 'Helix Spire', 'Helix Prime'][stage.index] : names[nameI++ % names.length],
        isHQ, x: cx, z: cz, w, d, totalH, maxHp: isHQ ? 440 * stage.hqHp : 236 * stage.towerHp,
        hp: isHQ ? 440 * stage.hqHp : 236 * stage.towerHp, sections: [], activeSections: 4, destroyed: false, shieldUp: false,
        group, topY: GROUND_Y + totalH, sideMat, roofMat, shieldMesh: null, shieldMat: null, shieldHit: 0, rubble: null, hitCount: 0
      };
      const weights = [0.29, 0.26, 0.24, 0.21], shrink = [1, 0.94, 0.88, 0.81];
      let baseY = 0;
      for (let i = 0; i < 4; i++) {
        const sh = totalH * weights[i], sw = w * shrink[i], sd = d * shrink[i];
        const geo = new THREE.BoxGeometry(sw, sh, sd);
        const mesh = new THREE.Mesh(geo, [sideMat, sideMat, roofMat, roofMat, sideMat, sideMat]);
        mesh.position.set(0, baseY + sh / 2, 0);
        mesh.castShadow = true; mesh.receiveShadow = true;
        group.add(mesh);
        tower.sections.push({ mesh, height: sh, baseY, y: baseY + sh / 2, index: i, w: sw, d: sd, active: true });
        baseY += sh;
      }
      const top = tower.sections[3];
      this.addRoofDeco(tower, top, pal, isHQ, rng);
      if (isHQ) {
        tower.shieldUp = true;
        const smat = new THREE.ShaderMaterial({
          vertexShader: SHIELD_VERT, fragmentShader: SHIELD_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
          uniforms: { uTime: { value: 0 }, uHit: { value: 0 }, uA: { value: new THREE.Color(stage.hq.accent) }, uB: { value: new THREE.Color(stage.hq.accent2) } }
        });
        const sh = totalH + 14;
        const smesh = new THREE.Mesh(new THREE.CylinderGeometry(17.5, 17.5, sh, 44, 1, true), smat);
        smesh.position.y = sh / 2; smesh.renderOrder = 8;
        group.add(smesh);
        tower.shieldMesh = smesh; tower.shieldMat = smat;
        this.hq = tower;
      }
      this.towers.push(tower);
    }
  }

  addRoofDeco(tower, topSection, pal, isHQ, rng) {
    const deco = new THREE.Group(); deco.position.y = topSection.height / 2; topSection.mesh.add(deco);
    const dark = new THREE.MeshStandardMaterial({ color: '#2c303c', roughness: 0.65, metalness: 0.45 });
    const metal = new THREE.MeshStandardMaterial({ color: '#5d6577', roughness: 0.45, metalness: 0.6 });
    const red = new THREE.MeshBasicMaterial({ color: '#ff4a3a' });
    const sh = topSection.height, sw = topSection.w, sd = topSection.d;
    const addMast = (x, z, h) => {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.24, h, 6), metal); mast.position.set(x, h / 2, z); mast.castShadow = true; deco.add(mast);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), red); bulb.position.set(x, h + 0.15, z); deco.add(bulb);
      this.beacons.push({ mesh: bulb, phase: rng() * TAU });
      for (let k = 1; k < 3; k++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(2.4 - k * 0.7, 0.1, 0.1), metal); bar.position.set(x, h * (0.45 + k * 0.17), z); deco.add(bar); }
    };
    const addBox = (w, h, d, x, y, z, mat = dark) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.position.set(x, y + h / 2, z); b.castShadow = true; deco.add(b); return b; };
    if (isHQ) {
      addBox(sw * 0.52, 3.2, sd * 0.52, 0, 0, 0, dark);
      addBox(sw * 0.3, 2.2, sd * 0.3, 0, 3.2, 0, metal);
      addMast(0, 0, 26);
      // neon halo ring
      const ringMat = new THREE.MeshBasicMaterial({ color: pal.accent2, toneMapped: false });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(sw * 0.34, 0.22, 6, 40), ringMat);
      ring.rotation.x = Math.PI / 2; ring.position.y = 4.2; deco.add(ring);
      this.beacons.push({ mesh: ring, phase: 0, ring: true });
      const signTex = makeSignTexture('HELIX', pal.accent2, pal.accent);
      const signMat = new THREE.MeshBasicMaterial({ map: signTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
      for (let k = 0; k < 4; k++) {
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(sw * 0.68, sw * 0.17), signMat);
        sign.position.set(Math.sin((k * Math.PI) / 2) * (sw * 0.27), 2.4, Math.cos((k * Math.PI) / 2) * (sd * 0.27));
        sign.rotation.y = (k * Math.PI) / 2; deco.add(sign);
      }
      return;
    }
    const kind = ['helipad', 'water', 'office'][Math.floor(rng() * 3)];
    if (kind === 'helipad') {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 0.22, 24), new THREE.MeshStandardMaterial({ color: '#343845', roughness: 0.8 }));
      pad.position.y = 0.11; deco.add(pad);
      const hMat = new THREE.MeshBasicMaterial({ color: '#f2c14e' });
      const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.06, 2.6), hMat); bar1.position.set(-0.8, 0.25, 0); deco.add(bar1);
      const bar2 = bar1.clone(); bar2.position.x = 0.8; deco.add(bar2);
      const bar3 = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.06, 0.35), hMat); bar3.position.set(0, 0.25, 0); deco.add(bar3);
      addMast(sw * 0.3, -sd * 0.3, 6 + rng() * 5);
    } else if (kind === 'water') {
      addBox(sw * 0.3, 2.1, sd * 0.3, sw * 0.2, 0, -sd * 0.15);
      const tank = new THREE.Group(); tank.position.set(-sw * 0.12, 0, sd * 0.1);
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.4, 12), new THREE.MeshStandardMaterial({ color: '#6c5644', roughness: 0.9 })); drum.position.y = 3.3; drum.castShadow = true; tank.add(drum);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.65, 1.1, 12), dark); cone.position.y = 5.05; cone.castShadow = true; tank.add(cone);
      for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.2, 5), metal); leg.position.set(lx, 1.1, lz); tank.add(leg); }
      deco.add(tank);
      addMast(-sw * 0.3, -sd * 0.3, 5 + rng() * 4);
    } else {
      addBox(sw * 0.34, 2.4 + rng() * 1.2, sd * 0.34, sw * 0.16, 0, -sd * 0.12);
      addBox(sw * 0.18, 1.2, sd * 0.18, -sw * 0.24, 0, sd * 0.2, metal);
      addMast(-sw * 0.28, -sd * 0.28, 7 + rng() * 6);
    }
  }

  createBackdrop() {
    const stage = this.stage, rng = mulberry32(stage.seed + 99);
    // few shared facade materials
    const mats = stage.facades.map((pal) => {
      const { map, em } = paintFacade(pal, rng, pal.style, false);
      for (const t of [map, em]) { t.repeat.set(1.3, 2.4); t.anisotropy = Math.min(4, this.aniso); }
      return new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: stage.emissive, roughness: 0.7, metalness: 0.2 });
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: stage.roof, roughness: 0.9 });
    const group = new THREE.Group(); this.root.add(group);
    const count = 34;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + (rng() - 0.5) * 0.09;
      const r = 158 + rng() * 68;
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (Math.abs(x) < 46 && z > 95) continue;
      const w = 17 + rng() * 19, d = 17 + rng() * 19;
      const h = 42 + rng() * 82 + (rng() < 0.18 ? 38 : 0);
      const mat = mats[Math.floor(rng() * mats.length)];
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [mat, mat, roofMat, roofMat, mat, mat]);
      b.position.set(x, h / 2, z); b.rotation.y = (rng() - 0.5) * 0.3; group.add(b);
      if (rng() < 0.45) {
        const mh = 10 + rng() * 12;
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.26, mh, 5), roofMat); mast.position.set(x, h + mh / 2, z); group.add(mast);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 5), new THREE.MeshBasicMaterial({ color: '#ff4a3a' })); bulb.position.set(x, h + mh, z); group.add(bulb);
        this.beacons.push({ mesh: bulb, phase: rng() * TAU });
      }
    }
    // puffy low-poly clouds
    const cloudMat = new THREE.MeshBasicMaterial({ color: stage.sky.cloud, transparent: true, opacity: stage.sky.cloudOpacity, fog: false, depthWrite: false });
    const cloudGroup = new THREE.Group();
    for (let i = 0; i < 11; i++) {
      const a = rng() * TAU, r = 180 + rng() * 150, y = 95 + rng() * 55;
      const cl = new THREE.Group(); cl.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
      const n = 3 + Math.floor(rng() * 3);
      for (let k = 0; k < n; k++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), cloudMat);
        m.position.set((k - n / 2) * 14 + rng() * 8, rng() * 5, rng() * 9);
        m.scale.set(15 + rng() * 16, 4 + rng() * 4, 10 + rng() * 9);
        cl.add(m);
      }
      cl.rotation.y = rng() * TAU; cloudGroup.add(cl);
    }
    this.root.add(cloudGroup); this.cloudGroup = cloudGroup;
  }

  createTraffic() {
    const stage = this.stage;
    const bodyMats = CAR_COLORS.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.35 }));
    const darkMat = new THREE.MeshStandardMaterial({ color: '#1c1d22', roughness: 0.8 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#16283a', roughness: 0.2, metalness: 0.6 });
    const headMat = new THREE.MeshBasicMaterial({ color: '#fff2c4' }), tailMat = new THREE.MeshBasicMaterial({ color: '#ff3b2e' });
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 10); wheelGeo.rotateZ(Math.PI / 2);
    const lanes = [];
    for (const c of [-31, 31, -93, 93]) {
      lanes.push({ axis: 'z', c, dir: c < 0 ? 1 : -1 });
      lanes.push({ axis: 'x', c, dir: c < 0 ? -1 : 1 });
    }
    const rng = mulberry32(stage.seed + 77);
    let n = 0;
    for (const lane of lanes) {
      for (let k = 0; k < 2; k++) {
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.72, 4.15), bodyMats[n % bodyMats.length]); body.position.y = 0.76; body.castShadow = true; g.add(body);
        const hood = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.26, 1.05), bodyMats[n % bodyMats.length]); hood.position.set(0, 1.18, 1.35); g.add(hood);
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.62, 2.0), glassMat); cabin.position.set(0, 1.42, -0.22); cabin.castShadow = true; g.add(cabin);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 1.55), bodyMats[n % bodyMats.length]); roof.position.set(0, 1.78, -0.22); g.add(roof);
        for (const wx of [-1.02, 1.02]) for (const wz of [-1.28, 1.28]) { const wh = new THREE.Mesh(wheelGeo, darkMat); wh.position.set(wx, 0.38, wz); g.add(wh); }
        for (const hx of [-0.62, 0.62]) {
          const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.06), headMat); hl.position.set(hx, 0.8, 2.09); g.add(hl);
          const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.06), tailMat); tl.position.set(hx, 0.8, -2.09); g.add(tl);
        }
        g.rotation.y = lane.axis === 'z' ? (lane.dir > 0 ? 0 : Math.PI) : (lane.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
        g.position.y = GROUND_Y + 0.01;
        this.root.add(g);
        const speed = 7.5 + rng() * 4.2;
        const pos = lane.dir > 0 ? -100 + k * 96 + rng() * 25 : 100 - k * 96 - rng() * 25;
        const car = { group: g, axis: lane.axis, lane: lane.c, dir: lane.dir, pos, speed, active: true, respawn: 0, halfLen: 2.1 };
        this.placeCar(car); this.cars.push(car); n++;
      }
    }
    this.carWheel = wheelGeo;
  }

  placeCar(car) {
    const g = car.group;
    if (car.axis === 'z') g.position.set(car.lane + (car.dir > 0 ? -2.8 : 2.8), GROUND_Y + 0.01, car.pos);
    else g.position.set(car.pos, GROUND_Y + 0.01, car.lane + (car.dir > 0 ? 2.8 : -2.8));
  }

  createWeather() {
    const stage = this.stage, kind = stage.weather;
    const count = kind === 'snow' ? (this.lowQuality ? 360 : 620) : (this.lowQuality ? 160 : 260);
    const rng = mulberry32(stage.seed + 44);
    const pos = new Float32Array(count * 3), vel = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rng() - 0.5) * 120; pos[i * 3 + 1] = rng() * 52; pos[i * 3 + 2] = (rng() - 0.5) * 120;
      vel[i * 4] = (rng() - 0.5) * (kind === 'snow' ? 2.2 : 0.8);
      vel[i * 4 + 1] = kind === 'snow' ? -(3.2 + rng() * 3.2) : (0.35 + rng() * 0.9);
      vel[i * 4 + 2] = (rng() - 0.5) * (kind === 'snow' ? 2.2 : 0.8);
      vel[i * 4 + 3] = rng() * TAU;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: stage.particles, size: kind === 'snow' ? 0.4 : 0.3, transparent: true, opacity: kind === 'embers' ? 0.85 : kind === 'snow' ? 0.9 : 0.55,
      depthWrite: false, sizeAttenuation: true, blending: kind === 'embers' ? THREE.AdditiveBlending : THREE.NormalBlending, map: makeRingTexture()
    });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
    const grp = new THREE.Group(); grp.add(pts); this.root.add(grp);
    this.weatherGroup = grp; this.snow = pts; this.snowVel = vel; this.weatherKind = kind; this.weatherCount = count;
  }

  updateWeather(dt, time, player) {
    if (!this.snow) return;
    const pos = this.snow.geometry.attributes.position.array, vel = this.snowVel, n = this.weatherCount, k = this.weatherKind;
    this.weatherGroup.position.set(player.x, 0, player.z);
    for (let i = 0; i < n; i++) {
      let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      const ph = vel[i * 4 + 3];
      x += (vel[i * 4] + Math.sin(time * 0.7 + ph) * (k === 'snow' ? 1.3 : 0.4)) * dt;
      y += vel[i * 4 + 1] * dt;
      z += (vel[i * 4 + 2] + Math.cos(time * 0.6 + ph) * (k === 'snow' ? 1.1 : 0.4)) * dt;
      if (y < 0.3) { y = 48 + Math.random() * 6; x = (Math.random() - 0.5) * 120; z = (Math.random() - 0.5) * 120; }
      if (y > 54) { y = 0.5; }
      if (x > 60) x -= 120; else if (x < -60) x += 120;
      if (z > 60) z -= 120; else if (z < -60) z += 120;
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    }
    this.snow.geometry.attributes.position.needsUpdate = true;
  }

  update(dt, time, player, camera) {
    this.time = time;
    if (!this.root) return;
    if (this.sky) { this.sky.position.copy(camera.position); this.sky.material.uniforms.uTime.value = time; }
    if (this.cloudGroup) this.cloudGroup.rotation.y += dt * 0.0025;
    const px = player ? player.position.x : 0, pz = player ? player.position.z : 0, py = player ? player.position.y : 0;
    if (this.sun) {
      this.sun.target.position.set(px, 0, pz);
      this.sun.position.set(px + this.sunDir.x * 130, Math.max(25, this.sunDir.y * 130), pz + this.sunDir.z * 130);
      this.sun.target.updateMatrixWorld();
    }
    for (const b of this.beacons) {
      const s = 0.65 + 0.55 * (0.5 + 0.5 * Math.sin(time * 3.2 + b.phase));
      b.mesh.scale.setScalar(b.ring ? 1 + 0.025 * Math.sin(time * 2 + b.phase) : s);
    }
    if (this.hq && this.hq.shieldMat) {
      this.hq.shieldHit = Math.max(0, this.hq.shieldHit - dt * 2.6);
      this.hq.shieldMat.uniforms.uTime.value = time;
      this.hq.shieldMat.uniforms.uHit.value = this.hq.shieldHit;
    }
    // traffic
    for (const car of this.cars) {
      if (!car.active) {
        car.respawn -= dt;
        if (car.respawn <= 0) {
          car.active = true; car.group.visible = true;
          car.pos = car.dir > 0 ? -102 : 102;
          this.placeCar(car);
        }
        continue;
      }
      car.pos += car.dir * car.speed * dt;
      if (car.pos > 106) car.pos = -106; else if (car.pos < -106) car.pos = 106;
      this.placeCar(car);
      if (player && player.mode !== 'climb' && player.position.y < 5.5) {
        const dx = car.group.position.x - player.position.x, dz = car.group.position.z - player.position.z;
        if (dx * dx + dz * dz < 4.4 * 4.4) {
          car.active = false; car.respawn = 6.5; car.group.visible = false;
          if (this.hooks.onCarSmash) this.hooks.onCarSmash(car.group.position.clone(), car);
        }
      }
    }
    this.updateWeather(dt, time, player || { x: 0, z: 0 });
  }

  // ---------- queries ----------
  nearestTower(px, pz, maxDist = 999, opts = {}) {
    let best = null, bd = maxDist;
    for (const t of this.towers) {
      if (t.destroyed) continue;
      if (opts.vulnerableOnly && t.shieldUp) continue;
      if (opts.notHQ && t.isHQ) continue;
      const d = distToTower(t, px, pz);
      if (d < bd) { bd = d; best = t; }
    }
    return best ? { tower: best, dist: bd } : null;
  }

  remainingTowers() { return this.towers.filter(t => !t.isHQ && !t.destroyed).length; }
  destroyedTowers() { return this.towers.filter(t => !t.isHQ && t.destroyed).length; }
  totalRegular() { return this.towers.filter(t => !t.isHQ).length; }

  exposeHQ() {
    const hq = this.hq;
    if (!hq || !hq.shieldUp) return;
    hq.shieldUp = false;
    hq.shieldHit = 0;
    if (hq.shieldMesh) {
      hq.group.remove(hq.shieldMesh);
      hq.shieldMesh.geometry.dispose(); hq.shieldMat.dispose();
      hq.shieldMesh = null; hq.shieldMat = null;
    }
    const pos = new THREE.Vector3(hq.x, GROUND_Y + 6, hq.z);
    this.effects.ring(pos, 30, 0xff5ad8, 1.0).mesh.position.y = GROUND_Y + 0.4;
    this.effects.sparks(new THREE.Vector3(hq.x, 16, hq.z), 46, 0x7fe9ff, { speed: 30, size: [0.5, 1.4], life: [0.5, 1.1] });
    this.effects.dust(new THREE.Vector3(hq.x, 4, hq.z), 18, 0xe8d9ee, { radius: 16, size: [7, 15], alpha: 0.4, speed: 8 });
    if (this.hooks.onShieldDown) this.hooks.onShieldDown(pos, hq);
  }

  shieldHit(hq, hitPoint, dir) {
    hq.shieldHit = 1;
    this.effects.sparks(hitPoint, 16, 0x6fe8ff, { speed: 17, size: [0.45, 1.2], dir: { x: -dir.x * 4, z: -dir.z * 4 } });
    this.effects.ring(new THREE.Vector3(hitPoint.x, hitPoint.y, hitPoint.z).setY(0.4), 8, 0xff5ad8, 0.4);
    if (this.hooks.onShieldHit) this.hooks.onShieldHit(hq, hitPoint);
  }

  damageTower(tower, amount, hitPoint, dir) {
    if (!tower || tower.destroyed) return null;
    if (tower.shieldUp) { this.shieldHit(tower, hitPoint, dir); return { blocked: true, events: [] }; }
    tower.hp -= amount; tower.hitCount++;
    const events = [];
    const ratio = Math.max(0, tower.hp) / tower.maxHp;
    const should = tower.hp <= 0 ? 0 : Math.max(1, Math.ceil(ratio * 4 - 1e-5));
    while (tower.activeSections > should) this.shearTop(tower, hitPoint, dir, events);
    return { blocked: false, events, hp: Math.max(0, tower.hp) };
  }

  shearTop(tower, hitPoint, dir, events) {
    const idx = tower.sections.length - 1;
    const sec = tower.sections.pop();
    sec.active = false;
    tower.activeSections = tower.sections.length;
    tower.topY = tower.activeSections ? GROUND_Y + tower.sections[tower.activeSections - 1].baseY + tower.sections[tower.activeSections - 1].height : GROUND_Y;
    const final = tower.activeSections === 0;
    const center = new THREE.Vector3(tower.x, GROUND_Y + sec.y, tower.z);
    const dx = dir?.x ?? 0, dz = dir?.z ?? 0;
    const size = Math.max(sec.w, sec.d);
    // dust along the torn seam
    this.effects.dust(center, final ? 16 : 10, 0xd8c7b1, { radius: size * 0.55, size: [5, 13], alpha: final ? 0.5 : 0.42, speed: 4.5, up: 2.2, life: [1.1, 2.4], grow: 2.6 });
    this.effects.debrisBurst(center, final ? 22 : 12, [0x9d9188, 0x7a7068, 0xbfb2a2], { power: 13, up: 8, size: [0.4, 1.5], spread: size * 0.6, dir: { x: dx * 5, z: dz * 5 } });
    if (hitPoint) { this.effects.dust(hitPoint, 6, 0xcdbba5, { radius: 2, size: [4, 8], alpha: 0.45, speed: 3 }); }
    const vel = new THREE.Vector3(dx * (final ? 5 : 7) + (Math.random() - 0.5) * 4, final ? 4 : 2.4, dz * (final ? 5 : 7) + (Math.random() - 0.5) * 4);
    const ang = new THREE.Vector3((Math.random() - 0.5) * (final ? 1.9 : 1.2), (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * (final ? 1.9 : 1.2));
    this.effects.detachMesh(sec.mesh, vel, ang, { size, life: final ? 2.4 : 4.0 });
    if (final) {
      tower.destroyed = true;
      const pp = new THREE.Vector3(tower.x, GROUND_Y + 2, tower.z);
      this.effects.dust(pp, 26, 0xd2c0aa, { radius: size * 1.05, size: [8, 18], alpha: 0.5, speed: 9, up: 3.2, life: [1.4, 2.8], grow: 3.0 });
      this.effects.ring(pp, size * 2.4, 0xffe0ae, 0.9).mesh.position.y = GROUND_Y + 0.3;
      this.addRubble(tower, sec.w, sec.d);
    }
    events.push({ type: final ? 'collapse' : 'shear', tower, pos: center.clone(), final, section: sec });
  }

  addRubble(tower, w, d) {
    const rng = mulberry32(tower.id * 733 + this.stage.seed);
    const g = new THREE.Group(); g.position.set(tower.x, GROUND_Y, tower.z);
    const mats = [new THREE.MeshStandardMaterial({ color: '#8e857b', roughness: 0.95 }), new THREE.MeshStandardMaterial({ color: '#6c645c', roughness: 0.95, flatShading: true }), new THREE.MeshStandardMaterial({ color: '#b3a595', roughness: 0.95, flatShading: true })];
    for (let i = 0; i < 12; i++) {
      const geo = i % 3 === 0 ? new THREE.DodecahedronGeometry(1, 0) : new THREE.BoxGeometry(1, 1, 1);
      const mesh = new THREE.Mesh(geo, mats[i % 3]);
      const a = rng() * TAU, r = rng() * Math.min(w, d) * 0.52;
      const sc = 1.2 + rng() * 2.6;
      mesh.scale.set(sc * (0.7 + rng() * 0.6), sc * (0.45 + rng() * 0.45), sc * (0.7 + rng() * 0.6));
      mesh.position.set(Math.cos(a) * r, mesh.scale.y * 0.55, Math.sin(a) * r);
      mesh.rotation.set(rng() * 0.6, rng() * TAU, rng() * 0.6);
      mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh);
    }
    this.root.add(g); tower.rubble = g;
  }

  // keep the camera out of standing towers
  cameraClamp(target, desired, out) {
    let minT = 1;
    const x0 = target.x, y0 = target.y, z0 = target.z;
    const dx = desired.x - x0, dy = desired.y - y0, dz = desired.z - z0;
    for (const t of this.towers) {
      if (t.destroyed) continue;
      const e = 1.4;
      const minX = t.x - t.w / 2 - e, maxX = t.x + t.w / 2 + e, minZ = t.z - t.d / 2 - e, maxZ = t.z + t.d / 2 + e;
      const minY = 0, maxY = t.topY + e;
      let tmin = 0, tmax = 1, ok = true;
      for (let ax = 0; ax < 3; ax++) {
        const o = ax === 0 ? x0 : ax === 1 ? y0 : z0, dd = ax === 0 ? dx : ax === 1 ? dy : dz;
        const lo = ax === 0 ? minX : ax === 1 ? minY : minZ, hi = ax === 0 ? maxX : ax === 1 ? maxY : maxZ;
        if (Math.abs(dd) < 1e-6) { if (o < lo || o > hi) { ok = false; break; } }
        else {
          let t1 = (lo - o) / dd, t2 = (hi - o) / dd; if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; }
          tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
          if (tmin > tmax) { ok = false; break; }
        }
      }
      if (ok && tmin > 0.001 && tmin < minT) minT = tmin;
    }
    if (minT < 1) out.copy(target).lerp(desired, Math.max(0.1, minT - 0.035));
    else out.copy(desired);
    return out;
  }
}
