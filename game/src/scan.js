// scan.js — the scan pulse and what it finds.
// One job: scanning must ANSWER — a pulse you can see, a result you can feel.
// A scan finds every undiscovered planet/site whose centre is inside the pulse
// radius when the pulse reaches it. Nothing is found by luck alone: range is
// a real number (55, or 110 after the Rinjani long-range upgrade).

import * as THREE from 'three';

export class Scanner {
  constructor(scene) {
    this.scene = scene;
    this.cooldown = 0;
    this.cooldownMax = 2.5;
    this.baseRange = 55;
    this.longRange = false;
    this.longRangeOnce = false; // Gravity Current: next scan only, then spent
    this.freeScanOnce = false; // Gravity Well: next scan costs 0 fuel
    this.anomalyBonus = 0; // Anomaly Magnet upgrade: anomalies trigger 20u farther
    this.cost = 3;
    this.active = null; // {mesh, shell, radius, maxRadius, found:Set, onHit}
    this.effects = [];
    this._ringGeo = new THREE.RingGeometry(0.96, 1.0, 96);
  }

  get range() { return (this.longRange || this.longRangeOnce) ? 110 : this.baseRange; }
  get ready() { return this.cooldown <= 0 && !this.active; }

  update(dt) {
    if (this.cooldown > 0) this.cooldown -= dt;
    if (this.active) this.updatePulse(dt);
    for (let i = this.effects.length - 1; i >= 0; i--) {
      if (!this.effects[i].update(dt)) {
        this.effects[i].dispose(this.scene);
        this.effects.splice(i, 1);
      }
    }
  }

  // Fire a pulse from `origin`. onHit(target) is called per discovery.
  // Returns 'fired' | 'cooldown' | 'busy'.
  fire(origin, targets, onHit) {
    if (!this.ready) return this.active ? 'busy' : 'cooldown';
    this.cooldown = this.cooldownMax;
    const maxRadius = this.range;
    // A one-shot long-range boost is spent by THIS pulse, even if Rinjani's
    // permanent long range already covers it.
    this.longRangeOnce = false;
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x59e6ff, transparent: true, opacity: 0.9, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const ring = new THREE.Mesh(this._ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(origin);
    ring.position.y = 0.5;
    this.scene.add(ring);
    const shellMat = new THREE.MeshBasicMaterial({
      color: 0x59e6ff, transparent: true, opacity: 0.10, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), shellMat);
    shell.position.copy(origin);
    this.scene.add(shell);
    this.active = { ring, shell, radius: 2, maxRadius, targets, onHit, found: new Set(), origin: origin.clone() };
    return 'fired';
  }

  updatePulse(dt) {
    const p = this.active;
    p.radius += dt * 95; // pulse races outward, ~0.6–1.2 s to full range
    const k = p.radius / p.maxRadius;
    p.ring.scale.set(p.radius, p.radius, 1);
    p.ring.material.opacity = 0.9 * (1 - k * 0.7);
    p.shell.scale.set(p.radius, p.radius, p.radius);
    p.shell.material.opacity = 0.10 * (1 - k);
    // Resolve hits as the ring passes each target's centre distance.
    // Anomaly Magnet: anomalies answer 20u sooner, so they are found from
    // beyond the pulse's normal edge.
    for (const t of p.targets) {
      if (t.discovered || p.found.has(t)) continue;
      const d = p.origin.distanceTo(t.position());
      const reach = d + (t.def.radius || 4) - (t.isAnomaly ? this.anomalyBonus : 0);
      if (p.radius >= reach) {
        p.found.add(t);
        this.burst(t.position(), t.isAnomaly ? 0xb388ff : (t.def.artifact ? 0xffd166 : 0x59e6ff));
        p.onHit(t);
      }
    }
    if (p.radius >= p.maxRadius) {
      this.scene.remove(p.ring);
      this.scene.remove(p.shell);
      p.ring.geometry = this._ringGeo; // shared geometry, do not dispose
      p.ring.material.dispose();
      p.shell.geometry.dispose();
      p.shell.material.dispose();
      this.active = null;
    }
  }

  // Discovery burst: expanding golden ring + rising spark particles + flash light.
  burst(position, colorHex) {
    const group = new THREE.Group();
    group.position.copy(position);
    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex, transparent: true, opacity: 1, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const ring = new THREE.Mesh(this._ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    group.add(ring);
    const count = 90;
    const pos = new Float32Array(count * 3);
    const vel = [];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = 0; pos[i * 3 + 1] = 0; pos[i * 3 + 2] = 0;
      const a = Math.random() * Math.PI * 2;
      const b = (Math.random() - 0.5) * Math.PI;
      const sp = 14 + Math.random() * 22;
      vel.push(new THREE.Vector3(Math.cos(a) * Math.cos(b) * sp, Math.sin(b) * sp, Math.sin(a) * Math.cos(b) * sp));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const sparks = new THREE.Points(geo, new THREE.PointsMaterial({
      color: colorHex, size: 2.0, transparent: true, opacity: 1,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    group.add(sparks);
    const light = new THREE.PointLight(colorHex, 3.2, 120, 1.6);
    group.add(light);
    this.scene.add(group);
    const effect = {
      life: 0, maxLife: 1.4, group, ring, sparks, vel, light,
      update(dt) {
        this.life += dt;
        const k = this.life / this.maxLife;
        if (k >= 1) return false;
        const r = 4 + k * 34;
        this.ring.scale.set(r, r, 1);
        this.ring.material.opacity = 1 - k;
        const arr = this.sparks.geometry.attributes.position.array;
        for (let i = 0; i < this.vel.length; i++) {
          arr[i * 3] += this.vel[i].x * dt;
          arr[i * 3 + 1] += this.vel[i].y * dt;
          arr[i * 3 + 2] += this.vel[i].z * dt;
        }
        this.sparks.geometry.attributes.position.needsUpdate = true;
        this.sparks.material.opacity = 1 - k;
        this.light.intensity = 3.2 * (1 - k);
        return true;
      },
      dispose(scene) {
        scene.remove(this.group);
        this.ring.material.dispose();
        this.sparks.geometry.dispose();
        this.sparks.material.dispose();
      },
    };
    this.effects.push(effect);
  }

  reset() {
    if (this.active) {
      this.scene.remove(this.active.ring);
      this.scene.remove(this.active.shell);
      this.active = null;
    }
    for (const e of this.effects) e.dispose(this.scene);
    this.effects = [];
    this.cooldown = 0;
    this.longRange = false;
    this.longRangeOnce = false;
    this.baseRange = 55;
    this.freeScanOnce = false;
    this.anomalyBonus = 0;
  }
}
