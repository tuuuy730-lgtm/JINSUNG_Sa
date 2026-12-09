// 진성사 모든 페이지 공통: 상단 메뉴, 하단 정보, 맨 위로 버튼, 페이지 안 탭 표시
// 메뉴를 바꾸고 싶으면 아래 MENU 목록만 고치면 모든 페이지에 함께 적용된다.
{
  // [주소, 메뉴 이름, [마우스를 올리면 나오는 하위 목록: [#구역, 이름], ...]]
  const MENU = [
    ['about.html',  '진성사', [
      ['greet', '주지스님 인사말'], ['story', '창건 설화'], ['history', '역사'],
      ['name', '이름의 뜻'], ['layout', '가람 배치'], ['way', '찾아오시는 길']]],
    ['tour.html',   '둘러보기', [
      ['main', '주요 전각'], ['halls', '전각 안내'], ['treasure', '성보·문화유산'], ['gallery', '사진 모음']]],
    ['events.html', '법회·행사', [
      ['month', '이달의 일정'], ['regular', '정기 법회'], ['yearly', '연중 행사'], ['yebul', '예불 안내']]],
    ['news.html',   '진성사 소식', [
      ['all', '전체 소식'], ['notice', '공지'], ['event', '행사'], ['news', '사찰 소식']]],
    ['pray.html',   '기도·참여', [
      ['prayer', '기도 안내'], ['apply', '접수 방법'], ['lantern', '소원 연등'], ['bulsa', '불사 안내']]],
    ['stay.html',   '산사 체험', [
      ['program', '템플스테이'], ['plan', '일정표'], ['guide', '신청·준비물'], ['meditate', '명상 안내'], ['manners', '사찰 예절']]],
    ['vr.html',     '가상 사찰', [
      ['intro', '소개'], ['do', '할 수 있는 것'], ['how', '조작 방법'], ['status', '준비 상황']]],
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
        ${MENU.map(([href, name, subs]) => `
          <div class="mi">
            <a href="${href}"${href === 'vr.html' ? ' class="vr"' : ''}${href === here ? ' aria-current="page"' : ''}>${name}</a>
            <div class="sub">${subs.map(([id, label]) => `<a href="${href}#${id}">${label}</a>`).join('')}</div>
          </div>`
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
    nav.addEventListener('click', e => {
      if (e.target.tagName !== 'A') return;
      setOpen(false);
      e.target.blur(); // 같은 페이지 안 이동일 때 하위 목록이 열린 채 남지 않게
    });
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
