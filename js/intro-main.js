// 진성사 인트로: 통도사 인트로 영상처럼, 사진마다 카메라가 천천히 움직이다가
// 움직임이 끝나기 전에 다음 사진이 겹쳐 나타나 또 움직임 (사진으로 만든 동영상 효과)
//
// 사진 추가하는 법: 아래 SCENES에 한 줄 추가
//   src  : 사진 파일 경로
//   name : 화면 아래 오른쪽에 보이는 장면 이름
//   from : 시작 [확대 배율, 가로 이동, 세로 이동]
//   to   : 끝   [확대 배율, 가로 이동, 세로 이동]
//          (이동 값은 확대로 늘어난 여유보다 작게: 배율 1.15면 ±7% 안쪽)
//   main : 시안 이미지(맨 위 메뉴가 이미 그려진 사진)일 때만 true → 이 장이 보일 때는 맨 위 메뉴 글씨만 감춤
{
  const SCENES = [
    // 시안 이미지: 그림 속 글씨가 거의 제자리에 있도록 아주 살짝만 다가감
    { src: 'images/intro-main.jpg', name: '본각산 진성사',      main: true, from: [1.00, '0%', '0%'],   to: [1.03, '1.2%', '0.5%'] },
    { src: 'images/hero.jpg',       name: '본각산 진성사 전경', from: [1.06, '0%', '1%'],   to: [1.22, '-3%', '-2%'] }, // 하늘에서 절로 다가감
    { src: 'images/iljumun.jpg',    name: '일주문 가는 숲길',   from: [1.02, '0%', '0%'],   to: [1.24, '0%', '2%'] },   // 숲길을 걸어 문으로
    { src: 'images/valley.jpg',     name: '각운샘 계곡',        from: [1.16, '5%', '0%'],   to: [1.16, '-5%', '-1%'] }, // 계곡을 옆으로 훑음
    { src: 'images/daeungjeon.jpg', name: '대웅전과 삼층 석탑', from: [1.16, '0%', '5%'],   to: [1.12, '0%', '-3%'] },  // 아래에서 위로 올려다봄
    { src: 'images/autumn.jpg',     name: '가을, 단풍 든 석탑', from: [1.26, '-3%', '2%'],  to: [1.04, '0%', '0%'] },   // 가까이에서 물러남
    { src: 'images/lanterns.jpg',   name: '연등 밝힌 밤',       from: [1.12, '-5%', '0%'],  to: [1.18, '4%', '-1%'] },  // 연등을 따라 옆으로
    { src: 'images/dasil.jpg',      name: '다실 운수실',        from: [1.04, '0%', '0%'],   to: [1.20, '3%', '1%'] },   // 다실 안으로 들어감
  ];
  const STAY = 4700;  // 한 장면이 보이는 시간 (밀리초) - 처음 7초에서 약 3분의 2로 줄임
  const FADE = 1500;  // 두 장면이 겹쳐 바뀌는 시간

  const scene = document.getElementById('scene');
  const stage = document.getElementById('stage');
  const dots = document.getElementById('dots');
  const cap = document.getElementById('cap');
  const pauseBtn = document.getElementById('pause');

  const slides = SCENES.map((s, i) => {
    const el = document.createElement('div');
    el.className = 'slide' + (s.main ? ' main' : '');
    // 움직임은 보이는 시간 + 앞뒤로 겹치는 시간 동안 끊김 없이 이어짐
    el.style.setProperty('--dur', (STAY + FADE * 2) + 'ms');
    el.style.setProperty('--fade', FADE + 'ms');
    [['--s0', s.from[0]], ['--x0', s.from[1]], ['--y0', s.from[2]],
     ['--s1', s.to[0]], ['--x1', s.to[1]], ['--y1', s.to[2]]].forEach(([k, v]) => el.style.setProperty(k, v));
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
