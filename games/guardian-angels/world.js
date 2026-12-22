// GUARDIAN ANGEL — procedural 3D rescue worlds (Three.js r160).
import * as THREE from './lib/three.module.js';
import { STRIKE_DEFS, ZONE_DEFS } from './data.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function makeRng(seed) {
  let a = seed >>> 0;
  const r = function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (lo, hi) => lo + (hi - lo) * r();
  r.int = (lo, hi) => Math.floor(r.range(lo, hi + 1));
  r.pick = arr => arr[Math.floor(r() * arr.length)];
  r.sign = () => (r() < 0.5 ? -1 : 1);
  return r;
}

let _glowTex = null;
function getGlowTex() {
  if (_glowTex) return _glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,.85)');
  g.addColorStop(0.55, 'rgba(255,255,255,.32)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  _glowTex = new THREE.CanvasTexture(c);
  _glowTex.colorSpace = THREE.SRGBColorSpace;
  return _glowTex;
}

function makeDetailTexture(rng) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#eeeeee'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1700; i++) {
    const px = rng() * 256, py = rng() * 256, r = rng.range(0.6, 2.8);
    const dark = rng() < 0.7;
    x.fillStyle = dark ? `rgba(20,20,24,${rng.range(0.03, 0.13).toFixed(3)})` : `rgba(255,255,255,${rng.range(0.04, 0.15).toFixed(3)})`;
    x.beginPath(); x.ellipse(px, py, r * rng.range(0.7, 1.5), r, rng() * 3.14, 0, 6.283); x.fill();
  }
  x.strokeStyle = 'rgba(20,20,25,.09)'; x.lineWidth = 1;
  for (let i = 0; i < 26; i++) {
    let px = rng() * 256, py = rng() * 256;
    x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 5; k++) { px += rng.range(-16, 16); py += rng.range(4, 20); x.lineTo(px, py); }
    x.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(26, 26);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

function std(color, o = {}) {
  return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.78, metalness: 0.08 }, o));
}
function glowMat(color, opacity = 1, additive = true) {
  return new THREE.MeshBasicMaterial({
    color, transparent: opacity < 1 || additive, opacity, depthWrite: false, side: THREE.DoubleSide,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: !additive
  });
}
function radialTexture(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  if (kind === 'ring') {
    x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.arc(32, 32, 24, 0, 6.283); x.stroke();
    x.globalAlpha = 0.5; x.lineWidth = 2; x.beginPath(); x.arc(32, 32, 17, 0, 6.283); x.stroke();
  } else {
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.55, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class World {
  constructor(cfg, renderer, scene, camera, opts = {}) {
    this.cfg = cfg; this.renderer = renderer; this.scene = scene; this.camera = camera;
    this.quality = opts.quality || 'medium';
    this.shadows = this.quality !== 'saver';
    this.qMul = this.quality === 'high' ? 1 : this.quality === 'medium' ? 0.82 : 0.5;
    this.rng = makeRng(cfg.terrain.seed * 7919 + 101);
    this.bounds = cfg.terrain.bounds;
    this.waterY = cfg.theme.water != null ? (cfg.terrain.waterY != null ? cfg.terrain.waterY : 0) : null;
    this._towing = false; this._carryOn = false;
    this.colliders = []; this.strikes = []; this.effects = []; this.zones = [];
    this.time = 0; this.flash = 0; this.lzActive = false; this.strikeCount = 0;
    this.onStrikeDetonate = null;
    this.glowTex = getGlowTex();
    this.ownedTextures = [];
    this._v = new THREE.Vector3(); this._v2 = new THREE.Vector3();
    this.buildLights();
    this.buildSky();
    this.buildTerrain();
    if (cfg.theme.water != null) this.buildWater();
    this.floodY = null; this.fireFrontZ = null; this.buriedMounds = [];
    this.buildBackdrop();
    this.buildScatter();
    this.buildSetPiece();
    this.buildLz();
    this.buildZones();
    this.buildFlood();
    this.buildFireFront();
    this.buildParticles();
    this.buildRig();
    this.buildSurvivors();
    this.buildForces();
  }

  /* ---------------- terrain ---------------- */
  terrainY(x, z) {
    const t = this.cfg.terrain, s = t.seed * 0.731;
    const n = Math.sin(x * 0.085 + s) * Math.cos(z * 0.07 + s * 0.7)
      + 0.55 * Math.sin((x + z) * 0.13 + s * 1.3)
      + 0.35 * Math.cos((x - z) * 0.17 + s * 2.1);
    if (t.coast) {
      const r = Math.hypot(x, z);
      const k = smooth(21, 38, r);
      return t.base - k * 3.05 + t.amp * n * 0.5 * (1 - k * 0.45);
    }
    return t.base + t.sx * x + t.sz * z + t.amp * n * 0.58;
  }

  /* ---------------- lights ---------------- */
  buildLights() {
    const t = this.cfg.theme;
    this.hemi = new THREE.HemisphereLight(t.hemiSky, t.hemiGround, t.hemiI);
    this.scene.add(this.hemi);
    this.amb = new THREE.AmbientLight(t.ambient, t.ambientI);
    this.scene.add(this.amb);
    const sd = new THREE.Vector3(t.sunDir[0], t.sunDir[1], t.sunDir[2]).normalize();
    this.sunDirV = sd.clone();
    const sun = this.sun = new THREE.DirectionalLight(t.dir, t.dirI);
    sun.position.copy(sd).multiplyScalar(80);
    sun.target.position.set(0, 0, 0);
    this.scene.add(sun.target);
    sun.castShadow = this.shadows;
    if (this.shadows) {
      const size = this.quality === 'high' ? 2048 : 1024;
      sun.shadow.mapSize.set(size, size);
      const c = sun.shadow.camera;
      c.left = -48; c.right = 48; c.top = 48; c.bottom = -48; c.near = 5; c.far = 180;
      sun.shadow.bias = -0.00035; sun.shadow.normalBias = 0.045; sun.shadow.radius = 2.2;
    }
    this.scene.add(sun);
    const fl = this.flashlight = new THREE.SpotLight(0xfff0d8, t.lamp || 45, 58, 0.58, 0.72, 1.3);
    fl.position.set(0.14, -0.1, 0.12);
    fl.target.position.set(0, -0.05, -6);
    this.camera.add(fl); this.camera.add(fl.target);
    this.scene.add(this.camera);
  }

  /* ---------------- sky ---------------- */
  buildSky() {
    const t = this.cfg.theme;
    const uniforms = {
      topColor: { value: new THREE.Color(t.skyTop) }, horizonColor: { value: new THREE.Color(t.skyHorizon) },
      bottomColor: { value: new THREE.Color(t.skyBottom) }, sunColor: { value: new THREE.Color(t.sun) },
      sunDir: { value: this.sunDirV.clone() }, sunGlow: { value: t.sunGlow }, starAmt: { value: t.stars },
      cloudAmt: { value: t.cloud }, uTime: { value: 0 }, uFlash: { value: 0 }
    };
    const mat = new THREE.ShaderMaterial({
      uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform vec3 topColor, horizonColor, bottomColor, sunColor, sunDir;
        uniform float sunGlow, starAmt, cloudAmt, uTime, uFlash;
        varying vec3 vDir;
        float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y); }
        float fbm(vec2 p){ float v = 0.0, a = 0.5; for(int i = 0; i < 4; i++){ v += a * vnoise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return v; }
        void main(){
          vec3 d = normalize(vDir);
          float h = d.y;
          vec3 col = mix(horizonColor, topColor, smoothstep(0.0, 0.62, h));
          col = mix(col, bottomColor, smoothstep(0.0, -0.32, h));
          vec3 sd = normalize(sunDir);
          float sdot = max(dot(d, sd), 0.0);
          vec2 uv = d.xz / max(0.07, d.y + 0.24) * 0.7 + vec2(uTime * 0.005, uTime * 0.002);
          float c = fbm(uv * 1.35);
          float band = smoothstep(-0.02, 0.14, h) * (1.0 - smoothstep(0.5, 0.95, h));
          float cl = smoothstep(0.45, 0.82, c) * cloudAmt * band;
          vec3 cloudCol = mix(horizonColor * 0.48, topColor * 1.35 + horizonColor * 0.38, smoothstep(0.0, 0.55, h));
          cloudCol = mix(cloudCol, sunColor, pow(sdot, 5.0) * 0.55);
          col = mix(col, cloudCol, cl * 0.72);
          float halo = pow(sdot, 26.0) * sunGlow * 0.55 + pow(sdot, 320.0) * sunGlow * 0.9;
          col += sunColor * halo * (1.0 - cl * 0.45);
          float disc = smoothstep(0.99915, 0.99972, sdot);
          col += sunColor * disc * 1.7 * (1.0 - cl * 0.4);
          vec2 sp = vec2(atan(d.z, d.x) * 1.6, asin(clamp(d.y, -1.0, 1.0)) * 4.0) * 21.0;
          vec2 cell = floor(sp); float rnd = hash21(cell); vec2 f = fract(sp) - 0.5;
          vec2 jitter = vec2(hash21(cell + 7.1), hash21(cell + 3.3)) - 0.5;
          float star = step(0.984, rnd) * smoothstep(0.3, 0.03, length(f + jitter * 0.55));
          star *= 0.62 + 0.38 * sin(uTime * 1.4 + rnd * 40.0);
          col += vec3(0.86, 0.92, 1.0) * star * starAmt * smoothstep(0.02, 0.32, h) * (1.0 - cl * 0.85);
          col += vec3(0.72, 0.82, 1.0) * uFlash * (0.28 + 0.55 * cl + 0.18 * (1.0 - abs(h)));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(430, 32, 20), mat);
    this.sky.renderOrder = -10; this.sky.frustumCulled = false;
    this.scene.add(this.sky);
  }

  /* ---------------- terrain mesh ---------------- */
  buildTerrain() {
    const t = this.cfg.theme, tr = this.cfg.terrain;
    const seg = this.quality === 'high' ? 108 : this.quality === 'medium' ? 86 : 62;
    const geo = new THREE.PlaneGeometry(176, 176, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cA = new THREE.Color(t.ground[0]), cB = new THREE.Color(t.ground[1]), cC = new THREE.Color(t.ground[2]);
    const col = new THREE.Color(); const s = tr.seed * 0.37;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const y = this.terrainY(x, z);
      pos.setY(i, y);
      const v = clamp(0.5 + 0.28 * Math.sin(x * 0.21 + s) * Math.cos(z * 0.18 + s * 0.6) + 0.22 * Math.sin((x - z) * 0.11 + s * 2.0) + (y - tr.base) * 0.18, 0, 1);
      col.copy(cA).lerp(cB, smooth(0.0, 0.5, v)).lerp(cC, smooth(0.5, 1.0, v) * 0.85);
      colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const tex = makeDetailTexture(this.rng); this.ownedTextures.push(tex);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: tex, roughness: 0.97, metalness: 0.0 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = this.shadows;
    this.scene.add(mesh);
    this.ground = mesh;
  }

  /* ---------------- ocean ---------------- */
  buildWater() {
    const t = this.cfg.theme;
    const geo = new THREE.PlaneGeometry(300, 300, 72, 72);
    const uniforms = {
      uTime: { value: 0 }, uColor: { value: new THREE.Color(t.water) }, uFoam: { value: new THREE.Color(0xd7e7ea) },
      uFog: { value: new THREE.Color(t.fog) }, uFogDensity: { value: t.fogDensity }, uCam: { value: new THREE.Vector3() }
    };
    const mat = new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
      vertexShader: `
        uniform float uTime; varying vec3 vW; varying float vH;
        void main(){
          vec3 p = position;
          float w = sin(p.x * 0.24 + uTime * 1.05) * 0.16 + sin(p.y * 0.31 - uTime * 0.85) * 0.13 + sin((p.x + p.y) * 0.14 + uTime * 0.55) * 0.11;
          p.z += w; vH = w;
          vec4 wp = modelMatrix * vec4(p, 1.0); vW = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `
        uniform float uTime, uFogDensity; uniform vec3 uColor, uFoam, uFog, uCam; varying vec3 vW; varying float vH;
        void main(){
          float ripple = sin(vW.x * 0.9 + uTime * 0.9) * sin(vW.z * 0.8 - uTime * 0.7);
          float foam = smoothstep(0.6, 0.95, vH * 2.7 + ripple * 0.35 + 0.2);
          vec3 col = mix(uColor * 0.72, uColor * 1.5 + vec3(0.02, 0.05, 0.055), smoothstep(-0.18, 0.2, vH));
          col = mix(col, uFoam, foam * 0.5);
          col += vec3(0.16, 0.22, 0.24) * pow(max(0.0, ripple * 0.5 + 0.5), 14.0) * 0.34;
          float d = length(vW - uCam); float fogF = 1.0 - exp(-uFogDensity * uFogDensity * d * d);
          col = mix(col, uFog, clamp(fogF * 1.04, 0.0, 1.0));
          gl_FragColor = vec4(col, 0.975);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    this.water = new THREE.Mesh(geo, mat);
    this.water.rotation.x = -Math.PI / 2;
    this.water.position.y = this.cfg.terrain.waterY != null ? this.cfg.terrain.waterY : 0;
    this.water.renderOrder = 1;
    this.scene.add(this.water);
  }

  addShadow(mesh, cast = true, receive = false) {
    mesh.castShadow = cast && this.shadows; mesh.receiveShadow = receive && this.shadows; return mesh;
  }
  addCollider(x, z, r) { this.colliders.push({ x, z, r }); }
  addLocalCollider(px, pz, rot, lx, lz, r) {
    const c = Math.cos(rot), s = Math.sin(rot);
    this.addCollider(px + lx * c + lz * s, pz - lx * s + lz * c, r);
  }

  /* ---------------- distant backdrop ---------------- */
  buildBackdrop() {
    const t = this.cfg.theme, mode = t.backdrop;
    const rr = makeRng(this.cfg.terrain.seed * 31 + 7);
    const fogC = new THREE.Color(t.fog);
    const group = new THREE.Group(); this.backdrop = group; this.scene.add(group);
    const N = this.quality === 'saver' ? 8 : 13;
    const rock = new THREE.Color(t.rock2).lerp(fogC, 0.52);
    const farCol = new THREE.Color(t.rock).lerp(fogC, 0.66);
    if (mode === 'mesa') {
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2 + rr.range(-0.2, 0.2), d = rr.range(88, 132);
        const h = rr.range(20, 46), top = rr.range(8, 17), bot = rr.range(16, 28);
        const m = new THREE.Mesh(new THREE.CylinderGeometry(top, bot, h, rr.int(5, 7), 2), new THREE.MeshStandardMaterial({ color: i % 2 ? rock : farCol, roughness: 1, flatShading: true }));
        m.position.set(Math.cos(a) * d, h / 2 - 8, Math.sin(a) * d); m.rotation.y = rr() * 3; group.add(m);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(top * 0.45, top * 0.62, 4 + rr() * 4, 6), new THREE.MeshStandardMaterial({ color: farCol, roughness: 1, flatShading: true }));
        cap.position.set(m.position.x, h - 6 + 1.5, m.position.z); cap.rotation.y = rr() * 3; group.add(cap);
      }
    } else if (mode === 'alpine' || mode === 'ridge') {
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2 + rr.range(-0.2, 0.2), d = rr.range(92, 140);
        const h = rr.range(46, 98), r = rr.range(26, 44);
        const mat = new THREE.MeshStandardMaterial({ color: i % 2 ? rock : farCol, roughness: 1, flatShading: true });
        const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, rr.int(5, 7), 2), mat);
        m.position.set(Math.cos(a) * d, h / 2 - 12, Math.sin(a) * d); m.rotation.y = rr() * 3; group.add(m);
        if (t.snowcap) {
          const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.4, h * 0.42, 6, 1), new THREE.MeshStandardMaterial({ color: 0xe8f1f8, roughness: 0.9, flatShading: true }));
          cap.position.set(m.position.x, h - 12 - h * 0.42 * 0.5 + h * 0.42 + 0.5, m.position.z); cap.rotation.y = rr() * 3; group.add(cap);
        }
      }
    } else if (mode === 'coast') {
      for (let i = 0; i < N + 2; i++) {
        const a = rr() * Math.PI * 2, d = rr.range(42, 74);
        const h = rr.range(9, 24), r = rr.range(4, 9.5);
        const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, rr.int(5, 7), 2), new THREE.MeshStandardMaterial({ color: i % 2 ? rock : farCol, roughness: 1, flatShading: true }));
        m.position.set(Math.cos(a) * d, h / 2 - 1.8, Math.sin(a) * d); m.rotation.y = rr() * 3; group.add(m);
      }
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2 + rr.range(-0.2, 0.2), d = rr.range(118, 160), h = rr.range(24, 52), r = rr.range(34, 58);
        const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6, 1), new THREE.MeshStandardMaterial({ color: farCol, roughness: 1, flatShading: true }));
        m.position.set(Math.cos(a) * d, h / 2 - 6, Math.sin(a) * d); m.rotation.y = rr() * 3; group.add(m);
      }
    } else if (mode === 'city') {
      const winPts = [];
      for (let i = 0; i < N + 3; i++) {
        const a = (i / (N + 3)) * Math.PI * 2 + rr.range(-0.22, 0.22), d = rr.range(56, 94);
        const w = rr.range(7, 14), h = rr.range(16, 42), dep = rr.range(7, 14);
        const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x0c1622).lerp(fogC, 0.35), roughness: 0.95 });
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, dep), mat);
        const cx = Math.cos(a) * d, cz = Math.sin(a) * d;
        m.position.set(cx, h / 2 - 5, cz); m.rotation.y = rr.range(-0.5, 0.5); group.add(m);
        for (let k = 0; k < 5; k++) winPts.push(cx + rr.range(-w * 0.32, w * 0.32), rr.range(3, h - 4), cz + dep * 0.5 + rr.range(0.1, 0.4));
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(winPts, 3));
      const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffc47a, size: 0.55, map: this.glowTex, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
      group.add(pts);
    }
  }

  /* ---------------- scatter ---------------- */
  reserved(x, z, pad = 0) {
    const c = this.cfg;
    const near = (ox, oz, rr) => Math.hypot(x - ox, z - oz) < rr + pad;
    if (near(c.lz.x, c.lz.z, 7)) return true;
    if (near(c.spawn.x, c.spawn.z, 5)) return true;
    for (const s of c.survivors) if (near(s.pos[0], s.pos[1], 4.4)) return true;
    if (near(c.setPiece.x, c.setPiece.z, 8.6)) return true;
    for (const zo of c.zones) if (near(zo.x, zo.z, zo.r + 1.7)) return true;
    return false;
  }

  buildScatter() {
    const t = this.cfg.theme, sc = this.cfg.scatter, rng = this.rng, b = this.bounds;
    this.rockMatA = new THREE.MeshStandardMaterial({ color: t.rock, roughness: 0.96, metalness: 0.02, flatShading: true });
    this.rockMatB = new THREE.MeshStandardMaterial({ color: t.rock2, roughness: 0.97, metalness: 0.02, flatShading: true });
    this.rockGeos = [new THREE.IcosahedronGeometry(1, 1), new THREE.DodecahedronGeometry(1, 0), new THREE.IcosahedronGeometry(1, 0)];
    const snow = t.snowcap === true, dark = sc.dark === true, charred = sc.charred === true;
    this.pineColors = snow ? [0x1f3f47, 0x294c51, 0x18333c] : dark ? [0x11251f, 0x183129, 0x0d1d19] : [0x2b4b35, 0x345a3e, 0x223e2d];
    this.snowMat = new THREE.MeshStandardMaterial({ color: 0xe8f2f8, roughness: 0.92, flatShading: true });
    this.shrubMat = new THREE.MeshStandardMaterial({ color: charred ? 0x2a211c : dark ? 0x1f2b24 : (snow ? 0x4f6670 : 0x6a6a45), roughness: 1, flatShading: true });
    this.iceMat = new THREE.MeshStandardMaterial({ color: 0xbfe5f4, roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.86, emissive: 0x2e7ea2, emissiveIntensity: 0.25, flatShading: true });
    this.concreteMat = new THREE.MeshStandardMaterial({ color: 0x7d8288, roughness: 0.95, flatShading: true });
    this.rebarMat = std(0x4c3a30, { roughness: 0.6, metalness: 0.55 });
    this.woodMat = std(0x5b4c40, { roughness: 0.95 });
    const count = Math.round(sc.count * this.qMul);
    const placed = [];
    let made = 0, guard = 0;
    while (made < count && guard++ < count * 14) {
      const kind = rng.pick(sc.kinds);
      const far = kind === 'pine' || kind === 'dead';
      const a = rng() * Math.PI * 2;
      const maxD = far ? b + 24 : b + 9;
      const d = Math.sqrt(rng.range(0.16, 1)) * maxD;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (this.reserved(x, z)) continue;
      let pad = 1.4;
      if (kind === 'rock') pad = 2.2; else if (kind === 'rubble') pad = 2.6; else if (far) pad = 2.4;
      if (placed.some(p => Math.hypot(p.x - x, p.z - z) < p.pad + pad)) { guard++; continue; }
      placed.push({ x, z, pad });
      this.placeProp(kind, x, z, snow, charred, rng);
      made++;
    }
  }

  placeProp(kind, x, z, snow, charred, rng) {
    const gy = this.terrainY(x, z);
    const inBounds = Math.hypot(x, z) < this.bounds * 0.97;
    if (kind === 'rock') {
      const s = rng.range(0.55, 2.0);
      const m = new THREE.Mesh(rng.pick(this.rockGeos), rng() < 0.5 ? this.rockMatA : this.rockMatB);
      m.position.set(x, gy - s * 0.2, z);
      m.scale.set(s * rng.range(0.85, 1.3), s * rng.range(0.58, 0.95), s * rng.range(0.85, 1.3));
      m.rotation.set(rng() * 3, rng() * 6, rng() * 3);
      this.addShadow(m, true, true); this.scene.add(m);
      if (inBounds && s > 0.95) this.addCollider(x, z, s * 0.82);
    } else if (kind === 'cactus') {
      const g = new THREE.Group(); const s = rng.range(0.8, 1.3);
      const mat = new THREE.MeshStandardMaterial({ color: rng() < 0.5 ? 0x496a48 : 0x3e5e42, roughness: 0.9 });
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 2.5, 7), mat); trunk.position.y = 1.25; g.add(trunk);
      for (const sx of [-1, 1]) {
        if (rng() < 0.25) continue;
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.9, 6), mat); arm.position.set(sx * 0.48, 1.65 + rng() * 0.25, 0); g.add(arm);
        const elbow = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.52, 6), mat); elbow.rotation.z = Math.PI / 2; elbow.position.set(sx * 0.25, 1.32, 0); g.add(elbow);
      }
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), std(0xf2b85a, { emissive: 0x8a5a18, emissiveIntensity: 0.35 })); bloom.position.y = 2.55; if (rng() < 0.5) g.add(bloom);
      g.position.set(x, gy, z); g.scale.setScalar(s); g.rotation.y = rng() * 6;
      g.traverse(o => { if (o.isMesh) this.addShadow(o, true, false); }); this.scene.add(g);
      if (inBounds) this.addCollider(x, z, 0.55 * s);
    } else if (kind === 'shrub') {
      const s = rng.range(0.5, 1.05);
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), this.shrubMat);
      m.position.set(x, gy + s * 0.16, z); m.scale.set(s, s * 0.42, s * rng.range(0.8, 1.2)); m.rotation.y = rng() * 6;
      this.addShadow(m, true, false); this.scene.add(m);
    } else if (kind === 'pine') {
      const g = new THREE.Group(); const s = rng.range(1.0, 2.0);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.22, 2.0, 6), this.woodMat); trunk.position.y = 1.0; g.add(trunk);
      const tiers = [[1.28, 2.1, 2.05], [0.98, 1.8, 3.05], [0.64, 1.5, 3.95]];
      tiers.forEach((tt, i) => {
        const mat = new THREE.MeshStandardMaterial({ color: this.pineColors[i % 3], roughness: 0.94, flatShading: true });
        const cone = new THREE.Mesh(new THREE.ConeGeometry(tt[0], tt[1], 7), mat); cone.position.y = tt[2]; g.add(cone);
        if (snow && i < 2) {
          const cap = new THREE.Mesh(new THREE.ConeGeometry(tt[0] * 0.55, tt[1] * 0.5, 7), this.snowMat); cap.position.y = tt[2] + tt[1] * 0.27; g.add(cap);
        }
      });
      if (snow) { const cap = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.82, 7), this.snowMat); cap.position.y = 4.55; g.add(cap); }
      g.position.set(x, gy - 0.08, z); g.scale.setScalar(s); g.rotation.y = rng() * 6;
      g.traverse(o => { if (o.isMesh) this.addShadow(o, true, false); }); this.scene.add(g);
      if (inBounds) this.addCollider(x, z, 0.55 * s);
    } else if (kind === 'dead') {
      const g = new THREE.Group(); const s = rng.range(1.0, 1.85);
      const mat = new THREE.MeshStandardMaterial({ color: 0x1e1a19, roughness: 0.97 });
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.28, 3.8, 6), mat); trunk.position.y = 1.75; trunk.rotation.z = rng.range(-0.16, 0.16); g.add(trunk);
      for (let i = 0; i < 3; i++) {
        const br = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.085, rng.range(1.0, 1.7), 5), mat);
        br.position.set(rng.range(-0.5, 0.5), 2.2 + i * 0.45, rng.range(-0.15, 0.15)); br.rotation.z = rng.range(0.6, 1.15) * rng.sign(); g.add(br);
      }
      if (this.cfg.theme.backdrop !== 'alpine' && rng() < 0.6) {
        const ember = new THREE.Mesh(new THREE.SphereGeometry(0.09, 5, 4), new THREE.MeshBasicMaterial({ color: 0xff8a3c })); ember.position.set(rng.range(-0.5, 0.5), 3.2, 0.1); g.add(ember);
      }
      g.position.set(x, gy - 0.1, z); g.scale.setScalar(s); g.rotation.y = rng() * 6;
      g.traverse(o => { if (o.isMesh) this.addShadow(o, true, false); }); this.scene.add(g);
      if (inBounds) this.addCollider(x, z, 0.48 * s);
    } else if (kind === 'ice') {
      const g = new THREE.Group(); const s = rng.range(0.75, 1.5);
      for (let i = 0; i < 3; i++) {
        const h = rng.range(1.3, 2.7), r = rng.range(0.28, 0.52);
        const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), this.iceMat); c.position.set(rng.range(-0.45, 0.45), h * 0.42, rng.range(-0.35, 0.35)); c.rotation.z = rng.range(-0.28, 0.28); c.rotation.x = rng.range(-0.16, 0.16); g.add(c);
      }
      g.position.set(x, gy - 0.1, z); g.scale.setScalar(s); g.rotation.y = rng() * 6;
      g.traverse(o => { if (o.isMesh) this.addShadow(o, true, false); }); this.scene.add(g);
      if (inBounds) this.addCollider(x, z, 0.58 * s);
    } else if (kind === 'rubble') {
      const g = new THREE.Group(); const s = rng.range(0.7, 1.25);
      for (let i = 0; i < 3; i++) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(rng.range(1.1, 2.2), rng.range(0.35, 0.75), rng.range(0.8, 1.7)), this.concreteMat);
        b.position.set(rng.range(-0.7, 0.7), 0.3 + i * 0.18, rng.range(-0.6, 0.6)); b.rotation.set(rng.range(-0.3, 0.3), rng() * 3, rng.range(-0.35, 0.35)); g.add(b);
      }
      for (let i = 0; i < 2; i++) {
        const rb = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, rng.range(0.9, 1.6), 4), this.rebarMat); rb.position.set(rng.range(-0.5, 0.5), 0.75, rng.range(-0.4, 0.4)); rb.rotation.z = rng.range(0.3, 1.2) * rng.sign(); g.add(rb);
      }
      g.position.set(x, gy, z); g.scale.setScalar(s); g.rotation.y = rng() * 6;
      g.traverse(o => { if (o.isMesh) this.addShadow(o, true, true); }); this.scene.add(g);
      if (inBounds) this.addCollider(x, z, 1.0 * s);
    } else if (kind === 'drift') {
      const g = new THREE.Group(); const s = rng.range(0.8, 1.3);
      for (let i = 0; i < 2; i++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(rng.range(0.09, 0.15), rng.range(0.11, 0.18), rng.range(1.8, 3.0), 6), this.woodMat);
        log.rotation.z = Math.PI / 2 + rng.range(-0.15, 0.15); log.rotation.y = rng() * 2; log.position.set(rng.range(-0.4, 0.4), 0.16, rng.range(-0.4, 0.4)); g.add(log);
      }
      g.position.set(x, gy, z); g.scale.setScalar(s); g.rotation.y = rng() * 6;
      g.traverse(o => { if (o.isMesh) this.addShadow(o, true, true); }); this.scene.add(g);
    }
  }

  /* ---------------- set pieces ---------------- */
  buildSetPiece() {
    const sp = this.cfg.setPiece, gy = this.terrainY(sp.x, sp.z);
    let g = null;
    if (sp.type === 'heli') g = this.makeHeli(sp);
    else if (sp.type === 'jet') g = this.makeJet(sp);
    else if (sp.type === 'boat') g = this.makeBoat(sp);
    else if (sp.type === 'clinic') g = this.makeClinic(sp);
    else if (sp.type === 'truck') g = this.makeTruck(sp);
    if (!g) return;
    const yOff = { heli: -0.08, jet: 0.0, boat: 0.12, clinic: -0.12, truck: -0.02 }[sp.type] || 0;
    g.position.set(sp.x, gy + yOff, sp.z); g.rotation.y = sp.rot; g.scale.setScalar(sp.scale || 1);
    g.traverse(o => { if (o.isMesh) this.addShadow(o, true, true); });
    this.scene.add(g); this.setPiece = g;
    const s = sp.scale || 1, rot = sp.rot;
    const cols = {
      heli: [[0, 0, 3.2], [-4.2, 0, 2.0], [-6.8, 0, 1.3]],
      jet: [[0, 0, 3.1], [-3.2, 0, 2.2], [-5.2, 0, 1.7], [4.1, 0, 1.6]],
      boat: [[0, 0, 3.2], [1.8, 0, 2.1], [-1.5, 0, 2.6]],
      clinic: [[0, 0, 3.7], [-2.8, 0.8, 2.4], [2.3, 1.6, 2.1]],
      truck: [[0, 0, 2.9], [2.1, 0, 1.8]]
    }[sp.type] || [];
    for (const c of cols) this.addLocalCollider(sp.x, sp.z, rot, c[0], c[1], c[2] * s);
  }

  makeHeli(sp) {
    const g = new THREE.Group();
    const body = std(0x5d5c3e, { roughness: 0.5, metalness: 0.35 });
    const dark = std(0x1b2428, { roughness: 0.42, metalness: 0.55 });
    const glass = std(0x0c2230, { roughness: 0.12, metalness: 0.72, emissive: 0x0a1f2a, emissiveIntensity: 0.55 });
    const accent = std(0xe8c16a, { roughness: 0.5, metalness: 0.2, emissive: 0x6a4a10, emissiveIntensity: 0.35 });
    const metal = std(0x343c40, { roughness: 0.45, metalness: 0.65 });
    const scorch = std(0x241d1a, { roughness: 0.92 });
    const put = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
    const fus = put(new THREE.CapsuleGeometry(0.95, 3.0, 6, 14), body, 0, 1.45, 0, 0, 0, Math.PI / 2); fus.scale.set(1, 0.92, 0.95);
    const nose = put(new THREE.SphereGeometry(1, 14, 10), body, 2.25, 1.4, 0); nose.scale.set(1.2, 0.86, 0.95);
    put(new THREE.BoxGeometry(0.85, 0.5, 1.28), glass, 2.38, 1.68, 0, 0, 0, -0.4);
    put(new THREE.BoxGeometry(1.05, 0.4, 0.04), glass, 0.78, 1.72, 0.876); put(new THREE.BoxGeometry(1.05, 0.4, 0.04), glass, 0.78, 1.72, -0.876);
    put(new THREE.CylinderGeometry(0.16, 0.38, 5.0, 9), body, -3.75, 1.55, 0, 0, 0, Math.PI / 2);
    put(new THREE.BoxGeometry(1.15, 1.65, 0.1), body, -6.05, 2.3, 0, 0, 0, -0.3);
    put(new THREE.BoxGeometry(0.75, 0.08, 1.9), body, -5.8, 1.85, 0);
    put(new THREE.TorusGeometry(0.44, 0.05, 6, 16), metal, -6.28, 2.55, 0.14, 0, Math.PI / 2, 0);
    put(new THREE.BoxGeometry(0.06, 0.9, 0.06), metal, -6.28, 2.55, 0.14);
    put(new THREE.CylinderGeometry(0.11, 0.15, 0.42, 8), metal, 0.15, 2.6, 0);
    put(new THREE.SphereGeometry(0.2, 8, 6), metal, 0.15, 2.82, 0);
    for (let i = 0; i < 4; i++) {
      const pivot = new THREE.Group(); pivot.position.set(0.15, 2.84, 0); pivot.rotation.y = i * Math.PI / 2 + 0.35;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.045, 3.4), metal); blade.position.z = 1.95;
      blade.rotation.x = i === 1 ? 0.4 : i === 2 ? 0.23 : 0.03; pivot.add(blade); g.add(pivot);
    }
    for (const sz of [-1, 1]) {
      put(new THREE.CylinderGeometry(0.065, 0.065, 4.7, 8), metal, 0, 0.28, sz * 1.06, 0, 0, Math.PI / 2);
      put(new THREE.BoxGeometry(0.08, 0.82, 0.08), metal, 0.95, 0.66, sz * 0.96, 0.2 * sz, 0, 0);
      put(new THREE.BoxGeometry(0.08, 0.82, 0.08), metal, -0.95, 0.66, sz * 0.96, 0.2 * sz, 0, 0);
      put(new THREE.BoxGeometry(2.35, 0.14, 0.03), accent, 0.1, 1.46, sz * 0.916);
      put(new THREE.BoxGeometry(0.95, 0.055, 0.03), accent, -3.4, 1.8, sz * 0.24, 0, 0, 0.04);
    }
    put(new THREE.CylinderGeometry(0.3, 0.38, 0.95, 10), scorch, 1.15, 2.28, 0, 0, 0, Math.PI / 2);
    put(new THREE.SphereGeometry(0.6, 10, 8), scorch, 0.7, 1.96, 0.25).scale.set(1.5, 0.6, 1.0);
    put(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 6), metal, 1.3, 2.15, 0.72, 0.3, 0, 0);
    g.rotation.z = 0.14; g.rotation.x = 0.03;
    return g;
  }

  makeJet(sp) {
    const g = new THREE.Group();
    const body = std(0x4c5764, { roughness: 0.42, metalness: 0.55 });
    const dark = std(0x262d36, { roughness: 0.5, metalness: 0.5 });
    const glass = std(0x0c2230, { roughness: 0.12, metalness: 0.74, emissive: 0x0a1f2a, emissiveIntensity: 0.55 });
    const accent = std(0xe8a33d, { roughness: 0.5, metalness: 0.2, emissive: 0x6a440e, emissiveIntensity: 0.4 });
    const scorch = std(0x1e1c1c, { roughness: 0.95 });
    const put = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
    const fus = put(new THREE.CapsuleGeometry(0.84, 6.0, 6, 14), body, 0, 1.5, 0, 0, 0, Math.PI / 2); fus.scale.set(1, 0.9, 0.96);
    put(new THREE.ConeGeometry(0.8, 2.6, 14), body, 4.45, 1.48, 0, 0, 0, -Math.PI / 2);
    put(new THREE.SphereGeometry(1, 12, 8), glass, 2.25, 1.94, 0).scale.set(1.25, 0.46, 0.64);
    put(new THREE.CylinderGeometry(0.55, 0.8, 1.3, 10), dark, -4.35, 1.5, 0, 0, 0, Math.PI / 2);
    for (const sz of [-1, 1]) {
      put(new THREE.BoxGeometry(2.3, 0.11, 4.8), body, -0.35, 1.4, sz * 2.75, 0.035 * sz, -0.26 * sz, 0);
      put(new THREE.BoxGeometry(0.32, 0.13, 4.6), accent, -0.95, 1.48, sz * 2.78, 0.035 * sz, -0.26 * sz, 0);
      put(new THREE.BoxGeometry(1.7, 1.5, 0.09), body, -3.75, 2.38, sz * 0.76, 0, 0, 0.3);
      put(new THREE.BoxGeometry(5.6, 0.12, 0.025), accent, -0.15, 1.62, sz * 0.795);
    }
    put(new THREE.BoxGeometry(1.3, 0.09, 2.9), body, -4.2, 1.52, 0);
    for (const sz of [-1, 1]) {
      put(new THREE.CylinderGeometry(0.34, 0.4, 1.9, 10), dark, -0.6, 1.04, sz * 1.5, 0, 0, Math.PI / 2);
      put(new THREE.CylinderGeometry(0.42, 0.36, 0.16, 10), scorch, -1.6, 1.04, sz * 1.5, 0, 0, Math.PI / 2);
    }
    const wing = put(new THREE.BoxGeometry(2.2, 0.11, 3.8), scorch, 2.9, 0.36, 3.1, 0.1, 0.72, 0.16);
    put(new THREE.BoxGeometry(0.9, 0.13, 1.7), body, 3.2, 0.42, 3.2, 0.1, 0.72, 0.16);
    put(new THREE.SphereGeometry(0.85, 10, 8), scorch, -1.0, 1.66, 0.5).scale.set(1.6, 0.7, 0.75);
    g.rotation.z = -0.055; g.rotation.x = 0.02;
    return g;
  }

  makeBoat(sp) {
    const g = new THREE.Group();
    const hull = std(0x254451, { roughness: 0.62, metalness: 0.28 });
    const lower = std(0x5a2c26, { roughness: 0.75, metalness: 0.15 });
    const cream = std(0xb8ad94, { roughness: 0.7 });
    const dark = std(0x18252c, { roughness: 0.35, metalness: 0.6 });
    const glass = std(0x0d2632, { roughness: 0.12, metalness: 0.75, emissive: 0x123644, emissiveIntensity: 0.5 });
    const orange = std(0xff7a2a, { roughness: 0.55, emissive: 0x6e2a08, emissiveIntensity: 0.4 });
    const metal = std(0x56636a, { roughness: 0.45, metalness: 0.65 });
    const put = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
    const h = put(new THREE.CapsuleGeometry(1.3, 5.2, 6, 12), hull, 0, 1.3, 0, 0, 0, Math.PI / 2); h.scale.set(1, 0.84, 1.22);
    put(new THREE.BoxGeometry(7.0, 0.5, 2.6), lower, 0, 0.7, 0);
    put(new THREE.BoxGeometry(4.7, 0.16, 2.45), cream, 0.5, 2.08, 0);
    put(new THREE.BoxGeometry(2.0, 1.5, 1.85), cream, -1.2, 2.9, 0);
    put(new THREE.BoxGeometry(2.3, 0.14, 2.05), dark, -1.2, 3.7, 0);
    put(new THREE.BoxGeometry(1.35, 0.5, 0.04), glass, -1.2, 3.08, 0.94); put(new THREE.BoxGeometry(1.35, 0.5, 0.04), glass, -1.2, 3.08, -0.94);
    put(new THREE.BoxGeometry(0.04, 0.5, 1.2), glass, -2.22, 3.08, 0);
    put(new THREE.CylinderGeometry(0.22, 0.28, 1.25, 8), dark, -1.5, 4.35, -0.35);
    put(new THREE.CylinderGeometry(0.075, 0.1, 4.3, 7), metal, 0.9, 4.25, 0);
    put(new THREE.CylinderGeometry(0.045, 0.055, 3.6, 6), metal, 1.25, 4.75, 0, 0, 0, -1.15);
    put(new THREE.TorusGeometry(0.34, 0.085, 8, 16), orange, 2.55, 1.85, 1.46);
    put(new THREE.BoxGeometry(5.6, 0.13, 0.03), orange, 0.3, 1.38, 1.6); put(new THREE.BoxGeometry(5.6, 0.13, 0.03), orange, 0.3, 1.38, -1.6);
    put(new THREE.BoxGeometry(1.25, 0.62, 0.05), glass, 1.2, 2.78, 0.9);
    put(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 6), metal, -1.2, 4.1, 0.4, 0.3, 0, 0);
    g.rotation.z = 0.24; g.rotation.x = 0.05;
    return g;
  }

  makeClinic(sp) {
    const g = new THREE.Group();
    const conc = std(0x777c83, { roughness: 0.96 });
    const conc2 = std(0x5d6269, { roughness: 0.97 });
    const dark = std(0x141a20, { roughness: 0.85 });
    const rust = std(0x4f3b30, { roughness: 0.62, metalness: 0.5 });
    const glow = new THREE.MeshBasicMaterial({ color: 0xffb24a });
    const teal = new THREE.MeshBasicMaterial({ color: 0x7dd8c7 });
    const put = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
    put(new THREE.BoxGeometry(5.4, 4.4, 4.2), conc, 0, 2.2, 0, 0.02, 0.04, 0.055);
    put(new THREE.BoxGeometry(4.8, 0.42, 3.9), conc2, -0.4, 4.55, 0.15, 0.05, 0.08, 0.2);
    put(new THREE.BoxGeometry(5.8, 0.4, 3.3), conc2, 2.05, 1.35, 1.7, 0.2, 0.15, 0.52);
    put(new THREE.BoxGeometry(3.2, 1.5, 2.8), conc, -2.9, 0.8, 1.25, 0.05, 0.42, -0.14);
    put(new THREE.BoxGeometry(2.6, 1.7, 2.2), conc2, 2.4, 2.3, -1.65, 0.12, -0.2, 0.24);
    for (const [cx, cz, tilt] of [[-2.45, -1.8, -0.08], [2.45, 1.55, 0.16], [1.9, -1.9, 0.06]]) {
      put(new THREE.CylinderGeometry(0.28, 0.34, 3.9, 8), conc2, cx, 1.85, cz, tilt, 0, tilt * 1.6);
    }
    for (let i = 0; i < 7; i++) {
      const rb = put(new THREE.CylinderGeometry(0.03, 0.03, 1.1 + (i % 3) * 0.4, 4), rust, -2.1 + i * 0.62, 4.85 + (i % 2) * 0.25, 0.9 - (i % 3) * 0.35, (i % 2 ? 0.5 : -0.35), 0, (i % 3 - 1) * 0.5);
    }
    put(new THREE.BoxGeometry(1.1, 1.8, 0.08), dark, -1.1, 1.0, 2.1);
    put(new THREE.BoxGeometry(1.4, 0.8, 0.06), dark, 1.25, 2.85, 2.08);
    put(new THREE.BoxGeometry(0.55, 0.12, 0.07), glow, -1.1, 2.04, 2.16);
    put(new THREE.BoxGeometry(0.12, 0.55, 0.07), glow, -1.1, 1.72, 2.16);
    put(new THREE.BoxGeometry(0.7, 0.1, 0.08), teal, 1.25, 3.2, 2.14);
    put(new THREE.SphereGeometry(1.2, 10, 6), conc2, -0.6, 0.2, 1.6).scale.set(1.8, 0.28, 1.0);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: 0xffb24a, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); gl.position.set(-1.1, 1.9, 2.35); gl.scale.set(3.2, 3.2, 1); g.add(gl);
    const gl2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: 0x7dd8c7, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })); gl2.position.set(1.25, 3.15, 2.35); gl2.scale.set(2.4, 2.4, 1); g.add(gl2);
    return g;
  }

  makeTruck(sp) {
    const g = new THREE.Group();
    const body = std(sp.color || 0xa5282a, { roughness: 0.55, metalness: 0.3 });
    const stripe = std(sp.stripe || 0xf2c15a, { roughness: 0.5, metalness: 0.2, emissive: 0x4a330c, emissiveIntensity: 0.3 });
    const dark = std(0x141a20, { roughness: 0.6, metalness: 0.4 });
    const glass = std(0x0e2632, { roughness: 0.12, metalness: 0.75, emissive: 0x123644, emissiveIntensity: 0.45 });
    const tire = std(0x121314, { roughness: 0.95 });
    const metal = std(0x4e5a62, { roughness: 0.45, metalness: 0.65 });
    const red = new THREE.MeshBasicMaterial({ color: 0xff3a2a }); const blue = new THREE.MeshBasicMaterial({ color: 0x4aa8ff });
    const put = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
    put(new THREE.BoxGeometry(5.0, 0.5, 2.05), dark, 0, 0.78, 0);
    put(new THREE.BoxGeometry(3.1, 1.95, 2.22), body, -1.25, 1.82, 0);
    put(new THREE.BoxGeometry(1.75, 1.6, 2.12), body, 1.95, 1.66, 0);
    put(new THREE.BoxGeometry(1.1, 0.85, 2.08), body, 2.72, 1.28, 0, 0, 0, -0.08);
    put(new THREE.BoxGeometry(0.62, 0.66, 0.04), glass, 2.1, 2.02, 1.07, 0, 0, -0.12); put(new THREE.BoxGeometry(0.62, 0.66, 0.04), glass, 2.1, 2.02, -1.07, 0, 0, -0.12);
    put(new THREE.BoxGeometry(0.05, 0.62, 1.56), glass, 2.82, 1.86, 0, 0, 0, -0.34);
    put(new THREE.BoxGeometry(2.7, 0.2, 2.25), stripe, -1.25, 1.38, 0);
    put(new THREE.BoxGeometry(0.055, 0.32, 1.1), dark, -0.15, 2.25, 1.12); put(new THREE.BoxGeometry(0.055, 0.32, 1.1), dark, -0.15, 2.25, -1.12);
    for (const [wx, wz] of [[-1.65, 1.08], [-1.65, -1.08], [1.9, 1.08], [1.9, -1.08]]) {
      put(new THREE.CylinderGeometry(0.52, 0.52, 0.38, 14), tire, wx, 0.52, wz, Math.PI / 2, 0, 0);
      put(new THREE.CylinderGeometry(0.24, 0.24, 0.4, 10), metal, wx, 0.52, wz, Math.PI / 2, 0, 0);
    }
    put(new THREE.BoxGeometry(1.25, 0.16, 0.42), dark, 1.95, 2.56, 0);
    put(new THREE.BoxGeometry(0.55, 0.15, 0.36), red, 1.63, 2.6, 0); put(new THREE.BoxGeometry(0.55, 0.15, 0.36), blue, 2.27, 2.6, 0);
    put(new THREE.BoxGeometry(0.18, 0.28, 2.1), metal, 3.25, 0.72, 0);
    put(new THREE.BoxGeometry(2.6, 0.14, 0.08), stripe, -1.25, 1.0, 1.14); put(new THREE.BoxGeometry(2.6, 0.14, 0.08), stripe, -1.25, 1.0, -1.14);
    g.rotation.z = 0.055; g.rotation.x = 0.02;
    return g;
  }

  /* ---------------- landing zone ---------------- */
  buildLz() {
    const cfg = this.cfg, gy = this.terrainY(cfg.lz.x, cfg.lz.z);
    const lzMul = this.lzMul = (cfg.theme.particles.kind === 'snow' || cfg.theme.backdrop === 'alpine') ? 0.42 : 1;
    const g = new THREE.Group(); g.position.set(cfg.lz.x, gy + 0.12, cfg.lz.z); this.lzGroup = g; this.scene.add(g);
    this.lzY = gy;
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x7dd8c7, transparent: true, opacity: 0.78, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.87, 1.0, 64), ringMat); ring.rotation.x = -Math.PI / 2; ring.scale.setScalar(4.1); g.add(ring);
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.94, 1.0, 64), new THREE.MeshBasicMaterial({ color: 0xffd88a, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false })); ring2.rotation.x = -Math.PI / 2; ring2.scale.setScalar(2.4); g.add(ring2);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.95, 48), new THREE.MeshBasicMaterial({ color: 0x7dd8c7, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false })); disc.rotation.x = -Math.PI / 2; disc.scale.setScalar(4.0); disc.position.y = -0.02; g.add(disc);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0x8fe6d6, transparent: true, opacity: 0.05 * lzMul, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.7, 22, 14, 1, true), beamMat); beam.position.y = 11; g.add(beam);
    const flareMat = new THREE.SpriteMaterial({ map: this.glowTex, color: 0x9ef0df, transparent: true, opacity: 0.45 * lzMul, blending: THREE.AdditiveBlending, depthWrite: false });
    const flare = new THREE.Sprite(flareMat); flare.position.y = 1.0; flare.scale.set(2.8, 2.8, 1); g.add(flare);
    const light = new THREE.PointLight(0x7dd8c7, 10 * lzMul, 13, 2); light.position.y = 1.6; g.add(light);
    this.lzParts = { ring, ring2, disc, beam, flare, light, ringMat, ring2Mat: ring2.material, discMat: disc.material, beamMat, flareMat };
    const gyHere = gy;
    // A few stacked supply cases beside the LZ.
    const caseMat = std(0x4c5a63, { roughness: 0.7 }); const bandMat = std(0xe8a33d, { roughness: 0.55, emissive: 0x5a3c0c, emissiveIntensity: 0.3 });
    const cx = cfg.lz.x + 4.3, cz = cfg.lz.z + 0.4, cy = this.terrainY(cx, cz);
    for (let i = 0; i < 2; i++) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.6), caseMat); box.position.set(cx + i * 0.05, cy + 0.28 + i * 0.56, cz - i * 0.12); box.rotation.y = 0.3 + i * 0.4; this.addShadow(box, true, true); this.scene.add(box);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.08, 0.64), bandMat); band.position.copy(box.position); band.rotation.copy(box.rotation); this.scene.add(band);
    }
    this.addCollider(cx, cz, 0.7);
  }

  /* ---------------- static hazard zones ---------------- */
  buildZones() {
    const rng = this.rng;
    for (const z of this.cfg.zones) {
      const def = ZONE_DEFS[z.kind] || ZONE_DEFS.fire;
      const r = z.r || 2.8, y = this.terrainY(z.x, z.z);
      const discMat = new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide, blending: def.additive ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: !def.additive });
      const ringMat = new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide, blending: def.additive ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: !def.additive });
      const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 40), discMat); disc.rotation.x = -Math.PI / 2; disc.position.set(z.x, y + 0.07, z.z); disc.scale.setScalar(r); disc.renderOrder = 2; this.scene.add(disc);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.0, 48), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.set(z.x, y + 1.35, z.z); ring.scale.setScalar(r * 0.25); ring.renderOrder = 2; this.scene.add(ring);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: def.glow, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })); glow.position.set(z.x, y + 0.9, z.z); glow.scale.set(r * 2.2, r * 1.8, 1); this.scene.add(glow);
      let light = null; const baseI = z.kind === 'fire' ? 28 : z.kind === 'surf' ? 12 : z.kind === 'ice' ? 14 : 8;
      if (this.zones.length < 3) { light = new THREE.PointLight(def.glow, baseI, r * 8.5, 2); light.position.set(z.x, y + 1.3, z.z); this.scene.add(light); }
      this.zones.push({ cfg: z, x: z.x, z: z.z, r, kind: z.kind, def, y, disc, ring, glow, discMat, ringMat, light, baseI, pts: null, sparks: null, seed: rng() * 10 });
    }
  }

  /* ---------------- rising flood (High Water) ---------------- */
  buildFlood() {
    const f = this.cfg.flood; if (!f) return;
    const geo = new THREE.PlaneGeometry(320, 320, 1, 1);
    const mat = new THREE.MeshStandardMaterial({ color: 0x2e6d84, roughness: 0.2, metalness: 0.22, emissive: 0x0c3a4c, emissiveIntensity: 0.4, transparent: true, opacity: 0.84 });
    const mesh = new THREE.Mesh(geo, mat); mesh.rotation.x = -Math.PI / 2; mesh.position.y = f.start; mesh.renderOrder = 1; this.scene.add(mesh);
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(320, 320, 1, 1), new THREE.MeshBasicMaterial({ color: 0x9fe0ec, transparent: true, opacity: 0.08, depthWrite: false }));
    foam.rotation.x = -Math.PI / 2; foam.position.y = 0.015; mesh.add(foam);
    this.floodMesh = mesh; this.floodY = f.start;
  }

  /* ---------------- advancing fire front (Smoke Line) ---------------- */
  buildFireFront() {
    const ff = this.cfg.fireFront; if (!ff) return;
    const g = new THREE.Group(); this.scene.add(g);
    if (!this._flameTex) {
      const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d');
      const grd = x.createLinearGradient(0, 128, 0, 0);
      grd.addColorStop(0, 'rgba(255,214,130,.95)'); grd.addColorStop(0.3, 'rgba(255,132,48,.88)'); grd.addColorStop(0.66, 'rgba(214,72,22,.5)'); grd.addColorStop(0.9, 'rgba(90,30,14,.16)'); grd.addColorStop(1, 'rgba(30,12,8,0)');
      x.fillStyle = grd; x.fillRect(0, 0, 128, 128);
      x.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 22; i++) { const fx = i * 6 + (i * 37 % 9), fh = 26 + ((i * 53) % 46); x.beginPath(); x.moveTo(fx, 0); x.lineTo(fx + 6, fh); x.lineTo(fx + 12, 0); x.closePath(); x.fill(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this._flameTex = t; this.ownedTextures.push(t);
    }
    const mat = new THREE.MeshBasicMaterial({ map: this._flameTex, color: 0xffffff, transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(130, 9.5), mat); wall.position.set(0, 4.2, 0); g.add(wall);
    const mat2 = mat.clone(); mat2.opacity = 0.55;
    const wall2 = new THREE.Mesh(new THREE.PlaneGeometry(130, 8), mat2); wall2.position.set(0, 3.7, -6); g.add(wall2);
    const glow = [];
    for (let i = 0; i < 20; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: i % 2 ? 0xff8a3c : 0xffc36a, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }));
      sp.position.set(-58 + i * 6.1, 2.1 + (i % 3) * 0.55, 1.4); sp.scale.set(10, 6.2, 1); g.add(sp); glow.push(sp);
    }
    const light = new THREE.PointLight(0xff7a2e, 46, 64, 2); light.position.set(0, 3.8, 2.5); g.add(light);
    g.position.z = ff.start;
    this.fireFrontGroup = g; this.fireWalls = [wall, wall2]; this.fireGlow = glow; this.fireLight = light; this.fireFrontZ = ff.start;
  }

  /* ---------------- particles ---------------- */
  buildParticles() {
    const rng = this.rng, t = this.cfg.theme;
    // zone sparks (one Points cloud per zone)
    for (const zo of this.zones) {
      const n = Math.max(10, Math.round(24 * this.qMul));
      const arr = new Float32Array(n * 3), meta = [];
      for (let i = 0; i < n; i++) {
        meta.push({ a: rng() * 6.28, rf: Math.sqrt(rng()), age: rng() * 2, life: 1.2 + rng() * 1.4, sp: 0.5 + rng() * 1.1, sw: rng.range(-1.1, 1.1), rise: 0.5 + rng() * 1.5 });
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      const col = zo.kind === 'fire' ? 0xffa348 : zo.kind === 'ice' ? 0xd6f2ff : zo.kind === 'surf' ? 0xcdf3fa : 0xdab48a;
      const mat = new THREE.PointsMaterial({ color: col, size: zo.kind === 'fire' ? 0.19 : 0.15, map: this.glowTex, transparent: true, opacity: 0.86, depthWrite: false, blending: zo.def.additive ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true });
      const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; this.scene.add(pts);
      zo.pts = pts; zo.sparks = { arr, meta, n };
    }
    // ambient weather
    const p = t.particles, count = Math.max(30, Math.round(p.count * this.qMul));
    if (p.kind === 'rain') {
      const pos = new Float32Array(count * 6), dir = new THREE.Vector3(p.wind[0], p.wind[1], p.wind[2]).normalize().multiplyScalar(0.72);
      const drops = new Float32Array(count * 3);
      const c = this.camera.position;
      for (let i = 0; i < count; i++) {
        drops[i * 3] = c.x + rng.range(-28, 28); drops[i * 3 + 1] = rng.range(-2, 20); drops[i * 3 + 2] = c.z + rng.range(-28, 28);
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.LineBasicMaterial({ color: p.color, transparent: true, opacity: p.opacity, depthWrite: false });
      const lines = new THREE.LineSegments(geo, mat); lines.frustumCulled = false; this.scene.add(lines);
      this.ambient = { type: 'rain', count, drops, dir, geo, mat, lines, wind: p.wind, range: 28, height: 22 };
    } else {
      const arr = new Float32Array(count * 3);
      const c = this.camera.position;
      for (let i = 0; i < count; i++) { arr[i * 3] = c.x + rng.range(-32, 32); arr[i * 3 + 1] = c.y - 4 + rng.range(0, 16); arr[i * 3 + 2] = c.z + rng.range(-32, 32); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      const mat = new THREE.PointsMaterial({ color: p.color, size: p.size, map: this.glowTex, transparent: true, opacity: p.opacity, depthWrite: false, blending: p.additive ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true });
      const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; this.scene.add(pts);
      this.ambient = { type: 'points', kind: p.kind, count, arr, geo, mat, pts, wind: p.wind, speed: p.speed, range: 32, height: 18, seed: rng() * 100 };
    }
  }

  /* ---------------- first-person rig ---------------- */
  buildRig() {
    const root = new THREE.Group(); this.camera.add(root); this.rigRoot = root;
    // Unlit, quiet colors keep the hand rig readable right beside the task light.
    const suit = new THREE.MeshBasicMaterial({ color: 0x6e5c43 });
    const suit2 = new THREE.MeshBasicMaterial({ color: 0x5f4f3a });
    const glove = new THREE.MeshBasicMaterial({ color: 0x1d1b19 });
    const device = new THREE.MeshBasicMaterial({ color: 0x20323e });
    const screen = new THREE.MeshBasicMaterial({ color: 0x7de6d2, toneMapped: false });
    const loc = this.rigLocator = new THREE.Group(); root.add(loc);
    loc.position.set(0.1, -0.075, 0.02);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.34, 4, 8), suit); fore.position.set(0.34, -0.34, -0.5); fore.rotation.set(1.05, 0.12, 0.62); loc.add(fore);
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.085, 0.1, 8), glove); wrist.position.set(0.255, -0.27, -0.59); wrist.rotation.set(1.05, 0.12, 0.62); loc.add(wrist);
    const dev = new THREE.Group(); dev.position.set(0.235, -0.222, -0.645); dev.rotation.set(-0.48, -0.24, 0.1); loc.add(dev);
    const devMesh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.23), device); dev.add(devMesh);
    const scr = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.007, 0.13), screen); scr.position.set(0, 0.034, -0.008); dev.add(scr);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.11, 5), device); ant.position.set(0.07, 0.05, -0.105); ant.rotation.x = 0.35; dev.add(ant);
    for (let i = 0; i < 4; i++) { const dot = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.002, 0.02), new THREE.MeshBasicMaterial({ color: i === 0 ? 0xffd88a : 0x2f7f76, toneMapped: false })); dot.position.set(0.052, 0.04, 0.015 + i * 0.025); dev.add(dot); }
    this.rigLocator.visible = false;
    /* carbine in the right hand */
    const rifle = this.rigRifle = new THREE.Group(); rifle.position.set(0.105, -0.205, -0.3); rifle.rotation.set(0.02, 0.02, -0.025); root.add(rifle);
    {
      const gm = (c) => new THREE.MeshBasicMaterial({ color: c });
      const metal = gm(0x262b2f), metal2 = gm(0x15181b), tanR = gm(0x7a6547), gloveR = gm(0x1d1b19), sleeve = gm(0x6e5c43);
      const tealDot = new THREE.MeshBasicMaterial({ color: 0x7de6d2, toneMapped: false });
      const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); rifle.add(m); return m; };
      add(new THREE.BoxGeometry(0.052, 0.072, 0.3), metal, 0, 0, -0.06);
      add(new THREE.BoxGeometry(0.03, 0.02, 0.34), metal2, 0, 0.052, -0.12);
      add(new THREE.BoxGeometry(0.052, 0.06, 0.22), tanR, 0, 0.004, -0.31);
      add(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 6), metal2, 0, 0.012, -0.5, Math.PI / 2, 0, 0);
      add(new THREE.CylinderGeometry(0.019, 0.019, 0.055, 6), metal, 0, 0.012, -0.68, Math.PI / 2, 0, 0);
      add(new THREE.BoxGeometry(0.045, 0.085, 0.17), metal2, 0, -0.008, 0.17);
      add(new THREE.BoxGeometry(0.052, 0.11, 0.026), tanR, 0, -0.014, 0.262);
      add(new THREE.CylinderGeometry(0.017, 0.017, 0.14, 6), metal, 0, 0.02, 0.12, Math.PI / 2, 0, 0);
      add(new THREE.BoxGeometry(0.036, 0.14, 0.068), metal2, 0, -0.105, -0.03, 0.22, 0, 0);
      add(new THREE.BoxGeometry(0.034, 0.1, 0.048), metal2, 0, -0.078, 0.092, 0.32, 0, 0);
      add(new THREE.BoxGeometry(0.024, 0.03, 0.02), metal2, 0, 0.078, 0.05);
      add(new THREE.BoxGeometry(0.014, 0.046, 0.016), metal2, 0, 0.088, -0.39);
      add(new THREE.BoxGeometry(0.012, 0.006, 0.004), tealDot, 0, 0.095, 0.062);
      const rh = add(new THREE.SphereGeometry(0.048, 10, 8), gloveR, 0.012, -0.09, 0.108); rh.scale.set(1.05, 0.92, 1.28);
      add(new THREE.CapsuleGeometry(0.046, 0.26, 4, 8), sleeve, 0.125, -0.25, 0.19, 1.0, -0.15, -0.34);
      const lh = add(new THREE.SphereGeometry(0.05, 10, 8), gloveR, -0.016, -0.06, -0.31); lh.scale.set(1.12, 0.74, 1.4);
      add(new THREE.CapsuleGeometry(0.045, 0.3, 4, 8), sleeve, -0.165, -0.235, -0.14, 1.12, 0.3, 1.02);
      this.muzzleLocal = new THREE.Vector3(0.083, -0.193, -1.01);
    }
    this.rifleBase = { x: 0.105, y: -0.205, z: -0.3, rx: 0.02 };
    this.rigBusy = false;
    const carry = this.rigCarry = new THREE.Group(); root.add(carry);
    carry.position.set(-0.14, -0.40, -1.28); carry.scale.setScalar(0.66);
    // Flat, unlit materials keep the carried figure readable at arm's length.
    const flat = (c) => new THREE.MeshBasicMaterial({ color: c });
    const torsoMat = this.carryTorsoMat = flat(0x5f6648);
    const cadd = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); carry.add(m); return m; };
    // Survivor carried across the rescuer's arms, filling the lower view.
    const torso = cadd(new THREE.CapsuleGeometry(0.165, 0.44, 6, 14), torsoMat, -0.02, -0.34, -0.42, 0, 0, Math.PI / 2); torso.scale.set(1, 0.9, 1.08);
    const hips = cadd(new THREE.SphereGeometry(0.16, 12, 10), flat(0x4b523a), -0.32, -0.345, -0.42); hips.scale.set(0.9, 0.84, 1.06);
    for (const sz of [-1, 1]) {
      const zz = sz * 0.08;
      cadd(new THREE.CapsuleGeometry(0.08, 0.3, 5, 10), flat(0x3d434f), -0.5, -0.36, -0.42 + zz, 0, 0, Math.PI / 2 + 0.16);
      cadd(new THREE.CapsuleGeometry(0.064, 0.27, 5, 10), flat(0x3d434f), -0.82, -0.39, -0.42 + zz, 0, 0, Math.PI / 2 - 0.08);
      cadd(new THREE.CapsuleGeometry(0.062, 0.1, 5, 10), flat(0x211f1c), -0.99, -0.4, -0.42 + zz, 0, 0, Math.PI / 2).scale.set(1, 0.86, 1);
    }
    // Head and face on the right, resting against the rescuer's arm.
    const head = cadd(new THREE.SphereGeometry(0.145, 16, 12), flat(0xb98562), 0.3, -0.3, -0.42); head.scale.set(1.04, 1.0, 0.92);
    cadd(new THREE.SphereGeometry(0.035, 8, 6), flat(0xb98562), 0.35, -0.175, -0.41).scale.set(0.8, 1.1, 0.85);
    for (const sz of [-0.06, 0.06]) cadd(new THREE.SphereGeometry(0.018, 8, 6), flat(0x23252a), 0.385, -0.235, -0.42 + sz).scale.set(1, 0.6, 1);
    cadd(new THREE.BoxGeometry(0.014, 0.012, 0.07), flat(0x6a3a34), 0.345, -0.265, -0.42);
    const capMat = this.carryCap = flat(0x2e5f8a);
    const cap = cadd(new THREE.SphereGeometry(0.155, 14, 10), capMat, 0.29, -0.24, -0.42); cap.scale.set(1.06, 0.7, 1.0);
    cadd(new THREE.CylinderGeometry(0.05, 0.06, 0.09, 10), flat(0xb98562), 0.155, -0.31, -0.42, 0, 0, Math.PI / 2);
    // Reflective stripe, harness and one arm hanging free.
    cadd(new THREE.BoxGeometry(0.06, 0.028, 0.34), flat(0xe8c16a), 0.02, -0.185, -0.42);
    cadd(new THREE.BoxGeometry(0.05, 0.035, 0.4), flat(0x2a2c2c), -0.18, -0.18, -0.42);
    cadd(new THREE.CapsuleGeometry(0.055, 0.26, 5, 8), torsoMat, 0.17, -0.43, -0.28, 0.9, 0, 0.5);
    cadd(new THREE.SphereGeometry(0.058, 10, 8), flat(0xb98562), 0.23, -0.56, -0.2).scale.set(0.9, 1.15, 0.9);
    // The rescuer's gloved hands and sleeves hold the survivor.
    const cglove = flat(0x1d1b19), csleeve = flat(0x6e5c43);
    for (const hx of [-0.28, 0.2]) {
      cadd(new THREE.SphereGeometry(0.075, 10, 8), cglove, hx, -0.28, -0.3).scale.set(1.25, 0.72, 1.05);
      cadd(new THREE.CapsuleGeometry(0.05, 0.3, 4, 8), csleeve, hx * 1.45, -0.48, -0.14, 1.05, 0, hx * -0.9);
    }
    carry.visible = false;
    // First-person tow: the survivor's collar, head, and one arm ride at the lower left while you swim.
    const tow = this.rigTow = new THREE.Group(); root.add(tow);
    tow.position.set(-0.24, -0.32, -0.92); tow.scale.setScalar(0.88);
    const towCollar = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.075, 8, 20), flat(0xff8a2e)); towCollar.rotation.x = Math.PI / 2 - 0.35; tow.add(towCollar);
    const towBand = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.026, 6, 20), flat(0xf4f0e4)); towBand.rotation.x = Math.PI / 2 - 0.35; towBand.position.y = 0.03; tow.add(towBand);
    const towHead = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), flat(0x9a6f50)); towHead.position.set(0.02, 0.06, -0.02); tow.add(towHead);
    const towCap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), this.towCapMat = flat(0x33443a)); towCap.position.set(0.03, 0.15, -0.02); towCap.scale.set(1.04, 0.56, 1.06); tow.add(towCap);
    const towArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.3, 4, 8), this.towArmMat = flat(0x4f7a8a)); towArm.position.set(0.26, 0.05, 0.02); towArm.rotation.z = -0.85; tow.add(towArm);
    tow.visible = false;
    root.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; } });
  }

  syncRig() {
    if (this.rigRifle) this.rigRifle.visible = !this.rigCarry.visible && !this.rigBusy && !this._towing;
    if (this.rigLocator) this.rigLocator.visible = false;
  }
  setRigBusy(on) {
    on = !!on; if (this.rigBusy === on) return; this.rigBusy = on; this.syncRig();
  }
  getMuzzleWorld(out) {
    this.camera.updateMatrixWorld(true);
    return out.copy(this.muzzleLocal).applyMatrix4(this.camera.matrixWorld);
  }
  setCarryRig(on, index = 0) {
    this._carryOn = !!on; this.rigCarry.visible = !!on && !this._towing; this.syncRig();
    if (on) {
      const suits = [0x66553f, 0x46545c, 0x63503f, 0x4f4438], caps = [0x7c1f2c, 0x33443a, 0x1f3a55, 0x6a2d2a];
      this.carryTorsoMat.color.setHex(suits[index % suits.length]);
      this.carryCap.material.color.setHex(caps[index % caps.length]);
    }
  }

  /* ---------------- survivors ---------------- */
  makeSurvivorGroup(index, delivered = false, spec = null) {
    const g = new THREE.Group();
    const role = String((spec && spec.role) || '').toLowerCase();
    const P = [
      { jacket: 0x5f6648, pants: 0x4b523a, boots: 0x2a2520, cap: 0x55603f, accent: 0xe8c16a, hair: 0x2b2119, skin: 0xb98562, gear: 'flight' },
      { jacket: 0xc2552c, pants: 0x39424e, boots: 0x2a2826, cap: 0x2e5f8a, accent: 0xf1e6cc, hair: 0x3a2a1c, skin: 0xc08a66, gear: 'shell' },
      { jacket: 0x3b6c78, pants: 0x3d4a52, boots: 0x24211e, cap: 0x1f2c33, accent: 0xdde5e2, hair: 0x241a14, skin: 0xa87653, gear: 'rain' },
      { jacket: 0xc7a566, pants: 0xb08d54, boots: 0x2c2823, cap: 0xd9b447, accent: 0xf6e28a, hair: 0x2a2119, skin: 0xb07c58, gear: 'turnout' },
      { jacket: 0x4b7a74, pants: 0x4b7a74, boots: 0xdedad0, cap: 0x6ab0a6, accent: 0xe7f2ef, hair: 0x30241c, skin: 0xc28d6a, gear: 'scrubs' }
    ];
    let pal = P[index % P.length];
    if (/pilot|aircrew|loadmaster|flight nurse|surgeon|medic/.test(role)) pal = P[0];
    else if (/climber/.test(role)) pal = P[1];
    else if (/hiker|courier/.test(role)) pal = P[2];
    else if (/firefighter/.test(role)) pal = P[3];
    else if (/nurse/.test(role)) pal = P[4];
    else if (/patient/.test(role)) pal = { jacket: 0x9fb6c4, pants: 0x8ea6b4, boots: 0xd8d4ca, cap: 0x8e9eaa, accent: 0xe7eef1, hair: 0x2c221b, skin: 0xb98562, gear: 'gown' };
    const st = (c, o = {}) => std(c, Object.assign({ roughness: 0.88, emissive: c, emissiveIntensity: 0.1 }, o));
    const jacketM = st(pal.jacket), pantsM = st(pal.pants), bootM = st(pal.boots, { roughness: 0.7 }), capM = st(pal.cap), accentM = st(pal.accent, { roughness: 0.6, emissiveIntensity: 0.22 });
    const skinM = st(pal.skin, { roughness: 0.82, emissiveIntensity: 0.12 }), hairM = st(pal.hair, { roughness: 0.95 }), darkM = st(0x23252a, { roughness: 0.6 });
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
    // Torso, neck and hips. The survivor lies on their back with the head toward +X.
    const chest = add(new THREE.CapsuleGeometry(0.195, 0.3, 6, 14), jacketM, 0.14, 0.275, 0, 0, 0, Math.PI / 2); chest.scale.set(1, 0.9, 1.16);
    const waist = add(new THREE.CapsuleGeometry(0.165, 0.2, 5, 12), jacketM, -0.12, 0.255, 0, 0, 0, Math.PI / 2); waist.scale.set(1, 0.86, 1.08);
    const hips = add(new THREE.SphereGeometry(0.19, 12, 10), pantsM, -0.28, 0.245, 0); hips.scale.set(0.92, 0.82, 1.16);
    add(new THREE.CylinderGeometry(0.064, 0.072, 0.14, 10), skinM, 0.41, 0.275, 0.01, 0, 0, Math.PI / 2);
    add(new THREE.BoxGeometry(0.34, 0.012, 0.03), darkM, 0.16, 0.463, 0.01);
    add(new THREE.BoxGeometry(0.06, 0.03, 0.34), accentM, 0.05, 0.462, 0);
    if (pal.gear === 'turnout') { add(new THREE.BoxGeometry(0.055, 0.028, 0.3), accentM, 0.22, 0.458, 0); add(new THREE.BoxGeometry(0.055, 0.028, 0.3), accentM, 0.02, 0.458, 0); }
    if (pal.gear === 'shell' || pal.gear === 'rain') { add(new THREE.BoxGeometry(0.46, 0.028, 0.07), darkM, -0.05, 0.445, 0.2); add(new THREE.BoxGeometry(0.46, 0.028, 0.07), darkM, -0.05, 0.445, -0.2); }
    // Head with a simple face, hair, and gear-dependent head cover.
    const head = add(new THREE.SphereGeometry(0.155, 16, 12), skinM, 0.61, 0.305, 0.01); head.scale.set(1.06, 0.98, 0.94);
    const jaw = add(new THREE.SphereGeometry(0.12, 12, 9), skinM, 0.535, 0.275, 0.01); jaw.scale.set(0.95, 0.86, 0.92);
    add(new THREE.SphereGeometry(0.036, 8, 6), skinM, 0.63, 0.45, 0.0).scale.set(0.7, 1.12, 0.82);
    for (const sz of [-1, 1]) {
      add(new THREE.SphereGeometry(0.031, 8, 6), skinM, 0.6, 0.3, sz * 0.145).scale.set(0.72, 1.0, 0.5);
      add(new THREE.SphereGeometry(0.02, 8, 6), darkM, 0.672, 0.43, sz * 0.058).scale.set(1, 0.55, 1.1);
      add(new THREE.BoxGeometry(0.045, 0.012, 0.012), hairM, 0.675, 0.455, sz * 0.062);
    }
    add(new THREE.BoxGeometry(0.016, 0.012, 0.075), st(0x6a3a34, { roughness: 0.7 }), 0.585, 0.44, 0);
    const hair = add(new THREE.SphereGeometry(0.162, 14, 10), capM, 0.585, 0.345, 0.01); hair.scale.set(1.06, 0.78, 1.0);
    if (pal.gear === 'turnout') { const brim = add(new THREE.CylinderGeometry(0.2, 0.21, 0.03, 14), capM, 0.6, 0.415, 0.01); brim.rotation.z = 0.05; }
    // Arms: upper arm, elbow, forearm, sleeve stripe and hand.
    const armGroups = [];
    for (const sz of [-1, 1]) {
      const ag = new THREE.Group(); ag.position.set(0.27, 0.27, sz * 0.255); g.add(ag);
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.24, 5, 10), jacketM); upper.position.set(-0.13, -0.015, sz * 0.075); upper.rotation.set(0, 0, Math.PI / 2 - 0.12); ag.add(upper);
      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), jacketM); elbow.position.set(-0.27, -0.045, sz * 0.09); ag.add(elbow);
      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 5, 10), jacketM); fore.position.set(-0.4, -0.06, sz * 0.085); fore.rotation.set(0, 0, Math.PI / 2 - 0.05); ag.add(fore);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.05, 10), accentM); sleeve.position.set(-0.3, -0.05, sz * 0.085); sleeve.rotation.z = Math.PI / 2; ag.add(sleeve);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), skinM); hand.position.set(-0.54, -0.065, sz * 0.07); hand.scale.set(1.25, 0.66, 0.95); ag.add(hand);
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.04, 4, 6), skinM); thumb.position.set(-0.52, -0.03, sz * 0.03); thumb.rotation.z = 0.7; ag.add(thumb);
      armGroups.push(ag);
    }
    // Legs: thigh, knee, shin and a rounded boot.
    for (const sz of [-1, 1]) {
      const thigh = add(new THREE.CapsuleGeometry(0.088, 0.28, 5, 12), pantsM, -0.48, 0.225, sz * 0.125, 0, 0, Math.PI / 2); thigh.scale.set(1, 1, 1.12);
      add(new THREE.SphereGeometry(0.085, 10, 8), pantsM, -0.68, 0.215, sz * 0.13);
      add(new THREE.CapsuleGeometry(0.07, 0.26, 5, 10), pantsM, -0.85, 0.2, sz * 0.13, 0, 0, Math.PI / 2);
      if (pal.gear === 'turnout') { add(new THREE.CylinderGeometry(0.082, 0.082, 0.062, 10), accentM, -0.55, 0.225, sz * 0.128, 0, 0, Math.PI / 2); add(new THREE.CylinderGeometry(0.075, 0.075, 0.055, 10), accentM, -0.9, 0.2, sz * 0.13, 0, 0, Math.PI / 2); }
      const boot = add(new THREE.CapsuleGeometry(0.068, 0.11, 5, 10), bootM, -1.04, 0.175, sz * 0.13, 0, 0, Math.PI / 2); boot.scale.set(1, 0.82, 1.04);
      add(new THREE.SphereGeometry(0.066, 10, 8), bootM, -1.13, 0.15, sz * 0.13).scale.set(1.15, 0.8, 0.92);
    }
    if (!delivered) {
      g.userData.arm = armGroups[1];
    } else {
      // Thermal blanket draped over the body, head left clear.
      const blanketMat = new THREE.MeshStandardMaterial({ color: 0xd8c48e, roughness: 0.95, emissive: 0x3a3322, emissiveIntensity: 0.25 });
      const bl = add(new THREE.CapsuleGeometry(0.26, 0.62, 6, 14), blanketMat, -0.34, 0.34, 0); bl.rotation.z = Math.PI / 2; bl.scale.set(1, 0.62, 1.12);
      const fold = add(new THREE.CapsuleGeometry(0.13, 0.34, 5, 10), blanketMat, -0.42, 0.42, 0.16, 0, 0.2, Math.PI / 2); fold.scale.set(1, 0.55, 1);
    }
    if (!delivered) {
      // Wound spot and step bandages line up with the rebuilt body.
      const w = spec && spec.wound;
      const region = w ? w.region : 'leg';
      const rpos = { thigh: [-0.44, 0.4, 0.125], leg: [-0.85, 0.38, 0.13], arm: [-0.14, 0.32, -0.34], chest: [0.15, 0.49, 0.02], head: [0.61, 0.47, 0.02] }[region] || [-0.44, 0.4, 0.125];
      const spot = add(new THREE.SphereGeometry(0.105, 10, 8), new THREE.MeshBasicMaterial({ color: 0xd83a2a }), rpos[0], rpos[1], rpos[2]); spot.scale.set(1.35, 0.42, 1.05);
      add(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0x7e1c12 }), rpos[0], rpos[1] + 0.02, rpos[2]).scale.set(1.2, 0.4, 1);
      g.userData.woundSpot = spot;
      const bandages = [];
      const stepN = w ? w.steps.length : 0;
      const wrapCols = [0xf4edda, 0xe5dac0, 0xcab992];
      for (let k = 0; k < stepN; k++) {
        const b = new THREE.Group();
        const mat = std(wrapCols[k % 3], { roughness: 0.9, emissive: 0x3a3428, emissiveIntensity: 0.35 });
        if (region === 'thigh' || region === 'leg') {
          const cx = region === 'thigh' ? -0.44 : -0.85, cy = region === 'thigh' ? 0.225 : 0.2, rad = (region === 'thigh' ? 0.102 : 0.084) + k * 0.016;
          const wrap = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.17 + k * 0.035, 12), mat);
          wrap.rotation.z = Math.PI / 2; wrap.position.set(cx - k * 0.035, cy, 0.127); b.add(wrap);
          const wrap2 = wrap.clone(); wrap2.position.z = -0.127; b.add(wrap2);
          if (k === stepN - 1) { const bl = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.42, 5, 12), mat); bl.rotation.z = Math.PI / 2; bl.position.set(-0.72, 0.3, 0); bl.scale.set(1, 0.5, 1.06); b.add(bl); }
        } else if (region === 'arm') {
          const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.068 + k * 0.012, 0.068 + k * 0.012, 0.17 + k * 0.04, 10), mat);
          wrap.rotation.z = Math.PI / 2; wrap.position.set(-0.14 - k * 0.02, 0.21, -0.34); b.add(wrap);
          const pad = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.045, 0.13), mat); pad.position.set(-0.14, 0.3, -0.34); b.add(pad);
          if (k === stepN - 1) { const sl = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.34, 5, 10), mat); sl.rotation.set(0, 0, 0.75); sl.position.set(-0.02, 0.34, -0.2); b.add(sl); }
        } else if (region === 'chest') {
          const pad = new THREE.Mesh(new THREE.BoxGeometry(0.24 + k * 0.05, 0.045, 0.3 + k * 0.05), mat); pad.position.set(0.15, 0.478 + k * 0.012, 0.02); pad.rotation.x = 0.06; b.add(pad);
          if (k === stepN - 1) { const bl = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.36, 5, 12), mat); bl.rotation.z = Math.PI / 2; bl.position.set(-0.36, 0.36, 0); bl.scale.set(1, 0.56, 1.08); b.add(bl); }
        } else {
          const wrap = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 10), mat); wrap.position.set(0.61, 0.36, 0.01); wrap.scale.set(1.12, 0.72, 1.0); b.add(wrap);
          if (k === stepN - 1) { const bl = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.36, 5, 12), mat); bl.rotation.z = Math.PI / 2; bl.position.set(-0.36, 0.36, 0); bl.scale.set(1, 0.56, 1.08); b.add(bl); }
        }
        b.visible = false; g.add(b); bandages.push(b);
      }
      g.userData.bandages = bandages;
    }
    g.userData.phase = index * 1.9;
    return g;
  }

  // A panicked swimmer: only head, shoulders, and arms show above the waterline.
  makeSwimmerGroup(index, spec) {
    const g = new THREE.Group();
    const flat = (c) => new THREE.MeshBasicMaterial({ color: c });
    const pal = [{ suit: 0xb86a2e, vest: 0xe08a2e, cap: 0xd9a23a }, { suit: 0x3d6270, vest: 0x2f3f48, cap: 0x33443a }][index % 2];
    const suit = flat(pal.suit), skin = flat(0xc08a66), capM = flat(pal.cap), vestM = flat(pal.vest), dark = flat(0x23272a);
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
    const torso = add(new THREE.CapsuleGeometry(0.205, 0.36, 6, 12), suit, 0, -0.03, 0); torso.scale.set(1.16, 1, 0.78);
    const vest = add(new THREE.CapsuleGeometry(0.17, 0.26, 5, 10), vestM, 0, -0.01, 0.03); vest.scale.set(1.2, 0.86, 0.82);
    add(new THREE.BoxGeometry(0.3, 0.035, 0.02), flat(0xf2ead4), 0, 0.03, -0.16);
    for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.045, 0.3, 0.03), dark, sx * 0.12, 0, -0.17, 0, 0, sx * 0.18);
    add(new THREE.CylinderGeometry(0.055, 0.066, 0.1, 10), skin, 0, 0.22, 0.01);
    const head = add(new THREE.SphereGeometry(0.165, 16, 12), skin, 0, 0.35, 0.015); head.scale.set(1.02, 1.05, 0.94);
    add(new THREE.SphereGeometry(0.12, 12, 9), skin, 0, 0.3, -0.025).scale.set(0.92, 0.82, 0.9);
    add(new THREE.SphereGeometry(0.03, 8, 6), skin, 0, 0.345, -0.15);
    for (const sx of [-1, 1]) add(new THREE.SphereGeometry(0.02, 8, 6), dark, sx * 0.058, 0.385, -0.14).scale.set(1, 1.05, 0.55);
    add(new THREE.BoxGeometry(0.07, 0.012, 0.015), flat(0x6a3a34), 0, 0.285, -0.15);
    const cap = add(new THREE.SphereGeometry(0.178, 16, 10), capM, 0, 0.405, 0.02); cap.scale.set(1.03, 0.62, 1.02);
    const arms = [];
    for (const sx of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(sx * 0.3, 0.19, 0);
      arm.add(new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), suit));
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.22, 5, 8), suit); upper.position.y = 0.14; arm.add(upper);
      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.043, 0.2, 5, 8), suit); fore.position.y = 0.36; arm.add(fore);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), skin); hand.position.y = 0.5; hand.scale.set(1, 1.15, 0.8); arm.add(hand);
      g.add(arm); arms.push(arm);
    }
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.09, 10, 24), flat(0xff8a2e)); collar.rotation.x = Math.PI / 2; collar.position.y = 0.09; collar.visible = false; g.add(collar);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.435, 0.03, 8, 24), flat(0xf4f0e4)); band.rotation.x = Math.PI / 2; band.position.y = 0.14; band.visible = false; g.add(band);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.028, 8, 24), flat(0xffe08a)); strap.rotation.x = Math.PI / 2; strap.position.y = 0.04; strap.visible = false; g.add(strap);
    g.userData = { water: true, arms, collar, band, strap, calm: false, phase: index * 1.7, bandages: [], woundSpot: null };
    return g;
  }

  makeMound(spec) {
    const g = new THREE.Group();
    if (spec.buried === 'rubble') {
      const conc = std(0x7d8288, { roughness: 0.95, flatShading: true });
      for (let i = 0; i < 5; i++) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(1.35 - i * 0.16, 0.26, 0.95 - i * 0.07), conc);
        b.position.set((i % 2 ? 0.28 : -0.22), 0.14 + i * 0.17, (i % 3 - 1) * 0.2); b.rotation.set(0.1 * (i - 1), i * 0.62, 0.16 * (i - 1)); g.add(b);
      }
      const rb = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.15, 4), std(0x4c3a30, { roughness: 0.6, metalness: 0.5 })); rb.position.set(0.24, 0.66, 0.1); rb.rotation.z = 0.9; g.add(rb);
    } else {
      const snow = std(0xeef5fb, { roughness: 0.94, emissive: 0x2a3a48, emissiveIntensity: 0.16 });
      const m1 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), snow); m1.scale.set(1.2, 0.36, 0.92); m1.position.y = 0.12; g.add(m1);
      const m2 = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 8), snow); m2.scale.set(1.2, 0.42, 0.85); m2.position.set(0.78, 0.09, 0.22); g.add(m2);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.2, 4, 6), std(0xb98562, { roughness: 0.9 })); arm.position.set(0.08, 0.4, -0.14); arm.rotation.z = -0.55; g.add(arm);
    }
    const beacon = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: 0xffc36a, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    beacon.position.set(0, 1.25, 0); beacon.scale.set(2.4, 2.4, 1); g.add(beacon); g.userData.beacon = beacon;
    return g;
  }
  revealBuried(i) {
    const g = this.survivorGroups && this.survivorGroups[i]; if (!g) return;
    g.visible = true;
    const m = this.buriedMounds && this.buriedMounds[i];
    if (m) { this.scene.remove(m); this.buriedMounds[i] = null; const x = g.position.x, z = g.position.z; this.spawnFlash(x, this.terrainY(x, z) + 0.5, z, 0xffe2a8, 2.4, 0.3); this.spawnSparks(x, this.terrainY(x, z) + 0.4, z, 0xf0f4ff, 14); }
  }

  buildSurvivors() {
    this.survivorGroups = [];
    this.cfg.survivors.forEach((spec, i) => {
      const [x, z] = spec.pos;
      let g;
      if (spec.water) {
        g = this.makeSwimmerGroup(i, spec);
        g.position.set(x, this.waterY != null ? this.waterY : 0, z); g.rotation.y = 0.5 + i * 1.3;
      } else {
        g = this.makeSurvivorGroup(i, false, spec);
        const gy = this.terrainY(x, z);
        g.position.set(x, gy + 0.02, z); g.rotation.y = 0.7 + i * 1.9;
      }
      this.scene.add(g); this.survivorGroups.push(g);
      if (spec.buried) {
        g.visible = false;
        const mound = this.makeMound(spec);
        mound.position.set(x, this.terrainY(x, z), z); mound.rotation.y = 0.4 + i * 1.1;
        if (spec.buried === 'rubble') { this.scene.add(mound); this.buriedMounds[i] = mound; }
        else { // snow mound follows the terrain, keep it as a sibling
          mound.position.y += 0.02; this.scene.add(mound); this.buriedMounds[i] = mound;
        }
      }
      const beacon = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: spec.water ? 0x9fe8f4 : 0xffc36a, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false }));
      beacon.position.set(0, spec.water ? 0.78 : 0.95, 0); beacon.scale.set(2.4, 2.4, 1); g.add(beacon); g.userData.beacon = beacon;
      g.userData.water = !!spec.water;
    });
  }

  // done = number of care steps finished (0..steps). Drives bandages, collar, strap.
  setTreatment(i, done) {
    const g = this.survivorGroups && this.survivorGroups[i]; if (!g) return;
    const u = g.userData; done = Math.max(0, done | 0);
    if (u.water) {
      u.calm = done >= 1;
      if (u.collar) u.collar.visible = done >= 2;
      if (u.band) u.band.visible = done >= 2;
      if (u.strap) u.strap.visible = done >= 3;
    } else {
      if (u.woundSpot) u.woundSpot.visible = done < 1;
      if (u.bandages) u.bandages.forEach((b, k) => { b.visible = k < done; });
    }
  }

  splashFx(x, z, strength = 1) {
    const y = this.waterY != null ? this.waterY : this.terrainY(x, z);
    this.spawnBurst({ x, z, y, radius: 1.5 * strength, def: { particle: 'water', color: 0xcfefff } });
  }

  /* ---------------- allied airmen and hostile fighters ---------------- */
  buildForces() {
    this.allyGroups = []; this.enemyGroups = [];
    const mk = (spec, isEnemy, i, list) => {
      const f = this.makeFighter(spec, isEnemy, i);
      const gy = this.terrainY(spec.pos[0], spec.pos[1]);
      f.position.set(spec.pos[0], gy, spec.pos[1]);
      f.rotation.y = isEnemy ? Math.PI : (i === 0 ? 0.22 : i === 1 ? -0.18 : i === 2 ? 0.04 : -0.3);
      f.userData.groundY = gy;
      const blob = new THREE.Mesh(new THREE.CircleGeometry(0.44, 14), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }));
      blob.rotation.x = -Math.PI / 2; blob.position.set(spec.pos[0], gy + 0.035, spec.pos[1]); blob.renderOrder = 1; this.scene.add(blob); f.userData.blob = blob;
      this.scene.add(f); list.push(f);
    };
    // You are the only rescuer on the ground. No friendly gunfighters stand in the scene.
    (this.cfg.hostiles || []).forEach((h, i) => mk(h, true, i, this.enemyGroups));
  }

  makeFighter(spec, isEnemy, index) {
    const g = new THREE.Group(); g.rotation.order = 'YXZ';
    const role = isEnemy ? 'HOSTILE' : spec.role;
    const pal = {
      CRO: { suit: 0x7a7250, pants: 0x5d5740, hat: 0x8c2634, band: 0xe8a33d },
      CCT: { suit: 0x667a6e, pants: 0x4c5c54, hat: 0x74828e, band: 0x7dd8c7 },
      SF: { suit: 0x445d7a, pants: 0x33465c, hat: 0x2a4c70, band: 0x6fa8e8 },
      SR: { suit: 0x647549, pants: 0x4e5b3d, hat: 0x62754b, band: 0xa8c784 },
      HOSTILE: { suit: 0x4c473a, pants: 0x36332b, hat: 0x3a3e32, band: 0xb13a2c }
    }[role] || { suit: 0x555555, pants: 0x3a3a3a, hat: 0x333333, band: 0xcccccc };
    // Flat, unlit colors keep the squad readable beside the task light.
    const fm = (c) => new THREE.MeshBasicMaterial({ color: c });
    const suit = fm(pal.suit), pants = fm(pal.pants), hat = fm(pal.hat), skin = fm(0xb98562), dark = fm(0x15171b);
    const band = fm(pal.band), vestM = fm(isEnemy ? 0x34322a : 0x2f363f);
    const put = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
    for (const sx of [-0.13, 0.13]) { put(new THREE.CapsuleGeometry(0.095, 0.6, 4, 8), pants, sx, 0.5, 0); put(new THREE.BoxGeometry(0.19, 0.12, 0.3), dark, sx, 0.06, -0.04); }
    const torso = put(new THREE.CapsuleGeometry(0.21, 0.42, 5, 10), suit, 0, 1.16, 0); torso.scale.set(1.12, 1, 0.82);
    put(new THREE.BoxGeometry(0.46, 0.4, 0.27), vestM, 0, 1.2, 0);
    put(new THREE.BoxGeometry(0.12, 0.07, 0.06), band, 0, 1.36, -0.165);
    put(new THREE.CylinderGeometry(0.078, 0.082, 0.07, 8), band, 0.3, 1.33, 0, 0, 0, 0.2); put(new THREE.CylinderGeometry(0.078, 0.082, 0.07, 8), band, -0.3, 1.33, 0, 0, 0, -0.2);
    put(new THREE.SphereGeometry(0.145, 12, 10), skin, 0, 1.7, 0).scale.set(1, 1.02, 0.96);
    if (isEnemy) {
      const wrap = put(new THREE.SphereGeometry(0.15, 12, 8), fm(0x1c1a17, 0.2), 0, 1.66, -0.01); wrap.scale.set(1.02, 0.72, 1.0);
      const helm = put(new THREE.SphereGeometry(0.175, 12, 8), hat, 0, 1.77, 0); helm.scale.set(1.04, 0.72, 1.08);
    } else {
      const beret = put(new THREE.SphereGeometry(0.165, 12, 8), hat, 0.01, 1.79, 0.01); beret.scale.set(1.04, 0.52, 1.06); beret.rotation.z = -0.14;
      if (role === 'SR') { const hood = put(new THREE.SphereGeometry(0.19, 10, 8), fm(0x3f4a30, 0.22), 0, 1.74, 0.03); hood.scale.set(1.15, 0.8, 1.0); }
    }
    if (role === 'CCT') {
      put(new THREE.BoxGeometry(0.3, 0.38, 0.16), fm(0x343c36, 0.22), 0, 1.22, 0.21);
      put(new THREE.CylinderGeometry(0.012, 0.012, 0.78, 5), dark, 0.15, 1.7, 0.24);
      put(new THREE.BoxGeometry(0.05, 0.03, 0.02), new THREE.MeshBasicMaterial({ color: 0x7de6d2, toneMapped: false }), 0.15, 1.98, 0.24);
    }
    for (const sx of [-1, 1]) {
      put(new THREE.CapsuleGeometry(0.072, 0.3, 4, 8), suit, sx * 0.27, 1.2, -0.14, 1.32, sx * -0.28, 0);
      put(new THREE.SphereGeometry(0.072, 8, 6), dark, sx * 0.12, 1.2, -0.36);
    }
    const rifle = new THREE.Group(); rifle.position.set(0.13, 1.21, -0.34); g.add(rifle);
    const rmetal = fm(0x2c3237), rtan = fm(isEnemy ? 0x5a4a34 : 0x8a7350);
    const rput = (geo, mat, x, y, z, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; rifle.add(m); return m; };
    rput(new THREE.BoxGeometry(0.05, 0.065, 0.34), rmetal, 0, 0, -0.08);
    rput(new THREE.BoxGeometry(0.045, 0.052, 0.2), rtan, 0, 0.002, -0.33);
    rput(new THREE.CylinderGeometry(0.013, 0.013, 0.34, 6), rmetal, 0, 0.012, -0.55, Math.PI / 2);
    rput(new THREE.BoxGeometry(0.036, 0.12, 0.06), rmetal, 0, -0.09, -0.03, 0.2);
    rput(new THREE.BoxGeometry(0.046, 0.085, 0.16), rmetal, 0, -0.006, 0.16);
    if (role === 'SR') rput(new THREE.CylinderGeometry(0.022, 0.022, 0.3, 6), rmetal, 0.04, 0.07, -0.14, Math.PI / 2);
    const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.012, -0.72); rifle.add(muzzle);
    g.userData = { muzzle, role, isEnemy, dead: false, deadT: 0, hit: 0, fallSign: index % 2 ? 1 : -1 };
    return g;
  }

  fighterMuzzle(kind, i, out) {
    const f = (kind === 'enemy' ? this.enemyGroups : this.allyGroups)[i];
    if (!f) return out;
    return f.userData.muzzle.getWorldPosition(out);
  }

  // While towing a survivor through deep water the hands are on them, not in a carry rig.
  setTowing(on, index = 0) {
    on = !!on;
    if (on) {
      const suits = [0xc27a3a, 0x4f7a8a, 0x8a6a4e, 0x6f5a49], caps = [0xe0a13a, 0x33443a, 0x3a6a8a, 0x6a2d2a];
      if (this.towCapMat) this.towCapMat.color.setHex(caps[index % caps.length]);
      if (this.towArmMat) this.towArmMat.color.setHex(suits[index % suits.length]);
    }
    if (this._towing === on) return; this._towing = on;
    if (this.rigCarry) this.rigCarry.visible = this._carryOn && !on;
    if (this.rigTow) this.rigTow.visible = on;
    this.syncRig();
  }
  hideSurvivor(i) { const g = this.survivorGroups[i]; if (g) g.visible = false; }
  dropDelivered(i, rot) {
    const g = this.makeSurvivorGroup(i, true);
    const ang = (i * 2.1 + 0.6), rad = 1.65 + (i % 2) * 0.55;
    const x = this.cfg.lz.x + Math.cos(ang) * rad, z = this.cfg.lz.z + Math.sin(ang) * rad;
    g.position.set(x, this.terrainY(x, z) + 0.03, z); g.rotation.y = rot;
    this.scene.add(g); return g;
  }

  /* ---------------- combat effects ---------------- */
  spawnTracer(ax, ay, az, bx, by, bz, color = 0xffd58a, rad = 0.028) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz);
    if (len < 0.05) return;
    if (!this._up) this._up = new THREE.Vector3(0, 1, 0);
    const geo = new THREE.CylinderGeometry(rad, rad, len, 5, 1, true);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const m = new THREE.Mesh(geo, mat); m.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    m.quaternion.setFromUnitVectors(this._up, this._dir ? this._dir.set(dx / len, dy / len, dz / len) : (this._dir = new THREE.Vector3(dx / len, dy / len, dz / len)));
    m.frustumCulled = false; this.scene.add(m);
    this.effects.push({ kind: 'tracer', mesh: m, mat, life: 0, max: 0.085 });
  }

  spawnFlash(x, y, z, color = 0xffd27a, size = 0.6, life = 0.07) {
    const mat = new THREE.SpriteMaterial({ map: this.glowTex, color, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
    const sprite = new THREE.Sprite(mat); sprite.position.set(x, y, z); sprite.scale.setScalar(size); this.scene.add(sprite);
    this.effects.push({ kind: 'muzzle', sprite, mat, life: 0, max: life, scale: size });
  }

  spawnSparks(x, y, z, color = 0xffc070, n = 8) {
    n = Math.max(4, Math.round(n * this.qMul));
    const arr = new Float32Array(n * 3), vel = new Float32Array(n * 3), rng = this.rng;
    for (let i = 0; i < n; i++) {
      const a = rng() * 6.28, sp = rng.range(1.2, 4.2);
      vel[i * 3] = Math.cos(a) * sp; vel[i * 3 + 1] = rng.range(1.0, 4.5); vel[i * 3 + 2] = Math.sin(a) * sp;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const mat = new THREE.PointsMaterial({ color, size: 0.12, map: this.glowTex, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    const points = new THREE.Points(geo, mat); points.frustumCulled = false; points.position.set(x, y, z); this.scene.add(points);
    this.effects.push({ kind: 'burst', points, geo, mat, arr, vel, count: n, life: 0, max: 0.38, gravity: 6 });
  }

  airStrikeFx(x, z) {
    const y = Math.max(this.terrainY(x, z), this.waterY != null ? this.waterY : -999);
    for (let i = 0; i < 3; i++) {
      const ox = (i - 1) * 1.15, oz = i === 1 ? 0.5 : -0.45;
      this.spawnBurst({ x: x + ox, z: z + oz, y, radius: 2.3, def: { particle: 'fire', color: 0xffb050 } });
    }
    for (let i = 0; i < 4; i++) {
      const ox = (i - 1.5) * 0.5;
      this.spawnTracer(x + ox + 2.2, 26 + i * 1.1, z + 8 + i * 0.9, x + ox, y + 0.55, z, 0xffe2a0, 0.085);
    }
    this.spawnFlash(x, y + 1.1, z, 0xffb050, 5.2, 0.3);
    this.flash = Math.max(this.flash, 0.16);
  }

  /* ---------------- strikes ---------------- */
  addStrike(x, z, type, warn, radius, dmg) {
    const def = STRIKE_DEFS[type] || STRIKE_DEFS.ember;
    const y = Math.max(this.terrainY(x, z), this.waterY != null ? this.waterY : -999) + 0.09;
    const ringMat = new THREE.MeshBasicMaterial({ color: def.ring, transparent: true, opacity: 0.88, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false });
    const discMat = new THREE.MeshBasicMaterial({ color: def.ring, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.0, 64), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.set(x, y, z); ring.scale.setScalar(radius); ring.renderOrder = 3; this.scene.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.93, 40), discMat); disc.rotation.x = -Math.PI / 2; disc.position.set(x, y - 0.02, z); disc.scale.setScalar(radius); disc.renderOrder = 2; this.scene.add(disc);
    const s = { x, z, y, type, def, warn, total: warn, radius, dmg, remaining: warn, ring, disc, ringMat, discMat, seed: this.strikeCount * 1.7 };
    this.strikeCount++; this.strikes.push(s);
    return s;
  }

  triggerStrike(s) {
    this.flash = Math.max(this.flash, s.def.flash);
    this.spawnBurst(s);
    if (this.onStrikeDetonate) this.onStrikeDetonate({ x: s.x, z: s.z, y: s.y, type: s.type, radius: s.radius, damage: s.dmg, def: s.def });
  }

  spawnBurst(s) {
    const def = s.def, kind = def.particle, additive = kind === 'fire' || kind === 'spark';
    const count = Math.max(12, Math.round(30 * this.qMul));
    const arr = new Float32Array(count * 3), vel = new Float32Array(count * 3);
    const rng = this.rng, R = s.radius;
    for (let i = 0; i < count; i++) {
      const a = rng() * 6.28, rr = Math.sqrt(rng()) * R * 0.55;
      arr[i * 3] = s.x + Math.cos(a) * rr; arr[i * 3 + 1] = s.y + 0.25 + rng() * 0.9; arr[i * 3 + 2] = s.z + Math.sin(a) * rr;
      const sp = (kind === 'fire' || kind === 'spark') ? rng.range(1.4, R * 2.1) : rng.range(0.8, R * 1.5);
      vel[i * 3] = Math.cos(a) * sp; vel[i * 3 + 1] = (kind === 'fire' || kind === 'spark' ? rng.range(2.6, 7.5) : rng.range(1.8, 5.2)); vel[i * 3 + 2] = Math.sin(a) * sp;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const mat = new THREE.PointsMaterial({ color: def.color, size: kind === 'snow' ? 0.26 : kind === 'dust' ? 0.24 : 0.2, map: this.glowTex, transparent: true, opacity: 0.95, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true });
    const points = new THREE.Points(geo, mat); points.frustumCulled = false; points.position.set(s.x, s.y, s.z);
    // keep particle offsets local to the impact origin
    for (let i = 0; i < count; i++) { arr[i * 3] -= s.x; arr[i * 3 + 1] -= s.y; arr[i * 3 + 2] -= s.z; }
    geo.attributes.position.needsUpdate = true; this.scene.add(points);
    this.effects.push({ kind: 'burst', points, geo, mat, arr, vel, count, life: 0, max: kind === 'fire' ? 1.15 : 0.95, gravity: (kind === 'fire' || kind === 'spark' || kind === 'water') ? 7.5 : 2.8 });
    const ringMat = new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.0, 64), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.set(s.x, s.y + 0.12, s.z); ring.scale.setScalar(R * 0.35); ring.renderOrder = 4; this.scene.add(ring);
    this.effects.push({ kind: 'ring', mesh: ring, mat: ringMat, life: 0, max: 0.6, radius: R });
    const sm = new THREE.SpriteMaterial({ map: this.glowTex, color: def.color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const sprite = new THREE.Sprite(sm); sprite.position.set(s.x, s.y + R * 0.5, s.z); sprite.scale.setScalar(R * 1.5); this.scene.add(sprite);
    this.effects.push({ kind: 'sprite', sprite, mat: sm, life: 0, max: 0.42, scale: R * 1.8 });
    const light = new THREE.PointLight(def.color, kind === 'fire' ? 58 : 30, R * 8.5, 2); light.position.set(s.x, s.y + 1.3, s.z); this.scene.add(light);
    this.effects.push({ kind: 'light', light, life: 0, max: 0.38, baseI: light.intensity });
  }

  updateEffects(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i]; e.life += dt; const k = clamp(e.life / e.max, 0, 1);
      if (e.kind === 'burst') {
        for (let j = 0; j < e.count; j++) {
          const o = j * 3;
          e.vel[o + 1] -= e.gravity * dt;
          e.arr[o] += e.vel[o] * dt; e.arr[o + 1] += e.vel[o + 1] * dt; e.arr[o + 2] += e.vel[o + 2] * dt;
        }
        e.geo.attributes.position.needsUpdate = true; e.mat.opacity = 0.95 * Math.pow(1 - k, 1.2); e.mat.size = (e.mat.userData.base || (e.mat.userData.base = e.mat.size)) * (1 + k * 0.8);
      } else if (e.kind === 'ring') {
        e.mesh.scale.setScalar(e.radius * (0.35 + 1.3 * k)); e.mat.opacity = 0.85 * Math.pow(1 - k, 1.4);
      } else if (e.kind === 'sprite') {
        e.sprite.scale.setScalar(e.scale * (0.55 + 0.9 * k)); e.mat.opacity = 0.9 * Math.pow(1 - k, 2);
      } else if (e.kind === 'tracer') {
        e.mat.opacity = 0.95 * (1 - k);
      } else if (e.kind === 'muzzle') {
        e.sprite.scale.setScalar(e.scale * (1 + 0.5 * k)); e.mat.opacity = 1 - k;
      } else if (e.kind === 'light') {
        e.light.intensity = e.baseI * Math.pow(1 - k, 2);
      }
      if (k >= 1) {
        if (e.kind === 'burst') { this.scene.remove(e.points); e.geo.dispose(); e.mat.dispose(); }
        else if (e.kind === 'ring') { this.scene.remove(e.mesh); e.mesh.geometry.dispose(); e.mat.dispose(); }
        else if (e.kind === 'tracer') { this.scene.remove(e.mesh); e.mesh.geometry.dispose(); e.mat.dispose(); }
        else if (e.kind === 'sprite' || e.kind === 'muzzle') { this.scene.remove(e.sprite); e.mat.dispose(); }
        else if (e.kind === 'light') { this.scene.remove(e.light); }
        this.effects.splice(i, 1);
      }
    }
  }

  /* ---------------- per-frame world update ---------------- */
  update(dt, t) {
    this.time = t;
    const cam = this.camera, cp = cam.position;
    this.sky.position.copy(cp);
    const su = this.sky.material.uniforms; su.uTime.value = t; su.uFlash.value = this.flash;
    this.flash = Math.max(0, this.flash - dt * 1.9);
    if (this.water) { this.water.material.uniforms.uTime.value = t; this.water.material.uniforms.uCam.value.copy(cp); }
    if (this.floodMesh) { const f = this.cfg.flood; this.floodY = Math.min(f.max, f.start + f.rate * t); this.floodMesh.position.y = this.floodY + Math.sin(t * 1.3) * 0.012; }
    if (this.fireFrontGroup) {
      const ff = this.cfg.fireFront; this.fireFrontZ = Math.min(ff.maxZ, ff.start + ff.speed * t);
      this.fireFrontGroup.position.z = this.fireFrontZ;
      const fl = 0.86 + 0.12 * Math.sin(t * 8.5) + 0.05 * Math.sin(t * 21.0);
      this.fireWalls[0].material.opacity = Math.min(1, fl); this.fireWalls[1].material.opacity = 0.5 + 0.1 * Math.sin(t * 6.3 + 1.2);
      for (let i = 0; i < this.fireGlow.length; i++) { const sp = this.fireGlow[i]; sp.material.opacity = 0.34 + 0.18 * Math.sin(t * 7.1 + i * 1.7); sp.scale.y = 5.6 + 1.1 * Math.sin(t * 5.4 + i); }
      this.fireLight.intensity = 42 + 12 * Math.sin(t * 9.2);
    }
    if (this.buriedMounds) for (let i = 0; i < this.buriedMounds.length; i++) { const m = this.buriedMounds[i]; if (!m) continue; const b = m.userData.beacon; if (b) { const sc = 2.2 + 0.35 * Math.sin(t * 3.1 + i); b.scale.set(sc, sc, 1); b.material.opacity = 0.42 + 0.2 * Math.sin(t * 3.6 + i); } }

    // landing zone pulse
    const lp = this.lzParts, pulse = 0.5 + 0.5 * Math.sin(t * 2.6), active = this.lzActive;
    lp.ring.scale.setScalar(4.1 * (1 + 0.018 * Math.sin(t * 2.2))); lp.ringMat.opacity = (active ? 0.9 : 0.64) + 0.12 * pulse;
    lp.ring2.rotation.z = t * 0.22; lp.ring2Mat.opacity = 0.45 + 0.25 * pulse;
    const lzMul = this.lzMul || 1;
    lp.beamMat.opacity = (active ? 0.09 + 0.025 * pulse : 0.036 + 0.01 * pulse) * lzMul;
    lp.flareMat.opacity = (active ? 0.62 + 0.08 * pulse : 0.4 + 0.07 * pulse) * lzMul;
    lp.flare.scale.setScalar(active ? 3.25 + 0.35 * pulse : 2.7 + 0.2 * pulse);
    lp.light.intensity = (active ? 16 + 3 * pulse : 8 + 2 * pulse) * lzMul;

    // survivors: beacons, plus swimmer panic and bob
    if (this.survivorGroups) for (const g of this.survivorGroups) {
      if (!g.visible) continue;
      const u = g.userData, b = u.beacon;
      if (u.water) {
        const panic = !u.calm, wy = this.waterY != null ? this.waterY : 0;
        g.position.y = wy + Math.sin(t * 2.2 + u.phase) * 0.06 - (panic ? 0.03 : 0);
        g.rotation.z = panic ? Math.sin(t * 7.5 + u.phase) * 0.1 : Math.sin(t * 2.0 + u.phase) * 0.04;
        g.rotation.x = panic ? Math.sin(t * 5.1 + u.phase) * 0.05 : 0;
        if (u.arms) {
          // Panicked: both hands wave above the water. Calm: arms rest out on the collar.
          const a = panic ? 0.55 + Math.sin(t * 8.5 + u.phase) * 0.32 : 1.12;
          const b = panic ? 0.55 + Math.cos(t * 7.8 + u.phase + 0.6) * 0.32 : 1.12;
          u.arms[0].rotation.z = a; u.arms[1].rotation.z = -b;
          u.arms[0].rotation.x = 0; u.arms[1].rotation.x = 0;
        }
      } else if (u.arm) {
        u.arm.rotation.z = -(0.18 + 0.11 * Math.sin(t * 4.6 + g.position.x));
        g.rotation.z = Math.sin(t * 15 + (u.phase || 0)) * 0.006;
      }
      if (b) { const sc = (u.water ? 1.9 : 2.2) + 0.38 * Math.sin(t * 3.1 + g.position.x); b.scale.set(sc, sc, 1); b.material.opacity = 0.5 + 0.22 * Math.sin(t * 3.4 + g.position.z); }
    }

    // allied airmen and hostile fighters
    if (this.allyGroups) for (const f of this.allyGroups) { f.rotation.z = Math.sin(t * 1.5 + f.position.x) * 0.01; f.position.y = f.userData.groundY + Math.sin(t * 1.9 + f.position.z) * 0.006; }
    if (this.enemyGroups) for (const f of this.enemyGroups) {
      const u = f.userData;
      if (u.hit > 0) u.hit -= dt;
      if (u.dead) {
        u.deadT += dt; const k = Math.min(1, u.deadT / 0.55), e = 1 - (1 - k) * (1 - k);
        f.rotation.x = -e * 1.42; f.rotation.z = Math.sin(k * 3.14) * 0.12 * (1 - k) * (u.fallSign || 1); f.position.y = (u.groundY || 0) - e * 0.04;
        if (u.blob) u.blob.visible = false;
      } else {
        f.rotation.z = Math.sin(t * 1.8 + f.position.x) * 0.014 + (u.hit > 0 ? (Math.random() - 0.5) * 0.09 * u.hit * 8 : 0);
      }
    }

    // static zones
    for (const zo of this.zones) {
      const p = 0.5 + 0.5 * Math.sin(t * 3.0 + zo.seed);
      zo.discMat.opacity = 0.13 + 0.07 * p; zo.ringMat.opacity = 0.5 + 0.25 * Math.sin(t * 4.2 + zo.seed);
      zo.ring.position.y = zo.y + 1.35 + Math.sin(t * 1.6 + zo.seed) * 0.32; zo.ring.scale.setScalar(zo.r * (0.24 + 0.06 * p));
      zo.glow.material.opacity = 0.24 + 0.12 * Math.sin(t * 5.2 + zo.seed);
      if (zo.light) zo.light.intensity = zo.baseI * (0.82 + 0.2 * Math.sin(t * 10.5 + zo.seed) + 0.08 * Math.sin(t * 23 + zo.seed * 2.1));
      if (zo.sparks) {
        const a = zo.sparks.arr, m = zo.sparks.meta;
        for (let j = 0; j < zo.sparks.n; j++) {
          const s = m[j]; s.age += dt;
          if (s.age > s.life) { s.age = 0; s.a = this.rng() * 6.28; s.rf = Math.sqrt(this.rng()); s.life = 1.1 + this.rng() * 1.5; s.sp = 0.5 + this.rng() * 1.1; s.sw = this.rng.range(-1.1, 1.1); s.rise = 0.5 + this.rng() * 1.5; }
          const f = s.age / s.life, ang = s.a + s.age * s.sw, rad = zo.r * (0.12 + 0.82 * s.rf) * (0.7 + 0.3 * f);
          a[j * 3] = zo.x + Math.cos(ang) * rad; a[j * 3 + 1] = zo.y + 0.12 + f * s.rise * s.sp; a[j * 3 + 2] = zo.z + Math.sin(ang) * rad;
        }
        zo.pts.geometry.attributes.position.needsUpdate = true;
      }
    }

    // strikes waiting to land
    for (let i = this.strikes.length - 1; i >= 0; i--) {
      const s = this.strikes[i]; s.remaining -= dt;
      const k = 1 - clamp(s.remaining / s.total, 0, 1);
      s.ring.scale.setScalar(s.radius * (1 + Math.sin(t * 16 + s.seed) * 0.028));
      s.ringMat.opacity = 0.68 + 0.26 * (0.5 + 0.5 * Math.sin(t * 19 + s.seed));
      s.disc.scale.setScalar(s.radius * (0.3 + 0.68 * k)); s.discMat.opacity = 0.08 + 0.34 * k;
      if (s.remaining <= 0) {
        this.scene.remove(s.ring, s.disc); s.ring.geometry.dispose(); s.disc.geometry.dispose(); s.ringMat.dispose(); s.discMat.dispose();
        this.strikes.splice(i, 1); this.triggerStrike(s);
      }
    }
    this.updateEffects(dt);

    // ambient weather
    const am = this.ambient;
    if (am) {
      if (am.type === 'rain') {
        const d = am.drops, dir = am.dir, range = am.range, H = am.height, w = am.wind, pa = am.geo.attributes.position.array;
        for (let i = 0; i < am.count; i++) {
          const o = i * 3;
          let x = d[o] + w[0] * dt, y = d[o + 1] + w[1] * dt, z = d[o + 2] + w[2] * dt;
          if (x - cp.x > range) x -= range * 2; else if (x - cp.x < -range) x += range * 2;
          if (z - cp.z > range) z -= range * 2; else if (z - cp.z < -range) z += range * 2;
          if (y < cp.y - 5) y += H; else if (y > cp.y + H - 5) y -= H;
          d[o] = x; d[o + 1] = y; d[o + 2] = z;
          const q = i * 6; pa[q] = x; pa[q + 1] = y; pa[q + 2] = z; pa[q + 3] = x + dir.x; pa[q + 4] = y + dir.y; pa[q + 5] = z + dir.z;
        }
        am.geo.attributes.position.needsUpdate = true;
      } else {
        const a = am.arr, range = am.range, H = am.height, w = am.wind, kind = am.kind, seed = am.seed;
        for (let i = 0; i < am.count; i++) {
          const o = i * 3; let x = a[o], y = a[o + 1], z = a[o + 2];
          const sw = i * 0.73 + seed;
          if (kind === 'snow') { x += (w[0] + Math.sin(t * 1.1 + sw) * 0.45) * dt * 0.85; y += (w[1] - am.speed * 0.55) * dt; z += (w[2] + Math.cos(t * 0.9 + sw) * 0.3) * dt * 0.85; }
          else if (kind === 'ash') { x += (w[0] + Math.sin(t * 0.7 + sw) * 0.3) * dt; y += -am.speed * dt; z += (w[2] + Math.cos(t * 0.6 + sw) * 0.25) * dt; }
          else if (kind === 'embers') { x += (w[0] * 0.55 + Math.sin(t * 2.1 + sw) * 0.55) * dt; y += (w[1] * 0.6 + am.speed) * dt; z += (w[2] * 0.55 + Math.cos(t * 1.7 + sw) * 0.45) * dt; }
          else if (kind === 'dust') { x += (w[0] + Math.sin(t * 0.6 + sw) * 0.4) * dt; y += (w[1] + Math.sin(t * 0.8 + sw * 1.7) * 0.22) * dt; z += (w[2] + Math.cos(t * 0.5 + sw) * 0.3) * dt; }
          else { x += w[0] * dt; y += w[1] * dt; z += w[2] * dt; }
          if (x - cp.x > range) x -= range * 2; else if (x - cp.x < -range) x += range * 2;
          if (z - cp.z > range) z -= range * 2; else if (z - cp.z < -range) z += range * 2;
          if (y - cp.y > H - 5) y -= H; else if (y - cp.y < -5) y += H;
          a[o] = x; a[o + 1] = y; a[o + 2] = z;
        }
        am.geo.attributes.position.needsUpdate = true;
      }
    }
    // handheld rig gentle sway, plus the towed survivor riding the swell
    if (this.rigRoot) { this.rigRoot.position.y = Math.sin(t * 1.25) * 0.004; this.rigRoot.rotation.z = Math.sin(t * 0.9) * 0.003; }
    if (this.rigTow && this.rigTow.visible) { this.rigTow.position.y = -0.32 + Math.sin(t * 3.4) * 0.03; this.rigTow.rotation.z = Math.sin(t * 2.2) * 0.09; this.rigTow.rotation.x = Math.sin(t * 1.8) * 0.05; }
  }

  setQuality(q) {
    this.quality = q; this.shadows = q !== 'saver';
    if (this.sun) this.sun.castShadow = this.shadows;
    this.renderer.shadowMap.enabled = this.shadows; this.renderer.shadowMap.needsUpdate = true;
    this.scene.traverse(o => { if (o.isMesh && o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; });
  }

  dispose() {
    for (const s of this.strikes) { this.scene.remove(s.ring, s.disc); s.ring.geometry.dispose(); s.disc.geometry.dispose(); s.ringMat.dispose(); s.discMat.dispose(); }
    for (const t of this.ownedTextures) t.dispose();
    if (this.water) this.water.material.dispose();
    if (this.floodMesh) { this.floodMesh.geometry.dispose(); this.floodMesh.material.dispose(); }
    if (this.fireFrontGroup) { this.fireFrontGroup.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material) o.material.dispose(); } else if (o.isSprite && o.material) o.material.dispose(); }); }
  }
}
