// storm.js — the solar storm front (v1.5).
// One job: a slow, visible, DETERMINISTIC threat. A translucent orange disc,
// radius 60u, drifts across the system on a fixed trigonometric path (pure
// function of elapsed time, so every run sees the same storm). Inside it the
// ship's fuel drains 2/s (1/s with Ablative Plating). It never touches the
// hull — the only way to lose is still fuel 0 — and it is drawn on the star
// map, so the player can route around it.

import * as THREE from 'three';

export class SolarStorm {
  constructor(scene) {
    this.scene = scene;
    this.radius = 60;
    // Fixed path constants: at t=0 the front sits ~220u from the ship's spawn.
    this._cx = 200; this._cz = -100;
    this._ax = 200; this._az = 150;
    this._w1 = 0.02; this._w2 = 0.013;
    this._p1 = 2.0; this._p2 = 0.5;
    this.override = null; // {x, z} — probe-only pin, cleared by reset()
    this._t = 0;

    const group = new THREE.Group();
    const discMat = new THREE.MeshBasicMaterial({
      color: 0xff6b1a, transparent: true, opacity: 0.16, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(this.radius, 48), discMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.8;
    group.add(disc);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xff9f1c, transparent: true, opacity: 0.75, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(this.radius - 2.5, this.radius, 64), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.9;
    group.add(ring);
    // Hot core: a smaller, brighter disc that pulses.
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffd166, transparent: true, opacity: 0.22, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const core = new THREE.Mesh(new THREE.CircleGeometry(this.radius * 0.45, 32), coreMat);
    core.rotation.x = -Math.PI / 2;
    core.position.y = 1.0;
    group.add(core);
    this.group = group;
    this._discMat = discMat;
    this._coreMat = coreMat;
    this._core = core;
    scene.add(group);
  }

  // Deterministic centre: pure function of elapsed time.
  pathCenter(t) {
    return {
      x: this._cx + this._ax * Math.sin(this._w1 * t + this._p1),
      z: this._cz + this._az * Math.sin(this._w2 * t + this._p2),
    };
  }

  center() {
    return this.group.position;
  }

  update(dt, t) {
    this._t = t;
    const c = this.override || this.pathCenter(t);
    this.group.position.set(c.x, 0, c.z);
    // Slow breathing so the front reads as alive, not painted on.
    const pulse = 0.14 + 0.05 * Math.sin(t * 1.7);
    this._discMat.opacity = pulse;
    const k = 0.45 + 0.08 * Math.sin(t * 2.3);
    this._core.scale.set(k, k, 1);
    this._coreMat.opacity = 0.18 + 0.08 * Math.sin(t * 2.3);
  }

  contains(pos) {
    const dx = pos.x - this.group.position.x;
    const dz = pos.z - this.group.position.z;
    return dx * dx + dz * dz < this.radius * this.radius;
  }

  // Probe-only: pin the front at a fixed point (deterministic staging).
  place(x, z) { this.override = { x, z }; }

  reset() {
    this.override = null;
    const c = this.pathCenter(this._t);
    this.group.position.set(c.x, 0, c.z);
  }
}
