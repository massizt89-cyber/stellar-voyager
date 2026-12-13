// workshop.js — the ship workshop (v1.5).
// One job: spend credits on 6 permanent upgrades. The workshop is pure UI:
// it owns the card list and the owned-set, and asks its owner (main.js) to
// apply each purchase. The mission is paused while it is open — main.js
// freezes time, ship, storm and scanner whenever workshopOpen is true.

export const UPGRADES = [
  { id: 'aux', name: 'Aux Fuel Tank', cost: 400, desc: 'Max fuel +50 for the whole run.' },
  { id: 'wide', name: 'Wide-Band Scanner', cost: 500, desc: 'Scan range +25u, permanently.' },
  { id: 'ion', name: 'Ion Drive', cost: 600, desc: 'Thrust burns 25% less fuel.' },
  { id: 'ablative', name: 'Ablative Plating', cost: 500, desc: 'Solar-storm drain cut in half (2/s → 1/s).' },
  { id: 'magnet', name: 'Anomaly Magnet', cost: 450, desc: 'Anomalies trigger 20u farther away.' },
  { id: 'deep', name: 'Deep Scanner', cost: 350, desc: 'Scans name a nearby anomaly before it fires.' },
];

export class Workshop {
  // callbacks: getCredits() -> number, onBuy(id, cost) -> true if applied.
  constructor({ getCredits, onBuy }) {
    this.getCredits = getCredits;
    this.onBuy = onBuy;
    this.owned = new Set();
    this.openFlag = false;
    this.el = {
      overlay: document.getElementById('workshop-overlay'),
      cards: document.getElementById('workshop-cards'),
      credits: document.getElementById('workshop-credits'),
    };
    document.getElementById('workshop-close').addEventListener('click', () => this.close());
  }

  isOwned(id) { return this.owned.has(id); }

  buy(id) {
    if (this.owned.has(id)) return false;
    const def = UPGRADES.find((u) => u.id === id);
    if (!def) return false;
    if (this.getCredits() < def.cost) return false;
    if (!this.onBuy(id, def.cost)) return false;
    this.owned.add(id);
    this.render();
    return true;
  }

  render() {
    this.el.credits.textContent = this.getCredits().toLocaleString('en-US');
    this.el.cards.innerHTML = '';
    for (const def of UPGRADES) {
      const owned = this.owned.has(def.id);
      const afford = this.getCredits() >= def.cost;
      const card = document.createElement('div');
      card.className = 'up-card' + (owned ? ' owned' : '');
      const name = document.createElement('div');
      name.className = 'up-name';
      name.textContent = def.name;
      card.appendChild(name);
      const desc = document.createElement('div');
      desc.className = 'up-desc';
      desc.textContent = def.desc;
      card.appendChild(desc);
      const btn = document.createElement('button');
      btn.className = 'up-buy';
      if (owned) {
        btn.textContent = '✓ INSTALLED';
        btn.disabled = true;
      } else {
        btn.textContent = `BUY — ${def.cost} cr`;
        btn.disabled = !afford;
        btn.addEventListener('click', () => this.buy(def.id));
      }
      card.appendChild(btn);
      this.el.cards.appendChild(card);
    }
  }

  open() {
    this.openFlag = true;
    this.render();
    this.el.overlay.classList.remove('hidden');
  }

  close() {
    this.openFlag = false;
    this.el.overlay.classList.add('hidden');
  }

  toggle() { if (this.openFlag) this.close(); else this.open(); }

  reset() {
    this.owned.clear();
    this.close();
  }
}
