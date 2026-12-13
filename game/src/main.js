// main.js — STELLAR VOYAGER: 8 Planets, 3 Resources, 12 Discoveries, 1 Ship.
// Wires the modules together: render loop, input, chase camera, star-map camera,
// mission state (menu / playing / won / lost), scoring, and the debug hook the
// playtest harness uses (window.__voyager). No network, no files beyond game/.

import * as THREE from 'three';
import { Ship } from './ship.js';
import { buildSystem } from './planets.js';
import { Scanner } from './scan.js';
import { buildAnomalies } from './anomalies.js';
import { SolarStorm } from './storm.js';
import { Workshop, UPGRADES } from './workshop.js';
import { HUD } from './hud.js';
import { DiscoveryLog } from './log.js';
import { AudioEngine } from './audio.js';
import { makeStarfield, makeNebulae } from './stars.js';

const TOTAL_DISCOVERIES = 12;
const SCAN_COST = 3;
const START_FUEL = 100;

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x030612);
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 6000);
camera.position.set(0, 26, 130);

const starsFar = makeStarfield(2200, 1600, 2600, 2.6, scene);
const starsNear = makeStarfield(700, 900, 1500, 3.4, scene);
const nebulae = makeNebulae(scene);
const system = buildSystem(scene);
const anomalyObjs = buildAnomalies(scene);
const storm = new SolarStorm(scene);
const ship = new Ship(scene);
// Pulsing ring that marks the ship in star-map view, so it is findable at a glance.
const mapMarker = new THREE.Mesh(
  new THREE.RingGeometry(9, 11, 48),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }),
);
mapMarker.rotation.x = -Math.PI / 2;
mapMarker.visible = false;
scene.add(mapMarker);
const scanner = new Scanner(scene);
const hud = new HUD();
const log = new DiscoveryLog();
const audio = new AudioEngine();
const workshop = new Workshop({
  getCredits: () => state.credits,
  onBuy: (id, cost) => {
    state.credits -= cost;
    switch (id) {
      case 'aux': state.maxFuel += 50; break;
      case 'wide': scanner.baseRange += 25; break;
      case 'ion': state.ionDrive = true; break;
      case 'ablative': state.ablative = true; break;
      case 'magnet': scanner.anomalyBonus = 20; break;
      case 'deep': state.deepScanner = true; break;
    }
    state.upgradesOwned += 1;
    const def = UPGRADES.find((u) => u.id === id);
    hud.toast(`UPGRADE INSTALLED — ${def.name}`, def.desc);
    audio.discoveryChime(false);
    return true;
  },
});

// ---- mission state ----
const state = {
  phase: 'menu', // menu | playing | won | lost
  fuel: START_FUEL,
  maxFuel: START_FUEL,
  credits: 0,
  artifacts: 0,
  discoveries: 0,
  timeSec: 0,
  riches: false, // Papua beacon: later discoveries pay double credits
  reveal: false, // Komodo charts: undiscovered sites shown on the map
  anomaliesFound: 0, // bonus layer: 12 one-time anomalies, not discoveries
  doubleUntil: 0, // Frozen Signal: credits pay double while timeSec < this
  lowFuelWarned: false,
  outOfFuelTimer: 0,
  // v1.5: workshop + storm + new anomaly timers.
  workshopOpen: false,
  novaUntil: 0, // Nova Bloom: undiscovered sites glow on the map while timeSec < this
  timeFreezeLeft: 0, // Time Dilation: mission clock frozen while > 0
  freeThrustLeft: 0, // Ion Surge: thrust costs no fuel while > 0
  ionDrive: false, // Ion Drive upgrade: thrust fuel -25%
  ablative: false, // Ablative Plating upgrade: storm drain 2/s -> 1/s
  deepScanner: false, // Deep Scanner upgrade: name a nearby anomaly before it fires
  upgradesOwned: 0,
  stormInside: false,
  nearbyAnomalyId: null,
};

function allTargets() {
  return [...system.planetObjs, ...system.siteObjs];
}

// Everything a scan pulse can find: mission targets + bonus anomalies.
function scanTargets() {
  return [...allTargets(), ...anomalyObjs];
}

function resetMission() {
  state.phase = 'playing';
  state.fuel = START_FUEL;
  state.maxFuel = START_FUEL;
  state.credits = 0;
  state.artifacts = 0;
  state.discoveries = 0;
  state.timeSec = 0;
  state.riches = false;
  state.reveal = false;
  state.anomaliesFound = 0;
  state.doubleUntil = 0;
  state.lowFuelWarned = false;
  state.outOfFuelTimer = 0;
  state.workshopOpen = false;
  state.novaUntil = 0;
  state.timeFreezeLeft = 0;
  state.freeThrustLeft = 0;
  state.ionDrive = false;
  state.ablative = false;
  state.deepScanner = false;
  state.upgradesOwned = 0;
  state.stormInside = false;
  state.nearbyAnomalyId = null;
  ship.reset();
  scanner.reset();
  storm.reset();
  workshop.reset();
  log.reset();
  for (const t of allTargets()) t.discovered = false;
  for (const a of anomalyObjs) { a.discovered = false; a.group.visible = true; }
  hud.hideOverlays();
  hud.setScanStatus('Press E to scan nearby space');
  hud.toast('MISSION START', 'Find all 12 discoveries — fly to a planet and press E to scan.');
}

// Credit multiplier: Papua's riches and the Frozen Signal anomaly stack.
function creditMultiplier() {
  let m = 1;
  if (state.riches) m *= 2;
  if (state.timeSec < state.doubleUntil) m *= 2;
  return m;
}

function applyDiscovery(target) {
  const def = target.def;
  target.discovered = true;
  state.discoveries += 1;
  let fuelGain = def.reward.fuel || 0;
  let creditGain = (def.reward.credits || 0) * creditMultiplier();
  if (def.ability === 'longscan') scanner.longRange = true;
  if (def.ability === 'reveal') state.reveal = true;
  if (def.ability === 'bigtank') state.maxFuel += 50;
  if (def.ability === 'riches') state.riches = true;
  if (fuelGain > 0) state.fuel = Math.min(state.maxFuel, state.fuel + fuelGain);
  state.credits += creditGain;
  if (def.artifact) state.artifacts += 1;

  const parts = [];
  if (fuelGain > 0) parts.push(`+${fuelGain} fuel`);
  if (creditGain > 0) parts.push(`+${creditGain} credits`);
  if (def.artifact) parts.push('+1 ARTIFACT');
  if (def.ability === 'longscan') parts.push('LONG-RANGE SCAN UNLOCKED');
  if (def.ability === 'reveal') parts.push('STAR CHARTS REVEALED');
  if (def.ability === 'bigtank') parts.push('MAX FUEL +50');
  if (def.ability === 'riches') parts.push('FUTURE FINDS PAY DOUBLE');
  const rewardText = parts.length ? `(${parts.join(' · ')})` : '';
  log.add({
    title: def.discovery,
    desc: def.desc,
    rewardText,
    timeSec: state.timeSec,
  });
  hud.toast(`DISCOVERY ${state.discoveries}/12 — ${def.discovery}`, `${def.desc} ${rewardText}`);
  audio.discoveryChime(!!def.artifact);
  if (state.discoveries >= TOTAL_DISCOVERIES) endMission(true);
}

// One-time anomaly effect: a real state change, once per anomaly, never a
// discovery — the 12/12 win path is untouched.
function applyAnomaly(target) {
  const def = target.def;
  target.discovered = true;
  target.group.visible = false;
  state.anomaliesFound += 1;
  let rewardText = def.rewardText;
  switch (def.effect) {
    case 'whale': {
      const gain = 300 * creditMultiplier();
      state.credits += gain;
      rewardText = `(+${gain} credits)`;
      break;
    }
    case 'solar':
      state.fuel = state.maxFuel;
      break;
    case 'gravity':
      // Recorded even if Rinjani's permanent long range is already on: the
      // flag itself is the effect, and the next scan spends it either way.
      scanner.longRangeOnce = true;
      break;
    case 'crystal':
      state.maxFuel += 50;
      break;
    case 'frozen':
      state.doubleUntil = state.timeSec + 60;
      break;
    case 'time':
      state.timeSec = Math.max(0, state.timeSec - 60);
      break;
    case 'treasure':
      state.artifacts += 1;
      break;
    case 'nova':
      // Every undiscovered site glows on the star map for 30 mission-seconds.
      state.novaUntil = state.timeSec + 30;
      break;
    case 'well':
      // Next scan is free AND reaches twice as far; both flags are spent
      // by that one pulse.
      scanner.longRangeOnce = true;
      scanner.freeScanOnce = true;
      break;
    case 'dilation':
      // The mission clock freezes for 60 real game-seconds.
      state.timeFreezeLeft = 60;
      break;
    case 'surge':
      // Thrust burns no fuel for 30 game-seconds.
      state.freeThrustLeft = 30;
      break;
    case 'cache':
      // A fixed stash: flat +800, never multiplied by a doubler.
      state.credits += 800;
      break;
  }
  log.add({
    title: def.title,
    desc: def.desc,
    rewardText,
    timeSec: state.timeSec,
  });
  hud.toast(`ANOMALY ${state.anomaliesFound}/12 — ${def.name}`, `${def.desc} ${rewardText}`);
  audio.discoveryChime(false);
}

function endMission(won) {
  if (state.phase !== 'playing') return;
  state.phase = won ? 'won' : 'lost';
  // Refresh the HUD one last time so it agrees with the end screen (12/12, final fuel).
  hud.update({
    fuel: state.fuel, maxFuel: state.maxFuel, credits: state.credits,
    artifacts: state.artifacts, discoveries: state.discoveries,
    timeSec: state.timeSec, scanReady: scanner.ready, scanRange: scanner.range,
    speed: ship.speed, targetText: '', lowFuel: false,
  });
  const mins = Math.floor(state.timeSec / 60);
  const secs = Math.floor(state.timeSec % 60);
  const score = state.credits + state.discoveries * 100 + Math.round(state.fuel) - (won ? 0 : 150);
  const stats = [
    `Discoveries: <b>${state.discoveries} / 12</b>`,
    `Anomalies found: <b>${state.anomaliesFound} / 12</b>`,
    `Upgrades installed: <b>${state.upgradesOwned} / 6</b>`,
    `Credits earned: <b>${state.credits.toLocaleString('en-US')}</b>`,
    `Artifacts recovered: <b>${state.artifacts} / 4</b>`,
    `Fuel remaining: <b>${Math.max(0, Math.floor(state.fuel))}</b>`,
    `Mission time: <b>${mins}:${String(secs).padStart(2, '0')}</b>`,
    `Final score: <b>${Math.max(0, score)}</b>`,
  ].join('<br>');
  if (won) {
    audio.missionComplete();
    hud.showEnd(true, stats, 'All twelve wonders of the Stellar sky are charted. The fleet sails again — because of you, Captain.');
  } else {
    audio.warning();
    hud.showEnd(false, stats, 'The KM Samudra drifts silent in the dark, its tanks dry. The wonders are still out there — fly again, Captain, and plan your route.');
  }
}

// ---- input ----
const keys = {};
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  keys[e.key.toLowerCase()] = true;
  if (e.key.toLowerCase() === 'e') tryScan();
  if (e.key.toLowerCase() === 'm') mapMode = !mapMode;
  // 'B' opens the workshop — NOT 'W': W is thrust, and holding it would open
  // the workshop on every burn. The HUD button does the same by click.
  if (e.key.toLowerCase() === 'b' && state.phase === 'playing') toggleWorkshop();
  if (e.key === 'Escape' && state.workshopOpen) closeWorkshop();
  if (e.key.toLowerCase() === 'r' && (state.phase === 'won' || state.phase === 'lost')) resetMission();
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

// Mouse drag orbits the chase camera; wheel zooms.
let dragging = false;
let lastX = 0;
let lastY = 0;
let camAzimuth = 0; // offset around the ship
let camPolar = 0.42; // height angle
let camDist = 34;
canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
window.addEventListener('pointerup', () => { dragging = false; });
window.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  camAzimuth -= (e.clientX - lastX) * 0.005;
  camPolar = THREE.MathUtils.clamp(camPolar + (e.clientY - lastY) * 0.004, 0.12, 1.2);
  lastX = e.clientX;
  lastY = e.clientY;
});
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.02, 16, 90);
}, { passive: false });

let mapMode = false;

function tryScan() {
  if (state.phase !== 'playing') return;
  if (!scanner.ready) {
    hud.setScanStatus(scanner.active ? 'Scan pulse travelling…' : 'Scan recharging…');
    return;
  }
  // Gravity Well: the next scan is free — the flag is spent by this pulse.
  const cost = scanner.freeScanOnce ? 0 : SCAN_COST;
  if (state.fuel < cost) {
    hud.setScanStatus('Not enough fuel to scan!');
    audio.warning();
    return;
  }
  state.fuel -= cost;
  scanner.freeScanOnce = false;
  const result = scanner.fire(ship.pos, scanTargets(), (target) => {
    if (target.isAnomaly) applyAnomaly(target);
    else applyDiscovery(target);
  });
  if (result === 'fired') {
    audio.scanPing();
    hud.setScanStatus(`Scan pulse out — range ${scanner.range}u…`);
    // If the pulse finds nothing, say so when it finishes.
    const checkEmpty = setInterval(() => {
      if (!scanner.active) {
        clearInterval(checkEmpty);
        if (state.phase === 'playing') {
          const found = scanTargets().some((t) => t.discovered);
          hud.setScanStatus(found ? 'Press E to scan nearby space' : 'Scan complete — nothing in range. Fly closer!');
          if (!scanTargets().some((t) => t.discovered)) audio.scanEmpty();
        }
      }
    }, 120);
  }
}

// ---- workshop: opening it pauses the mission (time, ship, storm, scanner
// all freeze in the animate loop while workshopOpen is true) ----
function openWorkshop() {
  if (state.phase !== 'playing' || state.workshopOpen) return;
  state.workshopOpen = true;
  audio.setThrust(0);
  workshop.open();
}
function closeWorkshop() {
  if (!state.workshopOpen) return;
  state.workshopOpen = false;
  workshop.close();
}
function toggleWorkshop() {
  if (state.workshopOpen) closeWorkshop();
  else openWorkshop();
}
hud.onWorkshopClick(() => {
  if (state.phase === 'playing') toggleWorkshop();
});

// Nearest undiscovered target, for the guidance line.
function nearestTarget() {
  let best = null;
  let bestD = Infinity;
  for (const t of allTargets()) {
    if (t.discovered) continue;
    const d = ship.pos.distanceTo(t.position());
    if (d < bestD) { bestD = d; best = t; }
  }
  return best ? { target: best, dist: bestD } : null;
}

hud.onLaunch = () => {
  audio.init();
  audio.resume();
  resetMission();
};
hud.onRestart = () => {
  audio.resume();
  resetMission();
};

// ---- camera ----
function updateCamera(dt) {
  // The map marker follows the ship and only shows in star-map view.
  mapMarker.visible = mapMode;
  if (mapMode) {
    mapMarker.position.set(ship.pos.x, 1, ship.pos.z);
    const pulse = 1 + 0.15 * Math.sin(elapsed * 4);
    mapMarker.scale.set(pulse, pulse, 1);
  }
  if (mapMode) {
    // Top-down star-map view: the whole system, ship centred.
    const target = new THREE.Vector3(ship.pos.x, 0, ship.pos.z);
    camera.position.lerp(new THREE.Vector3(target.x, 560, target.z + 0.1), 1 - Math.pow(0.001, dt));
    camera.lookAt(target);
    return;
  }
  const az = ship.heading + Math.PI + camAzimuth;
  const desired = new THREE.Vector3(
    ship.pos.x + Math.sin(az) * Math.cos(camPolar) * camDist,
    ship.pos.y + Math.sin(camPolar) * camDist + 4,
    ship.pos.z + Math.cos(az) * Math.cos(camPolar) * camDist,
  );
  camera.position.lerp(desired, 1 - Math.pow(0.0001, dt));
  camera.lookAt(ship.pos.x, ship.pos.y + 1, ship.pos.z);
}

// ---- main loop ----
const clock = new THREE.Clock();
let elapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  const t = elapsed;

  starsFar.update(t);
  starsNear.update(t);
  nebulae.update(t);
  system.update(dt, t);

  if (state.phase === 'playing' && !state.workshopOpen) {
    // Time Dilation: the mission clock freezes while the buff lasts.
    if (state.timeFreezeLeft > 0) state.timeFreezeLeft = Math.max(0, state.timeFreezeLeft - dt);
    else state.timeSec += dt;
    if (state.freeThrustLeft > 0) state.freeThrustLeft = Math.max(0, state.freeThrustLeft - dt);
    const input = {
      thrust: (keys['w'] || keys['arrowup'] ? 1 : 0),
      brake: (keys['s'] || keys['arrowdown'] ? 1 : 0),
      turn: (keys['a'] || keys['arrowleft'] ? 1 : 0) - (keys['d'] || keys['arrowright'] ? 1 : 0),
    };
    let fuelUsed = ship.update(dt, input, state.fuel);
    // Ion Surge: thrust is free. Ion Drive upgrade: thrust fuel -25%.
    if (state.freeThrustLeft > 0) fuelUsed = 0;
    else if (state.ionDrive) fuelUsed *= 0.75;
    state.fuel = Math.max(0, state.fuel - fuelUsed);
    audio.setThrust(ship.thrusting ? 1 : 0);
    scanner.update(dt);

    // Solar storm: it drifts on its fixed path; inside it fuel drains
    // 2/s (1/s with Ablative Plating). Hull is never touched.
    storm.update(dt, t);
    const inStorm = storm.contains(ship.pos);
    state.stormInside = inStorm;
    if (inStorm) {
      state.fuel = Math.max(0, state.fuel - (state.ablative ? 1 : 2) * dt);
    }
    hud.setStormWarning(inStorm);

    // Deep Scanner: name the nearest undiscovered anomaly inside scan range
    // before the pulse ever fires.
    let nearbyAnomaly = null;
    let nearbyAnomalyDist = Infinity;
    if (state.deepScanner) {
      for (const a of anomalyObjs) {
        if (a.discovered) continue;
        const d = ship.pos.distanceTo(a.position());
        if (d <= scanner.range && d < nearbyAnomalyDist) {
          nearbyAnomalyDist = d;
          nearbyAnomaly = a;
        }
      }
    }
    state.nearbyAnomalyId = nearbyAnomaly ? nearbyAnomaly.def.id : null;

    // Low-fuel warning (once per crossing).
    if (state.fuel < 20 && !state.lowFuelWarned) {
      state.lowFuelWarned = true;
      audio.warning();
      hud.toast('LOW FUEL', 'Tanks nearly dry — find a fuel discovery or finish the mission soon.');
    } else if (state.fuel >= 25) {
      state.lowFuelWarned = false;
    }

    // Out of fuel: the ship drifts; after 4 s adrift the mission is lost.
    if (state.fuel <= 0) {
      state.outOfFuelTimer += dt;
      if (ship.speed < 2 && state.outOfFuelTimer > 4) endMission(false);
      if (state.outOfFuelTimer > 12) endMission(false);
    } else {
      state.outOfFuelTimer = 0;
    }

    // Guidance line: nearest undiscovered target + distance — or, with the
    // Deep Scanner, the anomaly hiding nearby, named before it fires.
    const near = nearestTarget();
    if (near) {
      const inRange = near.dist <= scanner.range + (near.target.def.radius || 4);
      let targetText = inRange
        ? `◉ ${near.target.def.name} in scan range — press E!`
        : `Nearest: ${near.target.def.name} — ${Math.round(near.dist)}u away`;
      if (state.nearbyAnomalyId) {
        const ad = anomalyObjs.find((a) => a.def.id === state.nearbyAnomalyId);
        targetText = `◆ ANOMALY NEARBY: ${ad.def.name} — ${Math.round(nearbyAnomalyDist)}u — press E to trigger!`;
      }
      hud.update({
        fuel: state.fuel, maxFuel: state.maxFuel, credits: state.credits,
        artifacts: state.artifacts, discoveries: state.discoveries,
        timeSec: state.timeSec, scanReady: scanner.ready, scanRange: scanner.range,
        speed: ship.speed,
        targetText,
        lowFuel: state.fuel < 20,
      });
    }
  } else if (state.phase !== 'playing') {
    // Menu / end screens: slow cinematic orbit around the ringed planet Banda.
    // (When the workshop is open mid-mission, neither branch runs: the whole
    // mission freezes exactly where it is.)
    ship.update(dt, { thrust: 0, brake: 0, turn: 0 }, 0);
    scanner.update(dt);
    storm.update(dt, t);
    if (state.phase === 'menu') {
      const banda = system.planetObjs[3];
      const bp = banda.mesh.position;
      const a = t * 0.08;
      camera.position.lerp(new THREE.Vector3(bp.x + Math.sin(a) * 42, 16 + Math.sin(t * 0.3) * 3, bp.z + Math.cos(a) * 42), 0.02);
      camera.lookAt(bp.x, bp.y, bp.z);
    }
  }

  if (state.phase !== 'menu') updateCamera(dt);
  hud.drawMinimap(system, ship.pos, state.reveal, storm, state.timeSec < state.novaUntil);
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

log.render();
hud.showStart();
animate();

// ---- debug / playtest hook (used by the local probe only, not by players) ----
window.__voyager = {
  state,
  ship,
  system,
  scanner,
  storm,
  workshop,
  start: () => { audio.init(); resetMission(); },
  teleport: (x, z) => { ship.pos.set(x, 4, z); ship.vel.set(0, 0, 0); },
  teleportTo: (id) => {
    const t = scanTargets().find((o) => o.def.id === id);
    if (!t) return false;
    const p = t.position();
    // Park just outside the target (clear of its surface) so a scan reaches it.
    const dir = p.clone().sub(new THREE.Vector3(0, 0, 0)).normalize();
    const standOff = (t.def.radius || 4) + 10;
    ship.pos.set(p.x - dir.x * standOff, 4, p.z - dir.z * standOff);
    ship.vel.set(0, 0, 0);
    return true;
  },
  face: (id) => {
    const t = allTargets().find((o) => o.def.id === id);
    if (!t) return false;
    const p = t.position();
    ship.heading = Math.atan2(p.x - ship.pos.x, p.z - ship.pos.z);
    return true;
  },
  scan: () => tryScan(),
  setFuel: (v) => { state.fuel = v; },
  setTimeSec: (v) => { state.timeSec = v; },
  setCredits: (v) => { state.credits = v; },
  setMapMode: (v) => { mapMode = v; },
  setCamera: (az, polar, dist) => { camAzimuth = az; camPolar = polar; camDist = dist; mapMode = false; },
  press: (key, down) => { keys[key] = down; },
  // v1.5 debug: pin the storm front, open/close the workshop, buy upgrades.
  placeStorm: (x, z) => storm.place(x, z),
  openWorkshop: () => openWorkshop(),
  closeWorkshop: () => closeWorkshop(),
  buyUpgrade: (id) => workshop.buy(id),
  // Probe-only: end the timed buffs after their effect is proven, so later
  // game-time measurements (Ion Drive fuel use) are not polluted by them.
  clearTimers: () => { state.timeFreezeLeft = 0; state.freeThrustLeft = 0; },
  snapshot: () => ({
    phase: state.phase,
    fuel: Math.round(state.fuel * 10) / 10,
    maxFuel: state.maxFuel,
    credits: state.credits,
    artifacts: state.artifacts,
    discoveries: state.discoveries,
    anomaliesFound: state.anomaliesFound,
    doubleSecsLeft: Math.max(0, Math.round(state.doubleUntil - state.timeSec)),
    timeSec: Math.round(state.timeSec),
    shipPos: [Math.round(ship.pos.x), Math.round(ship.pos.z)],
    speed: Math.round(ship.speed * 10) / 10,
    heading: Math.round(ship.heading * 100) / 100,
    log: log.entries.map((e) => e.title),
    scanReady: scanner.ready,
    scanRange: scanner.range,
    longRangeOnce: scanner.longRangeOnce,
    // v1.5: workshop, storm, new anomaly timers.
    upgrades: [...workshop.owned],
    upgradesOwned: state.upgradesOwned,
    novaSecsLeft: Math.max(0, Math.round(state.novaUntil - state.timeSec)),
    timeFreezeLeft: Math.round(state.timeFreezeLeft * 10) / 10,
    freeThrustLeft: Math.round(state.freeThrustLeft * 10) / 10,
    inStorm: state.stormInside,
    stormCenter: [Math.round(storm.center().x), Math.round(storm.center().z)],
    stormRadius: storm.radius,
    anomalyRange: scanner.range + scanner.anomalyBonus,
    baseRange: scanner.baseRange,
    nearbyAnomaly: state.nearbyAnomalyId,
    workshopOpen: state.workshopOpen,
    deepScan: state.deepScanner,
  }),
};
