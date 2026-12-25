// Particles, tumbling debris, shockwaves and falling building sections.
import * as THREE from '../lib/three.module.js';

const MAX_DEBRIS = 240;
const MAX_SMOKE = 240;
const MAX_GLOW = 220;
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _c = new THREE.Color();
const _v = new THREE.Vector3();

function makePoints(count, blending) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 4);
  const size = new Float32Array(count);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 4));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 460 } },
    vertexShader: `
      attribute float aSize; attribute vec4 aColor; varying vec4 vColor; uniform float uScale;
      void main(){ vColor = aColor; vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (uScale / max(1.0, -mv.z)); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `
      varying vec4 vColor;
      void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.08, d); gl_FragColor = vec4(vColor.rgb, vColor.a * a); }`,
    transparent: true, depthWrite: false, blending
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = blending === THREE.AdditiveBlending ? 6 : 5;
  return { points, geo, mat, pos, col, size, items: [] };
}

function spawnPoint(sys, index, p) {
  sys.items.push(p);
  sys.dirty = true;
}

export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.smoke = makePoints(MAX_SMOKE, THREE.NormalBlending);
    this.glow = makePoints(MAX_GLOW, THREE.AdditiveBlending);
    scene.add(this.smoke.points, this.glow.points);

    // instanced concrete / metal debris
    const dGeo = new THREE.BoxGeometry(1, 1, 1);
    const dMat = new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0.12, color: 0xffffff });
    this.debrisMesh = new THREE.InstancedMesh(dGeo, dMat, MAX_DEBRIS);
    this.debrisMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.debrisMesh.frustumCulled = false;
    this.debrisMesh.receiveShadow = true;
    this.debrisMesh.count = MAX_DEBRIS;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < MAX_DEBRIS; i++) { this.debrisMesh.setMatrixAt(i, zero); this.debrisMesh.setColorAt(i, _c.set(0xffffff)); }
    scene.add(this.debrisMesh);
    this.debris = [];
    this.debrisDirty = false;

    // expanding ground rings
    this.rings = [];
    const ringGeo = new THREE.RingGeometry(0.78, 1, 56);
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffe0a8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      mesh.renderOrder = 4;
      scene.add(mesh);
      this.rings.push({ mesh, mat, life: 0, max: 1, radius: 10 });
    }

    // detached chunks of building
    this.chunks = [];
  }

  _smoke(p) {
    if (this.smoke.items.length >= MAX_SMOKE) this.smoke.items.shift();
    spawnPoint(this.smoke, 0, p);
  }
  _glow(p) {
    if (this.glow.items.length >= MAX_GLOW) this.glow.items.shift();
    spawnPoint(this.glow, 0, p);
  }

  // coloured block chips
  debrisBurst(pos, count = 8, colors = [0x9d9188, 0x6f665f], opt = {}) {
    const power = opt.power ?? 11, up = opt.up ?? 8, size = opt.size ?? [0.35, 1.1];
    for (let i = 0; i < count; i++) {
      if (this.debris.length >= MAX_DEBRIS) this.debris.shift();
      const a = Math.random() * Math.PI * 2, sp = power * (0.35 + Math.random() * 0.85);
      const s = size[0] + Math.random() * (size[1] - size[0]);
      this.debris.push({
        pos: new THREE.Vector3(pos.x + (Math.random() - 0.5) * (opt.spread ?? 1.5), pos.y + (Math.random() - 0.5) * (opt.spread ?? 1.5), pos.z + (Math.random() - 0.5) * (opt.spread ?? 1.5)),
        vel: new THREE.Vector3(Math.cos(a) * sp + (opt.dir?.x ?? 0), up * (0.3 + Math.random() * 0.8), Math.sin(a) * sp + (opt.dir?.z ?? 0)),
        rot: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        rotVel: new THREE.Vector3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9),
        size: new THREE.Vector3(s * (0.5 + Math.random()), s * (0.4 + Math.random() * 0.7), s * (0.5 + Math.random())),
        color: new THREE.Color(colors[Math.floor(Math.random() * colors.length)]),
        life: 1.5 + Math.random() * 1.8, bounced: 0
      });
    }
    this.debrisDirty = true;
  }

  dust(pos, count = 6, color = 0xd9c7b0, opt = {}) {
    const radius = opt.radius ?? 2.5, sizes = opt.size ?? [4, 9], life = opt.life ?? [0.9, 2.0], up = opt.up ?? 1.8;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * radius, sp = (opt.speed ?? 2.2) * Math.random();
      this._smoke({
        x: pos.x + Math.cos(a) * r, y: pos.y + (Math.random() - 0.3) * radius * 0.5, z: pos.z + Math.sin(a) * r,
        vx: Math.cos(a) * sp, vy: up * (0.4 + Math.random()), vz: Math.sin(a) * sp,
        life: life[0] + Math.random() * (life[1] - life[0]), max: life[1], size0: sizes[0] + Math.random() * (sizes[1] - sizes[0]),
        grow: (opt.grow ?? 2.4), alpha: opt.alpha ?? 0.42, color: new THREE.Color(color), drag: 1.3, grav: opt.grav ?? -0.5
      });
    }
  }

  sparks(pos, count = 10, color = 0xffc46b, opt = {}) {
    const speed = opt.speed ?? 16, sizes = opt.size ?? [0.5, 1.3], life = opt.life ?? [0.25, 0.65];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, el = Math.random() * Math.PI - 0.3, sp = speed * (0.35 + Math.random());
      const dx = Math.cos(a) * Math.cos(el), dz = Math.sin(a) * Math.cos(el), dy = Math.abs(Math.sin(el)) * 0.9 + 0.15;
      this._glow({
        x: pos.x, y: pos.y, z: pos.z, vx: dx * sp + (opt.dir?.x ?? 0), vy: dy * sp, vz: dz * sp + (opt.dir?.z ?? 0),
        life: life[0] + Math.random() * (life[1] - life[0]), max: life[1], size0: sizes[0] + Math.random() * (sizes[1] - sizes[0]),
        grow: 0.15, alpha: opt.alpha ?? 0.95, color: new THREE.Color(color), drag: 0.8, grav: opt.grav ?? -22
      });
    }
  }

  fire(pos, count = 10, size = 6, color = 0xff7a2a) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * size * 0.35, sp = size * (0.2 + Math.random() * 0.55);
      this._glow({
        x: pos.x + Math.cos(a) * r, y: pos.y + Math.random() * size * 0.3, z: pos.z + Math.sin(a) * r,
        vx: Math.cos(a) * sp, vy: size * (0.4 + Math.random() * 0.7), vz: Math.sin(a) * sp,
        life: 0.35 + Math.random() * 0.45, max: 0.8, size0: size * (0.55 + Math.random() * 0.7), grow: 1.9,
        alpha: 0.8, color: new THREE.Color(color), drag: 1.6, grav: 1.5
      });
    }
  }

  explosion(pos, scale = 1) {
    this.fire(pos, Math.round(10 * scale), 7 * scale);
    this.fire(pos, Math.round(5 * scale), 4 * scale, 0xffe08a);
    this.sparks(pos, Math.round(16 * scale), 0xffd27a, { speed: 20 * scale, size: [0.45, 1.2] });
    this.dust(pos, Math.round(9 * scale), 0x39322f, { radius: 3 * scale, size: [5 * scale, 11 * scale], alpha: 0.5, up: 3.2, speed: 4 });
    this.debrisBurst(pos, Math.round(9 * scale), [0x2e2c2a, 0x4a453f, 0x8a5a2d], { power: 15 * scale, up: 12 * scale, size: [0.3, 0.9] });
    this.ring(pos, 13 * scale, 0xffb55e, 0.65).mesh.position.y = GROUND_Y_CONST;
  }

  shockwave(pos, radius = 16, color = 0xffe2ae) {
    const r = this.ring(pos, radius, color, 0.9);
    r.mesh.position.y = pos.y + 0.25;
    this.dust(pos, 18, 0xd8c7b1, { radius: radius * 0.55, size: [6, 13], alpha: 0.42, speed: radius * 0.55, up: 2.4, life: [0.9, 1.9], grow: 2.2 });
    this.debrisBurst(pos, 14, [0x8a8178, 0x6e665f, 0xb4a99a], { power: 16, up: 12, size: [0.35, 1.0], spread: 4 });
  }

  ring(pos, radius, color = 0xffe0a8, life = 0.7) {
    const r = this.rings.find(x => x.life <= 0) || this.rings[0];
    r.life = r.max = life; r.radius = radius; r.mesh.visible = true;
    r.mesh.position.copy(pos); r.mesh.scale.setScalar(0.1);
    r.mat.color.set(color); r.mat.opacity = 0.9;
    return r;
  }

  // detach an entire building section mesh and let it tumble
  detachMesh(mesh, vel, angVel, opt = {}) {
    this.scene.attach(mesh);
    this.chunks.push({ mesh, vel: vel.clone(), angVel: angVel.clone(), life: opt.life ?? 4.2, max: opt.life ?? 4.2, size: opt.size ?? 8, hitGround: 0, hook: opt.onShatter ?? null, shattered: false });
  }

  shatterChunk(chunk) {
    if (chunk.shattered) return;
    chunk.shattered = true;
    const p = new THREE.Vector3(); chunk.mesh.getWorldPosition(p);
    this.dust(p, 14, 0xcdbba5, { radius: chunk.size * 0.55, size: [5, 13], alpha: 0.5, up: 2.5, life: [1.1, 2.4], grow: 2.6, speed: 4 });
    this.debrisBurst(p, 20, [0x9d9188, 0x7a7068, 0xbcae9e], { power: 15, up: 13, size: [0.5, 1.8], spread: chunk.size * 0.7 });
    this.sparks(p, 10, 0xffc27a, { speed: 12 });
    if (chunk.hook) chunk.hook(p);
    this.scene.remove(chunk.mesh);
  }

  update(dt) {
    // smoke points
    for (const sys of [this.smoke, this.glow]) {
      let w = 0;
      for (let i = sys.items.length - 1; i >= 0; i--) {
        const p = sys.items[i];
        p.life -= dt;
        if (p.life <= 0) { sys.items.splice(i, 1); continue; }
        const k = Math.exp(-(p.drag ?? 1) * dt);
        p.vx *= k; p.vz *= k; p.vy = p.vy * k + (p.grav ?? 0) * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < 0.2 && (p.grav ?? 0) < 0) { p.y = 0.2; p.vy = 0; p.vx *= 0.9; p.vz *= 0.9; }
      }
      for (const p of sys.items) {
        const t = 1 - p.life / p.max;
        sys.pos[w * 3] = p.x; sys.pos[w * 3 + 1] = p.y; sys.pos[w * 3 + 2] = p.z;
        sys.col[w * 4] = p.color.r; sys.col[w * 4 + 1] = p.color.g; sys.col[w * 4 + 2] = p.color.b;
        const fade = p.grow > 1 ? Math.min(1, t * 5) * (1 - t) : (1 - t) * (1 - t);
        sys.col[w * 4 + 3] = clamp01(p.alpha * fade);
        sys.size[w] = p.size0 * (1 + (p.grow ?? 1) * t);
        w++;
      }
      sys.geo.setDrawRange(0, w);
      sys.geo.attributes.position.needsUpdate = true;
      sys.geo.attributes.aColor.needsUpdate = true;
      sys.geo.attributes.aSize.needsUpdate = true;
    }

    // debris
    if (this.debris.length) {
      for (let i = this.debris.length - 1; i >= 0; i--) {
        const d = this.debris[i];
        d.life -= dt;
        if (d.life <= 0) { this.debris.splice(i, 1); continue; }
        d.vel.y += -34 * dt;
        d.pos.addScaledVector(d.vel, dt);
        d.rot.x += d.rotVel.x * dt; d.rot.y += d.rotVel.y * dt; d.rot.z += d.rotVel.z * dt;
        const floor = 0.25 + d.size.y * 0.3;
        if (d.pos.y < floor) {
          d.pos.y = floor; d.vel.y = Math.abs(d.vel.y) * 0.33; d.vel.x *= 0.62; d.vel.z *= 0.62;
          d.rotVel.multiplyScalar(0.55); d.bounced++;
          if (d.bounced > 2) { d.vel.y = 0; d.rotVel.set(0, 0, 0); }
        }
      }
      this.debrisDirty = true;
    }
    if (this.debrisDirty) {
      this.debrisDirty = false;
      let i = 0;
      for (; i < this.debris.length; i++) {
        const d = this.debris[i];
        _e.set(d.rot.x, d.rot.y, d.rot.z); _q.setFromEuler(_e);
        const fade = Math.min(1, d.life * 2.2);
        _s.copy(d.size).multiplyScalar(fade); _m.compose(d.pos, _q, _s);
        this.debrisMesh.setMatrixAt(i, _m); this.debrisMesh.setColorAt(i, d.color);
      }
      for (; i < MAX_DEBRIS; i++) { _m.makeScale(0, 0, 0); this.debrisMesh.setMatrixAt(i, _m); }
      this.debrisMesh.instanceMatrix.needsUpdate = true;
      if (this.debrisMesh.instanceColor) this.debrisMesh.instanceColor.needsUpdate = true;
    }

    // rings
    for (const r of this.rings) {
      if (r.life <= 0) { if (r.mesh.visible) r.mesh.visible = false; continue; }
      r.life -= dt;
      const p = 1 - Math.max(0, r.life) / r.max;
      const rad = 0.12 * r.radius + (1 - Math.pow(1 - p, 2.4)) * r.radius;
      r.mesh.scale.setScalar(rad);
      r.mat.opacity = (1 - p) * 0.85;
      if (r.life <= 0) r.mesh.visible = false;
    }

    // falling chunks
    for (let i = this.chunks.length - 1; i >= 0; i--) {
      const c = this.chunks[i];
      c.life -= dt;
      c.vel.y += -32 * dt;
      c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += c.angVel.x * dt; c.mesh.rotation.y += c.angVel.y * dt; c.mesh.rotation.z += c.angVel.z * dt;
      if (c.mesh.position.y < c.size * 0.45 && c.vel.y < 0) {
        if (c.hitGround < 1) {
          c.mesh.position.y = c.size * 0.45;
          this.dust({ x: c.mesh.position.x, y: 1.5, z: c.mesh.position.z }, 10, 0xd4c3ae, { radius: c.size * 0.8, size: [6, 14], alpha: 0.42, up: 2.6, speed: 5 });
          c.hitGround++;
        }
        c.vel.y = -c.vel.y * 0.18; c.vel.x *= 0.45; c.vel.z *= 0.45; c.angVel.multiplyScalar(0.4);
        if (Math.abs(c.vel.y) < 1.2) c.vel.y = 0;
      }
      if (c.life <= 0) {
        this.shatterChunk(c);
        this.chunks.splice(i, 1);
      }
    }
  }

  reset() {
    for (const c of this.chunks) if (c.mesh) { if (c.mesh.parent) c.mesh.parent.remove(c.mesh); }
    this.chunks.length = 0;
    this.debris.length = 0; this.debrisDirty = true;
    this.smoke.items.length = 0; this.glow.items.length = 0;
    this.smoke.geo.setDrawRange(0, 0); this.glow.geo.setDrawRange(0, 0);
    for (const r of this.rings) { r.life = 0; r.mesh.visible = false; }
  }
}

const GROUND_Y_CONST = 0.3;
function clamp01(v) { return Math.max(0, Math.min(1, v)); }
