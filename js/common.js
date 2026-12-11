// 진성사 모든 페이지 공통: 맨 위 알림 띠, 상단 메뉴(펼침 메뉴), 하단 정보, 맨 위로 버튼, 페이지 안 탭 표시
// 메뉴를 바꾸고 싶으면 아래 MENU 목록만 고치면 모든 페이지에 함께 적용된다.
{
  // [주소, 메뉴 이름, [마우스를 올리면 나오는 하위 목록: [주소#구역, 이름], ...], 이 메뉴에 속한 페이지들(지금 메뉴 표시용)]
  // V2 시안의 메뉴 여섯 개 (시안의 '산사 카페 & 찻집'은 뺌). 사찰 소식은 '진성사 이야기' 아래, 불사는 '기도·참여' 아래에 묶음
  const MENU = [
    ['about.html',  '진성사 이야기', [
      ['about.html#greet', '주지스님 인사말'], ['about.html#story', '창건 설화'], ['about.html#history', '역사'],
      ['about.html#name', '이름의 뜻'], ['about.html#layout', '가람 배치'], ['about.html#way', '찾아오시는 길'], ['news.html', '진성사 소식']], ['about.html', 'news.html']],
    ['tour.html',   '사찰 둘러보기', [
      ['tour.html#main', '주요 전각'], ['tour.html#halls', '전각 안내'], ['tour.html#treasure', '성보·문화유산'], ['tour.html#gallery', '사진 모음']], ['tour.html']],
    ['events.html', '법회·행사', [
      ['events.html#month', '이달의 일정'], ['events.html#regular', '정기 법회'], ['events.html#yearly', '연중 행사'], ['events.html#yebul', '예불 안내']], ['events.html']],
    ['stay.html',   '템플스테이', [
      ['stay.html#program', '프로그램 안내'], ['stay.html#plan', '일정표'], ['stay.html#guide', '신청·준비물'], ['stay.html#meditate', '명상 안내'], ['stay.html#manners', '사찰 예절']], ['stay.html']],
    ['pray.html',   '기도·참여', [
      ['pray.html#prayer', '기도 안내'], ['pray.html#apply', '접수 방법'], ['pray.html#lantern', '소원 연등'], ['bulsa.html', '불사 안내'], ['bulsa.html#apply', '불사 접수']], ['pray.html', 'bulsa.html']],
    ['vr.html',     '가상 사찰', [
      ['vr.html#intro', '소개'], ['vr.html#do', '할 수 있는 것'], ['vr.html#how', '조작 방법'], ['vr.html#status', '준비 상황']], ['vr.html']],
  ];
  window.JS_MENU = MENU;   // 검색 페이지(js/search.js)가 페이지 목록으로 씀
  // 펼침 메뉴 왼쪽 소개 글과 오른쪽 사진 (MENU와 같은 순서)
  const PANEL = [
    ['본래의 나를 찾는 절', '각운 스님의 물음에서 시작된<br>천 년의 이야기와 소식', 'autumn.jpg'],
    ['산길 따라 만나는 전각', '각운샘에서 산신각까지<br>오르는 순서대로 둘러봅니다', 'daeungjeon.jpg'],
    ['함께 올리는 법회', '정기 법회와 연중 행사,<br>하루 세 번의 예불 시간', 'lanterns.jpg'],
    ['하룻밤, 산사에 머물다', '템플스테이와 숲길 명상으로<br>나에게 묻는 시간', 'valley.jpg'],
    ['마음을 모아 올리는 기도', '가족의 평안을 비는 기도와 연등,<br>함께 가꾸는 불사', 'lanterns.jpg'],
    ['화면으로 오르는 진성사', '산에 오르기 어려운 분을 위한<br>3D 가상 사찰', 'iljumun.jpg'],
  ];
  // 맨 위 알림 띠에 돌아가며 보이는 글 [주소, 날짜(휴대폰에서는 붉은 표), 내용]
  const NOTICES = [
    ['events.html', '12월 16일(수)', '약사재일 기도 · 오전 10시 대웅전'],
    ['news.html#notice', '12월 22일(화)', '동지 기도와 팥죽 나눔 · 봉사자를 모십니다'],
    ['news.html#event', '12월 31일(목)', '제야의 종 108번 타종 · 밤 11시 30분'],
    ['news.html#notice', '겨울철', '계곡길 결빙 구간이 있습니다 · 등산화를 신고 오세요'],
  ];
  const TEL = '055-000-0000';
  const telHref = 'tel:' + TEL.replace(/-/g, '');
  const here = decodeURIComponent(location.pathname.split('/').pop() || 'home.html');

  // ── 큰글씨 보기: 누르면 사이트 전체 글자가 커짐 (다음에 와도 그대로 유지) ──
  const BIG = 'jinseongsa-big-text';
  const setBig = on => {
    document.documentElement.classList.toggle('big', on);
    document.querySelectorAll('.js-big').forEach(b => b.setAttribute('aria-pressed', on));
    try { localStorage.setItem(BIG, on ? '1' : ''); } catch (e) {}
  };
  try { if (localStorage.getItem(BIG)) document.documentElement.classList.add('big'); } catch (e) {}
  document.addEventListener('click', e => {
    const b = e.target.closest('.js-big');
    if (b) setBig(!document.documentElement.classList.contains('big'));
  });

  // ── 맨 위 알림 띠 (PC: 헤더 위 / 휴대폰: 헤더 아래 한 줄) ──
  const top = document.querySelector('header.top');
  if (top) {
    const list = NOTICES.map(([h, d, t], i) => `<a href="${h}"${i ? '' : ' class="on"'}><b class="tk-d">${d}</b> ${t}</a>`).join('');
    const util = document.createElement('div');
    util.className = 'util';
    util.innerHTML = `
      <div class="util-in">
        <div class="ticker" aria-live="off">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>
          <div class="tk-list">${list}</div>
        </div>
        <nav class="util-links" aria-label="바로가기">
          <button type="button" class="u-big js-big" aria-pressed="false">큰글씨 보기 <span class="u-big-ic" aria-hidden="true">A+ <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/></svg></span></button>
          <a class="u-way" href="about.html#way">오시는 길</a>
          <a class="u-pray" href="pray.html#prayer">기도·불사 접수</a>
          <a class="u-tel" href="${telHref}">전화 문의: ${TEL}</a>
        </nav>
      </div>`;
    top.before(util);
    const mnote = document.createElement('div');   // 휴대폰용 알림 줄 (헤더 바로 아래)
    mnote.className = 'm-notice';
    mnote.innerHTML = `<div class="tk-list">${list}</div>`;
    top.after(mnote);
    const lists = [util, mnote].map(el => el.querySelectorAll('.tk-list a'));
    let cur = 0;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setInterval(() => {
        lists.forEach(items => items[cur].classList.remove('on'));
        cur = (cur + 1) % NOTICES.length;
        lists.forEach(items => items[cur].classList.add('on'));
      }, 4000);
    }
  }

  // ── 상단 메뉴 ──
  if (top) {
    top.innerHTML = `
      <button class="burger" id="burger" aria-label="메뉴 열기" aria-expanded="false" aria-controls="nav">
        <span class="bg-lines" aria-hidden="true"><span></span><span></span><span></span></span><span class="bg-t">메뉴</span>
      </button>
      <a class="logo" href="home.html" title="홈으로">
        <img class="logo-mark" src="../images/mark-symbol.png" alt=""><span class="logo-txt"><small>대한불교조계종</small><strong><span class="lt-mt">본각산</span> 진성사</strong></span>
      </a>
      <nav class="nav" id="nav" aria-label="주 메뉴">
        ${MENU.map(([href, name, subs, pages], n) => {
          const [title, desc, img] = PANEL[n];
          return `
          <div class="mi">
            <a href="${href}"${pages.includes(here) ? ' aria-current="page"' : ''}>${name}</a>
            <div class="mega">
              <div class="sub-in">
                <div class="sub-intro"><strong>${name}</strong><p>${desc}</p></div>
                <div class="sub-list"><b>${title}</b>${subs.map(([link, label]) => `<a href="${link}">${label}</a>`).join("")}</div>
                <a class="sub-pic" href="${href}" tabindex="-1"><img src="../images/${img}" alt="" loading="lazy"><span>${name} 바로가기</span></a>
              </div>
            </div>
          </div>`;
        }).join('')}
      </nav>
      <a class="h-call" href="${telHref}">종무소 전화: ${TEL}</a>
      <a class="hsearch" href="search.html" aria-label="검색"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20 20"/></svg></a>
      <div class="m-acts">
        <a class="m-tel" href="${telHref}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3.5 9 3l1.6 4.2-2 1.4a11 11 0 0 0 6.8 6.8l1.4-2L21 15v2.4c0 1-.9 1.9-1.9 1.8C10.6 18.6 5.4 13.4 4.8 4.9 4.7 4.2 5.4 3.6 6.6 3.5z"/></svg>전화상담</a>
        <button type="button" class="m-big js-big" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/></svg>큰글씨</button>
      </div>`;
    document.querySelectorAll('.js-big').forEach(b => b.setAttribute('aria-pressed', document.documentElement.classList.contains('big')));

    // 메뉴 페이지: 첫머리에 '홈 › 메뉴 이름' 위치 표시
    const ph = document.querySelector('.phero');
    const curMenu = MENU.find(m => m[3].includes(here));
    if (ph && curMenu) {
      const bc = document.createElement('nav');
      bc.className = 'bc';
      bc.setAttribute('aria-label', '현재 위치');
      bc.innerHTML = `<a href="home.html">홈</a><span aria-hidden="true">›</span><a href="${here}" aria-current="page">${curMenu[1]}</a>`;
      ph.prepend(bc);
    }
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
    // 위: 왼쪽 로고 · 오른쪽 사찰 이름·주소와 연락처 줄 / 아래(가는 선 밑): 바로가기 링크 · 저작권
    foot.innerHTML = `
      <div class="wrap">
        <div class="ft-top">
          <a class="ft-logo" href="home.html"><img src="../images/mark-cream.png" alt=""><span><small>대한불교조계종</small><strong><span class="lt-mt">본각산</span> 진성사</strong></span></a>
          <div class="ft-info">
            <p><b class="ft-name">대한불교조계종 진성사</b><span>경상남도 (가상) 본각산길 108</span></p>
            <p><span><b>전화</b> <a href="${telHref}">${TEL}</a></span><span><b>팩스</b> 055-000-0001</span><span><b>산문 개방</b> 06:00 ~ 18:00</span><span><b>종무소</b> 09:00 ~ 17:00</span></p>
            <p><span><b>버스편</b> 시외버스터미널 → '본각산 입구'행 군내버스 (하루 6회, 약 40분)</span></p>
          </div>
        </div>
        <div class="ft-bottom">
          <nav class="ft-links" aria-label="하단 바로가기"><a href="about.html#way">오시는 길</a><a href="pray.html#prayer">기도 접수</a><a href="bulsa.html">불사 안내</a><a href="search.html">사이트 검색</a></nav>
          <p class="ft-copy">Copyright ⓒ 2025–2026 Jinsungsa. All rights reserved.<small>이 사이트의 사찰, 이야기, 일정, 연락처는 모두 가상으로 만든 시안입니다.</small></p>
        </div>
      </div>`;
  }

  // ── 휴대폰: 화면 맨 아래에 붙어 있는 '종무소 바로 전화하기' 단추 ──
  const callbar = document.createElement('a');
  callbar.className = 'callbar';
  callbar.href = telHref;
  callbar.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3.5 9 3l1.6 4.2-2 1.4a11 11 0 0 0 6.8 6.8l1.4-2L21 15v2.4c0 1-.9 1.9-1.9 1.8C10.6 18.6 5.4 13.4 4.8 4.9 4.7 4.2 5.4 3.6 6.6 3.5z"/></svg>종무소 바로 전화하기 (${TEL})`;
  document.body.appendChild(callbar);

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

/* ── 팝업 옮기기: class="popup" 인 창은 어느 페이지든 마우스(손가락)로 끌어 옮길 수 있음 ──
   문서 전체에서 이벤트를 받으므로, 나중에 추가되는 팝업도 따로 설정할 필요 없음.
   링크·버튼·체크박스 위에서 누르면 원래 동작(클릭)을 그대로 함 */
(() => {
  let drag = null;
  document.addEventListener('pointerdown', e => {
    const pop = e.target.closest('.popup');
    if (!pop || e.button !== 0 || e.target.closest('a, button, input, label, select, textarea')) return;
    const r = pop.getBoundingClientRect();
    // 지금 보이는 자리 그대로 left/top 기준으로 바꿔 둠 (모바일의 가운데 정렬·아래 붙임 해제)
    Object.assign(pop.style, { left: r.left + 'px', top: r.top + 'px', right: 'auto', bottom: 'auto', transform: 'none', margin: '0' });
    drag = { pop, dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId };
    try { pop.setPointerCapture(e.pointerId); } catch (_) {}
    pop.classList.add('dragging');
    e.preventDefault();
  });
  document.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const { pop } = drag, w = pop.offsetWidth, h = pop.offsetHeight;
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    // 창 밖으로 완전히 나가지 않게 화면 안에 붙잡아 둠
    const x = Math.min(Math.max(e.clientX - drag.dx, 0), Math.max(vw - w, 0));
    const y = Math.min(Math.max(e.clientY - drag.dy, 0), Math.max(vh - Math.min(h, 60), 0));
    pop.style.left = x + 'px';
    pop.style.top = y + 'px';
  });
  const end = e => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.pop.classList.remove('dragging');
    drag = null;
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
})();
