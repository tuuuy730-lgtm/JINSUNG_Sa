/* 가상 사찰(pages/vr.html) — 3D 진성사 경내를 순례자 캐릭터로 걸어 다니는 가상 순례 (three.js: js/lib/three.min.js)
   · 바닥을 누르면 그곳까지 걸어감 · 끌면 화면을 돌려 둘러봄 · 휠/두 손가락으로 확대·축소 · 키보드 화살표/WASD 로도 걸음
   · 전각 가까이 가면 왼쪽 아래에 안내 카드가 나오고, 참배하면 순례 도장을 받음 (이 기기에 저장)
   · 아래 동작 단추: 합장 · 절하기 · 목탁 · 연등
   방향: x = 동(오른쪽), z = 남(입구 쪽), y = 위. 입구(남쪽)에서 북쪽으로 오르며 산신각이 가장 안쪽 */
(() => {
  const stage = document.getElementById('temple');
  const cv = document.getElementById('v3-cv');
  if (!stage || !cv) return;
  const $ = id => document.getElementById(id);
  const startEl = $('v3-start'), cardEl = $('v3-card'), listEl = $('v3-list'), toastEl = $('v3-toast'), stampsEl = $('vt-stamps');
  const IMG = '../images/';
  const KEY = 'jinseong-vr-stamps';
  const PHONE = window.matchMedia('(max-width: 47.5em)').matches;
  if (window.matchMedia('(hover: none)').matches) $('v3-help').textContent = '바닥 누르기 · 끌어서 둘러보기 · 두 손가락으로 확대/축소';

  const fail = () => { $('v3-fail').hidden = false; startEl.hidden = true; };
  if (!window.THREE) { fail(); return; }
  const T = window.THREE;
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas: cv, antialias: true }); } catch (e) { fail(); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, PHONE ? 1.75 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const scene = new T.Scene();
  const SKY = 0xE8D6B8;
  scene.background = new T.Color(SKY);
  scene.fog = new T.Fog(SKY, 70, 230);
  const camera = new T.PerspectiveCamera(55, 1, 0.1, 600);

  scene.add(new T.HemisphereLight(0xFFF1DA, 0x5E5038, 0.7));
  const sun = new T.DirectionalLight(0xFFDDB0, 0.8);
  sun.position.set(45, 70, 35);
  sun.castShadow = true;
  sun.shadow.mapSize.set(PHONE ? 1024 : 2048, PHONE ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 85, bottom: -85, near: 10, far: 220 });
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  /* ── 그림 무늬(캔버스로 만드는 질감) ── */
  function canvasTex(w, h, draw, rx = 1, ry = 1) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 4;
    return t;
  }
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const grassTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#7E965A'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { g.fillStyle = ['#6E8650', '#8FA46A', '#788F55', '#9C9862'][i % 4]; g.fillRect(rnd() * w, rnd() * h, 2, 3 + rnd() * 3); }
  }, 60, 60);
  const stoneTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8E8B84'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) {
      let x = r % 2 ? -40 : 0;
      while (x < w) {
        const sw = 60 + rnd() * 40, v = Math.round(120 + rnd() * 40);
        g.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
        g.fillRect(x + 3, r * h / 4 + 3, sw - 6, h / 4 - 6);
        x += sw;
      }
    }
  }, 1, 8);
  const gravelTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#D6C8AC'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) { g.fillStyle = ['#C9B994', '#E4D8C0', '#BFAE8C'][i % 3]; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  }, 10, 6);
  const roofTex = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#4A4540'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#35312D'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 5, h);
    g.fillStyle = '#5A544D'; for (let x = 8; x < w; x += 16) g.fillRect(x, 0, 2, h);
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
      g.fillStyle = '#E8C977'; g.font = '700 78px "Noto Serif KR", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, w / 2, h / 2 + 4);
    });
  }

  /* ── 재료(색) ── */
  const M = (color, o = {}) => new T.MeshLambertMaterial(Object.assign({ color }, o));
  const mat = {
    stone: M(0xBDB3A2), stone2: M(0xA39886), granite: M(0xCFC7B8), pillar: M(0x9A3A2C), wall: M(0xF1E6D0),
    dan: M(0x2F7A75), gold: M(0xC9A24D), roof: M(0xFFFFFF, { map: roofTex, side: T.DoubleSide }), ridge: M(0x2A2622),
    door: M(0xFFFFFF, { map: doorTex }), wood: M(0x6B4A32), dark: M(0x3A332E),
    water: new T.MeshPhongMaterial({ color: 0x4F8F8B, shininess: 80 }),
    rock: M(0x9C978D, { flatShading: true }), bronze: new T.MeshPhongMaterial({ color: 0x7E6A3E, shininess: 60 }),
  };
  const shadow = (o, cast = true, recv = true) => { o.traverse(m => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = recv; } }); return o; };
  function box(w, h, d, m, x = 0, y = 0, z = 0) { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; }
  function cyl(rt, rb, h, m, x = 0, y = 0, z = 0, seg = 12) { const o = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y, z); return o; }

  /* 처마 끝이 위로 들린 기와지붕 (rr: 용마루 길이 비율) */
  function roof(W, D, y0, rh, ov, lift, rr = .55) {
    const pos = [], uv = [], idx = [], N = 14;
    const ew = W / 2 + ov, ed = D / 2 + ov, rx = W * rr / 2;
    const add = (x, y, z, u, v) => { pos.push(x, y, z); uv.push(u, v); return pos.length / 3 - 1; };
    [1, -1].forEach(s => {   // 앞·뒤 면
      const e = [], r = [];
      for (let i = 0; i <= N; i++) {
        const t = -1 + 2 * i / N;
        e.push(add(t * ew, y0 + lift * Math.pow(Math.abs(t), 3), s * ed, t * W / 2, 0));
        r.push(add(t * rx, y0 + rh, 0, t * W / 2, rh * 1.2));
      }
      for (let i = 0; i < N; i++) idx.push(e[i], e[i + 1], r[i + 1], e[i], r[i + 1], r[i]);
    });
    [1, -1].forEach(s => {   // 옆 면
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
    grp.add(new T.Mesh(g, mat.roof));
    const rl = W * rr + .6;
    grp.add(box(rl, .35, .5, mat.ridge, 0, y0 + rh + .1, 0));
    [-1, 1].forEach(s => { const c = box(.35, .7, .5, mat.ridge, s * rl / 2, y0 + rh + .3, 0); c.rotation.z = s * -.4; grp.add(c); });
    return grp;
  }

  /* 기단 + 기둥 + 문살 + 단청 + 지붕을 갖춘 전각 (앞이 +z 쪽) */
  function hall(o) {
    const { w, d, h, ph = 1, ov = 1.6, cols = 3, rh = h * .75, lift = 1, sign, open } = o;
    const g = new T.Group();
    g.add(box(w + 2.4, ph, d + 2.4, mat.stone, 0, ph / 2, 0));
    g.add(box(w + 2.5, .12, d + 2.5, M(0xD2C9B9), 0, ph, 0));
    for (let i = 0; i < 3; i++) g.add(box(2.6, ph * (3 - i) / 3, .5, mat.stone2, 0, ph * (3 - i) / 6, d / 2 + 1.45 + i * .5));
    const bay = w / cols, y1 = ph + h / 2;
    if (open) {   // 가운데로 지나갈 수 있는 문(천왕문)
      const side = (w - open) / 2;
      [-1, 1].forEach(s => g.add(box(side, h, d, mat.wall, s * (open / 2 + side / 2), y1, 0)));
      g.add(box(open, h * .28, d, mat.wall, 0, ph + h * .86, 0));
      [-1, 1].forEach(s => g.add(box(.12, h * .7, d - .4, M(s < 0 ? 0x2F5E8A : 0xB5452F), s * open / 2 * .98, ph + h * .36, 0)));
    } else {
      g.add(box(w, h, d, mat.wall, 0, y1, 0));
    }
    for (let i = 0; i < cols; i++) {
      const x = -w / 2 + bay * (i + .5);
      if (open && Math.abs(x) < open / 2) continue;
      g.add(box(bay - .5, h * .78, .1, mat.door, x, ph + h * .4, d / 2 + .06));
    }
    for (let i = 0; i <= cols; i++) {
      const x = -w / 2 + bay * i;
      [d / 2 + .1, -d / 2 - .1].forEach(z => g.add(cyl(.24, .26, h, mat.pillar, x, y1, z, 10)));
    }
    g.add(box(w + .4, .5, d + .4, mat.dan, 0, ph + h - .05, 0));
    g.add(box(w + .42, .12, d + .42, mat.gold, 0, ph + h - .32, 0));
    g.add(roof(w, d, ph + h + .1, rh, ov, lift));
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
  // 범종각: 벽 없는 누각과 범종
  let bellMesh;
  function bellHouse() {
    const g = new T.Group();
    g.add(box(6.4, .8, 6.4, mat.stone, 0, .4, 0));
    [[-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]].forEach(([x, z]) => g.add(cyl(.22, .24, 4.6, mat.pillar, x, 3.1, z, 10)));
    g.add(box(5.6, .45, 5.6, mat.dan, 0, 5.3, 0));
    g.add(roof(5, 5, 5.5, 2.4, 1.3, .9, .12));
    const pts = [new T.Vector2(0, 2.45)];
    for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new T.Vector2(.55 + .55 * Math.pow(t, 2.2) + (i === 12 ? .08 : 0), 2.4 - t * 2.4)); }
    bellMesh = new T.Group();
    const b = new T.Mesh(new T.LatheGeometry(pts, 24), mat.bronze);
    b.position.y = -2.6;
    bellMesh.add(b, cyl(.06, .06, .5, mat.dark, 0, -.1, 0));
    bellMesh.position.set(0, 5.05, 0);
    g.add(bellMesh);
    return shadow(g);
  }
  // 삼층석탑
  function pagoda() {
    const g = new T.Group();
    g.add(box(3.4, .9, 3.4, mat.granite, 0, .45, 0));
    g.add(box(2.8, .7, 2.8, M(0xC2B9A8), 0, 1.25, 0));
    let y = 1.6, bw = 1.8;
    for (let i = 0; i < 3; i++) {
      const bh = i ? .8 : 1.3;
      g.add(box(bw, bh, bw, mat.granite, 0, y + bh / 2, 0)); y += bh;
      const r = new T.Mesh(new T.CylinderGeometry(bw * .62, bw * 1.05, .35, 4), M(0xB3AA99));
      r.rotation.y = Math.PI / 4; r.position.y = y + .17; g.add(r); y += .35; bw -= .32;
    }
    g.add(cyl(.08, .1, 1.6, M(0x8E8576), 0, y + .8, 0));
    [.4, .8, 1.2].forEach(dy => g.add(cyl(.22, .22, .08, M(0x8E8576), 0, y + dy, 0)));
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
  // 소나무 · 단풍나무
  function pine(k) {
    const g = new T.Group();
    g.add(cyl(.18 * k, .28 * k, 2.4 * k, mat.wood, 0, 1.2 * k, 0, 6));
    const leaf = M(rnd() < .5 ? 0x3F6B4A : 0x4C7550, { flatShading: true });
    [[2.4, 2.2, 2.6], [1.9, 2, 3.8], [1.3, 1.8, 4.9]].forEach(([r, h, y]) => { const c = new T.Mesh(new T.ConeGeometry(r * k, h * k, 7), leaf); c.position.y = y * k; g.add(c); });
    return shadow(g, true, false);
  }
  const MAPLE = [0xB8452B, 0xD2683A, 0xE0A23F, 0xC4573A];
  function maple(k) {
    const g = new T.Group();
    g.add(cyl(.16 * k, .26 * k, 2.6 * k, mat.wood, 0, 1.3 * k, 0, 6));
    const leaf = M(MAPLE[Math.floor(rnd() * 4)], { flatShading: true });
    [[0, 3.4, 0, 1.6], [.9, 2.9, .4, 1.2], [-.9, 3, -.3, 1.25], [.2, 4.2, -.2, 1.1]].forEach(([x, y, z, r]) => {
      const s = new T.Mesh(new T.IcosahedronGeometry(r * k, 0), leaf); s.position.set(x * k, y * k, z * k); g.add(s);
    });
    return shadow(g, true, false);
  }

  /* ── 땅 · 길 · 산 · 물 ── */
  const pick = [];   // 눌러서 걸어갈 수 있는 바닥
  const ground = new T.Mesh(new T.PlaneGeometry(520, 520), M(0xFFFFFF, { map: grassTex }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(ground); pick.push(ground);
  function flat(w, d, m, x, z, y = .02, rot = 0) {
    const p = new T.Mesh(new T.PlaneGeometry(w, d), m);
    p.rotation.x = -Math.PI / 2; p.rotation.z = rot; p.position.set(x, y, z); p.receiveShadow = true;
    scene.add(p); pick.push(p); return p;
  }
  flat(4.4, 90, M(0xFFFFFF, { map: stoneTex }), 0, 33, .04);        // 입구 → 마당 돌길
  flat(52, 30, M(0xFFFFFF, { map: gravelTex }), 1, -2, .03);         // 대웅전 앞마당
  const sp = stoneTex.clone(); sp.needsUpdate = true; sp.repeat.set(1, 3);
  flat(3.4, 32, M(0xFFFFFF, { map: sp }), 14, -32, .04);             // 산신각 오르는 길
  const sp2 = stoneTex.clone(); sp2.needsUpdate = true; sp2.repeat.set(1, 1);
  flat(3.4, 6, M(0xFFFFFF, { map: sp2 }), -4.6, 58, .045, Math.PI / 2); // 각운샘 가는 샛길
  flat(5, 80, mat.water, -30, 52, .06);                                // 시내
  flat(17, 1.6, mat.water, -21, 58.6, .055);                          // 샘에서 시내로 흐르는 물길
  scene.add(cyl(2.6, 2.6, .12, mat.water, -10.5, .08, 58, 24));       // 각운샘
  [[-13, 56.5, 1.2], [-12.6, 60, 1], [-8.4, 60.6, .8], [-10, 55.2, .7], [-13.4, 58.4, .9], [-8.2, 55.8, .6]].forEach(([x, z, s]) => {
    const r = new T.Mesh(new T.DodecahedronGeometry(s, 0), mat.rock); r.position.set(x, s * .45, z); r.rotation.set(rnd(), rnd(), rnd()); scene.add(shadow(r));
  });
  // 먼 산
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2 + rnd() * .2, dist = 170 + rnd() * 50, h = 50 + rnd() * 50;
    const m = new T.Mesh(new T.ConeGeometry(55 + rnd() * 35, h, 7), M(i % 2 ? 0x7A8466 : 0x8F8E76, { flatShading: true }));
    m.position.set(Math.cos(a) * dist, h / 2 - 2, Math.sin(a) * dist - 20); scene.add(m);
  }
  const peak = new T.Mesh(new T.ConeGeometry(40, 95, 6), M(0xA49C88, { flatShading: true }));
  peak.position.set(20, 45, -150); scene.add(peak);

  /* ── 전각 배치 + 부딪힘 상자 ── */
  const walls = [];   // [x0, x1, z0, z1]
  const block = (x, z, hw, hd) => walls.push([x - hw, x + hw, z - hd, z + hd]);
  function put(obj, x, z, place, ry = 0) { obj.position.set(x, 0, z); obj.rotation.y = ry; if (place) obj.userData.place = place; scene.add(obj); return obj; }
  put(iljumun(), 0, 45, 'iljumun');
  block(-2.3, 45, .5, .5); block(2.3, 45, .5, .5);
  put(hall({ w: 13, d: 5, h: 4.2, ph: .6, cols: 3, open: 4.4, sign: '天王門', lift: .9 }), 0, 25, 'cheonwang');
  block(-4.8, 25, 3.7, 3.7); block(4.8, 25, 3.7, 3.7);
  put(bellHouse(), -17, 1, 'bell');
  block(-17, 1, 3.3, 3.3);
  put(pagoda(), 0, -1, 'tower');
  block(0, -1, 1.8, 1.8);
  put(hall({ w: 16, d: 9, h: 5.2, ph: 1.4, cols: 5, sign: '大雄殿', lift: 1.4 }), 0, -24, 'daeung');
  block(0, -24, 9.2, 5.7);
  put(hall({ w: 9, d: 6, h: 4, ph: 1, cols: 3, sign: '觀音殿', lift: 1 }), 21, -10, 'gwaneum', -Math.PI / 2);
  block(21, -10, 4.2, 5.7);
  put(hall({ w: 5.5, d: 4.2, h: 3.2, ph: .8, cols: 1, sign: '山神閣', lift: .8, rh: 2.4 }), 14, -50, 'sansin');
  block(14, -50, 4, 3.2);
  [-4.2, 4.2].forEach(x => { put(stoneLamp(), x, -15); block(x, -15, .5, .5); });
  put(hall({ w: 10, d: 5, h: 3.4, ph: .5, cols: 4, lift: .7 }), -17, -18, null, Math.PI / 2);   // 요사채
  block(-17, -18, 3.7, 6.2);

  /* ── 연등 줄 ── */
  const LAMPS = [0xE58C8A, 0xE9A35B, 0xF2D59A, 0xD2553F, 0xF0B7A6];
  const lampGeo = new T.SphereGeometry(.36, 12, 10);
  function lampLine(x1, z1, x2, z2, n, y = 4.3) {
    [[x1, z1], [x2, z2]].forEach(([x, z]) => { scene.add(shadow(cyl(.09, .11, y + .3, mat.wood, x, (y + .3) / 2, z, 6))); block(x, z, .25, .25); });
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
    const rope = cyl(.02, .02, len, mat.dark, (x1 + x2) / 2, y, (z1 + z2) / 2, 4);
    rope.rotation.order = 'YXZ'; rope.rotation.y = -Math.atan2(dz, dx); rope.rotation.z = Math.PI / 2; scene.add(rope);
    for (let i = 1; i < n; i++) {
      const t = i / n, c = LAMPS[(i + n) % LAMPS.length];
      const l = new T.Mesh(lampGeo, new T.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: .45 }));
      l.scale.set(1, .85, 1); l.position.set(x1 + dx * t, y - .55, z1 + dz * t);
      l.add(cyl(.03, .03, .4, mat.gold, 0, -.55, 0, 4));
      scene.add(l);
    }
  }
  for (let z = 42; z > 29; z -= 6) { lampLine(-3.4, z, -3.4, z - 6, 6); lampLine(3.4, z, 3.4, z - 6, 6); }
  lampLine(-12, 9, -12, -11, 10, 4.6);
  lampLine(12, 9, 12, -11, 10, 4.6);

  /* ── 나무 (길·전각을 피해 흩어 심기) ── */
  const near = (x, z, m) => walls.some(([a, b, c, d]) => x > a - m && x < b + m && z > c - m && z < d + m);
  const clear = (x, z) => !(
    (Math.abs(x) < 7 && z > 12 && z < 82) ||               // 입구 돌길
    (x > -30 && x < 32 && z > -34 && z < 16) ||             // 마당
    (x > 8 && x < 20 && z > -56 && z < -14) ||              // 산신각 길
    (x > -21 && x < -3 && z > 50 && z < 66) ||              // 각운샘
    (Math.abs(x + 30) < 4.5 && z > 8) || (x > -31 && x < -10 && Math.abs(z - 58.6) < 2.5) || near(x, z, 3));
  let planted = 0, tries = 0;
  while (planted < (PHONE ? 110 : 160) && tries++ < 3000) {
    const x = -70 + rnd() * 140, z = -80 + rnd() * 170;
    if (!clear(x, z)) continue;
    const tr = (rnd() < .55 ? pine : maple)(.8 + rnd() * .6);
    tr.position.set(x, 0, z); tr.rotation.y = rnd() * 6; scene.add(tr);
    planted++;
  }

  /* ── 순례자 캐릭터 (회색 옷, 등에 바랑, 검은 머리) ── */
  const skin = M(0xEECDA8), robe = M(0x8F8A80);
  const char = new T.Group(), body = new T.Group();
  body.position.y = .78; char.add(body);
  const legs = [-1, 1].map(s => {
    const L = new T.Group(); L.position.set(s * .14, .78, 0);
    L.add(cyl(.1, .09, .74, M(0x4A443E), 0, -.37, 0, 8), box(.18, .1, .28, M(0x3A332E), 0, -.74, .05));
    char.add(L); return L;
  });
  body.add(cyl(.27, .43, .86, robe, 0, .34, 0, 14));
  const fold = box(.06, .62, .02, M(0x6E6961), 0, .4, .33); fold.rotation.x = -.2; body.add(fold);
  body.add(box(.38, .46, .16, M(0x8A6A44), 0, .5, -.35));                // 바랑
  const arms = [-1, 1].map(s => {
    const A = new T.Group(); A.position.set(s * .33, .7, 0);
    A.add(cyl(.085, .1, .52, robe, 0, -.25, 0, 8));
    const hnd = new T.Mesh(new T.SphereGeometry(.075, 8, 6), skin); hnd.position.y = -.53; A.add(hnd);
    body.add(A); return A;
  });
  const head = new T.Group(); head.position.y = 1.06; body.add(head);
  head.add(new T.Mesh(new T.SphereGeometry(.3, 20, 16), skin));
  const hair = new T.Mesh(new T.SphereGeometry(.315, 20, 12, 0, Math.PI * 2, 0, Math.PI * .45), M(0x3A3330)); hair.rotation.x = -.35; head.add(hair);
  [-1, 1].forEach(s => {
    const e = new T.Mesh(new T.SphereGeometry(.035, 8, 6), M(0x2A2420)); e.position.set(s * .1, .02, .27); head.add(e);
    const ck = new T.Mesh(new T.SphereGeometry(.05, 8, 6), M(0xF2A99A)); ck.position.set(s * .17, -.06, .24); ck.scale.z = .4; head.add(ck);
  });
  shadow(char, true, false);
  scene.add(char);
  // 바닥 누른 곳 표시
  const ring = new T.Mesh(new T.RingGeometry(.45, .65, 28), new T.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .08; scene.add(ring);

  /* ── 장소: 서는 자리(x, z)와 바라볼 곳(fx, fz) ── */
  const PLACES = {
    gate:     { x: 0, z: 74, fx: 0, fz: 40, name: '산문 입구' },
    spring:   { x: -6.4, z: 58, fx: -10.5, fz: 58, no: 1, name: '각운샘', han: '覺雲泉', seal: '샘', img: 'valley.jpg',
      short: '각운 스님이 얼굴을 비춰 보았다는 창건 설화의 샘',
      text: '바위틈에서 사철 맑은 물이 솟습니다. 샘물은 돌다리 아래 계곡으로 흘러내리고, 그 물소리를 따라 돌길을 오르면 절에 닿습니다.',
      act: '샘물 한 모금 마시기', done: '맑은 샘물에 얼굴을 비춰 보고, 한 모금 마셨습니다.' },
    iljumun:  { x: 0, z: 49.5, fx: 0, fz: 45, no: 2, name: '일주문', han: '一柱門', seal: '일', img: '일주문_여름.jpg',
      short: '속세와 사찰의 경계를 나누는 첫 번째 문',
      text: '기둥이 한 줄로 서 있어 \'일주문\'이라 부르며, 한마음으로 들어오라는 뜻을 담고 있습니다. 지금의 문은 1936년에 다시 세웠습니다.',
      act: '합장하고 들어가기', done: '두 손을 모으고 한마음으로 문을 들어섭니다.' },
    cheonwang:{ x: 0, z: 31.5, fx: 0, fz: 25, no: 3, name: '천왕문', han: '天王門', seal: '천', img: '천왕문_바다_전망.jpg',
      short: '사천왕상을 모셔 도량을 지키는 두 번째 문',
      text: '동서남북을 지키는 네 천왕이 나쁜 기운을 막고 불법을 지킵니다. 문 앞에 서면 바다와 바위 봉우리가 한눈에 내려다보입니다.',
      act: '사천왕께 인사하기', done: '도량을 지켜 주시는 사천왕께 고개 숙여 인사드렸습니다.' },
    bell:     { x: -11.6, z: 1, fx: -17, fz: 1, no: 4, name: '범종각', han: '梵鐘閣', seal: '종', img: '범종각_암봉.jpg',
      short: '범종, 법고, 목어, 운판의 사물(四物)을 모신 누각',
      text: '새벽과 저녁 예불 전에 울려 모든 생명을 깨웁니다. 1936년에 만든 범종의 맑은 소리는 계곡 아래 마을까지 들립니다.',
      act: '범종 울리기', done: '데엥— 맑은 종소리가 계곡 아래까지 퍼져 갑니다.' },
    tower:    { x: 0, z: 4.4, fx: 0, fz: -1, no: 5, name: '삼층석탑', han: '三層石塔', seal: '탑', img: '사찰_겨울_법당문.jpg',
      short: '대웅전 앞마당에 선, 진성사에서 가장 오래된 탑',
      text: '조선 초에 세운 화강암 탑으로, 임진왜란의 불길 속에서도 무너지지 않았습니다. 기단에는 활짝 핀 연꽃이 새겨져 있습니다.',
      act: '탑돌이 하기', done: '소원을 품고 탑을 한 바퀴 천천히 돌았습니다.' },
    daeung:   { x: 0, z: -12.2, fx: 0, fz: -24, no: 6, name: '대웅전', han: '大雄殿', seal: '대', img: '대웅전_암봉_바다.jpg',
      short: '석가모니 부처님을 모신 진성사의 중심 법당',
      text: '1664년 다시 지은 건물로, 연꽃과 모란을 새긴 꽃살문과 2026년에 새로 칠한 단청이 아름답습니다. 하루 세 번 예불이 올려집니다.',
      act: '삼배 올리기', done: '부처님께 정성껏 세 번 절을 올렸습니다.' },
    gwaneum:  { x: 14.4, z: -10, fx: 21, fz: -10, no: 7, name: '관음전', han: '觀音殿', seal: '관', img: '법당_정진_연등.jpg',
      short: '자비의 관세음보살을 모신 기도 공간',
      text: '세상의 소리를 들어 주는 관세음보살께 가족의 평안을 비는 기도가 이곳에서 올려집니다.',
      act: '소원 연등 띄우기', done: '가족의 평안을 비는 연등 하나가 하늘로 떠올랐습니다.' },
    sansin:   { x: 14, z: -44.4, fx: 14, fz: -50, no: 8, name: '산신각', han: '山神閣', seal: '산', img: '사찰_가을_암벽.jpg',
      short: '경내 가장 높은 곳, 산신을 모신 작은 전각',
      text: '본각산을 지키는 산신을 모셨으며, 여기서 내려다보는 능선과 바다가 일품입니다.',
      act: '능선과 바다 바라보기', done: '발아래 펼쳐진 능선과 바다를 한참 바라보았습니다.' },
  };
  const ORDER = ['spring', 'iljumun', 'cheonwang', 'bell', 'tower', 'daeung', 'gwaneum', 'sansin'];
  let stamps = [];
  try { stamps = JSON.parse(localStorage.getItem(KEY) || '[]').filter(id => PLACES[id] && PLACES[id].no); } catch (e) { stamps = []; }

  /* ── 상태 ── */
  const S = { yaw: 0, pitch: .5, dist: PHONE ? 12 : 11, path: [], speed: 5.2, busy: false, anim: null, t: 0, entered: false, sound: true, keys: {} };
  char.position.set(PLACES.gate.x, 0, PLACES.gate.z);
  char.rotation.y = Math.PI; char.userData.turn = Math.PI;
  const look = new T.Vector3(), want = new T.Vector3();

  function blocked(x, z) {
    if (x < -60 || x > 60 || z < -62 || z > 82) return true;
    return walls.some(([a, b, c, d]) => x > a - .45 && x < b + .45 && z > c - .45 && z < d + .45);
  }
  function walkTo(x, z, then) {
    if (S.busy) return;
    S.path = [[x, z]]; S.then = then || null;
    ring.position.set(x, .08, z); ring.material.opacity = .9; ring.scale.setScalar(1);
  }
  const face = p => { char.userData.turn = Math.atan2(p.fx - char.position.x, p.fz - char.position.z); };
  function goPlace(id) { const p = PLACES[id]; walkTo(p.x, p.z, () => face(p)); }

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
  function doAct(kind, then) {
    if (S.busy) return false;
    S.path = [];
    S.busy = true;
    S.anim = { kind, t: 0, dur: { hap: 1.8, bow: 3.9, bow1: 1.5, mok: 2.2, lamp: 1.8, look: 2.2 }[kind] || 1.5, then };
    if (kind === 'mok') [0, .45, .9, 1.25, 1.6].forEach(d => mokSound(d));
    if (kind === 'lamp') floatLamp();
    return true;
  }
  const floats = [];
  function floatLamp() {
    const c = LAMPS[Math.floor(Math.random() * LAMPS.length)];
    const l = new T.Mesh(lampGeo, new T.MeshBasicMaterial({ color: c, transparent: true }));
    l.scale.set(1, .85, 1);
    l.position.set(char.position.x, 2.4, char.position.z);
    l.add(new T.PointLight(0xFFB566, 1.2, 8));
    scene.add(l); floats.push({ m: l, t: 0 });
  }
  let bellSwing = 0;
  const ripples = [];
  function pray(id) {
    if (S.busy) return;
    const p = PLACES[id];
    const finish = () => {
      const first = !stamps.includes(id);
      if (first) { stamps.push(id); try { localStorage.setItem(KEY, JSON.stringify(stamps)); } catch (e) { /* 저장 못 해도 계속 */ } }
      renderStamps(first ? id : null);
      renderList();
      toast(p.done + (first ? ` · ‘${p.seal}’ 도장을 받았습니다.` : ''));
      showCard(id, true);
      if (first && stamps.length === ORDER.length) setTimeout(finishAll, 1600);
    };
    face(p);
    if (id === 'bell') { bellSwing = 1; bellSound(); doAct('hap', finish); }
    else if (id === 'spring') {
      dropSound();
      [0, 300, 600].forEach(d => setTimeout(() => {
        const r = new T.Mesh(new T.RingGeometry(.3, .42, 24), new T.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true }));
        r.rotation.x = -Math.PI / 2; r.position.set(-10.5, .16, 58); scene.add(r); ripples.push({ m: r, t: 0 });
      }, d));
      doAct('bow1', finish);
    }
    else if (id === 'tower') {
      // 탑 둘레를 한 바퀴 돌고 제자리로
      S.path = [];
      for (let i = 0; i <= 28; i++) { const a = Math.PI / 2 + i / 28 * Math.PI * 2; S.path.push([Math.cos(a) * 3.6, -1 + Math.sin(a) * 3.6]); }
      S.path.push([p.x, p.z]);
      S.busy = true; S.tour = true;
      S.then = () => { S.busy = false; face(p); finish(); };
    }
    else if (id === 'daeung') doAct('bow', finish);
    else if (id === 'gwaneum') doAct('lamp', finish);
    else if (id === 'sansin') doAct('look', finish);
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
    const p = PLACES[id], got = stamps.includes(id);
    cardEl.hidden = false;
    cardEl.innerHTML = `<p class="vc-eye">${String(p.no).padStart(2, '0')} / 08${got ? ' · <b>참배 완료</b>' : ''}</p>
      <h2>${p.name} <small>${p.han}</small></h2>
      <p class="vc-short">${p.short}</p>
      <div class="vc-more"${cardOpen ? '' : ' hidden'}><img src="${IMG}${p.img}" alt="${p.name} 사진"><p>${p.text}</p></div>
      <div class="vc-btns"><button type="button" class="vc-act" id="vc-act">${got ? '다시 ' : ''}${p.act}</button><button type="button" class="vc-tog" id="vc-tog">${cardOpen ? '접기' : '자세히'}</button></div>`;
    $('vc-act').addEventListener('click', () => pray(id));
    $('vc-tog').addEventListener('click', () => { cardOpen = !cardOpen; showCard(id, true); });
  }
  function finishAll() {
    toast('');
    cardId = 'done';
    cardEl.hidden = false;
    cardEl.innerHTML = `<p class="vc-eye">COMPLETE</p><h2>순례를 모두 마치셨습니다</h2>
      <p class="vc-short">각운샘에서 산신각까지, 여덟 곳에서 정성을 올리셨습니다.</p>
      <p class="vc-text">화면 너머로 올린 마음이 진성사에 잘 닿았기를 바랍니다. 실제 기도나 연등 동참은 아래에서 신청하실 수 있습니다.</p>
      <div class="vc-btns"><a class="vc-act" href="pray.html#apply">기도 접수하기</a><a class="vc-tog" href="pray.html#lantern">소원 연등</a></div>`;
  }
  function renderStamps(fresh) {
    const n = stamps.length;
    stampsEl.innerHTML = `<p class="vs-t">순례 도장 <b>${n}</b> / 8</p><ol>` + ORDER.map(id => {
      const p = PLACES[id], on = stamps.includes(id);
      return `<li class="${on ? 'on' : ''}${fresh === id ? ' is-new' : ''}" title="${p.name}"><span>${p.seal}</span><small>${p.name}</small></li>`;
    }).join('') + `</ol>${n ? '<button type="button" class="vs-clear" id="vs-clear">도장 지우기</button>' : ''}`;
    const c = $('vs-clear');
    c && c.addEventListener('click', () => {
      if (!confirm('모은 순례 도장을 모두 지울까요?')) return;
      stamps = [];
      try { localStorage.removeItem(KEY); } catch (e) { /* 무시 */ }
      renderStamps(); renderList();
      if (cardId && cardId !== 'done') showCard(cardId, true);
    });
  }
  // 장소 이동 목록: 누르면 그 자리로 바로 옮겨 감
  function renderList() {
    listEl.innerHTML = ['gate'].concat(ORDER).map(id => {
      const p = PLACES[id];
      return `<button type="button" data-id="${id}"><em>${p.no ? String(p.no).padStart(2, '0') : '·'}</em>${p.name}${stamps.includes(id) ? '<small>참배 완료</small>' : ''}</button>`;
    }).join('');
  }
  const placesBtn = $('v3-places');
  function toggleList(on) { listEl.hidden = !on; placesBtn.setAttribute('aria-expanded', on); }
  placesBtn.addEventListener('click', () => toggleList(listEl.hidden));
  listEl.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const p = PLACES[b.dataset.id];
    toggleList(false);
    if (S.busy || !S.entered) return;
    stage.classList.add('is-fade');
    setTimeout(() => {
      S.path = [];
      char.position.set(p.x, 0, p.z);
      const a = Math.atan2(p.fx - p.x, p.fz - p.z);
      char.rotation.y = a; char.userData.turn = a;
      S.yaw = a + Math.PI; S.snap = true;
      stage.classList.remove('is-fade');
    }, 350);
  });

  /* ── 누르기 · 끌기 · 확대 ── */
  const ray = new T.Raycaster(), ptr = new T.Vector2();
  const pts = new Map();
  let drag = null, pinch = 0;
  const zoom = k => { S.dist = Math.min(26, Math.max(4.5, S.dist * k)); };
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
      S.pitch = Math.min(1.25, Math.max(.08, S.pitch + dy * .004));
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
  const places3d = scene.children.filter(o => o.userData.place);
  function tap(e) {
    toggleList(false);
    const r = cv.getBoundingClientRect();
    ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(places3d.concat(pick), true)[0];
    if (!hit) return;
    let o = hit.object;
    while (o && !o.userData.place) o = o.parent;
    if (o) { goPlace(o.userData.place); return; }
    if (!blocked(hit.point.x, hit.point.z)) walkTo(hit.point.x, hit.point.z);
  }
  // 키보드: 화살표 / WASD
  const KEYS = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
  cv.addEventListener('keydown', e => { const k = KEYS[e.code]; if (k && S.entered) { S.keys[k] = true; e.preventDefault(); } });
  cv.addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) S.keys[k] = false; });
  cv.addEventListener('blur', () => { S.keys = {}; });

  const ACT_MSG = { hap: '두 손을 모아 합장합니다.', bow: '정성껏 세 번 절을 올립니다.', mok: '똑 똑 똑— 목탁 소리가 경내에 울립니다.', lamp: '소원을 담은 연등 하나가 떠오릅니다.' };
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
    if (window.matchMedia('(max-width: 47.5em)').matches) {   // 휴대폰: 순례 화면이 머리글 바로 아래 꽉 차게
      const top = document.querySelector('.top');
      window.scrollTo({ top: stage.getBoundingClientRect().top + window.scrollY - (top ? top.offsetHeight : 0), behavior: 'smooth' });
    }
    cv.focus({ preventScroll: true });
    toast('바닥을 눌러 각운샘 쪽으로 걸어가 보세요.');
  });

  /* ── 몸짓 ── */
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  // 팔: [앞으로 드는 각도, 안쪽으로 모으는 각도] — 왼팔·오른팔
  function pose(dt) {
    const a = S.anim;
    let legA = 0, aL = [0, -.12], aR = [0, .12], lean = 0, bob = 0, sink = 0, kneel = 0, nod = 0;
    if (S.moving) {
      S.t += dt * 9;
      legA = Math.sin(S.t) * .55; bob = Math.abs(Math.sin(S.t)) * .06;
      aL = [-legA * .8, -.12]; aR = [legA * .8, .12];
    } else if (a) {
      a.t += dt;
      const k = Math.min(1, a.t / a.dur);
      const inOut = Math.sin(Math.min(1, k * 4) * Math.PI / 2) * Math.min(1, (1 - k) * 5);
      if (a.kind === 'hap') { aL = [-1.15 * inOut, .5 * inOut]; aR = [-1.15 * inOut, -.5 * inOut]; lean = .14 * inOut; }
      else if (a.kind === 'look') { nod = -.25 * inOut; lean = -.08 * inOut; }
      else if (a.kind === 'bow' || a.kind === 'bow1') {
        const n = a.kind === 'bow' ? 3 : 1, s = ease(Math.sin(((k * n) % 1) * Math.PI));
        aL = [-1.15 - s * .5, .5]; aR = [-1.15 - s * .5, -.5];
        lean = s * 1.05;
        if (a.kind === 'bow') { sink = s * .24; kneel = s * .8; }
      } else if (a.kind === 'mok') {
        aL = [-1.0, .35]; aR = [-.9 - Math.max(0, Math.sin(a.t * 14)) * .45, -.25];
      } else if (a.kind === 'lamp') {
        aL = [-2.3 * inOut, .25 * inOut]; aR = [-2.3 * inOut, -.25 * inOut];
      }
      if (k >= 1) { S.anim = null; S.busy = false; a.then && a.then(); }
    } else { S.t += dt; bob = Math.sin(S.t * 1.6) * .012; }
    legs[0].rotation.x = legA - kneel; legs[1].rotation.x = -legA - kneel;
    body.position.y = .78 + bob - sink;
    arms[0].rotation.set(aL[0], 0, aL[1]);
    arms[1].rotation.set(aR[0], 0, aR[1]);
    body.rotation.x = lean;
    head.rotation.x = nod;
  }

  /* ── 매 장면 ── */
  let last = performance.now(), running = false, nearT = 0;
  function frame(now) {
    if (!running) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    update(dt, now);
    renderer.render(scene, camera);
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
    if ((kx || kz) && !S.busy) {
      S.path = [];
      const l = Math.hypot(kx, kz), st = S.speed * dt, nx = P.x + kx / l * st, nz = P.z + kz / l * st;
      if (!blocked(nx, nz)) P.set(nx, 0, nz);
      else if (!blocked(nx, P.z)) P.x = nx;
      else if (!blocked(P.x, nz)) P.z = nz;
      char.userData.turn = Math.atan2(kx, kz);
      S.moving = true;
    } else if (S.path.length) {
      const [tx, tz] = S.path[0];
      const dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz);
      const st = (S.tour ? S.speed * .55 : S.speed) * dt;
      S.moving = true;
      if (d <= st) {
        P.set(tx, 0, tz);
        S.path.shift();
        if (!S.path.length) { S.tour = false; S.moving = false; const f = S.then; S.then = null; f && f(); }
      } else {
        const nx = P.x + dx / d * st, nz = P.z + dz / d * st;
        if (S.tour || !blocked(nx, nz)) P.set(nx, 0, nz);
        else if (Math.abs(dx) > .3 && !blocked(nx, P.z)) P.x = nx;
        else if (Math.abs(dz) > .3 && !blocked(P.x, nz)) P.z = nz;
        else { S.path = []; S.then = null; S.moving = false; }
        if (d > .05) char.userData.turn = Math.atan2(dx, dz);
      }
    }
    // 몸 방향을 부드럽게 돌림
    let df = char.userData.turn - char.rotation.y;
    df = Math.atan2(Math.sin(df), Math.cos(df));
    char.rotation.y += df * Math.min(1, dt * 10);
    pose(dt);
    // 누른 곳 고리 · 물결 · 떠오르는 연등 · 종
    if (ring.material.opacity > 0) { ring.material.opacity = Math.max(0, ring.material.opacity - dt * .9); ring.scale.multiplyScalar(1 + dt * .4); }
    for (let i = ripples.length - 1; i >= 0; i--) { const r = ripples[i]; r.t += dt; r.m.scale.setScalar(1 + r.t * 4); r.m.material.opacity = Math.max(0, 1 - r.t / 1.6); if (r.t > 1.6) { scene.remove(r.m); ripples.splice(i, 1); } }
    for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; f.m.position.y = 2.4 + f.t * 2.6; f.m.position.x += Math.sin(f.t * 2) * dt * .6; f.m.material.opacity = Math.min(1, 3 - f.t * .5); if (f.t > 6) { scene.remove(f.m); floats.splice(i, 1); } }
    if (bellSwing > 0) { bellSwing = Math.max(0, bellSwing - dt * .3); bellMesh.rotation.z = Math.sin(now / 180) * .14 * bellSwing; }
    // 카메라: 입장 전에는 경내를 천천히 한 바퀴, 입장 후에는 캐릭터 뒤에서 따라감
    if (!S.entered) {
      const a = now / 9000;
      camera.position.set(Math.sin(a) * 46, 24, -2 + Math.cos(a) * 46);
      camera.lookAt(0, 2, -6);
    } else {
      want.set(P.x + Math.sin(S.yaw) * Math.cos(S.pitch) * S.dist, 1.6 + Math.sin(S.pitch) * S.dist, P.z + Math.cos(S.yaw) * Math.cos(S.pitch) * S.dist);
      if (S.snap) { camera.position.copy(want); S.snap = false; }
      else if (S.intro) { camera.position.lerp(want, Math.min(1, dt * 2.2)); if (camera.position.distanceTo(want) < .3) S.intro = false; }
      else camera.position.lerp(want, Math.min(1, dt * 9));
      look.set(P.x, 1.5, P.z);
      camera.lookAt(look);
      // 가까운 전각 안내 카드
      nearT -= dt;
      if (nearT <= 0) {
        nearT = .25;
        let best = null, bd = 7.5;
        ORDER.forEach(id => { const p = PLACES[id], d = Math.hypot(p.x - P.x, p.z - P.z); if (d < bd) { bd = d; best = id; } });
        if (cardId !== 'done' || best) showCard(best);
      }
    }
  }

  function size() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  // 휴대폰: 위 머리글과 아래 메뉴 막대 사이에 꼭 맞는 높이
  function fitPhone() {
    if (!window.matchMedia('(max-width: 47.5em)').matches) { stage.style.height = ''; return; }
    const top = document.querySelector('.top'), bar = document.querySelector('.tbar');
    stage.style.height = Math.max(420, window.innerHeight - (top ? top.offsetHeight : 0) - (bar ? bar.offsetHeight : 0)) + 'px';
  }
  fitPhone();
  window.addEventListener('orientationchange', () => setTimeout(fitPhone, 300));
  new ResizeObserver(size).observe(stage);
  size();
  // 화면에 보일 때만 그림 (배터리 아낌)
  let inView = true;
  function run(on) { if (on && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); } else if (!on) running = false; }
  new IntersectionObserver(es => { inView = es[0].isIntersecting; run(inView && !document.hidden); }).observe(stage);
  document.addEventListener('visibilitychange', () => run(inView && !document.hidden));
  renderStamps();
  renderList();
  run(true);
  window.JS_VR = { S, PLACES, char, goPlace, pray, doAct, update };   // 점검용
})();
