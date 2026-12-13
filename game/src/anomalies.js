// anomalies.js — the twelve one-time anomalies (v1.5: 7 → 12).
// One job: data + placement for the bonus anomaly layer. Each anomaly is found
// once by a scan pulse (like a discovery) and fires a single real effect that
// changes the next moves — the hook: "Anomalies rewrite the mission." Credits,
// fuel, scan range, tank size, a credit doubler, mission time, an extra
// artifact, a map reveal, a free doubled scan, a frozen clock, free thrust,
// or a credit cache. Anomalies never count toward the 12 discoveries — the
// mission still ends WON at 12/12; anomalies are a side goal (12 total) shown
// in the end screen. The five v1.5 anomalies sit beyond Sumba's orbit
// (radius 500+), clear of every planet lane and ruin site, so a scan aimed
// at one cannot co-discover a planet by accident.

import * as THREE from 'three';

// x/z sit between planet orbits and ruin sites, reachable by flying + scanning.
export const ANOMALIES = [
  {
    id: 'whale', name: 'Void Whale Song', effect: 'whale', radius: 4, x: -95, z: -60,
    title: 'ANOMALY — Void Whale Song',
    desc: 'A whale the size of a moon sings through the void — and pays in credits.',
    rewardText: '(+300 credits)',
  },
  {
    id: 'storm', name: 'Solar Storm', effect: 'solar', radius: 4, x: 150, z: -120,
    title: 'ANOMALY — Solar Storm',
    desc: 'A solar flare washes over the ship — the tanks drink it in.',
    rewardText: '(FUEL REFILLED)',
  },
  {
    id: 'current', name: 'Gravity Current', effect: 'gravity', radius: 4, x: -180, z: 140,
    title: 'ANOMALY — Gravity Current',
    desc: 'A river of bent space — the next scan reaches twice as far.',
    rewardText: '(NEXT SCAN REACHES 110u)',
  },
  {
    id: 'fog', name: 'Crystal Fog', effect: 'crystal', radius: 4, x: 260, z: 80,
    title: 'ANOMALY — Crystal Fog',
    desc: 'Frozen crystals condense on the hull — the tanks grow roomier.',
    rewardText: '(MAX FUEL +50)',
  },
  {
    id: 'frozen', name: 'Frozen Signal', effect: 'frozen', radius: 4, x: -300, z: -180,
    title: 'ANOMALY — Frozen Signal',
    desc: 'A signal frozen mid-broadcast — every credit pays double for 60s.',
    rewardText: '(CREDITS DOUBLED FOR 60s)',
  },
  {
    id: 'vortex', name: 'Time Vortex', effect: 'time', radius: 4, x: 360, z: 200,
    title: 'ANOMALY — Time Vortex',
    desc: 'The vortex spits the ship out a minute earlier than it went in.',
    rewardText: '(MISSION TIME −60s)',
  },
  {
    id: 'treasure', name: 'Hidden Treasure', effect: 'treasure', radius: 4, x: -420, z: -200,
    title: 'ANOMALY — Hidden Treasure',
    desc: 'A smuggler’s cache, welded to a dead rock. Artifact recovered!',
    rewardText: '(+1 ARTIFACT)',
  },
  {
    id: 'nova', name: 'Nova Bloom', effect: 'nova', radius: 4, x: 520, z: 140,
    title: 'ANOMALY — Nova Bloom',
    desc: 'A dying star blooms — every undiscovered site lights up on the map for 30s.',
    rewardText: '(UNCHARTED SITES REVEALED — 30s)',
  },
  {
    id: 'well', name: 'Gravity Well', effect: 'well', radius: 4, x: -500, z: 280,
    title: 'ANOMALY — Gravity Well',
    desc: 'A deep well bends space — the next scan is free and reaches twice as far.',
    rewardText: '(NEXT SCAN FREE + 110u)',
  },
  {
    id: 'dilation', name: 'Time Dilation', effect: 'dilation', radius: 4, x: 80, z: -520,
    title: 'ANOMALY — Time Dilation',
    desc: 'Time thickens around the ship — the mission clock freezes for 60s.',
    rewardText: '(MISSION CLOCK FROZEN — 60s)',
  },
  {
    id: 'surge', name: 'Ion Surge', effect: 'surge', radius: 4, x: -180, z: 500,
    title: 'ANOMALY — Ion Surge',
    desc: 'Charged particles flood the drive — thrust burns no fuel for 30s.',
    rewardText: '(FREE THRUST — 30s)',
  },
  {
    id: 'cache', name: 'Derelict Cache', effect: 'cache', radius: 4, x: 500, z: -280,
    title: 'ANOMALY — Derelict Cache',
    desc: 'A derelict hauler, its vault still sealed — cracked open for a fortune.',
    rewardText: '(+800 credits)',
  },
];

export function buildAnomalies(scene) {
  return ANOMALIES.map((def) => {
    const g = new THREE.Group();
    // Pulsing violet octahedron + glow: visible in flight, distinct from the
    // gold ruin sites and the planets, so a scan shot can show what was found.
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(3.2),
      new THREE.MeshStandardMaterial({
        color: 0xb388ff, roughness: 0.25, metalness: 0.4,
        emissive: 0x7b2ff7, emissiveIntensity: 1.4,
      }),
    );
    g.add(core);
    const glowTex = (() => {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 128;
      const ctx = c.getContext('2d');
      const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, 'rgba(179,136,255,0.85)');
      grad.addColorStop(0.4, 'rgba(123,47,247,0.30)');
      grad.addColorStop(1, 'rgba(123,47,247,0)');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8,
    }));
    glow.scale.set(26, 26, 1);
    g.add(glow);
    g.position.set(def.x, 4, def.z);
    scene.add(g);
    return {
      def, group: g, core, discovered: false, isAnomaly: true,
      position: () => g.position,
    };
  });
}
