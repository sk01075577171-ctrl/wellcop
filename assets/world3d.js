/* ============================================================================
   WELLCOP LAB · world3d.js  (three.js r160 · 로컬 번들 · 외부 CDN 없음)
   - 17개 방(대표실·관제실·개인공간·SNS·라운지·창업방·케어테크·AI허브·입찰·입찰관리·견적·법인갱신·공사일정·GPT프로젝트·아침브리핑·2027 만다라트·RODIX 150)
   - 방을 고르면 카메라와 아바타(JP·다온)가 그 방으로 함께 부드럽게 이동
   - ◀ 이전 방 / ▶ 다음 방 버튼·방향키(← →)로 17개 방을 순서대로 걸어서 이동, 도착하면 HUD가 열림
   - 드래그 회전 · 휠/핀치 줌 · 카메라 프리셋 · 조명 무드 · 자동 회전 · 전체화면
   - WASD/모바일 조이스틱 산책, 모니터·게시판 클릭 → HUD 패널
   - 양산 날씨(Open-Meteo → wttr.in 폴백)에 따라 하늘·비/눈 변경
   - WebGL 미지원 시 사진 미니룸 폴백
   ========================================================================== */
import * as THREE from './vendor/three/three.module.js';

const D = window.WELLCOP && window.WELLCOP.data;
const U = window.WELLCOP && window.WELLCOP.util;

(function () {
  'use strict';
  if (!D || !U) { console.error('[WELLCOP] data.js 를 먼저 불러와야 합니다.'); return; }

  const $ = (id) => document.getElementById(id);
  const container = $('world-shell');
  const canvas = $('world-canvas');
  const loading = $('world-loading');
  const fallback = $('world-fallback');
  if (!container || !canvas) return;

  /* ---------------------------------------------------------------- WebGL 지원 확인 */
  function webglOK() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) { return false; }
  }
  if (!webglOK()) {
    if (loading) loading.style.display = 'none';
    if (fallback) {
      fallback.classList.add('show');
      fallback.style.backgroundImage = 'url("./assets/miniroom.png")';
    }
    if (canvas) canvas.style.display = 'none';
    return;
  }

  /* ---------------------------------------------------------------- 기본 세팅 */
  const isMobile = window.matchMedia('(max-width: 760px)').matches;
  /* ?capture=1 — 검수용: 캔버스 마지막 프레임을 보존해 스크린샷이 비지 않게 합니다. */
  const CAPTURE = /[?&]capture=1/.test(location.search);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, powerPreference: 'high-performance', preserveDrawingBuffer: CAPTURE });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.6 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  renderer.setClearColor(0x061a14, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x071f18);
  scene.fog = new THREE.Fog(0x071f18, 118, 300);

  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 400);
  const world = new THREE.Group();
  scene.add(world);

  /* ---------------------------------------------------------------- 조명 */
  const hemi = new THREE.HemisphereLight(0xbfe6d8, 0x0f3a2c, 1.06);
  scene.add(hemi);
  const ambient = new THREE.AmbientLight(0xf6efe1, 0.52);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.35);
  sun.position.set(28, 46, 22);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xa8dccb, 0.45);
  fill.position.set(-30, 22, -26);
  scene.add(fill);
  const loungeLight = new THREE.PointLight(0xffcf9e, 1.1, 56, 2);
  loungeLight.position.set(0, 9, 0);
  scene.add(loungeLight);

  const MOODS = [
    { name: '낮', bg: 0x0d352a, fog: 0x0d352a, sky: 0xe4f6ec, ground: 0x1a4a3a, sun: 0xffe9c4, sunI: 1.45, amb: 0.45, stars: 0 },
    { name: '노을', bg: 0x33201c, fog: 0x33201c, sky: 0xffd2b0, ground: 0x3a2018, sun: 0xffa768, sunI: 1.3, amb: 0.4, stars: 0 },
    { name: '밤', bg: 0x061814, fog: 0x061814, sky: 0x6f9fc0, ground: 0x0c2a24, sun: 0x9fc7ff, sunI: 0.7, amb: 0.3, stars: 1 },
    { name: '새벽', bg: 0x0c2130, fog: 0x0c2130, sky: 0x8fb8d0, ground: 0x0e2634, sun: 0xd7e8ff, sunI: 0.85, amb: 0.32, stars: 0.6 }
  ];
  let moodIndex = 0;

  /* ---------------------------------------------------------------- 공용 재료 */
  const MAT = {};
  function mat(key, color, opts) {
    if (MAT[key]) return MAT[key];
    MAT[key] = new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.82, metalness: 0.08, flatShading: true }, opts || {}));
    return MAT[key];
  }
  function emissive(color, intensity) {
    return new THREE.MeshStandardMaterial({ color: color, emissive: new THREE.Color(color), emissiveIntensity: intensity || 1.2, roughness: 0.5, metalness: 0.1 });
  }
  function box(w, h, d, material, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x || 0, y || 0, z || 0);
    return m;
  }
  function cyl(rt, rb, h, seg, material, x, y, z) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 16), material);
    m.position.set(x || 0, y || 0, z || 0);
    return m;
  }
  function sphere(r, material, x, y, z) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), material);
    m.position.set(x || 0, y || 0, z || 0);
    return m;
  }

  /* ---------------------------------------------------------------- 캔버스 텍스처 */
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    draw(ctx, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 2;
    return t;
  }

  function screenTexture(lines, accent) {
    return canvasTex(512, 288, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#0b3c30');
      g.addColorStop(1, '#061a15');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = accent || '#d9b26a';
      ctx.fillRect(0, 0, w, 10);
      ctx.fillRect(0, h - 8, w, 8);
      ctx.font = '600 21px system-ui, sans-serif';
      ctx.fillStyle = '#f6efe1';
      ctx.fillText(lines[0] || 'WELLCOP LAB', 28, 56);
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(246,239,225,.72)';
      (lines.slice(1) || []).forEach((l, i) => ctx.fillText(l, 28, 96 + i * 30));
      ctx.strokeStyle = 'rgba(217,178,106,.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(18, 24, w - 36, h - 52);
      const bars = 9;
      for (let i = 0; i < bars; i++) {
        const bh = 12 + Math.abs(Math.sin(i * 1.7)) * 46;
        ctx.fillStyle = i % 3 === 0 ? accent || '#d9b26a' : 'rgba(126,224,184,.55)';
        ctx.fillRect(30 + i * 22, h - 42 - bh, 12, bh);
      }
    });
  }

  function labelTexture(text, opts) {
    const o = opts || {};
    const fs = o.size || 54;
    const pad = 26;
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    ctx.font = '600 ' + fs + 'px system-ui, -apple-system, "Malgun Gothic", sans-serif';
    const tw = Math.ceil(ctx.measureText(text).width);
    c.width = Math.min(1024, tw + pad * 2);
    c.height = fs + pad * 1.4;
    const x = c.getContext('2d');
    x.fillStyle = o.bg || 'rgba(4,32,26,.78)';
    const r = 18;
    x.beginPath();
    x.moveTo(r, 0); x.arcTo(c.width, 0, c.width, c.height, r);
    x.arcTo(c.width, c.height, 0, c.height, r); x.arcTo(0, c.height, 0, 0, r);
    x.arcTo(0, 0, c.width, 0, r); x.closePath(); x.fill();
    x.strokeStyle = o.border || 'rgba(217,178,106,.55)';
    x.lineWidth = 2; x.stroke();
    x.font = '600 ' + fs + 'px system-ui, -apple-system, "Malgun Gothic", sans-serif';
    x.fillStyle = o.color || '#f6efe1';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, c.width / 2, c.height / 2 + 2);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return { texture: t, ratio: c.width / c.height };
  }

  function spriteLabel(text, opts) {
    const o = opts || {};
    const l = labelTexture(text, o);
    const material = new THREE.SpriteMaterial({ map: l.texture, transparent: true, depthWrite: false });
    const s = new THREE.Sprite(material);
    const h = o.height || 1.1;
    s.scale.set(h * l.ratio, h, 1);
    s.position.y = o.y || 4;
    return s;
  }

  /* ---------------------------------------------------------------- 존 */
  const SPACING = 15;
  const ZONE_DEFS = [
    { id: 'ceo', col: 0, row: 0, floor: 0x17362c, accent: 0xd9b26a },
    { id: 'control', col: 1, row: 0, floor: 0x142a30, accent: 0x68c2e8 },
    { id: 'personal', col: 2, row: 0, floor: 0x1c3324, accent: 0xa7e3a0 },
    { id: 'sns', col: 0, row: 1, floor: 0x321f21, accent: 0xe0645a },
    { id: 'lounge', col: 1, row: 1, floor: 0x2b2418, accent: 0xd9b26a },
    { id: 'school', col: 2, row: 1, floor: 0x1a2438, accent: 0x7c9cf0 },
    { id: 'care', col: 0, row: 2, floor: 0x20301f, accent: 0xa7e3a0 },
    { id: 'aihub', col: 1, row: 2, floor: 0x16222f, accent: 0x8fb7ff },
    { id: 'bid', col: 2, row: 2, floor: 0x2c2519, accent: 0xd9b26a },
    { id: 'quote', col: 3, row: 1, floor: 0x262b22, accent: 0xd9b26a },
    { id: 'legal', col: 3, row: 0, floor: 0x2a2418, accent: 0xe8c67a },
    { id: 'gongsa', col: 3, row: 2, floor: 0x1b2a33, accent: 0x7fb6d9 },
    { id: 'bidroom', col: 4, row: 1, floor: 0x241d24, accent: 0xe0645a },
    { id: 'gpt', col: 4, row: 0, floor: 0x18202f, accent: 0x8fb7ff },
    { id: 'brief', col: 4, row: 2, floor: 0x2c2519, accent: 0xd9b26a },
    { id: 'mandala', col: 5, row: 1, floor: 0x241d2f, accent: 0xc79bff },
    { id: 'rodix', col: 5, row: 0, floor: 0x2b2a1e, accent: 0xe2b25e }
  ];

  const zones = {};
  const zoneLabels = {};
  const interactive = [];
  const snow = { points: null, data: [] };
  const rain = { points: null, data: [], active: false };
  let stars = null;
  let festiveGroup = new THREE.Group();
  world.add(festiveGroup);

  function zoneCenter(def) {
    return new THREE.Vector3((def.col - 1) * SPACING, 0, (def.row - 1) * SPACING);
  }

  function buildPlatform(def) {
    const g = new THREE.Group();
    const center = zoneCenter(def);
    g.position.copy(center);

    const base = box(13.4, 0.7, 13.4, mat('base-' + def.id, def.floor, { roughness: 0.95 }));
    base.position.y = -0.35;
    base.userData.zone = def.id;
    g.add(base);

    const rimMat = mat('rim', 0x0d2a22, { roughness: 0.6, metalness: 0.25 });
    [[0, -6.6], [0, 6.6]].forEach(([x, z]) => {
      const r = box(13.4, 0.16, 0.22, rimMat, x, 0.02, z);
      r.userData.zone = def.id; g.add(r);
    });
    [[-6.6, 0], [6.6, 0]].forEach(([x, z]) => {
      const r = box(0.22, 0.16, 13.4, rimMat, x, 0.02, z);
      r.userData.zone = def.id; g.add(r);
    });

    const glow = new THREE.Mesh(
      new THREE.RingGeometry(6.9, 7.05, 48),
      new THREE.MeshBasicMaterial({ color: def.accent, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.06;
    g.add(glow);
    return g;
  }

  function backdrop(group, def, width, height, y) {
    const w = width || 6.4, h = height || 2.6;
    const board = box(w, h, 0.16, mat('board', 0x3b4740, { roughness: 0.5, metalness: 0.22 }), 0, h / 2 + 0.05, -5.9);
    group.add(board);
    const trim = box(w + 0.14, 0.1, 0.2, emissive(def.accent, 0.5), 0, h + 0.05, -5.9);
    group.add(trim);
    const l1 = box(0.1, h, 0.1, mat('boardLeg', 0x0a201b), -w / 2 + 0.1, h / 2, -5.9);
    const l2 = box(0.1, h, 0.1, mat('boardLeg', 0x0a201b), w / 2 - 0.1, h / 2, -5.9);
    group.add(l1, l2);

    /* 게시판 클릭 → HUD */
    board.userData.interactive = true;
    board.userData.zone = def.id;
    board.userData.hud = true;
    group.add(board);
    return board;
  }

  function tree(x, z, scale, parent) {
    const g = new THREE.Group();
    const trunk = cyl(0.14, 0.18, 1.0, 8, mat('trunk', 0x4a3521), 0, 0.5, 0);
    g.add(trunk);
    const green = [0x0f5c3f, 0x147a52, 0x1a9463];
    [1.15, 0.9, 0.62].forEach((r, i) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, 1.5, 12), mat('tree' + i, green[i], { roughness: 0.85 }));
      cone.position.y = 1.2 + i * 0.82;
      g.add(cone);
    });
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), emissive(0xffe08a, 1.6));
    star.position.y = 3.15;
    g.add(star);
    for (let i = 0; i < 9; i++) {
      const b = sphere(0.055, emissive(i % 2 ? 0xff7d6a : 0xffd98a, 1.4), Math.sin(i * 2.1) * 0.8, 1.1 + (i % 5) * 0.38, Math.cos(i * 2.1) * 0.8);
      g.add(b);
    }
    g.position.set(x, 0, z);
    g.scale.setScalar(scale || 1);
    (parent || world).add(g);
    return g;
  }

  function gift(x, z, s, color, parent) {
    const g = new THREE.Group();
    g.add(box(0.5 * s, 0.42 * s, 0.5 * s, mat('gift' + color, color, { roughness: 0.6 }), 0, 0.21 * s, 0));
    g.add(box(0.1 * s, 0.44 * s, 0.52 * s, mat('ribbon', 0xffe0a8, { metalness: 0.4, roughness: 0.35 }), 0, 0.21 * s, 0));
    g.add(box(0.52 * s, 0.44 * s, 0.1 * s, mat('ribbon', 0xffe0a8, { metalness: 0.4, roughness: 0.35 }), 0, 0.21 * s, 0));
    g.add(box(0.16 * s, 0.1 * s, 0.16 * s, mat('bow', 0xf3d9a0), 0, 0.46 * s, 0));
    g.position.set(x, 0, z);
    (parent || world).add(g);
    return g;
  }

  function wreath(x, y, z, parent, scale) {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.13, 8, 20), mat('wreath', 0x14543c, { roughness: 0.9 }));
    g.add(ring);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.add(sphere(0.06, emissive(i % 3 ? 0xa8232f : 0xffd88f, 1.2), Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0));
    }
    const bow = box(0.34, 0.18, 0.08, mat('bow2', 0xa8232f), 0, -0.46, 0);
    g.add(bow);
    g.scale.setScalar(scale || 1);
    g.position.set(x, y, z);
    (parent || world).add(g);
    return g;
  }

  function garland(parent, width, y, z) {
    const n = 22;
    const group = new THREE.Group();
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const x = -width / 2 + t * width;
      const yy = y - Math.sin(t * Math.PI) * 0.42;
      const bulb = sphere(0.07, emissive(i % 4 === 0 ? 0xffd88f : (i % 4 === 1 ? 0xa8232f : (i % 4 === 2 ? 0x7ee0b8 : 0xf6efe1)), 1.1), x, yy, z);
      group.add(bulb);
    }
    parent.add(group);
    return group;
  }

  function monitorWall(parent, cols, rows, accent, title) {
    const g = new THREE.Group();
    const w = 1.55, h = 0.95, gap = 0.1;
    const baseZ = -5.25;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const frame = box(w + 0.07, h + 0.07, 0.09, mat('monFrame', 0x111c1a, { metalness: 0.4, roughness: 0.4 }),
          (c - (cols - 1) / 2) * (w + gap), 1.95 + r * (h + gap), baseZ);
        g.add(frame);
        const screenMat = new THREE.MeshStandardMaterial({
          map: screenTexture(r === 0 && c === 0 ? [title || 'WELLCOP LAB', '실시간 관제 · 17개 방'] : ['LIVE', 'CAM ' + (r * cols + c + 1) + ' · 정상'],
            '#7ee0b8'), emissive: new THREE.Color(0x2f9e7e), emissiveIntensity: 0.55, roughness: 0.6
        });
        const screen = box(w, h, 0.03, screenMat, (c - (cols - 1) / 2) * (w + gap), 1.95 + r * (h + gap), baseZ + 0.06);
        screen.userData.interactive = true;
        screen.userData.hud = true;
        g.add(screen);
      }
    }
    /* 관제 스탠드 */
    const legMat = mat('monStand2', 0x0d1513, { metalness: 0.35, roughness: 0.5 });
    g.add(box(6.9, 0.12, 0.4, legMat, 0, 1.4, baseZ));
    [-2.6, 0, 2.6].forEach(x => g.add(box(0.1, 1.4, 0.1, legMat, x, 0.7, baseZ)));
    parent.add(g);
    return g;
  }

  function deskL(parent, x, z, rot) {
    const g = new THREE.Group();
    const wood = mat('desk', 0x4a3627, { roughness: 0.7 });
    const top = box(4.6, 0.14, 1.7, wood, 0, 1.02, 0);
    const top2 = box(1.7, 0.14, 3.0, wood, -1.45, 1.02, 0.65);
    g.add(top, top2);
    [[-2.0, -0.6], [2.0, -0.6], [-2.0, 0.6], [2.0, 0.6]].forEach(([lx, lz]) => {
      g.add(box(0.12, 1.0, 0.12, wood, lx, 0.5, lz));
    });
    [[-2.1, 0.9], [-2.1, 2.0]].forEach(([lx, lz]) => g.add(box(0.12, 1.0, 0.12, wood, lx, 0.5, lz)));
    g.position.set(x, 0, z);
    if (rot) g.rotation.y = rot;
    parent.add(g);
    return g;
  }

  function desktop(x, y, z, parent, title, rot, scale) {
    const g = new THREE.Group();
    const s = scale || 1;
    g.add(box(1.5 * s, 0.9 * s, 0.08 * s, mat('monFrame', 0x101917, { metalness: 0.4, roughness: 0.4 })));
    const scrMat = new THREE.MeshStandardMaterial({
      map: screenTexture([title || 'WELLCOP LAB', '오늘의 업무 현황'], '#d9b26a'),
      emissive: new THREE.Color(0x2f9e7e), emissiveIntensity: 0.6, roughness: 0.55
    });
    const scr = box(1.4 * s, 0.8 * s, 0.03 * s, scrMat, 0, 0, 0.05 * s);
    scr.userData.interactive = true; scr.userData.hud = true;
    g.add(scr);
    g.add(box(0.16 * s, 0.34 * s, 0.14 * s, mat('monStand', 0x0d1513), 0, -0.6 * s, 0));
    g.add(box(0.7 * s, 0.05 * s, 0.4 * s, mat('monStand', 0x0d1513), 0, -0.78 * s, 0));
    g.position.set(x, y, z);
    if (rot) g.rotation.y = rot;
    (parent || world).add(g);
    return g;
  }

  function laptop(x, y, z, parent, rot, scale) {
    const g = new THREE.Group();
    const s = scale || 1;
    g.add(box(0.9 * s, 0.04 * s, 0.6 * s, mat('lapBase', 0xbfc3c2, { metalness: 0.6, roughness: 0.35 })));
    const lid = box(0.9 * s, 0.58 * s, 0.03 * s, mat('lapLid', 0xa9adad, { metalness: 0.6, roughness: 0.35 }), 0, 0.28 * s, -0.3 * s);
    lid.rotation.x = -0.22;
    g.add(lid);
    const scr = box(0.78 * s, 0.46 * s, 0.01 * s, new THREE.MeshStandardMaterial({
      color: 0x0e2c24, emissive: new THREE.Color(0x2f9e7e), emissiveIntensity: 0.7, roughness: 0.5
    }), 0, 0.29 * s, -0.285 * s);
    scr.rotation.x = -0.22;
    g.add(scr);
    g.add(box(0.56 * s, 0.01 * s, 0.34 * s, mat('keyboard', 0x1a2422), 0, 0.03 * s, 0.02));
    g.position.set(x, y, z);
    if (rot) g.rotation.y = rot;
    parent.add(g);
    return g;
  }

  function chair(x, z, parent, rot) {
    const g = new THREE.Group();
    g.add(cyl(0.34, 0.34, 0.1, 16, mat('chairSeat', 0x4c4a41), 0, 0.52, 0));
    g.add(box(0.62, 0.66, 0.08, mat('chairBack', 0x3a3831), 0, 0.92, -0.3));
    g.add(cyl(0.05, 0.06, 0.52, 8, mat('chairLeg', 0x3b3f42), 0, 0.26, 0));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const leg = box(0.36, 0.04, 0.05, mat('chairLeg', 0x3b3f42), Math.cos(a) * 0.18, 0.04, Math.sin(a) * 0.18);
      leg.rotation.y = -a;
      g.add(leg);
    }
    g.position.set(x, 0, z);
    if (rot) g.rotation.y = rot;
    parent.add(g);
    return g;
  }

  function plant(x, z, parent, s) {
    const g = new THREE.Group();
    g.add(cyl(0.3 * (s || 1), 0.22 * (s || 1), 0.5 * (s || 1), 10, mat('pot', 0x6b5a45), 0, 0.25 * (s || 1), 0));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.26 * (s || 1), 8, 6), mat('leaf', 0x1d6b47, { roughness: 0.9 }));
      leaf.scale.set(1, 0.45, 1.8);
      leaf.position.set(Math.cos(a) * 0.28 * (s || 1), 0.62 * (s || 1) + Math.sin(i) * 0.1, Math.sin(a) * 0.28 * (s || 1));
      leaf.rotation.y = -a;
      g.add(leaf);
    }
    g.position.set(x, 0, z);
    parent.add(g);
    return g;
  }

  /* ==========================================================================
     모던 인테리어 킷 (v1.8.0) — 17개 방 공통
     · 바닥 마감: 헤링본 오크/월넛 · 오크 플랭크 · 테라조 · 대리석 · 매트 에폭시 · 카펫
     · 건축: 후면 월 + 우드 슬랫 아트월 + 간접 LED 코브 + 매립 soffit 조명
     · 파티션: 슬림 블랙 메탈 프레임 글라스 월 (브리지 진입부는 개방)
     · 가구·소품: 모던 플랜터 · 플로어 램프 · 라운지 체어 · 라운드 티테이블 · 아트 · 네온
     ========================================================================== */
  const KIT = { tex: {}, mat: {}, geo: {} };

  function kitMat(key, opts) {
    if (KIT.mat[key]) return KIT.mat[key];
    KIT.mat[key] = new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.72, metalness: 0.04 }, opts || {}));
    return KIT.mat[key];
  }
  function kitTex(key, size, draw, rx, ry) {
    if (KIT.tex[key]) return KIT.tex[key];
    const t = canvasTex(size, size, draw);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx || 3, ry || 3);
    t.anisotropy = 4;
    KIT.tex[key] = t;
    return t;
  }

  /* ---------------- 지오메트리 병합 (드로우콜 절감) ---------------- */
  function mergeGeos(list) {
    let total = 0;
    const flat = list.map(g => (g.index ? g.toNonIndexed() : g));
    flat.forEach(g => { total += g.attributes.position.count; });
    const pos = new Float32Array(total * 3);
    const nor = new Float32Array(total * 3);
    const uv = new Float32Array(total * 2);
    let o = 0;
    flat.forEach(g => {
      pos.set(g.attributes.position.array, o * 3);
      nor.set(g.attributes.normal.array, o * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
      o += g.attributes.position.count;
    });
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return out;
  }
  /* items: [w,h,d,x,y,z,rotY?] */
  function mergedMesh(items, material, parent) {
    if (!items || !items.length) return null;
    const geos = items.map(it => {
      const g = new THREE.BoxGeometry(it[0], it[1], it[2]);
      if (it[6]) g.rotateY(it[6]);
      g.translate(it[3] || 0, it[4] || 0, it[5] || 0);
      return g;
    });
    const m = new THREE.Mesh(mergeGeos(geos), material);
    geos.forEach(g => g.dispose());
    (parent || world).add(m);
    return m;
  }

  /* ---------------- 바닥 텍스처 ---------------- */
  function _noise(ctx, w, h, n, color, a, s) {
    for (let i = 0; i < n; i++) {
      ctx.globalAlpha = a;
      ctx.fillStyle = color;
      const r = 0.5 + Math.random() * s;
      ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function _chevron(ctx, w, h, pal) {
    const col = 128;
    const period = (h * Math.SQRT1_2) / Math.round(h * Math.SQRT1_2 / 30);
    for (let cx = 0; cx < w; cx += col) {
      const dir = ((cx / col) | 0) % 2 === 0 ? 1 : -1;
      ctx.save();
      ctx.beginPath(); ctx.rect(cx, 0, col, h); ctx.clip();
      ctx.translate(cx + col / 2, h / 2); ctx.rotate(dir * Math.PI / 4);
      const R = Math.hypot(w, h);
      let i = 0;
      for (let y = -R; y < R; y += period) {
        const base = pal[(i * 3 + ((cx / col) | 0)) % pal.length]; i++;
        ctx.fillStyle = base; ctx.fillRect(-R, y, R * 2, period - 2.2);
        ctx.globalAlpha = 0.17; ctx.fillStyle = '#2a1a0e';
        for (let g = 0; g < 2; g++) ctx.fillRect(-R, y + 3 + g * period * 0.34, R * 2, 0.9);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
    const sh = ctx.createLinearGradient(0, 0, w, h);
    sh.addColorStop(0, 'rgba(255,240,215,.10)');
    sh.addColorStop(0.5, 'rgba(255,255,255,0)');
    sh.addColorStop(1, 'rgba(0,0,0,.10)');
    ctx.fillStyle = sh; ctx.fillRect(0, 0, w, h);
  }
  function _plank(ctx, w, h, pal) {
    const rows = 10, ph = h / rows, pl = w / 3;
    for (let r = 0; r < rows; r++) {
      const off = ((r % 2) ? pl / 2 : 0) + ((r % 3) ? 0 : pl / 4);
      for (let c = -1; c < 4; c++) {
        const x = off + c * pl;
        ctx.fillStyle = pal[(r * 3 + c + 9) % pal.length];
        ctx.fillRect(x, r * ph, pl - 1.4, ph - 1.4);
        ctx.globalAlpha = 0.12; ctx.fillStyle = '#2a1a0e';
        for (let g = 1; g < 5; g++) ctx.fillRect(x, r * ph + g * ph / 5, pl - 1.4, 0.7);
        ctx.globalAlpha = 1;
      }
    }
  }
  function _terrazzo(ctx, w, h, base, specks) {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      ctx.globalAlpha = 0.5 + Math.random() * 0.45;
      ctx.fillStyle = specks[(Math.random() * specks.length) | 0];
      const r = 0.7 + Math.random() * 3.2;
      const cx = Math.random() * w, cy = Math.random() * h;
      const n = 3 + ((Math.random() * 3) | 0), a0 = Math.random() * 6.283;
      ctx.beginPath();
      for (let k = 0; k < n; k++) {
        const a = a0 + k * 6.283 / n, rr = r * (0.6 + Math.random() * 0.6);
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
    _noise(ctx, w, h, 4000, '#000', 0.05, 1.2);
  }
  function _marble(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#f4f3ee'); g.addColorStop(0.42, '#e4e2da');
    g.addColorStop(0.72, '#efece4'); g.addColorStop(1, '#f5f4ef');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(-0.5);
    const bg = ctx.createLinearGradient(-w * 0.7, 0, w * 0.7, 0);
    bg.addColorStop(0, 'rgba(200,197,186,0)');
    bg.addColorStop(0.5, 'rgba(198,194,182,.28)');
    bg.addColorStop(1, 'rgba(200,197,186,0)');
    ctx.fillStyle = bg; ctx.fillRect(-w, -h * 1.2, w * 2, h * 2.4);
    ctx.restore();
    ctx.save();
    ctx.filter = 'blur(1.4px)';
    for (let v = 0; v < 9; v++) {
      ctx.beginPath();
      let x = Math.random() * w, y = -30;
      ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        const nx = x + (Math.random() - 0.5) * 150, ny = y + 50 + Math.random() * 70;
        ctx.quadraticCurveTo(x + (Math.random() - 0.5) * 70, y + 40, nx, ny);
        x = nx; y = ny;
      }
      ctx.strokeStyle = 'rgba(138,136,126,' + (0.1 + Math.random() * 0.26) + ')';
      ctx.lineWidth = 1.4 + Math.random() * 2.6; ctx.stroke();
    }
    ctx.restore();
    _noise(ctx, w, h, 3500, '#8c8a80', 0.06, 1.4);
  }
  function _epoxy(ctx, w, h) {
    const g = ctx.createRadialGradient(w * 0.3, h * 0.25, 10, w * 0.5, h * 0.5, w * 0.85);
    g.addColorStop(0, '#79848a'); g.addColorStop(0.55, '#67727a'); g.addColorStop(1, '#5b666d');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    _noise(ctx, w, h, 6000, '#ffffff', 0.02, 1.1);
    _noise(ctx, w, h, 6000, '#000000', 0.05, 1.3);
    ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
    ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
    ctx.stroke();
  }
  function _carpet(ctx, w, h) {
    ctx.fillStyle = '#2c312e'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        ctx.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.05) + ')';
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
  }

  const FLOOR_DRAW = {
    oak: (ctx, w, h) => _chevron(ctx, w, h, ['#bdaf9b', '#b7a995', '#c2b49f', '#b0a28e', '#bbad98']),
    walnut: (ctx, w, h) => _chevron(ctx, w, h, ['#7e6a55', '#79644f', '#846f5a', '#735e49', '#7b6651']),
    plank: (ctx, w, h) => _plank(ctx, w, h, ['#c9bca7', '#c0b39e', '#d1c4af', '#b7aa95']),
    terrazzo: (ctx, w, h) => _terrazzo(ctx, w, h, '#e9e5dc', ['#2f3431', '#8b918a', '#c3b7a3', '#5d6c64', '#a98d6b']),
    terrazzoDark: (ctx, w, h) => _terrazzo(ctx, w, h, '#4c555b', ['#d6d8d3', '#98a3a6', '#d9b26a', '#7c878c', '#e6e4dc']),
    marble: _marble,
    epoxy: _epoxy,
    carpet: _carpet
  };
  const FLOOR_REPEAT = { oak: 5, walnut: 5, plank: 4, terrazzo: 3, terrazzoDark: 3, marble: 2.5, epoxy: 2, carpet: 4 };

  function floorTexture(kind) {
    const rep = FLOOR_REPEAT[kind] || 3;
    return kitTex('floor-' + kind, 512, FLOOR_DRAW[kind] || FLOOR_DRAW.terrazzo, rep, rep);
  }
  function floorMaterial(kind) {
    return kitMat('floor-' + kind, {
      map: floorTexture(kind),
      roughness: kind === 'marble' ? 0.3 : (kind === 'epoxy' ? 0.5 : 0.86),
      metalness: kind === 'marble' ? 0.1 : 0.02
    });
  }

  /* ---------------- 기본 재료 ---------------- */
  const METAL_BLACK = () => kitMat('metalBlack', { color: 0x121618, metalness: 0.82, roughness: 0.32 });
  const BRASS = () => kitMat('brass', { color: 0xb08b52, metalness: 0.86, roughness: 0.26 });
  const PLASTER = () => kitTex('plaster', 256, (ctx, w, h) => {
    ctx.fillStyle = '#e7e2d8'; ctx.fillRect(0, 0, w, h);
    _noise(ctx, w, h, 2600, '#b9b2a6', 0.1, 1.6);
    _noise(ctx, w, h, 1600, '#ffffff', 0.08, 1.2);
    ctx.strokeStyle = 'rgba(150,144,133,.10)'; ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  }, 2, 2);
  const SLAT = () => kitTex('slat', 512, (ctx, w, h) => {
    ctx.fillStyle = '#1a1109'; ctx.fillRect(0, 0, w, h);
    const n = 16, sw = w / n;
    for (let i = 0; i < n; i++) {
      const x = i * sw;
      const g = ctx.createLinearGradient(x, 0, x + sw, 0);
      g.addColorStop(0, '#4b3320');
      g.addColorStop(0.18, '#7b5636');
      g.addColorStop(0.52, '#a1744a');
      g.addColorStop(0.82, '#6a482c');
      g.addColorStop(1, '#3d2917');
      ctx.fillStyle = g;
      ctx.fillRect(x + 1.6, 0, sw - 3.2, h);
      ctx.globalAlpha = 0.14; ctx.fillStyle = '#2a1a0e';
      for (let y = 0; y < h; y += 7) ctx.fillRect(x + 1.6, y, sw - 3.2, 0.8);
      ctx.globalAlpha = 1;
    }
  }, 1, 1);

  /* 간접 LED */
  function ledMat(color) {
    const key = 'led-' + color;
    if (KIT.mat[key]) return KIT.mat[key];
    KIT.mat[key] = new THREE.MeshBasicMaterial({ color: new THREE.Color(color) });
    return KIT.mat[key];
  }
  function glowMat(color, opacity) {
    const key = 'glow-' + color + '-' + opacity;
    if (KIT.mat[key]) return KIT.mat[key];
    if (!KIT.tex.glow) {
      KIT.tex.glow = canvasTex(64, 128, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.45, 'rgba(255,255,255,.42)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      });
    }
    KIT.mat[key] = new THREE.MeshBasicMaterial({
      map: KIT.tex.glow, color: new THREE.Color(color), transparent: true, opacity: opacity || 0.45,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    });
    return KIT.mat[key];
  }
  function glowPlane(w, h, color, opacity, x, y, z, rotY, parent) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glowMat(color, opacity));
    m.position.set(x, y, z);
    if (rotY) m.rotation.y = rotY;
    (parent || world).add(m);
    return m;
  }

  /* ---------------- 존 공통 스타일 ---------------- */
  const ROOM_STYLE = {
    ceo: { floor: 'oak', wall: 'greige', led: 0xffd9a4 },
    control: { floor: 'epoxy', wall: 'charcoal', led: 0x8fe0f2 },
    personal: { floor: 'oak', wall: 'greige', led: 0xffdcaa },
    sns: { floor: 'terrazzo', wall: 'charcoal', led: 0xffa08c },
    lounge: { floor: 'marble', wall: 'sand', led: 0xffcf97 },
    school: { floor: 'plank', wall: 'greige', led: 0xfff0d0 },
    care: { floor: 'terrazzo', wall: 'greige', led: 0xc4ecc6 },
    aihub: { floor: 'epoxy', wall: 'charcoal', led: 0x93b9ff },
    bid: { floor: 'walnut', wall: 'sand', led: 0xffd39a },
    quote: { floor: 'marble', wall: 'greige', led: 0xffe8c6 },
    legal: { floor: 'marble', wall: 'greige', led: 0xffdca8 },
    gongsa: { floor: 'epoxy', wall: 'slate', led: 0xa9d2e8 },
    bidroom: { floor: 'terrazzoDark', wall: 'charcoal', led: 0xff9186 },
    rodix: { floor: 'epoxy', wall: 'slate', led: 0xffd28a }
  };
  const WALL_TONE = {
    greige: { color: 0xc9c1b1, roughness: 0.92 },
    sand: { color: 0xb5a992, roughness: 0.94 },
    charcoal: { color: 0x4d564f, roughness: 0.88 },
    slate: { color: 0x54626b, roughness: 0.84 }
  };

  /* 브리지 연결 여부 (측면 개구부) */
  const BRIDGE = {};
  ZONE_DEFS.forEach(a => {
    ZONE_DEFS.forEach(b => {
      if (a.row === b.row && b.col - a.col === 1) {
        BRIDGE[a.id] = BRIDGE[a.id] || { l: false, r: false };
        BRIDGE[b.id] = BRIDGE[b.id] || { l: false, r: false };
        BRIDGE[a.id].r = true;
        BRIDGE[b.id].l = true;
      }
    });
  });

  /* ---------------- 건축 요소 ---------------- */
  function addFloorFinish(g, def, st) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(13.0, 13.0), floorMaterial(st.floor));
    f.rotation.x = -Math.PI / 2;
    f.position.y = 0.016;
    g.add(f);
  }

  function addBackWall(g, def, st) {
    const tone = WALL_TONE[st.wall] || WALL_TONE.greige;
    const map = PLASTER();
    const wallMat = kitMat('wall-' + st.wall, { color: tone.color, roughness: tone.roughness, metalness: 0.02, map: map });
    g.add(box(13.16, 3.46, 0.2, wallMat, 0, 1.73, -6.66));

    /* 슬림 브라스 라인 — 현대적 마감 디테일 */
    g.add(box(13.16, 0.03, 0.06, BRASS(), 0, 3.0, -6.55));

    /* 우드 슬랫 아트월 2면 + 상·하단 간접 LED */
    const slatMat = kitMat('slatPanel', { map: SLAT(), roughness: 0.74, metalness: 0.05 });
    [-5.15, 5.15].forEach(x => {
      g.add(box(1.72, 2.62, 0.1, slatMat, x, 1.31, -6.54));
      g.add(box(1.74, 0.045, 0.12, ledMat(st.led), x, 2.64, -6.54));
      g.add(box(1.74, 0.04, 0.12, ledMat(st.led), x, 0.07, -6.54));
    });

    /* 벽 하단 코브 워시(은은한 간접광) */
    glowPlane(12.6, 0.95, st.led, 0.34, 0, 0.55, -6.53, 0, g);
  }

  function addPartitions(def, g, st) {
    const br = BRIDGE[def.id] || { l: false, r: false };
    const glassMat = kitMat('glass', {
      color: 0xd2ece2, transparent: true, opacity: 0.15, roughness: 0.07, metalness: 0.3,
      depthWrite: false, side: THREE.DoubleSide
    });
    const slatMat = kitMat('slatPanel', { map: SLAT(), roughness: 0.74, metalness: 0.05 });
    const glass = [], frames = [], solid = [], leds = [];

    [-1, 1].forEach(sign => {
      const hasBridge = sign < 0 ? br.l : br.r;
      const x = sign * 6.55;
      const segs = hasBridge ? [[-5.6, -1.5], [1.5, 5.6]] : [[-1.15, 5.6]];
      segs.forEach(([z0, z1]) => {
        const len = z1 - z0, zc = (z0 + z1) / 2;
        glass.push([0.05, 2.86, len, x, 1.5, zc]);
        frames.push([0.1, 0.1, len + 0.1, x, 0.06, zc]);
        frames.push([0.08, 0.09, len + 0.1, x, 2.95, zc]);
        const n = Math.max(2, Math.round(len / 2.4));
        for (let i = 0; i <= n; i++) frames.push([0.08, 2.9, 0.08, x, 1.5, z0 + (len * i) / n]);
      });
      if (!hasBridge) {
        /* 브리지가 없는 쪽은 우드 슬랫 솔리드 월 — 모던 오피스 하이브리드 파티션 */
        solid.push([0.16, 3.04, 4.45, x, 1.52, -3.38]);
        frames.push([0.22, 0.08, 4.5, x, 3.02, -3.38]);
        leds.push([0.05, 0.05, 4.3, x - sign * 0.1, 0.08, -3.38]);
        glowPlane(4.2, 0.75, st.led, 0.28, x - sign * 0.14, 0.42, -3.38, sign > 0 ? -Math.PI / 2 : Math.PI / 2, g);
      }
    });
    mergedMesh(glass, glassMat, g);
    mergedMesh(frames, METAL_BLACK(), g);
    mergedMesh(solid, slatMat, g);
    mergedMesh(leds, ledMat(st.led), g);
  }

  function addSoffit(def, g, st) {
    const dark = kitMat('soffit', { color: 0x30352f, roughness: 0.8, metalness: 0.18 });
    g.add(box(12.7, 0.2, 1.5, dark, 0, 3.16, -5.82));
    g.add(box(12.6, 0.05, 0.06, ledMat(st.led), 0, 3.07, -5.09));
    glowPlane(12.4, 0.8, st.led, 0.4, 0, 2.72, -6.53, 0, g);
  }

  /* ---------------- 가구·소품 ---------------- */
  const LEAF_GEO = (() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.2, 0.1, 0.32, 0.42, 0, 0.74);
    s.bezierCurveTo(-0.32, 0.42, -0.2, 0.1, 0, 0);
    return new THREE.ShapeGeometry(s, 6);
  })();

  function planter(x, z, s, kind, parent) {
    const g = new THREE.Group();
    const potMat = kitMat('potConcrete', { color: 0x53564f, roughness: 0.92, metalness: 0.04 });
    const soil = kitMat('soil', { color: 0x241d16, roughness: 1 });
    const pot = cyl(0.34, 0.26, 0.54, 14, potMat, 0, 0.27, 0);
    g.add(pot);
    g.add(cyl(0.31, 0.31, 0.03, 14, soil, 0, 0.53, 0));

    if (kind === 'olive') {
      g.add(cyl(0.045, 0.07, 1.15, 7, kitMat('oliveTrunk', { color: 0x6b5a42, roughness: 0.95 }), 0, 1.05, 0));
      const leafMat = kitMat('oliveLeaf', { color: 0x8ca882, roughness: 0.85, flatShading: true });
      const clusters = [[0.1, 1.5, 0.1, 0.3], [-0.22, 1.62, 0.05, 0.26], [0.2, 1.78, -0.12, 0.24], [-0.1, 1.9, 0.14, 0.22], [0.04, 2.02, -0.04, 0.2]];
      clusters.forEach(([cx, cy, cz, r]) => {
        const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), leafMat);
        m.position.set(cx, cy, cz);
        m.scale.set(1, 0.8, 1);
        g.add(m);
      });
    } else if (kind === 'snake') {
      const leafMat = kitMat('snakeLeaf', { color: 0x4f7a52, roughness: 0.8, flatShading: true, side: THREE.DoubleSide });
      const geos = [];
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const gg = new THREE.BoxGeometry(0.055, 0.75 + (i % 3) * 0.22, 0.16);
        gg.translate(0, 0.42, 0);
        gg.rotateZ(Math.cos(a) * 0.16);
        gg.rotateY(a);
        gg.translate(Math.cos(a) * 0.1, 0.5, Math.sin(a) * 0.1);
        geos.push(gg);
      }
      g.add(new THREE.Mesh(mergeGeos(geos), leafMat));
    } else {
      /* 몬스테라 — 큰 잎 7장 */
      const leafMat = kitMat('monsteraLeaf', { color: 0x2c6b45, roughness: 0.82, flatShading: true, side: THREE.DoubleSide });
      const stemMat = kitMat('stem', { color: 0x2f5a3a, roughness: 0.9 });
      const geos = [], stems = [];
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 0.4;
        const hgt = 0.55 + (i % 3) * 0.22;
        const rad = 0.16 + (i % 2) * 0.1;
        const sc = 0.85 + (i % 4) * 0.12;
        const lg = LEAF_GEO.clone();
        lg.scale(sc, sc, 1);
        lg.rotateX(-Math.PI / 2 + 0.55 + (i % 2) * 0.2);
        lg.rotateY(a);
        lg.translate(Math.cos(a) * rad, 0.86 + hgt * 0.4, Math.sin(a) * rad);
        geos.push(lg);
        const st = new THREE.BoxGeometry(0.03, hgt, 0.03);
        st.rotateZ(Math.cos(a) * -0.25);
        st.translate(Math.cos(a) * rad * 0.5, 0.55 + hgt * 0.35, Math.sin(a) * rad * 0.5);
        stems.push(st);
      }
      g.add(new THREE.Mesh(mergeGeos(geos), leafMat));
      g.add(new THREE.Mesh(mergeGeos(stems), stemMat));
    }
    g.scale.setScalar(s || 1);
    g.position.set(x, 0, z);
    (parent || world).add(g);
    return g;
  }

  function floorLamp(x, z, parent) {
    const g = new THREE.Group();
    const metal = METAL_BLACK();
    g.add(cyl(0.2, 0.23, 0.03, 16, metal, 0, 0.016, 0));
    g.add(cyl(0.018, 0.018, 1.56, 8, metal, 0, 0.8, 0));
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.23, 0.28, 18, 1, true),
      kitMat('lampShade', { color: 0xf3e2c4, roughness: 0.6, metalness: 0.2, side: THREE.DoubleSide })
    );
    shade.position.y = 1.64;
    g.add(shade);
    g.add(sphere(0.05, ledMat(0xffe6bc), 0, 1.56, 0));
    g.position.set(x, 0, z);
    (parent || world).add(g);
    return g;
  }

  function armChair(x, z, rot, parent, tone) {
    const g = new THREE.Group();
    const fabric = kitMat('chairFa' + (tone || 0), { color: tone || 0x3b312a, roughness: 0.9, metalness: 0.02 });
    const seat = box(0.68, 0.16, 0.62, fabric, 0, 0.44, 0);
    g.add(seat);
    const back = box(0.68, 0.52, 0.14, fabric, 0, 0.7, -0.27);
    back.rotation.x = -0.12;
    g.add(back);
    [-0.35, 0.35].forEach(ax => g.add(box(0.1, 0.26, 0.62, fabric, ax, 0.6, 0)));
    const legs = [];
    [[-0.28, -0.24], [0.28, -0.24], [-0.28, 0.24], [0.28, 0.24]].forEach(([lx, lz]) => {
      legs.push([0.035, 0.38, 0.035, lx, 0.19, lz]);
    });
    mergedMesh(legs, METAL_BLACK(), g);
    g.position.set(x, 0, z);
    if (rot) g.rotation.y = rot;
    (parent || world).add(g);
    return g;
  }

  function roundTable(x, z, r, parent) {
    const g = new THREE.Group();
    const top = cyl(r, r, 0.06, 26, floorMaterial('marble'), 0, 0.54, 0);
    g.add(top);
    g.add(cyl(0.05, 0.06, 0.5, 10, METAL_BLACK(), 0, 0.27, 0));
    g.add(cyl(r * 0.5, r * 0.56, 0.03, 20, METAL_BLACK(), 0, 0.02, 0));
    g.position.set(x, 0, z);
    (parent || world).add(g);
    return g;
  }

  const ART_KINDS = [
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#efe7d6'); g.addColorStop(1, '#d9c9ad');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#b8874f'; ctx.beginPath(); ctx.arc(w * 0.62, h * 0.42, w * 0.24, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(60,50,40,.5)'; ctx.fillRect(w * 0.16, h * 0.66, w * 0.5, 3);
    },
    (ctx, w, h) => {
      ctx.fillStyle = '#f2eee4'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#2c3a33'; ctx.lineWidth = 5; ctx.beginPath();
      ctx.moveTo(w * 0.18, h * 0.78);
      ctx.bezierCurveTo(w * 0.2, h * 0.3, w * 0.78, h * 0.66, w * 0.82, h * 0.2);
      ctx.stroke();
      ctx.fillStyle = '#b8874f'; ctx.beginPath(); ctx.arc(w * 0.82, h * 0.2, 6, 0, 6.283); ctx.fill();
    },
    (ctx, w, h) => {
      ctx.fillStyle = '#12281f'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#d9b26a'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(w * 0.5, h * 0.62, w * 0.28, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      ctx.fillStyle = 'rgba(217,178,106,.35)'; ctx.fillRect(w * 0.2, h * 0.2, w * 0.6, 2);
    },
    (ctx, w, h) => {
      ctx.fillStyle = '#eae5d9'; ctx.fillRect(0, 0, w, h);
      const cols = ['#8a9a83', '#c2a06f', '#5d6b64', '#d8cdb8'];
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = cols[i];
        ctx.fillRect(w * 0.16 + (i % 2) * w * 0.36, h * 0.16 + ((i / 2) | 0) * h * 0.34, w * 0.3, h * 0.28);
      }
    }
  ];
  function artTexture(i) {
    return kitTex('art' + i, 256, ART_KINDS[i % ART_KINDS.length], 1, 1);
  }
  function artFrame(x, y, z, rot, idx, parent, w0, h0) {
    const w = w0 || 0.86, h = h0 || 1.1;
    const g = new THREE.Group();
    g.add(box(w + 0.06, h + 0.06, 0.05, METAL_BLACK(), 0, 0, 0));
    const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({
      map: artTexture(idx), roughness: 0.9, metalness: 0
    }));
    art.position.z = 0.032;
    g.add(art);
    g.position.set(x, y, z);
    if (rot) g.rotation.y = rot;
    (parent || world).add(g);
    return g;
  }

  function neonSign(text, color, x, y, z, rot, parent, w0) {
    const w = w0 || 2.4;
    const tex = canvasTex(512, 160, (ctx, cw, ch) => {
      ctx.clearRect(0, 0, cw, ch);
      ctx.font = '800 84px system-ui, -apple-system, "Malgun Gothic", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = '#' + ('000000' + color.toString(16)).slice(-6);
      ctx.shadowBlur = 34;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(text, cw / 2, ch / 2 + 4);
      ctx.fillText(text, cw / 2, ch / 2 + 4);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.3125), new THREE.MeshBasicMaterial({
      map: tex, transparent: true, depthWrite: false, fog: false
    }));
    m.position.set(x, y, z);
    if (rot) m.rotation.y = rot;
    (parent || world).add(m);
    return m;
  }

  /* ---------------- 존별 모던 인테리어 ---------------- */
  function modernRoom(def, g) {
    const st = ROOM_STYLE[def.id] || ROOM_STYLE.ceo;
    addFloorFinish(g, def, st);
    addBackWall(g, def, st);
    addPartitions(def, g, st);
    addSoffit(def, g, st);
    addDecor(def, g, st);
    zoneSignature(def, g, st);
  }

  /* ---------------- 존별 소품 배치 ---------------- */
  const DECOR = {
    ceo: {
      plants: [[-5.7, 4.3, 1.15, 'monstera'], [5.6, 1.2, 0.95, 'olive']],
      lamp: [-4.6, 2.4], chairs: [[-3.7, 2.9, 0.7], [-1.9, 4.4, -0.45]], table: [-2.8, 3.7, 0.4],
      art: [[-3.2, 0.66, -6.28, 0, 2], [3.4, 0.66, -6.28, 0, 0]]
    },
    control: {
      plants: [[5.4, 3.5, 1.0, 'snake'], [-5.5, 1.0, 0.9, 'olive']],
      lamp: [4.7, 4.4], art: [[-2.2, 0.66, -5.4, 0, 1]],
      chairs: [[-3.4, 3.6, 0.5], [-1.5, 4.4, -0.4]], table: [-2.5, 4.1, 0.38]
    },
    personal: {
      plants: [[-5.3, 4.4, 1.05, 'monstera'], [5.3, -2.6, 0.9, 'olive']],
      lamp: [-4.0, 3.4], chairs: [[-2.4, 4.2, 2.9]], table: [-1.3, 4.5, 0.34],
      art: [[3.2, 0.66, -5.2, 0, 0]]
    },
    sns: {
      plants: [[-5.5, 1.9, 1.0, 'monstera'], [4.9, 0.4, 0.8, 'snake']],
      lamp: [-4.4, 1.1], chairs: [[-2.2, 4.2, 0.5], [-0.4, 4.4, -0.3]], table: [-1.3, 3.7, 0.34], art: [[-3.0, 0.66, -5.3, 0, 3]]
    },
    lounge: {
      plants: [[-5.0, 4.4, 1.1, 'monstera'], [5.1, 4.4, 1.0, 'olive']],
      lamp: [4.9, 2.4], art: [[5.5, 0.7, -3.4, -Math.PI / 2, 1]]
    },
    school: {
      plants: [[-5.6, 0.6, 0.95, 'olive'], [5.4, 3.6, 0.85, 'snake']],
      lamp: [4.2, 4.7], art: [[-3.4, 2.35, -5.62, 0, 3]]
    },
    care: {
      plants: [[-5.6, 0.5, 1.0, 'monstera'], [5.3, 0.4, 0.85, 'snake']],
      lamp: [3.4, 3.9], art: [[-3.6, 0.66, -5.4, 0, 2]],
      chairs: [[-3.4, 3.5, 0.5], [-1.6, 4.3, -0.4]], table: [-2.5, 3.9, 0.38]
    },
    aihub: {
      plants: [[-5.5, 3.9, 0.9, 'snake'], [5.3, 1.6, 0.9, 'olive']],
      lamp: [5.1, 2.6], art: [[3.4, 0.66, -5.2, 0, 1]],
      chairs: [[-2.6, 3.8, 0.4], [-0.6, 4.4, -0.35]], table: [-1.6, 4.05, 0.36]
    },
    bid: {
      plants: [[-5.4, 2.0, 1.0, 'monstera'], [5.3, 1.8, 0.9, 'olive']],
      lamp: [-4.6, 4.4], art: [[4.2, 0.66, -5.4, 0, 0]]
    },
    quote: {
      plants: [[-5.4, 2.3, 1.0, 'olive'], [5.3, 2.3, 0.9, 'monstera']],
      lamp: [-3.9, 4.6], art: [[3.6, 0.66, -5.3, 0, 3]]
    },
    legal: {
      plants: [[-5.5, 4.5, 1.0, 'monstera'], [5.3, 1.5, 0.9, 'olive']],
      lamp: [4.3, 0.4], art: [[3.0, 2.2, -6.5, 0, 1], [3.85, 2.2, -6.5, 0, 3]],
      chairs: [[-2.2, 3.6, 0.45], [0.6, 4.2, -0.35]], table: [-0.9, 3.9, 0.36]
    },
    gongsa: {
      plants: [[-5.5, 1.6, 0.95, 'olive'], [5.3, 2.0, 0.9, 'snake']],
      lamp: [-3.5, 1.0], art: [[-2.2, 0.66, -5.4, 0, 2]]
    },
    bidroom: {
      plants: [[-5.5, 4.5, 1.0, 'snake'], [5.2, 0.7, 0.9, 'olive']],
      lamp: [-3.9, 0.7], art: [[3.4, 0.66, -5.3, 0, 1]]
    }
  };

  function addDecor(def, g, st) {
    const d = DECOR[def.id];
    if (!d) return;
    (d.plants || []).forEach(p => planter(p[0], p[1], p[2], p[3], g));
    if (d.lamp) floorLamp(d.lamp[0], d.lamp[1], g);
    if (d.table) roundTable(d.table[0], d.table[1], d.table[2], g);
    (d.chairs || []).forEach(c => armChair(c[0], c[1], c[2], g, c[3]));
    (d.art || []).forEach(a => artFrame(a[0], a[1], a[2], a[3], a[4], g));
  }

  /* ---------------- 존별 시그니처 인테리어 ---------------- */
  function zoneSignature(def, g, st) {
    const marble = floorMaterial('marble');
    const glassMat = kitMat('glass', {
      color: 0xd2ece2, transparent: true, opacity: 0.15, roughness: 0.07, metalness: 0.3,
      depthWrite: false, side: THREE.DoubleSide
    });

    if (def.id === 'ceo') {
      /* 대리석 이그제큐티브 데스크 */
      g.add(box(4.58, 0.06, 1.68, marble, 0.4, 1.115, 0.4));
      g.add(box(1.66, 0.06, 2.98, marble, -1.05, 1.115, 1.05));
      g.add(box(1.2, 0.014, 0.62, kitMat('deskLeather', { color: 0x2b2723, roughness: 0.96 }), 1.2, 1.16, 0.8));
      /* 골드 펜던트 3 — 슬림 트랙에 매달아 */
      g.add(box(12.9, 0.07, 0.1, METAL_BLACK(), 0, 3.34, 0.4));
      [-1.1, 0.4, 1.9].forEach(px => {
        g.add(box(0.014, 1.26, 0.014, BRASS(), px, 2.72, 0.4));
        const shade = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.24, 16, 1, true), BRASS());
        shade.position.set(px, 2.12, 0.4);
        shade.rotation.x = Math.PI;
        g.add(shade);
        g.add(sphere(0.075, ledMat(0xffdca8), px, 2.03, 0.4));
      });

    }

    if (def.id === 'control') {
      /* 관제 콘솔 언더글로우 + 상단 LED */
      g.add(box(6.0, 0.05, 0.06, ledMat(0x8fe0f2), 0, 0.24, -2.68));
      glowPlane(5.9, 0.55, 0x8fe0f2, 0.3, 0, 0.14, -2.66, 0, g);
      g.add(box(6.5, 0.05, 0.06, ledMat(0x8fe0f2), 0, 3.02, -5.24));
      /* 모니터월 하부 콘솔 데크 */
      g.add(box(6.4, 0.06, 0.5, kitMat('consoleDeck', { color: 0x22292b, roughness: 0.6, metalness: 0.35 }), 0, 1.35, -5.0));

    }

    if (def.id === 'personal') {
      /* 독서 코너 — 북셸프 프레임 */
      g.add(box(2.4, 0.06, 0.06, METAL_BLACK(), 3.3, 1.86, -5.4));
      g.add(box(0.06, 1.86, 0.06, METAL_BLACK(), 2.12, 0.93, -5.4));
      g.add(box(0.06, 1.86, 0.06, METAL_BLACK(), 4.48, 0.93, -5.4));
      /* 퍼팅 매트 라인 조명 */
      g.add(box(4.62, 0.02, 0.03, ledMat(0xa7e3a0), 0, 0.09, -0.72));
    }

    if (def.id === 'sns') {
      neonSign('REELS', 0xff9a8a, 0, 2.78, -5.7, 0, g, 1.9);
      /* 촬영용 소프트박스 2 */
      [[-3.4, 2.6], [3.0, 2.2]].forEach(([x, z]) => {
        g.add(cyl(0.04, 0.04, 1.6, 8, METAL_BLACK(), x, 0.8, z));
        const housing = box(0.8, 0.66, 0.2, kitMat('softboxBody', { color: 0x1b1e1c, roughness: 0.7 }), x, 1.62, z);
        housing.rotation.y = 0.4;
        g.add(housing);
        const sb = box(0.66, 0.52, 0.05, kitMat('softbox', {
          color: 0xfff4e2, emissive: 0xffe9c8, emissiveIntensity: 0.85, roughness: 0.6
        }), x + Math.sin(0.4) * 0.1, 1.62, z + Math.cos(0.4) * 0.1);
        sb.rotation.y = 0.4;
        g.add(sb);
      });
      /* 백드롭 스탠드 */
      g.add(box(0.06, 2.2, 0.06, METAL_BLACK(), 2.4, 1.1, -4.5));
      g.add(box(1.6, 0.05, 0.05, METAL_BLACK(), 3.2, 2.16, -4.5));
    }

    if (def.id === 'lounge') {
      /* 아치 니치 — 우드 슬랫 사이 따뜻한 간접광 */
      const stone = kitMat('archStone', { color: 0x8d8375, roughness: 0.95 });
      g.add(box(2.5, 2.3, 0.06, kitMat('nicheBack', { color: 0x5e5446, roughness: 0.95 }), 0, 1.15, -6.52));
      [-1.25, 1.25].forEach(x => g.add(box(0.3, 2.3, 0.26, stone, x, 1.15, -6.42)));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.15, 10, 28, Math.PI), stone);
      ring.position.set(0, 2.3, -6.42);
      g.add(ring);
      g.add(box(2.2, 0.04, 0.06, ledMat(0xffcf97), 0, 2.26, -6.45));
      glowPlane(2.3, 1.3, 0xffcf97, 0.3, 0, 1.5, -6.48, 0, g);
      g.add(cyl(0.17, 0.13, 0.42, 12, kitMat('vase', { color: 0xcdbfa6, roughness: 0.5 }), 0, 0.21, -6.28));
      g.add(planter(-0.45, -6.2, 0.55, 'snake', g));

      /* 카페 바 카운터 */
      g.add(box(0.95, 0.94, 4.2, kitMat('barBody', { color: 0x2a2b28, roughness: 0.7, metalness: 0.2 }), -5.55, 0.47, 2.1));
      g.add(box(1.06, 0.07, 4.32, marble, -5.55, 0.98, 2.1));
      g.add(box(0.95, 0.1, 4.2, kitMat('barKick', { color: 0x1a1c1a, roughness: 0.9 }), -5.55, 0.05, 2.1));
      g.add(box(0.05, 0.05, 4.0, ledMat(0xffcf97), -5.02, 0.9, 2.1));
      /* 머신·컵 */
      g.add(box(0.5, 0.42, 0.44, kitMat('barMachine', { color: 0x8d9391, metalness: 0.6, roughness: 0.35 }), -5.55, 1.22, 0.8));
      for (let i = 0; i < 4; i++) g.add(cyl(0.07, 0.05, 0.09, 10, kitMat('cup', 0xf6efe1), -5.55, 1.07, 2.6 + i * 0.42));
      /* 스툴 3 */
      [0.9, 2.1, 3.3].forEach(z => {
        g.add(cyl(0.2, 0.2, 0.07, 16, kitMat('stoolSeat', { color: 0x5a4a3a, roughness: 0.85 }), -4.55, 0.62, z));
        g.add(cyl(0.03, 0.03, 0.6, 8, METAL_BLACK(), -4.55, 0.31, z));
        g.add(cyl(0.16, 0.18, 0.03, 12, METAL_BLACK(), -4.55, 0.02, z));
      });
    }

    if (def.id === 'school') {
      /* 리니어 펜던트 2 — 천장 트랙에 매달아 */
      [[-1.3, 0.5], [1.3, 2.7]].forEach(([x, z]) => {
        g.add(box(12.9, 0.06, 0.09, METAL_BLACK(), 0, 3.34, z));
        g.add(box(0.012, 0.9, 0.012, METAL_BLACK(), x - 1.3, 2.89, z));
        g.add(box(0.012, 0.9, 0.012, METAL_BLACK(), x + 1.3, 2.89, z));
        g.add(box(2.7, 0.07, 0.13, kitMat('pendBar', { color: 0xf2ecdd, emissive: 0xfff0d0, emissiveIntensity: 0.7, roughness: 0.6 }), x, 2.44, z));
      });
      /* 강의 포디움 프레임 */
      g.add(box(1.04, 0.05, 0.74, kitMat('podiumTop', { color: 0x1f2422, roughness: 0.6 }), 4.2, 0.92, 1.4));
    }

    if (def.id === 'care') {
      /* 프로토타입 글라스 케이스 */
      const brass = BRASS();
      const glassItems = [
        [5.06, 0.02, 1.46, 0, 2.02, -3.4],
        [5.06, 0.72, 0.03, 0, 1.66, -4.12],
        [5.06, 0.72, 0.03, 0, 1.66, -2.68],
        [0.03, 0.72, 1.46, -2.52, 1.66, -3.4],
        [0.03, 0.72, 1.46, 2.52, 1.66, -3.4]
      ];
      mergedMesh(glassItems, glassMat, g);
      const frameItems = [
        [5.1, 0.05, 0.05, 0, 2.03, -4.13], [5.1, 0.05, 0.05, 0, 2.03, -2.67],
        [0.05, 0.05, 1.46, -2.53, 2.03, -3.4], [0.05, 0.05, 1.46, 2.53, 2.03, -3.4],
        [0.05, 0.7, 0.05, -2.53, 1.67, -4.12], [0.05, 0.7, 0.05, 2.53, 1.67, -4.12],
        [0.05, 0.7, 0.05, -2.53, 1.67, -2.68], [0.05, 0.7, 0.05, 2.53, 1.67, -2.68]
      ];
      mergedMesh(frameItems, brass, g);
      g.add(box(4.6, 0.03, 0.03, ledMat(0xc4ecc6), 0, 2.0, -4.14));
      neonSign('ButtonCare', 0xc4ecc6, -4.2, 2.86, -5.72, 0, g, 2.2);
    }

    if (def.id === 'aihub') {
      /* 서버랙 프런트 LED */
      const leds = [];
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 7; j++) leds.push([0.86, 0.02, 0.02, -4.2 + i * 1.4, 0.32 + j * 0.28, -4.44]);
      }
      mergedMesh(leds, ledMat(0x8fb7ff), g);
      neonSign('AUTOMATION', 0x8fb7ff, -3.5, 2.42, -5.72, 0, g, 2.0);
      /* 케이블 트레이 */
      g.add(box(3.0, 0.06, 0.22, kitMat('cableTray', { color: 0x2a343c, metalness: 0.5, roughness: 0.5 }), -3.5, 2.55, -5.2));
    }

    if (def.id === 'bid') {
      /* 컨퍼런스 테이블 마감 + 체어 */
      g.add(box(3.44, 0.05, 1.32, kitMat('stoneDark', { color: 0x33393a, roughness: 0.28, metalness: 0.25 }), 0, 1.1, 1.0));
      armChair(-1.9, 1.0, Math.PI / 2, g, 0x33302b);
      armChair(1.9, 1.0, -Math.PI / 2, g, 0x33302b);
      armChair(0, 2.5, Math.PI, g, 0x33302b);
      /* 캐비닛 브라스 손잡이 */
      const handles = [];
      for (let i = 0; i < 3; i++) handles.push([0.34, 0.035, 0.035, 4.6, 0.72 + i * 0.45, -3.1]);
      mergedMesh(handles, BRASS(), g);

    }

    if (def.id === 'quote') {
      /* 대리석 상판 + 방문객 체어 + 샘플 보드 */
      g.add(box(3.84, 0.05, 1.42, marble, 0, 1.09, 1.2));
      g.add(box(1.1, 0.05, 0.05, METAL_BLACK(), -1.5, 1.4, 0.55));
      armChair(-2.4, 2.9, 0.35, g, 0x4a4038);
      armChair(2.4, 2.9, -0.35, g, 0x4a4038);
      g.add(box(2.6, 0.06, 0.5, marble, 4.4, 0.86, -3.2));
      g.add(box(0.08, 0.86, 0.42, METAL_BLACK(), 3.3, 0.43, -3.2));
      g.add(box(0.08, 0.86, 0.42, METAL_BLACK(), 5.5, 0.43, -3.2));
      /* 견적 샘플 보드 (경사 거치) */
      const smp = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.0), new THREE.MeshStandardMaterial({
        map: kitTex('quoteSample', 256, (ctx, w, h) => {
          ctx.fillStyle = '#f4f1e8'; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#1E293B'; ctx.font = '700 26px system-ui, sans-serif';
          ctx.fillText('SAMPLE', 18, 34);
          ctx.fillStyle = '#F26B21'; ctx.fillRect(16, 44, 120, 4);
          ctx.strokeStyle = '#c9c2b4'; ctx.lineWidth = 2;
          for (let i = 0; i < 6; i++) { ctx.strokeRect(18, 64 + i * 26, w - 40, 18); }
        }, 1, 1), roughness: 0.9
      }));
      smp.position.set(-4.2, 0.72, -5.0);
      smp.rotation.set(-0.18, 0.3, 0);
      g.add(smp);
    }

    if (def.id === 'legal') {
      /* 브라스 인장 케이스 + 서류 월 */
      g.add(box(0.74, 0.04, 0.74, BRASS(), 2.95, 0.97, 0.9));
      g.add(box(0.9, 0.04, 0.24, BRASS(), -4.15, 0.6, -2.78));
      neonSign('LEGAL', 0xffdca8, -3.5, 2.86, -5.72, 0, g, 1.6);
    }

    if (def.id === 'gongsa') {
      /* 제도 테이블 — 경사 상판 */
      const dt = new THREE.Group();
      dt.add(box(2.0, 0.06, 1.1, kitMat('draftTop', { color: 0x9a7c5c, roughness: 0.72 }), 0, 0.94, 0));
      dt.children[0].rotation.x = -0.22;
      mergedMesh([
        [0.07, 0.9, 0.07, -0.85, 0.45, -0.45], [0.07, 0.9, 0.07, 0.85, 0.45, -0.45],
        [0.07, 0.78, 0.07, -0.85, 0.39, 0.45], [0.07, 0.78, 0.07, 0.85, 0.39, 0.45],
        [1.74, 0.06, 0.06, 0, 0.28, -0.45]
      ], METAL_BLACK(), dt);
      dt.position.set(2.2, 0, 4.1);
      dt.rotation.y = -0.35;
      g.add(dt);


    }

    if (def.id === 'bidroom') {
      /* 투찰 데스크 체어 + 레드 코브 */
      armChair(0, 2.4, Math.PI, g, 0x3a2c2a);
      armChair(-2.6, 0.9, Math.PI / 2.2, g, 0x3a2c2a);
      armChair(2.6, 0.9, -Math.PI / 2.2, g, 0x3a2c2a);
      g.add(box(4.36, 0.04, 0.05, ledMat(0xff9186), 0, 0.3, 1.9));
      neonSign('BID', 0xff9186, -3.3, 2.86, -5.72, 0, g, 1.3);
    }
  }


  /* ---------------------------------------------------------------- 존별 인테리어 */
  function furnish(def, g) {
    const accent = def.accent;

    if (def.id === 'ceo') {
      backdrop(g, def, 6.6, 2.7);
      const sign = box(4.6, 0.8, 0.05, new THREE.MeshStandardMaterial({
        map: canvasTex(1024, 180, (ctx, w, h) => {
          ctx.fillStyle = '#f2ede2'; ctx.fillRect(0, 0, w, h);
          ctx.font = '600 78px system-ui, -apple-system, "Malgun Gothic", sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = '#22282a';
          ctx.fillText('WELLCOP LAB', w / 2, h / 2 + 4);
          ctx.fillStyle = '#b08b52';
          ctx.fillRect(w / 2 - 150, h - 34, 300, 4);
        }),
        emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.18, transparent: false
      }), 0, 2.42, -5.78);
      g.add(sign);
      const warm = new THREE.PointLight(0xffb877, 0.9, 16, 2);
      warm.position.set(2.6, 2.2, 2.4);
      g.add(warm);
      const neon = new THREE.PointLight(0xffcf8a, 0.8, 10, 2);
      neon.position.set(0, 3.0, -4.6);
      g.add(neon);

      deskL(g, 0.4, 0.4, 0);
      desktop(-1.0, 1.72, -0.35, g, 'WELLCOP LAB · 대표실', 0, 0.72);
      desktop(0.4, 1.72, -0.35, g, '현황판 · 오늘', 0, 0.72);
      desktop(1.8, 1.72, -0.35, g, '3D 미니월드', -0.2, 0.72);
      laptop(-1.2, 1.1, 1.0, g, 0.25, 1);
      laptop(1.6, 1.1, 1.2, g, -0.2, 1);
      chair(0.3, 1.9, g, Math.PI);
      /* 나무 액자 */
      [[-2.2, 2.2], [-2.2, 1.6]].forEach(([x, y], i) => {
        const frame = box(0.7, 0.9, 0.06, mat('frame', 0x5a4227), x, y, -5.72);
        const pic = box(0.56, 0.74, 0.02, mat('pic' + i, i ? 0x2c3a33 : 0x3a3126), x, y, -5.68);
        g.add(frame, pic);
      });
      /* 벽시계 */
      const clockG = new THREE.Group();
      clockG.add(new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.06, 8, 24), mat('clock', 0xd9b26a, { metalness: 0.6, roughness: 0.3 })));
      const face = cyl(0.3, 0.3, 0.03, 24, mat('clockFace', 0xf6efe1), 0, 0, 0);
      face.rotation.x = Math.PI / 2;
      clockG.add(face);
      const now = new Date();
      const hh = (now.getHours() % 12) / 12 * Math.PI * 2;
      const mm = now.getMinutes() / 60 * Math.PI * 2;
      const hand1 = box(0.04, 0.18, 0.02, mat('hand', 0x22201c), 0, 0.09, 0.03);
      const hand2 = box(0.03, 0.26, 0.02, mat('hand', 0x22201c), 0, 0.13, 0.04);
      hand1.rotation.z = -hh; hand2.rotation.z = -mm;
      const hg = new THREE.Group(); hg.add(hand1, hand2);
      hg.position.set(0, 0, 0.02);
      clockG.add(hg);
      clockG.position.set(2.6, 2.7, -5.7);
      g.add(clockG);
      /* 블라인드 창 */
      const winTex = canvasTex(256, 256, (ctx, w, h) => {
        const grd = ctx.createLinearGradient(0, 0, 0, h);
        grd.addColorStop(0, '#152229'); grd.addColorStop(0.55, '#182b2e'); grd.addColorStop(1, '#241f1a');
        ctx.fillStyle = grd; ctx.fillRect(0, 0, w, h);
        /* 도시 불빛 — 창밖 야경 */
        for (let i = 0; i < 260; i++) {
          ctx.fillStyle = 'rgba(255,214,150,' + (0.08 + Math.random() * 0.3) + ')';
          ctx.fillRect(Math.random() * w, h * 0.42 + Math.random() * h * 0.56, 1.6, 1.6);
        }
        for (let i = 0; i < 12; i++) {
          ctx.fillStyle = 'rgba(255,226,176,.10)';
          ctx.fillRect(Math.random() * w, h * 0.5 + Math.random() * h * 0.4, 22 + Math.random() * 40, 10 + Math.random() * 26);
        }
        ctx.strokeStyle = 'rgba(20,26,26,.9)'; ctx.lineWidth = 5;
        ctx.strokeRect(2, 2, w - 4, h - 4);
        ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke();
      });
      const win = box(3.0, 2.2, 0.08, new THREE.MeshStandardMaterial({
        map: winTex, emissive: new THREE.Color(0x2a5a6a), emissiveIntensity: 0.55, roughness: 0.5
      }), -4.2, 1.62, -1.6);
      win.rotation.y = Math.PI / 2;
      g.add(win);
      /* 창을 품은 벽 패널 */
      g.add(box(0.26, 3.2, 5.0, mat('wall', 0x102c25, { roughness: 0.95 }), -4.45, 1.6, -1.6));
      g.add(box(0.34, 0.12, 4.6, mat('winTrim', 0x2a3d35), -4.4, 3.16, -1.6));
      g.add(box(0.34, 0.12, 4.6, mat('winTrim', 0x2a3d35), -4.4, 0.1, -1.6));
      g.add(box(0.1, 2.35, 3.1, mat('winFrame', 0x1b2a26), -4.24, 1.62, -1.6));
      const rugMat = mat('rug', 0x7c7a6b, { roughness: 1 });
      const rug = box(4.4, 0.04, 3.2, rugMat, 0.2, 0.03, 2.0);
      g.add(rug);
      plant(4.6, 3.0, g, 1.1);
      /* 서재 책장과 방문객 의자 */
      g.add(box(2.2, 2.0, 0.45, mat('shelf', 0x3a2a1e), -3.4, 1.0, -5.3));
      for (let i = 0; i < 3; i++) {
        g.add(box(2.0, 0.05, 0.47, mat('shelf2', 0x2a1f16), -3.4, 0.55 + i * 0.55, -5.3));
        for (let j = 0; j < 4; j++) {
          g.add(box(0.13, 0.3, 0.3, mat('book' + ((i + j) % 4), [0x7c4b3a, 0x3f5d4a, 0x8d7642, 0x5a4a6b][(i + j) % 4]), -4.1 + j * 0.3, 0.72 + i * 0.55, -5.3));
        }
      }
      chair(2.6, 2.7, g, Math.PI + 0.2);
      chair(4.0, 2.9, g, Math.PI - 0.2);
      tree(4.7, -3.4, 0.9, g);
      gift(3.6, -4.3, 1, 0xa8232f, g);
      gift(4.9, -4.6, 0.8, 0x1d6b47, g);
      garland(g, 6.4, 3.4, -5.7);
      wreath(-1.5, 1.35, -5.7, g, 0.8);
      addInteractive(g, def, 0.2, 2.2, 2.2, '대표실 · 오늘 할 일');
    }

    if (def.id === 'control') {
      backdrop(g, def, 6.6, 2.8);
      monitorWall(g, 4, 2, accent, '현장 관제');
      const console1 = box(6.0, 0.8, 1.2, mat('console', 0x1a2a2c, { metalness: 0.3 }), 0, 0.62, -3.3);
      g.add(console1);
      for (let i = 0; i < 4; i++) {
        g.add(box(0.9, 0.05, 0.5, mat('consoleTop', 0x24383a), -1.8 + i * 1.2, 1.04, -3.3));
        g.add(laptop(-1.8 + i * 1.2, 1.07, -3.15, g, 0, 0.55));
      }
      chair(-1.2, -2.1, g, Math.PI);
      chair(1.2, -2.1, g, Math.PI);
      /* CCTV 카메라 */
      const cam1 = new THREE.Group();
      cam1.add(cyl(0.12, 0.16, 0.5, 10, mat('cctv', 0xdfe3e2, { metalness: 0.4 }), 0, 0, 0).rotateX(Math.PI / 2));
      cam1.position.set(-4.4, 3.2, -4.4);
      cam1.rotation.y = 0.6;
      g.add(cam1);
      g.add(box(3.6, 0.9, 0.08, mat('whiteboard', 0xd9e3e0), 4.3, 2.0, -5.72));
      const chart = box(3.2, 0.7, 0.02, new THREE.MeshStandardMaterial({
        map: canvasTex(512, 140, (ctx, w, h) => {
          ctx.fillStyle = '#0b1f22'; ctx.fillRect(0, 0, w, h);
          ctx.font = '600 34px system-ui, sans-serif'; ctx.fillStyle = '#7ee0b8';
          ctx.fillText('금일 관제 9존 · 이상 0', 24, 62);
          ctx.fillStyle = 'rgba(246,239,225,.5)'; ctx.font = '22px system-ui, sans-serif';
          ctx.fillText('02:14 점검 완료', 24, 108);
        }), emissive: new THREE.Color(0x2f9e7e), emissiveIntensity: 0.4
      }), 4.3, 2.0, -5.66);
      g.add(chart);
      tree(-4.8, 3.8, 0.7, g);
      garland(g, 6.2, 3.5, -5.7);
      addInteractive(g, def, -3.2, 2.0, 3.2, '관제실 · 현장 상태');
    }

    if (def.id === 'personal') {
      backdrop(g, def, 5.0, 2.2);
      const mat1 = box(4.6, 0.07, 2.6, mat('puttMat', 0x1f6b45, { roughness: 1 }), 0, 0.05, 0.6);
      g.add(mat1);
      const hole = cyl(0.24, 0.24, 0.02, 20, mat('hole', 0x03100b), 0.8, 0.07, 0.2);
      g.add(hole);
      g.add(box(0.02, 0.9, 0.02, mat('flagPole', 0xd9b26a), 0.8, 0.5, 0.2));
      const flag = box(0.36, 0.22, 0.02, mat('flag', 0xa8232f), 1.0, 0.86, 0.2);
      g.add(flag);
      g.add(box(0.9, 0.4, 0.9, mat('sofa', 0x3b4a3c, { roughness: 0.95 }), -3.4, 0.2, -2.2));
      g.add(box(0.9, 0.7, 0.2, mat('sofa', 0x3b4a3c), -3.4, 0.55, -2.62));
      g.add(cyl(0.3, 0.26, 0.42, 12, mat('sideTable', 0x4a3a28), -2.2, 0.21, -2.4));
      g.add(cyl(0.09, 0.07, 0.12, 12, mat('cup', 0xf6efe1), -2.2, 0.48, -2.4));
      /* 묵상 책장 */
      g.add(box(2.4, 1.8, 0.4, mat('shelf', 0x3a2a1e), 3.3, 0.9, -5.4));
      for (let i = 0; i < 4; i++) {
        g.add(box(2.2, 0.05, 0.42, mat('shelf2', 0x2a1f16), 3.3, 0.35 + i * 0.4, -5.4));
        for (let j = 0; j < 5; j++) {
          g.add(box(0.14, 0.26, 0.26, mat('book' + ((i + j) % 4), [0x7c4b3a, 0x3f5d4a, 0x8d7642, 0x5a4a6b][(i + j) % 4]), 2.6 + j * 0.26, 0.53 + i * 0.4, -5.4));
        }
      }
      tree(-4.6, -3.6, 0.75, g);
      gift(-3.9, -4.4, 0.9, 0x1d6b47, g);
      wreath(0, 2.2, -4.9, g, 0.6);
      garland(g, 4.8, 2.9, -5.6);
      addInteractive(g, def, 0.2, 0.8, 2.4, '개인공간 · 오늘의 한 줄');
    }

    if (def.id === 'sns') {
      backdrop(g, def, 5.6, 2.4);
      const backMat = box(4.2, 2.2, 0.1, mat('snsBackdrop', 0x7a3c34, { roughness: 0.9 }), 0, 1.1, -4.4);
      g.add(backMat);
      [0].forEach(() => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.09, 10, 32), emissive(0xfff3dc, 1.4));
        ring.position.set(-1.6, 2.1, -3.2);
        g.add(ring);
        g.add(box(0.05, 1.7, 0.05, mat('stand', 0x22262a), -1.6, 1.05, -3.2));
        g.add(cyl(0.3, 0.34, 0.05, 12, mat('stand', 0x22262a), -1.6, 0.2, -3.2));
      });
      /* 카메라 */
      g.add(box(0.5, 0.34, 0.3, mat('camBody', 0x161c1c, { metalness: 0.4 }), 0.9, 1.7, -3.3));
      g.add(cyl(0.14, 0.18, 0.3, 12, mat('lens', 0x0d1212, { metalness: 0.6, roughness: 0.2 }), 0.9, 1.7, -3.02).rotateX(Math.PI / 2));
      g.add(box(0.06, 1.5, 0.06, mat('tripod', 0x2b2f33), 0.9, 0.78, -3.3));
      /* 트렌드 보드 */
      const boardTex = canvasTex(512, 320, (ctx, w, h) => {
        ctx.fillStyle = '#f6efe1'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#a8232f'; ctx.fillRect(0, 0, w, 30);
        ctx.fillStyle = '#2a2a2a'; ctx.font = '600 30px system-ui, sans-serif';
        ctx.fillText('TREND BOARD', 22, 68);
        ctx.font = '22px system-ui, sans-serif'; ctx.fillStyle = '#3a3a3a';
        ['① 겨울 아침 루틴', '② 연말 정리', '③ 주말 골프', '④ 12월 홈카페'].forEach((t, i) => ctx.fillText(t, 26, 110 + i * 38));
        ctx.fillStyle = '#d9b26a'; ctx.fillRect(22, 262, 210, 34);
        ctx.fillStyle = '#fff'; ctx.font = '600 22px system-ui, sans-serif';
        ctx.fillText('20:15 준비', 40, 286);
      });
      const board = box(2.4, 1.5, 0.06, new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.9 }), 3.6, 1.9, -4.2);
      board.rotation.y = -0.35;
      board.userData.interactive = true; board.userData.hud = true;
      g.add(board);
      g.add(box(0.9, 0.9, 0.9, mat('cube', 0x2c2622), 2.6, 0.45, 1.4));
      tree(4.8, 3.8, 0.65, g);
      gift(-4.4, 3.9, 0.85, 0xa8232f, g);
      garland(g, 5.4, 3.1, -5.7);
      addInteractive(g, def, 0.4, 1.6, 2.4, 'SNS 스튜디오 · 트렌드');
    }

    if (def.id === 'lounge') {
      /* 원탁 */
      const table = cyl(2.7, 2.7, 0.18, 40, mat('table', 0x4a3524, { roughness: 0.6 }), 0, 1.02, 0);
      g.add(table);
      g.add(cyl(0.35, 0.5, 1.0, 14, mat('tableLeg', 0x2c2015), 0, 0.5, 0));
      g.add(cyl(1.1, 1.3, 0.08, 24, mat('tableLeg', 0x2c2015), 0, 0.06, 0));
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        chair(Math.cos(a) * 3.6, Math.sin(a) * 3.6, g, -a + Math.PI / 2);
      }
      /* 티팟·컵 */
      g.add(cyl(0.24, 0.3, 0.32, 14, mat('teapot', 0xf3ead6), 0, 1.27, 0));
      g.add(cyl(0.05, 0.05, 0.3, 8, mat('teapot', 0xf3ead6), 0.32, 1.3, 0));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.add(cyl(0.1, 0.08, 0.11, 10, mat('cup', 0xf6efe1), Math.cos(a) * 1.6, 1.17, Math.sin(a) * 1.6));
      }
      /* 샹들리에 */
      const chand = new THREE.Group();
      chand.add(cyl(0.05, 0.05, 1.6, 6, mat('rod', 0x6b5a45), 0, 0.8, 0));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 8, 28), mat('chand', 0xd9b26a, { metalness: 0.7, roughness: 0.3 }));
      ring.rotation.x = Math.PI / 2;
      chand.add(ring);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        chand.add(sphere(0.08, emissive(0xffe3ae, 1.6), Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9));
      }
      chand.position.set(0, 3.2, 0);
      g.add(chand);
      plant(-5.0, -5.0, g, 1.2);
      plant(5.0, -5.0, g, 1.2);
      tree(5.0, 5.0, 0.9, g);
      gift(-4.6, 4.6, 1, 0xa8232f, g);
      gift(4.2, 4.3, 0.8, 0x8d7642, g);
      addInteractive(g, def, 0, 1.3, 0.4, '티타임 라운지 · 회의');
    }

    if (def.id === 'school') {
      backdrop(g, def, 6.6, 2.6);
      g.add(box(4.6, 2.0, 0.08, mat('whiteboard', 0xe8eee9), 0, 1.55, -5.6));
      const wb = new THREE.MeshStandardMaterial({
        map: canvasTex(512, 220, (ctx, w, h) => {
          ctx.fillStyle = '#eef2ee'; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#2b3a44'; ctx.font = '600 30px system-ui, sans-serif';
          ctx.fillText('창업 · AI 자동화', 24, 52);
          ctx.font = '22px system-ui, sans-serif'; ctx.fillStyle = '#4a5a64';
          ctx.fillText('① 문제 정의', 30, 100);
          ctx.fillText('② 작은 실행', 30, 136);
          ctx.fillText('③ 측정·반복', 30, 172);
          ctx.strokeStyle = '#a8232f'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(300, 60); ctx.lineTo(470, 60); ctx.stroke();
        }), roughness: 0.9
      });
      g.add(box(4.4, 1.8, 0.02, wb, 0, 1.55, -5.55));
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 3; c++) {
          const dx = -2.6 + c * 2.6, dz = -0.4 + r * 2.2;
          g.add(box(1.6, 0.1, 0.8, mat('desk2', 0x5d4830), dx, 0.8, dz));
          g.add(box(0.1, 0.8, 0.1, mat('desk2', 0x4a3a28), dx - 0.7, 0.4, dz));
          g.add(box(0.1, 0.8, 0.1, mat('desk2', 0x4a3a28), dx + 0.7, 0.4, dz));
          g.add(box(0.5, 0.06, 0.5, mat('chairSeat', 0x4c4a41), dx, 0.45, dz + 0.85));
          g.add(box(0.46, 0.36, 0.05, mat('chairBack', 0x3a3831), dx, 0.62, dz + 1.1));
          mergedMesh([
            [0.04, 0.45, 0.04, dx - 0.2, 0.22, dz + 0.66], [0.04, 0.45, 0.04, dx + 0.2, 0.22, dz + 0.66],
            [0.04, 0.45, 0.04, dx - 0.2, 0.22, dz + 1.04], [0.04, 0.45, 0.04, dx + 0.2, 0.22, dz + 1.04]
          ], METAL_BLACK(), g);
        }
      }
      g.add(box(1.0, 0.9, 0.7, mat('podium', 0x3a2a1e), 4.2, 0.45, 1.4));
      g.add(box(2.2, 0.7, 0.08, mat('poster', 0xf6efe1), 3.6, 2.4, -5.6));
      tree(-4.8, 3.8, 0.7, g);
      garland(g, 6.2, 3.4, -5.7);
      addInteractive(g, def, 0, 1.5, -4.0, '동명대 창업방 · 강의');
    }

    if (def.id === 'care') {
      backdrop(g, def, 6.0, 2.6);
      g.add(box(5.0, 1.0, 1.4, mat('bench', 0x2c3a32, { metalness: 0.2 }), 0, 0.75, -3.4));
      /* 프로토타입 */
      for (let i = 0; i < 4; i++) {
        const b = box(0.34, 0.34, 0.14, mat('proto', 0xe8e2d6, { roughness: 0.5 }), -1.8 + i * 1.2, 1.42, -3.4);
        g.add(b);
        g.add(sphere(0.05, emissive(i % 2 ? 0x7ee0b8 : 0xa8232f, 1.5), -1.8 + i * 1.2, 1.42, -3.32));
      }
      /* 단추형 GPS 확대 모형 */
      const button = cyl(0.42, 0.42, 0.14, 24, mat('buttonBody', 0xf2ece0, { roughness: 0.4 }), 2.6, 1.55, -3.2);
      button.rotation.x = Math.PI / 2;
      g.add(button);
      g.add(cyl(0.16, 0.16, 0.05, 16, emissive(0x7ee0b8, 1.4), 2.6, 1.55, -3.12).rotateX(Math.PI / 2));
      const posterTex = canvasTex(420, 300, (ctx, w, h) => {
        ctx.fillStyle = '#0d2a20'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#a7e3a0'; ctx.font = '600 30px system-ui, sans-serif';
        ctx.fillText('ButtonCare', 24, 52);
        ctx.fillStyle = '#f6efe1'; ctx.font = '20px system-ui, sans-serif';
        ['단추형 4G GPS', '지오펜싱 · 낙상 감지', '보호자 알림', 'KC 인증 검토'].forEach((t, i) => ctx.fillText('· ' + t, 26, 100 + i * 36));
        ctx.strokeStyle = '#d9b26a'; ctx.lineWidth = 3; ctx.strokeRect(14, 14, w - 28, h - 28);
      });
      const poster = box(2.2, 1.6, 0.05, new THREE.MeshStandardMaterial({ map: posterTex, emissive: new THREE.Color(0x1d4a38), emissiveIntensity: 0.4 }), -3.9, 2.2, -5.5);
      poster.userData.interactive = true; poster.userData.hud = true;
      g.add(poster);
      g.add(box(1.2, 0.5, 0.8, mat('crate', 0x3a4a3a), 4.4, 0.25, 2.6));
      tree(-4.6, 3.8, 0.65, g);
      wreath(3.9, 2.6, -5.55, g, 0.55);
      addInteractive(g, def, 0, 1.2, -1.4, '케어테크 R&D · 프로토타입');
    }

    if (def.id === 'aihub') {
      backdrop(g, def, 6.6, 2.6);
      /* 서버랙 */
      for (let i = 0; i < 2; i++) {
        const rack = box(1.1, 2.3, 0.9, mat('rack', 0x1a2530, { metalness: 0.4 }), -4.2 + i * 1.4, 1.15, -4.9);
        g.add(rack);
        for (let j = 0; j < 7; j++) {
          g.add(box(0.9, 0.06, 0.04, mat('rackLine', 0x25323c), -4.2 + i * 1.4, 0.35 + j * 0.28, -4.44));
          if (j % 2 === 0) g.add(sphere(0.035, emissive(0x7ee0b8, 1.6), -3.85 + i * 1.4, 0.35 + j * 0.28, -4.42));
        }
      }
      /* 큰 화면 */
      const big = box(3.4, 1.9, 0.1, new THREE.MeshStandardMaterial({
        map: canvasTex(640, 360, (ctx, w, h) => {
          ctx.fillStyle = '#061a15'; ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = 'rgba(143,183,255,.6)'; ctx.lineWidth = 2;
          const nodes = [[90, 90], [250, 60], [250, 180], [430, 90], [430, 240], [560, 160]];
          nodes.forEach(([x, y], i) => {
            ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2);
            ctx.fillStyle = i % 2 ? '#d9b26a' : '#7ee0b8'; ctx.fill();
            if (i > 0) {
              const p = nodes[Math.max(0, i - 2)];
              ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(x, y); ctx.stroke();
            }
          });
          ctx.fillStyle = '#f6efe1'; ctx.font = '600 26px system-ui, sans-serif';
          ctx.fillText('AUTOMATION PIPELINE', 24, 330);
        }), emissive: new THREE.Color(0x2f5a8a), emissiveIntensity: 0.6
      }), 0.9, 2.1, -5.6);
      big.userData.interactive = true; big.userData.hud = true;
      g.add(big);
      /* 보관함 */
      for (let i = 0; i < 3; i++) {
        g.add(box(1.3, 0.5, 0.9, mat('archive', 0x2b3a44), 3.6, 0.25 + i * 0.52, -4.6));
        g.add(box(1.0, 0.06, 0.9, mat('archiveLabel', 0xd9b26a), 3.6, 0.42 + i * 0.52, -4.6));
      }
      /* 파이프라인 조형물 */
      for (let i = 0; i < 4; i++) {
        g.add(cyl(0.35, 0.35, 0.12, 16, emissive(i % 2 ? 0x8fb7ff : 0x7ee0b8, 1.2), -2.4 + i * 1.5, 0.4, 2.4));
        if (i < 3) g.add(box(1.2, 0.08, 0.08, mat('pipe', 0x3a4a5a), -1.65 + i * 1.5, 0.4, 2.4));
      }
      tree(4.8, 3.9, 0.7, g);
      gift(-4.4, 4.0, 0.9, 0x8fb7ff, g);
      garland(g, 6.2, 3.3, -5.7);
      addInteractive(g, def, 0.9, 1.6, -4.0, 'AI 자동화 허브 · 파이프라인');
    }

    if (def.id === 'bid') {
      backdrop(g, def, 6.4, 2.7);
      const chartTex = canvasTex(512, 300, (ctx, w, h) => {
        ctx.fillStyle = '#0f1a17'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#d9b26a'; ctx.font = '600 28px system-ui, sans-serif';
        ctx.fillText('수주 · 입찰 현황', 22, 42);
        const vals = [0.35, 0.5, 0.28, 0.62, 0.44, 0.7, 0.58];
        vals.forEach((v, i) => {
          ctx.fillStyle = i === 5 ? '#d9b26a' : 'rgba(126,224,184,.55)';
          ctx.fillRect(36 + i * 62, h - 40 - v * 180, 34, v * 180);
        });
        ctx.strokeStyle = 'rgba(246,239,225,.25)'; ctx.beginPath(); ctx.moveTo(24, h - 40); ctx.lineTo(w - 24, h - 40); ctx.stroke();
      });
      const board = box(4.4, 2.0, 0.08, new THREE.MeshStandardMaterial({ map: chartTex, emissive: new THREE.Color(0x1d3a2a), emissiveIntensity: 0.35 }), 0, 2.0, -5.6);
      board.userData.interactive = true; board.userData.hud = true;
      g.add(board);
      g.add(box(3.4, 0.16, 1.3, mat('bidDesk', 0x3a2a1e), 0, 1.0, 1.0));
      g.add(box(0.12, 1.0, 0.12, mat('bidDesk', 0x3a2a1e), -1.6, 0.5, 1.0));
      g.add(box(0.12, 1.0, 0.12, mat('bidDesk', 0x3a2a1e), 1.6, 0.5, 1.0));
      for (let i = 0; i < 3; i++) g.add(box(0.5, 0.05, 0.7, mat('paper', 0xf1ece1), -0.9 + i * 0.9, 1.11, 1.0));
      for (let i = 0; i < 3; i++) {
        g.add(box(0.9, 1.4, 0.5, mat('cabinet', 0x25322c), 4.6, 0.7 + i * 0.45, -3.4));
        g.add(box(0.04, 0.1, 0.04, mat('handle', 0xd9b26a), 4.6, 0.7 + i * 0.45, -3.13));
      }
      chair(0, 2.2, g, 0);
      plant(-4.8, 3.6, g, 1);
      tree(4.6, 3.8, 0.65, g);
      gift(3.9, 4.4, 0.85, 0x8d7642, g);
      garland(g, 6.0, 3.3, -5.7);
      addInteractive(g, def, 0, 1.6, -3.6, '입찰·경영 전략실 · 결과');
    }

    if (def.id === 'quote') {
      backdrop(g, def, 6.6, 2.7);
      /* 견적서·평면도 게시판 */
      const sheetTex = canvasTex(760, 520, (ctx, w, h) => {
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#1E293B'; ctx.font = '700 28px system-ui, sans-serif';
        ctx.fillText('견 적 서', 30, 52);
        ctx.fillStyle = '#F26B21'; ctx.fillRect(24, 68, 430, 5);
        ctx.fillStyle = '#333'; ctx.font = '18px system-ui, sans-serif';
        ctx.fillText('(주) 웰캅  ·  방역소독 용역', 30, 104);
        const rows = [['정기 방역소독', '280,000'], ['쥐트랩·포충기', '68,000'], ['바퀴 트랩', '56,000']];
        rows.forEach((r, i) => {
          ctx.fillStyle = '#666'; ctx.font = '16px system-ui, sans-serif';
          ctx.fillText(r[0], 34, 150 + i * 34);
          ctx.textAlign = 'right'; ctx.fillText(r[1], 300, 150 + i * 34); ctx.textAlign = 'left';
        });
        /* 미니 평면도 */
        ctx.strokeStyle = '#bbb'; ctx.lineWidth = 2; ctx.strokeRect(332, 96, 396, 280);
        ctx.strokeStyle = '#ddd'; ctx.strokeRect(356, 120, 150, 110);
        ctx.strokeRect(520, 120, 180, 90);
        ctx.strokeRect(356, 250, 340, 100);
        [['#C92924', 344, 138], ['#1C5CAD', 420, 210], ['#ED9E0D', 600, 168], ['#1A8C4D', 540, 292], ['#1A8C4D', 640, 300]].forEach(([c, x, y]) => {
          ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        });
        ctx.fillStyle = '#999'; ctx.font = '15px system-ui, sans-serif';
        ctx.fillText('설치 평면도  1:200', 356, 424);
        ctx.strokeStyle = '#d9b26a'; ctx.lineWidth = 3; ctx.strokeRect(10, 10, w - 20, h - 20);
      });
      const board = box(4.8, 3.3, 0.1, new THREE.MeshStandardMaterial({
        map: sheetTex, emissive: new THREE.Color(0x2a2a22), emissiveIntensity: 0.3
      }), 0, 2.1, -5.6);
      board.userData.interactive = true; board.userData.hud = true;
      g.add(board);
      /* 견적 책상 + 서류 · 도장 */
      g.add(box(3.8, 0.16, 1.4, mat('qDesk', 0x3a2e22), 0, 1.0, 1.2));
      [[-1.7, 0.6], [1.7, 0.6], [-1.7, 2.0], [1.7, 2.0]].forEach(([x, z]) => {
        g.add(box(0.1, 1.0, 0.1, mat('qDeskLeg', 0x2f251b), x, 0.5, z));
      });
      for (let i = 0; i < 3; i++) g.add(box(0.52, 0.03, 0.74, mat('qPaper', 0xf6f2e8), -0.8 + i * 0.7, 1.09, 1.2));
      g.add(box(0.42, 0.12, 0.42, mat('qInk', 0xa8232f), 1.1, 1.14, 1.35));
      g.add(cyl(0.09, 0.09, 0.16, 12, mat('qStamp', 0xd9b26a, { metalness: 0.6, roughness: 0.3 }), 0.35, 1.16, 1.0));
      chair(0, 2.3, g, Math.PI);
      plant(-4.6, 3.4, g, 1);
      tree(4.6, 3.8, 0.62, g);
      gift(3.9, 4.4, 0.8, 0xd9b26a, g);
      garland(g, 6.2, 3.3, -5.7);
      addInteractive(g, def, 0, 1.7, -3.8, '웰캅견적실 · 공식 견적서');
    }

    /* ---------------------------------------------------------------- ⚖️ 법인 갱신 관리실 */
    if (def.id === 'legal') {
      backdrop(g, def, 6.9, 2.8);
      const renewTex = canvasTex(860, 520, (ctx, w, h) => {
        ctx.fillStyle = '#0d1f19'; ctx.fillRect(0, 0, w, h);
        const gl = ctx.createLinearGradient(0, 0, 0, h);
        gl.addColorStop(0, 'rgba(232,198,122,.14)'); gl.addColorStop(0.5, 'rgba(232,198,122,0)');
        ctx.fillStyle = gl; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#e8c67a'; ctx.lineWidth = 5; ctx.strokeRect(16, 16, w - 32, h - 32);
        ctx.fillStyle = '#f6efe1'; ctx.font = '700 40px system-ui, sans-serif';
        ctx.fillText('법인 자격 · 인증 갱신', 44, 78);
        ctx.fillStyle = 'rgba(232,198,122,.9)'; ctx.fillRect(44, 98, 380, 3);
        ctx.fillStyle = 'rgba(246,239,225,.5)'; ctx.font = '20px system-ui, sans-serif';
        ctx.fillText('D-Day 자동 계산 · 필요 서류 체크', 44, 128);
        const rows = [
          ['공동인증서', 'D-5', '#c8444c'],
          ['직접생산확인 · 시설물경비', '확인', '#c8444c'],
          ['직접생산확인 · 출입통제', '재발급', '#c8444c'],
          ['경비업허가 대표자 변경', '진행', '#68c2e8'],
          ['교육장 임대차계약', '갱신', '#e8c67a'],
          ['SW·정보통신·소독 신고', '점검', '#7ee0b8']
        ];
        rows.forEach((r, i) => {
          const y = 178 + i * 52;
          ctx.fillStyle = 'rgba(246,239,225,.86)'; ctx.font = '23px system-ui, sans-serif';
          ctx.fillText(r[0], 48, y);
          ctx.font = '700 20px system-ui, sans-serif';
          const tw = ctx.measureText(r[1]).width;
          ctx.fillStyle = r[2];
          ctx.fillRect(w - 70 - tw - 26, y - 25, tw + 34, 34);
          ctx.fillStyle = '#0b1a15';
          ctx.fillText(r[1], w - 70 - tw - 9, y);
          ctx.strokeStyle = 'rgba(232,198,122,.18)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(44, y + 16); ctx.lineTo(w - 44, y + 16); ctx.stroke();
        });
        /* 인장 워터마크 */
        ctx.globalAlpha = 0.12; ctx.strokeStyle = '#e8c67a'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(w - 132, h - 96, 58, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      });
      const board = box(5.0, 3.1, 0.1, new THREE.MeshStandardMaterial({
        map: renewTex, emissive: new THREE.Color(0x3a2f14), emissiveIntensity: 0.45, roughness: 0.7
      }), 0, 2.05, -5.6);
      board.userData.interactive = true; board.userData.hud = true;
      g.add(board);

      /* 서류함 — 인증·계약 서류 */
      for (let i = 0; i < 3; i++) {
        g.add(box(1.5, 0.56, 0.92, mat('legalCab', 0x3a3325, { roughness: 0.8 }), -4.15, 0.28 + i * 0.58, -3.3));
        g.add(box(1.24, 0.05, 0.05, mat('legalHandle', 0xe8c67a, { metalness: 0.7, roughness: 0.3 }), -4.15, 0.46 + i * 0.58, -2.82));
        g.add(box(0.62, 0.08, 0.3, mat('legalLabel', 0xf6efe1), -4.15, 0.28 + i * 0.58, -2.76));
      }
      [0xa8232f, 0x2f9e7e, 0xd9b26a, 0x7c9cf0].forEach((c, i) => {
        g.add(box(0.16, 0.3, 0.34, mat('legalFile' + i, c, { roughness: 0.85 }), -4.55 + i * 0.26, 1.98, -3.3));
      });

      /* 갱신 책상 + 서류 · 체크보드 */
      g.add(box(3.9, 0.16, 1.4, mat('legalDesk', 0x3a2e22), 0, 1.0, 1.2));
      [[-1.75, 0.65], [1.75, 0.65], [-1.75, 1.75], [1.75, 1.75]].forEach(([x, z]) => {
        g.add(box(0.1, 1.0, 0.1, mat('legalLeg', 0x2f251b), x, 0.5, z));
      });
      for (let i = 0; i < 3; i++) {
        g.add(box(0.52, 0.03, 0.74, mat('legalPaper', 0xf6f2e8), -1.1 + i * 0.72, 1.09, 1.2));
        g.add(box(0.2, 0.02, 0.03, mat('legalInk', 0x8a8a8a), -1.1 + i * 0.72, 1.11, 1.02));
      }
      const clipTex = canvasTex(320, 240, (ctx, w, h) => {
        ctx.fillStyle = '#f7f4ea'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#2a2a2a'; ctx.font = '600 22px system-ui, sans-serif';
        ctx.fillText('서류 체크', 18, 34);
        ctx.strokeStyle = '#bdbdbd'; ctx.strokeRect(14, 12, w - 28, h - 24);
        ['인증서', '사업자등록', '허가증', '임대차'].forEach((t, i) => {
          ctx.strokeStyle = '#8a8a8a'; ctx.lineWidth = 2; ctx.strokeRect(22, 58 + i * 40, 18, 18);
          ctx.fillStyle = i < 2 ? '#2f8f6e' : '#666'; ctx.font = '18px system-ui, sans-serif';
          ctx.fillText(t, 52, 73 + i * 40);
          if (i < 2) { ctx.beginPath(); ctx.moveTo(24, 68 + i * 40); ctx.lineTo(30, 74 + i * 40); ctx.lineTo(38, 62 + i * 40); ctx.stroke(); }
        });
      });
      const clip = box(0.72, 0.54, 0.04, new THREE.MeshStandardMaterial({ map: clipTex, roughness: 0.9 }), 1.35, 1.36, 1.05);
      clip.rotation.x = -0.5;
      g.add(clip);
      g.add(box(0.82, 0.06, 0.6, mat('clipBoard', 0x6b5a45), 1.35, 1.12, 1.16));

      /* 금빛 인장 메달 */
      g.add(box(0.9, 0.95, 0.9, mat('legalPedestal', 0x2c2a20), 2.95, 0.48, 0.9));
      const medal = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.09, 40), mat('legalSeal', 0xe8c67a, { metalness: 0.85, roughness: 0.2, emissive: 0x4a3510, emissiveIntensity: 0.22 }));
      medal.rotation.x = Math.PI / 2;
      medal.position.set(2.95, 1.62, 0.9);
      g.add(medal);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 10, 40), emissive(0xe8c67a, 0.45));
      ring.position.set(2.95, 1.62, 0.9);
      g.add(ring);
      g.add(sphere(0.1, emissive(0xffe6a8, 0.7), 2.95, 1.62, 0.96));

      /* 정의의 저울 */
      const scale = new THREE.Group();
      scale.add(cyl(0.2, 0.26, 0.08, 14, mat('scaleBase', 0x6b5a45), 0, 0.04, 0));
      scale.add(cyl(0.035, 0.035, 1.55, 8, mat('scalePole', 0xe8c67a, { metalness: 0.75, roughness: 0.3 }), 0, 0.85, 0));
      scale.add(box(1.5, 0.045, 0.045, mat('scaleBeam', 0xe8c67a, { metalness: 0.75, roughness: 0.3 }), 0, 1.62, 0));
      [-0.68, 0.68].forEach(x => {
        scale.add(box(0.012, 0.4, 0.012, mat('scaleWire', 0xd8d2c4), x, 1.4, 0));
        scale.add(cyl(0.23, 0.23, 0.03, 16, mat('scalePan', 0xe8c67a, { metalness: 0.7, roughness: 0.35 }), x, 1.2, 0));
        scale.add(box(0.14, 0.03, 0.14, mat('scaleWeight', 0x3a2e22), x, 1.24, 0));
      });
      scale.position.set(-3.35, 0, 1.5);
      g.add(scale);

      chair(0, 2.3, g, Math.PI);
      plant(3.9, 3.6, g, 0.9);
      tree(-4.6, 3.9, 0.6, g);
      garland(g, 6.4, 3.35, -5.7);
      addInteractive(g, def, 0, 1.8, -3.6, '갱신 업무 · D-Day');
    }

    /* ---------------------------------------------------------------- 📅 웰캅 공사일정실 */
    if (def.id === 'gongsa') {
      backdrop(g, def, 7.0, 2.9);
      const calTex = canvasTex(900, 560, (ctx, w, h) => {
        ctx.fillStyle = '#0c1e26'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#7fb6d9'; ctx.lineWidth = 4; ctx.strokeRect(14, 14, w - 28, h - 28);
        ctx.fillStyle = '#f6efe1'; ctx.font = '700 36px system-ui, sans-serif';
        ctx.fillText('12월 공사일정', 40, 66);
        ctx.fillStyle = 'rgba(127,182,217,.9)'; ctx.fillRect(40, 82, 250, 3);
        ctx.fillStyle = 'rgba(246,239,225,.55)'; ctx.font = '19px system-ui, sans-serif';
        ctx.fillText('WELLCOP · 현장 · 감리 · 준공', 40, 108);
        const days = ['일', '월', '화', '수', '목', '금', '토'];
        const gx = 40, gy = 132, cw = (w - 80) / 7, ch = 58;
        days.forEach((d, i) => {
          ctx.fillStyle = i === 0 ? '#d97b83' : (i === 6 ? '#8fb7ff' : 'rgba(246,239,225,.5)');
          ctx.font = '600 18px system-ui, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(d, gx + cw * i + cw / 2, gy + 20);
        });
        /* 2026-12-01 is Tuesday */
        const startPad = 2;
        for (let d = 1; d <= 31; d++) {
          const idx = startPad + d - 1;
          const col = idx % 7, row = Math.floor(idx / 7);
          const x = gx + col * cw, y = gy + 34 + row * ch;
          const mark = [3, 5, 12, 19, 24].indexOf(d) !== -1;
          if (mark) {
            ctx.fillStyle = 'rgba(217,178,106,.16)';
            ctx.fillRect(x + 3, y + 3, cw - 6, ch - 8);
            ctx.strokeStyle = 'rgba(217,178,106,.5)'; ctx.strokeRect(x + 3, y + 3, cw - 6, ch - 8);
          }
          ctx.fillStyle = mark ? '#f3d59a' : 'rgba(246,239,225,.8)';
          ctx.font = (mark ? '700 ' : '') + '18px system-ui, sans-serif'; ctx.textAlign = 'left';
          ctx.fillText(String(d), x + 10, y + 24);
          if (d === 5) { ctx.fillStyle = '#e8c67a'; ctx.font = '12px system-ui, sans-serif'; ctx.fillText('KICA', x + 10, y + 42); }
          if (d === 12) { ctx.fillStyle = '#7ee0b8'; ctx.font = '12px system-ui, sans-serif'; ctx.fillText('준공', x + 10, y + 42); }
          if (d === 19) { ctx.fillStyle = '#8fb7ff'; ctx.font = '12px system-ui, sans-serif'; ctx.fillText('감리', x + 10, y + 42); }
          if (d === 24) { ctx.fillStyle = '#8fb7ff'; ctx.font = '12px system-ui, sans-serif'; ctx.fillText('이전', x + 10, y + 42); }
        }
        ctx.textAlign = 'left';
      });
      const cal = box(5.5, 3.42, 0.1, new THREE.MeshStandardMaterial({
        map: calTex, emissive: new THREE.Color(0x1d3a4a), emissiveIntensity: 0.4, roughness: 0.75
      }), -0.2, 2.2, -5.6);
      cal.userData.interactive = true; cal.userData.hud = true;
      g.add(cal);

      /* 간트 보드 */
      const ganttTex = canvasTex(420, 320, (ctx, w, h) => {
        ctx.fillStyle = '#0a1d26'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#f6efe1'; ctx.font = '600 22px system-ui, sans-serif';
        ctx.fillText('현장 진행률', 18, 34);
        const rows = [['CCTV A단지', 0.72, '#7ee0b8'], ['정수장 B', 0.58, '#7fb6d9'], ['해지 답변 C', 0.9, '#e8c67a'], ['케어테크 MVP', 0.44, '#bde0b0']];
        rows.forEach((r, i) => {
          const y = 76 + i * 56;
          ctx.fillStyle = 'rgba(246,239,225,.75)'; ctx.font = '16px system-ui, sans-serif';
          ctx.fillText(r[0], 18, y);
          ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(130, y - 12, 250, 10);
          ctx.fillStyle = r[2]; ctx.fillRect(130, y - 12, 250 * r[1], 10);
          ctx.fillStyle = 'rgba(246,239,225,.5)'; ctx.font = '14px system-ui, sans-serif';
          ctx.fillText(Math.round(r[1] * 100) + '%', 388, y - 3);
        });
        ctx.strokeStyle = 'rgba(127,182,217,.35)'; ctx.lineWidth = 2; ctx.strokeRect(8, 8, w - 16, h - 16);
      });
      const gantt = box(2.3, 1.75, 0.06, new THREE.MeshStandardMaterial({ map: ganttTex, emissive: new THREE.Color(0x1d3a4a), emissiveIntensity: 0.35 }), 4.15, 2.0, -5.3);
      gantt.rotation.y = -0.32;
      gantt.userData.interactive = true; gantt.userData.hud = true;
      g.add(gantt);

      /* 현장 책상 · 도면통 · 안전모 */
      g.add(box(3.8, 0.16, 1.35, mat('siteDesk', 0x3a2e22), 0, 1.0, 1.1));
      [[-1.7, 0.6], [1.7, 0.6], [-1.7, 1.65], [1.7, 1.65]].forEach(([x, z]) => {
        g.add(box(0.1, 1.0, 0.1, mat('siteLeg', 0x2f251b), x, 0.5, z));
      });
      const planTex = canvasTex(300, 210, (ctx, w, h) => {
        ctx.fillStyle = '#e9eef0'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#4a6a80'; ctx.lineWidth = 2;
        ctx.strokeRect(20, 20, 120, 80); ctx.strokeRect(160, 40, 110, 60);
        ctx.strokeRect(30, 120, 220, 60);
        [['#c8444c', 60, 50], ['#2f8f6e', 200, 70], ['#e8c67a', 120, 150]].forEach(([c, x, y]) => {
          ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
        });
        ctx.fillStyle = '#5a6a74'; ctx.font = '14px system-ui, sans-serif'; ctx.fillText('현장 평면 · 1:200', 22, 200);
      });
      const plan = box(1.1, 0.78, 0.02, new THREE.MeshStandardMaterial({ map: planTex, roughness: 0.9 }), -0.7, 1.11, 0.95);
      plan.rotation.x = -Math.PI / 2;
      g.add(plan);
      for (let i = 0; i < 3; i++) {
        const tube = cyl(0.07, 0.07, 1.0, 10, mat('tube' + i, [0xd9d2c2, 0x7fb6d9, 0xe8c67a][i]), 0.6 + i * 0.16, 1.16, 1.3);
        tube.rotation.z = Math.PI / 2;
        tube.rotation.y = 0.25;
        g.add(tube);
      }
      /* 안전모 */
      const helmet = new THREE.Group();
      helmet.add(cyl(0.34, 0.34, 0.05, 20, mat('helmetBrim', 0xf0c419, { roughness: 0.5 }), 0, 0.03, 0));
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.29, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('helmetDome', 0xf0c419, { roughness: 0.45 }));
      dome.position.y = 0.05;
      helmet.add(dome);
      helmet.position.set(1.45, 1.12, 0.95);
      g.add(helmet);

      /* 라바콘 · 바리케이드 */
      [[-4.3, 3.6], [-3.6, 4.35], [4.4, 3.9]].forEach(([x, z], i) => {
        const c = new THREE.Group();
        c.add(box(0.58, 0.05, 0.58, mat('coneBase', 0x2a2a2a), 0, 0.03, 0));
        c.add(cyl(0.04, 0.26, 0.7, 16, mat('coneBody', 0xd96a2b, { roughness: 0.8 }), 0, 0.4, 0));
        c.add(cyl(0.13, 0.17, 0.12, 16, mat('coneStripe', 0xf6efe1), 0, 0.44, 0));
        c.position.set(x, 0, z);
        c.rotation.y = i * 0.7;
        g.add(c);
      });
      const bar = new THREE.Group();
      bar.add(box(1.6, 0.16, 0.1, mat('barBoard', 0xf0c419), 0, 0.95, 0));
      bar.add(box(1.6, 0.16, 0.11, mat('barStripe', 0x2a2a2a), 0, 1.1, 0));
      bar.add(box(0.07, 1.0, 0.07, mat('barLeg', 0x3a3a3a), -0.72, 0.5, 0));
      bar.add(box(0.07, 1.0, 0.07, mat('barLeg', 0x3a3a3a), 0.72, 0.5, 0));
      bar.position.set(4.55, 0, 3.9);
      bar.rotation.y = -0.4;
      g.add(bar);

      chair(0, 2.25, g, Math.PI);
      plant(-4.8, 3.0, g, 0.9);
      tree(4.7, 4.4, 0.55, g);
      garland(g, 6.4, 3.45, -5.7);
      addInteractive(g, def, 0, 1.9, -3.7, '웰캅 공사일정 · 현장');
    }

    /* ---------------------------------------------------------------- 🎯 입찰 참여 관리실 */
    if (def.id === 'bidroom') {
      backdrop(g, def, 6.8, 2.8);

      /* 대형 입찰 상황판 */
      const bidTex = canvasTex(900, 560, (ctx, w, h) => {
        const grd = ctx.createLinearGradient(0, 0, w, h);
        grd.addColorStop(0, '#101c26');
        grd.addColorStop(1, '#0a131a');
        ctx.fillStyle = grd; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#e0645a'; ctx.lineWidth = 5; ctx.strokeRect(14, 14, w - 28, h - 28);
        ctx.fillStyle = '#f6efe1'; ctx.font = '700 36px system-ui, sans-serif';
        ctx.fillText('입찰 참여 상황판', 40, 66);
        ctx.fillStyle = 'rgba(224,100,90,.95)'; ctx.fillRect(40, 82, 300, 4);
        ctx.fillStyle = 'rgba(246,239,225,.55)'; ctx.font = '19px system-ui, sans-serif';
        ctx.fillText('투찰 · 개찰 · 시공 단계  |  금액 없이 상태만', 40, 112);
        const rows = [
          ['장마 행복문화복합센터', '투찰완료', '#7ee0b8'],
          ['사천 공공산후조리원', '개찰대기', '#e8c67a'],
          ['한국나노마이스터고', '개찰대기', '#e8c67a'],
          ['전기공사공제조합 신사옥', '개찰대기', '#e8c67a'],
          ['진주 노후정수장', '시공중', '#8fb7ff'],
          ['양산 숲애서 방역소독', '제출완료', '#a9c0ff']
        ];
        ctx.font = '18px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(246,239,225,.42)';
        ctx.fillText('공고', 48, 152);
        ctx.fillText('단계', w - 210, 152);
        rows.forEach((r, i) => {
          const y = 200 + i * 56;
          ctx.fillStyle = 'rgba(246,239,225,.9)'; ctx.font = '23px system-ui, sans-serif';
          ctx.fillText(r[0], 48, y);
          ctx.font = '700 19px system-ui, sans-serif';
          const tw = ctx.measureText(r[1]).width;
          ctx.fillStyle = r[2];
          ctx.fillRect(w - 70 - tw - 30, y - 25, tw + 44, 34);
          ctx.fillStyle = '#0b1a15';
          ctx.fillText(r[1], w - 70 - tw - 8, y);
          ctx.strokeStyle = 'rgba(224,100,90,.18)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(44, y + 16); ctx.lineTo(w - 44, y + 16); ctx.stroke();
        });
        /* 도장 워터마크 */
        ctx.globalAlpha = 0.1; ctx.strokeStyle = '#e0645a'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(w - 128, h - 78, 54, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      });
      const bigBoard = box(5.5, 3.42, 0.1, new THREE.MeshStandardMaterial({
        map: bidTex, emissive: new THREE.Color(0x3a1416), emissiveIntensity: 0.42, roughness: 0.72
      }), 0, 2.16, -5.58);
      bigBoard.userData.interactive = true; bigBoard.userData.hud = true;
      g.add(bigBoard);

      /* 투찰 모니터 데스크 */
      g.add(box(4.4, 0.16, 1.45, mat('bidDeskTop', 0x33262a), 0, 1.0, 1.15));
      [[-2.0, 0.62], [2.0, 0.62], [-2.0, 1.7], [2.0, 1.7]].forEach(([x, z]) => {
        g.add(box(0.1, 1.0, 0.1, mat('bidDeskLeg', 0x241b1e), x, 0.5, z));
      });
      desktop(-1.05, 1.72, 0.86, g, '미르입찰 · 공고', 0, 0.74);
      desktop(0.95, 1.72, 0.86, g, '나라장터 · 투찰', 0, 0.74);
      laptop(1.95, 1.1, 1.35, g, 0.4, 0.95);
      /* 서류 트레이 — 공고문·산출내역서 */
      for (let i = 0; i < 3; i++) {
        g.add(box(0.86, 0.07, 0.62, mat('bidTray' + i, [0xe9e2d3, 0xf6f2e8, 0xdfe7ef][i]), -1.75, 1.11 + i * 0.08, 1.45));
      }
      /* 투찰 도장 */
      const stamp = new THREE.Group();
      stamp.add(cyl(0.05, 0.05, 0.3, 10, mat('stampBody', 0x8a3a34, { roughness: 0.5 }), 0, 0.15, 0));
      stamp.add(box(0.26, 0.1, 0.26, mat('stampHead', 0xa8453c, { roughness: 0.55 }), 0, 0.33, 0));
      stamp.position.set(1.62, 1.09, 1.08);
      g.add(stamp);

      /* 미르입찰 안내판 (입간판) */
      const guideTex = canvasTex(420, 300, (ctx, w, h) => {
        ctx.fillStyle = '#0c1720'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#e0645a'; ctx.lineWidth = 4; ctx.strokeRect(10, 10, w - 20, h - 20);
        ctx.fillStyle = '#f6efe1'; ctx.font = '700 34px system-ui, sans-serif';
        ctx.fillText('미르입찰', 32, 62);
        ctx.fillStyle = 'rgba(246,239,225,.62)'; ctx.font = '20px system-ui, sans-serif';
        ctx.fillText('공고 검색 · 개찰 결과', 32, 98);
        ctx.fillStyle = '#e0645a'; ctx.fillRect(32, 116, 200, 3);
        ctx.fillStyle = 'rgba(246,239,225,.8)'; ctx.font = '19px system-ui, sans-serif';
        ['공고문·과업지시서 확인', '마감·개찰일 입력', '투찰 전 확인 5단계', '결과 → 상태 변경'].forEach((t, i) => {
          ctx.fillStyle = '#e8c67a'; ctx.fillText('·', 32, 158 + i * 36);
          ctx.fillStyle = 'rgba(246,239,225,.85)'; ctx.fillText(t, 50, 158 + i * 36);
        });
      });
      const guide = box(1.9, 1.45, 0.06, new THREE.MeshStandardMaterial({ map: guideTex, emissive: new THREE.Color(0x2a1214), emissiveIntensity: 0.3, roughness: 0.8 }), 4.55, 1.5, -2.4);
      guide.rotation.y = -0.42;
      guide.userData.interactive = true; guide.userData.hud = true;
      g.add(guide);
      g.add(box(0.07, 1.5, 0.07, mat('guidePole', 0x2a2a2a), 4.55, 0.75, -2.4));

      /* 투찰함 — 붉은 우체통 */
      const boxG = new THREE.Group();
      boxG.add(box(0.72, 1.05, 0.5, mat('bidPostBox', 0xa8232f, { roughness: 0.6 }), 0, 0.62, 0));
      boxG.add(box(0.42, 0.05, 0.02, mat('bidPostSlot', 0x2a0b0d), 0, 0.95, 0.26));
      boxG.add(box(0.72, 0.12, 0.5, mat('bidPostCap', 0x8f1c26), 0, 1.18, 0));
      boxG.position.set(-4.5, 0, 2.6);
      boxG.rotation.y = 0.35;
      g.add(boxG);
      const boxTag = spriteLabel('투찰함', { height: 0.34, y: 1.72, bg: 'rgba(4,32,26,.8)', color: '#ffd3d6', size: 38 });
      boxTag.position.set(-4.5, 1.72, 2.6);
      g.add(boxTag);

      chair(0, 2.3, g, Math.PI);
      plant(-4.8, 3.9, g, 0.9);
      tree(4.8, 3.9, 0.6, g);
      garland(g, 6.6, 3.5, -5.7);
      addInteractive(g, def, 0, 1.8, -3.6, '입찰 참여 사업 관리 · D-Day');
    }
  }

  /* 클릭용 투명 판 (존 전체 클릭) */
  const hitboxes = {};
  function addInteractive(group, def, x, y, z, title) {
    const hb = new THREE.Mesh(
      new THREE.BoxGeometry(5.0, 2.2, 4.4),
      new THREE.MeshBasicMaterial({ visible: false, transparent: true, opacity: 0 })
    );
    hb.position.set(x, y, z);
    hb.userData.interactive = true;
    hb.userData.hud = true;
    hb.userData.zone = def.id;
    hb.userData.title = title;
    group.add(hb);
    hitboxes[def.id] = hb;
  }

  /* ---------------------------------------------------------------- 부서 공통 드레싱 */
  function accentHex(c) { return '#' + ('000000' + c.toString(16)).slice(-6); }

  function trophy(x, z, parent, s) {
    const g = new THREE.Group();
    g.add(cyl(0.22 * s, 0.26 * s, 0.06 * s, 16, mat('trophyBase', 0x2a2a2a, { metalness: 0.4 }), 0, 0.03 * s, 0));
    g.add(cyl(0.035 * s, 0.055 * s, 0.16 * s, 10, mat('trophyStem', 0xd9b26a, { metalness: 0.85, roughness: 0.25 }), 0, 0.14 * s, 0));
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18 * s, 0.09 * s, 0.24 * s, 16, 1, true),
      mat('trophyCup', 0xe8c67a, { metalness: 0.9, roughness: 0.2, side: THREE.DoubleSide, emissive: 0x5a3f10, emissiveIntensity: 0.25 })
    );
    cup.position.y = 0.34 * s;
    g.add(cup);
    g.add(sphere(0.045 * s, emissive(0xffe6a8, 1.2), 0, 0.49 * s, 0));
    g.position.set(x, 0, z);
    parent.add(g);
    return g;
  }

  /* 바닥 러그 · 포인트 조명 · 전면 명패 · 볼라드 — 17개 방 공통 */
  function dressZone(g, def) {
    const meta = D.zones.filter(z => z.id === def.id)[0] || { name: def.id, emoji: '•' };
    const rug = new THREE.Mesh(
      new THREE.CircleGeometry(3.3, 44),
      new THREE.MeshStandardMaterial({
        color: def.accent, transparent: true, opacity: 0.055, roughness: 1,
        emissive: new THREE.Color(def.accent), emissiveIntensity: 0.18, depthWrite: false
      })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.scale.set(1, 0.7, 1);
    rug.position.set(0, 0.05, 1.0);
    g.add(rug);

    const pl = new THREE.PointLight(def.accent, 0.7, 13, 2);
    pl.position.set(0, 3.25, 1.2);
    g.add(pl);

    const plaqueTex = canvasTex(680, 170, (ctx, w, h) => {
      ctx.fillStyle = 'rgba(4,32,26,.94)';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = accentHex(def.accent);
      ctx.lineWidth = 4;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.fillStyle = 'rgba(255,255,255,.06)';
      ctx.fillRect(10, 10, w - 20, 26);
      ctx.fillStyle = '#f6efe1';
      ctx.font = '600 46px system-ui, -apple-system, "Malgun Gothic", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(meta.emoji + '  ' + meta.name, w / 2, h / 2 + 8);
    });
    const plaque = box(3.1, 0.78, 0.08, new THREE.MeshStandardMaterial({
      map: plaqueTex, emissive: new THREE.Color(def.accent), emissiveIntensity: 0.32, roughness: 0.65
    }), 0, 0.52, 6.58);
    g.add(plaque);

    [-5.95, 5.95].forEach(x => {
      g.add(cyl(0.05, 0.07, 0.72, 8, mat('bollard', 0x24322c, { metalness: 0.3 }), x, 0.36, 5.7));
      g.add(sphere(0.09, emissive(def.accent, 1.3), x, 0.78, 5.7));
      g.add(cyl(0.16, 0.18, 0.05, 12, mat('bollardBase', 0x1b2822), x, 0.03, 5.7));
    });
  }

  /* 부서별 개성 소품 */
  function zoneProps(g, def) {
    if (def.id === 'control') {
      const t = new THREE.Group();
      t.add(box(0.5, 0.08, 0.5, mat('towerBase', 0x222a2c), 0, 0.04, 0));
      t.add(cyl(0.06, 0.1, 3.9, 8, mat('towerPole', 0x2c3638, { metalness: 0.4 }), 0, 1.95, 0));
      for (let i = 0; i < 2; i++) {
        const cam = box(0.44, 0.26, 0.3, mat('towerCam', 0xdfe3e2, { metalness: 0.35 }), 0.18, 3.15 + i * 0.36, 0);
        cam.rotation.y = -0.6;
        t.add(cam);
        t.add(cyl(0.07, 0.09, 0.16, 10, mat('towerLens', 0x0e1618, { metalness: 0.6 }), 0.4, 3.15 + i * 0.36, 0.05).rotateZ(Math.PI / 2));
      }
      t.add(sphere(0.05, emissive(0xff5a5a, 1.4), 0, 3.95, 0));
      t.position.set(5.0, 0, 4.5);
      g.add(t);

      /* 방역·소독 장비 코너 — 분무기 · 안전 실드 */
      const spray = new THREE.Group();
      spray.add(box(0.46, 0.32, 0.36, mat('sprayBody', 0x2f6b5a, { metalness: 0.25 }), 0, 0.16, 0));
      spray.add(cyl(0.15, 0.15, 0.4, 14, mat('sprayTank', 0xd7e2de, { roughness: 0.5 }), 0, 0.52, 0));
      spray.add(cyl(0.025, 0.025, 0.52, 8, mat('sprayWand', 0x9aa2a0, { metalness: 0.6 }), 0.24, 0.7, 0));
      spray.add(box(0.02, 0.02, 0.24, mat('sprayWand', 0x9aa2a0, { metalness: 0.6 }), 0.24, 0.95, 0.11));
      spray.add(box(0.1, 0.04, 0.05, mat('sprayGrip', 0x2a2a2a), 0.24, 0.86, -0.02));
      spray.position.set(-4.5, 0, 4.3);
      spray.rotation.y = 0.5;
      g.add(spray);
      const shield = new THREE.Mesh(
        new THREE.CircleGeometry(0.5, 24),
        new THREE.MeshStandardMaterial({ color: 0xa7e3e0, transparent: true, opacity: 0.3, side: THREE.DoubleSide, emissive: 0x2f6b5a, emissiveIntensity: 0.25, depthWrite: false })
      );
      shield.position.set(-5.35, 0.95, 3.85);
      shield.rotation.y = 0.7;
      g.add(shield);
      g.add(cyl(0.55, 0.55, 0.04, 24, mat('shieldRim', 0xd9b26a, { metalness: 0.6 }), -5.35, 0.95, 3.85).rotateX(Math.PI / 2).rotateY(0.7));
      g.add(box(0.06, 0.6, 0.06, mat('shieldStand', 0x2a3232), -5.55, 0.3, 3.7));
    }
    if (def.id === 'ceo') {
      g.add(box(0.86, 0.92, 0.6, mat('trophyCab', 0x3a2a1e), 3.9, 0.46, -2.2));
      const tr = trophy(3.9, -2.2, g, 1.25);
      tr.position.y = 0.92;
    }
    if (def.id === 'bid') {
      g.add(box(0.8, 0.9, 0.58, mat('trophyCab2', 0x3a2f22), -4.1, 0.45, 2.9));
      const tr = trophy(-4.1, 2.9, g, 1.1);
      tr.position.y = 0.9;
    }
    if (def.id === 'gongsa') {
      /* 배선함 · 케이블 스풀 — 정보통신·공사 현장 소품 */
      g.add(box(0.82, 1.1, 0.38, mat('junction', 0x8b9280, { metalness: 0.35, roughness: 0.6 }), -4.75, 0.55, -1.5));
      g.add(box(0.66, 0.8, 0.03, mat('junctionDoor', 0x9ba290, { metalness: 0.3 }), -4.75, 0.55, -1.29));
      g.add(box(0.5, 0.06, 0.02, mat('junctionLabel', 0xe8c67a), -4.75, 0.78, -1.27));
      const spool = cyl(0.46, 0.46, 0.34, 18, mat('spool', 0x4a3a28, { roughness: 0.8 }), 4.55, 0.48, -1.1);
      spool.rotation.z = Math.PI / 2;
      g.add(spool);
      g.add(cyl(0.2, 0.2, 0.36, 14, mat('cable', 0x1a1a1a), 4.55, 0.48, -1.1).rotateZ(Math.PI / 2));
      g.add(cyl(0.06, 0.06, 0.9, 8, mat('spoolAxle', 0x8d7642, { metalness: 0.5 }), 4.55, 0.05, -1.1).rotateZ(Math.PI / 2));
    }
    if (def.id === 'school') {
      [[0.5, 0.04, 0.34, 0x7c4b3a], [0.46, 0.05, 0.32, 0x3f5d4a], [0.42, 0.04, 0.3, 0x8d7642]].forEach((b, i) => {
        g.add(box(b[0], b[1], b[2], mat('schBook' + i, b[3]), 3.9, 0.86 + i * 0.05, -2.5));
      });
    }
  }

  /* ---------------------------------------------------------------- 브리지 */
  function buildBridges() {
    const bridgeMat = mat('bridge', 0x2b3a34, { roughness: 0.8 });
    const railMat = mat('rail', 0xd9b26a, { metalness: 0.5, roughness: 0.4 });
    const pairs = [];
    ZONE_DEFS.forEach(a => {
      ZONE_DEFS.forEach(b => {
        if (a.col + 1 === b.col && a.row === b.row) pairs.push([a, b, 'x']);
        if (a.row + 1 === b.row && a.col === b.col) pairs.push([a, b, 'z']);
      });
    });
    pairs.forEach(([a, b, axis]) => {
      const ca = zoneCenter(a), cb = zoneCenter(b);
      const mid = ca.clone().add(cb).multiplyScalar(0.5);
      const len = SPACING - 13.4 + 0.6;
      const w = 2.6;
      if (axis === 'x') {
        world.add(box(len, 0.18, w, bridgeMat, mid.x, 0.06, mid.z));
        world.add(box(len, 0.06, 0.08, railMat, mid.x, 0.5, mid.z - w / 2));
        world.add(box(len, 0.06, 0.08, railMat, mid.x, 0.5, mid.z + w / 2));
        for (let i = 0; i < 4; i++) {
          const x = mid.x - len / 2 + (i / 3) * len;
          world.add(box(0.07, 0.5, 0.07, railMat, x, 0.25, mid.z - w / 2));
          world.add(box(0.07, 0.5, 0.07, railMat, x, 0.25, mid.z + w / 2));
        }
      } else {
        world.add(box(w, 0.18, len, bridgeMat, mid.x, 0.06, mid.z));
        world.add(box(0.08, 0.06, len, railMat, mid.x - w / 2, 0.5, mid.z));
        world.add(box(0.08, 0.06, len, railMat, mid.x + w / 2, 0.5, mid.z));
        for (let i = 0; i < 4; i++) {
          const z = mid.z - len / 2 + (i / 3) * len;
          world.add(box(0.07, 0.5, 0.07, railMat, mid.x - w / 2, 0.25, z));
          world.add(box(0.07, 0.5, 0.07, railMat, mid.x + w / 2, 0.25, z));
        }
      }
      /* 브리지 조명 */
      for (let i = 0; i < 3; i++) {
        const t = (i + 0.5) / 3;
        const p = ca.clone().lerp(cb, t);
        const bulb = sphere(0.07, emissive(i % 2 ? 0xffd88f : 0x7ee0b8, 1.4), p.x, 0.62, p.z);
        world.add(bulb);
      }
    });
  }

  /* ---------------------------------------------------------------- 바닥 */
  function buildGround() {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({ color: 0x08211a, roughness: 1, metalness: 0 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.72;
    world.add(ground);
    /* 눈밭 느낌의 반점 */
    const snowDots = new THREE.Points(
      (() => {
        const geo = new THREE.BufferGeometry();
        const arr = [];
        for (let i = 0; i < 1400; i++) {
          arr.push((Math.random() - 0.5) * 220, -0.7, (Math.random() - 0.5) * 220);
        }
        geo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
        return geo;
      })(),
      new THREE.PointsMaterial({ color: 0xdfeee6, size: 0.16, transparent: true, opacity: 0.5 })
    );
    world.add(snowDots);
  }

  /* ---------------------------------------------------------------- 캐릭터 */
  function makeCharacter(opts) {
    const g = new THREE.Group();
    const skin = mat('skin', 0xf0cfa8, { roughness: 0.8 });
    const bodyMat = mat('body-' + opts.body, opts.body, { roughness: 0.7 });

    if (opts.kind === 'blob') {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 16), bodyMat);
      body.scale.set(1, 0.92, 1);
      body.position.y = 0.62;
      g.add(body);
      const earMat = mat('ear', 0xe8b56a);
      [-0.3, 0.3].forEach(x => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), earMat);
        ear.position.set(x, 1.1, 0.02);
        g.add(ear);
      });
      [-0.18, 0.18].forEach(x => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mat('eye', 0x201812));
        eye.position.set(x, 0.7, 0.5);
        g.add(eye);
      });
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat('nose', 0xa8232f));
      nose.position.set(0, 0.6, 0.54);
      g.add(nose);
      /* 늘 환하게 웃는 표정 — 웃음 호선 + 발그레한 볼 */
      const smile = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.021, 6, 18, Math.PI), mat('smile', 0x6b2b2b));
      smile.position.set(0, 0.55, 0.53);
      smile.rotation.z = Math.PI;
      g.add(smile);
      [-0.28, 0.28].forEach(x => {
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8),
          new THREE.MeshStandardMaterial({ color: 0xf08a8a, roughness: 0.9, transparent: true, opacity: 0.55 }));
        cheek.scale.set(1, 0.62, 0.35);
        cheek.position.set(x, 0.62, 0.5);
        g.add(cheek);
      });
    } else {
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.75, 6, 14), bodyMat);
      body.position.y = 1.05;
      g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), skin);
      head.position.y = 1.85;
      g.add(head);
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.37, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('hair', 0x1d1a18));
      hair.position.y = 1.9;
      g.add(hair);
      [-0.13, 0.13].forEach(x => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), mat('eye', 0x201812));
        eye.position.set(x, 1.87, 0.33);
        g.add(eye);
      });
      const armMat = bodyMat;
      const arms = [];
      [-0.52, 0.52].forEach(x => {
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.5, 4, 8), armMat);
        arm.position.set(x, 1.1, 0);
        arm.userData.baseY = 1.1;
        g.add(arm);
        arms.push(arm);
      });
      [-0.18, 0.18].forEach(x => {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.6, 4, 8), mat('pants', 0x24303a));
        leg.position.set(x, 0.42, 0);
        g.add(leg);
      });
      g.userData.arms = arms;
    }

    /* 산타모자 */
    const hat = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.62, 14), mat('santa', 0xa8232f, { roughness: 0.85 }));
    cone.position.set(0, 2.36, 0);
    cone.rotation.z = 0.12;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.12, 16), mat('santaBand', 0xf6efe1));
    band.position.set(0, 2.1, 0);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mat('santaBand', 0xf6efe1));
    pom.position.set(0.12, 2.66, 0);
    hat.add(cone, band, pom);
    if (opts.kind === 'blob') hat.position.y = -0.75;
    g.add(hat);

    if (opts.label) {
      const sp = spriteLabel(opts.label, { height: 0.5, y: opts.kind === 'blob' ? 1.8 : 2.95, bg: 'rgba(4,32,26,.82)', color: '#f6efe1', size: 44 });
      g.add(sp);
    }
    g.scale.setScalar(opts.scale || 1);
    return g;
  }

  const jp = makeCharacter({ kind: 'human', body: 0x22303a, label: 'JP · 박재필', scale: 1.05 });
  jp.position.set(0.4, 0, 3.4);
  jp.rotation.y = Math.PI;
  world.add(jp);

  const jeolmi = makeCharacter({ kind: 'blob', body: 0xf3d9a4, label: '다온', scale: 0.9 });
  jeolmi.position.set(1.9, 0, 3.6);
  world.add(jeolmi);

  /* ---------------------------------------------------------------- 방 이동
     방(존)을 고르면 카메라만 움직이던 것을, 아바타(JP·다온)도 그 방 앞까지
     부드럽게 걸어가도록 합니다. 두 값이 함께 움직이므로 화면에서 방이 바뀐 것이
     한눈에 보입니다. */
  const travel = {
    active: false,
    from: new THREE.Vector3(),
    to: new THREE.Vector3(),
    t: 0,
    dur: 0.8,
    facing: Math.PI,
    /* 도착했을 때 할 일 — 좌/우 버튼 이동은 도착한 뒤에 그 방 HUD를 엽니다. */
    onArrive: null
  };
  let walkMode = false;
  /* 지금 서 있는 방(좌/우 버튼의 기준점) */
  let currentZoneId = null;
  const ZONE_ORDER = ZONE_DEFS.map(z => z.id);

  /* 방 안쪽(게시판 쪽)을 바라보고 서는 자리 — 책상 앞, 방 가운데쯤 */
  function zoneStandPoint(def) {
    const c = zoneCenter(def);
    return new THREE.Vector3(c.x, 0, c.z + 4.2);
  }

  function moveAvatarTo(def, snap) {
    const p = zoneStandPoint(def);
    travel.facing = Math.PI;
    travel.onArrive = null;
    if (snap) {
      travel.active = false;
      jp.position.set(p.x, 0, p.z);
      jp.rotation.y = travel.facing;
      jeolmi.position.set(p.x + 1.4, 0, p.z + 0.5);
      return;
    }
    travel.from.copy(jp.position);
    travel.to.copy(p);
    travel.t = 0;
    travel.dur = clamp(0.5 + travel.from.distanceTo(p) * 0.012, 0.55, 1.25);
    travel.active = true;
  }

  /* 다온 말풍선 */
  const bubble = spriteLabel('오늘도 활짝! 안심을 잇습니다', { height: 0.7, y: 2.5, bg: 'rgba(246,239,225,.94)', color: '#1a2a24', border: 'rgba(217,178,106,.8)', size: 40 });
  bubble.position.set(0, 2.2, 0);
  jeolmi.add(bubble);
  bubble.position.y = 2.6;
  setTimeout(() => { jeolmi.remove(bubble); }, 9000);

  /* ---------------------------------------------------------------- 봇 */
  const botMeshes = [];
  const BOT_OFFSETS = [
    [-2.6, -1.6], [2.4, -1.4], [-2.2, 1.8], [2.6, 1.9], [0, 2.6],
    [-3.0, 0.6], [2.9, 0.2], [-1.4, 2.4], [1.2, -2.4], [3.1, -2.6]
  ];
  function buildBots() {
    D.bots.forEach((b, i) => {
      const zone = zones[b.zone] || zones.ceo;
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(b.color), roughness: 0.55, metalness: 0.25, emissive: new THREE.Color(b.color), emissiveIntensity: 0.18 });
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.3, 4, 10), bodyMat);
      body.position.y = 0.52;
      g.add(body);
      const visor = box(0.34, 0.16, 0.06, new THREE.MeshStandardMaterial({ color: 0x0b1714, emissive: new THREE.Color(0x7ee0b8), emissiveIntensity: 0.9 }), 0, 0.68, 0.2);
      g.add(visor);
      const ant = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), emissive(0xffd88f, 1.6));
      ant.position.set(0, 0.95, 0);
      g.add(ant);
      g.add(cyl(0.18, 0.2, 0.06, 12, mat('botBase', 0x1a2422), 0, 0.06, 0));
      /* 이모지 라벨 */
      const emo = spriteLabel(b.name, { height: 0.4, y: 1.3, bg: 'rgba(4,32,26,.7)', color: '#f6efe1', size: 40 });
      g.add(emo);

      const off = BOT_OFFSETS[i % BOT_OFFSETS.length];
      const base = zone.position.clone().add(new THREE.Vector3(off[0], 0, off[1]));
      g.position.copy(base);
      world.add(g);
      botMeshes.push({
        data: b, mesh: g, body: body, base: base.clone(),
        phase: Math.random() * Math.PI * 2,
        target: base.clone(),
        wait: Math.random() * 3,
        speed: 0.5 + Math.random() * 0.4
      });
    });
  }

  /* ---------------------------------------------------------------- 눈·비 */
  function buildSnow() {
    const count = isMobile ? 500 : 900;
    const geo = new THREE.BufferGeometry();
    const arr = new Float32Array(count * 3);
    const data = [];
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 100;
      const y = Math.random() * 34;
      const z = (Math.random() - 0.5) * 100;
      arr[i * 3] = x; arr[i * 3 + 1] = y; arr[i * 3 + 2] = z;
      data.push({ vy: 0.5 + Math.random() * 1.1, drift: Math.random() * Math.PI * 2 });
    }
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const flake = canvasTex(64, 64, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.45, 'rgba(246,239,225,.85)');
      g.addColorStop(1, 'rgba(246,239,225,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
    const m = new THREE.PointsMaterial({ color: 0xffffff, map: flake, size: 0.75, transparent: true, opacity: 0.9, depthWrite: false, alphaTest: 0.02, sizeAttenuation: true });
    const p = new THREE.Points(geo, m);
    p.frustumCulled = false;
    world.add(p);
    snow.points = p; snow.data = data;
  }

  function buildRain() {
    const count = isMobile ? 400 : 800;
    const geo = new THREE.BufferGeometry();
    const arr = new Float32Array(count * 3);
    const data = [];
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 100;
      arr[i * 3 + 1] = Math.random() * 34;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 100;
      data.push({ vy: 12 + Math.random() * 8 });
    }
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const drop = canvasTex(16, 64, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(159,199,232,0)');
      g.addColorStop(0.6, 'rgba(159,199,232,.9)');
      g.addColorStop(1, 'rgba(159,199,232,.2)');
      ctx.fillStyle = g; ctx.fillRect(w * 0.35, 0, w * 0.3, h);
    });
    const m = new THREE.PointsMaterial({ color: 0xffffff, map: drop, size: 1.1, transparent: true, opacity: 0.7, depthWrite: false, alphaTest: 0.02 });
    const p = new THREE.Points(geo, m);
    p.frustumCulled = false;
    p.visible = false;
    world.add(p);
    rain.points = p; rain.data = data;
  }

  /* ---------------------------------------------------------------- 별 */
  function buildStars() {
    const geo = new THREE.BufferGeometry();
    const arr = [];
    for (let i = 0; i < 700; i++) {
      const r = 150 + Math.random() * 60;
      const a = Math.random() * Math.PI * 2;
      const b = Math.random() * Math.PI * 0.48;
      arr.push(Math.cos(a) * Math.sin(b) * r, Math.cos(b) * r * 0.9, Math.sin(a) * Math.sin(b) * r);
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    const m = new THREE.PointsMaterial({ color: 0xdfeef6, size: 0.7, transparent: true, opacity: 0 });
    stars = new THREE.Points(geo, m);
    world.add(stars);
  }

  /* ---------------------------------------------------------------- 신규 3개 방
     🧠 GPT 프로젝트 · 🎯 2027 만다라트 · 🗓️ 아침 9시 브리핑 — 간판·보드·데스크만
     담백하게 만들어 다른 방과 같은 톤을 유지합니다. */
  const SPECIAL_ROOMS = { gpt: 1, mandala: 1, brief: 1, rodix: 1 };

  function wallBoard(g, def, w, h, draw) {
    const tex = canvasTex(1024, Math.round(1024 * h / w), draw);
    /* 조명과 무관하게 글자가 읽히도록 발광 없는 기본 재질을 씁니다. */
    const board = box(w, h, 0.16, new THREE.MeshBasicMaterial({ map: tex }), 0, h / 2 + 0.72, -5.86);
    board.userData.interactive = true;
    board.userData.hud = true;
    board.userData.zone = def.id;
    g.add(board);
    g.add(box(w + 0.16, 0.09, 0.2, emissive(def.accent, 0.5), 0, h + 0.78, -5.86));
    return board;
  }

  function playHeading(ctx, w, title, sub) {
    ctx.fillStyle = '#f6efe1';
    ctx.textAlign = 'center';
    ctx.font = '700 46px system-ui, -apple-system, "Malgun Gothic", sans-serif';
    ctx.fillText(title, w / 2, 64);
    if (sub) {
      ctx.fillStyle = 'rgba(246,239,225,.62)';
      ctx.font = '500 26px system-ui, -apple-system, "Malgun Gothic", sans-serif';
      ctx.fillText(sub, w / 2, 104);
    }
  }

  function drawMandalaBoard(ctx, w, h) {
    ctx.fillStyle = 'rgba(24,20,34,.96)';
    ctx.fillRect(0, 0, w, h);
    playHeading(ctx, w, '2027 만다라트', '박재필 2027년 · 8대 핵심 목표');
    const goals = (D.mandala && D.mandala.goals) || [];
    const cx = w / 2, cy = h / 2 + 44, R = Math.min(w, h) * 0.3;
    ctx.strokeStyle = 'rgba(199,155,255,.45)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 78, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#c79bff';
    ctx.font = '700 34px system-ui, -apple-system, "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('박재필', cx, cy - 4);
    ctx.fillText('2027년', cx, cy + 34);
    goals.forEach((gl, i) => {
      const a = -Math.PI / 2 + (i / Math.max(1, goals.length)) * Math.PI * 2;
      const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * (R * 0.82);
      ctx.fillStyle = 'rgba(199,155,255,.16)';
      ctx.beginPath(); ctx.arc(x, y, 46, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(199,155,255,.7)'; ctx.stroke();
      ctx.fillStyle = '#f6efe1';
      ctx.font = '700 22px system-ui, -apple-system, "Malgun Gothic", sans-serif';
      ctx.fillText(String(gl.emoji || ''), x, y - 8);
      ctx.font = '600 19px system-ui, -apple-system, "Malgun Gothic", sans-serif';
      ctx.fillText(String(gl.title || '').slice(0, 7), x, y + 20);
    });
  }

  function drawGptBoard(ctx, w, h) {
    ctx.fillStyle = 'rgba(16,26,38,.96)';
    ctx.fillRect(0, 0, w, h);
    playHeading(ctx, w, 'GPT 프로젝트', 'ChatGPT에서 운영 중인 업무 프로젝트 · 영역별');
    const groups = (D.gptProjects && D.gptProjects.groups) || [];
    const top = 150, rowH = (h - top - 40) / Math.max(1, groups.length);
    ctx.textAlign = 'left';
    groups.forEach((gp, i) => {
      const y = top + i * rowH;
      ctx.fillStyle = 'rgba(143,183,255,.12)';
      ctx.fillRect(48, y, w - 96, rowH - 14);
      ctx.fillStyle = '#f6efe1';
      ctx.font = '700 27px system-ui, -apple-system, "Malgun Gothic", sans-serif';
      ctx.fillText(gp.emoji + '  ' + gp.title, 72, y + 34);
      ctx.fillStyle = 'rgba(246,239,225,.6)';
      ctx.font = '500 20px system-ui, -apple-system, "Malgun Gothic", sans-serif';
      ctx.fillText((gp.items || []).length + '개 프로젝트 · ' + (gp.items || []).slice(0, 3).join(' · '), 72, y + 62);
    });
  }

  function drawBriefBoard(ctx, w, h) {
    ctx.fillStyle = 'rgba(32,26,16,.96)';
    ctx.fillRect(0, 0, w, h);
    playHeading(ctx, w, '매일 오전 9:00 전체 회의 · 브리핑', '발표자 · 다온 (AI 비서)');
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d9b26a';
    ctx.font = '700 76px system-ui, -apple-system, "Malgun Gothic", sans-serif';
    ctx.fillText('09:00', 60, h / 2 + 24);
    ctx.fillStyle = 'rgba(246,239,225,.85)';
    ctx.font = '500 26px system-ui, -apple-system, "Malgun Gothic", sans-serif';
    const lines = ['17개 방의 어제 결과를 한 번에', '오늘 할 일 3가지 결정', '입찰 · 현장 · 갱신 · RODIX 확인'];
    lines.forEach((ln, i) => ctx.fillText('· ' + ln, 330, h / 2 - 30 + i * 38));
  }

  function drawRodixBoard(ctx, w, h) {
    ctx.fillStyle = 'rgba(34,28,16,.96)';
    ctx.fillRect(0, 0, w, h);
    playHeading(ctx, w, 'RODIX 150 사업실', '서면 1번가 비교 실증 · 보행식 진공 청소기');
    const pad = 46, gap = 22, bw = (w - pad * 2 - gap) / 2, by = 132, bh = h - by - 118;
    const cols = [
      { x: pad, label: '기존 · 빗자루', big: '30인시', sub: '10명 × 3시간', color: '#e08a7a', bg: 'rgba(168,35,47,.14)' },
      { x: pad + bw + gap, label: 'RODIX 150', big: '3인시', sub: '3명 × 1시간', color: '#8fe0b8', bg: 'rgba(47,158,126,.16)' }
    ];
    cols.forEach(c => {
      ctx.fillStyle = c.bg;
      ctx.fillRect(c.x, by, bw, bh);
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(c.x + 1, by + 1, bw - 2, bh - 2);
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(246,239,225,.72)';
      ctx.font = '600 26px system-ui, -apple-system, "Malgun Gothic", sans-serif';
      ctx.fillText(c.label, c.x + 24, by + 44);
      ctx.fillStyle = c.color;
      ctx.font = '800 76px system-ui, -apple-system, "Malgun Gothic", sans-serif';
      ctx.fillText(c.big, c.x + 24, by + bh - 34);
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(246,239,225,.6)';
      ctx.font = '500 24px system-ui, -apple-system, "Malgun Gothic", sans-serif';
      ctx.fillText(c.sub, c.x + bw - 24, by + bh - 34);
    });
    /* 하단 핵심 숫자 3개 */
    const stats = [['528만 원', 'VAT 포함'], ['73kg', '보행식 · 150L'], ['26483570', '나라장터']];
    ctx.textAlign = 'center';
    stats.forEach((s, i) => {
      const cx = w * (0.2 + i * 0.3);
      ctx.fillStyle = '#e2b25e';
      ctx.font = '800 38px system-ui, -apple-system, "Malgun Gothic", sans-serif';
      ctx.fillText(s[0], cx, h - 56);
      ctx.fillStyle = 'rgba(246,239,225,.5)';
      ctx.font = '500 21px system-ui, -apple-system, "Malgun Gothic", sans-serif';
      ctx.fillText(s[1], cx, h - 24);
    });
  }

  function specialRoom(def, g) {
    const draw = def.id === 'mandala' ? drawMandalaBoard
      : def.id === 'gpt' ? drawGptBoard
        : def.id === 'rodix' ? drawRodixBoard
          : drawBriefBoard;
    wallBoard(g, def, 6.4, 3.0, draw);
    deskL(g, 0.3, 0.7, 0);
    laptop(-0.4, 1.1, 0.9, g, 0.1, 1);
    const deskLabel = def.id === 'mandala' ? '2027 만다라트'
      : def.id === 'gpt' ? 'GPT 프로젝트'
        : def.id === 'rodix' ? 'RODIX 150 사업실' : '09:00 브리핑';
    desktop(1.3, 1.7, -0.2, g, deskLabel, 0, 0.62);
    chair(0.3, 2.1, g, Math.PI);
    planter(-5.2, 3.9, 1.0, 'monstera', g);
    planter(5.1, 3.6, 0.85, 'olive', g);
    floorLamp(-5.0, 1.8, g);
    armChair(4.3, 2.4, -Math.PI / 2.5, g, 0x3a3a33);
    armChair(-4.4, 4.6, Math.PI / 2.6, g, 0x3a3a33);
    roundTable(4.1, 4.3, 0.42, g);
    if (def.id === 'mandala') neonSign('2027', 0xc79bff, -3.6, 2.9, -5.7, 0, g, 1.4);
    if (def.id === 'gpt') neonSign('GPT', 0x8fb7ff, -3.6, 2.9, -5.7, 0, g, 1.3);
    if (def.id === 'brief') neonSign('09:00', 0xd9b26a, -3.7, 2.9, -5.7, 0, g, 1.5);
    if (def.id === 'rodix') {
      neonSign('RODIX', 0xe2b25e, -3.7, 2.9, -5.7, 0, g, 1.5);
      /* 사업실 시그니처 — 보행식 청소기 실물 크기 모형 */
      const body = box(1.5, 1.5, 1.1, mat('rodixBody', 0x2b3030, { roughness: 0.55, metalness: 0.25 }), -3.2, 0.98, 1.6);
      g.add(body);
      g.add(box(1.5, 0.12, 1.1, emissive(0xe2b25e, 0.5), -3.2, 1.78, 1.6));
      g.add(cyl(0.12, 0.12, 1.0, 10, mat('rodixHose', 0xbfc6c2, { metalness: 0.5, roughness: 0.3 }), -2.2, 1.2, 1.6));
      [-3.9, -2.5].forEach(x => {
        const wheel = cyl(0.26, 0.26, 0.14, 14, mat('rodixWheel', 0x14181a), x, 0.26, 2.2);
        wheel.rotation.z = Math.PI / 2;
        g.add(wheel);
      });
      g.add(box(0.9, 0.1, 0.1, mat('rodixBar', 0x14181a), -3.2, 0.9, 0.95));
    }
  }

  /* ---------------------------------------------------------------- 조립 */
  ZONE_DEFS.forEach(def => {
    const g = buildPlatform(def);
    if (SPECIAL_ROOMS[def.id]) specialRoom(def, g);
    else furnish(def, g);
    dressZone(g, def);
    if (!SPECIAL_ROOMS[def.id]) zoneProps(g, def);
    modernRoom(def, g);
    world.add(g);
    zones[def.id] = g;
    /* 존 이름 라벨 */
    const meta = D.zones.filter(z => z.id === def.id)[0] || { name: def.id, emoji: '•' };
    const tag = spriteLabel(meta.name, { height: 0.72, y: 4.55, bg: 'rgba(4,32,26,.78)', color: '#f6efe1', size: 48 });
    tag.position.x = 0; tag.position.z = -6.2;
    /* 이름표를 눌러도 그 방으로 이동 */
    tag.userData.interactive = true;
    tag.userData.hud = true;
    tag.userData.zone = def.id;
    tag.userData.title = meta.emoji + ' ' + meta.name;
    g.add(tag);
    zoneLabels[def.id] = tag;
  });

  buildBridges();
  buildGround();
  buildBots();
  buildSnow();
  buildRain();
  buildStars();

  /* festive: 존 사이 트리·선물 몇 개 */
  [[-22, -22], [22, -22], [-22, 22], [22, 22]].forEach(([x, z], i) => {
    tree(x, z, 1.3, festiveGroup);
    gift(x + 1.6, z + 1.2, 1.2, i % 2 ? 0xa8232f : 0x1d6b47, festiveGroup);
  });

  /* ---------------------------------------------------------------- 카메라 컨트롤 */
  const cam = {
    theta: Math.PI * 0.25,
    phi: 0.74,
    radius: 92,
    tTheta: Math.PI * 0.25,
    tPhi: 0.74,
    tRadius: 92,
    target: new THREE.Vector3(7.5, 1.6, 0),
    tTarget: new THREE.Vector3(7.5, 1.6, 0),
    autoRotate: false
  };
  let dragging = false, lastX = 0, lastY = 0, moved = 0;
  const pointers = new Map();

  const fit = (base) => {
    const a = camera.aspect || 1;
    return base * Math.min(1.9, Math.pow(1.2 / Math.max(a, 0.5), 0.65));
  };

  /* 전체 보기 거리 — 17개 방이 화면 안에 모두 들어오게, 좁은 화면은 더 멀리 */
  const fitOverview = () => {
    const a = camera.aspect || 1;
    return 114 * Math.max(1, 1.05 / Math.max(a, 0.5));
  };

  function applyCamera(dt) {
    const k = 1 - Math.exp(-(dt || 0.016) * 7);
    cam.theta += (cam.tTheta - cam.theta) * k;
    cam.phi += (cam.tPhi - cam.phi) * k;
    cam.radius += (cam.tRadius - cam.radius) * k;
    cam.target.lerp(cam.tTarget, k);
    const sp = Math.sin(cam.phi), cp = Math.cos(cam.phi);
    camera.position.set(
      cam.target.x + cam.radius * sp * Math.sin(cam.theta),
      cam.target.y + cam.radius * cp,
      cam.target.z + cam.radius * sp * Math.cos(cam.theta)
    );
    camera.lookAt(cam.target);
  }

  canvas.addEventListener('pointerdown', (e) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      dragging = true; lastX = e.clientX; lastY = e.clientY; moved = 0;
      canvas.setPointerCapture(e.pointerId);
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const pts = Array.from(pointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (canvas._pinch) {
        const ratio = canvas._pinch / dist;
        cam.tRadius = clamp(cam.tRadius * ratio, 12, 95);
      }
      canvas._pinch = dist;
      return;
    }
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    cam.tTheta -= dx * 0.006;
    cam.tPhi = clamp(cam.tPhi - dy * 0.004, 0.28, 1.36);
  });
  function endPointer(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) canvas._pinch = null;
    if (pointers.size === 0) {
      dragging = false;
      if (moved < 6) pick(e);
    }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    cam.tRadius = clamp(cam.tRadius * (1 + e.deltaY * 0.0012), 12, 95);
  }, { passive: false });

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------------------------------------------------------------- 클릭 → HUD */
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();

  function zoneInfo(zoneId) {
    const meta = D.zones.filter(z => z.id === zoneId)[0] || { name: zoneId, emoji: '•', desc: '' };
    const catMap = { control: 'field', bid: 'bid', school: 'care', care: 'care', sns: 'ai', aihub: 'ai', ceo: null, personal: null, lounge: null };
    let html = '<p>' + escHtml(meta.desc) + '</p>';

    if (zoneId === 'lounge') {
      html += '<h5>이 방의 봇</h5><ul>' + D.bots.map(b => '<li>' + b.emoji + ' ' + escHtml(b.name) + ' · ' + escHtml(b.schedule.label) + '</li>').join('') + '</ul>';
      html += '<h5>매일 오전 9:00 전체 회의 · 브리핑</h5><p>발표자 <b>다온</b>(AI 비서) — 17개 방의 어제 결과와 오늘 할 일을 09:00에 한 번에 정리합니다.</p>';
      html += '<div class="hud-links"><a href="#briefing" data-goto="briefing"><span aria-hidden="true">🗓️</span><span>오늘 9시 브리핑 보드 열기</span><span class="out" aria-hidden="true">↘</span></a>';
      html += '<a href="#mandala" data-goto="mandala"><span aria-hidden="true">🎯</span><span>2027 만다라트</span><span class="out" aria-hidden="true">↘</span></a></div>';
      html += '<h5>회의</h5><p>상단 📢 회의 소집을 누르면 12인이 이 원탁에 모입니다. 매일 09:00 회의도 같은 자리입니다.</p>';
      return html;
    }
    if (zoneId === 'personal') {
      const now = new Date();
      const dow = (now.getDay() + 6) % 7;
      const items = D.week.items.filter(x => x.dow === dow);
      html += '<h5>오늘</h5><ul>' + (items.length ? items.map(i => '<li>' + i.time + ' ' + escHtml(i.title) + '</li>').join('') : '<li>일정 없음</li>') + '</ul>';
      return html;
    }
    if (zoneId === 'ceo') {
      const c = window.WELLCOP.render ? window.WELLCOP.render.counts() : null;
      if (c) html += '<h5>현황</h5><p>진행 ' + c['진행중'] + ' · 대기 ' + c['대기'] + ' · 예정 ' + c['예정'] + ' · 완료 ' + c['완료'] + '</p>';
      html += '<h5>오늘의 우선순위</h5><ul>' + D.projects.filter(p => p.status === '진행중').slice(0, 3).map(p => '<li>' + escHtml(p.next) + '</li>').join('') + '</ul>';
      const links = D.links || [];
      if (links.length) {
        html += '<h5>빠른 링크</h5><div class="hud-links">' + links.map(l =>
          '<a href="' + escHtml(l.url) + '" target="_blank" rel="noopener noreferrer" title="' + escHtml(l.label) + ' — 새 탭에서 열기">' +
          '<span aria-hidden="true">' + escHtml(l.emoji) + '</span><span>' + escHtml(l.label) + '</span>' +
          '<span class="out" aria-hidden="true">↗</span></a>').join('') + '</div>';
      }
      return html;
    }
    if (zoneId === 'quote') {
      var q = null;
      try { q = JSON.parse(localStorage.getItem('wellcop.quote') || 'null'); } catch (e) { q = null; }
      html += '<h5>이 방에서 하는 일</h5><p>도면을 올리고 견적을 넣으면 공식 견적서(1쪽)와 설치 평면도(2쪽)가 바로 만들어집니다.</p>';
      if (q && q.form && q.form.client) {
        var cnt = Array.isArray(q.markers) ? q.markers.length : 0;
        html += '<h5>최근 작업</h5><p>' + escHtml(q.form.client) + ' · 도면 마커 ' + cnt + '개소</p>';
      }
      html += '<div class="hud-links"><a href="#quote" data-goto="quote"><span aria-hidden="true">📋</span><span>웰캅견적실 열기</span><span class="out" aria-hidden="true">↘</span></a></div>';
      return html;
    }
    if (zoneId === 'legal') {
      const R = window.WELLCOP && window.WELLCOP.renewal;
      if (R) {
        return '<p>' + escHtml(meta.desc) + '</p>' + R.hudHtml();
      }
      html += '<h5>갱신 업무</h5><p>경비업 허가 · 직접생산확인 · 입찰자격 · 도메인을 항목별 D-Day로 관리합니다.</p>';
      html += '<div class="hud-links"><a href="#renewal" data-goto="renewal"><span aria-hidden="true">🔄</span><span>갱신 업무 열기</span><span class="out" aria-hidden="true">↘</span></a>' +
        '<a href="#submit" data-goto="submit"><span aria-hidden="true">📤</span><span>제출 서류 열기</span><span class="out" aria-hidden="true">↘</span></a></div>';
      return html;
    }
    if (zoneId === 'gongsa') {
      const live = D.projects.filter(p => p.status === '진행중').slice(0, 4);
      html += '<h5>진행 중 현장</h5><ul>' + live.map(p =>
        '<li>' + escHtml(p.title) + ' — ' + p.progress + '% · ' + escHtml(ddayShort(p.due)) + '</li>').join('') + '</ul>';
      html += '<h5>공사일정 표</h5><p>현장 일정·도면·견적 자료함은 공사일정 사이트에서 최신으로 열립니다.</p>';
      html += '<div class="hud-links"><a href="https://wellcop-gongsa-schedule.sk01075577171.chatgpt.site/" target="_blank" rel="noopener noreferrer" title="웰캅 공사일정 — 새 탭에서 열기">' +
        '<span aria-hidden="true">📅</span><span>웰캅 공사일정 표 열기</span><span class="out" aria-hidden="true">↗</span></a></div>';
      return html;
    }
    if (zoneId === 'bidroom') {
      const B = window.WELLCOP && window.WELLCOP.bid;
      if (B) {
        return '<p>' + escHtml(meta.desc) + '</p>' + B.hudHtml();
      }
      html += '<h5>입찰 참여 사업</h5><p>공고·마감·개찰 상태를 D-Day로 관리합니다. 투찰 금액은 다루지 않습니다.</p>';
      html += '<div class="hud-links"><a href="#bidroom" data-goto="bidroom"><span aria-hidden="true">🎯</span><span>입찰 참여 사업 관리 전체 열기</span><span class="out" aria-hidden="true">↘</span></a></div>';
      return html;
    }
    if (zoneId === 'aihub') {
      html += '<h5>자동화 파이프라인</h5><ul>' + D.automations.map(a => '<li>' + a.emoji + ' ' + escHtml(a.name) + ' — ' + a.status + ' · ' + escHtml(a.schedule.label) + '</li>').join('') + '</ul>';
      return html;
    }
    if (zoneId === 'brief') {
      const now = new Date();
      const hm = now.getHours() * 60 + now.getMinutes();
      const state = hm >= 540 ? '오늘 09:00 브리핑 · 다음은 내일 09:00' : '오늘 09:00에 전체 회의가 있습니다';
      const B = D.briefing || { items: [] };
      html += '<h5>매일 오전 9:00 전체 회의 · 브리핑</h5><p>발표자 <b>다온</b> — ' + escHtml(state) + '</p>';
      html += '<h5>오늘 안건</h5><ul>' + (B.items || []).map(it => '<li>' + it.emoji + ' ' + escHtml(it.title) + ' — ' + escHtml(it.headline) + '</li>').join('') + '</ul>';
      html += '<div class="hud-links"><a href="#briefing" data-goto="briefing"><span aria-hidden="true">🗓️</span><span>9시 브리핑 보드 열기</span><span class="out" aria-hidden="true">↘</span></a></div>';
      return html;
    }
    if (zoneId === 'gpt') {
      const G = D.gptProjects || { groups: [] };
      html += '<h5>GPT 프로젝트</h5><p>ChatGPT에서 운영 중인 업무 프로젝트를 영역별로 모았습니다.</p>';
      html += '<ul>' + G.groups.map(gp => '<li>' + gp.emoji + ' ' + escHtml(gp.title) + ' · ' + gp.items.length + '개</li>').join('') + '</ul>';
      html += '<div class="hud-links"><a href="#gpt" data-goto="gpt"><span aria-hidden="true">🧠</span><span>GPT 프로젝트 전체 보기</span><span class="out" aria-hidden="true">↘</span></a></div>';
      return html;
    }
    if (zoneId === 'rodix') {
      const R = D.rodix || null;
      if (!R) { html += '<h5>RODIX 150 사업실</h5><p>보행식 진공 청소기 사업 — 서면 1번가 비교 실증과 2027년 계획.</p>'; }
      else {
        html += '<h5>서면 1번가 비교</h5><p>기존 ' + R.scenario.before.people + ' × ' + R.scenario.before.hours + ' = <b>' + R.scenario.before.manHours + '</b> · RODIX ' + R.scenario.after.people + ' × ' + R.scenario.after.hours + ' = <b>' + R.scenario.after.manHours + '</b> (인시 ' + R.scenario.saving.manHours + ')</p>';
        html += '<h5>핵심 숫자</h5><ul><li>' + R.price + ' (' + R.priceNote + ')</li><li>73kg · 150L · 1,900㎥/h · 70dB 이하</li><li>나라장터 ' + R.marketNo + ' · ' + R.maker + '</li></ul>';
        html += '<h5>유튜브 1편</h5><p>' + R.youtube.title + '</p>';
        html += '<h5>2027 로드맵</h5><ul>' + R.roadmap.map(q => '<li>' + q.q + ' (' + q.period + ') — ' + escHtml(q.goal) + '</li>').join('') + '</ul>';
      }
      html += '<div class="hud-links"><a href="#rodix" data-goto="rodix"><span aria-hidden="true">🧹</span><span>RODIX 150 사업실 열기</span><span class="out" aria-hidden="true">↘</span></a></div>';
      return html;
    }
    if (zoneId === 'mandala') {
      const M = D.mandala || { center: '', goals: [] };
      html += '<h5>2027 만다라트</h5><p>중심 목표 <b>' + escHtml(M.center) + '</b> · 8대 핵심 목표</p>';
      html += '<ul>' + M.goals.map(gl => '<li>' + gl.emoji + ' ' + escHtml(gl.title) + '</li>').join('') + '</ul>';
      html += '<div class="hud-links"><a href="#mandala" data-goto="mandala"><span aria-hidden="true">🎯</span><span>만다라트 열고 고치기</span><span class="out" aria-hidden="true">↘</span></a></div>';
      return html;
    }
    if (zoneId === 'care') {
      const S = D.silvercare;
      if (S) {
        html += '<h5>' + escHtml(S.brand) + '</h5><p>' + escHtml(S.slogan) + '</p>';
        html += '<h5>지금 단계</h5><p>' + escHtml(S.stage) + '</p>';
        html += '<h5>상품 라인</h5><ul>' + S.lines.map(l => '<li>' + escHtml(l.name) + ' — ' + escHtml(l.role) + '</li>').join('') + '</ul>';
        html += '<h5>이번 주 할 일</h5><ul>' + S.checks.slice(0, 4).map(c => '<li>' + escHtml(c) + '</li>').join('') + '</ul>';
      }
      html += '<div class="hud-links"><a href="#silver" data-goto="silver"><span aria-hidden="true">🧩</span><span>실버케어 사업 보드 열기</span><span class="out" aria-hidden="true">↘</span></a></div>';
      return html;
    }
    if (zoneId === 'sns') {
      html += '<h5>운영 채널</h5><ul><li>네이버 블로그 · 유튜브 쇼츠 · 틱톡 — 로그인됨, 게시·댓글 답글 가능</li><li>인스타그램 · 쓰레드 — 로그아웃(비밀번호 재설정 전에는 시도하지 않음)</li></ul>';
      html += '<h5>매일 루틴</h5><p>20:15 트렌드 콘텐츠 준비 → 20:30 게시 · 15:00 댓글 답글·이웃·팔로우(남성 계정만)</p>';
      var snsLinks = [
        { u: 'https://blog.naver.com/well4112', e: '📝', t: '네이버 블로그' },
        { u: 'https://www.youtube.com/@박재필', e: '▶️', t: '유튜브 채널' },
        { u: 'https://www.tiktok.com/@user1188813056008', e: '🎵', t: '틱톡' },
        { u: 'https://sk01075577171-ctrl.github.io/rodix150/', e: '🧹', t: 'RODIX 150 소개 페이지' }
      ];
      html += '<div class="hud-links">' + snsLinks.map(l =>
        '<a href="' + escHtml(l.u) + '" target="_blank" rel="noopener noreferrer" title="' + escHtml(l.t) + ' — 새 탭에서 열기">' +
        '<span aria-hidden="true">' + l.e + '</span><span>' + escHtml(l.t) + '</span><span class="out" aria-hidden="true">↗</span></a>').join('') + '</div>';
      return html;
    }
    const cat = catMap[zoneId];
    if (cat) {
      const list = D.projects.filter(p => p.cat === cat);
      html += '<h5>이 방의 프로젝트</h5><ul>' + list.map(p => '<li>' + escHtml(p.title) + ' — ' + p.status + ' · ' + p.progress + '%</li>').join('') + '</ul>';
      html += '<h5>다음 할 일</h5><p>' + escHtml(list[0] ? list[0].next : '-') + '</p>';
      if (zoneId === 'bid') {
        html += '<div class="hud-links"><a href="#bidroom" data-goto="bidroom">' +
          '<span aria-hidden="true">🎯</span><span>입찰 참여 사업 관리 열기</span><span class="out" aria-hidden="true">↘</span></a>' +
          '<a href="#ict" data-goto="ict"><span aria-hidden="true">📡</span><span>정보통신설비 유지보수 영업 보기</span><span class="out" aria-hidden="true">↘</span></a></div>';
      }
    }
    return html;
  }

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function ddayShort(iso) {
    if (!iso) return '일정 미정';
    const p = String(iso).split('-');
    if (p.length !== 3) return iso;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    const v = Math.round((d.getTime() - today.getTime()) / 86400000);
    if (v === 0) return 'D-DAY';
    return v > 0 ? 'D-' + v : 'D+' + Math.abs(v);
  }

  let hudZoneId = null;
  function showHud(zoneId, title) {
    const hud = $('world-hud');
    if (!hud) return;
    hudZoneId = zoneId;
    const meta = D.zones.filter(z => z.id === zoneId)[0];
    $('hud-title').textContent = title || (meta ? meta.emoji + ' ' + meta.name : '존 정보');
    $('hud-body').innerHTML = zoneInfo(zoneId);
    hud.classList.add('show');
    $('hud-body').querySelectorAll('[data-goto]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var t = document.getElementById(a.getAttribute('data-goto'));
        if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
        hud.classList.remove('show');
      });
    });
  }

  function pick(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(world.children, true);
    /* 방 안의 가구·바닥·이름표 어디를 눌러도 그 방으로 갑니다.
       존 표시(userData.zone)가 없는 물체(눈·다리 등)는 맞은 지점이 어느 방 위인지로 판단합니다. */
    for (let i = 0; i < hits.length; i++) {
      let o = hits[i].object, zone = null, title = null;
      while (o && o !== world) {
        if (o.userData.zone) { zone = o.userData.zone; title = o.userData.title || title; break; }
        o = o.parent;
      }
      if (!zone) zone = zoneAt(hits[i].point);
      if (zone) {
        focusZone(zone, true);
        showHud(zone, title || undefined);
        return;
      }
    }
  }

  function zoneAt(point) {
    /* 방 안쪽(반폭 6.7)만 인정 — 방 사이 다리·바닥을 눌렀을 때 엉뚱한 방이 잡히지 않게 */
    let best = null, bestDist = 6.8;
    ZONE_DEFS.forEach(def => {
      const c = zoneCenter(def);
      const d = Math.hypot(point.x - c.x, point.z - c.z);
      if (d < bestDist) { bestDist = d; best = def.id; }
    });
    return best;
  }

  /* ---------------------------------------------------------------- 존 이동 */
  function setLabels(onlyId) {
    Object.keys(zoneLabels).forEach(k => { zoneLabels[k].visible = !onlyId || k === onlyId; });
  }

  function focusZone(id, silent, snap) {
    const def = ZONE_DEFS.filter(z => z.id === id)[0];
    if (!def) return;
    currentZoneId = id;
    travel.onArrive = null;
    const c = zoneCenter(def);
    cam.tTarget.set(c.x, 1.4, c.z);
    cam.tRadius = fit(17.5);
    cam.tPhi = 0.86;
    cam.tTheta = def.col === 0 ? 0.6 : (def.col === 2 ? -0.6 : 0.0);
    if (snap) {
      cam.target.copy(cam.tTarget);
      cam.radius = cam.tRadius;
      cam.phi = cam.tPhi;
      cam.theta = cam.tTheta;
    }
    /* 아바타도 같은 방으로 — 산책 중이었다면 산책을 풀고 따라오게 합니다. */
    if (walkMode) setWalkMode(false);
    if (!(meetingMode && id === 'lounge')) moveAvatarTo(def, snap);
    setLabels(id);
    if (!silent) showHud(id);
    markZoneButtons(id);
  }

  /* ---------------------------------------------------------------- 좌/우 방 이동
     ◀ 이전 방 / ▶ 다음 방 — 17개 방을 ZONE_ORDER 순서로 하나씩 옵니다.
     아바타가 실제로 걸어가고(updateWalk 의 travel), 도착한 뒤에 그 방 HUD 가 열립니다.
     방을 아직 고르지 않았으면 아바타가 서 있는 자리에서 가장 가까운 방을 기준으로 잡습니다. */
  function zoneTitle(id) {
    const meta = D.zones.filter(z => z.id === id)[0];
    return meta ? meta.emoji + ' ' + meta.name : undefined;
  }

  function markZoneButtons(id) {
    document.querySelectorAll('#zone-warp [data-zone]').forEach(b => {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-zone') === id));
    });
    const label = $('zone-step-now');
    if (label) {
      const i = ZONE_ORDER.indexOf(id);
      const meta = D.zones.filter(z => z.id === id)[0];
      label.textContent = (i >= 0 ? (i + 1) + '/' + ZONE_ORDER.length + ' · ' : '') + (meta ? meta.name : '');
    }
  }

  function nearestZone() {
    let best = ZONE_ORDER[0], bestDist = Infinity;
    ZONE_DEFS.forEach(def => {
      const c = zoneCenter(def);
      const d = Math.hypot(jp.position.x - c.x, jp.position.z - c.z);
      if (d < bestDist) { bestDist = d; best = def.id; }
    });
    return best;
  }

  /** 이 방으로 걸어가고, 도착하면 HUD 를 연다. */
  function walkToZone(id) {
    if (ZONE_ORDER.indexOf(id) < 0) return;
    focusZone(id, true);
    const title = zoneTitle(id);
    if (travel.active) {
      travel.onArrive = function () { showHud(id, title); };
    } else {
      showHud(id, title);
    }
    markZoneButtons(id);
  }

  /** dir: +1 다음 방, -1 이전 방 (끝에서 처음으로 이어집니다) */
  function stepZone(dir) {
    if (!ZONE_ORDER.length) return;
    const base = currentZoneId && ZONE_ORDER.indexOf(currentZoneId) >= 0 ? ZONE_ORDER.indexOf(currentZoneId) : ZONE_ORDER.indexOf(nearestZone());
    const next = ZONE_ORDER[(base + (dir < 0 ? -1 : 1) + ZONE_ORDER.length) % ZONE_ORDER.length];
    walkToZone(next);
  }

  function overview() {
    setLabels(null);
    const xs = ZONE_DEFS.map(d => (d.col - 1) * SPACING);
    const zs = ZONE_DEFS.map(d => (d.row - 1) * SPACING);
    const cx = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
    const cz = (Math.min.apply(null, zs) + Math.max.apply(null, zs)) / 2;
    cam.tTarget.set(cx, 1.6, cz);
    cam.tRadius = fitOverview();
    cam.tPhi = 0.74;
    cam.tTheta = Math.PI * 0.25;
    /* ‘전체 보기’는 한 번에 맞춰 보여 줍니다(긴 카메라 이동 없이). */
    cam.target.set(cx, 1.6, cz);
    cam.radius = cam.tRadius;
    cam.phi = cam.tPhi;
    cam.theta = cam.tTheta;
    setLabels(null);
    const hud = $('world-hud');
    if (hud) hud.classList.remove('show');
    document.querySelectorAll('#zone-warp [data-zone]').forEach(b => b.setAttribute('aria-pressed', 'false'));
    const nowLabel = $('zone-step-now');
    if (nowLabel) nowLabel.textContent = ZONE_ORDER.length + '개 방';
  }

  /* ---------------------------------------------------------------- 조명 무드 */
  function applyMood(i) {
    moodIndex = i % MOODS.length;
    const m = MOODS[moodIndex];
    scene.background = new THREE.Color(m.bg);
    scene.fog.color = new THREE.Color(m.fog);
    hemi.color = new THREE.Color(m.sky);
    hemi.groundColor = new THREE.Color(m.ground);
    hemi.intensity = 0.55 + m.amb;
    sun.color = new THREE.Color(m.sun);
    sun.intensity = m.sunI;
    ambient.intensity = m.amb;
    if (stars) stars.material.opacity = m.stars;
    loungeLight.intensity = m.stars > 0.4 ? 1.5 : 0.9;
    const btn = document.querySelector('[data-world=lights]');
    if (btn) btn.textContent = '💡 ' + m.name;
  }

  /* ---------------------------------------------------------------- 날씨 */
  function setWeatherUI(icon, text) {
    const w = $('weather-icon'), t = $('weather-text');
    if (w) w.textContent = icon;
    if (t) t.textContent = text;
    const h = $('hdr-weather');
    if (h) h.textContent = icon + ' ' + text;
  }

  function applyWeather(code, temp) {
    const c = Number(code);
    let icon = '☁️', label = '흐림', rainOn = false;
    if (c === 0) { icon = '☀️'; label = '맑음'; }
    else if (c === 1 || c === 2) { icon = '🌤️'; label = '구름 조금'; }
    else if (c === 3) { icon = '☁️'; label = '흐림'; }
    else if (c === 45 || c === 48) { icon = '🌫️'; label = '안개'; }
    else if (c >= 51 && c <= 67) { icon = '🌧️'; label = '비'; rainOn = true; }
    else if (c >= 71 && c <= 77) { icon = '❄️'; label = '눈'; }
    else if (c >= 80 && c <= 82) { icon = '🌦️'; label = '소나기'; rainOn = true; }
    else if (c >= 85 && c <= 86) { icon = '🌨️'; label = '눈'; }
    else if (c >= 95) { icon = '⛈️'; label = '뇌우'; rainOn = true; }
    const suffix = (temp !== null && temp !== undefined && !isNaN(temp)) ? ' ' + Math.round(temp) + '°' : '';
    setWeatherUI(icon, '양산 ' + label + suffix);
    rain.active = rainOn;
    if (rain.points) rain.points.visible = rainOn;
    if (rainOn) { applyMood(1); }
  }

  function fetchWeather() {
    const lat = 35.3087, lon = 129.0073;
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
      '&current=temperature_2m,weather_code,is_day&timezone=Asia%2FSeoul';
    const ctrl = window.AbortController ? new AbortController() : null;
    const timer = setTimeout(() => { if (ctrl) ctrl.abort(); }, 9000);
    fetch(url, ctrl ? { signal: ctrl.signal } : {})
      .then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(j => {
        clearTimeout(timer);
        const cur = j.current || {};
        applyWeather(cur.weather_code, cur.temperature_2m);
      })
      .catch(() => {
        clearTimeout(timer);
        /* 폴백: wttr.in */
        fetch('https://wttr.in/Yangsan?format=j1')
          .then(r => { if (!r.ok) throw new Error('http'); return r.json(); })
          .then(j => {
            const cur = j.current_condition && j.current_condition[0];
            if (!cur) throw new Error('empty');
            const desc = String(cur.weatherDesc && cur.weatherDesc[0] && cur.weatherDesc[0].value || '');
            const temp = Number(cur.temp_C);
            const isRain = /rain|shower|drizzle|thunder/i.test(desc);
            const isSnow = /snow|sleet|blizzard/i.test(desc);
            const icon = isSnow ? '❄️' : (isRain ? '🌧️' : (/cloud|overcast|mist|fog/i.test(desc) ? '☁️' : '☀️'));
            const ko = /thunder/i.test(desc) ? '뇌우' :
              isSnow ? '눈' : /drizzle/i.test(desc) ? '이슬비' : isRain ? '비' :
              /partial|partly/i.test(desc) ? '구름 조금' :
              /overcast/i.test(desc) ? '흐림' : /cloud/i.test(desc) ? '구름 많음' :
              /mist|fog|haze/i.test(desc) ? '안개' :
              /clear|sunny/i.test(desc) ? '맑음' : '맑음';
            setWeatherUI(icon, '양산 ' + ko + (isNaN(temp) ? '' : ' ' + Math.round(temp) + '°'));
            rain.active = isRain && !isSnow;
            if (rain.points) rain.points.visible = rain.active;
          })
          .catch(() => setWeatherUI('🌤️', '양산 · 날씨 확인 불가'));
      });
  }

  /* ---------------------------------------------------------------- UI 버튼 */
  function initUi() {
    document.querySelectorAll('[data-world]').forEach(btn => {
      btn.addEventListener('click', () => {
        const act = btn.getAttribute('data-world');
        if (act === 'rotate') {
          cam.autoRotate = !cam.autoRotate;
          btn.setAttribute('aria-pressed', String(cam.autoRotate));
          btn.textContent = cam.autoRotate ? '⏸ 자동 회전' : '🔄 자동 회전';
        }
        if (act === 'lights') { applyMood(moodIndex + 1); }
        if (act === 'walk') {
          setWalkMode(!walkMode);
          if (!walkMode) travel.active = false;
          if (walkMode) {
            travel.active = false;
            cam.tTarget.set(jp.position.x, 1.2, jp.position.z);
            cam.tRadius = 16;
          }
        }
        if (act === 'fullscreen') toggleFullscreen();
        if (act === 'prev') stepZone(-1);
        if (act === 'next') stepZone(1);
      });
    });

    const warp = $('zone-warp');
    if (warp) {
      warp.innerHTML = '<button class="wbtn" type="button" data-overview="1">🗺️ 전체</button>' +
        D.zones.map(z => '<button class="wbtn" type="button" data-zone="' + z.id + '">' + z.emoji + ' ' + escHtml(z.name) + '</button>').join('');
      warp.querySelectorAll('[data-zone]').forEach(b => {
        b.addEventListener('click', () => {
          /* 방 목록 버튼도 좌/우 버튼과 같은 방식 — 걸어가서 도착하면 HUD 가 열립니다. */
          walkToZone(b.getAttribute('data-zone'));
        });
      });
      warp.querySelector('[data-overview]').addEventListener('click', overview);
    }

    const close = $('hud-close');
    if (close) close.addEventListener('click', () => {
      const hud = $('world-hud');
      if (hud) hud.classList.remove('show');
    });

    /* 조이스틱 */
    const joy = $('joystick'), stick = $('joystick-stick');
    if (joy && stick) {
      let active = false;
      joy.addEventListener('pointerdown', (e) => { active = true; joy.setPointerCapture(e.pointerId); moveStick(e); });
      joy.addEventListener('pointermove', (e) => { if (active) moveStick(e); });
      joy.addEventListener('pointerup', () => { active = false; joyX = joyY = 0; stick.style.transform = ''; });
      joy.addEventListener('pointercancel', () => { active = false; joyX = joyY = 0; stick.style.transform = ''; });
      function moveStick(e) {
        const r = joy.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        joyX = clamp(dx, -1, 1); joyY = clamp(dy, -1, 1);
        stick.style.transform = 'translate(' + (joyX * 22) + 'px,' + (joyY * 22) + 'px)';
      }
    }

    /* 키보드 산책 + 좌/우 방 이동
       산책 모드일 때는 ← → 가 좌우 걷기, 아닐 때는 이전 방/다음 방입니다. */
    window.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
      if (!walkMode && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault();
        stepZone(e.key === 'ArrowRight' ? 1 : -1);
        return;
      }
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') keys.up = 1;
      if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') keys.down = 1;
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keys.left = 1;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keys.right = 1;
    });
    window.addEventListener('keyup', (e) => {
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') keys.up = 0;
      if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') keys.down = 0;
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keys.left = 0;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keys.right = 0;
    });

    window.addEventListener('wellcop:meeting', (e) => {
      const active = !!(e.detail && e.detail.active);
      meetingMode = active;
      if (active) {
        travel.active = false;
        setWalkMode(false);
        jp.position.set(0, 0, 4.1);
        jp.rotation.y = Math.PI;
        jeolmi.position.set(1.5, 0, 3.7);
        cam.tTarget.set(0, 1.3, 0);
        cam.tRadius = fit(21);
        cam.tPhi = 0.78;
        cam.tTheta = 0.12;
        showHud('lounge', '🫖 티타임 라운지 · 회의 중');
      } else {
        jp.position.set(0.4, 0, 3.4);
        jeolmi.position.set(1.9, 0, 3.6);
      }
    });
    window.addEventListener('wellcop:focusbot', (e) => {
      const id = e.detail && e.detail.bot;
      const bot = D.bots.filter(b => b.id === id)[0];
      if (bot) focusZone(bot.zone, true);
    });
  }

  function toggleFullscreen() {
    const el = $('world-shell');
    if (!document.fullscreenElement) {
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) req.call(el).catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  }

  /* ---------------------------------------------------------------- 산책 */
  let joyX = 0, joyY = 0;
  const keys = { up: 0, down: 0, left: 0, right: 0 };
  const walker = { pos: jp.position.clone(), rot: Math.PI, speed: 6.4, bob: 0 };

  function setWalkMode(on) {
    walkMode = !!on;
    const btn = document.querySelector('[data-world="walk"]');
    if (btn) btn.setAttribute('aria-pressed', String(walkMode));
    const joy = $('joystick');
    if (joy) joy.classList.toggle('show', walkMode && window.matchMedia('(pointer: coarse)').matches);
  }

  function updateWalk(dt) {
    /* 방 이동 중 — 정해진 시간 동안 목표 지점까지 부드럽게 걸어갑니다. */
    if (travel.active) {
      travel.t = Math.min(1, travel.t + dt / travel.dur);
      const e = travel.t * travel.t * (3 - 2 * travel.t);
      jp.position.x = travel.from.x + (travel.to.x - travel.from.x) * e;
      jp.position.z = travel.from.z + (travel.to.z - travel.from.z) * e;
      const moving = travel.t < 1;
      const ddx = travel.to.x - travel.from.x, ddz = travel.to.z - travel.from.z;
      const want = moving && Math.hypot(ddx, ddz) > 0.5 ? Math.atan2(ddx, ddz) : travel.facing;
      let turn = want - jp.rotation.y;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      jp.rotation.y += turn * Math.min(1, dt * 9);
      jp.position.y = moving ? Math.abs(Math.sin(travel.t * Math.PI * 3.2)) * 0.09 : 0;
      const arms = jp.userData.arms || [];
      arms.forEach((a, i) => {
        a.rotation.x = moving ? Math.sin(travel.t * Math.PI * 3.2 + i * Math.PI) * 0.5 : 0;
      });
      if (!moving) {
        travel.active = false;
        jp.position.set(travel.to.x, 0, travel.to.z);
        jp.rotation.y = travel.facing;
        /* 도착 — 좌/우 버튼으로 왔다면 이제 그 방 HUD 를 엽니다. */
        const onArrive = travel.onArrive;
        travel.onArrive = null;
        if (onArrive) onArrive();
      }
      return;
    }

    const forward = (keys.up ? 1 : 0) - (keys.down ? 1 : 0) - joyY;
    const strafe = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + joyX;
    if (!walkMode || (!forward && !strafe)) {
      /* 대기 시 가벼운 호흡 */
      jp.position.y = Math.sin(performance.now() * 0.0016) * 0.02;
      return;
    }
    const azimuth = cam.theta;
    const speed = walker.speed * dt;
    const dirX = Math.sin(azimuth) * forward + Math.cos(azimuth) * strafe;
    const dirZ = Math.cos(azimuth) * forward - Math.sin(azimuth) * strafe;
    const len = Math.hypot(dirX, dirZ) || 1;
    const nx = clamp(jp.position.x + (dirX / len) * speed, -26, 26);
    const nz = clamp(jp.position.z + (dirZ / len) * speed, -26, 26);
    jp.position.x = nx;
    jp.position.z = nz;
    walker.bob += dt * 9;
    jp.position.y = Math.abs(Math.sin(walker.bob)) * 0.1;
    jp.rotation.y = Math.atan2(dirX, dirZ);
    const arms = jp.userData.arms || [];
    arms.forEach((a, i) => { a.rotation.x = Math.sin(walker.bob + i * Math.PI) * 0.6; });
    jeolmi.position.x += (jp.position.x + 1.1 - jeolmi.position.x) * 0.08;
    jeolmi.position.z += (jp.position.z + 0.9 - jeolmi.position.z) * 0.08;
    jeolmi.position.y = 0.2 + Math.sin(performance.now() * 0.003) * 0.12;
    if (walkMode) {
      cam.tTarget.set(jp.position.x, 1.2, jp.position.z);
    }
  }

  /* ---------------------------------------------------------------- 봇 애니메이션 */
  function updateBots(dt, t) {
    const tableSlots = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      tableSlots.push(new THREE.Vector3(Math.cos(a) * 4.6, 0, Math.sin(a) * 4.6));
    }
    botMeshes.forEach((b, i) => {
      let target = b.target;
      if (meetingMode) {
        target = tableSlots[i];
        b.mesh.rotation.y = Math.atan2(0 - b.mesh.position.x, 0 - b.mesh.position.z);
      } else {
        if (b.wait > 0) {
          b.wait -= dt;
          b.mesh.position.y = Math.sin(t * 2 + b.phase) * 0.05;
          b.body.scale.y = 1 + Math.sin(t * 3 + b.phase) * 0.06;
        } else {
          const dx = b.target.x - b.mesh.position.x;
          const dz = b.target.z - b.mesh.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.25) {
            /* 새 목적지 */
            const zone = zones[b.data.zone] || zones.ceo;
            const off = BOT_OFFSETS[(i + Math.floor(Math.random() * 4)) % BOT_OFFSETS.length];
            b.target = new THREE.Vector3(
              zone.position.x + off[0] * 0.8,
              0,
              zone.position.z + off[1] * 0.8
            );
            b.wait = 1.2 + Math.random() * 3.2;
            b.body.scale.y = 1;
          } else {
            const step = b.speed * dt;
            b.mesh.position.x += (dx / dist) * step;
            b.mesh.position.z += (dz / dist) * step;
            b.mesh.rotation.y = Math.atan2(dx, dz);
            b.mesh.position.y = Math.abs(Math.sin(t * 6 + b.phase)) * 0.06;
          }
        }
        /* 업무 모션: 가끔 제자리 회전 */
        if (Math.sin(t * 0.7 + b.phase) > 0.985) {
          b.mesh.rotation.y += dt * 2.2;
        }
      }
      if (meetingMode) {
        const d = Math.hypot(target.x - b.mesh.position.x, target.z - b.mesh.position.z);
        if (d > 0.2) {
          b.mesh.position.x += (target.x - b.mesh.position.x) * Math.min(1, dt * 1.8);
          b.mesh.position.z += (target.z - b.mesh.position.z) * Math.min(1, dt * 1.8);
        }
        b.mesh.position.y = 0.1 + Math.sin(t * 2 + i) * 0.04;
      }
    });
  }
  let meetingMode = false;

  /* ---------------------------------------------------------------- 눈 애니메이션 */
  function updateSnow(dt, t) {
    if (snow.points) {
      const pos = snow.points.geometry.attributes.position;
      for (let i = 0; i < snow.data.length; i++) {
        let y = pos.getY(i) - snow.data[i].vy * dt;
        let x = pos.getX(i) + Math.sin(t * 0.6 + snow.data[i].drift) * dt * 0.55;
        if (y < 0) { y = 34; x = (Math.random() - 0.5) * 100; }
        pos.setY(i, y);
        pos.setX(i, x);
      }
      pos.needsUpdate = true;
    }
    if (rain.points && rain.points.visible) {
      const pos = rain.points.geometry.attributes.position;
      for (let i = 0; i < rain.data.length; i++) {
        let y = pos.getY(i) - rain.data[i].vy * dt;
        if (y < 0) y = 34;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
  }

  /* ---------------------------------------------------------------- 리사이즈 */
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', () => { clearTimeout(resize._t); resize._t = setTimeout(resize, 160); });
  if (window.ResizeObserver) new ResizeObserver(resize).observe(container);
  resize();

  /* ---------------------------------------------------------------- 루프 */
  const clock = new THREE.Clock();
  let frames = 0;

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    if (cam.autoRotate) cam.tTheta += dt * 0.06;
    applyCamera(dt);
    updateWalk(dt);
    updateBots(dt, t);
    updateSnow(dt, t);

    /* 다온 둥둥 */
    if (!walkMode) {
      jeolmi.position.y = 0.12 + Math.sin(t * 1.6) * 0.09;
      jeolmi.rotation.y = Math.sin(t * 0.5) * 0.3;
      jeolmi.position.x = jp.position.x + 1.9 + Math.sin(t * 0.7) * 0.25;
      jeolmi.position.z = jp.position.z + 0.2 + Math.cos(t * 0.6) * 0.25;
    }
    loungeLight.position.y = 5.2 + Math.sin(t * 0.8) * 0.12;

    renderer.render(scene, camera);

    frames += 1;
    if (frames === 2 && loading) loading.style.display = 'none';
  }

  /* ---------------------------------------------------------------- 시작 */
  applyMood(0);
  /* 16개 방 전체가 한 화면에 들어오도록 중심과 거리를 잡고 시작합니다. */
  overview();
  initUi();
  fetchWeather();
  animate();

  /* 공개 API */
  window.WELLCOP.world = {
    render: () => { applyCamera(1); renderer.render(scene, camera); },
    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures }),
    focusZone: focusZone,
    overview: overview,
    /* 검증·연동용: 지금 아바타가 선 자리와 카메라가 보는 곳 */
    avatar: () => ({ x: Math.round(jp.position.x * 100) / 100, z: Math.round(jp.position.z * 100) / 100, moving: travel.active }),
    focus: () => ({ x: Math.round(cam.tTarget.x * 100) / 100, z: Math.round(cam.tTarget.z * 100) / 100 }),
    hudZone: () => hudZoneId,
    currentZone: () => currentZoneId,
    stepZone: stepZone,
    walkToZone: walkToZone,
    zoneLabelPoint: (id) => {
      const tag = zoneLabels[id];
      if (!tag) return null;
      const p = tag.getWorldPosition(new THREE.Vector3()).project(camera);
      return { x: (p.x * 0.5 + 0.5), y: (-p.y * 0.5 + 0.5) };
    },
    zonePoint: (id, dz) => {
      const def = ZONE_DEFS.filter(z => z.id === id)[0];
      if (!def) return null;
      const c = zoneCenter(def);
      const p = new THREE.Vector3(c.x, 0, c.z + (dz == null ? 2.6 : dz)).project(camera);
      return { x: (p.x * 0.5 + 0.5), y: (-p.y * 0.5 + 0.5) };
    },
    setMeeting: (v) => { meetingMode = !!v; },
    setMood: applyMood,
    isWalk: () => walkMode
  };
})();
