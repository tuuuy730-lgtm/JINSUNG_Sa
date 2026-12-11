// 진성사 홈 화면 전용: 알림 배너 넘기기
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
  // V2: 오른쪽 빠른 메뉴와 떠 있는 알림 팝업은 없앰 (특별 기도 안내는 첫 화면 사진 위 카드로, 바로가기는 사진 아래 여섯 칸으로)
}
