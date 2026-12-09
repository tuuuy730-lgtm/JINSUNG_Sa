// 진성사 인트로: 사진 장면을 영상처럼 천천히 움직이며 바꿔 보여준다.
//
// 장면 추가하는 법: 아래 SCENES에 한 줄 추가
//   src  : 사진 파일 경로
//   pos  : 사진에서 중심이 될 위치 (가로% 세로%) - 휴대폰처럼 좁은 화면에서 이 부분이 보임
//   from : 시작 상태 [확대 배율, 가로 이동, 세로 이동]
//   to   : 끝 상태   [확대 배율, 가로 이동, 세로 이동]
//   name : 화면 아래에 보이는 장면 이름
//
// 지금은 사진이 한 장(hero.jpg)이라 같은 사진의 다른 부분을 확대해 여러 장면처럼 보여준다.
// 일주문·대웅전 등 새 사진이 생기면 src만 바꾸면 된다.
{
  const SCENES = [
    { src: 'images/hero.jpg',       pos: '55% 50%', from: [1.04, '0%', '0%'], to: [1.14, '-1%', '1%'], name: '본각산 진성사 전경' },
    { src: 'images/iljumun.jpg',    pos: '52% 45%', from: [1.02, '0%', '0%'], to: [1.16, '0%', '1%'],  name: '일주문 가는 숲길' },
    { src: 'images/daeungjeon.jpg', pos: '50% 40%', from: [1.16, '2%', '0%'], to: [1.05, '0%', '0%'],  name: '대웅전과 삼층 석탑' },
  ];
  const STAY = 6500; // 한 장면이 머무는 시간 (밀리초)

  const stage = document.getElementById('stage');
  const dots = document.getElementById('dots');
  const cap = document.getElementById('cap');
  const pauseBtn = document.getElementById('pause');

  const slides = SCENES.map(s => {
    const el = document.createElement('div');
    el.className = 'slide';
    el.style.backgroundImage = `url("${s.src}")`;
    el.style.backgroundPosition = s.pos;
    el.style.setProperty('--s0', s.from[0]);
    el.style.setProperty('--x0', s.from[1]);
    el.style.setProperty('--y0', s.from[2]);
    el.style.setProperty('--s1', s.to[0]);
    el.style.setProperty('--x1', s.to[1]);
    el.style.setProperty('--y1', s.to[2]);
    el.style.setProperty('--dur', (STAY + 2500) + 'ms');
    stage.appendChild(el);
    return el;
  });
  dots.innerHTML = SCENES.map(() => '<i></i>').join('');
  const dotEls = [...dots.children];

  let now = -1;
  let timer = null;

  function show(n) {
    const prev = slides[now];
    now = n % slides.length;
    const el = slides[now];
    el.classList.remove('run');
    void el.offsetWidth; // 움직임을 처음부터 다시 시작
    el.classList.add('run', 'on');
    if (prev && prev !== el) prev.classList.remove('on');
    dotEls.forEach((d, i) => d.classList.toggle('on', i === now));
    cap.style.opacity = 0;
    setTimeout(() => { cap.textContent = SCENES[now].name; cap.style.opacity = 1; }, 400);
  }

  function play() {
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

  // 화면 아무 곳이나 누르면 바로 다음 사진으로 (버튼·링크를 누른 경우는 제외)
  document.querySelector('.intro').addEventListener('click', e => {
    if (e.target.closest('a, button')) return;
    show(now + 1);
    if (timer) { clearInterval(timer); play(); } // 넘긴 뒤부터 다시 시간을 셈
  });
  show(0);
  play();
}
