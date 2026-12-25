// Armored response, panicked crowds, pickups and projectiles.
import * as THREE from '../lib/three.module.js';
import { STAGES, GROUND_Y, PLAY_LIMIT, TAU, clamp, damp, dampAngle, angleDiff, lerp } from './config.js';

const V3 = THREE.Vector3;
const _up = new V3(0, 1, 0);
const _zAxis = new V3(0, 0, 1);

function makeGlowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 1, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export class Actors {
  constructor(scene, effects, game) {
    this.scene = scene; this.effects = effects; this.game = game;
    this.group = new THREE.Group(); this.group.name = 'actors'; scene.add(this.group);
    this.poolGroup = new THREE.Group(); this.poolGroup.name = 'projectile-pool'; scene.add(this.poolGroup);
    this.pickups = []; this.people = []; this.soldiers = []; this.tanks = []; this.choppers = [];
    this.activeProj = []; this.bulletPool = []; this.heavyPool = [];
    this.rng = Math.random;
    this.stage = STAGES[0]; this.stageIndex = 0;
    this.introDone = false;
    this._buildShared();
    this._buildPools();
  }

  _buildShared() {
    const glowTex = makeGlowTexture();
    this.glowTex = glowTex;
    this.mat = {
      person: ['#e2574c', '#f0b63f', '#3e9ad6', '#58b878', '#d67fc2', '#f2ead8', '#8f77d6', '#ea8a4b'].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })),
      skin: new THREE.MeshStandardMaterial({ color: '#d9a17c', roughness: 0.85 }),
      trouser: new THREE.MeshStandardMaterial({ color: '#33384a', roughness: 0.9 }),
      olive: new THREE.MeshStandardMaterial({ color: '#4a5a3a', roughness: 0.85 }),
      oliveDark: new THREE.MeshStandardMaterial({ color: '#2e3826', roughness: 0.85 }),
      helmet: new THREE.MeshStandardMaterial({ color: '#333e2b', roughness: 0.7 }),
      tank: new THREE.MeshStandardMaterial({ color: '#4f5a3f', roughness: 0.7, metalness: 0.35 }),
      tankDark: new THREE.MeshStandardMaterial({ color: '#252b21', roughness: 0.8, metalness: 0.3 }),
      metal: new THREE.MeshStandardMaterial({ color: '#6c7480', roughness: 0.45, metalness: 0.65 }),
      chopper: new THREE.MeshStandardMaterial({ color: '#3c4739', roughness: 0.55, metalness: 0.45 }),
      chopperDark: new THREE.MeshStandardMaterial({ color: '#20261f', roughness: 0.6, metalness: 0.5 }),
      cockpit: new THREE.MeshStandardMaterial({ color: '#102437', roughness: 0.15, metalness: 0.7, emissive: '#1b4a66', emissiveIntensity: 0.6 }),
      rubber: new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.9 }),
      red: new THREE.MeshBasicMaterial({ color: '#ff4438' }),
      green: new THREE.MeshBasicMaterial({ color: '#5dff8a' }),
      white: new THREE.MeshBasicMaterial({ color: '#fff2c4' }),
      banana: new THREE.MeshStandardMaterial({ color: '#ffd447', emissive: '#ff9d1a', emissiveIntensity: 0.85, roughness: 0.45 }),
      core: new THREE.MeshStandardMaterial({ color: '#ff7a2e', emissive: '#ff3d1f', emissiveIntensity: 1.6, roughness: 0.3, flatShading: true }),
      coreHot: new THREE.MeshBasicMaterial({ color: '#fff1c4' }),
      rocketBody: new THREE.MeshStandardMaterial({ color: '#d8d4c8', roughness: 0.5, metalness: 0.4 }),
      shell: new THREE.MeshStandardMaterial({ color: '#39352f', emissive: '#ff7a1f', emissiveIntensity: 1.3, roughness: 0.4, metalness: 0.5 })
    };
    this.geo = {
      body: new THREE.CapsuleGeometry(0.3, 0.55, 3, 7),
      head: new THREE.SphereGeometry(0.25, 8, 6),
      legs: new THREE.BoxGeometry(0.42, 0.55, 0.28),
      rifle: new THREE.BoxGeometry(0.12, 0.12, 1.0),
      helmetDome: new THREE.SphereGeometry(0.32, 8, 6, 0, TAU, 0, Math.PI / 2),
      tankHull: new THREE.BoxGeometry(4.1, 1.1, 6.3),
      tankTrack: new THREE.BoxGeometry(1.05, 1.15, 6.7),
      turret: new THREE.CylinderGeometry(1.25, 1.5, 1.0, 9),
      barrel: new THREE.CylinderGeometry(0.17, 0.23, 4.6, 8),
      hatch: new THREE.CylinderGeometry(0.48, 0.48, 0.14, 10),
      sphere: new THREE.SphereGeometry(1, 12, 9),
      boom: new THREE.CylinderGeometry(0.28, 0.5, 4.3, 7),
      rotor: new THREE.BoxGeometry(13.5, 0.08, 0.36),
      skid: new THREE.BoxGeometry(0.16, 0.16, 4.2),
      strut: new THREE.CylinderGeometry(0.07, 0.07, 1.0, 5),
      banana: new THREE.TorusGeometry(0.72, 0.27, 7, 14, Math.PI * 1.28),
      octa: new THREE.OctahedronGeometry(0.86, 0),
      coreGlow: new THREE.SphereGeometry(0.48, 10, 8)
    };
  }

  _buildPools() {
    const bulletGeo = new THREE.BoxGeometry(0.12, 0.12, 1.35);
    const bulletMat = new THREE.MeshBasicMaterial({ color: '#ffd58a', toneMapped: false });
    for (let i = 0; i < 24; i++) {
      const mesh = new THREE.Mesh(bulletGeo, bulletMat); mesh.visible = false; this.poolGroup.add(mesh);
      this.bulletPool.push({ kind: 'bullet', mesh, active: false });
    }
    const shellGeo = new THREE.SphereGeometry(0.38, 8, 6);
    for (let i = 0; i < 10; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(shellGeo, this.mat.shell); g.add(body);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: '#ff9a3c', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      sp.scale.setScalar(3.2); g.add(sp);
      g.visible = false; this.poolGroup.add(g);
      this.heavyPool.push({ kind: 'shell', mesh: g, active: false });
    }
    const coneGeo = new THREE.ConeGeometry(0.25, 1.1, 7); coneGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 14; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(coneGeo, this.mat.rocketBody); g.add(body);
      const engine = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: '#ff8a2e', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      engine.scale.setScalar(3.6); engine.position.z = -0.85; g.add(engine);
      g.visible = false; this.poolGroup.add(g);
      this.heavyPool.push({ kind: 'rocket', mesh: g, active: false });
    }
  }

  clearAll() {
    for (const p of this.pickups) this.group.remove(p.group);
    for (const p of this.people) if (p.group) this.group.remove(p.group);
    for (const p of this.soldiers) this.group.remove(p.group);
    for (const t of this.tanks) this.group.remove(t.group);
    for (const c of this.choppers) this.group.remove(c.group);
    for (const p of this.activeProj) { p.active = false; p.mesh.visible = false; }
    this.pickups.length = 0; this.people.length = 0; this.soldiers.length = 0; this.tanks.length = 0; this.choppers.length = 0; this.activeProj.length = 0;
  }

  resetStage(index) {
    this.clearAll();
    this.stageIndex = index; this.stage = STAGES[index];
    this.tankTimer = 12; this.chopperTimer = 8; this.soldierTimer = 16; this.crowdTimer = 0;
    this.fireGrace = this.game.time + 5.0;
    for (let i = 0; i < 28; i++) {
      const p = this._makePerson(false);
      this.people.push(p);
      this._spawnCiv(p, i < 12 ? 'nearNorth' : 'any');
    }
    for (let i = 0; i < 2; i++) this._spawnSoldier(true);
    for (let i = 0; i < 2; i++) this._spawnTank(true);
    // starter pickups near the landing avenue
    this.spawnPickup('health', 5.5, 80.5, GROUND_Y + 2.0);
    this.spawnPickup('fury', -6.5, 78.5, GROUND_Y + 2.0);
    this.spawnPickup('health', 31, 48, GROUND_Y + 2.0);
  }

  // ---------- street helpers ----------
  _lanePoint(nearNorth = false) {
    for (let k = 0; k < 24; k++) {
      const lane = [-31, 31, -93, 93][Math.floor(Math.random() * 4)];
      const axisZ = Math.random() < 0.5;
      let t = nearNorth ? 50 + Math.random() * 38 : -88 + Math.random() * 176;
      if (Math.abs(t - 31) < 8 || Math.abs(t + 31) < 8 || Math.abs(t - 93) < 8 || Math.abs(t + 93) < 8) continue;
      const x = axisZ ? lane + (Math.random() - 0.5) * 5 : t, z = axisZ ? t : lane + (Math.random() - 0.5) * 5;
      let bad = false;
      for (const tw of this.game.world.towers) {
        if (tw.destroyed) continue;
        if (Math.abs(x - tw.x) < tw.w / 2 + 1.4 && Math.abs(z - tw.z) < tw.d / 2 + 1.4) { bad = true; break; }
      }
      if (!bad) return { x, z };
    }
    return { x: 31, z: 70 };
  }

  _farPoint(minD = 28, maxD = 78) {
    const ape = this.game.ape;
    for (let k = 0; k < 30; k++) {
      const p = this._lanePoint(false);
      const d = Math.hypot(p.x - ape.position.x, p.z - ape.position.z);
      if (d >= minD && d <= maxD) return p;
    }
    return this._lanePoint(false);
  }

  _makePerson(soldier) {
    const g = new THREE.Group();
    const bodyMat = soldier ? this.mat.olive : this.mat.person[Math.floor(Math.random() * this.mat.person.length)];
    const body = new THREE.Mesh(this.geo.body, bodyMat); body.position.y = 0.88; body.castShadow = true; g.add(body);
    const legs = new THREE.Mesh(this.geo.legs, soldier ? this.mat.oliveDark : this.mat.trouser); legs.position.y = 0.3; g.add(legs);
    const head = new THREE.Mesh(this.geo.head, this.mat.skin); head.position.y = 1.55; head.castShadow = true; g.add(head);
    let rifle = null, helmet = null;
    if (soldier) {
      helmet = new THREE.Mesh(this.geo.helmetDome, this.mat.helmet); helmet.position.y = 1.64; g.add(helmet);
      rifle = new THREE.Mesh(this.geo.rifle, this.mat.metal); rifle.position.set(0.34, 1.0, 0.36); rifle.rotation.x = -0.15; g.add(rifle);
    }
    this.group.add(g);
    return { group: g, soldier, state: soldier ? 'active' : 'run', x: 0, z: 0, y: GROUND_Y, heading: Math.random() * TAU, speed: 0, yaw: 0, bob: Math.random() * TAU, vx: 0, vy: 0, vz: 0, spin: 0, life: 0, fireTimer: 0.8 + Math.random(), respawn: 0, active: true };
  }

  _spawnCiv(p, mode = 'any') {
    for (let k = 0; k < 16; k++) {
      let pt = this._lanePoint(mode === 'nearNorth');
      if (mode === 'nearNorth') { pt = { x: [-31, 31][Math.floor(Math.random() * 2)] + (Math.random() - 0.5) * 8, z: 46 + Math.random() * 34 }; }
      const ad = Math.hypot(pt.x - this.game.ape.position.x, pt.z - this.game.ape.position.z);
      if (ad < 9) continue;
      p.x = pt.x; p.z = pt.z; p.y = GROUND_Y;
      p.heading = Math.random() * TAU; p.state = this.stageIndex >= 0 && p.soldier ? 'active' : 'run';
      p.active = true; p.group.visible = true; p.life = 0; p.spin = 0;
      p.vx = p.vy = p.vz = 0; p.speed = 0.9 + Math.random() * 0.6;
      p.group.position.set(p.x, p.y, p.z); p.group.rotation.set(0, p.heading, 0);
      return;
    }
    p.x = 31; p.z = 65; p.y = GROUND_Y; p.active = true; p.group.visible = true; p.state = 'run';
  }

  _spawnSoldier(initial = false) {
    const s = this._makePerson(true);
    const pt = this._farPoint(32, 76);
    s.x = pt.x; s.z = pt.z; s.y = GROUND_Y; s.fireTimer = (initial ? 6.0 : 2.2) + Math.random() * 1.5; s.heading = Math.random() * TAU; s.strafe = Math.random() < 0.5 ? 1 : -1;
    s.group.position.set(s.x, s.y, s.z);
    this.soldiers.push(s);
  }

  _makeTank() {
    const g = new THREE.Group(); const m = this.mat, ge = this.geo;
    const hull = new THREE.Mesh(ge.tankHull, m.tank); hull.position.y = 1.28; hull.castShadow = true; g.add(hull);
    const lower = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.55, 5.6), m.tankDark); lower.position.y = 0.72; g.add(lower);
    for (const sx of [-2.15, 2.15]) {
      const tr = new THREE.Mesh(ge.tankTrack, m.tankDark); tr.position.set(sx, 0.72, 0); tr.castShadow = true; g.add(tr);
      for (const wz of [-2.4, -0.8, 0.8, 2.4]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 1.15, 10), m.rubber); w.rotation.z = Math.PI / 2; w.position.set(sx, 0.62, wz); g.add(w); }
    }
    const front = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.42, 0.3), m.tankDark); front.position.set(0, 1.1, 3.18); g.add(front);
    const turret = new THREE.Group(); turret.position.set(0, 2.12, -0.2); g.add(turret);
    const dome = new THREE.Mesh(ge.turret, m.tank); dome.castShadow = true; turret.add(dome);
    const hatch = new THREE.Mesh(ge.hatch, m.tankDark); hatch.position.set(-0.35, 0.56, -0.25); turret.add(hatch);
    const barrel = new THREE.Mesh(ge.barrel, m.tankDark); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.05, 2.85); barrel.castShadow = true; turret.add(barrel);
    const brake = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 8), m.tankDark); brake.rotation.x = Math.PI / 2; brake.position.set(0, 0.05, 5.0); turret.add(brake);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 5), m.white); lamp.position.set(-0.8, 1.5, 3.2); g.add(lamp);
    this.group.add(g);
    return { group: g, turret, hp: 82, fireTimer: 3.0 + Math.random() * 1.6, cooldown: 0, strafe: Math.random() < 0.5 ? 1 : -1, yaw: 0, turretYaw: 0 };
  }

  _spawnTank(initial = false) {
    const t = this._makeTank();
    const pt = this._farPoint(initial ? 42 : 50, 86);
    t.fireTimer = (initial ? 6.0 : 3.0) + Math.random() * 2.0;
    t.group.position.set(pt.x, GROUND_Y, pt.z);
    t.yaw = Math.atan2(-(pt.x - 31), 70 - pt.z) || 0;
    // face toward the city centre / player
    const ape = this.game.ape; t.yaw = Math.atan2(ape.position.x - pt.x, ape.position.z - pt.z);
    t.group.rotation.y = t.yaw;
    this.tanks.push(t);
  }

  _makeChopper() {
    const g = new THREE.Group(); const m = this.mat, ge = this.geo;
    const body = new THREE.Mesh(ge.sphere, m.chopper); body.scale.set(1.18, 1.05, 2.5); body.castShadow = true; g.add(body);
    const belly = new THREE.Mesh(ge.sphere, m.chopperDark); belly.scale.set(0.95, 0.55, 1.9); belly.position.y = -0.62; g.add(belly);
    const nose = new THREE.Mesh(ge.sphere, m.chopperDark); nose.scale.set(0.95, 0.8, 1.25); nose.position.set(0, -0.15, 2.0); g.add(nose);
    const glass = new THREE.Mesh(ge.sphere, m.cockpit); glass.scale.set(0.82, 0.62, 0.95); glass.position.set(0, 0.32, 2.15); g.add(glass);
    const boom = new THREE.Mesh(ge.boom, m.chopper); boom.rotation.x = Math.PI / 2; boom.position.set(0, 0.2, -3.9); boom.castShadow = true; g.add(boom);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 1.2), m.chopperDark); fin.position.set(0, 0.75, -5.75); fin.rotation.x = -0.25; g.add(fin);
    const stab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.55), m.chopper); stab.position.set(0, 0.2, -5.4); g.add(stab);
    const tailRotor = new THREE.Group(); tailRotor.position.set(0.2, 0.78, -6.05); g.add(tailRotor);
    const tr = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.8, 0.16), m.metal); tailRotor.add(tr);
    const tr2 = tr.clone(); tr2.rotation.x = Math.PI / 2; tailRotor.add(tr2);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.6, 6), m.metal); mast.position.y = 1.15; g.add(mast);
    const rotor = new THREE.Group(); rotor.position.y = 1.48; g.add(rotor);
    const blade = new THREE.Mesh(ge.rotor, m.chopperDark); blade.castShadow = true; rotor.add(blade);
    const blade2 = blade.clone(); blade2.rotation.y = Math.PI / 2; rotor.add(blade2);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.18, 8), m.metal); rotor.add(hub);
    for (const sx of [-1.55, 1.55]) { const sk = new THREE.Mesh(ge.skid, m.chopperDark); sk.position.set(sx, -1.25, 0.3); g.add(sk); for (const sz of [-1.1, 1.5]) { const st = new THREE.Mesh(ge.strut, m.metal); st.position.set(sx, -0.8, sz); g.add(st); } }
    for (const sx of [-1.18, 1.18]) { const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.7, 6), m.chopperDark); pod.rotation.x = Math.PI / 2; pod.position.set(sx, -0.55, 0.9); g.add(pod); }
    const navR = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), m.red); navR.position.set(0, 0.25, -6.2); g.add(navR);
    const navG = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), m.green); navG.position.set(1.2, 0, -0.4); g.add(navG);
    this.group.add(g);
    return { group: g, rotor, tailRotor, hp: 78, fireTimer: 2.2 + Math.random(), phase: Math.random() * TAU, yaw: 0, orbitDir: Math.random() < 0.5 ? 1 : -1, x: 0, y: 26, z: 0 };
  }

  _spawnChopper() {
    const c = this._makeChopper();
    const ape = this.game.ape;
    let a = Math.atan2(ape.position.x - 0, ape.position.z - 0) + Math.PI + (Math.random() - 0.5) * 0.6;
    const r = 58;
    c.x = clamp(ape.position.x + Math.sin(a) * r, -PLAY_LIMIT + 4, PLAY_LIMIT - 4);
    c.z = clamp(ape.position.z + Math.cos(a) * r, -PLAY_LIMIT + 4, PLAY_LIMIT - 4);
    c.y = 28;
    c.phase = Math.random() * TAU; c.fireTimer = 1.8 + Math.random();
    c.group.position.set(c.x, c.y, c.z);
    this.choppers.push(c);
  }

  spawnPickup(type, x, z, y = GROUND_Y + 2.1) {
    const g = new THREE.Group(); let icon;
    if (type === 'health') {
      icon = new THREE.Mesh(this.geo.banana, this.mat.banana); icon.rotation.z = 0.5; icon.position.y = 0.25; g.add(icon);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), new THREE.MeshStandardMaterial({ color: '#5b3b1e', roughness: 0.8 })); tip.position.set(-0.74, 0.42, 0); g.add(tip);
    } else {
      icon = new THREE.Mesh(this.geo.octa, this.mat.core); g.add(icon);
      const hot = new THREE.Mesh(this.geo.coreGlow, this.mat.coreHot); hot.scale.setScalar(0.72); g.add(hot);
    }
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: type === 'health' ? '#ffbb3d' : '#ff4a2e', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9 }));
    glow.scale.setScalar(type === 'health' ? 5.5 : 6.5); g.add(glow);
    g.position.set(x, y, z); this.group.add(g);
    this.pickups.push({ type, group: g, icon, baseY: y, life: 44, phase: Math.random() * TAU, x, z });
  }

  dropPickup(x, z, force = null) {
    // keep pickups out of tower footprints
    let px = x, pz = z;
    for (let k = 0; k < 12; k++) {
      let ok = true;
      for (const tw of this.game.world.towers) {
        if (tw.destroyed) continue;
        if (Math.abs(px - tw.x) < tw.w / 2 + 3 && Math.abs(pz - tw.z) < tw.d / 2 + 3) { ok = false; break; }
      }
      if (ok) break;
      const a = Math.random() * TAU, r = 14 + Math.random() * 5;
      px = x + Math.cos(a) * r; pz = z + Math.sin(a) * r;
    }
    px = clamp(px, -88, 88); pz = clamp(pz, -88, 88);
    const type = force || (Math.random() < 0.32 ? 'fury' : 'health');
    this.spawnPickup(type, px, pz, GROUND_Y + 2.1);
  }

  // ---------- projectiles ----------
  _fire(kind, origin, vel, damage, homing = 0) {
    const pool = kind === 'bullet' ? this.bulletPool : this.heavyPool.filter(p => p.kind === kind);
    let slot = pool.find(p => !p.active);
    if (!slot) slot = pool[Math.floor(Math.random() * pool.length)];
    if (slot.active) { const idx = this.activeProj.indexOf(slot); if (idx >= 0) this.activeProj.splice(idx, 1); }
    slot.active = true; slot.mesh.visible = true; slot.mesh.position.copy(origin);
    slot.vel = vel.clone(); slot.damage = damage; slot.kind = kind; slot.life = kind === 'bullet' ? 1.8 : 4.2; slot.homing = homing; slot.trail = 0; slot.dead = false;
    if (kind === 'bullet') { slot.mesh.quaternion.setFromUnitVectors(_zAxis, vel.clone().normalize()); }
    this.activeProj.push(slot);
    return slot;
  }

  _killProj(p) {
    p.dead = true; p.active = false; p.mesh.visible = false;
    const i = this.activeProj.indexOf(p); if (i >= 0) this.activeProj.splice(i, 1);
  }

  _hitApe(amount, pos) { this.game.damageApe(amount, pos); }

  // ---------- main update ----------
  update(dt, ape, combat = true) {
    const stage = this.stage, time = this.game.time;
    // ----- pickups -----
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i]; p.life -= dt; p.phase += dt * 2.4;
      p.group.position.y = p.baseY + Math.sin(p.phase) * 0.35;
      p.icon.rotation.y += dt * 1.9; p.icon.rotation.x += dt * 0.8;
      p.group.visible = p.life > 6 || Math.sin(p.life * 14) > -0.2;
      const dx = p.x - ape.position.x, dz = p.z - ape.position.z;
      const d = Math.hypot(dx, dz);
      const dy = Math.abs((ape.position.y + 7) - p.baseY);
      if (p.life <= 0) { this.group.remove(p.group); this.pickups.splice(i, 1); continue; }
      if (d < 5.0 && dy < 9.5) {
        if (p.type === 'health') {
          const maxHp = this.game.maxHealth || 100;
          const heal = Math.min(28, Math.max(0, maxHp - this.game.health));
          this.game.health = Math.min(maxHp, this.game.health + 28);
          this.game.addScore(60, new V3(p.x, p.baseY + 2, p.z), heal > 0 ? `+${Math.round(heal)} VITALITY` : 'RIPE BANANA');
          this.game.audio.pickup();
        } else {
          this.game.addRage(42, p.x, p.baseY + 2, p.z);
          this.game.addScore(60, new V3(p.x, p.baseY + 2, p.z), 'FURY CORE');
          this.game.audio.pickup();
        }
        this.effects.sparks(new V3(p.x, p.baseY, p.z), 12, p.type === 'health' ? 0xffc94a : 0xff5a2e, { speed: 9, size: [0.5, 1.1] });
        this.group.remove(p.group); this.pickups.splice(i, 1);
      }
    }

    // ----- civilians -----
    for (const p of this.people) {
      if (!p.active) {
        p.respawn -= dt;
        if (p.respawn <= 0) this._spawnCiv(p, 'any');
        continue;
      }
      if (p.state === 'run') {
        const dx = p.x - ape.position.x, dz = p.z - ape.position.z, d = Math.hypot(dx, dz) || 1;
        let wantX = 0, wantZ = 0, wantSpeed = p.speed;
        if (d < 27 && ape.position.y < 35) {
          wantX = dx / d; wantZ = dz / d; wantSpeed = 5.5 + (p.speed - 0.9) * 2;
          if (d < 5.2) { wantX = -dz / d * p.strafe; wantZ = dx / d * p.strafe; } // panic juke
          // mix in a little side jitter so fleers fan out
          wantX += -dz / d * Math.sin(p.bob + time * 2) * 0.35; wantZ += dx / d * Math.sin(p.bob + time * 2) * 0.35;
        } else {
          p.heading += Math.sin(time * 0.6 + p.bob) * dt * 0.7;
          wantX = Math.sin(p.heading); wantZ = Math.cos(p.heading);
        }
        const wl = Math.hypot(wantX, wantZ) || 1;
        const nx = p.x + (wantX / wl) * wantSpeed * dt, nz = p.z + (wantZ / wl) * wantSpeed * dt;
        p.x = clamp(nx, -PLAY_LIMIT + 2, PLAY_LIMIT - 2); p.z = clamp(nz, -PLAY_LIMIT + 2, PLAY_LIMIT - 2);
        // avoid towers
        for (const tw of this.game.world.towers) {
          if (tw.destroyed) continue;
          const hw = tw.w / 2 + 0.7, hd = tw.d / 2 + 0.7;
          if (Math.abs(p.x - tw.x) < hw && Math.abs(p.z - tw.z) < hd) {
            const l = p.x - (tw.x - hw), r = (tw.x + hw) - p.x, b = p.z - (tw.z - hd), f = (tw.z + hd) - p.z;
            const m = Math.min(l, r, b, f);
            if (m === l) p.x = tw.x - hw; else if (m === r) p.x = tw.x + hw; else if (m === b) p.z = tw.z - hd; else p.z = tw.z + hd;
          }
        }
        p.yaw = Math.atan2(wantX, wantZ);
        p.bob += dt * (wantSpeed > 2 ? 12 : 3);
        p.group.position.set(p.x, GROUND_Y + Math.abs(Math.sin(p.bob)) * (wantSpeed > 2 ? 0.16 : 0.04), p.z);
        p.group.rotation.set(0, p.yaw, 0);
        // squish check
        if (ape.mode !== 'climb' && ape.position.y < 5.0 && Math.hypot(p.x - ape.position.x, p.z - ape.position.z) < 3.6) {
          this._launchPerson(p, (p.x - ape.position.x) / d, (p.z - ape.position.z) / d, 7.5, 8.5);
        }
        // stampede by launched/rolling? skipped
      } else if (p.state === 'launched') {
        p.life -= dt; p.vy += -30 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.spin += dt * 9;
        p.group.position.set(p.x, p.y, p.z);
        p.group.rotation.set(p.spin * 0.8, p.yaw, p.spin);
        if (p.y <= GROUND_Y - 0.2 && p.vy < 0) { p.state = 'dead'; p.active = false; p.group.visible = false; p.respawn = 2.5 + Math.random() * 3.5; }
      }
    }

    // ----- soldiers -----
    for (let i = this.soldiers.length - 1; i >= 0; i--) {
      const s = this.soldiers[i];
      if (s.state === 'launched') {
        s.life -= dt; s.vy += -30 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.spin += dt * 10;
        s.group.position.set(s.x, s.y, s.z); s.group.rotation.set(s.spin, s.yaw, s.spin * 0.7);
        if (s.life <= 0 || (s.y <= GROUND_Y - 0.3 && s.vy < 0)) { this.group.remove(s.group); this.soldiers.splice(i, 1); }
        continue;
      }
      const dx = ape.position.x - s.x, dz = ape.position.z - s.z, d = Math.hypot(dx, dz) || 1;
      const ux = dx / d, uz = dz / d;
      let mx = 0, mz = 0;
      if (d > 33) { mx = ux; mz = uz; } else if (d < 21) { mx = -ux; mz = -uz; } else { mx = -uz * s.strafe * 0.6; mz = ux * s.strafe * 0.6; }
      const sp = 4.6;
      let nx = clamp(s.x + mx * sp * dt, -PLAY_LIMIT + 2, PLAY_LIMIT - 2), nz = clamp(s.z + mz * sp * dt, -PLAY_LIMIT + 2, PLAY_LIMIT - 2);
      // push out of towers + jitter
      for (const tw of this.game.world.towers) {
        if (tw.destroyed) continue;
        const hw = tw.w / 2 + 1.2, hd = tw.d / 2 + 1.2;
        if (Math.abs(nx - tw.x) < hw && Math.abs(nz - tw.z) < hd) {
          const l = nx - (tw.x - hw), r = (tw.x + hw) - nx, b = nz - (tw.z - hd), f = (tw.z + hd) - nz, m = Math.min(l, r, b, f);
          if (m === l) nx = tw.x - hw; else if (m === r) nx = tw.x + hw; else if (m === b) nz = tw.z - hd; else nz = tw.z + hd;
        }
      }
      s.x = nx; s.z = nz; s.yaw = Math.atan2(ux, uz); s.bob += dt * (Math.abs(mx) + Math.abs(mz) > 0.1 ? 11 : 2);
      s.group.position.set(s.x, GROUND_Y + Math.abs(Math.sin(s.bob)) * 0.08, s.z); s.group.rotation.set(0, s.yaw, 0);
      if (combat && ape.position.y < 30 && time > this.fireGrace) {
        s.fireTimer -= dt;
        if (s.fireTimer <= 0 && d < 58) {
          s.fireTimer = Math.max(0.85, 1.65 - this.stageIndex * 0.16) + Math.random() * 0.5;
          const muzzle = new V3(s.x + ux * 1.1, GROUND_Y + 1.25, s.z + uz * 1.1);
          const target = new V3(ape.position.x, ape.position.y + 8.2, ape.position.z);
          const dv = target.sub(muzzle); dv.x += (Math.random() - 0.5) * 2.6; dv.y += (Math.random() - 0.5) * 2.2; dv.z += (Math.random() - 0.5) * 2.6;
          dv.normalize().multiplyScalar(44);
          this._fire('bullet', muzzle, dv, 1.6 * stage.enemy.damage, 0);
          this.effects.sparks(muzzle, 2, 0xffd27a, { speed: 4, size: [0.3, 0.6], life: [0.06, 0.12] });
          this.game.audio.gun();
        }
      }
      // stomped while close
      if (combat && ape.mode !== 'climb' && ape.position.y < 5.0 && d < 4.2) this._launchPerson(s, ux, uz, 8, 9.0);
    }

    // ----- spawns -----
    if (combat) {
      this.tankTimer -= dt;
      if (this.tankTimer <= 0) {
        this.tankTimer = stage.enemy.tankInterval;
        if (this.tanks.length < stage.enemy.maxTanks) this._spawnTank();
      }
      this.chopperTimer -= dt;
      if (this.chopperTimer <= 0) {
        this.chopperTimer = stage.enemy.chopperInterval;
        if (this.choppers.length < stage.enemy.maxChoppers) this._spawnChopper();
      }
      this.soldierTimer -= dt;
      if (this.soldierTimer <= 0) {
        this.soldierTimer = stage.enemy.soldierInterval;
        if (this.soldiers.filter(s => s.state === 'active').length < stage.enemy.maxSoldiers) { this._spawnSoldier(); if (this.stageIndex > 0) this._spawnSoldier(); }
      }
    }

    // ----- tanks -----
    for (let i = this.tanks.length - 1; i >= 0; i--) {
      const t = this.tanks[i]; const gp = t.group.position;
      const dx = ape.position.x - gp.x, dz = ape.position.z - gp.z, d = Math.hypot(dx, dz) || 1;
      const ux = dx / d, uz = dz / d;
      let mx = 0, mz = 0;
      if (d > 36) { mx = ux; mz = uz; } else if (d < 23) { mx = -ux * 0.8; mz = -uz * 0.8; } else { mx = -uz * t.strafe * 0.65; mz = ux * t.strafe * 0.65; }
      const wantYaw = Math.atan2(mx, mz);
      t.yaw = dampAngle(t.yaw, wantYaw, 2.2, dt);
      const speed = 5.2 * clamp(d / 10, 0.35, 1);
      let nx = gp.x + Math.sin(t.yaw) * speed * dt, nz = gp.z + Math.cos(t.yaw) * speed * dt;
      nx = clamp(nx, -PLAY_LIMIT + 4, PLAY_LIMIT - 4); nz = clamp(nz, -PLAY_LIMIT + 4, PLAY_LIMIT - 4);
      for (const tw of this.game.world.towers) {
        if (tw.destroyed) continue;
        const r = 3.3, hw = tw.w / 2, hd = tw.d / 2;
        const cnx = clamp(nx, tw.x - hw, tw.x + hw), cnz = clamp(nz, tw.z - hd, tw.z + hd);
        let ox = nx - cnx, oz = nz - cnz; const od = Math.hypot(ox, oz);
        if (od < r) {
          if (od > 1e-4) { nx += ox / od * (r - od); nz += oz / od * (r - od); }
          else { const l = nx - (tw.x - hw), rr = (tw.x + hw) - nx, b = nz - (tw.z - hd), f = (tw.z + hd) - nz, m = Math.min(l, rr, b, f); if (m === l) nx = tw.x - hw - r; else if (m === rr) nx = tw.x + hw + r; else if (m === b) nz = tw.z - hd - r; else nz = tw.z + hd + r; }
        }
      }
      gp.set(nx, GROUND_Y, nz); t.group.rotation.y = t.yaw;
      // turret tracks the ape
      const aimYaw = Math.atan2(dx, dz) - t.yaw;
      t.turretYaw = dampAngle(t.turretYaw, aimYaw, 4, dt);
      t.turret.rotation.y = t.turretYaw;
      if (combat && d < 82 && time > this.fireGrace) {
        t.fireTimer -= dt;
        if (t.fireTimer <= 0) {
          t.fireTimer = Math.max(2.0, 3.0 - this.stageIndex * 0.22) + Math.random() * 0.9;
          const ang = t.yaw + t.turretYaw;
          const muzzle = new V3(gp.x + Math.sin(ang) * 5.6, GROUND_Y + 2.25, gp.z + Math.cos(ang) * 5.6);
          const flight = d / 36;
          const target = new V3(ape.position.x + ape.vx * flight * 0.55, ape.position.y + 8.5, ape.position.z + ape.vz * flight * 0.55);
          const dir = target.sub(muzzle); dir.x += (Math.random() - 0.5) * 2.0; dir.y += (Math.random() - 0.5) * 1.4; dir.z += (Math.random() - 0.5) * 2.0;
          dir.normalize();
          this._fire('shell', muzzle, dir.multiplyScalar(37), 9.5 * stage.enemy.damage, 0);
          this.effects.fire(muzzle, 4, 2.2); this.effects.sparks(muzzle, 5, 0xffd58a, { speed: 9, size: [0.4, 0.9] });
          this.game.audio.tankShot();
        }
      }
    }

    // ----- choppers -----
    for (let i = this.choppers.length - 1; i >= 0; i--) {
      const c = this.choppers[i];
      c.rotor.rotation.y += dt * 30; c.tailRotor.rotation.x += dt * 24;
      const angle = time * 0.42 * c.orbitDir + c.phase;
      const rad = 17 + 8 * Math.sin(time * 0.62 + c.phase * 1.7);
      let tx = ape.position.x + Math.sin(angle) * rad, tz = ape.position.z + Math.cos(angle) * rad;
      const ty = 15.7 + 2.0 * Math.sin(time * 0.8 + c.phase);
      tx = clamp(tx, -PLAY_LIMIT + 3, PLAY_LIMIT - 3); tz = clamp(tz, -PLAY_LIMIT + 3, PLAY_LIMIT - 3);
      // keep the chopper outside tower footprints
      for (const tw of this.game.world.towers) {
        if (tw.destroyed) continue;
        const r = 3.2, hw = tw.w / 2, hd = tw.d / 2;
        const cnx = clamp(tx, tw.x - hw, tw.x + hw), cnz = clamp(tz, tw.z - hd, tw.z + hd);
        let ox = tx - cnx, oz = tz - cnz; const od = Math.hypot(ox, oz);
        if (od < r) {
          if (od > 1e-4) { tx += ox / od * (r - od); tz += oz / od * (r - od); }
          else { const l = tx - (tw.x - hw), rr = (tw.x + hw) - tx, b = tz - (tw.z - hd), f = (tw.z + hd) - tz, m = Math.min(l, rr, b, f); if (m === l) tx = tw.x - hw - r; else if (m === rr) tx = tw.x + hw + r; else if (m === b) tz = tw.z - hd - r; else tz = tw.z + hd + r; }
        }
      }
      const k = 1 - Math.exp(-2.1 * dt);
      c.x += (tx - c.x) * k; c.z += (tz - c.z) * k; c.y += (ty - c.y) * (1 - Math.exp(-1.8 * dt));
      c.group.position.set(c.x, c.y, c.z);
      const yawT = Math.atan2(ape.position.x - c.x, ape.position.z - c.z);
      c.yaw = dampAngle(c.yaw, yawT, 3.2, dt); c.group.rotation.y = c.yaw;
      c.group.rotation.z = clamp((tx - c.x) * 0.035, -0.3, 0.3);
      c.group.rotation.x = clamp((c.z - tz) * -0.025, -0.2, 0.2);
      const adx = ape.position.x - c.x, ady = (ape.position.y + 8.5) - c.y, adz = ape.position.z - c.z;
      const ad = Math.hypot(adx, ady, adz);
      if (combat && ad < 64 && time > this.fireGrace + 1.0) {
        c.fireTimer -= dt;
        if (c.fireTimer <= 0) {
          c.fireTimer = Math.max(2.1, 3.25 - this.stageIndex * 0.28) + Math.random() * 0.8;
          const fwdX = Math.sin(c.yaw), fwdZ = Math.cos(c.yaw);
          const muzzle = new V3(c.x + fwdX * 1.9, c.y - 0.95, c.z + fwdZ * 1.9);
          const dir = new V3(adx, ady - 1.5, adz).normalize();
          dir.x += (Math.random() - 0.5) * 0.12; dir.y += (Math.random() - 0.5) * 0.1; dir.z += (Math.random() - 0.5) * 0.12; dir.normalize();
          this._fire('rocket', muzzle, dir.multiplyScalar(25), 8.5 * stage.enemy.damage, 1.4);
          this.effects.fire(muzzle, 4, 2.0); this.effects.sparks(muzzle, 4, 0xffd27a, { speed: 8, size: [0.35, 0.8] });
          this.game.audio.rocket();
        }
      }
    }

    // ----- projectiles -----
    for (const p of this.activeProj.slice()) {
      p.life -= dt;
      if (p.life <= 0) { this._killProj(p); continue; }
      const pos = p.mesh.position;
      if (p.kind === 'rocket' && p.homing > 0) {
        const target = new V3(ape.position.x, ape.position.y + 8.2, ape.position.z);
        const want = target.sub(pos).normalize().multiplyScalar(25);
        p.vel.lerp(want, 1 - Math.exp(-1.7 * dt));
        const sp = p.vel.length() || 1; p.vel.multiplyScalar(25 / sp);
        p.trail -= dt;
        if (p.trail <= 0) {
          p.trail = 0.035;
          this.effects.dust(pos, 1, 0xdcd5cc, { radius: 0.2, size: [2.2, 3.2], life: [0.35, 0.7], alpha: 0.34, up: 0.4, speed: 0.2, grow: 2.2 });
          this.effects.sparks(pos, 1, 0xffb24a, { speed: 2, size: [0.7, 1.1], life: [0.12, 0.2], grav: 0 });
        }
      }
      pos.addScaledVector(p.vel, dt);
      if (p.kind !== 'bullet') p.mesh.quaternion.setFromUnitVectors(_zAxis, p.vel.clone().normalize());
      // body hit
      const hx = pos.x - ape.position.x, hz = pos.z - ape.position.z;
      const hd = Math.hypot(hx, hz);
      const bodyR = p.kind === 'bullet' ? 4.0 : 5.0;
      if (hd < bodyR && pos.y > ape.position.y + 0.5 && pos.y < ape.position.y + 17.2) {
        if (p.kind === 'bullet') { this.effects.sparks(pos, 3, 0xffd58a, { speed: 6, size: [0.3, 0.7] }); }
        else { this.effects.explosion(pos, 0.7); this.game.audio.explosion(0.7); }
        this._hitApe(p.damage, pos);
        this._killProj(p); continue;
      }
      // ground hit
      if (pos.y <= GROUND_Y + 0.25) {
        if (p.kind !== 'bullet') {
          pos.y = GROUND_Y + 0.3;
          this.effects.explosion(pos, 0.7); this.effects.ring(new V3(pos.x, GROUND_Y + 0.3, pos.z), 7, 0xffb24a, 0.45);
          this.game.audio.explosion(0.6);
          const sd = Math.hypot(pos.x - ape.position.x, pos.z - ape.position.z);
          if (sd < 7.5 && ape.position.y < 7) this._hitApe(p.damage * 0.55, pos);
        } else this.effects.dust(pos, 1, 0xd9c7b0, { radius: 0.2, size: [1.2, 2.2], life: [0.25, 0.45], alpha: 0.3, up: 0.6, speed: 0.4 });
        this._killProj(p); continue;
      }
      if (Math.abs(pos.x) > 150 || Math.abs(pos.z) > 150 || pos.y > 120) this._killProj(p);
    }
  }

  // ---------- player attacks ----------
  _launchPerson(p, dx, dz, power, up) {
    if (p.state !== 'run' && p.state !== 'active') return false;
    p.state = 'launched'; p.life = 2.4;
    p.vx = dx * power + (Math.random() - 0.5) * 3; p.vz = dz * power + (Math.random() - 0.5) * 3; p.vy = up + Math.random() * 3;
    p.group.position.y += 0.3;
    const pos = new V3(p.x, GROUND_Y + 2, p.z);
    this.effects.dust(pos, 3, 0xe8d9c4, { radius: 1, size: [2, 4], alpha: 0.35, up: 1.2, speed: 1.5 });
    if (p.soldier) { this.game.addScore(130, pos, 'TROOPER OUT'); this.game.audio.impact(); }
    else { this.game.addScore(55, pos, 'SNACK'); this.game.health = Math.min(this.game.maxHealth || 100, this.game.health + 1); }
    return true;
  }

  nearestTarget(ape, maxRange) {
    let best = null, bestScore = Infinity;
    const ax = ape.position.x, az = ape.position.z, ay = ape.position.y + 8.5;
    const fx = Math.sin(ape.facingYaw), fz = Math.cos(ape.facingYaw);
    const consider = (x, z, y, kind) => {
      const dx = x - ax, dz = z - az, d = Math.hypot(dx, dz) - (kind === 'chopper' ? 3 : kind === 'tank' ? 3 : 1.5);
      if (d > maxRange + 3.5) return;
      if (kind === 'chopper' && Math.abs(y - ay) > 11.5) return;
      if ((kind === 'tank' || kind === 'soldier') && ape.position.y > GROUND_Y + 5) return;
      const ty = Math.atan2(dx, dz), ad = Math.abs(angleDiff(ape.facingYaw, ty));
      if (ad > 1.25 && d > 7) return;
      const sc = d + ad * 4;
      if (sc < bestScore) { bestScore = sc; best = { x, z, yaw: ty, kind }; }
    };
    for (const t of this.tanks) consider(t.group.position.x, t.group.position.z, GROUND_Y + 2, 'tank');
    for (const c of this.choppers) consider(c.x, c.z, c.y, 'chopper');
    for (const s of this.soldiers) if (s.state === 'active') consider(s.x, s.z, GROUND_Y + 1, 'soldier');
    return best;
  }

  melee(ape, kind, damageMult = 1) {
    const dirx = Math.sin(ape.facingYaw), dirz = Math.cos(ape.facingYaw);
    const climbing = ape.mode === 'climb';
    const ox = ape.position.x + (climbing ? dirx * 2.2 : 0), oz = ape.position.z + (climbing ? dirz * 2.2 : 0);
    const oy = ape.position.y + 8.5;
    const reach = kind === 'kick' ? 12.4 : 11.3;
    const ground = ape.position.y < GROUND_Y + 5.5;
    let hits = 0;
    const inCone = (dx, dz, d, slack) => { const dot = (dx * dirx + dz * dirz) / (d || 1); return dot > -0.08 || d < slack; };

    for (const t of this.tanks.slice()) {
      if (!ground) break;
      const dx = t.group.position.x - ox, dz = t.group.position.z - oz, d = Math.hypot(dx, dz);
      if (d < reach + 2.8 && inCone(dx, dz, d, 6.5)) {
        this.damageTank(t, (kind === 'kick' ? 52 : 38) * damageMult, dirx, dirz);
        hits++;
      }
    }
    for (const c of this.choppers.slice()) {
      const dx = c.x - ox, dz = c.z - oz, d = Math.hypot(dx, dz), dy = c.y - oy;
      if (d < reach + 2.3 && Math.abs(dy) < 11.0 && inCone(dx, dz, d, 7)) {
        this.damageChopper(c, (kind === 'kick' ? 50 : 38) * damageMult, dirx, dirz);
        hits++;
      }
    }
    if (ground) {
      for (const s of this.soldiers.slice()) {
        if (s.state !== 'active') continue;
        const dx = s.x - ox, dz = s.z - oz, d = Math.hypot(dx, dz);
        if (d < reach + 1.3 && inCone(dx, dz, d, 5)) { if (this._launchPerson(s, dx / (d || 1), dz / (d || 1), 12, 10)) hits++; }
      }
      for (const p of this.people) {
        if (!p.active || p.state !== 'run') continue;
        const dx = p.x - ox, dz = p.z - oz, d = Math.hypot(dx, dz);
        if (d < reach + 1.6 && inCone(dx, dz, d, 5.5)) { this._launchPerson(p, dx / (d || 1), dz / (d || 1), 11, 9); hits++; }
      }
    }
    return hits;
  }

  groundSlam(pos, damageMult = 1) {
    const R = 17;
    let hits = 0;
    for (const t of this.tanks.slice()) {
      const dx = t.group.position.x - pos.x, dz = t.group.position.z - pos.z;
      if (Math.hypot(dx, dz) < R) { this.damageTank(t, 999, dx / (Math.hypot(dx, dz) || 1), dz / (Math.hypot(dx, dz) || 1)); hits++; }
    }
    for (const c of this.choppers.slice()) {
      const dx = c.x - pos.x, dz = c.z - pos.z, d = Math.hypot(dx, dz);
      if (d < R && c.y - pos.y < 24) { this.damageChopper(c, 72 * damageMult, dx / (d || 1), dz / (d || 1)); hits++; }
    }
    for (const s of this.soldiers.slice()) {
      if (s.state !== 'active') continue;
      const dx = s.x - pos.x, dz = s.z - pos.z, d = Math.hypot(dx, dz);
      if (d < R) { if (this._launchPerson(s, dx / (d || 1), dz / (d || 1), 16, 13)) hits++; }
    }
    for (const p of this.people) {
      if (!p.active || p.state !== 'run') continue;
      const dx = p.x - pos.x, dz = p.z - pos.z, d = Math.hypot(dx, dz);
      if (d < R) { this._launchPerson(p, dx / (d || 1), dz / (d || 1), 15, 12); hits++; }
    }
    return hits;
  }

  damageTank(t, dmg, dx, dz) {
    t.hp -= dmg;
    const gp = t.group.position;
    const hitPos = new V3(gp.x, GROUND_Y + 2.4, gp.z);
    if (t.hp > 0) {
      gp.x = clamp(gp.x + dx * 1.1, -PLAY_LIMIT + 4, PLAY_LIMIT - 4); gp.z = clamp(gp.z + dz * 1.1, -PLAY_LIMIT + 4, PLAY_LIMIT - 4);
      this.effects.sparks(hitPos, 10, 0xffc46b, { speed: 14, size: [0.4, 1.0], dir: { x: dx * 5, z: dz * 5 } });
      return;
    }
    const idx = this.tanks.indexOf(t); if (idx >= 0) this.tanks.splice(idx, 1);
    this.group.remove(t.group);
    this.effects.explosion(hitPos, 1.35); this.effects.ring(new V3(gp.x, GROUND_Y + 0.3, gp.z), 11, 0xffb24a, 0.5);
    this.game.audio.explosion(1.1);
    this.game.addScore(450, new V3(gp.x, GROUND_Y + 4, gp.z), 'TANK DOWN');
    if (Math.random() < 0.5) this.dropPickup(gp.x, gp.z);
    this._checkClear();
  }

  damageChopper(c, dmg, dx, dz) {
    c.hp -= dmg;
    const hitPos = new V3(c.x, c.y, c.z);
    if (c.hp > 0) {
      c.x = clamp(c.x + dx * 1.6, -PLAY_LIMIT + 3, PLAY_LIMIT - 3); c.z = clamp(c.z + dz * 1.6, -PLAY_LIMIT + 3, PLAY_LIMIT - 3);
      c.fireTimer = Math.max(c.fireTimer, 0.45);
      this.effects.sparks(hitPos, 12, 0xffc46b, { speed: 16, size: [0.4, 1.1] });
      this.effects.dust(hitPos, 3, 0x4a4642, { radius: 1.5, size: [3, 5], alpha: 0.4, up: 0.5, speed: 2 });
      return;
    }
    const idx = this.choppers.indexOf(c); if (idx >= 0) this.choppers.splice(idx, 1);
    this.group.remove(c.group);
    this.effects.explosion(hitPos, 1.5);
    this.effects.debrisBurst(hitPos, 16, [0x2b2f2a, 0x4d5349, 0x1b1d1c], { power: 16, up: 11, size: [0.4, 1.3], spread: 2.5 });
    this.game.audio.explosion(1.2);
    this.game.addScore(700, new V3(c.x, c.y + 2.5, c.z), 'GUNSHIP DOWN');
    if (Math.random() < 0.55) this.dropPickup(clamp(c.x, -86, 86), clamp(c.z, -86, 86));
    this._checkClear();
  }

  _checkClear() { /* reserved for future score hooks */ }
  _removeProj(p) { this._killProj(p); }
}
