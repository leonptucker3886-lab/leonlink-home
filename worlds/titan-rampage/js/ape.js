// KONG — the playable giant ape. Procedural model, rig and movement physics.
import * as THREE from '../lib/three.module.js';
import {
  GROUND_Y, PLAY_LIMIT, APE_SPEED, CLIMB_SPEED, SIDLE_SPEED, JUMP_SPEED, GRAVITY,
  TAU, clamp, lerp, damp, dampAngle
} from './config.js';
import { rectPoint, rectNearest } from './world.js';

const ZERO_IN = { mx: 0, mz: 0, forward: 0, strafe: 0, jumpPressed: false, grabPressed: false };

function furTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#d6d0c8'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 700; i++) {
    const x = Math.random() * 128, y = Math.random() * 128, len = 4 + Math.random() * 10;
    g.strokeStyle = Math.random() < 0.55 ? 'rgba(60,45,35,.20)' : 'rgba(255,245,230,.16)';
    g.lineWidth = 1 + Math.random() * 1.6;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 4, y + len); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Ape {
  constructor(scene, effects) {
    this.scene = scene; this.effects = effects;
    this.group = new THREE.Group(); this.group.name = 'KONG';
    scene.add(this.group);
    this.position = this.group.position;
    this.position.set(0, GROUND_Y, 88);
    this.facingYaw = Math.PI;
    this.vx = 0; this.vz = 0; this.vy = 0;
    this.mode = 'ground'; // ground | air | climb
    this.grounded = true; this.slamming = false; this.fury = false;
    this.radius = 2.7;
    this.climbTower = null; this.climbU = 0; this.climbPhase = 0; this.climbMoving = 0;
    this.walkPhase = 0; this.moveBlend = 0; this.time = 0;
    this.anim = { attack: null, side: 1 };
    this.roarT = 0; this.roarDur = 1.15;
    this.onAttackHit = null; this.onSlam = null; this.onLand = null;
    this._build();
  }

  _build() {
    const furT = furTexture();
    const furDark = new THREE.MeshStandardMaterial({ color: '#6a5144', map: furT, roughness: 0.96, metalness: 0.02 });
    const furMid = new THREE.MeshStandardMaterial({ color: '#806354', map: furT, roughness: 0.95, metalness: 0.02 });
    const furLight = new THREE.MeshStandardMaterial({ color: '#b2947d', map: furT, roughness: 0.93, metalness: 0.02 });
    const skin = new THREE.MeshStandardMaterial({ color: '#5d4a42', roughness: 0.82, metalness: 0.03 });
    const darkSkin = new THREE.MeshStandardMaterial({ color: '#2a201d', roughness: 0.75 });
    const noseMat = new THREE.MeshStandardMaterial({ color: '#161110', roughness: 0.55 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ff9d2e', emissiveIntensity: 2.4, roughness: 0.25, toneMapped: false });
    const toothMat = new THREE.MeshStandardMaterial({ color: '#f2e7d2', roughness: 0.45 });
    this.mats = { furDark, furMid, furLight, eyeMat };

    const add = (geo, mat, parent, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz);
      m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
    };

    // hips, torso
    this.hips = new THREE.Group(); this.hips.position.y = 5.4; this.group.add(this.hips);
    add(new THREE.SphereGeometry(1, 16, 12), furDark, this.hips, 0, 0.1, 0, 2.75, 1.8, 2.25);
    this.torso = new THREE.Group(); this.torso.position.set(0, 0.6, 0); this.hips.add(this.torso);
    add(new THREE.SphereGeometry(1, 20, 16), furMid, this.torso, 0, 2.9, 0, 3.75, 3.25, 2.65);      // chest
    add(new THREE.SphereGeometry(1, 16, 12), furMid, this.torso, 0, 0.7, 0.35, 3.0, 2.2, 2.35);      // belly
    add(new THREE.SphereGeometry(1, 16, 12), furDark, this.torso, 0, 4.0, -0.85, 2.95, 2.3, 1.95);    // back hump
    add(new THREE.SphereGeometry(1, 18, 14), furLight, this.torso, 0, 2.55, 2.02, 2.35, 2.35, 0.62);  // chest patch
    add(new THREE.SphereGeometry(1, 14, 10), furLight, this.torso, 0, 0.55, 2.15, 1.85, 1.45, 0.48);
    // shoulder fur spikes
    const spikeGeo = new THREE.ConeGeometry(0.55, 1.5, 5);
    for (const [x, y, z, rz, rx] of [[-2.2, 5.45, 0.1, 0.55, 0.25], [2.2, 5.45, 0.1, -0.55, 0.25], [-1.2, 5.7, -0.8, 0.25, -0.4], [1.2, 5.7, -0.8, -0.25, -0.4], [0, 4.9, -1.7, 0, -0.85]]) {
      const sp = add(spikeGeo, furDark, this.torso, x, y, z); sp.rotation.set(rx, 0, rz);
    }
    // neck
    add(new THREE.CylinderGeometry(1.45, 1.85, 1.5, 12), furDark, this.torso, 0, 5.65, 0.25);

    // head
    this.head = new THREE.Group(); this.head.position.set(0, 6.55, 0.55); this.torso.add(this.head);
    add(new THREE.SphereGeometry(1, 18, 14), furMid, this.head, 0, 0.55, 0, 1.98, 1.86, 1.92);
    add(new THREE.SphereGeometry(1, 14, 10), furLight, this.head, 0, 1.95, -0.12, 1.05, 0.74, 1.15);   // silver crown
    add(new THREE.SphereGeometry(1, 14, 10), darkSkin, this.head, 0, 0.03, 1.32, 1.48, 0.88, 1.12);    // muzzle
    add(new THREE.SphereGeometry(1, 12, 8), noseMat, this.head, 0, 0.28, 2.33, 0.62, 0.36, 0.32);      // nose
    add(new THREE.SphereGeometry(1, 12, 8), darkSkin, this.head, -0.62, 0.74, 1.74, 0.38, 0.3, 0.3);    // eye sockets
    add(new THREE.SphereGeometry(1, 12, 8), darkSkin, this.head, 0.62, 0.74, 1.74, 0.38, 0.3, 0.3);
    add(new THREE.SphereGeometry(0.215, 12, 10), eyeMat, this.head, -0.62, 0.76, 1.93);
    add(new THREE.SphereGeometry(0.215, 12, 10), eyeMat, this.head, 0.62, 0.76, 1.93);
    const browGeo = new THREE.BoxGeometry(1.45, 0.42, 0.72);
    const bL = add(browGeo, furDark, this.head, -0.72, 1.1, 1.62); bL.rotation.set(0.1, 0.1, -0.16);
    const bR = add(browGeo, furDark, this.head, 0.72, 1.1, 1.62); bR.rotation.set(0.1, -0.1, 0.16);
    add(new THREE.SphereGeometry(1, 10, 8), furDark, this.head, -1.92, 0.58, -0.12, 0.42, 0.7, 0.55);  // ears
    add(new THREE.SphereGeometry(1, 10, 8), furDark, this.head, 1.92, 0.58, -0.12, 0.42, 0.7, 0.55);
    // cheek tufts
    const cheek = new THREE.ConeGeometry(0.42, 1.25, 5);
    const cL = add(cheek, furLight, this.head, -1.45, -0.28, 0.72); cL.rotation.set(0.4, 0, 2.05);
    const cR = add(cheek, furLight, this.head, 1.45, -0.28, 0.72); cR.rotation.set(0.4, 0, -2.05);
    // upper teeth
    const toothGeo = new THREE.ConeGeometry(0.15, 0.48, 5);
    for (const [x, z, y] of [[-0.78, 2.04, -0.24], [0.78, 2.04, -0.24], [-0.36, 2.2, -0.3], [0.36, 2.2, -0.3]]) {
      const th = add(toothGeo, toothMat, this.head, x, y, z); th.rotation.x = Math.PI;
    }
    // jaw
    this.jaw = new THREE.Group(); this.jaw.position.set(0, -0.36, 0.55); this.head.add(this.jaw);
    add(new THREE.SphereGeometry(1, 14, 10), darkSkin, this.jaw, 0, -0.2, 0.72, 1.26, 0.5, 1.02);
    add(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: '#7c3636', roughness: 0.7 }), this.jaw, 0, -0.06, 1.1, 0.78, 0.2, 0.52);
    for (const x of [-0.7, 0.7]) { const t = add(toothGeo, toothMat, this.jaw, x, 0.08, 1.42, 0.8, 0.8, 0.8); }

    // arms
    const upperGeo = new THREE.CapsuleGeometry(1.16, 1.05, 5, 12);
    const foreGeo = new THREE.CapsuleGeometry(1.36, 1.25, 5, 12);
    const makeArm = (side) => {
      const arm = new THREE.Group(); arm.position.set(side * 3.65, 4.7, 0.15); this.torso.add(arm);
      add(new THREE.SphereGeometry(1, 14, 12), furMid, arm, side * 0.25, 0.15, 0, 2.0, 1.85, 1.95);
      add(upperGeo, furMid, arm, 0, -1.55, 0);
      for (let k = 0; k < 2; k++) { const sp = add(spikeGeo, furDark, arm, side * (0.9 + k * 0.25), -0.35 - k * 0.8, -0.55, 0.75, 0.8, 0.75); sp.rotation.set(-0.5, 0, side * 0.9); }
      const elbow = new THREE.Group(); elbow.position.set(0, -3.2, 0); arm.add(elbow);
      add(foreGeo, furMid, elbow, 0, -1.9, 0);
      const fist = new THREE.Group(); fist.position.set(0, -4.05, 0); elbow.add(fist);
      add(new THREE.SphereGeometry(1, 16, 12), furDark, fist, 0, 0, 0.1, 1.62, 1.48, 1.58);
      add(new THREE.SphereGeometry(1, 12, 8), skin, fist, 0, -0.35, 0.95, 1.25, 0.78, 0.9);         // knuckles
      for (const x of [-0.62, -0.2, 0.2, 0.62]) add(new THREE.SphereGeometry(0.3, 8, 6), darkSkin, fist, x, -0.45, 1.64, 1, 1.05, 0.8);
      return { arm, elbow, fist };
    };
    const AL = makeArm(-1), AR = makeArm(1);
    this.armL = AL.arm; this.elbowL = AL.elbow; this.fistL = AL.fist;
    this.armR = AR.arm; this.elbowR = AR.elbow; this.fistR = AR.fist;

    // legs
    const thighGeo = new THREE.CapsuleGeometry(1.3, 0.35, 5, 12);
    const shinGeo = new THREE.CapsuleGeometry(0.98, 0.32, 5, 10);
    const makeLeg = (side) => {
      const leg = new THREE.Group(); leg.position.set(side * 1.62, -0.3, 0); this.hips.add(leg);
      add(thighGeo, furDark, leg, 0, -1.0, 0);
      const knee = new THREE.Group(); knee.position.set(0, -2.2, 0); leg.add(knee);
      add(shinGeo, furDark, knee, 0, -1.05, 0);
      const foot = new THREE.Group(); foot.position.set(0, -2.1, 0); knee.add(foot);
      add(new THREE.SphereGeometry(1, 14, 10), darkSkin, foot, 0, -0.16, 0.52, 1.38, 0.56, 2.05);
      for (const x of [-0.82, -0.28, 0.28, 0.82]) add(new THREE.SphereGeometry(0.32, 8, 6), furDark, foot, x, -0.3, 2.25, 0.95, 0.75, 1.15);
      return { leg, knee, foot };
    };
    const LL = makeLeg(-1), LR = makeLeg(1);
    this.legL = LL.leg; this.kneeL = LL.knee; this.footL = LL.foot;
    this.legR = LR.leg; this.kneeR = LR.knee; this.footR = LR.foot;

    this.group.rotation.y = this.facingYaw;
  }

  reset(x = 0, z = 88, yaw = Math.PI, hero = false) {
    this.position.set(x, GROUND_Y, z);
    this.facingYaw = yaw; this.group.rotation.y = yaw;
    this.vx = this.vz = this.vy = 0; this.mode = 'ground'; this.grounded = true; this.slamming = false; this.fury = false;
    this.climbTower = null; this.climbU = 0; this.climbPhase = 0; this.climbMoving = 0;
    this.walkPhase = 0; this.moveBlend = 0; this.anim.attack = null; this.roarT = hero ? 0.4 : 0;
    this.idlePose(1);
  }

  startAttack(kind) {
    if (this.anim.attack) return false;
    this.anim.side = -this.anim.side || 1;
    this.anim.attack = { kind, t: 0, dur: kind === 'kick' ? 0.5 : 0.4, hitAt: kind === 'kick' ? 0.2 : 0.155, hit: false, side: this.anim.side };
    if (this.roarT > 0) this.roarT = 0;
    return true;
  }

  startRoar() { if (this.anim.attack || this.roarT > 0.2) return false; this.roarT = this.roarDur; return true; }

  jump() {
    if (this.mode === 'climb') return this.leap();
    if (this.mode === 'ground' && this.grounded) {
      this.vy = JUMP_SPEED; this.grounded = false; this.mode = 'air'; this.slamming = false;
      return true;
    }
    if (this.mode === 'air' && !this.slamming) {
      this.slamming = true; this.vy = -46; this.vx = 0; this.vz = 0;
      return true;
    }
    return false;
  }

  latch(tower) {
    if (this.mode === 'climb' || !tower || tower.destroyed) return false;
    const near = rectNearest(tower, this.position.x, this.position.z);
    const minY = GROUND_Y + 1.7, maxY = Math.max(minY, tower.topY - 2.2);
    const fromAir = this.mode === 'air';
    this.mode = 'climb'; this.grounded = false; this.slamming = false; this.vy = 0; this.vx = 0; this.vz = 0;
    this.climbTower = tower; this.climbU = near.u;
    this.position.y = clamp(fromAir ? this.position.y : minY, minY, maxY);
    this.anim.attack = null; this.roarT = 0;
    this._placeOnWall(tower, near.u);
    return true;
  }

  _placeOnWall(tower, u) {
    const p = rectPoint(tower, u);
    this.position.x = p.x + p.nx * 2.75; this.position.z = p.z + p.nz * 2.75;
    this.facingYaw = Math.atan2(-p.nx, -p.nz);
  }

  leap() {
    if (this.mode !== 'climb' || !this.climbTower) return false;
    const p = rectPoint(this.climbTower, this.climbU);
    this.mode = 'air'; this.grounded = false; this.vy = 8.6; this.vx = p.nx * 12; this.vz = p.nz * 12;
    this.position.x = p.x + p.nx * 3.4; this.position.z = p.z + p.nz * 3.4;
    this.facingYaw = Math.atan2(p.nx, p.nz);
    this.climbTower = null; this.slamming = false; this.anim.attack = null;
    return true;
  }

  dropFromTower(power = 9) {
    if (this.mode !== 'climb' || !this.climbTower) return;
    const p = rectPoint(this.climbTower, this.climbU);
    this.mode = 'air'; this.grounded = false; this.vy = 6.5; this.vx = p.nx * power; this.vz = p.nz * power;
    this.position.x = p.x + p.nx * 3.6; this.position.z = p.z + p.nz * 3.6;
    this.facingYaw = Math.atan2(p.nx, p.nz);
    this.climbTower = null; this.slamming = false; this.anim.attack = null;
  }

  update(dt, inp, world) {
    this.time += dt;
    if (inp.jumpPressed) this.jump();
    if (this.mode === 'climb') this._updateClimb(dt, inp);
    else this._updateGroundAir(dt, inp, world);

    // attack timing
    const a = this.anim.attack;
    if (a) {
      a.t += dt;
      if (!a.hit && a.t >= a.hitAt) {
        a.hit = true;
        if (this.onAttackHit) this.onAttackHit(a.kind, this.mode);
      }
      if (a.t >= a.dur) this.anim.attack = null;
    }
    if (this.roarT > 0) this.roarT = Math.max(0, this.roarT - dt);
    this.group.position.copy(this.position);
    this.group.rotation.y = this.facingYaw;
    this._pose(dt);
  }

  _updateClimb(dt, inp) {
    const t = this.climbTower;
    if (!t || t.destroyed || t.activeSections === 0 || t.topY <= GROUND_Y + 3) {
      const p = t ? rectPoint(t, this.climbU) : { nx: 0, nz: 1 };
      this.mode = 'air'; this.grounded = false; this.vy = 4; this.vx = p.nx * 7; this.vz = p.nz * 7; this.climbTower = null;
      return;
    }
    const a = this.anim.attack;
    const slow = a && a.t < a.dur * 0.78 ? 0.22 : 1;
    const minY = GROUND_Y + 1.3, maxY = Math.max(minY, t.topY - 2.1);
    const up = inp.forward || 0, side = inp.strafe || 0;
    const climbing = Math.abs(up) + Math.abs(side) > 0.08;
    this.position.y = clamp(this.position.y + up * CLIMB_SPEED * slow * dt, minY, maxY);
    this.climbU += side * SIDLE_SPEED * slow * dt;
    this.climbMoving = damp(this.climbMoving, climbing ? Math.min(1, Math.hypot(up, side)) : 0, 10, dt);
    if (climbing) this.climbPhase += (Math.abs(up) * CLIMB_SPEED + Math.abs(side) * SIDLE_SPEED) * slow * dt * 0.82;
    // vault over the roof lip
    if (up > 0.1 && this.position.y >= t.topY - 2.35 && t.topY - GROUND_Y > 6) {
      const p = rectPoint(t, this.climbU);
      this.mode = 'ground'; this.grounded = true; this.vy = 0; this.vx = 0; this.vz = 0;
      this.position.set(p.x - p.nx * 2.2, t.topY, p.z - p.nz * 2.2);
      this.climbTower = null; this.facingYaw = Math.atan2(-p.nx, -p.nz);
      return;
    }
    this._placeOnWall(t, this.climbU);
  }

  _updateGroundAir(dt, inp, world) {
    if (inp.grabPressed && this.mode === 'air') { /* handled by Game latch if near */ }
    const attacking = this.anim.attack;
    const slow = attacking && attacking.t < attacking.dur * 0.78 ? 0.25 : 1;
    const speed = APE_SPEED * (this.fury ? 1.3 : 1) * slow;
    const moving = Math.abs(inp.mx) + Math.abs(inp.mz) > 0.05;
    if (this.mode === 'ground') {
      this.vx = damp(this.vx, inp.mx * speed, 13, dt);
      this.vz = damp(this.vz, inp.mz * speed, 13, dt);
      if (moving) this.facingYaw = dampAngle(this.facingYaw, Math.atan2(inp.mx, inp.mz), 12, dt);
    } else {
      if (this.slamming) { this.vx = 0; this.vz = 0; }
      else {
        this.vx = damp(this.vx, inp.mx * speed * 0.85, 3.0, dt);
        this.vz = damp(this.vz, inp.mz * speed * 0.85, 3.0, dt);
        if (moving) this.facingYaw = dampAngle(this.facingYaw, Math.atan2(inp.mx, inp.mz), 7, dt);
      }
    }
    this.position.x += this.vx * dt; this.position.z += this.vz * dt;
    const lim = PLAY_LIMIT - 1.5;
    if (this.position.x > lim) { this.position.x = lim; this.vx = 0; }
    if (this.position.x < -lim) { this.position.x = -lim; this.vx = 0; }
    if (this.position.z > lim) { this.position.z = lim; this.vz = 0; }
    if (this.position.z < -lim) { this.position.z = -lim; this.vz = 0; }

    // push out of tower footprints while below the roofline
    if (world) {
      for (const t of world.towers) {
        if (t.destroyed || t.activeSections === 0) continue;
        if (this.position.y >= t.topY - 1.0) continue;
        const hw = t.w / 2, hd = t.d / 2, r = this.radius;
        const nx = clamp(this.position.x, t.x - hw, t.x + hw), nz = clamp(this.position.z, t.z - hd, t.z + hd);
        let dx = this.position.x - nx, dz = this.position.z - nz;
        const d2 = dx * dx + dz * dz;
        if (d2 < r * r) {
          if (d2 > 1e-6) {
            const d = Math.sqrt(d2), push = r - d;
            this.position.x += (dx / d) * push; this.position.z += (dz / d) * push;
          } else {
            // inside: push out via the nearest face
            const lx = this.position.x - (t.x - hw), rx = (t.x + hw) - this.position.x;
            const lz = this.position.z - (t.z - hd), rz = (t.z + hd) - this.position.z;
            const m = Math.min(lx, rx, lz, rz);
            if (m === lx) this.position.x = t.x - hw - r; else if (m === rx) this.position.x = t.x + hw + r;
            else if (m === lz) this.position.z = t.z - hd - r; else this.position.z = t.z + hd + r;
          }
        }
      }
    }

    // find floor under the ape
    let floorY = GROUND_Y;
    if (world) {
      for (const t of world.towers) {
        if (t.destroyed || t.activeSections === 0) continue;
        if (Math.abs(this.position.x - t.x) < t.w / 2 + 0.7 && Math.abs(this.position.z - t.z) < t.d / 2 + 0.7) {
          if (t.topY <= this.position.y + 0.95 && t.topY > floorY) floorY = t.topY;
        }
      }
    }
    if (this.grounded) {
      if (floorY < this.position.y - 0.08) { this.grounded = false; this.mode = 'air'; this.vy = 0; }
      else { this.position.y = floorY; this.vy = 0; }
    }
    if (!this.grounded || this.mode === 'air') {
      this.vy += GRAVITY * dt;
      this.position.y += this.vy * dt;
      if (this.position.y <= floorY && this.vy <= 0) {
        const impact = -this.vy, wasSlam = this.slamming;
        this.position.y = floorY; this.vy = 0; this.vx *= 0.35; this.vz *= 0.35;
        this.grounded = true; this.mode = 'ground'; this.slamming = false;
        if (wasSlam) { if (this.onSlam) this.onSlam(this.position.clone()); }
        else if (impact > 9 && this.onLand) this.onLand(clamp(impact / 30, 0, 1), false);
      }
    }
  }

  _pose(dt) {
    const t = this.time;
    const breathe = Math.sin(t * 2.1) * 0.5 + 0.5;
    let hipsY = 5.4, torsoX = 0.12, torsoY = 0, torsoZ = 0, headX = -0.06, headY = 0, headZ = 0;
    let armXL = -0.1, armXR = -0.1, armZL = -0.16, armZR = 0.16, armYL = 0, armYR = 0;
    let elbL = -0.26, elbR = -0.26, jawX = 0.06;
    let legXL = -0.05, legXR = -0.05, legZL = -0.07, legZR = 0.07, kneeL = 0.17, kneeR = 0.17, footL = -0.1, footR = -0.1;
    const speed = Math.hypot(this.vx, this.vz);

    if (this.mode === 'climb') {
      const m = this.climbMoving, c = Math.sin(this.climbPhase), c2 = Math.cos(this.climbPhase);
      hipsY = 5.25 + Math.abs(c2) * 0.16 * m;
      torsoX = 0.08 + 0.04 * m; torsoY = c * 0.07 * m; headX = -0.42;
      armXL = -2.14 - 0.4 * c * m; armXR = -2.14 + 0.4 * c * m;
      armZL = -0.28; armZR = 0.28; armYL = 0.12; armYR = -0.12;
      elbL = -0.62 + 0.25 * c * m; elbR = -0.62 - 0.25 * c * m;
      legXL = -1.05 + 0.38 * c * m; legXR = -1.05 - 0.38 * c * m;
      legZL = -0.26; legZR = 0.26; kneeL = 1.42 - 0.32 * c * m; kneeR = 1.42 + 0.32 * c * m;
      footL = 0.32; footR = 0.32;
    } else if (this.mode === 'air') {
      const k = clamp(-this.vy / 32, 0, 1);
      if (this.slamming) {
        torsoX = 0.28; headX = 0.12;
        armXL = armXR = -2.72; armZL = -0.38; armZR = 0.38; elbL = elbR = -0.08;
        legXL = legXR = -0.46; legZL = -0.2; legZR = 0.2; kneeL = kneeR = 1.1; footL = footR = 0.3;
      } else {
        torsoX = 0.08 + k * 0.18; headX = -0.12 + k * 0.15;
        armXL = -0.55 - k * 0.55; armXR = -0.55 - k * 0.55; armZL = -0.62; armZR = 0.62; elbL = elbR = -0.45;
        legXL = -0.35 - k * 0.15; legXR = -0.25 - k * 0.1; kneeL = 0.72 + k * 0.25; kneeR = 0.62 + k * 0.2;
        legZL = -0.12; legZR = 0.12;
      }
    } else {
      const targetBlend = speed > 0.7 ? 1 : 0;
      this.moveBlend = damp(this.moveBlend, targetBlend, 9, dt);
      const m = this.moveBlend, s = Math.sin(this.walkPhase), c = Math.cos(this.walkPhase);
      if (m > 0.01) this.walkPhase += Math.max(speed, 3) * dt * 0.62;
      // idle hunch
      torsoX = 0.14 + 0.02 * breathe; headX = -0.06 + 0.03 * breathe; hipsY = 5.4 + 0.035 * breathe;
      armXL += -0.02 * breathe; armXR += -0.02 * breathe;
      // knuckle-run blend
      torsoX = lerp(torsoX, 0.46, m);
      hipsY = lerp(hipsY, 5.22 + 0.26 * Math.abs(c), m);
      armXL = lerp(armXL, -0.64 - 0.46 * s, m); armXR = lerp(armXR, -0.64 + 0.46 * s, m);
      armZL = lerp(armZL, -0.24, m); armZR = lerp(armZR, 0.24, m);
      elbL = lerp(elbL, -0.2 - 0.12 * Math.max(0, s), m); elbR = lerp(elbR, -0.2 - 0.12 * Math.max(0, -s), m);
      legXL = lerp(legXL, -0.1 + 0.5 * s, m); legXR = lerp(legXR, -0.1 - 0.5 * s, m);
      legZL = lerp(legZL, -0.1, m); legZR = lerp(legZR, 0.1, m);
      kneeL = lerp(kneeL, 0.18 + Math.max(0, -s) * 0.72, m); kneeR = lerp(kneeR, 0.18 + Math.max(0, s) * 0.72, m);
      footL = -0.1 - Math.max(0, -s) * 0.22 * m; footR = -0.1 - Math.max(0, s) * 0.22 * m;
      torsoY += s * 0.1 * m; torsoZ = c * 0.035 * m;
    }

    // attack overlay
    const a = this.anim.attack;
    if (a) {
      const p = clamp(a.t / a.dur, 0, 1);
      const e = Math.sin(Math.PI * Math.pow(p, 0.82));
      if (a.kind === 'punch') {
        if (this.mode === 'climb') {
          armXR = lerp(armXR, -1.82, e); elbR = lerp(elbR, -0.02, e); torsoX += 0.24 * e; torsoY -= 0.14 * e * (a.side > 0 ? 1 : -1);
          armXL = lerp(armXL, -2.35, e * 0.5);
        } else if (a.side > 0) {
          armXR = lerp(armXR, -1.5 + torsoX * 0.45, e); elbR = lerp(elbR, -0.05, e); armZR = lerp(armZR, 0.22, e);
          torsoY += -0.52 * e; armXL = lerp(armXL, 0.35, e); armZL = lerp(armZL, -0.42, e); elbL = lerp(elbL, -0.5, e);
          legXR = lerp(legXR, -0.24, e);
        } else {
          armXL = lerp(armXL, -1.5 + torsoX * 0.45, e); elbL = lerp(elbL, -0.05, e); armZL = lerp(armZL, -0.22, e);
          torsoY += 0.52 * e; armXR = lerp(armXR, 0.35, e); armZR = lerp(armZR, 0.42, e); elbR = lerp(elbR, -0.5, e);
          legXL = lerp(legXL, -0.24, e);
        }
      } else {
        if (this.mode === 'climb') {
          legXR = lerp(legXR, -1.6, e); kneeR = lerp(kneeR, 0.2, e); torsoX += 0.16 * e;
          armXL = lerp(armXL, -2.45, e); elbL = lerp(elbL, -0.3, e);
        } else if (a.side > 0) {
          legXR = lerp(legXR, -1.48, e); kneeR = lerp(kneeR, 0.08 + 0.16 * (1 - e), e); footR = lerp(footR, -0.35, e);
          legXL = lerp(legXL, 0.16, e); torsoX += -0.24 * e; torsoY += 0.16 * e;
          armXL = lerp(armXL, 0.3, e); armXR = lerp(armXR, 0.3, e); armZL = lerp(armZL, -0.55, e); armZR = lerp(armZR, 0.55, e); elbL = lerp(elbL, -0.7, e); elbR = lerp(elbR, -0.7, e);
        } else {
          legXL = lerp(legXL, -1.48, e); kneeL = lerp(kneeL, 0.08 + 0.16 * (1 - e), e); footL = lerp(footL, -0.35, e);
          legXR = lerp(legXR, 0.16, e); torsoX += -0.24 * e; torsoY += -0.16 * e;
          armXL = lerp(armXL, 0.3, e); armXR = lerp(armXR, 0.3, e); armZL = lerp(armZL, -0.55, e); armZR = lerp(armZR, 0.55, e); elbL = lerp(elbL, -0.7, e); elbR = lerp(elbR, -0.7, e);
        }
      }
    }

    // roar + chest beat
    if (this.roarT > 0) {
      const rt = 1 - this.roarT / this.roarDur;
      const env = Math.sin(Math.PI * clamp(rt * 1.05, 0, 1));
      const beat = Math.sin(rt * Math.PI * 6.5);
      torsoX = lerp(torsoX, -0.14, env); headX = lerp(headX, -0.5, env); headZ = 0;
      jawX += 0.32 * env * (0.6 + 0.4 * Math.abs(beat));
      armXL = lerp(armXL, -0.9 - 0.28 * beat, env); armXR = lerp(armXR, -0.9 + 0.28 * beat, env);
      armZL = lerp(armZL, -0.66, env); armZR = lerp(armZR, 0.66, env);
      elbL = lerp(elbL, -1.58 - 0.1 * beat, env); elbR = lerp(elbR, -1.58 + 0.1 * beat, env);
      armYL = 0; armYR = 0;
    }

    this.hips.position.y = hipsY;
    this.torso.rotation.set(torsoX, torsoY, torsoZ);
    this.head.rotation.set(headX, headY, headZ);
    this.jaw.rotation.x = jawX;
    this.armL.rotation.set(armXL, armYL, armZL); this.armR.rotation.set(armXR, armYR, armZR);
    this.elbowL.rotation.x = elbL; this.elbowR.rotation.x = elbR;
    this.legL.rotation.set(legXL, 0, legZL); this.legR.rotation.set(legXR, 0, legZR);
    this.kneeL.rotation.x = kneeL; this.kneeR.rotation.x = kneeR;
    this.footL.rotation.x = footL; this.footR.rotation.x = footR;
  }

  idlePose(dt) { this.time += dt; this._pose(dt); }
}
