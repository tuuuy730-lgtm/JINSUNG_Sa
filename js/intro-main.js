// 진성사 인트로
//  1) 처음 들어오면 먹빛 화면에 진성사 로고가 서서히 나타났다가, 화면이 걷히며 사진이 시작됨
//     (같은 창에서 다시 들어올 때는 바로 사진부터. 화면을 누르면 바로 넘어감)
//  2) 사진마다 카메라가 천천히 다가가는 확대 효과
//  3) 사진은 2초에 걸쳐 부드럽게 겹쳐 바뀜
//
// 사진 추가하는 법: 아래 SCENES에 한 줄 추가
//   src  : 사진 파일 경로
//   name : 화면 아래 오른쪽에 보이는 장면 이름
//   o    : 카메라가 다가갈 곳 (가로% 세로%) - 사진에서 가장 보여 주고 싶은 부분
//   p    : (없어도 됨) 사진의 어느 부분을 화면에 맞출지 (가로% 세로%) - '50% 0%'이면 사진 위쪽이 보임
//   pan  : (없어도 됨) [시작, 끝] 확대 대신 카메라가 사진 위를 천천히 움직임 - ['50% 100%', '50% 30%']이면 사진 아래쪽에서 위쪽으로
//   stay : (없어도 됨) 이 사진을 보여 주는 시간(밀리초). 없으면 STAY(6초)
{
  const SCENES = [
    { src: 'images/사찰_전경_바다_항공.jpg',   name: '본각산 진성사 전경', o: '50% 50%', pan: ['50% 100%', '50% 30%'], stay: 8000 }, // 아래(사찰)에서 위(바다가 반쯤 보이는 곳)로 8초 동안 천천히 올라감
    { src: 'images/사찰_봄_벚꽃.jpg',       name: '벚꽃 핀 봄 진성사',  o: '55% 50%' },
    { src: 'images/valley.jpg',      name: '각운샘 계곡',        o: '55% 55%' },
    { src: 'images/일주문_가을.jpg',       name: '가을 일주문',        o: '50% 50%' },
    { src: 'images/사찰_겨울_법당문.jpg',     name: '눈 내린 겨울 법당',   o: '50% 50%' },
    { src: 'images/lanterns.jpg',    name: '연등 밝힌 밤',       o: '50% 40%' },
    { src: 'images/dasil.jpg',       name: '다실 운수실',        o: '55% 55%' },
    { src: 'images/intro-clean.jpg', name: '본각산 진성사',      o: '62% 52%' }, // 대웅전
  ];
  const STAY = 6000;   // 사진 한 장이 4초 온전히 보인 뒤 2초 교차 = 6초 간격 (밀리초)
  const FADE = 2000;   // 두 사진이 겹쳐 바뀌는 시간: 2초
  const ZOOM = 1.12;   // 카메라가 다가가는 정도 (1 = 그대로, 1.12 = 12% 확대)
  const LOGO_IN = 2200;   // 먹빛 화면에서 로고가 나타나는 시간
  const LOGO_HOLD = 900;  // 로고가 다 나타난 뒤 머무는 시간
  const LIFT = 1400;      // 먹빛 화면이 걷히는 시간

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = document.getElementById('scene');
  const stage = document.getElementById('stage');
  const dots = document.getElementById('dots');
  const cap = document.getElementById('cap');
  const pauseBtn = document.getElementById('pause');
  const splash = document.getElementById('splash');

  const slides = SCENES.map((s, i) => {
    const el = document.createElement('div');
    el.className = 'slide';
    // 확대는 사진이 나타나기 시작해서 완전히 사라질 때까지 끊김 없이 이어짐
    el.style.setProperty('--dur', (STAY + FADE * 2) + 'ms');
    el.style.setProperty('--fade', FADE + 'ms');
    el.style.setProperty('--zoom', ZOOM);
    el.style.setProperty('--o', s.o);
    if (s.p) el.style.setProperty('--p', s.p);
    if (s.pan) {
      el.classList.add('pan');
      el.style.setProperty('--pan-from', s.pan[0]);
      el.style.setProperty('--pan-to', s.pan[1]);
      el.style.setProperty('--pdur', (s.stay || STAY) + 'ms'); // 다음 사진이 겹쳐 들어오기 시작할 때 딱 멈춤
    }
    // 첫 장 다음부터는 필요할 때 불러옴 (처음 화면이 빨리 뜨도록)
    el.innerHTML = `<img src="${s.src}" alt=""${i ? ' loading="lazy"' : ''}>`;
    stage.appendChild(el);
    return el;
  });
  dots.innerHTML = SCENES.map(() => '<i></i>').join('');
  const dotEls = [...dots.children];

  let now = -1;
  let timer = null;

  function show(n) {
    const prev = slides[now];
    now = (n + slides.length) % slides.length;
    const el = slides[now];
    el.classList.remove('run');
    void el.offsetWidth; // 확대를 처음부터 다시
    el.classList.add('run', 'on');
    if (prev && prev !== el) prev.classList.remove('on');
    dotEls.forEach((d, i) => d.classList.toggle('on', i === now));
    cap.style.opacity = 0;
    setTimeout(() => { cap.textContent = SCENES[now].name; cap.style.opacity = 1; }, 400);
    // 다음 사진을 미리 불러 둠
    const next = slides[(now + 1) % slides.length].querySelector('img');
    if (next.loading === 'lazy') next.loading = 'eager';
  }

  // 사진마다 보여 주는 시간이 다를 수 있으므로(stay) 한 장씩 다음 시간을 잡음
  function play() {
    clearTimeout(timer);
    // 세로로 긴 화면(휴대폰 등)에서는 첫 사진도 움직임 대신 확대이므로 다른 사진과 같은 시간(STAY)으로
    const panOK = () => !matchMedia("(max-aspect-ratio: 5/4)").matches;
    const next = () => { timer = setTimeout(() => { show(now + 1); next(); }, (SCENES[now].pan && !panOK() ? STAY : SCENES[now].stay) || STAY); };
    next();
    pauseBtn.textContent = '❚❚';
    pauseBtn.setAttribute('aria-label', '장면 멈춤');
  }
  function stop() {
    clearTimeout(timer);
    timer = null;
    pauseBtn.textContent = '▶';
    pauseBtn.setAttribute('aria-label', '장면 재생');
  }

  pauseBtn.addEventListener('click', () => (timer ? stop() : play()));

  // 사진 아무 곳이나 누르면 바로 다음 사진으로 (메뉴·버튼을 누른 경우는 제외)
  scene.addEventListener('click', e => {
    if (e.target.closest('a, button')) return;
    show(now + 1);
    if (timer) play(); // 넘긴 뒤부터 다시 시간을 셈
  });

  let started = false;
  function start() {
    if (started) return;
    started = true;
    show(0);
    if (reduce) stop(); else play();
  }

  // ── 먹빛 화면 → 로고가 서서히 → 화면이 걷히며 사진 시작 (모바일·태블릿에서만) ──
  // PC(마우스를 쓰는 기기)에서는 먹빛 화면 없이 바로 사진부터 시작
  // 글씨 층은 글꼴을 다 받은 뒤에 보여 줌 (대신 쓰는 글꼴 → 진짜 글꼴로 바뀌며 글씨 크기가 변해 보이는 것 방지)
  const ovText = document.querySelector('.ov').textContent.replace(/\s+/g, '');
  const fontsReady = document.fonts
    ? Promise.all(['400', '500'].map(w => document.fonts.load(`${w} 1em "Noto Serif KR"`, ovText)))
    : Promise.resolve();
  Promise.race([fontsReady, new Promise(r => setTimeout(r, 2500))])
    .catch(() => {})
    .then(() => scene.classList.remove('fw'));

  const pc = matchMedia('(hover: hover) and (pointer: fine)').matches;
  let seen = false;
  try { seen = sessionStorage.getItem('jinseongsa-intro-seen') === '1'; } catch (e) {}
  if (!splash || pc || seen || reduce) {
    if (splash) splash.remove();
    start();
  } else {
    try { sessionStorage.setItem('jinseongsa-intro-seen', '1'); } catch (e) {}
    scene.classList.add('pre'); // 왼쪽 아래 글씨는 먹빛 화면이 걷힐 때 사진과 함께 서서히 나타남
    splash.style.setProperty('--logo-in', LOGO_IN + 'ms');
    splash.style.setProperty('--lift', LIFT + 'ms');
    requestAnimationFrame(() => splash.classList.add('show'));
    let lifted = false;
    const lift = () => {
      if (lifted) return;
      lifted = true;
      start();                          // 사진이 먹빛 화면 뒤에서 먼저 나타나기 시작
      splash.classList.add('lift');     // 먹빛 화면이 천천히 걷힘
      setTimeout(() => scene.classList.remove('pre'), 30); // 글씨도 사진과 같이 2초에 걸쳐
      setTimeout(() => splash.remove(), LIFT + 100);
    };
    const t = setTimeout(lift, LOGO_IN + LOGO_HOLD);
    splash.addEventListener('click', () => { clearTimeout(t); lift(); }); // 누르면 바로 넘어감
  }
}
