/* 가상 사찰(pages/vr.html) — 3D 진성사 경내를 순례자 캐릭터로 걸어 다니는 가상 순례 (three.js: js/lib/three.min.js)
   · 배치·구도는 images/사찰_전경_바다_항공.jpg 를 따름: 산 중턱의 경내, 양옆 화강암 봉우리, 계곡 너머 바다와 섬
   · 바닥을 누르면 그곳까지 걸어감 · 끌면 둘러봄 · 휠/두 손가락으로 확대·축소 · 키보드 화살표/WASD
   · 대웅전 · 관음전 · 산신각은 눌러서 법당 안으로 들어감 (법당마다 실제 내부처럼 꾸민 따로 된 공간)
   · 범종각은 돌 기단 계단으로 올라가 종 앞에 섬
   방향: x = 오른쪽, z = 입구 쪽(앞), y = 위. 입구(앞)에서 안쪽(-z)으로 걸으면 정면에 계곡과 바다가 보임 */
(() => {
  const stage = document.getElementById('temple');
  const cv = document.getElementById('v3-cv');
  if (!stage || !cv) return;
  const $ = id => document.getElementById(id);
  const startEl = $('v3-start'), cardEl = $('v3-card'), listEl = $('v3-list'), toastEl = $('v3-toast'), outBtn = $('v3-out');
  const IMG = '../images/';
  const PHONE = window.matchMedia('(max-width: 47.5em)').matches;
  if (window.matchMedia('(hover: none)').matches) $('v3-help').textContent = '바닥 누르기 · 끌어서 둘러보기 · 두 손가락으로 확대/축소';

  const fail = () => { $('v3-fail').hidden = false; startEl.hidden = true; };
  if (!window.THREE) { fail(); return; }
  const T = window.THREE;
  T.ColorManagement.legacyMode = false;   // 색을 실제 빛 계산에 맞게 다룸 (고화질)
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas: cv, antialias: true }); } catch (e) { fail(); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, PHONE ? 1.75 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;   // 영화처럼 부드러운 밝기·색
  renderer.toneMappingExposure = 1.05;
  const pmrem = new T.PMREMGenerator(renderer);
  // 주변 빛(환경광): 금빛 불상·피부·옷에 은은한 반사와 그늘을 줌
  function makeEnv(top, hor, bot, panels) {
    const s = new T.Scene(), g = new T.SphereGeometry(10, 32, 16), p = g.attributes.position, col = [];
    const cT = new T.Color(top), cH = new T.Color(hor), cB = new T.Color(bot), c = new T.Color();
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10; c.copy(cH).lerp(y > 0 ? cT : cB, Math.abs(y)); col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    panels.forEach(([x, y, z, w, h, cc]) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: cc, side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); });
    const t = pmrem.fromScene(s, .03).texture; g.dispose(); return t;
  }
  const ENV_OUT = makeEnv(0xCFE0EA, 0xE6E0D0, 0x55553F, [[5, 8, 5, 6, 6, 0xFFFFFF]]);
  const camera = new T.PerspectiveCamera(55, 1, 0.1, 1800);

  /* ── 그림 무늬(캔버스로 만드는 질감) ── */
  function canvasTex(w, h, draw, rx = 1, ry = 1) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 8;
    t.encoding = T.sRGBEncoding;
    return t;
  }
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const pickOf = a => a[Math.floor(rnd() * a.length)];
  const stoneTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8E8B84'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) {
      let x = r % 2 ? -40 : 0;
      while (x < w) {
        const sw = 60 + rnd() * 40, v = Math.round(150 + rnd() * 40);
        g.fillStyle = `rgb(${v},${v - 4},${v - 12})`;
        g.fillRect(x + 3, r * h / 4 + 3, sw - 6, h / 4 - 6);
        x += sw;
      }
    }
  }, 1, 8);
  const sandTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#CBB892'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.fillStyle = ['#BDA982', '#D6C6A2', '#B39F78', '#C4B08A'][i % 4]; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  }, 14, 12);
  const roofTex = (base, dark, light) => canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    g.fillStyle = dark; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 5, h);
    g.fillStyle = light; for (let x = 8; x < w; x += 16) g.fillRect(x, 0, 2, h);
  });
  const doorTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#B9874E'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#7A522A'; g.lineWidth = 3;
    for (let i = 0; i <= w; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
    g.lineWidth = 8; g.strokeRect(0, 0, w, h); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
  });
  function signTex(text) {
    return canvasTex(512, 160, (g, w, h) => {
      g.fillStyle = '#2A2420'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#C9A24D'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#E8C977'; g.font = `700 ${text.length > 4 ? 64 : 78}px "Noto Serif KR", serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, w / 2, h / 2 + 4);
    });
  }
  // 법당 안: 마루 · 단청 천장 · 단청 보 · 꽃살 창(빛이 비침) · 불단 조각
  const plankTex = canvasTex(256, 256, (g, w, h) => {
    for (let y = 0; y < h; y += 32) {
      let x = (y / 32) % 2 ? -60 : 0;
      while (x < w) {
        const pw = 90 + rnd() * 70, v = rnd() * 22;
        g.fillStyle = `rgb(${128 + v},${84 + v * .7},${52 + v * .4})`;
        g.fillRect(x, y, pw, 32);
        g.fillStyle = 'rgba(90,52,26,.55)'; g.fillRect(x, y, 2, 32); g.fillRect(x, y + 30, pw, 2);
        x += pw;
      }
    }
  }, 6, 5);
  const ceilTex = (bg, ring) => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#9A3A2C'; g.fillRect(0, 0, w, 14); g.fillRect(0, 0, 14, h);
    g.fillStyle = '#E8C977'; g.fillRect(0, 14, w, 3); g.fillRect(14, 0, 3, h);
    const cx = w / 2 + 7, cy = h / 2 + 7;
    [[86, ring], [70, '#F4EBD8'], [56, '#2F5E8A'], [42, '#B5452F'], [24, '#E8C977']].forEach(([r, c]) => { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); });
    g.fillStyle = '#F4EBD8';
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.beginPath(); g.ellipse(cx + Math.cos(a) * 50, cy + Math.sin(a) * 50, 13, 7, a, 0, 7); g.fill(); }
  }, 1, 1);
  const beamTex = canvasTex(512, 64, (g, w, h) => {
    g.fillStyle = '#2F7A6A'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 128) {
      ['#B5452F', '#F4EBD8', '#2F5E8A', '#E8C977', '#B5452F'].forEach((c, i) => { g.fillStyle = c; g.fillRect(x + 6 + i * 7, 6, 5, h - 12); g.fillRect(x + 122 - i * 7 - 5, 6, 5, h - 12); });
      g.fillStyle = '#F4EBD8'; g.beginPath(); g.arc(x + 64, h / 2, 20, 0, 7); g.fill();
      g.fillStyle = '#B5452F'; g.beginPath(); g.arc(x + 64, h / 2, 13, 0, 7); g.fill();
      g.fillStyle = '#E8C977'; g.beginPath(); g.arc(x + 64, h / 2, 6, 0, 7); g.fill();
    }
    g.fillStyle = '#1E4F48'; g.fillRect(0, 0, w, 4); g.fillRect(0, h - 4, w, 4);
  }, 3, 1);
  const latticeTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#FFF3D8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8B5A2B'; g.lineWidth = 4;
    for (let i = -w; i < w * 2; i += 22) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); }
    g.lineWidth = 10; g.strokeStyle = '#6B3E1E'; g.strokeRect(0, 0, w, h);
  }, 1, 1);
  const altarTex = (base, trim) => canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let x = 8; x < w; x += 62) {
      g.strokeStyle = trim; g.lineWidth = 4; g.strokeRect(x, 14, 54, h - 28);
      g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x + 8, 22, 38, h - 44);
      g.strokeStyle = trim; g.lineWidth = 2; g.beginPath(); g.ellipse(x + 27, h / 2, 12, 22, 0, 0, 7); g.stroke();
    }
    g.fillStyle = trim; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6);
  }, 3, 1);
  // 후불탱화: 가운데 부처님과 둘레의 보살·제자들
  const tangTex = canvasTex(1024, 600, (g, w, h) => {
    g.fillStyle = '#7A2A20'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#C9A24D'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
    g.fillStyle = '#5E1F18'; g.fillRect(24, 24, w - 48, h - 48);
    for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(244,235,216,.18)'; g.beginPath(); g.ellipse(rnd() * w, rnd() * h * .3 + 40, 50, 14, 0, 0, 7); g.fill(); }
    const fig = (x, y, s, robe, halo) => {
      g.fillStyle = halo; g.beginPath(); g.arc(x, y - s * 1.1, s * .55, 0, 7); g.fill();
      g.fillStyle = robe; g.beginPath(); g.moveTo(x - s * .7, y + s * .9); g.quadraticCurveTo(x, y - s * 1.2, x + s * .7, y + s * .9); g.fill();
      g.fillStyle = '#E9C68A'; g.beginPath(); g.arc(x, y - s * 1.1, s * .26, 0, 7); g.fill();
      g.fillStyle = '#2B2C36'; g.beginPath(); g.arc(x, y - s * 1.2, s * .2, Math.PI, 0); g.fill();
    };
    // 둘레 인물들
    const robes = ['#2F7A6A', '#B5452F', '#2F5E8A', '#E8C977', '#F4EBD8'], halos = ['#3F7F5A', '#2F5E8A', '#C9A24D'];
    for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) {
      const x = 70 + i * 110 + (row % 2) * 30, y = 140 + row * 118;
      if (Math.abs(x - w / 2) < 210) continue;
      fig(x, y, 34, robes[(i + row) % 5], halos[(i + row) % 3]);
    }
    // 가운데 부처님
    g.fillStyle = '#3F7F5A'; g.beginPath(); g.ellipse(w / 2, h * .55, 170, 230, 0, 0, 7); g.fill();
    g.fillStyle = '#C9A24D'; g.beginPath(); g.ellipse(w / 2, h * .55, 150, 210, 0, 0, 7); g.fill();
    g.fillStyle = '#2F5E8A'; g.beginPath(); g.arc(w / 2, h * .3, 70, 0, 7); g.fill();
    g.fillStyle = '#B5452F'; g.beginPath(); g.moveTo(w / 2 - 130, h * .9); g.quadraticCurveTo(w / 2, h * .1, w / 2 + 130, h * .9); g.fill();
    g.fillStyle = '#E9B85A'; g.beginPath(); g.arc(w / 2, h * .3, 42, 0, 7); g.fill();
    g.fillStyle = '#2B2C36'; g.beginPath(); g.arc(w / 2, h * .27, 38, Math.PI, 0); g.fill(); g.beginPath(); g.arc(w / 2, h * .2, 16, 0, 7); g.fill();
  });
  // 광배(불꽃 무늬 금빛 뒷배경)
  const flameTex = canvasTex(512, 600, (g, w, h) => {
    const cx = w / 2, cy = h * .56, rx = 200, ry = 245;
    g.fillStyle = '#A8781E';
    for (let i = 0; i < 36; i++) {
      const t = i / 36 * Math.PI * 2, nx = Math.cos(t), ny = Math.sin(t);
      if (ny > .55) continue;   // 아래쪽은 불꽃 없이
      const bx = cx + nx * rx * .97, by = cy + ny * ry * .97, tx = -ny * 20, ty = nx * 20;
      g.beginPath(); g.moveTo(bx - tx, by - ty);
      g.quadraticCurveTo(bx + nx * 28 + tx, by + ny * 28 + ty, cx + nx * (rx + 44), cy + ny * (ry + 48));
      g.quadraticCurveTo(bx + nx * 10, by + ny * 10, bx + tx, by + ty); g.fill();
    }
    g.fillRect(cx - rx * .82, cy, rx * 1.64, h - cy);
    const gr = g.createRadialGradient(cx, cy - 60, 20, cx, cy, 240);
    gr.addColorStop(0, '#F6DA8A'); gr.addColorStop(.6, '#D7AE4C'); gr.addColorStop(1, '#A9791F');
    g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(120,80,20,.55)'; g.lineWidth = 4;
    [175, 145, 110].forEach(r => { g.beginPath(); g.ellipse(cx, cy, r, r * 1.2, 0, 0, 7); g.stroke(); });
    g.beginPath(); g.arc(cx, cy - 170, 72, 0, 7); g.stroke();
    for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 2; g.fillStyle = 'rgba(255,235,170,.55)'; g.beginPath(); g.arc(cx + Math.cos(t) * 188, cy + Math.sin(t) * 230, 6, 0, 7); g.fill(); }
  });
  // 천불 벽: 작은 금빛 부처님들이 칸칸이
  const thousandTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#4A2C18'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
      const x = c * w / 6 + w / 12, y = r * h / 6 + h / 12;
      g.fillStyle = '#6B4226'; g.fillRect(x - 19, y + 15, 38, 6);
      const gr = g.createLinearGradient(x - 14, 0, x + 14, 0); gr.addColorStop(0, '#9C7425'); gr.addColorStop(.5, '#F0CF73'); gr.addColorStop(1, '#9C7425');
      g.fillStyle = gr;
      g.beginPath(); g.ellipse(x, y + 10, 14, 7, 0, 0, 7); g.fill();
      g.beginPath(); g.moveTo(x - 10, y + 10); g.quadraticCurveTo(x, y - 18, x + 10, y + 10); g.fill();
      g.beginPath(); g.arc(x, y - 10, 6, 0, 7); g.fill();
    }
  }, 2, 2);
  // 산신탱화: 소나무 아래 흰 수염의 산신과 호랑이
  const sanshinTex = canvasTex(512, 600, (g, w, h) => {
    g.fillStyle = '#E9DCC0'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#7A2A20'; g.lineWidth = 18; g.strokeRect(9, 9, w - 18, h - 18);
    g.fillStyle = '#6E8A6A'; g.beginPath(); g.moveTo(20, 300); g.lineTo(140, 120); g.lineTo(230, 260); g.lineTo(340, 90); g.lineTo(492, 300); g.lineTo(492, 580); g.lineTo(20, 580); g.fill();
    g.fillStyle = '#9FB094'; g.beginPath(); g.moveTo(20, 380); g.quadraticCurveTo(250, 300, 492, 390); g.lineTo(492, 580); g.lineTo(20, 580); g.fill();
    g.fillStyle = '#5A3A22'; g.fillRect(400, 90, 18, 420);
    g.fillStyle = '#2F5A3A'; [[409, 110], [380, 170], [440, 200], [395, 250]].forEach(([x, y]) => { g.beginPath(); g.ellipse(x, y, 70, 22, 0, 0, 7); g.fill(); });
    g.fillStyle = '#B5452F'; g.beginPath(); g.moveTo(170, 520); g.quadraticCurveTo(240, 220, 310, 520); g.fill();
    g.fillStyle = '#2F5E8A'; g.fillRect(200, 470, 80, 50);
    g.fillStyle = '#E9C68A'; g.beginPath(); g.arc(240, 270, 34, 0, 7); g.fill();
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(214, 285); g.lineTo(266, 285); g.lineTo(240, 380); g.fill();
    g.beginPath(); g.arc(240, 250, 34, Math.PI, 0); g.fill();
    g.fillStyle = '#D98A2E'; g.beginPath(); g.ellipse(120, 500, 80, 34, 0, 0, 7); g.fill(); g.beginPath(); g.arc(60, 470, 30, 0, 7); g.fill();
    g.strokeStyle = '#2A2420'; g.lineWidth = 6; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(80 + i * 22, 472); g.lineTo(92 + i * 22, 526); g.stroke(); }
    g.fillStyle = '#2A2420'; g.beginPath(); g.arc(52, 464, 4, 0, 7); g.arc(68, 464, 4, 0, 7); g.fill();
  });

  // 향 연기
  const smokeTex = canvasTex(64, 64, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  /* ── 재료(색) ── */
  const M = (color, o = {}) => new T.MeshLambertMaterial(Object.assign({ color }, o));
  const mat = {
    stone: M(0xC7BFAE), stone2: M(0xA9A08F), granite: M(0xD6CFC0), pillar: M(0x9A3A2C), wall: M(0xEEDDB2),
    dan: M(0x2F7A6A), gold: M(0xC9A24D), ridge: M(0x2A2A30),
    roof: M(0xFFFFFF, { map: roofTex('#3E4350', '#2C3039', '#565C6A'), side: T.DoubleSide }),
    roofG: M(0xFFFFFF, { map: roofTex('#2F6A62', '#22504A', '#3E8077'), side: T.DoubleSide }),
    door: M(0xFFFFFF, { map: doorTex }), wood: M(0x6B4A32), dark: M(0x3A332E), inside: new T.MeshBasicMaterial({ color: 0x3A2618 }),
    water: new T.MeshPhongMaterial({ color: 0x5F95A0, shininess: 90 }),
    cliff: M(0xC2BCB0, { flatShading: true }), bronze: new T.MeshStandardMaterial({ color: 0x7A6E52, metalness: .75, roughness: .42 }),
    goldS: new T.MeshStandardMaterial({ color: 0xE0AC4A, metalness: .88, roughness: .3, emissive: 0x2A1804 }),
    hair: new T.MeshStandardMaterial({ color: 0x2B2F3E, metalness: .3, roughness: .5 }),
  };
  const shadow = (o, cast = true, recv = true) => { o.traverse(m => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = recv; } }); return o; };
  function box(w, h, d, m, x = 0, y = 0, z = 0) { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; }
  function cyl(rt, rb, h, m, x = 0, y = 0, z = 0, seg = 12) { const o = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y, z); return o; }
  function ball(r, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) { const o = new T.Mesh(new T.SphereGeometry(r, 16, 12), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); return o; }
  const UP = new T.Vector3(0, 1, 0);
  function limb(a, b, r, m) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A);
    const o = new T.Mesh(new T.CylinderGeometry(r, r * 1.1, d.length(), 8), m);
    o.position.copy(A).addScaledVector(d, .5);
    o.quaternion.setFromUnitVectors(UP, d.normalize());
    return o;
  }

  /* 처마 끝이 위로 들린 기와지붕 (rr: 용마루 길이 비율) */
  function roof(W, D, y0, rh, ov, lift, rr = .55, rm = mat.roof) {
    const pos = [], uv = [], idx = [], N = 14;
    const ew = W / 2 + ov, ed = D / 2 + ov, rx = W * rr / 2;
    const add = (x, y, z, u, v) => { pos.push(x, y, z); uv.push(u, v); return pos.length / 3 - 1; };
    [1, -1].forEach(s => {
      const e = [], r = [];
      for (let i = 0; i <= N; i++) {
        const t = -1 + 2 * i / N;
        e.push(add(t * ew, y0 + lift * Math.pow(Math.abs(t), 3), s * ed, t * W / 2, 0));
        r.push(add(t * rx, y0 + rh, 0, t * W / 2, rh * 1.2));
      }
      for (let i = 0; i < N; i++) idx.push(e[i], e[i + 1], r[i + 1], e[i], r[i + 1], r[i]);
    });
    [1, -1].forEach(s => {
      const top = add(s * rx, y0 + rh, 0, 0, rh * 1.2), e = [];
      for (let i = 0; i <= N; i++) { const t = -1 + 2 * i / N; e.push(add(s * ew, y0 + lift * Math.pow(Math.abs(t), 3), t * ed, t * D / 2, 0)); }
      for (let i = 0; i < N; i++) idx.push(e[i], e[i + 1], top);
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const grp = new T.Group();
    grp.add(new T.Mesh(g, rm));
    const rl = W * rr + .6;
    grp.add(box(rl, .35, .5, mat.ridge, 0, y0 + rh + .1, 0));
    [-1, 1].forEach(s => { const c = box(.35, .7, .5, mat.ridge, s * rl / 2, y0 + rh + .3, 0); c.rotation.z = s * -.4; grp.add(c); });
    return grp;
  }

  /* 기단 + 기둥 + 문살 + 단청 + 지붕을 갖춘 전각 (앞이 +z 쪽). shell: 안으로 걸어 들어가는 법당 */
  function hall(o) {
    const { w, d, h, ph = 1, ov = 1.6, cols = 3, rh = h * .75, lift = 1, sign, rm } = o;
    const g = new T.Group();
    g.add(box(w + 2.4, ph, d + 2.4, mat.stone, 0, ph / 2, 0));
    g.add(box(w + 2.5, .12, d + 2.5, M(0xDAD2C2), 0, ph, 0));
    const steps = Math.max(2, Math.round(ph / .3));
    for (let i = 0; i < steps; i++) g.add(box(3, ph * (steps - i) / steps, .45, mat.stone2, 0, ph * (steps - i) / steps / 2, d / 2 + 1.42 + i * .45));
    const bay = w / cols, y1 = ph + h / 2;
    if (o.shell) {   // 안으로 걸어 들어가는 법당: 벽은 법당 안쪽 벽이 대신하고, 바깥에는 꽃살문·열린 가운데 문·기둥만
      const { doorW, doorH } = o.shell, F = d / 2 + .3;
      for (let i = 0; i < cols; i++) {
        const x = -w / 2 + bay * (i + .5);
        if (i === (cols - 1) / 2) continue;
        g.add(box(bay - .45, doorH, .08, mat.door, x, ph + doorH / 2 + .05, F + .04));
      }
      if (cols === 1) [-1, 1].forEach(s => { const pw = (w - doorW) / 2 - .5; if (pw > .8) g.add(box(pw, doorH * .55, .08, mat.door, s * (doorW / 2 + .25 + pw / 2), ph + doorH * .55, F + .04)); });
      g.add(box(doorW + .3, .2, .2, mat.wood, 0, ph + doorH + .1, F + .08));                 // 문 위 인방
      g.add(box(doorW + .3, .12, .5, mat.wood, 0, ph + .06, F - .1));                        // 문지방
      [-1, 1].forEach(s => {
        g.add(box(.16, doorH, .22, mat.wood, s * (doorW / 2 + .08), ph + doorH / 2, F + .06));   // 문설주
        const hinge = new T.Group(); hinge.position.set(s * doorW / 2, ph + doorH / 2 + .05, F + .1);
        hinge.add(box(doorW / 2, doorH - .1, .07, mat.door, -s * doorW / 4, 0, 0));
        hinge.rotation.y = s * 1.42; g.add(hinge);
      });
      for (let i = 0; i <= cols; i++) { const x = -w / 2 + bay * i; [F + .14, -F - .14].forEach(z => g.add(cyl(.26, .28, h, mat.pillar, x, y1, z, 12))); }
      [-1, 1].forEach(s => g.add(cyl(.26, .28, h, mat.pillar, s * (w / 2 + .14), y1, 0, 12)));
      g.add(box(w + 1, .5, d + 1, mat.dan, 0, ph + h - .05, 0));
      g.add(box(w + 1.02, .12, d + 1.02, mat.gold, 0, ph + h - .32, 0));
      g.add(roof(w + .6, d + .6, ph + h + .1, rh, ov, lift, .55, rm || mat.roof));
      if (sign) { const s = new T.Mesh(new T.PlaneGeometry(3.4, 1.05), new T.MeshBasicMaterial({ map: signTex(sign) })); s.position.set(0, ph + h - .9, F + .55); g.add(s); }
      return shadow(g);
    }
    g.add(box(w, h, d, mat.wall, 0, y1, 0));
    for (let i = 0; i < cols; i++) {
      const x = -w / 2 + bay * (i + .5), dw = bay - .5, dh = h * .78;
      g.add(box(dw, dh, .1, mat.door, x, ph + h * .4, d / 2 + .06));
    }
    for (let i = 0; i <= cols; i++) {
      const x = -w / 2 + bay * i;
      [d / 2 + .1, -d / 2 - .1].forEach(z => g.add(cyl(.24, .26, h, mat.pillar, x, y1, z, 10)));
    }
    g.add(box(w + .4, .5, d + .4, mat.dan, 0, ph + h - .05, 0));
    g.add(box(w + .42, .12, d + .42, mat.gold, 0, ph + h - .32, 0));
    g.add(roof(w, d, ph + h + .1, rh, ov, lift, .55, rm || mat.roof));
    if (sign) {
      const s = new T.Mesh(new T.PlaneGeometry(2.6, .8), new T.MeshBasicMaterial({ map: signTex(sign) }));
      s.position.set(0, ph + h - .75, d / 2 + .32);
      g.add(s);
    }
    return shadow(g);
  }
  // 일주문: 기둥 한 줄 위에 지붕
  function iljumun() {
    const g = new T.Group();
    [-2.3, 2.3].forEach(x => { g.add(cyl(.42, .5, .6, mat.stone2, x, .3, 0)); g.add(cyl(.3, .32, 5.4, mat.pillar, x, 3, 0)); });
    g.add(box(5.6, .6, .7, mat.dan, 0, 5.4, 0));
    g.add(box(5.6, .14, .72, mat.gold, 0, 5.08, 0));
    const s = new T.Mesh(new T.PlaneGeometry(2.4, .75), new T.MeshBasicMaterial({ map: signTex('本覺山 眞性寺') }));
    s.position.set(0, 4.6, .4); g.add(s);
    const s2 = s.clone(); s2.position.z = -.4; s2.rotation.y = Math.PI; g.add(s2);
    g.add(roof(5.2, 1.2, 5.75, 1.5, 1.2, .7, .5));
    return shadow(g);
  }
  // 사천왕: 갑옷 차림으로 문 안 양쪽에 선 네 천왕
  function guardian(body, face, hold) {
    const g = new T.Group();
    g.add(box(1.3, .4, 1.1, mat.dark, 0, .2, 0));
    [-1, 1].forEach(s => g.add(box(.38, 1.3, .42, M(0x3A332E), s * .26, 1.05, 0)));
    g.add(cyl(.5, .78, 1.0, M(body), 0, 1.6, 0, 10));
    g.add(box(1.05, 1.1, .62, M(body), 0, 2.55, 0));
    g.add(box(1.1, .16, .66, mat.gold, 0, 2.05, 0));
    [-1, 1].forEach(s => g.add(ball(.3, mat.gold, s * .62, 3.0, 0)));
    g.add(ball(.36, M(face), 0, 3.5, 0, 1, 1.08, 1));
    [-1, 1].forEach(s => { g.add(ball(.07, M(0xFFFFFF), s * .13, 3.56, .31)); g.add(ball(.035, M(0x111111), s * .13, 3.56, .37)); });
    g.add(cyl(.3, .4, .34, mat.gold, 0, 3.92, 0, 10));
    for (let i = 0; i < 5; i++) { const c = new T.Mesh(new T.ConeGeometry(.08, .32, 5), mat.gold); const a = (i - 2) * .45; c.position.set(Math.sin(a) * .34, 4.18, Math.cos(a) * .34); g.add(c); }
    g.add(limb([-.62, 2.95, 0], [-.7, 2.2, .45], .14, M(body)), limb([.62, 2.95, 0], [.62, 3.2, .5], .14, M(body)));
    if (hold === 'sword') g.add(limb([.62, 3.1, .55], [.62, 4.5, .9], .06, M(0xC9CED6)));
    else if (hold === 'pagoda') { g.add(box(.3, .5, .3, mat.gold, .62, 3.55, .55)); const pc = new T.Mesh(new T.ConeGeometry(.28, .3, 4), mat.gold); pc.position.set(.62, 3.95, .55); g.add(pc); }
    else if (hold === 'lute') { const p = ball(.32, M(0x8A5A2E), .1, 2.6, .5, 1, 1.3, .35); g.add(p); g.add(limb([.1, 2.9, .55], [.5, 3.7, .6], .05, M(0x6B4A32))); }
    else g.add(limb([.62, 3.1, .55], [.62, 3.4, 1.6], .07, M(0xB5452F)));
    return g;
  }
  // 천왕문: 가운데는 걸어서 지나가고, 양쪽 칸에 사천왕
  function gateHall() {
    const w = 13, d = 6, h = 4.4, ph = .3, open = 4.6, side = (w - open) / 2;
    const g = new T.Group();
    [-1, 1].forEach(s => {
      const cx = s * (open / 2 + side / 2);
      g.add(box(side + 1.2, ph, d + 2.4, mat.stone, s * (open / 2 + side / 2 + .6), ph / 2, 0));
      g.add(box(.3, h, d, mat.wall, s * (w / 2 - .15), ph + h / 2, 0));
      [-1, 1].forEach(f => g.add(box(side, h, .3, mat.wall, cx, ph + h / 2, f * (d / 2 - .15))));
      for (let i = 0; i < 6; i++) g.add(box(.12, 1.1, .12, mat.wood, s * (open / 2 + .1), ph + .55, -d / 2 + .5 + i * (d - 1) / 5));
      g.add(box(.14, .14, d - .6, mat.wood, s * (open / 2 + .1), ph + 1.12, 0));
    });
    g.add(box(open, .1, d + 2.4, mat.stone2, 0, .05, 0));
    g.add(box(w, h * .26, d, mat.wall, 0, ph + h * .87, 0));
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => g.add(cyl(.26, .28, h, mat.pillar, sx * open / 2, ph + h / 2, sz * (d / 2 + .1), 10)));
    [-1, 1].forEach(sx => [-1, 1].forEach(sz => g.add(cyl(.24, .26, h, mat.pillar, sx * w / 2, ph + h / 2, sz * (d / 2 + .1), 10))));
    g.add(box(w + .4, .5, d + .4, mat.dan, 0, ph + h - .05, 0));
    g.add(roof(w, d, ph + h + .1, 3.2, 1.6, 1, .55));
    const s = new T.Mesh(new T.PlaneGeometry(2.6, .8), new T.MeshBasicMaterial({ map: signTex('天王門') }));
    s.position.set(0, ph + h - .75, d / 2 + .32); g.add(s);
    const kings = [[0x2F5E8A, 0x3C6FA0, 'sword'], [0xB5452F, 0xC8503A, 'dragon'], [0xE8E2D2, 0xF0E6D6, 'pagoda'], [0x2E3A34, 0x3A4A42, 'lute']];
    kings.forEach(([b, f, hold], i) => {
      const s2 = i < 2 ? -1 : 1, z = i % 2 ? -1.35 : 1.35;
      const k = guardian(b, f, hold); k.scale.setScalar(.82);
      k.position.set(s2 * (open / 2 + side / 2 + .3), ph, z); k.rotation.y = -s2 * Math.PI / 2;
      g.add(k);
    });
    return shadow(g);
  }
  // 범종각: 벽 없는 누각, 범종과 종 치는 나무(당목)
  let bellMesh, striker;
  function bellHouse() {
    const g = new T.Group();
    [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]].forEach(([x, z]) => g.add(cyl(.22, .24, 4.6, mat.pillar, x, 2.3, z, 10)));
    g.add(box(5.8, .45, 5.8, mat.dan, 0, 4.5, 0));
    g.add(roof(5.2, 5.2, 4.7, 2.4, 1.4, 1, .12));
    const s = new T.Mesh(new T.PlaneGeometry(2.2, .7), new T.MeshBasicMaterial({ map: signTex('梵鐘閣') }));
    s.position.set(0, 4.2, 2.95); g.add(s);
    const pts = [new T.Vector2(0, 2.45)];
    for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new T.Vector2(.55 + .55 * Math.pow(t, 2.2) + (i === 12 ? .08 : 0), 2.4 - t * 2.4)); }
    bellMesh = new T.Group();
    const b = new T.Mesh(new T.LatheGeometry(pts, 28), mat.bronze);
    b.position.y = -2.6;
    bellMesh.add(b, cyl(.06, .06, .5, mat.dark, 0, -.1, 0));
    bellMesh.position.set(0, 4.25, 0);
    g.add(bellMesh);
    // 당목: 두 줄에 매달린 통나무 (종 오른쪽)
    striker = new T.Group();
    striker.position.set(1.7, 4.2, 0);
    const log = cyl(.2, .2, 2.2, mat.wood, 0, -2.6, 0, 10); log.rotation.x = Math.PI / 2; striker.add(log);
    [-.7, .7].forEach(z => striker.add(cyl(.025, .025, 2.6, mat.dark, 0, -1.3, z, 4)));
    g.add(striker);
    return shadow(g);
  }
  // 석탑 (층 수 n, 크기 k)
  function pagoda(n = 3, k = 1, m = mat.granite) {
    const g = new T.Group();
    g.add(box(3.4 * k, .9 * k, 3.4 * k, m, 0, .45 * k, 0));
    g.add(box(2.8 * k, .7 * k, 2.8 * k, M(0xC2B9A8), 0, 1.25 * k, 0));
    let y = 1.6 * k, bw = 1.8 * k;
    for (let i = 0; i < n; i++) {
      const bh = (i ? .8 : 1.3) * k;
      g.add(box(bw, bh, bw, m, 0, y + bh / 2, 0)); y += bh;
      const r = new T.Mesh(new T.CylinderGeometry(bw * .62, bw * 1.05, .35 * k, 4), M(0xB3AA99));
      r.rotation.y = Math.PI / 4; r.position.y = y + .17 * k; g.add(r); y += .35 * k; bw -= (n > 3 ? .2 : .32) * k;
    }
    g.add(cyl(.08 * k, .1 * k, 1.6 * k, M(0x8E8576), 0, y + .8 * k, 0));
    [.4, .8, 1.2].forEach(dy => g.add(cyl(.22 * k, .22 * k, .08 * k, M(0x8E8576), 0, y + dy * k, 0)));
    return shadow(g);
  }
  // 석등
  function stoneLamp() {
    const g = new T.Group();
    g.add(cyl(.5, .6, .4, mat.granite, 0, .2, 0, 8), cyl(.16, .2, 1.4, mat.granite, 0, 1.1, 0, 8), cyl(.5, .4, .3, mat.granite, 0, 1.9, 0, 8));
    g.add(cyl(.36, .36, .7, new T.MeshBasicMaterial({ color: 0xFFD58A }), 0, 2.4, 0, 8));
    const r = new T.Mesh(new T.ConeGeometry(.75, .55, 8), mat.granite); r.position.y = 3; g.add(r);
    return shadow(g);
  }
  // 부도(종 모양 돌탑)
  function stupa(k) {
    const g = new T.Group();
    g.add(cyl(.7 * k, .8 * k, .4 * k, mat.granite, 0, .2 * k, 0, 8));
    g.add(cyl(.5 * k, .55 * k, .3 * k, mat.granite, 0, .55 * k, 0, 8));
    g.add(ball(.55 * k, mat.granite, 0, 1.15 * k, 0, 1, 1.25, 1));
    const c = new T.Mesh(new T.ConeGeometry(.5 * k, .5 * k, 8), mat.granite); c.position.y = 1.95 * k; g.add(c);
    return shadow(g);
  }
  // 소나무 · 단풍나무 · 둥근 나무
  function pine(k) {
    const g = new T.Group();
    const trunk = cyl(.16 * k, .26 * k, 3 * k, M(0x7A4E34), 0, 1.5 * k, 0, 6); trunk.rotation.z = (rnd() - .5) * .3; g.add(trunk);
    const leaf = M(rnd() < .5 ? 0x355E3E : 0x416A45, { flatShading: true });
    [[0, 3.2, 0, 1.5], [.9, 2.8, .3, 1.1], [-.8, 3.0, -.2, 1.15], [.1, 3.8, -.1, .9]].forEach(([x, y, z, r]) => {
      const s = new T.Mesh(new T.IcosahedronGeometry(r * k, 0), leaf); s.position.set(x * k, y * k, z * k); s.scale.y = .55; g.add(s);
    });
    return shadow(g, true, false);
  }
  const MAPLE = [0xB8452B, 0xD2683A, 0xD8A23F, 0x6E8A3E];
  function maple(k) {
    const g = new T.Group();
    g.add(cyl(.16 * k, .26 * k, 2.6 * k, mat.wood, 0, 1.3 * k, 0, 6));
    const leaf = M(pickOf(MAPLE), { flatShading: true });
    [[0, 3.4, 0, 1.6], [.9, 2.9, .4, 1.2], [-.9, 3, -.3, 1.25], [.2, 4.2, -.2, 1.1]].forEach(([x, y, z, r]) => {
      const s = new T.Mesh(new T.IcosahedronGeometry(r * k, 0), leaf); s.position.set(x * k, y * k, z * k); g.add(s);
    });
    return shadow(g, true, false);
  }

  /* ════════ 바깥 경내 ════════ */
  const OUT = { scene: new T.Scene(), walls: [], pick: [], objs: [], levels: [], ramps: [] };
  const out = OUT.scene;
  const SKY = 0xCADAE2;
  out.background = new T.Color(SKY);
  out.environment = ENV_OUT;
  out.fog = new T.Fog(SKY, 160, 1150);
  out.add(new T.HemisphereLight(0xEFF4F6, 0x5E5A48, .72));
  const sun = new T.DirectionalLight(0xFFF1DC, .85);
  sun.position.set(55, 85, 45);
  sun.castShadow = true;
  sun.shadow.mapSize.set(PHONE ? 2048 : 4096, PHONE ? 2048 : 4096);
  sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 80, bottom: -80, near: 10, far: 260 });
  sun.shadow.bias = -0.0008;
  out.add(sun);

  /* 땅 모양: 경내와 진입로는 평평, 양옆은 산, 뒤(-z)로는 계곡이 바다까지 내려감 */
  function hgt(x, z) {
    const ax = Math.abs(x);
    const dzN = Math.max(0, -40 - z), dzS = Math.max(0, z - 96);
    const half = 46 + dzN * .3;
    const side = Math.min(90, Math.max(0, ax - half));
    let h = side * 1.05 - dzN * .42 + dzS * .55;
    const o = Math.max(side, dzN, dzS);
    h += Math.min(1, o / 14) * (Math.sin(x * .045 + z * .03) * 5 + Math.sin(x * .11 - z * .07) * 2.6 + Math.sin(z * .13 + x * .02) * 1.8);
    return h;
  }
  const SEA = -52;
  {
    const geo = new T.PlaneGeometry(1100, 1000, 180, 160);
    geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -300);
    const p = geo.attributes.position, col = [], c = new T.Color();
    const G1 = new T.Color(0x34563A), G2 = new T.Color(0x4F7046), FLAT = new T.Color(0x6F8A52), SHORE = new T.Color(0xC9BC98);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = hgt(x, z);
      p.setY(i, h);
      if (h < SEA + 2) c.copy(SHORE);
      else if (Math.abs(x) < 46 && z > -40 && z < 96) c.copy(FLAT);
      else c.copy(G1).lerp(G2, .5 + Math.sin(x * .3) * Math.cos(z * .27) * .5);
      col.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const land = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true }));
    land.receiveShadow = true;
    out.add(land); OUT.pick.push(land);
  }
  const sea = new T.Mesh(new T.PlaneGeometry(5000, 3000), new T.MeshPhongMaterial({ color: 0x6B9DB2, specular: 0x9CC2D2, shininess: 50 }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, SEA, -1300); out.add(sea);
  // 바다 위 섬들
  [[-230, -560, 60, 22], [-90, -820, 40, 14], [140, -640, 30, 18], [300, -470, 90, 34], [420, -700, 120, 40], [-420, -760, 110, 30], [40, -460, 14, 9], [230, -900, 140, 36]].forEach(([x, z, r, h]) => {
    const m = new T.Mesh(new T.IcosahedronGeometry(1, 1), M(0x5A7656, { flatShading: true }));
    m.scale.set(r, h, r * .6); m.position.set(x, SEA - h * .25, z); out.add(m);
  });
  // 화강암 봉우리 (양옆 산등성이)
  function spire(x, z, H, r) {
    const base = hgt(x, z), g = new T.Group();
    for (let i = 0; i < 4; i++) {
      const m = new T.Mesh(new T.IcosahedronGeometry(1, 1), mat.cliff);
      const hh = H * (1 - i * .18) * (.8 + rnd() * .4);
      m.scale.set(r * (.6 + rnd() * .5), hh, r * (.6 + rnd() * .5));
      m.position.set((rnd() - .5) * r * 1.6, base + hh * .55, (rnd() - .5) * r * 1.6);
      m.rotation.set((rnd() - .5) * .3, rnd() * 3, (rnd() - .5) * .3);
      g.add(m);
    }
    g.position.set(x, 0, z); out.add(shadow(g, true, true));
  }
  [[-62, -64, 13, 4], [-84, -42, 10, 3.5], [-72, -104, 12, 4], [70, -88, 13, 4], [88, -58, 9, 3.5]].forEach(a => spire(...a));   // 숲 사이 바위 몇 개만

  // 숲 (한 번에 그리는 나무 덩어리)
  {
    const N = PHONE ? 2600 : 4200, geo = new T.IcosahedronGeometry(1, 1);
    const im = new T.InstancedMesh(geo, M(0xFFFFFF, { flatShading: true }), N);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), c = new T.Color();
    const GR = [0x2F5236, 0x3B6040, 0x456B44, 0x355A38, 0x5C7A45, 0x6E7F3E];
    let n = 0, tries = 0;
    while (n < N && tries++ < N * 6) {
      const far0 = rnd() < .45, x = far0 ? -460 + rnd() * 920 : -150 + rnd() * 300, z = far0 ? -560 + rnd() * 720 : -200 + rnd() * 330, h = hgt(x, z);
      if (h < SEA + 3) continue;
      const inside = Math.abs(x) < 45 && z > -39 && z < 40;
      const path = Math.abs(x - 2) < 7 && z >= 38 && z < 98;
      if (inside || path) continue;
      const far = Math.hypot(x, z) > 160, r = (far ? 4.5 + rnd() * 3.5 : 1.8 + rnd() * 1.6);
      q.setFromEuler(new T.Euler(0, rnd() * 6, 0));
      m4.compose(new T.Vector3(x, h + r * .7, z), q, new T.Vector3(r, r * (.8 + rnd() * .4), r));
      im.setMatrixAt(n, m4);
      im.setColorAt(n, c.setHex(pickOf(GR)));
      n++;
    }
    im.count = n;
    im.castShadow = true;
    out.add(im);
  }

  /* 경내 바닥 · 길 */
  function flat(w, d, m, x, z, y = .03, rot = 0, sc = out, pk = OUT.pick) {
    const p = new T.Mesh(new T.PlaneGeometry(w, d), m);
    p.rotation.x = -Math.PI / 2; p.rotation.z = rot; p.position.set(x, y, z); p.receiveShadow = true;
    sc.add(p); pk.push(p); return p;
  }
  flat(86, 78, M(0xFFFFFF, { map: sandTex }), 0, -1, .03);                       // 경내 모래 마당
  const st1 = stoneTex.clone(); st1.needsUpdate = true; st1.repeat.set(1, 6);
  flat(4.4, 56, M(0xFFFFFF, { map: st1 }), 2, 66, .04);                         // 일주문 → 천왕문 돌길
  const st2 = stoneTex.clone(); st2.needsUpdate = true; st2.repeat.set(1, 4);
  flat(4.4, 34, M(0xFFFFFF, { map: st2 }), 2, 10, .045);                         // 천왕문 → 대웅전 돌길
  const st3 = stoneTex.clone(); st3.needsUpdate = true; st3.repeat.set(3, 2);
  flat(13, 12, M(0xFFFFFF, { map: st3 }), 2, -4, .05);                          // 탑 마당

  /* 부딪힘 상자 · 높이(돌 기단 위) */
  const block = (x, z, hw, hd, W = OUT.walls) => W.push([x - hw, x + hw, z - hd, z + hd]);
  function put(obj, x, z, place, ry = 0) { obj.position.set(x, obj.position.y, z); obj.rotation.y = ry; if (place) { obj.userData.place = place; OUT.objs.push(obj); } out.add(obj); return obj; }
  // 전각을 놓고 기단 크기만큼 막음
  function hallAt(cfg, x, z, place) {
    put(hall(cfg), x, z, place);
    block(x, z, cfg.w / 2 + 1.2, cfg.d / 2 + 1.2);
    block(x, z + cfg.d / 2 + 1.2 + (cfg.ph || 1) * .8, 1.5, (cfg.ph || 1) * .8);   // 앞 계단
  }
  // 안으로 걸어 들어가는 법당: 기단·벽·열린 문만 막고, 안쪽 마루는 마당처럼 걸어 다님 (안 꾸밈은 뒤에서 채움)
  const DOORS = [];
  function roomHallAt(cfg, x, z, place) {
    put(hall(cfg), x, z, place);
    const W = cfg.w, D = cfg.d, ph = cfg.ph || 1, m = 1.2, dh = cfg.shell.doorW / 2;
    const len = Math.max(2, Math.round(ph / .3)) * .45;
    OUT.walls.push(
      [x - W / 2 - m, x + W / 2 + m, z - D / 2 - m, z - D / 2 - .2],   // 뒷벽
      [x - W / 2 - m, x - W / 2 - .2, z - D / 2 - m, z + D / 2 + m],   // 옆벽
      [x + W / 2 + .2, x + W / 2 + m, z - D / 2 - m, z + D / 2 + m],
      [x - W / 2 - m, x - dh, z + D / 2 + .15, z + D / 2 + m],         // 앞벽 (가운데 문만 열림)
      [x + dh, x + W / 2 + m, z + D / 2 + .15, z + D / 2 + m]);
    OUT.levels.push([x - W / 2 - m, x + W / 2 + m, z - D / 2 - m, z + D / 2 + m + .02, ph + .06]);
    OUT.ramps.push([x - 1.5, x + 1.5, z + D / 2 + m, z + D / 2 + m + len, ph]);
    DOORS.push({ id: place, x, z: z + D / 2, ph, dw: cfg.shell.doorW, dh: cfg.shell.doorH, box: [x - W / 2 - m, x + W / 2 + m, z - D / 2 - m, z + D / 2 + m + len], out: [x, z + D / 2 + m + len + 1.4] });
  }
  // 돌 기단(난간·앞 계단): 위로 올라가 걸을 수 있음
  function terrace(x, z, w, d, h, sw = 3) {
    const g = new T.Group();
    g.add(box(w, h, d, M(0xB8AF9C), 0, h / 2, 0));
    g.add(box(w + .2, .14, d + .2, M(0xDAD2C2), 0, h + .02, 0));
    const len = h * 2;
    const n = Math.max(3, Math.round(h / .25));
    for (let i = 0; i < n; i++) g.add(box(sw, h * (n - i) / n, len / n, mat.stone2, 0, h * (n - i) / n / 2, d / 2 + (i + .5) * len / n));
    [-1, 1].forEach(s => g.add(box(.35, h + .5, len, M(0xDAD2C2), s * (sw / 2 + .17), (h + .5) / 2, d / 2 + len / 2)));
    // 난간 (앞 계단 자리만 비움)
    const rail = (x1, z1, x2, z2) => {
      const L = Math.hypot(x2 - x1, z2 - z1), b = box(L, .12, .16, M(0xEDE7DA), (x1 + x2) / 2, h + .75, (z1 + z2) / 2);
      b.rotation.y = -Math.atan2(z2 - z1, x2 - x1); g.add(b);
      for (let i = 0; i <= Math.round(L / 1.4); i++) { const t = i / Math.round(L / 1.4); g.add(box(.2, .85, .2, M(0xEDE7DA), x1 + (x2 - x1) * t, h + .42, z1 + (z2 - z1) * t)); }
    };
    const W2 = w / 2 - .15, D2 = d / 2 - .15;
    rail(-W2, -D2, W2, -D2); rail(-W2, -D2, -W2, D2); rail(W2, -D2, W2, D2);
    rail(-W2, D2, -sw / 2 - .2, D2); rail(sw / 2 + .2, D2, W2, D2);
    g.position.set(x, 0, z); out.add(shadow(g));
    const top = flat(w - .3, d - .3, M(0xFFFFFF, { visible: false }), x, z, h + .1);
    void top;
    OUT.levels.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2, h, x, z + d / 2, z + d / 2 + len]);   // 마지막 셋: 계단 x, 계단 위, 계단 아래
    OUT.ramps.push([x - sw / 2, x + sw / 2, z + d / 2, z + d / 2 + len, h]);
    // 난간 = 벽 (계단 자리는 열림)
    const t = .12;
    OUT.walls.push([x - w / 2, x + w / 2, z - d / 2 - t, z - d / 2 + t]);
    OUT.walls.push([x - w / 2 - t, x - w / 2 + t, z - d / 2, z + d / 2]);
    OUT.walls.push([x + w / 2 - t, x + w / 2 + t, z - d / 2, z + d / 2]);
    OUT.walls.push([x - w / 2, x - sw / 2 - .1, z + d / 2 - t, z + d / 2 + t]);
    OUT.walls.push([x + sw / 2 + .1, x + w / 2, z + d / 2 - t, z + d / 2 + t]);
    [-1, 1].forEach(s => OUT.walls.push([x + s * (sw / 2 + .17) - .2, x + s * (sw / 2 + .17) + .2, z + d / 2, z + d / 2 + len]));
    return h;
  }

  /* ── 배치 (항공 사진처럼: 앞 가운데 천왕문, 오른쪽 앞 범종각·석탑 기단·각운샘, 가운데 탑 마당과 대웅전, 왼쪽 초록 지붕 관음전, 뒤 오른쪽 육각 누각과 산신각) ── */
  put(iljumun(), 2, 62, 'iljumun');
  block(-.3, 62, .5, .5); block(4.3, 62, .5, .5);
  put(gateHall(), 2, 30, 'cheonwang');
  block(2 - 4.45, 30, 2.75, 4.2); block(2 + 4.45, 30, 2.75, 4.2);
  // 오른쪽 앞: 석탑 기단 · 범종각 기단 · 각운샘 · 부도밭
  const tH = terrace(14, 24, 8, 8, 1.0);
  put(pagoda(5, .78, M(0xDAD3C4)), 14, 23.4).position.y = tH;
  block(14, 23.4, 1.5, 1.5);
  const bH = terrace(28, 13, 10, 9, 1.6);
  put(bellHouse(), 28, 12.6, 'bell').position.y = bH;
  [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]].forEach(([dx, dz]) => block(28 + dx, 12.6 + dz, .3, .3));
  block(28, 12.6, 1.2, 1.2); block(29.7, 12.6, .3, 1.2);
  // 각운샘: 팔각 돌 수반과 물 뿜는 작은 돌탑
  {
    const g = new T.Group();
    g.add(cyl(2.3, 2.5, .7, mat.granite, 0, .35, 0, 8));
    g.add(cyl(2.0, 2.0, .1, mat.water, 0, .66, 0, 8));
    g.add(cyl(.35, .45, 1.4, mat.granite, 0, 1.2, 0, 8));
    g.add(cyl(.8, .6, .25, mat.granite, 0, 1.95, 0, 8));
    const r = new T.Mesh(new T.ConeGeometry(.6, .6, 8), mat.granite); r.position.y = 2.4; g.add(r);
    put(shadow(g), 24, 33, 'spring');
    block(24, 33, 2.2, 2.2);
    const st4 = stoneTex.clone(); st4.needsUpdate = true; st4.repeat.set(2, 2);
    flat(9, 9, M(0xFFFFFF, { map: st4 }), 24, 33, .05);
  }
  [[36, 6], [38.5, 8.5], [36, 11], [39, 12.5], [37.5, 3.5]].forEach(([x, z], i) => { put(stupa(.8 + (i % 3) * .15), x, z); block(x, z, .7, .7); });
  [-4.5, 8.5].forEach(x => { put(stoneLamp(), x, 37.5); block(x, 37.5, .5, .5); });
  [-2.3, 6.3].forEach(x => { put(stoneLamp(), x, -9.2); block(x, -9.2, .5, .5); });
  [22, 26].forEach(x => { put(stoneLamp(), x, 39); });
  // 가운데: 탑 마당 · 대웅전
  put(pagoda(3, 1), 2, -4, 'tower');
  block(2, -4, 1.8, 1.8);
  roomHallAt({ w: 20, d: 14, h: 8, ph: 1.6, cols: 5, sign: "大雄殿", lift: 1.6, rh: 4.6, ov: 1.9, shell: { doorW: 3.5, doorH: 4 } }, 2, -22, "daeung");
  // 왼쪽: 관음전(초록 지붕) · 요사채 · 종무소 · 그 밖의 전각
  roomHallAt({ w: 14, d: 10, h: 7, ph: 1, cols: 3, sign: "觀音殿", lift: 1.3, rh: 3.8, ov: 1.7, rm: mat.roofG, shell: { doorW: 3.4, doorH: 3.8 } }, -30, 10.5, "gwaneum");
  hallAt({ w: 7, d: 5, h: 3.2, ph: .6, cols: 3, sign: '宗務所', lift: .8, rh: 2.4 }, -34, 27);
  hallAt({ w: 12, d: 6, h: 3.4, ph: .6, cols: 4, sign: '寮舍', lift: .8 }, -17, 27);
  // 장식용 전각은 줄이고 꼭 필요한 법당만 둠 (그 자리는 소나무·단풍 숲)
  roomHallAt({ w: 7, d: 6, h: 5, ph: .8, cols: 1, sign: "山神閣", lift: 1, rh: 2.8, ov: 1.4, shell: { doorW: 3, doorH: 3.3 } }, 30, -29, "sansin");
  // 뒤 오른쪽 육각 누각: 바다를 내려다보는 자리
  {
    const nH = terrace(19, -31, 9, 9, 1.2);
    const g = new T.Group();
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.add(cyl(.2, .22, 3.6, mat.pillar, Math.cos(a) * 2.8, 1.8, Math.sin(a) * 2.8, 8)); block(19 + Math.cos(a) * 2.8, -31 + Math.sin(a) * 2.8, .25, .25); }
    const ring6 = new T.Mesh(new T.CylinderGeometry(3.15, 3.15, .45, 6, 1, true), mat.dan); ring6.position.y = 3.55; g.add(ring6);
    const r6 = new T.Mesh(new T.ConeGeometry(4.6, 2.6, 6), mat.roof); r6.position.y = 5.0; g.add(r6);
    g.add(cyl(.08, .14, .9, mat.gold, 0, 6.6, 0, 6));
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6, c = box(.25, .6, .25, mat.ridge, Math.cos(a) * 4.3, 3.95, Math.sin(a) * 4.3); c.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); g.add(c); }
    g.position.set(19, nH, -31);
    out.add(shadow(g));
    g.userData.place = 'nugak'; OUT.objs.push(g);
  }
  // 왼쪽 뒤 흰 사리탑 (흰 난간 기단 위)
  terrace(-28, -29, 7, 7, .9, 2.4);
  put(pagoda(5, .6, M(0xEDE8DE)), -28, -29.5).position.y = .9;
  block(-28, -29.5, 1.2, 1.2);

  // 경내 둘레 낮은 돌담 (입구 자리는 비움)
  {
    const wm = M(0xB0A794), cap = M(0x3E4350);
    const wall = (x1, z1, x2, z2) => {
      const L = Math.hypot(x2 - x1, z2 - z1), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2, ry = -Math.atan2(z2 - z1, x2 - x1);
      const b = box(L, 1.1, .6, wm, cx, .55, cz); b.rotation.y = ry; out.add(shadow(b));
      const c = box(L, .2, .85, cap, cx, 1.2, cz); c.rotation.y = ry; out.add(c);
    };
    wall(-43, -39, 43, -39); wall(-43, -39, -43, 38); wall(43, -39, 43, 38);
    wall(-43, 38, -3, 38); wall(7, 38, 43, 38);
  }

  /* 연등 줄 (진입 돌길 양옆) */
  const LAMPS = [0xE58C8A, 0xE9A35B, 0xF2D59A, 0xD2553F, 0xF0B7A6, 0x9CC79A];
  const lampGeo = new T.SphereGeometry(.36, 12, 10);
  function lampLine(x1, z1, x2, z2, n, y = 4.3) {
    [[x1, z1], [x2, z2]].forEach(([x, z]) => { out.add(shadow(cyl(.09, .11, y + .3, mat.wood, x, (y + .3) / 2, z, 6))); block(x, z, .25, .25); });
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
    const rope = cyl(.02, .02, len, mat.dark, (x1 + x2) / 2, y, (z1 + z2) / 2, 4);
    rope.rotation.order = 'YXZ'; rope.rotation.y = -Math.atan2(dz, dx); rope.rotation.z = Math.PI / 2; out.add(rope);
    for (let i = 1; i < n; i++) {
      const t = i / n, c = LAMPS[(i + n) % LAMPS.length];
      const l = new T.Mesh(lampGeo, new T.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 1.25 }));
      l.scale.set(1, .85, 1); l.position.set(x1 + dx * t, y - .55, z1 + dz * t);
      l.add(cyl(.03, .03, .4, mat.gold, 0, -.55, 0, 4));
      out.add(l);
    }
  }
  for (let z = 56; z > 40; z -= 6) { lampLine(-1.4, z, -1.4, z - 6, 6); lampLine(5.4, z, 5.4, z - 6, 6); }

  /* 나무: 경내 군데군데 + 진입로 양옆 숲 */
  const PLACES_AT = { gate: [2, 66], cw: [2, 38.5], sp: [19.6, 33], bell: [28, 21], dae: [2, -10], gw: [-30, 19.5], sa: [30, -22], nu: [19, -24] };
  const near = (x, z, m) => OUT.walls.concat(DOORS.map(o => o.box)).some(([a, b, c, d]) => x > a - m && x < b + m && z > c - m && z < d + m);
  [[-3, -11], [8, 1.5], [-4, 4], [9, -14], [-12, -9], [13, -16], [-6, 24], [-26, 21], [-38, 18], [-38, -4], [-36, -24], [-7, -36], [9, -24],
    [38, -26], [26, -14], [35, 24], [17, 34], [-12, 35], [-30, 34], [-3, -26], [26, 3], [-12, 2], [10, 9], [40, -36], [-40, -36],
    [-28, 2], [-36, 4], [-10, -18], [-30, -22], [-24, 34], [12, 28], [33, 31], [40, 18], [27, -36], [8, -38], [-2, 20], [-26, -6], [14, -2], [24, 18], [-36, 32], [39, -8], [-14, 18], [7, 22]].forEach(([x, z], i) => {
    if (near(x, z, 1.4) || (Math.abs(x - 2) < 3.4 && z > -12)) return;
    const tr = (i % 3 === 2 ? maple : pine)(.8 + rnd() * .35);
    tr.position.set(x, 0, z); tr.rotation.y = rnd() * 6; out.add(tr);
  });
  // 장식 전각을 줄인 자리: 잔디 화단과 소나무·단풍으로 채움
  {
    const avoid = (x, z) => near(x, z, 1.6) || (Math.abs(x - 2) < 4 && z > -14) || Math.hypot(x - 2, z + 4) < 8.5 ||
      (x > -10.5 && x < -1.5 && z > 6.5 && z < 18.5) || Object.values(PLACES_AT).some(([px, pz]) => Math.hypot(x - px, z - pz) < 4);
    const grassM = M(0x6E8A4E), grassM2 = M(0x7C9756);
    [[-22, 18, 6], [-8, -4, 5], [-12, -24, 6], [14, 6, 6], [20, -6, 5], [-26, -2, 5], [-30, -14, 4], [22, -20, 4], [34, -8, 4], [-6, 30, 4], [12, 34, 3]].forEach(([x, z, r], i) => {
      if (avoid(x, z) && near(x, z, r * .5)) return;
      const g = new T.Mesh(new T.CircleGeometry(r, 28), i % 2 ? grassM : grassM2);
      g.rotation.x = -Math.PI / 2; g.position.set(x, .045, z); g.receiveShadow = true; out.add(g);
    });
    for (let i = 0, n = 0; i < 900 && n < (PHONE ? 45 : 70); i++) {
      const x = -39 + rnd() * 78, z = -35 + rnd() * 70;
      if (avoid(x, z)) continue;
      const tr = (rnd() < .62 ? pine : maple)(1 + rnd() * .55);
      tr.position.set(x, 0, z); tr.rotation.y = rnd() * 6; out.add(tr); n++;
    }
  }
  for (let i = 0, n = 0; i < 400 && n < (PHONE ? 30 : 50); i++) {
    const x = 2 + (rnd() < .5 ? -1 : 1) * (6.5 + rnd() * 30), z = 40 + rnd() * 56;
    if (Math.abs(x - 2) < 6.5) continue;
    const tr = (rnd() < .7 ? pine : maple)(.9 + rnd() * .5); tr.position.set(x, 0, z); tr.rotation.y = rnd() * 6; out.add(tr); n++;
  }

  /* ── 사람: 관절(골반·허리·목·어깨·팔꿈치·허벅지·무릎·발목)이 있는 몸. 순례자와 스님이 함께 씀 ──
     자세는 숫자 묶음(POSE)으로 정하고, 매 장면마다 지금 자세가 목표 자세로 부드럽게 섞여 감 */
  const SKIN = new T.MeshStandardMaterial({ color: 0xE6BF9A, roughness: .62 });
  const PK = ['hipY', 'hipZ', 'pelX', 'spX', 'spY', 'nkX', 'thX0', 'thX1', 'thZ0', 'thZ1', 'knX0', 'knX1', 'knZ0', 'knZ1', 'ftX0', 'ftX1',
    'shX0', 'shX1', 'shY0', 'shY1', 'shZ0', 'shZ1', 'elX0', 'elX1'];
  function basePose() {
    return { hipY: .92, hipZ: 0, pelX: 0, spX: .02, spY: 0, nkX: 0, thX0: 0, thX1: 0, thZ0: .03, thZ1: -.03, knX0: .04, knX1: .04, knZ0: 0, knZ1: 0, ftX0: -.04, ftX1: -.04,
      shX0: .05, shX1: .05, shY0: 0, shY1: 0, shZ0: .1, shZ1: -.1, elX0: -.18, elX1: -.18 };
  }
  function person(o) {
    const cl = new T.MeshStandardMaterial({ color: o.cloth, roughness: .88 });
    const pa = new T.MeshStandardMaterial({ color: o.pants || o.cloth, roughness: .9 });
    const sh = new T.MeshStandardMaterial({ color: o.shoe || 0xEDE9E0, roughness: .7 });
    const capM = (r, len, m) => new T.Mesh(new T.CapsuleGeometry(r, len, 6, 16), m);
    const root = new T.Group(), J = { th: [], kn: [], ft: [], sh: [], el: [] };
    const hips = new T.Group(); hips.position.y = .92; root.add(hips); J.hips = hips;
    hips.add(ball(.155, pa, 0, -.03, 0, 1.22, .78, .92));
    const hem = new T.Mesh(new T.CylinderGeometry(.19, .24, .3, 22, 1, true), new T.MeshStandardMaterial({ color: o.cloth, roughness: .88, side: T.DoubleSide }));
    hem.position.y = -.08; hips.add(hem);
    [1, -1].forEach((s, i) => {
      const th = new T.Group(); th.position.set(s * .095, -.04, 0); hips.add(th);
      const tm = capM(.092, .28, pa); tm.position.y = -.22; th.add(tm);
      const kn = new T.Group(); kn.position.y = -.44; th.add(kn);
      const smh = capM(.075, .28, pa); smh.position.y = -.19; kn.add(smh);
      kn.add(ball(.068, pa, 0, -.36, 0, 1, .6, 1));
      const ft = new T.Group(); ft.position.y = -.4; kn.add(ft);
      const fm = capM(.046, .13, sh); fm.rotation.x = Math.PI / 2; fm.position.set(0, -.012, .055); ft.add(fm);
      J.th[i] = th; J.kn[i] = kn; J.ft[i] = ft;
    });
    const spine = new T.Group(); spine.position.y = .02; hips.add(spine); J.spine = spine;
    const torso = capM(.165, .3, cl); torso.scale.set(1.12, 1, .8); torso.position.y = .26; spine.add(torso);
    spine.add(ball(.12, cl, 0, .44, 0, 1.75, .55, 1.15));   // 어깨선
    if (o.sash) {   // 가사: 왼쪽 어깨에서 오른쪽 옆구리로 두른 띠
      const sm = new T.MeshStandardMaterial({ color: o.sash, roughness: .8, side: T.DoubleSide });
      const band = new T.Mesh(new T.CylinderGeometry(.205, .205, .15, 24, 1, true), sm);
      band.scale.set(1.12, 1, .84); band.position.y = .28; band.rotation.z = .62; spine.add(band);
      const lap = box(.3, .34, .02, sm, -.02, .14, .135); lap.rotation.z = .1; spine.add(lap);
    }
    if (o.bag) spine.add(box(.27, .3, .11, new T.MeshStandardMaterial({ color: o.bag, roughness: .9 }), 0, .27, -.17));
    const neck = new T.Group(); neck.position.y = .5; spine.add(neck); J.neck = neck;
    neck.add(cyl(.048, .055, .12, SKIN, 0, .04, 0, 10));
    const head = new T.Group(); head.position.y = .17; neck.add(head); J.head = head;
    head.add(ball(.112, SKIN, 0, 0, 0, 1, 1.12, 1.06));
    head.add(ball(.07, SKIN, 0, -.065, .035, 1.15, .7, 1));            // 턱
    [-1, 1].forEach(s => {
      head.add(ball(.024, SKIN, s * .108, 0, -.005, .55, 1.1, .85));  // 귀
      head.add(ball(.0125, new T.MeshStandardMaterial({ color: 0x241C18, roughness: .3 }), s * .038, .012, .1));
      const br = box(.038, .007, .01, new T.MeshStandardMaterial({ color: o.hair === 'bald' ? 0x6E5A4C : 0x2A221E }), s * .04, .038, .102); br.rotation.z = s * -.12; head.add(br);
    });
    const nose = capM(.013, .03, SKIN); nose.position.set(0, -.012, .112); nose.rotation.x = .35; head.add(nose);
    head.add(box(.036, .006, .006, new T.MeshStandardMaterial({ color: 0xA0584C }), 0, -.058, .103));
    {   // 머리카락(스님은 짧게 깎은 머리)
      const bald = o.hair === 'bald';
      const hr = new T.Mesh(new T.SphereGeometry(bald ? .1135 : .119, 22, 14, 0, Math.PI * 2, 0, Math.PI * (bald ? .44 : .5)), new T.MeshStandardMaterial({ color: bald ? 0x8E8078 : 0x2B231F, roughness: .75 }));
      hr.scale.set(1, 1.13, 1.07); hr.position.set(0, .01, -.008); hr.rotation.x = -.3; head.add(hr);
    }
    [1, -1].forEach((s, i) => {
      const a = new T.Group(); a.position.set(s * .205, .43, 0); spine.add(a);
      const um = capM(.064, .17, cl); um.position.y = -.13; a.add(um);
      const el = new T.Group(); el.position.y = -.28; a.add(el);
      const fm = capM(.058, .16, cl); fm.position.y = -.12; el.add(fm);
      const hd = ball(.044, SKIN, 0, -.29, .005, .78, 1.2, .5); el.add(hd);
      J.sh[i] = a; J.el[i] = el;
    });
    root.userData.J = J;
    root.userData.C = basePose();
    shadow(root, true, false);
    return root;
  }
  // 목표 자세 쪽으로 섞어서 몸에 입힘 (k: 섞는 빠르기)
  function applyPose(p, target, dt, k = 10) {
    const C = p.userData.C, J = p.userData.J, a = Math.min(1, dt * k);
    PK.forEach(key => { C[key] += (target[key] - C[key]) * a; });
    J.hips.position.set(0, C.hipY, C.hipZ); J.hips.rotation.x = C.pelX;
    J.spine.rotation.set(C.spX, C.spY, 0);
    J.neck.rotation.x = C.nkX;
    for (let i = 0; i < 2; i++) {
      J.th[i].rotation.set(C['thX' + i], 0, C['thZ' + i]);
      J.kn[i].rotation.set(C['knX' + i], 0, C['knZ' + i]);
      J.ft[i].rotation.x = C['ftX' + i];
      J.sh[i].rotation.set(C['shX' + i], C['shY' + i], C['shZ' + i]);
      J.el[i].rotation.x = C['elX' + i];
    }
  }
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mixIn = (P, Q, w) => { if (w > 0) PK.forEach(k => { P[k] += (Q[k] - P[k]) * w; }); return P; };
  // 자세들
  function poseWalk(ph, run = 1) {
    const P = basePose(), s = Math.sin(ph), c = Math.cos(ph);
    P.thX0 = -.44 * s * run; P.thX1 = .44 * s * run;
    P.knX0 = .1 + .75 * Math.max(0, c) * run; P.knX1 = .1 + .75 * Math.max(0, -c) * run;
    P.ftX0 = -.15 * s; P.ftX1 = .15 * s;
    P.hipY = .92 - .028 + .028 * Math.cos(2 * ph); P.spX = .07; P.spY = .07 * s;
    P.shX0 = .38 * s; P.shX1 = -.38 * s; P.elX0 = -.3 - .2 * Math.max(0, -s); P.elX1 = -.3 - .2 * Math.max(0, s);
    return P;
  }
  function poseHap(P, w) {   // 가슴 앞에서 두 손을 모음
    const Q = Object.assign({}, P);
    Q.shX0 = Q.shX1 = -.42; Q.shZ0 = -.02; Q.shZ1 = .02; Q.shY0 = -.95; Q.shY1 = .95; Q.elX0 = Q.elX1 = -1.95;
    return mixIn(P, Q, w);
  }
  function poseSit(P) {   // 방석 위 가부좌, 손은 무릎 위 선정인
    P.hipY = .27; P.hipZ = -.05; P.pelX = -.05; P.spX = .05;
    P.thX0 = P.thX1 = -1.45; P.thZ0 = .78; P.thZ1 = -.78;
    P.knX0 = P.knX1 = 2.55; P.knZ0 = -.55; P.knZ1 = .55; P.ftX0 = P.ftX1 = .3;
    P.shX0 = P.shX1 = -.32; P.shZ0 = -.05; P.shZ1 = .05; P.shY0 = -.7; P.shY1 = .7; P.elX0 = P.elX1 = -1.05;
    return P;
  }
  // 큰절 한 번 (u: 0~1) — 합장 → 무릎 꿇기 → 엉덩이를 발뒤꿈치에 대고 이마를 바닥에 → 손바닥 위로 → 일어남
  function poseBigBow(u) {
    let P = basePose();
    const kn = sm(.1, .32, u) - sm(.8, .96, u), fold = sm(.34, .5, u) - sm(.66, .8, u);
    const kap = Math.PI / 2 * kn, th = .95 * fold;
    P.hipY = .04 + .48 + .40 * Math.cos(kap) - .44 * (1 - Math.cos(th)) + .02;
    P.hipZ = -.44 * Math.sin(th);
    P.thX0 = P.thX1 = -th; P.knX0 = P.knX1 = kap + th; P.ftX0 = P.ftX1 = 1.35 * kn;
    P.thZ0 = .06; P.thZ1 = -.06;
    P.pelX = .3 * fold; P.spX = .1 * kn + 1.1 * fold; P.nkX = .35 * fold;
    // 팔: 서서는 합장, 무릎 꿇으며 손을 바닥으로, 엎드려서는 머리 옆 바닥에
    const hapW = 1 - (sm(.2, .34, u) - sm(.82, .95, u));
    P.shX0 = P.shX1 = -.35 * kn - .55 * fold; P.elX0 = P.elX1 = -.35 * kn - .2 * fold;
    P.shZ0 = .18; P.shZ1 = -.18;
    return poseHap(P, hapW * sm(0, .08, u) * (1 - sm(.97, 1, u) * 0));
  }
  function poseHalfBow(u) {   // 서서 합장하고 허리를 숙이는 반배
    const P = poseHap(basePose(), sm(0, .2, u) * (1 - sm(.85, 1, u)));
    const b = sm(.25, .45, u) - sm(.6, .8, u);
    P.spX += .62 * b; P.nkX = .25 * b; P.hipZ = -.06 * b;
    return P;
  }
  const char = person({ cloth: 0x9A958C, pants: 0x857F76, hair: 'hair', bag: 0x7A5A3A });
  out.add(char);
  const ring = new T.Mesh(new T.RingGeometry(.45, .65, 28), new T.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; out.add(ring);

  /* ════════ 법당 안 ════════ */
  // 앉아서 기도하는 스님 (회색 장삼 위에 갈색 가사)
  function monk(mode = 'sit') {
    const m = person({ cloth: 0x9E9B93, pants: 0x908C84, sash: 0x9A5230, hair: 'bald', shoe: 0xDCD8CE });
    m.userData.npc = { mode, t: rnd() * 20, ph: rnd() * 6 };
    return m;
  }
  // 앉은 부처님·보살님 (kind: buddha · bosal · gwaneum)
  function buddha(k, kind) {
    const g = new T.Group(), G = mat.goldS;
    g.add(cyl(1.15 * k, 1.3 * k, .35 * k, G, 0, .17 * k, 0, 20));
    const petal = new T.SphereGeometry(.42 * k, 10, 8);
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, p = new T.Mesh(petal, G);
      p.scale.set(.75, .6, .32); p.position.set(Math.cos(a) * 1.08 * k, .55 * k, Math.sin(a) * 1.08 * k); p.rotation.y = -a - Math.PI / 2;
      g.add(p);
    }
    g.add(cyl(1.0 * k, 1.05 * k, .2 * k, G, 0, .8 * k, 0, 20));
    const y0 = .9 * k;
    g.add(ball(.5 * k, G, 0, y0 + .26 * k, .1 * k, 2.1, .7, 1.45));
    g.add(cyl(.4 * k, .58 * k, 1.0 * k, G, 0, y0 + .85 * k, 0, 16));
    g.add(ball(.5 * k, G, 0, y0 + 1.3 * k, 0, 1.15, .55, .75));
    g.add(cyl(.14 * k, .16 * k, .22 * k, G, 0, y0 + 1.55 * k, 0, 10));
    g.add(ball(.3 * k, G, 0, y0 + 1.84 * k, 0, 1, 1.12, 1));
    [-1, 1].forEach(s => g.add(box(.07 * k, .34 * k, .1 * k, G, s * .3 * k, y0 + 1.76 * k, 0)));
    if (kind === 'buddha') {
      const cap = new T.Mesh(new T.SphereGeometry(.315 * k, 16, 10, 0, Math.PI * 2, 0, Math.PI * .48), mat.hair); cap.position.y = y0 + 1.88 * k; cap.rotation.x = -.15; g.add(cap);
      g.add(ball(.16 * k, mat.hair, 0, y0 + 2.18 * k, -.02 * k));
    } else {
      g.add(cyl(.3 * k, .3 * k, .26 * k, G, 0, y0 + 2.12 * k, 0, 14));
      for (let i = 0; i < 7; i++) { const a = (i - 3) * .42, c = new T.Mesh(new T.ConeGeometry(.08 * k, .34 * k, 5), G); c.position.set(Math.sin(a) * .3 * k, y0 + 2.4 * k, Math.cos(a) * .3 * k); g.add(c); }
      g.add(ball(.2 * k, mat.hair, 0, y0 + 1.98 * k, -.12 * k, 1.4, 1, 1));
    }
    // 팔과 손 (무릎 위에 모음, 관음보살은 오른손에 연꽃)
    g.add(limb([-.56 * k, y0 + 1.3 * k, 0], [-.42 * k, y0 + .72 * k, .38 * k], .12 * k, G));
    if (kind === 'gwaneum') {
      g.add(limb([.56 * k, y0 + 1.3 * k, 0], [.52 * k, y0 + .95 * k, .42 * k], .12 * k, G));
      g.add(limb([.52 * k, y0 + .95 * k, .42 * k], [.44 * k, y0 + 1.48 * k, .5 * k], .1 * k, G));
      g.add(limb([.44 * k, y0 + 1.5 * k, .5 * k], [.36 * k, y0 + 2.2 * k, .48 * k], .025 * k, G));
      g.add(ball(.13 * k, M(0xE8A3A8), .36 * k, y0 + 2.28 * k, .48 * k, 1, 1.3, 1));
    } else {
      g.add(limb([.56 * k, y0 + 1.3 * k, 0], [.42 * k, y0 + .72 * k, .38 * k], .12 * k, G));
    }
    g.add(ball(.2 * k, G, 0, y0 + .66 * k, .46 * k, 1.5, .55, 1));
    return g;
  }
  // 광배 판
  function halo(w, h, x, y, z) {
    const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: flameTex, transparent: true, alphaTest: .1, emissive: 0x24180A }));
    p.position.set(x, y, z); return p;
  }
  // 촛대 (불꽃 + 은은한 빛)
  function candle(sc, x, y, z, light) {
    sc.add(cyl(.12, .2, .7, mat.gold, x, y + .35, z, 8));
    sc.add(cyl(.07, .07, .5, M(0xFFFDF5), x, y + .95, z, 8));
    const f = ball(.06, new T.MeshBasicMaterial({ color: new T.Color(0xFFC35A).multiplyScalar(5) }), x, y + 1.27, z, 1, 1.8, 1); sc.add(f);
  }
  function fruit(sc, x, y, z, c) { for (let l = 0; l < 4; l++) for (let i = 0; i < 4 - l; i++) sc.add(ball(.12, M(c), x + (i - (3 - l) / 2) * .22, y + .12 + l * .19, z)); }
  function vase(sc, x, y, z) {
    sc.add(ball(.26, M(0xE6EEE8), x, y + .35, z, 1, 1.4, 1));
    [0xF3B6C6, 0xFFFFFF, 0xE58CA6, 0xF6E3A2, 0xC9667F].forEach((c, i) => { const a = i * 1.26; sc.add(ball(.18, M(c), x + Math.cos(a) * .22, y + .95 + (i % 2) * .15, z + Math.sin(a) * .22)); });
  }
  function burner(sc, x, y, z) { sc.add(ball(.3, mat.bronze, x, y + .3, z, 1, .7, 1)); [-1, 1].forEach(s => sc.add(box(.06, .2, .06, mat.bronze, x + s * .25, y + .55, z))); }

  // 스님이 앉은 방석은 고를 수 없게
  function taken(R, x, z) { R.seats.forEach(s => { if (Math.hypot(s.x - x, s.z - z) < .3) { s.free = false; R.objs.splice(R.objs.indexOf(s.m), 1); } }); }
  // 공간 하나(법당)를 만듦: 바닥 · 벽 · 꽃살 창 · 보 · 단청 천장 · 연등 · 방석
  function makeRoom(id, c) {
    const R = { id, scene: new T.Group(), walls: [], pick: [], objs: [], levels: [], ramps: [], npcs: [], seats: [], W: c.W, D: c.D, H: c.H };
    const sc = R.scene, W = c.W, D = c.D, H = c.H;
    // 법당 안은 지붕 그늘이라 어둑함: 불단 쪽을 비추는 따뜻한 등 하나
    const ml = new T.PointLight(0xFFD9A0, c.lamp || .9, Math.max(W, D) * 1.6, 1.2); ml.position.set(0, H - 1.2, -D * .1); sc.add(ml);
    // 바닥 마루
    const pt = plankTex.clone(); pt.needsUpdate = true; pt.repeat.set(W / 4, D / 4);
    flat(W, D, M(0xFFFFFF, { map: pt }), 0, 0, .012, 0, sc, R.pick);
    // 벽: 아래는 나무 판, 위는 흰 벽 / 옆벽은 빛이 비치는 꽃살창
    const wallM = M(0xEADBB8), panel = M(0x6B3E22);
    sc.add(box(W, H, .3, wallM, 0, H / 2, -D / 2 - .15));
    [-1, 1].forEach(s => {
      sc.add(box(.3, H, D, wallM, s * (W / 2 + .15), H / 2, 0));
      sc.add(box(.1, 1.1, D, panel, s * (W / 2 - .05), .55, 0));
      const lt = latticeTex.clone(); lt.needsUpdate = true; lt.repeat.set(Math.round(D / 2.5), 1);
      const win = new T.Mesh(new T.PlaneGeometry(D * .55, H * .42), new T.MeshBasicMaterial({ map: lt }));
      win.position.set(s * (W / 2 - .02), H * .42, D * .14); win.rotation.y = -s * Math.PI / 2; sc.add(win);
    });
    // 앞벽: 가운데 열린 문(바깥 빛), 양옆 꽃살문
    const doorW = c.doorW, doorH = c.doorH;
    [-1, 1].forEach(s => {
      const pw = (W - doorW) / 2;
      sc.add(box(pw, H, .3, wallM, s * (doorW / 2 + pw / 2), H / 2, D / 2 + .15));
      const lt = latticeTex.clone(); lt.needsUpdate = true; lt.repeat.set(Math.max(1, Math.round(pw / 2.4)), 1);
      const dp = new T.Mesh(new T.PlaneGeometry(pw - .6, H * .55), new T.MeshBasicMaterial({ map: lt }));
      dp.position.set(s * (doorW / 2 + pw / 2), H * .32, D / 2 - .02); dp.rotation.y = Math.PI; sc.add(dp);
    });
    sc.add(box(doorW, H - doorH, .3, wallM, 0, doorH + (H - doorH) / 2, D / 2 + .15));
    sc.add(box(doorW + .3, .25, .4, M(0x6B3E1E), 0, doorH + .05, D / 2));
    // 기둥 (벽 둘레 + 안쪽 높은 기둥)
    const cols = Math.round(W / 4.5);
    for (let i = 0; i <= cols; i++) { const x = -W / 2 + W * i / cols; [-D / 2 + .25, D / 2 - .25].forEach(z => { if (z < 0 ? Math.abs(x) < W * .3 : Math.abs(x) < doorW / 2 + .5) return; sc.add(cyl(.28, .3, H, mat.pillar, x, H / 2, z, 12)); }); }
    [-1, 1].forEach(s => { [-D / 2 + .25, D / 2 - .25].forEach(z => sc.add(cyl(.28, .3, H, mat.pillar, s * (W / 2 - .25), H / 2, z, 12))); });
    if (c.inner) c.inner.forEach(([x, z]) => { sc.add(cyl(.34, .36, H, mat.pillar, x, H / 2, z, 12)); block(x, z, .4, .4, R.walls); });
    // 단청 보 · 천장
    const bm = new T.MeshLambertMaterial({ map: beamTex });
    [-1, 1].forEach(s => { sc.add(box(W, .7, .5, bm, 0, H - .35, s * (D / 2 - .3))); sc.add(box(.5, .7, D, bm, s * (W / 2 - .3), H - .35, 0)); });
    for (let i = 1; i < 3; i++) sc.add(box(W, .55, .45, bm, 0, H - .3, -D / 2 + D * i / 3));
    const ct = ceilTex(c.ceil || '#2E6B5E', c.ring || '#3F8F7A'); ct.repeat.set(W / 2.4, D / 2.4);
    const ceil = new T.Mesh(new T.PlaneGeometry(W, D), new T.MeshLambertMaterial({ map: ct }));
    ceil.rotation.x = Math.PI / 2; ceil.position.y = H; sc.add(ceil);
    R.mark = sc.children.length;   // 여기까지는 건물(바닥·벽·기둥·천장), 아래부터는 안 꾸밈(가까이 있을 때만 그림)
    // 매달린 연등
    if (c.lamps) {
      const [nx, nz, cols2] = c.lamps, N = nx * nz;
      const im = new T.InstancedMesh(new T.SphereGeometry(.36, 12, 10), new T.MeshBasicMaterial({ color: new T.Color(1.7, 1.6, 1.45) }), N);
      const tag = new T.InstancedMesh(new T.BoxGeometry(.13, .5, .01), new T.MeshBasicMaterial({ color: 0xFFFBEF }), N);
      const m4 = new T.Matrix4(), cc = new T.Color();
      let n = 0;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const x = -W / 2 + 1.6 + (W - 3.2) * (i + .5) / nx + (rnd() - .5) * .3, z = -D / 2 + 4.2 + (D - 5.6) * (j + .5) / nz, y = H - 1.4 - rnd() * .9;
        if (Math.abs(x) < 2.2) continue;   // 가운데(부처님 앞)는 비워 둠
        m4.makeScale(1, .82, 1); m4.setPosition(x, y, z); im.setMatrixAt(n, m4); im.setColorAt(n, cc.setHex(pickOf(cols2)));
        m4.identity(); m4.setPosition(x, y - .62, z); tag.setMatrixAt(n, m4);
        n++;
      }
      im.count = tag.count = n;
      sc.add(im, tag);
    }
    // 방석
    if (c.mats) {
      const [rows, per, col, z0] = c.mats;
      for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) {
        const x = (i - (per - 1) / 2) * 1.5;
        if (Math.abs(x) < .9) continue;
        const cm = new T.Mesh(new T.BoxGeometry(1, .1, 1, 1, 1, 1), new T.MeshStandardMaterial({ color: col, roughness: .95, envMapIntensity: .25 }));
        cm.position.set(x, .05, z0 + r * 1.7); cm.receiveShadow = true; sc.add(cm);
        cm.add(box(.84, .03, .84, new T.MeshStandardMaterial({ color: new T.Color(col).multiplyScalar(.82), roughness: .95, envMapIntensity: .25 }), 0, .06, 0));
        const seat = { x, z: z0 + r * 1.7, m: cm, free: true };
        cm.userData.seat = seat; R.seats.push(seat); R.objs.push(cm);
      }
    }
    // 부딪힘: 벽 둘레
    R.bounds = [-W / 2 + .7, W / 2 - .7, -D / 2 + .7, D / 2 - .3];
    R.exitZ = D / 2 - .9;
    R.spawn = [0, D / 2 - Math.min(4, D * .28)];
    return R;
  }

  const ROOMS = {};
  const ROOM_CFG = {
    daeung: {
      W: 20, D: 14, H: 8, doorW: 3.5, doorH: 4, lamp: 1.1, ceil: "#2E6B5E", ring: "#3F8F7A", lamps: [7, 2, [0xF3A6BC, 0xF7C9D6, 0xF4D27A, 0xA8D5B0, 0xFFFFFF, 0xF08FA8]], mats: [4, 10, 0x8C8F9A, -1.3], lookY: 2.4,
      inner: [[-7.6, -2.6], [7.6, -2.6]], spot: [0, -1.4], face: [0, -8.5],
      build(R) {
        const sc = R.scene, D = R.D, bz = -D / 2;
        // 후불탱화
        const tg = new T.Mesh(new T.PlaneGeometry(15, 5.6), new T.MeshLambertMaterial({ map: tangTex, emissive: 0x140804 }));
        tg.position.set(0, 4.3, bz + .03); sc.add(tg);
        // 불단 (조각한 나무 단)
        const at = altarTex('#7A4426', '#D9B25A');
        sc.add(box(15.5, 1.5, 3.4, new T.MeshLambertMaterial({ map: at }), 0, .75, bz + 2.1));
        sc.add(box(15.9, .14, 3.7, mat.gold, 0, 1.52, bz + 2.1));
        // 삼존불 + 광배
        const c0 = buddha(1.45, 'buddha'); c0.position.set(0, 1.55, bz + 2.1); sc.add(c0);
        sc.add(halo(5.6, 6.4, 0, 4.5, bz + .6));
        [-1, 1].forEach(s => { const b = buddha(.95, 'bosal'); b.position.set(s * 4.9, 1.55, bz + 2.3); sc.add(b); sc.add(halo(3.8, 4.6, s * 4.9, 3.9, bz + .9)); });
        // 닫집 (부처님 위 화려한 지붕)
        const bm = new T.MeshLambertMaterial({ map: beamTex });
        sc.add(box(6.6, .9, 3.2, bm, 0, 7.3, bz + 2.2));
        sc.add(box(7, .25, 3.6, mat.gold, 0, 6.75, bz + 2.2));
        for (let i = 0; i < 9; i++) { const cn = new T.Mesh(new T.ConeGeometry(.12, .5, 6), mat.gold); cn.rotation.x = Math.PI; cn.position.set(-3.2 + i * .8, 6.45, bz + 3.95); sc.add(cn); }
        // 원불 벽 (양옆)
        [-1, 1].forEach(s => {
          const tw = new T.Mesh(new T.PlaneGeometry(4.6, 5.4), new T.MeshLambertMaterial({ map: thousandTex, emissive: 0x1A0E04 }));
          tw.position.set(s * (R.W / 2 - .03), 3.4, bz + 3); tw.rotation.y = -s * Math.PI / 2; sc.add(tw);
        });
        // 공양 탁자: 촛대 · 향로 · 과일 · 꽃
        sc.add(box(7, .9, 1.3, M(0x6B3A1E), 0, .45, bz + 4.6));
        candle(sc, -2.6, .9, bz + 4.6, true); candle(sc, 2.6, .9, bz + 4.6, true);
        burner(sc, 0, .9, bz + 4.6); R.burner = [0, 1.3, bz + 4.6];
        [[-1.4, 0xE8892F], [1.4, 0xE8C23A], [-3.4, 0xC2403A], [3.4, 0xE8892F]].forEach(([x, cc]) => fruit(sc, x, .9, bz + 4.6, cc));
        [[-6.8, 1.52], [6.8, 1.52], [-4.3, .9], [4.3, .9]].forEach(([x, y], i) => vase(sc, x, y, i < 2 ? bz + 3.2 : bz + 4.6));
        [-3.2, -1.6, 1.6, 3.2].forEach(x => fruit(sc, x, 1.52, bz + 3.6, pickOf([0xE8892F, 0xE8C23A, 0xC2403A, 0xF3E3B5])));
        // 기도하는 스님들 (가운데 길은 비워 둠)
        [[-2.25, .4], [-3.75, .4], [-5.25, .4], [2.25, .4], [3.75, .4], [5.25, .4]].forEach(([x, z]) => {
          const m = monk(); m.position.set(x, 0, z); m.rotation.y = Math.PI; sc.add(m); R.npcs.push(m); taken(R, x, z); block(x, z, .5, .5, R.walls);
        });
        block(0, bz + 2.3, 8.4, 2.5, R.walls);
        c0.userData.place = 'daeung'; R.objs.push(c0);
      },
    },
    gwaneum: {
      W: 14, D: 10, H: 7, doorW: 3.4, doorH: 3.8, ceil: "#24605C", ring: "#2F8F86", lamps: [4, 2, [0xFFFFFF, 0xF7C9D6, 0xF4D27A]], mats: [2, 8, 0xD9B45A, .7], lookY: 3.4,
      spot: [0, .9], face: [0, -6.5],
      build(R) {
        const sc = R.scene, D = R.D, bz = -D / 2;
        // 천불 벽 (뒤 · 양옆)
        const tt = thousandTex.clone(); tt.needsUpdate = true; tt.repeat.set(6, 2.4);
        const back = new T.Mesh(new T.PlaneGeometry(R.W - .6, 6.2), new T.MeshLambertMaterial({ map: tt, emissive: 0x1A0E04 }));
        back.position.set(0, 3.4, bz + .03); sc.add(back);
        [-1, 1].forEach(s => {
          const t2 = thousandTex.clone(); t2.needsUpdate = true; t2.repeat.set(3, 2.4);
          const sw = new T.Mesh(new T.PlaneGeometry(5.5, 6.2), new T.MeshLambertMaterial({ map: t2, emissive: 0x1A0E04 }));
          sw.position.set(s * (R.W / 2 - .03), 3.4, bz + 3); sw.rotation.y = -s * Math.PI / 2; sc.add(sw);
        });
        // 흰 화강암 불단
        const at = altarTex('#D8D2C6', '#A89F8E');
        sc.add(box(8.6, 1.6, 3.4, new T.MeshLambertMaterial({ map: at }), 0, .8, bz + 2.2));
        sc.add(box(9, .16, 3.7, M(0xE9E4DA), 0, 1.62, bz + 2.2));
        // 관세음보살 (보관을 쓰고 오른손에 연꽃) + 큰 불꽃 광배
        const g0 = buddha(1.35, "gwaneum"); g0.position.set(0, 1.7, bz + 2.2); sc.add(g0);
        sc.add(halo(5.6, 6, 0, 4, bz + .45));
        // 촛대 · 꽃 · 향로
        sc.add(box(3.4, .8, 1, M(0x8A5A34), 0, .4, bz + 4.5));
        burner(sc, 0, .8, bz + 4.5); R.burner = [0, 1.2, bz + 4.5];
        candle(sc, -1.1, 1.62, bz + 3.7, true); candle(sc, 1.1, 1.62, bz + 3.7, true);
        [-3.6, 3.6].forEach(x => vase(sc, x, 1.62, bz + 3.4));
        [-1, 1].forEach(s => { const m = monk(); m.position.set(s * 3.75, 0, .7); m.rotation.y = Math.PI; sc.add(m); R.npcs.push(m); taken(R, s * 3.75, .7); block(s * 3.75, .7, .5, .5, R.walls); });
        block(0, bz + 2.4, 4.8, 2.4, R.walls);
        g0.userData.place = 'gwaneum'; R.objs.push(g0);
      },
    },
    sansin: {
      W: 7, D: 6, H: 5, doorW: 3, doorH: 3.3, lamp: .7, ceil: "#2E6B5E", ring: "#B5452F", mats: [1, 4, 0x8C8F9A, -.6], lookY: 2.1,
      spot: [0, -.2], face: [0, -4.5],
      build(R) {
        const sc = R.scene, bz = -R.D / 2;
        const p = new T.Mesh(new T.PlaneGeometry(3.4, 3.9), new T.MeshLambertMaterial({ map: sanshinTex, emissive: 0x100804 }));
        p.position.set(0, 2.8, bz + .05); sc.add(p);
        sc.add(box(5, 1.0, 1.6, new T.MeshLambertMaterial({ map: altarTex('#7A4426', '#D9B25A') }), 0, .5, bz + 1.1));
        candle(sc, -1.6, 1, bz + 1.2, true); candle(sc, 1.6, 1, bz + 1.2, false);
        burner(sc, 0, 1, bz + 1.3); R.burner = [0, 1.4, bz + 1.3];
        fruit(sc, -.8, 1, bz + 1.1, 0xE8892F); fruit(sc, .8, 1, bz + 1.1, 0xC2403A);
        block(0, bz + 1, 2.8, 1, R.walls);
        p.userData.place = 'sansin'; R.objs.push(p);
      },
    },
  };
  // 법당 안 꾸밈을 바깥 전각 속에 그대로 넣음: 문을 지나 마당처럼 걸어 들어감 (좌표는 경내 좌표로 바꿔 둠)
  OUT.npcs = [];
  DOORS.forEach(d => {
    const c = ROOM_CFG[d.id], R = makeRoom(d.id, c); c.build(R);
    const ox = d.x, oz = d.z - c.D / 2, oy = d.ph + .06;
    Object.assign(R, { ox, oz, oy, lookY: c.lookY || 2, door: d });
    R.scene.position.set(ox, oy, oz); out.add(R.scene);
    const det = new T.Group(); R.scene.children.slice(R.mark).forEach(o => det.add(o)); R.scene.add(det); R.detail = det;
    R.center = new T.Vector3(ox, oy + 2, oz);
    R.scene.traverse(o => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = false; } });   // 작은 물건은 그림자를 만들지 않음 (가벼움)
    R.scene.children.forEach(o => { if (o.isMesh && o !== det) o.castShadow = true; });
    R.walls.forEach(([a, b, cc, dd]) => OUT.walls.push([a + ox, b + ox, cc + oz, dd + oz]));
    R.seats.forEach(s => { s.x += ox; s.z += oz; });
    R.spot = [c.spot[0] + ox, c.spot[1] + oz]; R.face = [c.face[0] + ox, c.face[1] + oz];
    R.spawn = [R.spawn[0] + ox, R.spawn[1] + oz];
    R.box = [ox - c.W / 2, ox + c.W / 2, oz - c.D / 2, oz + c.D / 2];
    R.pick.forEach(p => OUT.pick.push(p)); R.objs.forEach(o => OUT.objs.push(o)); R.npcs.forEach(n => OUT.npcs.push(n));
    ROOMS[d.id] = R;
  });
  const room = id => ROOMS[id];
  const roomAt = (x, z) => Object.values(ROOMS).find(R => x > R.box[0] && x < R.box[1] && z > R.box[2] && z < R.box[3] - .2) || null;

  /* ── 장소: 서는 자리(x, z)와 바라볼 곳(fx, fz). room: 안으로 들어가는 법당 ── */
  const PLACES = {
    gate:     { x: 2, z: 82, fx: 2, fz: 40, name: '산문 입구', kind: '시작' },
    iljumun:  { x: 2, z: 67, fx: 2, fz: 62, name: '일주문', han: '一柱門', kind: '문', img: '일주문_여름.jpg',
      short: '속세와 사찰의 경계를 나누는 첫 번째 문',
      text: '기둥이 한 줄로 서 있어 \'일주문\'이라 부르며, 한마음으로 들어오라는 뜻을 담고 있습니다. 지금의 문은 1936년에 다시 세웠습니다.',
      act: '합장하고 들어가기', done: '두 손을 모으고 한마음으로 문을 들어섭니다.' },
    cheonwang:{ x: 2, z: 38.5, fx: 2, fz: 30, name: '천왕문', han: '天王門', kind: '문', img: '천왕문_바다_전망.jpg',
      short: '사천왕상을 모셔 도량을 지키는 두 번째 문',
      text: '동서남북을 지키는 네 천왕이 문 안 양쪽에 서서 나쁜 기운을 막고 불법을 지킵니다. 가운데 길로 걸어 들어가며 양옆의 천왕을 올려다보세요.',
      act: '사천왕께 인사하기', done: '도량을 지켜 주시는 사천왕께 고개 숙여 인사드렸습니다.' },
    spring:   { x: 19.6, z: 33, fx: 24, fz: 33, name: '각운샘', han: '覺雲泉', kind: '샘', img: '창건설화_각운샘_그림.jpg',
      short: '각운 스님이 얼굴을 비춰 보았다는 창건 설화의 샘',
      text: '창건 설화 속 바위틈 샘물을 돌 수반에 받아 두었습니다. 지나는 길에 한 모금 마시고 마음을 맑힙니다.',
      act: '샘물 한 모금 마시기', done: '맑은 샘물에 얼굴을 비춰 보고, 한 모금 마셨습니다.' },
    bell:     { x: 26.6, z: 15.4, fx: 28, fz: 12.6, name: '범종각', han: '梵鐘閣', kind: '누각', img: '범종각_암봉.jpg',
      short: '돌 기단 위에 범종을 모신 누각',
      text: '새벽과 저녁 예불 전에 울려 모든 생명을 깨웁니다. 1936년에 만든 범종의 맑은 소리는 계곡 아래 마을까지 들립니다.',
      act: '범종 울리기', done: '데엥— 맑은 종소리가 계곡 아래까지 퍼져 갑니다.' },
    tower:    { x: 2, z: 1.2, fx: 2, fz: -4, name: '삼층석탑', han: '三層石塔', kind: '탑', img: '대웅전_석탑_바다.jpg',
      short: '대웅전 앞마당에 선, 진성사에서 가장 오래된 탑',
      text: '조선 초에 세운 화강암 탑으로, 임진왜란의 불길 속에서도 무너지지 않았습니다. 기단에는 활짝 핀 연꽃이 새겨져 있습니다.',
      act: '탑돌이 하기', done: '소원을 품고 탑을 한 바퀴 천천히 돌았습니다.' },
    daeung:   { x: 2, z: -10.2, fx: 2, fz: -22, name: '대웅전', han: '大雄殿', kind: '법당', room: true, img: '대웅전_암봉_바다.jpg',
      short: '석가모니 부처님을 모신 진성사의 중심 법당',
      inShort: '가운데 석가모니 부처님, 양옆에 두 보살님을 모셨습니다. 빈 방석을 누르면 가서 앉습니다.',
      text: '1664년 다시 지은 건물로, 연꽃과 모란을 새긴 꽃살문과 2026년에 새로 칠한 단청이 아름답습니다. 하루 세 번 예불이 올려집니다.',
      act: '삼배 올리기', done: '부처님께 정성껏 세 번 절을 올렸습니다.', hello: '대웅전 안입니다. 부처님 앞으로 걸어가 삼배를 올려 보세요.' },
    gwaneum:  { x: -30, z: 19.4, fx: -30, fz: 10.5, name: '관음전', han: '觀音殿', kind: '법당', room: true, img: '관음전_정면.jpg',
      short: '자비의 관세음보살을 모신 기도 공간',
      inShort: '연꽃을 든 관세음보살님과 천 분의 작은 부처님을 모셨습니다. 빈 방석을 누르면 가서 앉습니다.',
      text: '세상의 소리를 들어 주는 관세음보살께 가족의 평안을 비는 기도가 이곳에서 올려집니다.',
      act: '소원 연등 올리기', done: '가족의 평안을 비는 연등 하나가 법당 위로 떠올랐습니다.', hello: '관음전 안입니다. 관세음보살님께 소원 연등을 올려 보세요.' },
    nugak:    { x: 19, z: -31, fx: 19, fz: -80, name: '누각', kind: '전망', img: '누각_바다_전망.jpg',
      short: '경내 끝 언덕, 바다를 내려다보는 육각 누각',
      text: '계곡 너머로 바다와 섬들이 한눈에 내려다보입니다. 예불을 마친 스님들이 잠시 쉬어 가는 자리입니다.',
      act: '바다 바라보기', done: '계곡 너머로 펼쳐진 바다를 한참 바라보았습니다.' },
    sansin:   { x: 30, z: -22, fx: 30, fz: -29, name: '산신각', han: '山神閣', kind: '법당', room: true, img: '사찰_가을_암벽.jpg',
      short: '경내 안쪽 언덕에 산신을 모신 작은 전각',
      inShort: '소나무 아래 호랑이와 함께 앉은 산신 탱화를 모셨습니다. 빈 방석을 누르면 가서 앉습니다.',
      text: '본각산을 지키는 산신을 모셨습니다. 산길을 오가는 이들의 무사함을 빕니다.',
      act: '산신께 인사 올리기', done: '산을 지켜 주시는 산신께 정성껏 인사드렸습니다.', hello: '산신각 안입니다. 산신 탱화 앞에서 인사를 올려 보세요.' },
  };
  const ORDER = ['iljumun', 'cheonwang', 'spring', 'bell', 'tower', 'daeung', 'gwaneum', 'nugak', 'sansin'];

  /* ── 상태 ── */
  const S = { yaw: 0, pitch: .42, dist: PHONE ? 9.5 : 8, path: [], speed: 4.2, busy: false, anim: null, t: 0, entered: false, sound: true, keys: {}, room: null, sit: false, armDoor: true, armExit: false };
  let SP = OUT;   // 지금 있는 공간 (바깥 경내 또는 법당 안)
  char.position.set(PLACES.gate.x, 0, PLACES.gate.z);
  char.rotation.y = Math.PI; char.userData.turn = Math.PI;
  const look = new T.Vector3(), want = new T.Vector3(), lookCur = new T.Vector3();

  function heightAt(x, z) {
    if (SP !== OUT) return 0;
    let h = 0;
    OUT.levels.forEach(([a, b, c, d, lh]) => { if (x >= a && x <= b && z >= c && z <= d) h = Math.max(h, lh); });
    OUT.ramps.forEach(([a, b, c, d, lh]) => { if (x >= a && x <= b && z >= c && z <= d) h = Math.max(h, lh * (1 - (z - c) / (d - c))); });
    return h;
  }
  function blocked(x, z) {
    if (SP === OUT) {
      const inYard = x > -41.5 && x < 41.5 && z > -37.5 && z < 37.6;
      const onPath = Math.abs(x - 2) < 5 && z >= 37 && z < 88;
      if (!inYard && !onPath) return true;
    } else {
      const [a, b, c, d] = SP.bounds;
      if (x < a || x > b || z < c || z > d) return true;
    }
    return SP.walls.some(([a, b, c, d]) => x > a - .45 && x < b + .45 && z > c - .45 && z < d + .45);
  }
  /* 길 찾기: 공간을 0.8 칸 격자로 나눠 전각·난간을 돌아가는 길(A*)을 찾고, 곧게 갈 수 있는 곳은 줄여 감 */
  const CELL = .8;
  function nav() {
    if (SP.nav) return SP.nav;
    const [x0, x1, z0, z1] = SP === OUT ? [-42, 42, -38, 88] : SP.bounds;
    const nx = Math.floor((x1 - x0) / CELL) + 1, nz = Math.floor((z1 - z0) / CELL) + 1, free = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) free[j * nx + i] = blocked(x0 + i * CELL, z0 + j * CELL) ? 0 : 1;
    return (SP.nav = { x0, z0, nx, nz, free });
  }
  function clearLine(ax, az, bx, bz) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .25);
    for (let k = 1; k <= n; k++) if (blocked(ax + (bx - ax) * k / n, az + (bz - az) * k / n)) return false;
    return true;
  }
  function findPath(sx, sz, tx, tz) {
    if (clearLine(sx, sz, tx, tz)) return [[tx, tz]];
    const G = nav(), { x0, z0, nx, nz, free } = G;
    const cellOf = (x, z) => [Math.max(0, Math.min(nx - 1, Math.round((x - x0) / CELL))), Math.max(0, Math.min(nz - 1, Math.round((z - z0) / CELL)))];
    const nearFree = (i, j) => {   // 막힌 칸이면 가장 가까운 빈 칸
      if (free[j * nx + i]) return j * nx + i;
      for (let r = 1; r < 6; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        const a = i + di, b = j + dj;
        if (a >= 0 && b >= 0 && a < nx && b < nz && free[b * nx + a]) return b * nx + a;
      }
      return -1;
    };
    const s = nearFree(...cellOf(sx, sz)), t = nearFree(...cellOf(tx, tz));
    if (s < 0 || t < 0) return null;
    const N = nx * nz, gS = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), shut = new Uint8Array(N);
    const heap = [], hv = [];
    const push = (n, f) => { heap.push(n); hv.push(f); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (hv[p] <= hv[k]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; [hv[p], hv[k]] = [hv[k], hv[p]]; k = p; } };
    const pop = () => {
      const top = heap[0], ln = heap.pop(), lv = hv.pop();
      if (heap.length) { heap[0] = ln; hv[0] = lv; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && hv[l] < hv[m]) m = l; if (r < heap.length && hv[r] < hv[m]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; [hv[m], hv[k]] = [hv[k], hv[m]]; k = m; } }
      return top;
    };
    const ti = t % nx, tj = (t / nx) | 0, h = n => { const dx = Math.abs(n % nx - ti), dz = Math.abs(((n / nx) | 0) - tj); return Math.max(dx, dz) + .414 * Math.min(dx, dz); };
    gS[s] = 0; push(s, h(s));
    while (heap.length) {
      const c = pop();
      if (c === t) break;
      if (shut[c]) continue;
      shut[c] = 1;
      const ci = c % nx, cj = (c / nx) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const a = ci + di, b = cj + dj;
        if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
        const n = b * nx + a;
        if (!free[n] || shut[n]) continue;
        if (di && dj && (!free[cj * nx + a] || !free[b * nx + ci])) continue;   // 모서리 자르지 않기
        const g = gS[c] + (di && dj ? 1.414 : 1);
        if (g < gS[n]) { gS[n] = g; from[n] = c; push(n, g + h(n)); }
      }
    }
    if (from[t] < 0 && t !== s) return null;
    const cells = [];
    for (let n = t; n !== -1; n = from[n]) cells.unshift([x0 + (n % nx) * CELL, z0 + ((n / nx) | 0) * CELL]);
    if (!blocked(tx, tz)) cells.push([tx, tz]);
    // 곧게 갈 수 있는 중간 점은 건너뜀
    const out2 = [];
    let ax = sx, az = sz, k = 0;
    while (k < cells.length) {
      let far = k;
      for (let m = cells.length - 1; m > k; m--) if (clearLine(ax, az, cells[m][0], cells[m][1])) { far = m; break; }
      out2.push(cells[far]); [ax, az] = cells[far]; k = far + 1;
    }
    return out2;
  }
  function walkTo(x, z, then) {
    if (S.busy) return;
    S.sit = false;
    const path = findPath(char.position.x, char.position.z, x, z);
    if (!path || !path.length) return;
    S.path = path; S.then = then || null;
    ring.position.set(x, heightAt(x, z) + .08, z); ring.material.opacity = .9; ring.scale.setScalar(1);
  }
  const face = (fx, fz) => { char.userData.turn = Math.atan2(fx - char.position.x, fz - char.position.z); };
  function goPlace(id) {
    const p = PLACES[id];
    if (p.room) { enter(id); return; }   // 법당: 열린 문으로 걸어 들어가 부처님 앞쪽까지
    walkTo(p.x, p.z, () => face(p.fx, p.fz));
  }

  /* ── 공간 옮기기: 법당 안으로 · 밖으로 ── */
  let fading = false;
  function swap(fn) {
    if (fading) return;
    fading = true;
    stage.classList.add('is-fade');
    setTimeout(() => { fn(); S.snap = true; stage.classList.remove('is-fade'); fading = false; }, 280);
  }
  // 법당 들어가기 · 나오기: 화면 전환 없이 그대로 걸어서 (jump: 장소 목록에서 바로 옮겨 감)
  function enter(id, jump) {
    const R = ROOMS[id]; if (!R || S.busy) return;
    if (jump) {
      swap(() => {
        char.position.set(R.spawn[0], R.oy, R.spawn[1]);
        char.rotation.y = Math.PI; char.userData.turn = Math.PI;
        S.yaw = 0; S.pitch = .3; S.path = [];
      });
      return;
    }
    walkTo(R.spawn[0], R.spawn[1], () => face(R.face[0], R.face[1]));
  }
  function exit() {
    const R = ROOMS[S.room]; if (!R || S.busy) return;
    walkTo(R.door.out[0], R.door.out[1]);
  }
  outBtn.addEventListener('click', exit);

  /* ── 소리 (기기에서 바로 만듦) ── */
  let ac = null;
  function audio() {
    if (!S.sound) return null;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; }
  }
  function tone(parts, dur, type = 'sine', vol = .5, at = 0) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + at;
    parts.forEach(([f, g]) => {
      const o = a.createOscillator(), v = a.createGain();
      o.type = type; o.frequency.value = f;
      v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g * vol, t + .01); v.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(v); v.connect(a.destination); o.start(t); o.stop(t + dur + .1);
    });
  }
  const bellSound = () => tone([[98, .5], [196.5, .32], [294, .18], [393, .12], [523, .07], [661, .04]], 7, 'sine', .55);
  const mokSound = at => tone([[540, .8], [1080, .25], [1620, .1]], .16, 'triangle', .45, at);
  const dropSound = () => { tone([[880, .3], [1320, .1]], .5, 'sine', .3); tone([[660, .2]], .6, 'sine', .3, .12); };

  /* ── 동작 ── */
  const DUR = { hap: 1.8, bow: 4.4, bow1: 2.2, mok: 2.4, lamp: 2, look: 2.4, incense: 3.6 };
  function doAct(kind, then, n = 1) {
    if (S.busy) return false;
    S.path = [];
    if (kind !== 'hap' && kind !== 'mok') S.sit = false;   // 앉아 있다가 절·연등·향은 일어나서
    S.busy = true;
    S.anim = { kind, t: 0, n, dur: (DUR[kind] || 1.5) * n, then };
    if (kind === 'mok') [.25, .7, 1.15, 1.5, 1.85].forEach(d => mokSound(d));
    if (kind === 'lamp') setTimeout(floatLamp, 800);
    PROPS.mok.forEach(m => { m.visible = kind === 'mok'; });
    PROPS.inc.visible = kind === 'incense';
    return true;
  }
  // 손에 드는 물건: 목탁과 채, 향
  const PROPS = { mok: [], inc: null };
  {
    const J = char.userData.J, wood = new T.MeshStandardMaterial({ color: 0x8A4F24, roughness: .45 });
    const mk = ball(.075, wood, 0, -.33, .06, 1, .85, 1.1); J.el[0].add(mk);
    const stick = cyl(.01, .012, .24, wood, 0, -.34, .1, 6); stick.rotation.x = 1.2; J.el[1].add(stick);
    PROPS.mok = [mk, stick];
    const inc = cyl(.008, .008, .34, M(0x8A4A2A), 0, -.38, .08, 5); inc.rotation.x = .9; J.el[1].add(inc);
    inc.add(ball(.014, new T.MeshBasicMaterial({ color: new T.Color(0xFF7A30).multiplyScalar(4) }), 0, .17, 0));
    PROPS.inc = inc;
    [mk, stick, inc].forEach(m => { m.visible = false; });
  }
  const smokes = [];
  function offerIncense() {
    if (S.busy || !S.room) return;
    const R = ROOMS[S.room];
    if (Math.hypot(char.position.x - R.spot[0], char.position.z - R.spot[1]) > .4) { walkTo(R.spot[0], R.spot[1], () => { face(R.face[0], R.face[1]); setTimeout(offerIncense, 200); }); return; }
    face(R.face[0], R.face[1]);
    doAct('incense', () => toast('향 한 자루를 사르어 올렸습니다. 향 연기가 법당 안에 은은히 퍼집니다.'));
    S.anim.mid = () => {   // 향로에 향을 꽂음
      const [x, y, z] = R.burner, sx = x + (Math.random() - .5) * .14;
      const st = cyl(.01, .01, .42, M(0x8A4A2A), sx, y + .18, z, 5);
      st.add(ball(.016, new T.MeshBasicMaterial({ color: new T.Color(0xFF7A30).multiplyScalar(4) }), 0, .21, 0));
      R.scene.add(st);
      smokes.push({ sc: R.scene, x: sx, y: y + .4, z, t: 0, acc: 0, puffs: [] });
    };
  }
  const floats = [];
  function floatLamp() {
    const c = LAMPS[Math.floor(Math.random() * LAMPS.length)];
    const l = new T.Mesh(lampGeo, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(2.4), transparent: true }));
    l.scale.set(1, .85, 1);
    l.position.set(char.position.x, char.position.y + 2.4, char.position.z);
    out.add(l); floats.push({ m: l, t: 0, y0: l.position.y, top: S.room ? ROOMS[S.room].oy + ROOMS[S.room].H - 1 : 99 });
  }
  let bellSwing = 0, hitT = -1;
  const ripples = [];
  function pray(id) {
    if (S.busy) return;
    const p = PLACES[id];
    const finish = () => { toast(p.done); showCard(id, true); };
    // 법당 안: 먼저 부처님 앞 자리로 걸어감
    if (S.room) {
      const R = ROOMS[S.room];
      if (Math.hypot(char.position.x - R.spot[0], char.position.z - R.spot[1]) > .4) { walkTo(R.spot[0], R.spot[1], () => { face(R.face[0], R.face[1]); setTimeout(() => pray(id), 250); }); return; }
      face(R.face[0], R.face[1]);
      if (id === 'daeung') doAct('bow', finish, 3);   // 무릎 꿇고 큰절 세 번
      else if (id === 'gwaneum') doAct('lamp', finish);
      else doAct('bow', finish, 1);
      return;
    }
    face(p.fx, p.fz);
    if (id === 'bell') { hitT = 0; setTimeout(() => { bellSwing = 1; bellSound(); }, 750); doAct('hap', finish); }
    else if (id === 'spring') {
      dropSound();
      [0, 300, 600].forEach(d => setTimeout(() => {
        const r = new T.Mesh(new T.RingGeometry(.3, .42, 24), new T.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true }));
        r.rotation.x = -Math.PI / 2; r.position.set(24 + (Math.random() - .5), .74, 33 + (Math.random() - .5)); out.add(r); ripples.push({ m: r, t: 0 });
      }, d));
      doAct('bow1', finish);
    }
    else if (id === 'tower') {
      S.path = [];
      for (let i = 0; i <= 28; i++) { const a = Math.PI / 2 + i / 28 * Math.PI * 2; S.path.push([2 + Math.cos(a) * 3.6, -4 + Math.sin(a) * 3.6]); }
      S.path.push([p.x, p.z]);
      S.busy = true; S.tour = true;
      S.then = () => { S.busy = false; face(p.fx, p.fz); finish(); };
    }
    else if (id === 'iljumun') doAct('hap', finish);
    else if (id === 'nugak') doAct('look', finish);
    else doAct('bow1', finish);
  }

  /* ── 화면 위 안내 ── */
  let tt;
  function toast(msg) {
    clearTimeout(tt);
    toastEl.textContent = msg;
    toastEl.classList.toggle('on', !!msg);
    if (msg) tt = setTimeout(() => toastEl.classList.remove('on'), 4500);
  }
  let cardId = null, cardOpen = false;
  function showCard(id, force) {
    if (id === cardId && !force) return;
    cardId = id;
    if (!id) { cardEl.hidden = true; cardOpen = false; return; }
    const p = PLACES[id], inside = S.room === id;
    cardEl.hidden = false;
    let btns;
    if (inside) btns = `<button type="button" class="vc-act" id="vc-inc">향 올리기</button><button type="button" class="vc-act" id="vc-act">${p.act}</button><button type="button" class="vc-tog vc-full" id="vc-out">밖으로 나가기</button>`;
    else if (p.room) btns = `<button type="button" class="vc-act" id="vc-in">법당 안으로 들어가기</button><button type="button" class="vc-tog" id="vc-tog">${cardOpen ? '접기' : '자세히'}</button>`;
    else btns = `<button type="button" class="vc-act" id="vc-act">${p.act}</button><button type="button" class="vc-tog" id="vc-tog">${cardOpen ? '접기' : '자세히'}</button>`;
    cardEl.innerHTML = `<p class="vc-eye">${inside ? '법당 안' : p.kind}</p>
      <h2>${p.name}${p.han ? ` <small>${p.han}</small>` : ''}</h2>
      <p class="vc-short">${inside ? p.inShort : p.short}</p>
      ${inside ? '' : `<div class="vc-more"${cardOpen ? '' : ' hidden'}><img src="${IMG}${p.img}" alt="${p.name} 사진"><p>${p.text}</p></div>`}
      <div class="vc-btns">${btns}</div>`;
    const on = (bid, fn) => { const b = $(bid); b && b.addEventListener('click', fn); };
    on('vc-act', () => pray(id));
    on('vc-in', () => goPlace(id));
    on('vc-out', exit);
    on('vc-inc', offerIncense);
    on('vc-tog', () => { cardOpen = !cardOpen; showCard(id, true); });
  }
  // 장소 이동 목록: 누르면 그 자리로 바로 옮겨 감 (법당은 바로 안으로)
  function renderList() {
    listEl.innerHTML = ['gate'].concat(ORDER).map((id, i) => {
      const p = PLACES[id];
      return `<button type="button" data-id="${id}"><em>${i ? String(i).padStart(2, '0') : '·'}</em>${p.name}${p.room ? '<small>안으로</small>' : ''}</button>`;
    }).join('');
  }
  const placesBtn = $('v3-places');
  function toggleList(on) { listEl.hidden = !on; placesBtn.setAttribute('aria-expanded', on); }
  placesBtn.addEventListener('click', () => toggleList(listEl.hidden));
  listEl.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const id = b.dataset.id, p = PLACES[id];
    toggleList(false);
    if (S.busy || !S.entered) return;
    if (p.room) { enter(id, true); return; }
    swap(() => {
      S.path = [];
      char.position.set(p.x, heightAt(p.x, p.z), p.z);
      const a = Math.atan2(p.fx - p.x, p.fz - p.z);
      char.rotation.y = a; char.userData.turn = a;
      S.yaw = a + Math.PI; S.pitch = .5;
    });
  });

  /* ── 누르기 · 끌기 · 확대 ── */
  const ray = new T.Raycaster(), ptr = new T.Vector2();
  const pts = new Map();
  let drag = null, pinch = 0;
  const zoom = k => { S.dist = Math.min(30, Math.max(3, S.dist * k)); };
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) drag = { x: e.clientX, y: e.clientY, moved: 0 };
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); drag = null; }
  });
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch && d) zoom(pinch / d);
      pinch = d; return;
    }
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    drag.x = e.clientX; drag.y = e.clientY;
    if (drag.moved > 6 && S.entered) {
      S.yaw -= dx * .006;
      S.pitch = Math.min(1.25, Math.max(.05, S.pitch + dy * .004));
    }
  });
  const up = e => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = 0;
    if (drag && drag.moved <= 6 && e.type === 'pointerup' && S.entered) tap(e);
    if (!pts.size) drag = null;
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { if (!S.entered) return; e.preventDefault(); zoom(e.deltaY > 0 ? 1.1 : .9); }, { passive: false });
  function tap(e) {
    toggleList(false);
    if (fading) return;
    const r = cv.getBoundingClientRect();
    ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(SP.objs.concat(SP.pick), true)[0];
    if (!hit) return;
    let o = hit.object;
    for (let q = o; q; q = q.parent) if (q.userData.seat) {   // 방석: 가서 부처님 쪽을 보고 앉음
      const seat = q.userData.seat, R = roomAt(seat.x, seat.z);
      if (S.busy) return;
      walkTo(seat.x, seat.z, () => { face(R.face[0], R.face[1]); S.sit = true; toast('방석에 앉았습니다. 바닥을 누르면 일어나 걸어갑니다.'); });
      return;
    }
    while (o && !o.userData.place) o = o.parent;
    if (o) {
      const id = o.userData.place, R = ROOMS[id];
      if (R && S.room === id) walkTo(R.spot[0], R.spot[1], () => face(R.face[0], R.face[1]));   // 법당 안: 부처님 앞으로
      else goPlace(id);
      return;
    }
    const x = hit.point.x, z = hit.point.z;
    walkTo(x, z);
  }
  const KEYS = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
  cv.addEventListener('keydown', e => { const k = KEYS[e.code]; if (k && S.entered) { S.keys[k] = true; e.preventDefault(); } });
  cv.addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) S.keys[k] = false; });
  cv.addEventListener('blur', () => { S.keys = {}; });

  const ACT_MSG = { hap: '두 손을 모아 합장합니다.', bow: '무릎을 꿇고 정성껏 큰절을 올립니다.', mok: '똑 똑 똑— 목탁 소리가 울립니다.', lamp: '소원을 담은 연등 하나가 떠오릅니다.' };
  document.querySelectorAll('.v3-acts button').forEach(b => b.addEventListener('click', () => {
    if (!S.entered) return;
    if (doAct(b.dataset.act, () => {})) toast(ACT_MSG[b.dataset.act]);
  }));
  const soundBtn = $('v3-sound');
  soundBtn.addEventListener('click', () => {
    S.sound = !S.sound;
    soundBtn.setAttribute('aria-pressed', S.sound);
    soundBtn.setAttribute('aria-label', S.sound ? '소리 끄기' : '소리 켜기');
  });
  $('v3-full').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (stage.requestFullscreen) stage.requestFullscreen().catch(() => stage.classList.toggle('is-max'));
    else stage.classList.toggle('is-max');
  });
  $('v3-go').addEventListener('click', () => {
    S.entered = true;
    audio();
    startEl.classList.add('is-off');
    stage.classList.add('is-in');
    setTimeout(() => { startEl.hidden = true; }, 600);
    S.yaw = 0; S.intro = true;
    if (window.matchMedia('(max-width: 47.5em)').matches) {
      const top = document.querySelector('.top');
      window.scrollTo({ top: stage.getBoundingClientRect().top + window.scrollY - (top ? top.offsetHeight : 0), behavior: 'smooth' });
    }
    cv.focus({ preventScroll: true });
    toast(SOFT ? "브라우저의 하드웨어 가속이 꺼져 있어 화면이 느릴 수 있습니다. 설정 → 시스템에서 \"그래픽 가속 사용\"을 켜 주세요." : "바닥을 눌러 걸어 보세요. 대웅전·관음전·산신각은 문으로 걸어 들어갈 수 있습니다.");
  });

  /* ── 몸짓: 상황에 맞는 목표 자세를 만들고, 지금 자세를 그쪽으로 부드럽게 섞음 ── */
  function playerPose(dt) {
    const a = S.anim;
    let P, k = 8;
    if (S.moving) { S.t += dt * (S.tour ? 6.4 : 8.6); P = poseWalk(S.t, S.tour ? .75 : 1); k = 12; }
    else if (a) {
      a.t += dt;
      const u = Math.min(1, a.t / a.dur), w = sm(0, .18, u) * (1 - sm(.82, 1, u));
      const base = S.sit ? poseSit(basePose()) : basePose();
      if (a.kind === 'hap') { P = poseHap(base, w); P.spX += .06 * w; }
      else if (a.kind === 'bow1') P = poseHalfBow(u);
      else if (a.kind === 'bow') { P = poseBigBow(u >= 1 ? 0 : (u * a.n) % 1); k = 11; }
      else if (a.kind === 'mok') {
        P = base;
        P.shX0 = -.62; P.shY0 = -.55; P.shZ0 = -.05; P.elX0 = -1.25;
        P.shX1 = -.55; P.shY1 = .45; P.elX1 = -1.0 - .55 * Math.max(0, Math.sin(a.t * 13.5));
        mixIn(P, base, 1 - w);
      } else if (a.kind === 'lamp') {
        P = base; P.shX0 = P.shX1 = -2.55 * w; P.shZ0 = -.12 * w; P.shZ1 = .12 * w; P.elX0 = P.elX1 = -.35 * w; P.spX -= .1 * w; P.nkX = -.35 * w;
      } else if (a.kind === 'look') { P = base; P.nkX = -.32 * w; P.spX -= .06 * w; P.shX0 = P.shX1 = .15 * w; }
      else if (a.kind === 'incense') {
        P = poseHap(base, sm(0, .15, u) * (1 - sm(.3, .42, u)) + sm(.72, .82, u) * (1 - sm(.92, 1, u)));
        const reach = sm(.3, .45, u) * (1 - sm(.62, .74, u));
        P.shX1 += (-1.0 - P.shX1) * reach; P.shY1 += (.2 - P.shY1) * reach; P.elX1 += (-.55 - P.elX1) * reach;
        P.spX += .32 * reach + .45 * (sm(.8, .88, u) - sm(.92, 1, u));
        if (u > .55 && a.mid) { a.mid(); a.mid = null; PROPS.inc.visible = false; }
      }
      if (u >= 1) { S.anim = null; S.busy = false; PROPS.mok.forEach(m => { m.visible = false; }); PROPS.inc.visible = false; a.then && a.then(); }
    } else {
      S.t += dt;
      P = S.sit ? poseSit(basePose()) : basePose();
      P.spX += Math.sin(S.t * 1.3) * .012; P.shZ0 += Math.sin(S.t * 1.3) * .01; P.shZ1 -= Math.sin(S.t * 1.3) * .01;   // 숨쉬기
    }
    applyPose(char, P, dt, k);
  }
  // 스님들: 앉아서 숨쉬며 가끔 합장하고 앉은 채로 절함 / 탑돌이·경내 걷기
  {
    const a = monk('tour'); a.userData.npc.r = 5.4; out.add(a); OUT.npcs.push(a);
    const b = monk('walk'); b.userData.npc.route = [[-3, 17], [-3, 8], [-9, 8], [-9, 17]]; b.userData.npc.i = 0; b.position.set(-3, 0, 17); out.add(b); OUT.npcs.push(b);
  }
  function npcPose(m, dt) {
    const n = m.userData.npc;
    n.t += dt;
    let P, k = 6;
    if (n.mode === 'sit') {
      P = poseSit(basePose());
      const x = n.t % 16;
      const bow = sm(0, 1, x) - sm(2.6, 3.6, x), hap = sm(4.2, 5, x) - sm(8, 8.8, x);
      if (hap) poseHap(P, hap);
      P.spX += .95 * bow; P.pelX += .15 * bow; P.nkX += .35 * bow;
      P.shX0 += -.75 * bow; P.shX1 += -.75 * bow; P.elX0 += .6 * bow; P.elX1 += .6 * bow;
      P.spX += Math.sin(n.t * 1.2 + n.ph) * .015;
    } else {
      const sp = 1.05;
      let tx, tz;
      if (n.mode === 'tour') { n.a = (n.a || 0) + dt * sp / n.r; tx = 2 + Math.cos(n.a) * n.r; tz = -4 + Math.sin(n.a) * n.r; m.position.set(tx, 0, tz); m.rotation.y = Math.atan2(-Math.sin(n.a), Math.cos(n.a)); }
      else {
        const [x, z] = n.route[n.i], dx = x - m.position.x, dz = z - m.position.z, d = Math.hypot(dx, dz);
        if (d < .1) n.i = (n.i + 1) % n.route.length;
        else { m.position.x += dx / d * sp * dt; m.position.z += dz / d * sp * dt; let df = Math.atan2(dx, dz) - m.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); m.rotation.y += df * Math.min(1, dt * 4); }
      }
      n.ph += dt * 5.4; P = poseWalk(n.ph, .72); P.shX0 = P.shX1 = -.42; P.shY0 = -.95; P.shY1 = .95; P.elX0 = P.elX1 = -1.95;   // 합장한 채 천천히 걸음
      k = 12;
    }
    applyPose(m, P, dt, k);
  }

  /* ── 가볍게 그리기: 움직이지 않는 물건은 같은 재질끼리 한 덩어리로 합쳐 한 번에 그림 (그리는 횟수를 크게 줄여 끊김 없이) ──
     움직이는 것(사람·종·당목)과 누르는 것(바닥·방석·불상 등 장소)은 그대로 둠 */
  function mergeStatic(scene, keep) {
    scene.updateMatrixWorld(true);
    const buckets = new Map();
    const mkey = m => [m.type, m.color && m.color.getHexString(), m.map && m.map.uuid, m.emissive && m.emissive.getHexString(), m.emissiveIntensity,
      m.transparent, m.alphaTest, m.side, m.metalness, m.roughness, m.envMapIntensity, m.flatShading, m.opacity].join('|');
    const walk = (o, root) => {
      if (o.userData.npc || o.userData.dyn || keep.has(o)) return;
      if (o !== scene && (o.userData.place || o.userData.root)) root = o;
      o.children.slice().forEach(c => walk(c, root));
      if (!o.isMesh || o.isInstancedMesh || o.userData.place || o.userData.seat || o.children.length) return;
      const a = o.geometry.attributes;
      if (!a.position || !a.normal || !a.uv || a.color || Array.isArray(o.material) || o.material.vertexColors) return;
      const k = root.uuid + '|' + mkey(o.material) + '|' + o.castShadow + o.receiveShadow;
      if (!buckets.has(k)) buckets.set(k, { root, mat: o.material, cast: o.castShadow, recv: o.receiveShadow, list: [] });
      buckets.get(k).list.push(o);
    };
    walk(scene, scene);
    const inv = new T.Matrix4(), m4 = new T.Matrix4();
    const cat = arrs => { const r = new Float32Array(arrs.reduce((s, x) => s + x.length, 0)); let i = 0; arrs.forEach(x => { r.set(x, i); i += x.length; }); return r; };
    buckets.forEach(b => {
      if (b.list.length < 2) return;
      inv.copy(b.root.matrixWorld).invert();
      const P = [], N = [], U = [];
      b.list.forEach(o => {
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        m4.multiplyMatrices(inv, o.matrixWorld); g.applyMatrix4(m4);
        P.push(g.attributes.position.array); N.push(g.attributes.normal.array); U.push(g.attributes.uv.array);
        g.dispose(); o.parent.remove(o);
      });
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(cat(P), 3));
      g.setAttribute('normal', new T.BufferAttribute(cat(N), 3));
      g.setAttribute('uv', new T.BufferAttribute(cat(U), 2));
      g.computeBoundingSphere();
      const mm = new T.Mesh(g, b.mat); mm.castShadow = b.cast; mm.receiveShadow = b.recv; b.root.add(mm);
    });
  }
  bellMesh.userData.dyn = striker.userData.dyn = true;
  Object.values(ROOMS).forEach(R => { R.scene.userData.root = R.detail.userData.root = true; });
  mergeStatic(out, new Set([char, ring].concat(OUT.pick)));

  /* ── 2단계 화질: 밝은 빛이 은은하게 번지고(블룸) 화면 가장자리가 살짝 어두워짐(비네트). WebGL2가 안 되면 그냥 그림 ── */
  const post = (() => {
    if (!renderer.capabilities.isWebGL2) return null;
    try {
      const hf = { type: T.HalfFloatType };
      const rt = new T.WebGLRenderTarget(4, 4, Object.assign({ samples: PHONE ? 2 : 4 }, hf));
      const ba = new T.WebGLRenderTarget(4, 4, hf), bb = new T.WebGLRenderTarget(4, 4, hf);
      const vs = 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
      const mk = (fs, u, tm) => new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: !!tm });
      // 1) 아주 밝은 곳(촛불·연등·햇빛 반사)만 골라냄
      const bright = mk(`uniform sampler2D t; varying vec2 vUv;
void main() { vec3 c = texture2D(t, vUv).rgb; float l = max(max(c.r, c.g), c.b); gl_FragColor = vec4(c * smoothstep(1.05, 2.4, l), 1.); }`, { t: { value: null } });
      // 2) 작게 줄여 흐리게 번지게 함
      const blur = mk(`uniform sampler2D t; uniform vec2 d; varying vec2 vUv;
void main() {
  vec3 s = texture2D(t, vUv).rgb * .227;
  s += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * .316;
  s += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * .070;
  gl_FragColor = vec4(s, 1.);
}`, { t: { value: null }, d: { value: new T.Vector2() } });
      // 3) 원래 화면 + 번진 빛 + 가장자리 어둡게 → 영화 같은 색 변환(ACES)
      const comp = mk(`uniform sampler2D t; uniform sampler2D b; uniform float k; uniform float v; varying vec2 vUv;
void main() {
  vec3 c = texture2D(t, vUv).rgb + texture2D(b, vUv).rgb * k;
  vec2 q = vUv - .5; c *= 1. - dot(q, q) * v;
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
}`, { t: { value: null }, b: { value: null }, k: { value: .6 }, v: { value: .62 } }, true);
      const qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2), comp);
      quad.frustumCulled = false; qs.add(quad);
      const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(qs, qc); };
      const sz = new T.Vector2();
      let W = 0, H = 0, bw = 1, bh = 1;
      return {
        render(scene, cam) {
          renderer.getDrawingBufferSize(sz);
          if (sz.x !== W || sz.y !== H) { W = sz.x; H = sz.y; bw = Math.max(1, W >> 2); bh = Math.max(1, H >> 2); rt.setSize(W, H); ba.setSize(bw, bh); bb.setSize(bw, bh); }
          renderer.setRenderTarget(rt); renderer.render(scene, cam);
          bright.uniforms.t.value = rt.texture; pass(bright, ba);
          for (let i = 1; i <= 2; i++) {
            blur.uniforms.t.value = ba.texture; blur.uniforms.d.value.set(i / bw, 0); pass(blur, bb);
            blur.uniforms.t.value = bb.texture; blur.uniforms.d.value.set(0, i / bh); pass(blur, ba);
          }
          comp.uniforms.t.value = rt.texture; comp.uniforms.b.value = ba.texture; pass(comp, null);
        },
      };
    } catch (e) { return null; }
  })();
  let postOK = !!post;
  function draw() {
    if (postOK) { try { post.render(out, camera); return; } catch (e) { postOK = false; renderer.setRenderTarget(null); } }
    renderer.render(out, camera);
  }

  /* ── 매 장면 ── */
  let last = performance.now(), running = false, nearT = 0;
  // 기기가 버거워하면(2초 평균 40fps 아래) 화질을 한 단계씩 낮춤: 해상도 → 빛 번짐 끄기·그림자 줄이기
  const perf = { t: 0, n: 0, q: 2, wait: 3 };
  function lowerQuality() {
    perf.q--;
    if (perf.q === 1) renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    else {
      postOK = false; renderer.setPixelRatio(1);
      sun.shadow.mapSize.set(2048, 2048); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
    size();
  }
  // 브라우저 하드웨어 가속이 꺼져 있으면(그래픽 카드 대신 CPU로 그림) 처음부터 가장 가볍게
  const SOFT = (() => { try { const gl = renderer.getContext(), x = gl.getExtension("WEBGL_debug_renderer_info"); return !!x && /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)); } catch (e) { return false; } })();
  if (SOFT) { lowerQuality(); lowerQuality(); }
  function frame(now) {
    if (!running) return;
    const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now;
    if (perf.wait > 0) perf.wait -= raw;   // 처음 몇 초(준비 중)는 재지 않음
    else if (perf.q > 0 && raw < 1) {
      perf.t += raw; perf.n++;
      if (perf.t > 2) { if (perf.t / perf.n > 1 / 40) { lowerQuality(); perf.wait = 1.5; } perf.t = perf.n = 0; }
    }
    update(dt, now);
    draw();
    requestAnimationFrame(frame);
  }
  function update(dt, now) {
    let kx = 0, kz = 0;
    if (S.keys.f) { kx -= Math.sin(S.yaw); kz -= Math.cos(S.yaw); }
    if (S.keys.b) { kx += Math.sin(S.yaw); kz += Math.cos(S.yaw); }
    if (S.keys.l) { kx -= Math.cos(S.yaw); kz += Math.sin(S.yaw); }
    if (S.keys.r) { kx += Math.cos(S.yaw); kz -= Math.sin(S.yaw); }
    S.moving = false;
    const P = char.position;
    if ((kx || kz) && !S.busy && !fading) {
      S.path = [];
      const l = Math.hypot(kx, kz), st = S.speed * dt, nx = P.x + kx / l * st, nz = P.z + kz / l * st;
      if (!blocked(nx, nz)) { P.x = nx; P.z = nz; }
      else if (!blocked(nx, P.z)) P.x = nx;
      else if (!blocked(P.x, nz)) P.z = nz;
      char.userData.turn = Math.atan2(kx, kz);
      S.moving = true;
    } else if (S.path.length && !fading) {
      const [tx, tz] = S.path[0];
      const dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz);
      const st = (S.tour ? S.speed * .55 : S.speed) * dt;
      S.moving = true;
      if (d <= st) {
        P.x = tx; P.z = tz;
        S.path.shift();
        if (!S.path.length) { S.tour = false; S.moving = false; const f = S.then; S.then = null; f && f(); }
      } else {
        const nx = P.x + dx / d * st, nz = P.z + dz / d * st;
        if (S.tour || !blocked(nx, nz)) { P.x = nx; P.z = nz; }
        else if (Math.abs(dx) > .3 && !blocked(nx, P.z)) P.x = nx;
        else if (Math.abs(dz) > .3 && !blocked(P.x, nz)) P.z = nz;
        else { S.path = []; S.then = null; S.moving = false; }
        if (d > .05) char.userData.turn = Math.atan2(dx, dz);
      }
    }
    // 돌 기단·계단 높이를 따라 오르내림
    const gy = heightAt(P.x, P.z);
    P.y += (gy - P.y) * Math.min(1, dt * 14);
    // 지금 어느 법당 안에 있는지 (문턱을 넘으면 저절로 바뀜)
    const nr = roomAt(P.x, P.z), nid = nr ? nr.id : null;
    if (nid !== S.room) {
      S.room = nid; outBtn.hidden = !nid; cardId = null;
      if (nid && S.entered) toast(PLACES[nid].hello);
    }
    let df = char.userData.turn - char.rotation.y;
    df = Math.atan2(Math.sin(df), Math.cos(df));
    char.rotation.y += df * Math.min(1, dt * 10);
    playerPose(dt);
    // 법당 안 꾸밈은 카메라가 가까울 때만 그리고 움직임 (멀리서는 건물 껍데기만)
    Object.values(ROOMS).forEach(R => { R.detail.visible = S.room === R.id || Math.hypot(camera.position.x - R.door.x, camera.position.z - R.door.z) < 26; });
    OUT.npcs.forEach(m => { if (!m.parent || m.parent.visible) npcPose(m, dt); });
    // 향 연기: 가늘게 피어올라 퍼지며 사라짐
    smokes.forEach(s => {
      s.t += dt; s.acc += dt;
      if (s.t < 90 && s.acc > .16) {
        s.acc = 0;
        const sp = new T.Sprite(new T.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 }));
        sp.position.set(s.x, s.y, s.z); sp.scale.setScalar(.12); s.sc.add(sp); s.puffs.push({ sp, t: 0, ph: Math.random() * 6 });
      }
      for (let i = s.puffs.length - 1; i >= 0; i--) {
        const f = s.puffs[i]; f.t += dt;
        f.sp.position.y = s.y + f.t * .42; f.sp.position.x = s.x + Math.sin(f.t * 1.3 + f.ph) * .06 * f.t;
        f.sp.scale.setScalar(.12 + f.t * .17);
        f.sp.material.opacity = Math.min(.45, f.t * .9) * Math.max(0, 1 - f.t / 5.5);
        if (f.t > 5.5) { s.sc.remove(f.sp); f.sp.material.dispose(); s.puffs.splice(i, 1); }
      }
    });
    // 누른 곳 고리 · 물결 · 떠오르는 연등 · 종
    if (ring.material.opacity > 0) { ring.material.opacity = Math.max(0, ring.material.opacity - dt * .9); ring.scale.multiplyScalar(1 + dt * .4); }
    for (let i = ripples.length - 1; i >= 0; i--) { const r = ripples[i]; r.t += dt; r.m.scale.setScalar(1 + r.t * 3); r.m.material.opacity = Math.max(0, 1 - r.t / 1.6); if (r.t > 1.6) { out.remove(r.m); ripples.splice(i, 1); } }
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i]; f.t += dt;
      f.m.position.y = Math.min(f.top, f.y0 + f.t * (f.top < 99 ? 1.4 : 2.6));
      f.m.position.x += Math.sin(f.t * 2) * dt * .5;
      f.m.material.opacity = Math.max(0, Math.min(1, 3 - f.t * .5));
      if (f.t > 6) { f.m.parent && f.m.parent.remove(f.m); floats.splice(i, 1); }
    }
    if (hitT >= 0) {   // 당목: 뒤로 당겼다가 종을 치고 제자리로
      hitT += dt;
      let r;
      if (hitT < .6) r = .45 * Math.sin(hitT / .6 * Math.PI / 2);
      else if (hitT < .75) r = .45 - .6 * (hitT - .6) / .15;
      else r = -.15 * Math.max(0, 1 - (hitT - .75) / 1.2);
      striker.rotation.z = r;
      if (hitT > 2) { hitT = -1; striker.rotation.z = 0; }
    }
    if (bellSwing > 0) { bellSwing = Math.max(0, bellSwing - dt * .3); bellMesh.rotation.z = Math.sin(now / 180) * .1 * bellSwing; }
    // 카메라: 입장 전에는 항공 사진 같은 높은 시점, 입장 후에는 캐릭터 뒤에서 따라감
    if (!S.entered) {
      const a = Math.sin(now / 7000) * .12, k = camera.aspect < 1 ? 1.75 : camera.aspect < 1.4 ? 1.25 : 1;   // 세로 화면은 더 멀리서
      camera.position.set(4 + Math.sin(a) * 70 * k, 44 * k, -12 + Math.cos(a) * 82 * k);
      camera.lookAt(4, -4, -22);
    } else {
      const R = S.room && ROOMS[S.room], inside = !!R && P.z < R.box[3] - 1.2;   // 문턱을 한 걸음 넘으면 카메라도 따라 들어감
      const dist = inside ? Math.min(S.dist, 6) : S.dist;
      const D0 = !inside && DOORS.find(d => Math.abs(P.x - d.x) < 2.6 && P.z > d.z - 2.6 && P.z < d.z + 4.5);
      const by = P.y + 1.35;
      want.set(P.x + Math.sin(S.yaw) * Math.cos(S.pitch) * dist, by + Math.sin(S.pitch) * dist, P.z + Math.cos(S.yaw) * Math.cos(S.pitch) * dist);
      if (inside) {   // 법당 벽·천장 밖으로 나가지 않게 (가까워진 만큼 조금 높여 어깨 너머로 봄)
        const wx = Math.max(R.box[0] + .5, Math.min(R.box[1] - .5, want.x));
        const dd = R.door, thru = Math.abs(want.x - dd.x) < dd.dw / 2 - .5;   // 문과 일직선이면 열린 문 밖에서 들여다보듯 물러날 수 있음
        const wz = Math.max(R.box[2] + .5, Math.min(thru ? R.box[3] + 4 : R.box[3] - .3, want.z));
        const lost = Math.hypot(want.x - wx, want.z - wz);
        let wy = Math.min(R.oy + R.H - .8, want.y + lost * .3);
        if (wz > R.box[3] - .3) wy = Math.min(wy, dd.ph + dd.dh - .3);
        want.set(wx, wy, wz);
      } else if (D0) {   // 법당 문간: 카메라를 문 높이 아래·문 폭 안으로 맞춰 열린 문 너머로 들여다봄
        want.y = Math.min(want.y, D0.ph + D0.dh - .3);
        if (want.z > D0.z - .4) want.x = Math.max(D0.x - D0.dw / 2 + .5, Math.min(D0.x + D0.dw / 2 - .5, want.x));
        else { const Rd = ROOMS[D0.id]; want.x = Math.max(Rd.box[0] + .5, Math.min(Rd.box[1] - .5, want.x)); want.z = Math.max(Rd.box[2] + .5, want.z); }
      } else {   // 바깥: 카메라가 탑·전각 속으로 들어가지 않게 가까이 당김
        const inWall = (x, z) => OUT.walls.some(([a, b, c, d]) => x > a - .3 && x < b + .3 && z > c - .3 && z < d + .3);
        let k = 1;
        if (want.y < P.y + 7) for (let s = .2; s <= 1.001; s += .1) if (inWall(P.x + (want.x - P.x) * s, P.z + (want.z - P.z) * s)) { k = Math.max(.3, s - .12); break; }
        if (k < 1) want.set(P.x + (want.x - P.x) * k, by + (want.y - by) * k + (1 - k) * 2.2, P.z + (want.z - P.z) * k);
      }
      const snapNow = S.snap;
      if (S.snap) { camera.position.copy(want); S.snap = false; }
      else if (S.intro) { camera.position.lerp(want, Math.min(1, dt * 1.6)); if (camera.position.distanceTo(want) < .3) S.intro = false; }
      else camera.position.lerp(want, Math.min(1, dt * 9));
      S.low = (S.low || 0) + (((S.sit || (S.anim && S.anim.kind === 'bow')) ? 1 : 0) - (S.low || 0)) * Math.min(1, dt * 3);
      if (inside) look.set(P.x - Math.sin(S.yaw) * 1.2 * (1 - S.low * .6), P.y + 1 + R.lookY * .35 - S.low * .75, P.z - Math.cos(S.yaw) * 1.2 * (1 - S.low * .6));   // 법당 안: 캐릭터 앞쪽(불단 쪽)을 봄
      else look.set(P.x, P.y + 1.25, P.z);
      if (snapNow || !S.lookInit) { lookCur.copy(look); S.lookInit = true; }
      lookCur.lerp(look, Math.min(1, dt * 7));
      camera.lookAt(lookCur);
      // 안내 카드: 바깥은 가까운 곳, 법당 안은 그 법당
      nearT -= dt;
      if (nearT <= 0) {
        nearT = .25;
        if (S.room) showCard(S.room);
        else {
          let best = null, bd = 7.5;
          ORDER.forEach(id => { const p = PLACES[id], d = Math.hypot(p.x - P.x, p.z - P.z); if (d < bd) { bd = d; best = id; } });
          showCard(best);
        }
      }
    }
  }

  function size() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 66 : 55;   // 세로 화면은 조금 넓게
    camera.updateProjectionMatrix();
  }
  function fitPhone() {
    if (!window.matchMedia('(max-width: 47.5em)').matches) { stage.style.height = ''; return; }
    const top = document.querySelector('.top'), bar = document.querySelector('.tbar');
    stage.style.height = Math.max(420, window.innerHeight - (top ? top.offsetHeight : 0) - (bar ? bar.offsetHeight : 0)) + 'px';
  }
  fitPhone();
  window.addEventListener('orientationchange', () => setTimeout(fitPhone, 300));
  new ResizeObserver(size).observe(stage);
  size();
  let inView = true;
  function run(on) { if (on && !running) { running = true; last = performance.now(); perf.wait = 1; requestAnimationFrame(frame); } else if (!on) running = false; }
  new IntersectionObserver(es => { inView = es[0].isIntersecting; run(inView && !document.hidden); }).observe(stage);
  document.addEventListener('visibilitychange', () => run(inView && !document.hidden));
  renderList();
  run(true);
  window.JS_VR = { S, PLACES, char, goPlace, walkTo, pray, doAct, update, enter: id => enter(id, true), walkIn: enter, exit, render: draw, camera, room: () => S.room, ROOMS, findPath, blocked, renderer, scene: out };   // 점검용
})();
