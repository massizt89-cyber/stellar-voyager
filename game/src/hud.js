// hud.js — everything the player reads: resources, timer, star map, toasts.
// One job: fuel, credits, artifacts, discoveries and the log are ALWAYS visible.

export class HUD {
  constructor() {
    this.el = {
      fuelVal: document.getElementById('fuel-val'),
      fuelMax: document.getElementById('fuel-max'),
      fuelBar: document.getElementById('fuel-bar'),
      credits: document.getElementById('credits-val'),
      artifacts: document.getElementById('artifacts-val'),
      disc: document.getElementById('disc-val'),
      time: document.getElementById('time-val'),
      scan: document.getElementById('scan-val'),
      speed: document.getElementById('speed-val'),
      target: document.getElementById('target-text'),
      scanStatus: document.getElementById('scan-status'),
      stormWarn: document.getElementById('storm-warn'),
      workshopBtn: document.getElementById('workshop-btn'),
      toast: document.getElementById('toast'),
      minimap: document.getElementById('minimap'),
      startOverlay: document.getElementById('start-overlay'),
      endOverlay: document.getElementById('end-overlay'),
      endTitle: document.getElementById('end-title'),
      endStory: document.getElementById('end-story'),
      endStats: document.getElementById('end-stats'),
    };
    this.mapCtx = this.el.minimap.getContext('2d');
    this._lastFuelWarn = false;
    this.onLaunch = null;
    this.onRestart = null;
    document.getElementById('launch-btn').addEventListener('click', () => this.onLaunch && this.onLaunch());
    document.getElementById('restart-btn').addEventListener('click', () => this.onRestart && this.onRestart());
  }

  // state: {fuel, maxFuel, credits, artifacts, discoveries, timeSec, scanReady,
  //          scanRange, speed, targetText, lowFuel}
  update(state) {
    this.el.fuelVal.textContent = Math.max(0, Math.floor(state.fuel));
    this.el.fuelMax.textContent = state.maxFuel;
    const pct = Math.max(0, (state.fuel / state.maxFuel) * 100);
    this.el.fuelBar.style.width = pct + '%';
    this.el.fuelBar.classList.toggle('low', pct < 25);
    this.el.credits.textContent = state.credits.toLocaleString('en-US');
    this.el.artifacts.textContent = state.artifacts;
    this.el.disc.textContent = state.discoveries;
    const m = Math.floor(state.timeSec / 60);
    const s = Math.floor(state.timeSec % 60);
    this.el.time.textContent = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    this.el.scan.textContent = state.scanReady ? `READY (${state.scanRange}u)` : 'CHARGING…';
    this.el.speed.textContent = Math.round(state.speed);
    if (state.targetText) this.el.target.textContent = state.targetText;
    if (state.lowFuel && !this._lastFuelWarn) {
      this.el.scanStatus.textContent = '⚠ LOW FUEL — find a fuel discovery or finish soon!';
    } else if (!state.lowFuel && this._lastFuelWarn) {
      this.el.scanStatus.textContent = 'Press E to scan nearby space';
    }
    this._lastFuelWarn = state.lowFuel;
  }

  setScanStatus(text) {
    this.el.scanStatus.textContent = text;
  }

  setStormWarning(on) {
    this.el.stormWarn.classList.toggle('hidden', !on);
  }

  // Workshop button lives in the HUD bar; main.js wires what it opens.
  onWorkshopClick(fn) {
    this.el.workshopBtn.addEventListener('click', fn);
  }

  toast(title, sub) {
    const t = this.el.toast;
    t.innerHTML = '';
    const h = document.createElement('h2');
    h.textContent = title;
    const p = document.createElement('p');
    p.textContent = sub;
    t.appendChild(h);
    t.appendChild(p);
    t.classList.remove('show');
    void t.offsetWidth; // restart the animation
    t.classList.add('show');
  }

  showStart() {
    this.el.startOverlay.classList.remove('hidden');
    this.el.endOverlay.classList.add('hidden');
  }

  showEnd(won, statsHtml, story) {
    this.el.startOverlay.classList.add('hidden');
    this.el.endOverlay.classList.remove('hidden');
    this.el.endTitle.textContent = won ? 'MISSION COMPLETE' : 'LOST IN THE DARK';
    this.el.endTitle.style.color = won ? '#ffd166' : '#ef476f';
    this.el.endStory.textContent = story;
    this.el.endStats.innerHTML = statsHtml;
  }

  hideOverlays() {
    this.el.startOverlay.classList.add('hidden');
    this.el.endOverlay.classList.add('hidden');
  }

  // Live 2D star map: sun, orbit rings, planets, ruin sites, the ship.
  // worldRadius 460 maps to the 384px canvas; undiscovered sites stay gold "?"
  // until found (or until the Komodo charts reveal them). The solar storm
  // front is drawn as an orange circle; while Nova Bloom is active every
  // undiscovered target burns bright cyan on the map.
  drawMinimap(system, shipPos, revealAll, storm, novaActive) {
    const ctx = this.mapCtx;
    const W = 384;
    const S = W / 2;
    const scale = S / 470;
    ctx.clearRect(0, 0, W, W);
    ctx.fillStyle = '#02040c';
    ctx.fillRect(0, 0, W, W);
    const toMap = (x, z) => [S + x * scale, S + z * scale];
    // Solar storm front: orange wash + rim, so routing around it is a choice.
    if (storm) {
      const [sx, sy] = toMap(storm.center().x, storm.center().z);
      ctx.fillStyle = 'rgba(255,107,26,0.18)';
      ctx.beginPath(); ctx.arc(sx, sy, storm.radius * scale, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,159,28,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sx, sy, storm.radius * scale, 0, Math.PI * 2); ctx.stroke();
    }
    // Orbit rings.
    ctx.strokeStyle = 'rgba(120,160,220,0.35)';
    ctx.lineWidth = 1;
    for (const p of system.planetObjs) {
      ctx.beginPath();
      ctx.arc(S, S, p.def.orbit * scale, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Sun.
    const [sx, sy] = toMap(0, 0);
    ctx.fillStyle = '#ffc94d';
    ctx.beginPath(); ctx.arc(sx, sy, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,201,77,0.5)';
    ctx.beginPath(); ctx.arc(sx, sy, 11, 0, Math.PI * 2); ctx.stroke();
    // Planets.
    for (const p of system.planetObjs) {
      const [x, y] = toMap(p.mesh.position.x, p.mesh.position.z);
      ctx.fillStyle = p.discovered ? '#06d6a0' : '#ffd166';
      ctx.beginPath(); ctx.arc(x, y, p.discovered ? 4.5 : 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#eaf2ff';
      ctx.font = 'bold 11px sans-serif';
      // Keep labels inside the canvas: flip to the left near the right edge.
      if (x > W - 64) { ctx.textAlign = 'right'; ctx.fillText(p.def.name, x - 8, y + 4); ctx.textAlign = 'left'; }
      else ctx.fillText(p.def.name, x + 7, y + 4);
      if (!p.discovered && revealAll) {
        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText('?', x - 4, y - 9);
      }
    }
    // Ruin sites.
    for (const s of system.siteObjs) {
      const [x, y] = toMap(s.group.position.x, s.group.position.z);
      if (s.discovered) {
        ctx.fillStyle = '#06d6a0';
        ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
      } else if (revealAll) {
        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText('◆', x - 6, y + 5);
      } else {
        ctx.fillStyle = 'rgba(255,209,102,0.55)';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText('?', x - 4, y + 5);
      }
    }
    // Nova Bloom: every undiscovered target burns bright cyan on the map.
    if (novaActive) {
      ctx.fillStyle = '#22d3ee';
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2;
      for (const p of system.planetObjs) {
        if (p.discovered) continue;
        const [x, y] = toMap(p.mesh.position.x, p.mesh.position.z);
        ctx.beginPath();
        ctx.moveTo(x, y - 10); ctx.lineTo(x + 8, y); ctx.lineTo(x, y + 10); ctx.lineTo(x - 8, y);
        ctx.closePath(); ctx.stroke();
      }
      for (const s of system.siteObjs) {
        if (s.discovered) continue;
        const [x, y] = toMap(s.group.position.x, s.group.position.z);
        ctx.beginPath();
        ctx.moveTo(x, y - 9); ctx.lineTo(x + 7, y); ctx.lineTo(x, y + 9); ctx.lineTo(x - 7, y);
        ctx.closePath(); ctx.stroke();
      }
    }
    // The ship: a bright triangle pointing along its heading.
    const [hx, hy] = toMap(shipPos.x, shipPos.z);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ff8c1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hx, hy, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(hx, hy, 3.5, 0, Math.PI * 2); ctx.fill();
  }
}
