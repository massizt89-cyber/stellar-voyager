// planets.js — the eight planets and four drifting ruin sites.
// One job: a solar system worth flying through, where the far worlds pay more.
// Discovery data lives here; scan.js resolves what a scan finds.

import * as THREE from 'three';

// Procedural planet texture: painted on an offscreen canvas at runtime,
// so no image files and no network. Bands + blotches, Pixar-bright.
export function makePlanetTexture(base, bandA, bandB, seed) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 256);
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  // Horizontal bands.
  let y = 0;
  while (y < 256) {
    const h = 10 + rnd() * 30;
    g.fillStyle = rnd() > 0.5 ? bandA : bandB;
    g.globalAlpha = 0.25 + rnd() * 0.45;
    g.fillRect(0, y, 512, h);
    y += h;
  }
  // Blotches: craters, storms, forests.
  g.globalAlpha = 0.5;
  for (let i = 0; i < 90; i++) {
    g.fillStyle = rnd() > 0.5 ? bandA : bandB;
    const x = rnd() * 512;
    const yy = rnd() * 256;
    const r = 3 + rnd() * 16;
    g.beginPath();
    g.ellipse(x, yy, r * 1.6, r, rnd() * 3, 0, Math.PI * 2);
    g.fill();
  }
  // Polar caps for icy worlds are painted by the caller via capColor.
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function ringTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 8;
  const g = c.getContext('2d');
  for (let x = 0; x < 256; x++) {
    const a = 0.25 + 0.55 * Math.abs(Math.sin(x * 0.35)) * Math.abs(Math.sin(x * 0.11 + 2));
    g.fillStyle = `rgba(255, 214, 140, ${a.toFixed(2)})`;
    g.fillRect(x, 0, 1, 8);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// --- The eight planets. orbit = distance from the sun, speed = orbit rate.
// reward: what the discovery grants. ability: a lasting upgrade it unlocks.
export const PLANETS = [
  {
    id: 'merapi', name: 'Merapi', orbit: 78, radius: 9, orbitSpeed: 0.055, spin: 0.5,
    base: '#c1440e', bandA: '#ff7b2f', bandB: '#7a1f05', seed: 11,
    discovery: 'Ember Caves of Merapi',
    desc: 'Lava tubes under the volcano hold fuel-grade crystals.',
    reward: { fuel: 40, credits: 40 }, ability: null,
  },
  {
    id: 'borneo', name: 'Borneo', orbit: 118, radius: 11, orbitSpeed: 0.042, spin: 0.35,
    base: '#1d7a3a', bandA: '#3fae5a', bandB: '#0d4d22', seed: 23,
    discovery: 'Canopy Ruins of Borneo',
    desc: 'A stone city sleeps under the jungle canopy.',
    reward: { fuel: 0, credits: 120 }, ability: null,
  },
  {
    id: 'komodo', name: 'Komodo', orbit: 158, radius: 10, orbitSpeed: 0.034, spin: 0.42,
    base: '#c98a2b', bandA: '#e8b64c', bandB: '#8a5a12', seed: 37,
    discovery: 'Komodo Stone Tablets',
    desc: 'Ancient charts carved in basalt — the map is revealed!',
    reward: { fuel: 0, credits: 90 }, ability: 'reveal',
  },
  {
    id: 'banda', name: 'Banda', orbit: 205, radius: 12, orbitSpeed: 0.027, spin: 0.3,
    base: '#1466c2', bandA: '#3fa7e8', bandB: '#0a3a75', seed: 51, ringed: true,
    discovery: 'Spice Reefs of Banda',
    desc: 'Coral atolls float on a turquoise ocean, rich with spice.',
    reward: { fuel: 20, credits: 200 }, ability: null,
  },
  {
    id: 'rinjani', name: 'Rinjani', orbit: 255, radius: 10, orbitSpeed: 0.022, spin: 0.55,
    base: '#bcd8f0', bandA: '#ffffff', bandB: '#5a8fc2', seed: 67,
    discovery: 'Frozen Signal of Rinjani',
    desc: 'A beacon frozen in the ice — long-range scan unlocked!',
    reward: { fuel: 0, credits: 110 }, ability: 'longscan',
  },
  {
    id: 'flores', name: 'Flores', orbit: 305, radius: 11, orbitSpeed: 0.018, spin: 0.38,
    base: '#7a3fd1', bandA: '#a86ef0', bandB: '#4a1f8a', seed: 83,
    discovery: 'Flores Sky Forge',
    desc: 'A floating forge refits your tanks — max fuel +50!',
    reward: { fuel: 60, credits: 60 }, ability: 'bigtank',
  },
  {
    id: 'papua', name: 'Papua', orbit: 360, radius: 12, orbitSpeed: 0.015, spin: 0.32,
    base: '#0e8a7a', bandA: '#2fd1b8', bandB: '#075e52', seed: 97,
    discovery: 'Bird-of-Paradise Beacon',
    desc: 'A golden beacon sings from the emerald highlands.',
    reward: { fuel: 0, credits: 260 }, ability: 'riches',
  },
  {
    id: 'sumba', name: 'Sumba', orbit: 420, radius: 13, orbitSpeed: 0.012, spin: 0.28,
    base: '#b03040', bandA: '#e85d6f', bandB: '#6e1220', seed: 113,
    discovery: 'Sumba Star Altar',
    desc: 'The last altar. The ancients watched the same stars we do.',
    reward: { fuel: 30, credits: 300 }, ability: null,
  },
];

// --- The four drifting ruin sites. Each holds one Artifact (4 total).
export const SITES = [
  {
    id: 'galleon', name: 'Derelict Galleon', orbit: 140, angle: 2.4, radius: 4,
    discovery: 'Derelict Spice Galleon',
    desc: 'A 17th-century galleon, adrift between worlds. Artifact recovered!',
    reward: { fuel: 25, credits: 150 }, artifact: true,
  },
  {
    id: 'astrolabe', name: 'Ancient Astrolabe', orbit: 230, angle: 4.6, radius: 4,
    discovery: 'The Great Astrolabe',
    desc: 'A brass instrument the size of a house, still turning. Artifact recovered!',
    reward: { fuel: 25, credits: 180 }, artifact: true,
  },
  {
    id: 'freighter', name: 'Lost Spice Freighter', orbit: 330, angle: 1.1, radius: 4,
    discovery: 'Lost Spice Freighter',
    desc: 'Its hold is still full of nutmeg and gold. Artifact recovered!',
    reward: { fuel: 25, credits: 220 }, artifact: true,
  },
  {
    id: 'monolith', name: 'Singing Monolith', orbit: 445, angle: 5.5, radius: 5,
    discovery: 'The Singing Monolith',
    desc: 'It hums a song older than the fleet. Artifact recovered!',
    reward: { fuel: 25, credits: 260 }, artifact: true,
  },
];

export function buildSystem(scene) {
  const group = new THREE.Group();
  scene.add(group);

  // The sun: bright core + glow sprite + light that lights every planet.
  const sunGeo = new THREE.SphereGeometry(26, 48, 32);
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xffc94d });
  const sun = new THREE.Mesh(sunGeo, sunMat);
  group.add(sun);
  const sunGlowTex = (() => {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,220,120,0.9)');
    grad.addColorStop(0.4, 'rgba(255,160,60,0.35)');
    grad.addColorStop(1, 'rgba(255,120,20,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: sunGlowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  sunGlow.scale.set(220, 220, 1);
  group.add(sunGlow);
  const sunLight = new THREE.PointLight(0xfff2cc, 2.6, 0, 0);
  group.add(sunLight);
  scene.add(new THREE.AmbientLight(0x445577, 1.5));

  // Orbit guide rings (thin, faint) so routes read on the star map.
  const orbitRings = [];
  for (const p of PLANETS) {
    const ringGeo = new THREE.RingGeometry(p.orbit - 0.35, p.orbit + 0.35, 128);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x4a6a9a, transparent: true, opacity: 0.28, side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    group.add(ring);
    orbitRings.push(ring);
  }

  // Planets.
  const planetObjs = PLANETS.map((def, i) => {
    const tex = makePlanetTexture(def.base, def.bandA, def.bandB, def.seed);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.05 });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(def.radius, 48, 32), mat);
    const angle = (i / PLANETS.length) * Math.PI * 2 + 0.6;
    mesh.position.set(Math.cos(angle) * def.orbit, 0, Math.sin(angle) * def.orbit);
    group.add(mesh);
    let ringMesh = null;
    if (def.ringed) {
      const rGeo = new THREE.RingGeometry(def.radius * 1.5, def.radius * 2.4, 96);
      const rMat = new THREE.MeshBasicMaterial({
        map: ringTexture(), transparent: true, side: THREE.DoubleSide, opacity: 0.95,
      });
      ringMesh = new THREE.Mesh(rGeo, rMat);
      ringMesh.rotation.x = -Math.PI / 2 + 0.35;
      ringMesh.rotation.y = 0.2;
      mesh.add(ringMesh);
    }
    // Soft atmosphere halo.
    const haloTex = (() => {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 128;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(64, 64, 40, 64, 64, 64);
      grad.addColorStop(0, 'rgba(140,200,255,0)');
      grad.addColorStop(0.75, 'rgba(140,200,255,0.18)');
      grad.addColorStop(1, 'rgba(140,200,255,0)');
      g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    halo.scale.set(def.radius * 3.4, def.radius * 3.4, 1);
    mesh.add(halo);
    return {
      def, mesh, angle, discovered: false,
      position: () => mesh.position,
    };
  });

  // Ruin sites: small drifting structures (boxes + gold octahedron core).
  const siteObjs = SITES.map((def) => {
    const g = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x8a7a5a, roughness: 0.9, metalness: 0.3 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(7, 2.2, 2.6), hullMat);
    g.add(hull);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 6, 8), hullMat);
    mast.position.y = 3.4;
    g.add(mast);
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.6),
      new THREE.MeshStandardMaterial({
        color: 0xffd166, roughness: 0.2, metalness: 0.8, emissive: 0xaa7711, emissiveIntensity: 0.9,
      }),
    );
    core.position.y = 2.2;
    g.add(core);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: sunGlowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5,
    }));
    glow.scale.set(18, 18, 1);
    glow.position.y = 2.2;
    g.add(glow);
    g.position.set(Math.cos(def.angle) * def.orbit, 6, Math.sin(def.angle) * def.orbit);
    group.add(g);
    return { def, group: g, core, discovered: false, position: () => g.position };
  });

  return {
    group, sun, planetObjs, siteObjs,
    update(dt, t) {
      sun.rotation.y += dt * 0.05;
      const pulse = 1 + 0.02 * Math.sin(t * 1.3);
      sunGlow.scale.set(220 * pulse, 220 * pulse, 1);
      for (const p of planetObjs) {
        p.angle += p.def.orbitSpeed * dt;
        p.mesh.position.set(Math.cos(p.angle) * p.def.orbit, 0, Math.sin(p.angle) * p.def.orbit);
        p.mesh.rotation.y += p.def.spin * dt;
      }
      for (const s of siteObjs) {
        s.group.rotation.y += dt * 0.12;
        s.core.rotation.y += dt * 0.8;
        s.core.rotation.x += dt * 0.4;
        s.group.position.y = 6 + Math.sin(t * 0.5 + s.def.angle) * 1.5;
      }
    },
  };
}
