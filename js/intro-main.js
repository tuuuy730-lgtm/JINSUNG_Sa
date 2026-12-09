// 진성사 인트로: 사진이 일정 시간마다 천천히 확대되며 다음 사진으로 바뀜 (이전 인트로와 같은 효과)
//
// 사진 추가하는 법: 아래 SCENES에 한 줄 추가
//   src  : 사진 파일 경로
//   name : 화면 아래 오른쪽에 보이는 장면 이름
//   o    : 확대할 때 중심이 될 위치 (가로% 세로%)
//   main : 시안 이미지(글씨가 이미 그려진 사진)일 때만 true → 이 장이 보일 때는 글씨 층을 감춤
{
  const SCENES = [
    { src: 'images/intro-main.jpg', name: '본각산 진성사', main: true },
    { src: 'images/hero.jpg',       name: '본각산 진성사 전경',   o: '60% 50%' },
    { src: 'images/iljumun.jpg',    name: '일주문 가는 숲길',     o: '55% 45%' },
    { src: 'images/valley.jpg',     name: '각운샘 계곡',          o: '65% 55%' },
    { src: 'images/daeungjeon.jpg', name: '대웅전과 삼층 석탑',   o: '60% 40%' },
    { src: 'images/autumn.jpg',     name: '가을, 단풍 든 석탑',   o: '70% 50%' },
    { src: 'images/lanterns.jpg',   name: '연등 밝힌 밤',         o: '60% 40%' },
    { src: 'images/dasil.jpg',      name: '다실 운수실',          o: '65% 50%' },
  ];
  const STAY = 6500; // 한 장면이 머무는 시간 (밀리초)

  const scene = document.getElementById('scene');
  const stage = document.getElementById('stage');
  const dots = document.getElementById('dots');
  const cap = document.getElementById('cap');
  const pauseBtn = document.getElementById('pause');

  const slides = SCENES.map((s, i) => {
    const el = document.createElement('div');
    el.className = 'slide' + (s.main ? ' main' : '');
    el.style.setProperty('--dur', (STAY + 2500) + 'ms');
    if (s.o) el.style.setProperty('--o', s.o);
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
    void el.offsetWidth; // 확대 움직임을 처음부터 다시
    el.classList.add('run', 'on');
    if (prev && prev !== el) prev.classList.remove('on');
    scene.classList.toggle('is-main', !!SCENES[now].main);
    dotEls.forEach((d, i) => d.classList.toggle('on', i === now));
    cap.style.opacity = 0;
    setTimeout(() => { cap.textContent = SCENES[now].name; cap.style.opacity = 1; }, 400);
    // 다음 사진을 미리 불러 둠
    const next = slides[(now + 1) % slides.length].querySelector('img');
    if (next.loading === 'lazy') next.loading = 'eager';
  }

  function play() {
    clearInterval(timer);
    timer = setInterval(() => show(now + 1), STAY);
    pauseBtn.textContent = '❚❚';
    pauseBtn.setAttribute('aria-label', '장면 멈춤');
  }
  function stop() {
    clearInterval(timer);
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

  show(0);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) play();
  else stop();
}
