// 진성사 홈 화면 전용: 알림 배너 넘기기, 오른쪽 빠른 메뉴 접기, 알림 팝업
{
  // ── 알림 배너: 5초마다 다음 장, 점·화살표로 직접 넘기기 ──
  const slider = document.getElementById('slider');
  if (slider) {
    const slides = [...slider.querySelectorAll('.slide')];
    const dots = slider.querySelector('.sl-dots');
    slides.forEach((s, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-label', `${i + 1}번째 알림`);
      b.addEventListener('click', () => { go(i); restart(); });
      dots.appendChild(b);
    });
    const dotBtns = [...dots.children];
    let cur = 0, timer;
    const go = n => {
      cur = (n + slides.length) % slides.length;
      slides.forEach((s, i) => {
        s.classList.toggle('on', i === cur);
        s.tabIndex = i === cur ? 0 : -1;
      });
      dotBtns.forEach((d, i) => d.setAttribute('aria-selected', i === cur));
    };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const restart = () => {
      clearInterval(timer);
      if (!reduce) timer = setInterval(() => go(cur + 1), 5000);
    };
    slider.querySelector('.sl-prev').addEventListener('click', () => { go(cur - 1); restart(); });
    slider.querySelector('.sl-next').addEventListener('click', () => { go(cur + 1); restart(); });
    slider.addEventListener('mouseenter', () => clearInterval(timer));
    slider.addEventListener('mouseleave', restart);
    go(0);
    restart();
  }

  // ── 오른쪽 빠른 메뉴 접기/펴기 ──
  const sq = document.getElementById('sideQuick');
  if (sq) {
    const t = sq.querySelector('.sq-toggle');
    t.addEventListener('click', () => {
      const fold = sq.classList.toggle('fold');
      t.setAttribute('aria-expanded', !fold);
      t.setAttribute('aria-label', fold ? '빠른 메뉴 펴기' : '빠른 메뉴 접기');
    });
  }

  // ── 알림 팝업: '오늘 하루 보지 않기'를 고르면 24시간 동안 안 보임 ──
  const pop = document.getElementById('popup');
  if (pop) {
    const KEY = 'jinseongsa-popup-hide-until';
    let until = 0;
    try { until = Number(localStorage.getItem(KEY)) || 0; } catch (e) {}
    if (Date.now() > until) pop.hidden = false;
    document.getElementById('popClose').addEventListener('click', () => {
      if (document.getElementById('popToday').checked) {
        try { localStorage.setItem(KEY, Date.now() + 24 * 60 * 60 * 1000); } catch (e) {}
      }
      pop.hidden = true;
    });
  }
}
