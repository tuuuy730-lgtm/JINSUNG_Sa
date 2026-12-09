// 진성사 모든 페이지 공통: 맨 위 알림 띠, 상단 메뉴(펼침 메뉴), 하단 정보, 맨 위로 버튼, 페이지 안 탭 표시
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
  // 펼침 메뉴 왼쪽 소개 글과 오른쪽 사진 (MENU와 같은 순서)
  const PANEL = {
    'about.html':  ['본래의 나를 찾는 절', '각운 스님의 물음에서 시작된<br>천 년의 이야기를 소개합니다', 'autumn.jpg'],
    'tour.html':   ['산길 따라 만나는 전각', '각운샘에서 산신각까지<br>오르는 순서대로 둘러봅니다', 'daeungjeon.jpg'],
    'events.html': ['함께 올리는 법회', '정기 법회와 연중 행사,<br>하루 세 번의 예불 시간', 'lanterns.jpg'],
    'news.html':   ['진성사의 오늘', '공지와 행사, 절 안팎의 소식을<br>여러분과 함께 나눕니다', 'valley.jpg'],
    'pray.html':   ['마음을 모아 올리는 기도', '기도 접수와 소원 연등,<br>불사에 함께하는 방법', 'lanterns.jpg'],
    'stay.html':   ['하룻밤, 산사에 머물다', '템플스테이와 숲길 명상으로<br>나에게 묻는 시간', 'dasil.jpg'],
    'vr.html':     ['화면으로 오르는 진성사', '산에 오르기 어려운 분을 위한<br>3D 가상 사찰', 'iljumun.jpg'],
  };
  // 맨 위 알림 띠에 돌아가며 보이는 글
  const NOTICES = [
    ['events.html', '12월 16일(수) 약사재일 기도 · 오전 10시 대웅전'],
    ['news.html#notice', '12월 22일(화) 동지 기도와 팥죽 나눔 · 봉사자를 모십니다'],
    ['news.html#event', '12월 31일(목) 제야의 종 108번 타종 · 밤 11시 30분'],
    ['news.html#notice', '겨울철 계곡길 결빙 구간이 있습니다 · 등산화를 신고 오세요'],
  ];
  const here = decodeURIComponent(location.pathname.split('/').pop() || 'home.html');

  // ── 맨 위 알림 띠 (헤더 위, 스크롤하면 함께 올라감) ──
  const top = document.querySelector('header.top');
  if (top) {
    const util = document.createElement('div');
    util.className = 'util';
    util.innerHTML = `
      <div class="util-in">
        <div class="ticker" aria-live="off">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h3l5 4V6L7 10z"/><path d="M16 9c1 1 1 5 0 6M19 7c2 2 2 8 0 10"/></svg>
          <div class="tk-list">${NOTICES.map(([h, t], i) => `<a href="${h}"${i ? '' : ' class="on"'}>${t}</a>`).join('')}</div>
        </div>
        <nav class="util-links" aria-label="바로가기">
          <a href="../index.html">처음 화면</a>
          <a href="about.html#way">오시는 길</a>
          <a class="u-stay" href="stay.html">템플스테이</a>
          <a class="u-pray" href="pray.html#prayer">기도 접수</a>
          <a class="u-vr" href="vr.html">가상 사찰</a>
        </nav>
      </div>`;
    top.before(util);
    const items = util.querySelectorAll('.tk-list a');
    let cur = 0;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setInterval(() => {
        items[cur].classList.remove('on');
        cur = (cur + 1) % items.length;
        items[cur].classList.add('on');
      }, 4000);
    }
  }

  // ── 상단 메뉴 ──
  if (top) {
    top.innerHTML = `
      <a class="logo" href="home.html" title="홈으로">
        <img class="logo-mark" src="../images/mark-symbol.png" alt=""><span class="logo-txt"><strong>진성사</strong><small>本覺山 眞性寺</small></span>
      </a>
      <nav class="nav" id="nav" aria-label="주 메뉴">
        ${MENU.map(([href, name, subs]) => {
          const [title, desc, img] = PANEL[href];
          return `
          <div class="mi">
            <a href="${href}"${href === 'vr.html' ? ' class="vr"' : ''}${href === here ? ' aria-current="page"' : ''}>${name}</a>
            <div class="mega">
              <div class="sub-in">
                <div class="sub-intro"><strong>${name}</strong><p>${desc}</p></div>
                <div class="sub-list"><b>${title}</b>${subs.map(([id, label]) => `<a href="${href}#${id}">${label}</a>`).join('')}</div>
                <a class="sub-pic" href="${href}" tabindex="-1"><img src="../images/${img}" alt="" loading="lazy"><span>${name} 바로가기</span></a>
              </div>
            </div>
          </div>`;
        }).join('')}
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
      const a = e.target.closest('a');
      if (!a) return;
      setOpen(false);
      // 같은 페이지 안 이동일 때 펼침 메뉴가 열린 채 남지 않게, 마우스가 나갈 때까지 접어 둠
      const mi = a.closest('.mi');
      if (mi) { mi.classList.add('shut'); a.blur(); }
    });
    nav.querySelectorAll('.mi').forEach(mi => mi.addEventListener('mouseleave', () => mi.classList.remove('shut')));

    // 알림 띠의 '처음 화면'이 아래 메뉴 '진성사' 글씨와 같은 위치에서 시작하도록 맞춤 (PC)
    const utilIn = document.querySelector('.util-in');
    if (utilIn) {
      const ticker = utilIn.querySelector('.ticker');
      const align = () => {
        if (matchMedia('(max-width: 67.5em)').matches) { utilIn.classList.remove('aligned'); ticker.style.width = ''; return; }
        const start = nav.querySelector('.mi > a').getBoundingClientRect().left;
        const gap = parseFloat(getComputedStyle(utilIn).columnGap) || 0;
        ticker.style.width = Math.max(0, start - ticker.getBoundingClientRect().left - gap) + 'px';
        utilIn.classList.add('aligned');
      };
      align();
      addEventListener('resize', align);
      addEventListener('load', align);
      if (document.fonts) document.fonts.ready.then(align);
    }

    // 헤더 실제 높이를 --hdr로 알려 줌: 글자를 크게 키워 헤더가 높아져도 아래 탭이 가려지지 않게
    const setHdr = () => document.documentElement.style.setProperty('--hdr', top.offsetHeight + 'px');
    setHdr();
    addEventListener('resize', setHdr);
    if (document.fonts) document.fonts.ready.then(setHdr);
    if ('ResizeObserver' in window) new ResizeObserver(setHdr).observe(top);
  }

  // ── 사진 크게 보기: 본문 사진을 누르면 큰 화면으로, 좌우 버튼·키보드·손가락 밀기로 넘김 ──
  // 링크 안의 사진(누르면 다른 페이지로 가는 카드)과 머리글·배너·팝업의 사진은 제외
  {
    const SKIP = 'a, header, .util, .mega, .slider, .popup, .side-quick, footer, dialog';
    const imgs = [...document.querySelectorAll('img')].filter(im => !im.closest(SKIP) && im.alt !== '');
    const list = [];   // 같은 사진은 한 번만: [{ src, cap }]
    imgs.forEach(im => {
      const src = im.currentSrc || im.src;
      let i = list.findIndex(x => x.src === src);
      if (i < 0) {
        const fc = im.closest('figure')?.querySelector('figcaption');
        list.push({ src, cap: (fc ? fc.textContent : im.alt).trim() });
        i = list.length - 1;
      }
      im.classList.add('zoomable');
      im.tabIndex = 0;
      im.setAttribute('role', 'button');
      im.setAttribute('aria-label', `${im.alt} - 크게 보기`);
      im.addEventListener('click', e => { e.stopPropagation(); openViewer(i, im); });
      im.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openViewer(i, im); } });
    });

    let box, pic, cap, count, cur = 0, back = null;
    function build() {
      box = document.createElement('div');
      box.className = 'viewer';
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      box.setAttribute('aria-label', '사진 크게 보기');
      box.innerHTML = `
        <button type="button" class="vw-close" aria-label="닫기">✕</button>
        <button type="button" class="vw-prev" aria-label="이전 사진"><svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg></button>
        <figure class="vw-fig"><img alt=""><figcaption><span class="vw-cap"></span><span class="vw-count"></span></figcaption></figure>
        <button type="button" class="vw-next" aria-label="다음 사진"><svg viewBox="0 0 24 24"><path d="M9 4l8 8-8 8"/></svg></button>`;
      document.body.appendChild(box);
      pic = box.querySelector('img');
      cap = box.querySelector('.vw-cap');
      count = box.querySelector('.vw-count');
      box.querySelector('.vw-close').addEventListener('click', closeViewer);
      box.querySelector('.vw-prev').addEventListener('click', () => go(cur - 1));
      box.querySelector('.vw-next').addEventListener('click', () => go(cur + 1));
      box.addEventListener('click', e => { if (e.target === box) closeViewer(); }); // 바깥 어두운 곳 누르면 닫힘
      box.addEventListener('keydown', e => {
        if (e.key === 'Escape') closeViewer();
        else if (e.key === 'ArrowLeft') go(cur - 1);
        else if (e.key === 'ArrowRight') go(cur + 1);
        else if (e.key === 'Tab') { // 창 안에서만 이동
          const f = [...box.querySelectorAll('button')].filter(b => !b.hidden);
          const first = f[0], last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      });
      let x0 = null; // 휴대폰: 손가락으로 밀어 넘기기
      box.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
      box.addEventListener('touchend', e => {
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0;
        if (Math.abs(dx) > 50) go(cur + (dx < 0 ? 1 : -1));
        x0 = null;
      });
    }
    function go(n) {
      cur = (n + list.length) % list.length;
      pic.classList.remove('in');
      pic.src = list[cur].src;
      pic.alt = list[cur].cap;
      cap.textContent = list[cur].cap;
      count.textContent = `${cur + 1} / ${list.length}`;
      void pic.offsetWidth;
      pic.classList.add('in');
    }
    function openViewer(i, from) {
      if (!box) build();
      back = from;
      const one = list.length < 2;
      box.querySelector('.vw-prev').hidden = one;
      box.querySelector('.vw-next').hidden = one;
      go(i);
      box.classList.add('open');
      document.documentElement.classList.add('no-scroll');
      box.querySelector('.vw-close').focus();
    }
    function closeViewer() {
      box.classList.remove('open');
      document.documentElement.classList.remove('no-scroll');
      if (back) back.focus();
    }
  }

  // ── 팝업창: data-dialog="창 id" 를 가진 버튼을 누르면 그 <dialog>를 띄움 (예: 템플스테이 프로그램) ──
  document.querySelectorAll('[data-dialog]').forEach(btn => {
    const dlg = document.getElementById(btn.dataset.dialog);
    if (!dlg) return;
    btn.addEventListener('click', e => { e.stopPropagation(); dlg.showModal(); document.documentElement.classList.add('no-scroll'); });
    // 카드 아무 곳이나 눌러도 열림
    const card = btn.closest('.prog');
    if (card) card.addEventListener('click', e => { if (!e.target.closest('a, button')) btn.click(); });
  });
  document.querySelectorAll('dialog.dlg').forEach(dlg => {
    dlg.addEventListener('close', () => document.documentElement.classList.remove('no-scroll'));
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); // 바깥 누르면 닫힘
    dlg.querySelectorAll('.dlg-close, a[href^="#"]').forEach(b => b.addEventListener('click', () => dlg.close()));
  });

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

  // ── 스크롤하면 구역 내용이 아래에서 부드럽게 떠오름 (theme.css의 .rv) ──
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const rvs = document.querySelectorAll('section.band > .wrap > *');
    const rvObserver = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        rvObserver.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    rvs.forEach(el => { el.classList.add('rv'); rvObserver.observe(el); });
  }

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
