# Stellar Voyager

A 3D space-exploration game that runs in the browser. You captain the
**KM Samudra**, the last ship that can reach twelve lost wonders scattered
across eight planets and four drifting ruins. Fly between the planets, scan
what you find, and mind your fuel — the outer worlds pay the most, but the
journey there costs the most.

![Gameplay](screenshots/1-cover.jpg)

A solar-storm front drifts across the system and drains your tanks while you
are inside it, and the twelve anomalies out here do not just sit there: each
one rewrites the mission when found. Discoveries pay credits and artifacts,
and credits buy six permanent ship upgrades in the workshop — a bigger fuel
tank, a wider scanner, a thriftier drive, storm plating, and more. Find all
12 discoveries to complete the mission. Run out of fuel and the voyage ends
in the dark.

![Star map](screenshots/2-starmap.jpg)
![Solar storm](screenshots/3-storm.jpg)
![Mission complete](screenshots/4-win.jpg)

## How to play

- **Click LAUNCH MISSION** — start from the title screen
- **W / ↑** — thrust, **S / ↓** — brake, **A / D or ← / →** — steer the ship
- **E** — scan nearby space (costs 3 fuel)
- **B** — open the ship workshop (the mission pauses; **Esc** also closes it)
- **M** — toggle the full star-map view
- **Mouse drag** — orbit the camera, **mouse wheel** — zoom
- **R** — fly again after the mission ends

Fuel, credits, artifacts, discoveries, mission time, and scanner status are
always on the top bar. The live star map marks undiscovered sites in gold and
found ones in green, and every discovery is written into the discovery log.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. `serve.ts` uses only the
Node standard library and needs a current Node.js (tested with Node 24). Any
static file server works just as well, for example:

```sh
python3 -m http.server 8080 --directory game
```

The game is static files under `game/` with no build step and no network
requests; the 3D library is vendored locally, the sky is generated at runtime,
and all sound is synthesised with WebAudio.

## About this game

Stellar Voyager was built in 2026 as an entry for the make.fun "Make the best
space exploration game" bounty. In the final results on 7 December 2026 it
scored 59.35% with the judges; it did not reach a paid place and earned $0.
This repository archives the game as it was judged.

## Layout

- `game/index.html` — the page, HUD, overlays, and styling
- `game/src/main.js` — wiring, render loop, input, and cameras
- `game/src/ship.js` — the KM Samudra and how she flies
- `game/src/planets.js` — the eight planets and four drifting ruin sites
- `game/src/scan.js` — the scan pulse and what it finds
- `game/src/anomalies.js` — the twelve one-time anomalies
- `game/src/storm.js` — the drifting solar-storm front
- `game/src/workshop.js` — six permanent upgrades bought with credits
- `game/src/hud.js`, `game/src/log.js` — resources, star map, discovery log
- `game/src/stars.js`, `game/src/audio.js` — procedural sky and sound
- `game/vendor/` — Three.js, vendored locally (see `THIRD_PARTY_NOTICES.md`)
- `serve.ts` — a tiny static server for local play (Node standard library only)
- `screenshots/` — four real renders of the game's own code

## License

MIT — see `LICENSE`. Third-party code keeps its own license; see
`THIRD_PARTY_NOTICES.md`.
