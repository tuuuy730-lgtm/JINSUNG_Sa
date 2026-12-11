// 진성사 홈 화면 전용: 알림 배너 넘기기
{
  // ── 알림 배너: 5초마다 다음 장, 점·화살표로 직접 넘기기 ──
  const slider = document.getElementById('slider');
  if (slider && slider.querySelectorAll('.slide').length > 1) {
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

  // ── 진성사 소식: 공지사항 / 사찰 뉴스 / 포토 뉴스 탭 (왼쪽·오른쪽 화살표 키로도 이동) ──
  const tabBox = document.querySelector('.hn-tabs');
  if (tabBox) {
    const btns = [...tabBox.querySelectorAll('[role="tab"]')];
    const more = tabBox.querySelector('.hn-more');
    const pick = (b, focus) => {
      btns.forEach(x => {
        const on = x === b;
        x.setAttribute('aria-selected', on);
        x.tabIndex = on ? 0 : -1;
        document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
      });
      if (more) { more.href = b.dataset.more; more.textContent = b.textContent + ' 더보기 +'; }
      if (focus) b.focus();
    };
    btns.forEach((b, i) => {
      b.addEventListener('click', () => pick(b));
      b.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight') pick(btns[(i + 1) % btns.length], true);
        if (e.key === 'ArrowLeft') pick(btns[(i - 1 + btns.length) % btns.length], true);
      });
    });
  }

  // ── 본각산 진성사의 사계: 좌우 단추로 사진 줄을 한 장씩 밀기 ──
  const row = document.querySelector('.season-row');
  if (row) {
    const step = dir => {
      const card = row.querySelector('figure');
      row.scrollBy({ left: dir * (card ? card.offsetWidth + 20 : 300), behavior: 'smooth' });
    };
    document.querySelector('.ss-prev').addEventListener('click', () => step(-1));
    document.querySelector('.ss-next').addEventListener('click', () => step(1));
  }
}
