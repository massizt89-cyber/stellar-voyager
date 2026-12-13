// ship.js — the KM Samudra, v1.3 hero rebuild from the owner-approved reference:
// long pointed nose, slim navy hull, HUGE glowing cyan bubble canopy (the hero
// feature — reads from every angle, including rear 3/4), wide swept delta wings
// with bright gold leading edges, slim integrated engine nacelles (no more two
// giant circles from behind), gold spine + trim lines, gold-rimmed tail fins.
// Pixar-bold, not a toy rocket. Physics + API unchanged — only the look.

import * as THREE from 'three';

export class Ship {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.name = 'KM Samudra';
    scene.add(this.group);

    // Hero palette: dark navy metal hull, slate panels, bright gold trim, cyan glow.
    const hullMat = new THREE.MeshStandardMaterial({
      color: 0x2e4066, roughness: 0.3, metalness: 0.8,
      emissive: 0x16283f, emissiveIntensity: 0.9, // (v1.3c: lifted so navy reads, not black)
    });
    const panelMat = new THREE.MeshStandardMaterial({
      color: 0x41598a, roughness: 0.38, metalness: 0.7,
      emissive: 0x14263e, emissiveIntensity: 0.75, side: THREE.DoubleSide,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xe8b23a, roughness: 0.22, metalness: 1.0,
      emissive: 0x6b4a00, emissiveIntensity: 0.5, side: THREE.DoubleSide,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0e1622, roughness: 0.45, metalness: 0.7 });
    // Canopy: BRIGHT glowing cyan glass — the hero feature, visible from all sides.
    // (v1.3b: emissive toned down — 2.4 blew out to pure white under ACES.)
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0x0b3547, roughness: 0.05, metalness: 0.4,
      emissive: 0x12b8dd, emissiveIntensity: 1.15,
    });
    const glowCyanMat = new THREE.MeshStandardMaterial({
      color: 0x062a33, roughness: 0.3, metalness: 0.2,
      emissive: 0x22d3ee, emissiveIntensity: 4,
    });
    const exhaustMat = new THREE.MeshStandardMaterial({
      color: 0x331100, roughness: 0.4, metalness: 0.2,
      emissive: 0xff7722, emissiveIntensity: 3,
    });

    // ---- Fuselage: lathe profile, LONGER + SLIMMER (nose +4.6, tail -3.8) ----
    const profile = [
      [0.40, -3.8], [0.48, -3.4], [0.62, -2.6], [0.78, -1.4], [0.85, -0.2],
      [0.82, 0.9], [0.68, 2.0], [0.50, 3.0], [0.30, 3.8], [0.12, 4.3], [0.001, 4.6],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const fusGeo = new THREE.LatheGeometry(profile, 24);
    fusGeo.rotateX(Math.PI / 2); // lathe Y -> forward +Z
    const fuselage = new THREE.Mesh(fusGeo, hullMat);
    this.group.add(fuselage);

    // ---- Gold trim rings framing the mid-body ----
    for (const [z, r] of [[2.3, 0.64], [-1.8, 0.74]]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 12, 48), goldMat);
      ring.position.z = z;
      this.group.add(ring);
    }

    // ---- Canopy: HUGE glowing bubble dome, tall + long, gold rim ----
    // Spans z -0.6..3.2, rises to y 1.48 — well above the hull, so from a rear
    // 3/4 view you see a cyan dome over the dark hull, not just engines.
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), canopyMat);
    canopy.scale.set(0.68, 0.66, 1.9);
    canopy.position.set(0, 0.82, 1.3);
    this.group.add(canopy);
    // Gold frame ring around the canopy base (elongated ellipse).
    const canopyRim = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.06, 10, 48), goldMat);
    canopyRim.rotation.x = Math.PI / 2;
    canopyRim.scale.set(1.0, 2.8, 1.0);
    canopyRim.position.set(0, 0.82, 1.3);
    this.group.add(canopyRim);
    // Bright cockpit heart inside the dome so the glow reads even in shadow.
    // (v1.3b: dimmer + smaller — the near-white core is what blew the dome out.)
    const cockpitGlow = new THREE.Mesh(
      new THREE.SphereGeometry(1, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0x1fb6e0 }),
    );
    cockpitGlow.scale.set(0.3, 0.26, 1.0);
    cockpitGlow.position.set(0, 0.78, 1.25);
    this.group.add(cockpitGlow);

    // ---- Gold spine lines running from the canopy to the nose tip ----
    for (const side of [-1, 1]) {
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 1.7), goldMat);
      spine.position.set(side * 0.2, 0.3, 3.5);
      spine.rotation.x = 0.245; // nose end dips to follow the hull taper
      this.group.add(spine);
    }
    // ---- Cyan glowing panel lines along both flanks ----
    for (const side of [-1, 1]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 2.4), glowCyanMat);
      strip.position.set(side * 0.86, 0.12, 0.2);
      this.group.add(strip);
    }

    // ---- Pitot spike on the nose (fighter tell) ----
    const pitot = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 8), goldMat);
    pitot.rotation.x = Math.PI / 2;
    pitot.position.set(0, 0.08, 4.9);
    this.group.add(pitot);

    // ---- Delta wing planform (swept, pointed tip), shared by wings/canards ----
    // Main wing: span to +/-4.15, root leading edge z 2.2, tip z -2.7.
    const deltaGeo = (s) => {
      const sh = new THREE.Shape();
      sh.moveTo(0.5 * s, 2.2 * s);
      sh.lineTo(4.15 * s, -2.7 * s);
      sh.lineTo(4.15 * s, -3.0 * s);
      sh.lineTo(0.5 * s, -1.6 * s);
      sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.12 * s, bevelEnabled: false });
      g.rotateX(Math.PI / 2); // shape chord -> +Z, thickness -> Y
      g.translate(0, 0.06 * s, 0);
      return g;
    };
    const wingGeo = deltaGeo(1);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(wingGeo, panelMat);
      wing.position.set(0, -0.05, 0);
      wing.rotation.z = side * 0.10; // dihedral — tips rise, read from behind
      if (side < 0) wing.scale.x = -1;
      this.group.add(wing);
    }

    // ---- Gold wingtip caps (follow the wing dihedral) ----
    const capGeo = new THREE.BoxGeometry(0.35, 0.22, 0.9);
    capGeo.translate(4.05, 0, -2.85);
    for (const side of [-1, 1]) {
      const cap = new THREE.Mesh(capGeo, goldMat);
      cap.position.set(0, -0.05, 0);
      cap.rotation.z = side * 0.10;
      if (side < 0) cap.scale.x = -1;
      this.group.add(cap);
    }

    // ---- Gold leading-edge strips: WIDE + bright (fighter signature, reads
    // from top/front/rear — the reference's brightest wing feature) ----
    const stripGeo = (() => {
      const sh = new THREE.Shape();
      sh.moveTo(0.5, 2.2);
      sh.lineTo(4.15, -2.7);
      sh.lineTo(3.95, -2.88);
      sh.lineTo(0.28, 2.02);
      sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false });
      g.rotateX(Math.PI / 2);
      g.translate(0, 0.015, 0);
      return g;
    })();
    for (const side of [-1, 1]) {
      const strip = new THREE.Mesh(stripGeo, goldMat);
      strip.position.set(0, 0.02, 0);
      strip.rotation.z = side * 0.10;
      if (side < 0) strip.scale.x = -1;
      this.group.add(strip);
    }

    // ---- Canards: small deltas ahead of the wing (Rafale-style) ----
    const canardGeo = deltaGeo(0.32);
    for (const side of [-1, 1]) {
      const canard = new THREE.Mesh(canardGeo, panelMat);
      canard.position.set(0, 0.22, 1.3);
      canard.rotation.z = side * 0.05;
      if (side < 0) canard.scale.x = -1;
      this.group.add(canard);
    }

    // ---- Running lights: red port, green starboard, white tail ----
    const light = (color, x, y, z) => {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 10, 8),
        new THREE.MeshBasicMaterial({ color }),
      );
      m.position.set(x, y, z);
      this.group.add(m);
    };
    light(0xff2a2a, -4.15, 0.15, -2.85);
    light(0x2aff66, 4.15, 0.15, -2.85);
    light(0xffffff, 0, 0.42, -3.7);

    // ---- Twin canted tail fins, gold-rimmed (gold fin peeks out behind panel) ----
    const finGeo = (() => {
      const sh = new THREE.Shape();
      sh.moveTo(0, 0);
      sh.lineTo(1.9, 0);
      sh.lineTo(1.65, 1.45);
      sh.lineTo(0.75, 1.45);
      sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.09, bevelEnabled: false });
      g.rotateY(Math.PI / 2); // shape x -> -Z (sweep back), thickness -> X
      g.translate(-0.045, 0, -1.7);
      return g;
    })();
    for (const side of [-1, 1]) {
      const rim = new THREE.Mesh(finGeo, goldMat);
      rim.scale.set(1.07, 1.07, 1.07);
      rim.position.set(side * 0.3, 0.48, 0);
      rim.rotation.z = side * -0.18;
      if (side < 0) rim.scale.x = -1;
      this.group.add(rim);
      const fin = new THREE.Mesh(finGeo, panelMat);
      fin.position.set(side * 0.3, 0.5, 0);
      fin.rotation.z = side * -0.18;
      if (side < 0) fin.scale.x = -1;
      this.group.add(fin);
    }

    // ---- Ventral fin below the tail + dorsal blade + antenna mast ----
    // (v1.3b: ventral fin shrunk to 0.7 — at full size it read as a big brown
    // wing hanging under the ship in the cover.)
    const ventral = new THREE.Mesh(finGeo, panelMat);
    ventral.scale.set(0.7, -0.7, 0.7);
    ventral.position.set(0, -0.32, 0);
    this.group.add(ventral);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.55, 0.9), panelMat);
    blade.position.set(0, 0.95, -0.4);
    blade.rotation.x = -0.25;
    this.group.add(blade);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 8), darkMat);
    mast.position.set(0, 1.05, -1.1);
    this.group.add(mast);
    const mastTip = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
    );
    mastTip.position.set(0, 1.42, -1.1);
    this.group.add(mastTip);

    // ---- Twin engine nacelles: SLIM + integrated into the hull (v1.2's fat
    // pods + huge glows read as two toy circles from behind — now the nozzles
    // are ~40% of fuselage radius and the glow is modest) ----
    for (const side of [-1, 1]) {
      const nac = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 1.5, 20), darkMat);
      nac.rotation.x = Math.PI / 2;
      nac.position.set(side * 0.62, -0.15, -2.7);
      this.group.add(nac);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.05, 10, 32), goldMat);
      rim.position.set(side * 0.62, -0.15, -3.42);
      this.group.add(rim);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 20), exhaustMat);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(side * 0.62, -0.15, -3.44);
      this.group.add(disc);
    }

    // Engine glow sprites (brighten with thrust) — smaller than v1.2.
    this.engineGlows = [];
    for (const side of [-1, 1]) {
      const tex = (() => {
        const c = document.createElement('canvas');
        c.width = 64; c.height = 64;
        const g = c.getContext('2d');
        const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0, 'rgba(255,240,180,1)');
        grad.addColorStop(0.4, 'rgba(255,150,40,0.7)');
        grad.addColorStop(1, 'rgba(255,80,0,0)');
        g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
      })();
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.25,
      }));
      spr.position.set(side * 0.62, -0.15, -3.7);
      spr.scale.set(1.5, 1.5, 1);
      this.group.add(spr);
      this.engineGlows.push(spr);
    }

    // Thrust flame cones: hot core inside each exhaust (grow with thrust).
    this.flames = [];
    for (const side of [-1, 1]) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.28, 1.6, 16),
        new THREE.MeshBasicMaterial({
          color: 0xff9a2a, transparent: true, opacity: 0.1,
          blending: THREE.AdditiveBlending, depthWrite: false,
        }),
      );
      cone.rotation.x = -Math.PI / 2; // apex points backward
      cone.position.set(side * 0.62, -0.15, -4.2);
      cone.scale.set(0.6, 0.12, 0.6);
      this.group.add(cone);
      this.flames.push(cone);
    }

    // Thrust particles: a Points cloud recycled behind the engines.
    this.PARTICLE_COUNT = 220;
    this.pPositions = new Float32Array(this.PARTICLE_COUNT * 3);
    this.pLife = new Float32Array(this.PARTICLE_COUNT);
    this.pVel = new Float32Array(this.PARTICLE_COUNT * 3);
    for (let i = 0; i < this.PARTICLE_COUNT; i++) this.pLife[i] = -1;
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(this.pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xffb347, size: 1.9, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
    });
    this.particles = new THREE.Points(pGeo, pMat);
    this.particles.frustumCulled = false;
    scene.add(this.particles);
    this.pCursor = 0;

    // Physics state (flat XZ plane + gentle Y bob; drift is the game).
    this.pos = new THREE.Vector3(0, 4, 96);
    this.vel = new THREE.Vector3();
    this.heading = Math.PI; // facing away from the sun at spawn, toward Merapi's lane
    this.maxSpeed = 46;
    this.thrustAccel = 26;
    this.turnRate = 2.1;
    this.damping = 0.35; // per second — drift decays slowly, never instantly
    this.thrusting = false;
    this.bobPhase = 0;
  }

  get speed() { return this.vel.length(); }

  forward() {
    return new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
  }

  // input: {thrust, brake, turn} each -1..1. Returns fuel used this frame.
  update(dt, input, fuelAvailable) {
    this.thrusting = false;
    let fuelUsed = 0;
    if (input.turn !== 0) this.heading += input.turn * this.turnRate * dt;
    if (input.thrust > 0 && fuelAvailable > 0) {
      const fwd = this.forward();
      this.vel.addScaledVector(fwd, this.thrustAccel * input.thrust * dt);
      this.thrusting = true;
      fuelUsed = 0.9 * input.thrust * dt;
      this.emitThrust(dt, input.thrust);
    }
    if (input.brake > 0) {
      // Retro burn: damped harder, costs a little fuel too.
      this.vel.multiplyScalar(Math.max(0, 1 - 2.2 * input.brake * dt));
      if (fuelAvailable > 0) fuelUsed += 0.35 * input.brake * dt;
    }
    // Drift: velocity decays slowly, so the ship keeps gliding.
    this.vel.multiplyScalar(Math.max(0, 1 - this.damping * dt));
    if (this.vel.length() > this.maxSpeed) this.vel.setLength(this.maxSpeed);
    this.pos.addScaledVector(this.vel, dt);

    // Gentle bob + banking into turns so motion reads on screen.
    this.bobPhase += dt;
    this.group.position.set(this.pos.x, this.pos.y + Math.sin(this.bobPhase * 1.8) * 0.35, this.pos.z);
    this.group.rotation.y = this.heading;
    this.group.rotation.z = THREE.MathUtils.lerp(this.group.rotation.z, -input.turn * 0.38, 0.12);
    this.group.rotation.x = THREE.MathUtils.lerp(this.group.rotation.x, this.thrusting ? -0.06 : 0.02, 0.1);

    // Engine glow follows thrust (modest now — no more giant toy circles).
    const glowTarget = this.thrusting ? 0.95 : 0.22;
    for (const spr of this.engineGlows) {
      spr.material.opacity = THREE.MathUtils.lerp(spr.material.opacity, glowTarget, 0.2);
      const s = this.thrusting ? 2.4 : 1.5;
      spr.scale.set(s, s, 1);
    }
    // Flame cones grow with thrust.
    const flameLen = this.thrusting ? 1 : 0.12;
    const flameOp = this.thrusting ? 0.85 : 0.1;
    const flameW = this.thrusting ? 1 : 0.6;
    for (const f of this.flames) {
      f.material.opacity = THREE.MathUtils.lerp(f.material.opacity, flameOp, 0.25);
      f.scale.y = THREE.MathUtils.lerp(f.scale.y, flameLen, 0.25);
      f.scale.x = THREE.MathUtils.lerp(f.scale.x, flameW, 0.25);
      f.scale.z = f.scale.x;
    }

    this.updateParticles(dt);
    return fuelUsed;
  }

  emitThrust(dt, amount) {
    const fwd = this.forward();
    const back = fwd.clone().multiplyScalar(-1);
    const perFrame = Math.round(90 * amount * dt) + 1;
    for (let n = 0; n < perFrame; n++) {
      const i = this.pCursor;
      this.pCursor = (this.pCursor + 1) % this.PARTICLE_COUNT;
      // Alternate nacelles so the trail streams from both exhausts.
      const sideSign = (i % 2 === 0 ? 1 : -1);
      const sideVec = new THREE.Vector3(Math.cos(this.heading), 0, -Math.sin(this.heading));
      this.pPositions[i * 3] = this.pos.x + back.x * 3.9 + sideVec.x * sideSign * 0.62 + (Math.random() - 0.5) * 0.3;
      this.pPositions[i * 3 + 1] = this.pos.y - 0.15 + (Math.random() - 0.5) * 0.5;
      this.pPositions[i * 3 + 2] = this.pos.z + back.z * 3.9 + sideVec.z * sideSign * 0.62 + (Math.random() - 0.5) * 0.3;
      this.pVel[i * 3] = back.x * (18 + Math.random() * 10) + (Math.random() - 0.5) * 2;
      this.pVel[i * 3 + 1] = (Math.random() - 0.5) * 2;
      this.pVel[i * 3 + 2] = back.z * (18 + Math.random() * 10) + (Math.random() - 0.5) * 2;
      this.pLife[i] = 0.55 + Math.random() * 0.25;
    }
    this.particles.geometry.attributes.position.needsUpdate = true;
  }

  updateParticles(dt) {
    let any = false;
    for (let i = 0; i < this.PARTICLE_COUNT; i++) {
      if (this.pLife[i] <= 0) continue;
      any = true;
      this.pLife[i] -= dt;
      if (this.pLife[i] <= 0) {
        // Park dead particles far below the playfield.
        this.pPositions[i * 3 + 1] = -500;
        continue;
      }
      this.pPositions[i * 3] += this.pVel[i * 3] * dt;
      this.pPositions[i * 3 + 1] += this.pVel[i * 3 + 1] * dt;
      this.pPositions[i * 3 + 2] += this.pVel[i * 3 + 2] * dt;
      // Drag with the ship's drift so the trail curves behind it.
      this.pPositions[i * 3] += this.vel.x * dt * 0.4;
      this.pPositions[i * 3 + 2] += this.vel.z * dt * 0.4;
    }
    if (any) this.particles.geometry.attributes.position.needsUpdate = true;
  }

  reset() {
    this.pos.set(0, 4, 96);
    this.vel.set(0, 0, 0);
    this.heading = Math.PI;
    this.group.rotation.set(0, this.heading, 0);
    for (const f of this.flames) { f.material.opacity = 0.1; f.scale.set(0.6, 0.12, 0.6); }
    for (let i = 0; i < this.PARTICLE_COUNT; i++) { this.pLife[i] = -1; this.pPositions[i * 3 + 1] = -500; }
    this.particles.geometry.attributes.position.needsUpdate = true;
  }
}
