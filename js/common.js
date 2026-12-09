// 진성사 모든 페이지 공통: 상단 메뉴, 하단 정보, 맨 위로 버튼, 페이지 안 탭 표시
// 메뉴를 바꾸고 싶으면 아래 MENU 목록만 고치면 모든 페이지에 함께 적용된다.
{
  const MENU = [
    ['about.html',  '진성사'],
    ['tour.html',   '둘러보기'],
    ['events.html', '법회·행사'],
    ['news.html',   '진성사 소식'],
    ['pray.html',   '기도·참여'],
    ['stay.html',   '산사 체험'],
    ['vr.html',     '가상 사찰'],
  ];
  const here = decodeURIComponent(location.pathname.split('/').pop() || 'home.html');

  // ── 상단 메뉴 ──
  const top = document.querySelector('header.top');
  if (top) {
    top.innerHTML = `
      <a class="logo" href="home.html" title="홈으로">
        <strong>진성사</strong><small>本覺山 眞性寺</small>
      </a>
      <nav class="nav" id="nav" aria-label="주 메뉴">
        ${MENU.map(([href, name]) =>
          `<a href="${href}"${href === 'vr.html' ? ' class="vr"' : ''}${href === here ? ' aria-current="page"' : ''}>${name}</a>`
        ).join('')}
      </nav>
      <button class="burger" id="burger" aria-label="메뉴 열기" aria-expanded="false" aria-controls="nav">
        <span></span><span></span><span></span>
      </button>`;

    const burger = top.querySelector('#burger');
    const nav = top.querySelector('#nav');
    const setOpen = open => {
      nav.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open);
      burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    };
    burger.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
    nav.addEventListener('click', e => { if (e.target.tagName === 'A') setOpen(false); });
  }

  // ── 하단 정보 ──
  const foot = document.querySelector('footer.foot');
  if (foot) {
    foot.innerHTML = `
      <div class="wrap foot-grid">
        <div>
          <strong>본각산 진성사</strong><br>本覺山 眞性寺
          <nav class="foot-menu" aria-label="하단 메뉴">
            <a href="home.html">홈</a>
            ${MENU.map(([href, name]) => `<a href="${href}">${name}</a>`).join('')}
            <a href="../index.html">처음 화면</a>
          </nav>
        </div>
        <div class="foot-info">
          주소: 경상남도 (가상) 본각산길 108 · 종무소 055-000-0000<br>
          산문 개방 06:00–18:00 · 종무소 09:00–17:00<br>
          이 사이트의 사찰, 이야기, 일정, 연락처는 모두 가상으로 만든 시안입니다.<br>
          © 본각산 진성사
        </div>
      </div>`;
  }

  // ── 맨 위로 버튼 ──
  const totop = document.createElement('a');
  totop.className = 'totop';
  totop.href = '#';
  totop.setAttribute('aria-label', '맨 위로');
  totop.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  document.body.appendChild(totop);
  const check = () => totop.classList.toggle('show', window.scrollY > 400);
  window.addEventListener('scroll', check, { passive: true });
  check();
  totop.addEventListener('click', e => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // ── 페이지 안 탭: 지금 보고 있는 구역의 탭에 밑줄 ──
  const tabs = [...document.querySelectorAll('.tabs a[href^="#"]')];
  if (tabs.length && 'IntersectionObserver' in window) {
    const byId = new Map(tabs.map(a => [a.getAttribute('href').slice(1), a]));
    const tabObserver = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        tabs.forEach(a => a.classList.remove('on'));
        const a = byId.get(en.target.id);
        if (a) {
          a.classList.add('on');
          const bar = a.parentElement; // 휴대폰에서 탭 줄을 옆으로 밀어 지금 탭이 보이게
          bar.scrollTo({ left: a.offsetLeft - bar.clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' });
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    byId.forEach((a, id) => { const sec = document.getElementById(id); if (sec) tabObserver.observe(sec); });
  }
}
