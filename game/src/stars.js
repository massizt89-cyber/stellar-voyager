// stars.js — the sky: twinkling starfield on two parallax layers, plus
// soft procedural nebulae (CanvasTexture, generated at runtime, no files).
// One job: make space feel deep and alive from every camera angle.

import * as THREE from 'three';

function makeGlowTexture(inner, outer) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.35, outer);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeStarfield(count, radiusMin, radiusMax, size, scene) {
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const palette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xffe9c4),
    new THREE.Color(0xbfd9ff),
    new THREE.Color(0xffd1a8),
    new THREE.Color(0xc8f7ff),
  ];
  for (let i = 0; i < count; i++) {
    // Uniform on a sphere shell so stars surround the player in all directions.
    const r = radiusMin + Math.random() * (radiusMax - radiusMin);
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) * 0.6; // slightly flattened sky
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    phases[i] = Math.random() * Math.PI * 2;
    const col = palette[(Math.random() * palette.length) | 0];
    const bright = 0.55 + Math.random() * 0.45;
    colors[i * 3] = col.r * bright;
    colors[i * 3 + 1] = col.g * bright;
    colors[i * 3 + 2] = col.b * bright;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    uniforms: { uTime: { value: 0 }, uSize: { value: size } },
    vertexShader: `
      attribute float aPhase;
      uniform float uTime;
      uniform float uSize;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = color;
        vTwinkle = 0.55 + 0.45 * sin(uTime * 1.7 + aPhase);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = uSize * vTwinkle * (900.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;
        float glow = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(vColor * (0.7 + 0.5 * vTwinkle), glow * (0.55 + 0.45 * vTwinkle));
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);
  return {
    update(t) { mat.uniforms.uTime.value = t; },
  };
}

export function makeNebulae(scene) {
  const defs = [
    { color: ['rgba(120,80,220,0.55)', 'rgba(60,30,140,0.25)'], pos: [-700, 160, -900], scale: 900 },
    { color: ['rgba(30,160,190,0.5)', 'rgba(10,70,110,0.22)'], pos: [900, -120, -700], scale: 750 },
    { color: ['rgba(255,120,90,0.42)', 'rgba(140,40,60,0.2)'], pos: [-300, -260, 1000], scale: 800 },
    { color: ['rgba(255,190,90,0.4)', 'rgba(150,90,20,0.18)'], pos: [600, 220, 900], scale: 650 },
    { color: ['rgba(90,220,160,0.38)', 'rgba(20,110,80,0.16)'], pos: [100, 320, -1100], scale: 700 },
  ];
  const sprites = [];
  for (const d of defs) {
    const tex = makeGlowTexture(d.color[0], d.color[1]);
    const mat = new THREE.SpriteMaterial({
      map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const s = new THREE.Sprite(mat);
    s.position.set(d.pos[0], d.pos[1], d.pos[2]);
    s.scale.set(d.scale, d.scale * 0.7, 1);
    scene.add(s);
    sprites.push(s);
  }
  return {
    update(t) {
      // Slow breathing so the nebulae feel alive without moving the camera.
      sprites.forEach((s, i) => {
        const k = 1 + 0.03 * Math.sin(t * 0.25 + i * 1.7);
        s.scale.set(s.scale.x * 0 + (s.userData.base ?? (s.userData.base = s.scale.x)) * k, s.scale.y, 1);
      });
    },
  };
}

export function makeGlowSprite(colorInner, colorOuter, scale) {
  const tex = makeGlowTexture(colorInner, colorOuter);
  const mat = new THREE.SpriteMaterial({
    map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const s = new THREE.Sprite(mat);
  s.scale.set(scale, scale, 1);
  return s;
}
