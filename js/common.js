// 진성사 모든 페이지 공통: 맨 위 알림 띠, 상단 메뉴(펼침 메뉴), 하단 정보, 맨 위로 버튼, 페이지 안 탭 표시
// 메뉴를 바꾸고 싶으면 아래 MENU 목록만 고치면 모든 페이지에 함께 적용된다.
{
  // 큰글씨 보기: 한 번 켜 두면 다른 페이지·다음 방문에도 유지
  try { if (localStorage.getItem("bigText") === "1") document.documentElement.classList.add("big"); } catch (e) {}
  // [주소, 메뉴 이름, [마우스를 올리면 나오는 하위 목록: [#구역, 이름], ...]]
  const MENU = [
    ['about.html',  '사찰 소개', [
      ['greet', '주지스님 인사말'], ['story', '창건 설화'], ['history', '역사'],
      ['name', '이름의 뜻'], ['layout', '가람 배치'], ['way', '찾아오시는 길']]],
    ['tour.html',   '둘러보기', [
      ['main', '주요 전각'], ['halls', '전각 안내'], ['treasure', '성보·문화유산'], ['gallery', '사진 모음']]],
    ['events.html', '법회·행사', [
      ['month', '이달의 일정'], ['regular', '정기 법회'], ['yearly', '연중 행사'], ['yebul', '예불 안내']]],
    ['news.html',   '사찰 소식', [
      ['all', '전체 소식'], ['notice', '공지'], ['event', '행사'], ['news', '사찰 소식']]],
    ['stay.html',   '산사 체험', [
      ['program', '템플스테이'], ['plan', '일정표'], ['guide', '신청·준비물'], ['meditate', '명상 안내'], ['manners', '사찰 예절']]],
    ['vr.html',     '가상 사찰', [
      ['temple', '가상 순례']]],
    ['pray.html',   '기도·참여', [
      ['prayer', '기도 안내'], ['apply', '접수 방법'], ['lantern', '소원 연등']]],
    ['bulsa.html',  '불사', [
      ['intro', '불사 안내'], ['giwa', '기와불사'], ['gwaneum', '금동관음불'], ['apply', '불사 접수']]],
  ];
  window.JS_MENU = MENU;   // 검색 페이지(js/search.js)가 페이지 목록으로 씀
  // 펼침 메뉴 왼쪽 소개 글과 오른쪽 사진 (MENU와 같은 순서)
  const PANEL = {
    'about.html':  ['본래의 나를 찾는 절', '각운 스님의 물음에서 시작된<br>천 년의 이야기를 소개합니다', '사찰_가을_단풍.jpg'],
    'tour.html':   ['산길 따라 만나는 전각', '각운샘에서 산신각까지<br>오르는 순서대로 둘러봅니다', '일주문_가을.jpg'],
    'events.html': ['함께 올리는 법회', '정기 법회와 연중 행사,<br>하루 세 번의 예불 시간', '법당_공양물_법회.jpg'],
    'news.html':   ['진성사의 오늘', '공지와 행사, 절&nbsp;안팎의 소식을<br>여러분과 함께 나눕니다', 'valley.jpg'],
    'stay.html':   ['하룻밤, 산사에 머물다', '템플스테이와 숲길 명상으로<br>나에게 묻는 시간', 'dasil.jpg'],
    'vr.html':     ['화면으로 오르는 진성사', '3D로 만든 경내를 직접 걸으며<br>전각마다 참배하는 가상 순례', 'iljumun.jpg'],
    'pray.html':   ['마음을 모아 올리는 기도', '가족의 평안을 비는 기도와<br>소원을 담은 연등', 'lanterns.jpg'],
    'bulsa.html':  ['천 년의 절을 함께 가꾸다', '기와 한 장, 관음보살 한 분에<br>정성을 보태는 불사 접수', 'daeungjeon.jpg'],
  };
  // 맨 위 알림 띠에 돌아가며 보이는 글
  const NOTICES = [
    ['events.html', '12월 16일(수) 약사재일 기도 · 오전 10시 대웅전'],
    ['news.html#notice', '12월 22일(화) 동지 기도와 팥죽 나눔 · 봉사자를 모십니다'],
    ['news.html#event', '12월 31일(목) 제야의 종 108번 타종 · 밤 11시 30분'],
    ['news.html#notice', '겨울철 계곡길 결빙 구간이 있습니다 · 등산화를 신고 오세요'],
  ];
  const here = decodeURIComponent(location.pathname.split('/').pop() || 'home.html');

  // ── 본문 바로가기: 평소엔 숨어 있다가 키보드 Tab을 누르면 맨 위에 나타남 (메뉴를 건너뛰고 본문 첫 부분으로) ──
  {
    const head = document.querySelector('header.top');
    let main = document.querySelector('main') || document.querySelector('header.top ~ section, header.top ~ .tour-nav ~ section');
    if (head && main) {
      if (!main.id) main.id = 'content';
      if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
      const skip = document.createElement('a');
      skip.className = 'skip';
      skip.href = '#' + main.id;
      skip.textContent = '본문 바로가기';
      document.body.prepend(skip);
    }
  }

  // ── 맨 위 알림 띠 (헤더 위, 스크롤하면 함께 올라감) ──
  const top = document.querySelector('header.top');
  if (top) {
    const util = document.createElement('div');
    util.className = 'util';
    util.innerHTML = `
      <div class="util-in">
        <div class="ticker" aria-live="off">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h12a2.5 2.5 0 0 1 2.5 2.5V10h-17z" style="fill:currentColor"/><path d="M8 3v4M16 3v4"/></svg>
          <div class="tk-list">${NOTICES.map(([h, t], i) => `<a href="${h}"${i ? '' : ' class="on"'}>${t.replace(/^(\d+월 \d+일\([^)]+\))\s*/, '<b class="tk-d">$1</b> ')}</a>`).join('')}</div>
        </div>
        <nav class="util-links" aria-label="바로가기">
          <a class="u-home" href="../index.html">처음 화면</a>
          <a class="u-way" href="about.html#way">오시는 길</a>
          <a class="u-pray" href="pray.html#apply">기도 접수</a>
          <a class="u-my" href="my.html">동참 내역</a>
          <button type="button" class="u-big" aria-pressed="false" title="글씨를 크게 봅니다"><em>큰글씨</em><i class="aplus" aria-hidden="true">A+</i></button>
        </nav>
      </div>`;
    top.before(util);
    const big = util.querySelector(".u-big");
    const showBig = on => { big.setAttribute("aria-pressed", on); big.title = on ? "원래 글씨 크기로 봅니다" : "글씨를 크게 봅니다"; };
    showBig(document.documentElement.classList.contains("big"));
    big.addEventListener("click", () => {
      const on = document.documentElement.classList.toggle("big");
      showBig(on);
      try { localStorage.setItem("bigText", on ? "1" : "0"); } catch (e) {}
    });
    const items = [...util.querySelectorAll('.tk-list a')];
    // 글이 칸보다 길면(휴대폰): 1초 머문 뒤 왼쪽으로 천천히 밀려 들어가며 뒷글자까지 보여 주고, 다 보이면 잠시 쉬었다가 다음 알림으로
    items.forEach(a => { a.innerHTML = `<span class="tk-t">${a.innerHTML}</span>`; });
    const SPEED = 40;   // 1초에 밀리는 거리(px)
    const prep = a => {
      a.classList.remove('run', 'long');
      const over = a.firstChild.scrollWidth - a.clientWidth;
      if (over <= 2) return 4000;
      const dur = over / SPEED * 1000;
      a.classList.add('long');
      a.style.setProperty('--tk-shift', -over - 4 + 'px');
      a.style.setProperty('--tk-dur', dur + 'ms');
      setTimeout(() => { if (a.classList.contains('on')) a.classList.add('run'); }, 1000);
      return 1000 + dur + 1800;
    };
    let cur = 0;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const next = () => {
        items[cur].classList.remove('on', 'run');
        cur = (cur + 1) % items.length;
        items[cur].classList.add('on');
        setTimeout(next, prep(items[cur]));
      };
      const start = () => setTimeout(next, prep(items[cur]));
      if (document.fonts) document.fonts.ready.then(start); else start();
    }
  }

  // ── 상단 메뉴 ──
  if (top) {
    top.innerHTML = `
      <a class="hhome" href="../index.html" aria-label="처음 화면(인트로)으로" title="처음 화면으로">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h4.75v-5.5h3.5V20h4.75V9.5"/></svg>
      </a>
      <a class="logo" href="home.html" title="홈으로">
        <img class="logo-mark" src="../images/mark-symbol.png" alt=""><span class="logo-txt"><small class="logo-jong">대한불교조계종</small><span class="logo-nm"><em>본각산</em> <strong><img class="logo-name" src="../images/logo-name.png" alt="진성사"></strong></span></span>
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
      <a class="hcall" href="tel:055-000-0000">종무소 전화: 055-000-0000</a>
      <div class="mright">
        <a class="mcall" href="tel:055-000-0000" aria-label="전화상담: 종무소 055-000-0000"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.6 3.6a1 1 0 0 1-.25 1z"/></svg><span>전화상담</span></a>
        <button type="button" class="mbig" aria-pressed="false" title="글씨를 크게 봅니다"><b class="mbig-ga" aria-hidden="true">가</b><span>큰글씨</span></button>
      </div>
      <form class="hsearch" action="search.html" role="search">
        <input type="search" name="q" placeholder="검색어를 입력하세요" aria-label="사이트 검색어" autocomplete="off">
        <button type="submit" aria-label="검색"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20 20"/></svg></button>
      </form>
      <button class="burger" id="burger" aria-label="메뉴 열기" aria-expanded="false" aria-controls="mdrawer">
        <span></span><span></span><span></span><em class="b-lb" aria-hidden="true">메뉴</em>
      </button>
      <nav class="mnav" aria-label="주 메뉴 (가로 한 줄)">
        ${MENU.map(([href, name]) => `<a href="${href}"${href === here ? ' aria-current="page"' : ''}>${name}</a>`).join('')}
      </nav>
      <div class="mdrawer" id="mdrawer" aria-label="전체 메뉴">
        <form class="md-search" action="search.html" role="search">
          <input type="search" name="q" placeholder="검색어를 입력하세요" aria-label="사이트 검색어" autocomplete="off">
          <button type="submit" aria-label="검색"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20 20"/></svg></button>
        </form>
        ${MENU.map(([href, name, subs], i) => `
        <div class="md-g${href === here ? ' cur' : ''}">
          <button type="button" class="md-main" aria-expanded="false" aria-controls="md-s${i}"${href === here ? ' aria-current="page"' : ''}>${name}<i aria-hidden="true"></i></button>
          <div class="md-subs" id="md-s${i}" hidden>
            <a class="md-sub md-all" href="${href}">${name} 처음으로</a>
            ${subs.map(([id, label]) => `<a class="md-sub" href="${href}#${id}">${label}</a>`).join('')}
          </div>
        </div>`).join('')}
        <div class="md-g${here === 'my.html' ? ' cur' : ''}"><a class="md-main md-link" href="my.html"${here === 'my.html' ? ' aria-current="page"' : ''}>나의 동참 내역<i aria-hidden="true"></i></a></div>
      </div>`;

    const qNow = new URLSearchParams(location.search).get('q');
    if (here === 'search.html' && qNow) top.querySelector('.hsearch input').value = qNow;   // 검색 결과 화면에서는 검색어를 그대로 보여 줌
    // 휴대폰 머리글: 큰글씨 단추(맨 위 띠의 큰글씨와 같은 일), 알림 줄은 머리글 밑으로
    const mbig = top.querySelector('.mbig');
    const uBig = document.querySelector('.util .u-big');
    const syncBig = () => { const on = document.documentElement.classList.contains('big'); mbig.setAttribute('aria-pressed', on); mbig.title = on ? '원래 글씨 크기로 봅니다' : '글씨를 크게 봅니다';
      // 큰글씨가 켜져 있으면 단추를 '작은글씨'(작은 가)로, 꺼져 있으면 '큰글씨'(큰 가)로
      mbig.classList.toggle('is-small', on); mbig.querySelector('span').textContent = on ? '작은글씨' : '큰글씨'; };
    syncBig();
    mbig.addEventListener('click', () => { if (uBig) uBig.click(); syncBig(); });
    if (uBig) uBig.addEventListener('click', syncBig);
    const utilBar = document.querySelector('.util');
    const phone = matchMedia('(max-width: 47.5em)');
    const placeUtil = () => { if (utilBar) (phone.matches ? top.after(utilBar) : top.before(utilBar)); };
    placeUtil();
    phone.addEventListener('change', placeUtil);
    const burger = top.querySelector('#burger');
    const nav = top.querySelector('#nav');
    // ☰ 단추: 휴대폰·태블릿에서 전체 메뉴(큰 메뉴 굵게 · 그 아래 세부 메뉴)를 세로로 펼침
    const drawer = top.querySelector('#mdrawer');
    // 메뉴가 열리면 아래 화면을 살짝 어둡게 덮음 (누르면 메뉴 닫힘)
    const dim = document.createElement('div');
    dim.className = 'mdim';
    document.body.appendChild(dim);
    const setOpen = open => {
      drawer.classList.toggle('open', open);
      dim.classList.toggle('on', open);
      top.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', open);
      burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    };
    burger.addEventListener('click', () => setOpen(!drawer.classList.contains('open')));
    dim.addEventListener('click', () => setOpen(false));
    drawer.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
    // 큰 메뉴(대표 메뉴)만 보이고, 누르면 그 메뉴의 작은 메뉴가 아래로 펼쳐짐 (한 번에 하나만)
    const mdMains = [...drawer.querySelectorAll('button.md-main')];   // 나의 동참 내역(a.md-link)은 펼침 없이 바로 이동
    const openGroup = btn => {
      mdMains.forEach(b => {
        const on = b === btn && b.getAttribute('aria-expanded') !== 'true';
        b.setAttribute('aria-expanded', on);
        b.nextElementSibling.hidden = !on;
      });
    };
    mdMains.forEach(b => b.addEventListener('click', () => openGroup(b)));
    addEventListener('keydown', e => { if (e.key === 'Escape' && drawer.classList.contains('open')) { setOpen(false); burger.focus(); } });
    matchMedia('(min-width: 67.5625em)').addEventListener('change', e => { if (e.matches) setOpen(false); });
    // 가로 한 줄 메뉴: 지금 페이지 메뉴가 보이도록 옆으로 밀어 둠
    // 가로 한 줄 메뉴: 손가락은 기본으로 밀리고, 마우스로도 끌어서 좌우로 넘길 수 있게
    const mnav = top.querySelector('.mnav');
    let dragX = null, dragL = 0, moved = false;
    mnav.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; dragX = e.clientX; dragL = mnav.scrollLeft; moved = false; });
    addEventListener('pointermove', e => { if (dragX === null) return; const d = e.clientX - dragX; if (Math.abs(d) > 4) moved = true; mnav.scrollLeft = dragL - d; });
    addEventListener('pointerup', () => { dragX = null; });
    mnav.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } }, true);
    mnav.addEventListener('dragstart', e => e.preventDefault());
    const curM = top.querySelector('.mnav a[aria-current="page"]');
    if (curM) { const m = curM.parentElement; m.scrollLeft = curM.offsetLeft - (m.clientWidth - curM.offsetWidth) / 2; }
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
        list.push({ src, cap: (fc ? (fc.children.length ? [...fc.children].map(c => c.textContent.trim()).join(' ') : fc.textContent) : im.alt).trim() });   // 캡션 안 줄(small·b·span)은 띄어 붙임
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
    dlg.addEventListener('close', () => { document.documentElement.classList.remove('no-scroll'); ['left', 'top', 'right', 'bottom', 'transform', 'margin'].forEach(p => dlg.style.removeProperty(p)); });   // 닫으면 옮긴 자리 초기화 → 다음엔 다시 가운데
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); // 바깥 누르면 닫힘
    dlg.querySelectorAll('.dlg-close, a[href^="#"]').forEach(b => b.addEventListener('click', () => dlg.close()));
  });

  // ── 하단 정보 ──
  const foot = document.querySelector('footer.foot');
  if (foot) {
    foot.innerHTML = `
      <div class="wrap">
        <!-- 위: 왼쪽 로고, 가운데 사찰 안내 / 아래: 바로가기와 저작권 -->
        <div class="f-top">
          <a class="f-logo" href="home.html"><img src="../images/mark-cream.png" alt=""><span><small>대한불교조계종</small><b><em>본각산</em> <img class="f-name" src="../images/logo-name-cream.png" alt="진성사"></b></span></a>
          <div class="f-info">
            <p><b>대한불교조계종 진성사</b> <i>|</i> 주소 경상남도 본각산길 108</p>
            <p><span>전화 055-000-0000</span> <i>|</i> <span>팩스 055-000-0001</span> <i>|</i> <span>종무소 09:00–17:00</span> <i>|</i> <span>산문 개방 06:00–18:00</span></p>
          </div>
        </div>
        <div class="f-bot">
          <nav class="f-links" aria-label="하단 바로가기"><a href="privacy.html"><b>개인정보처리방침</b></a><a href="terms.html">이용약관</a><a href="about.html#way">오시는 길</a><a href="bulsa.html">불사 안내</a><a href="my.html">나의 동참 내역</a></nav>
          <span class="f-sns" hidden><!-- SNS 계정이 생기면 hidden 을 지우고 각 href="#" 에 주소를 넣으면 다시 보임 -->
            <a href="#" aria-label="유튜브"><svg viewBox="0 0 24 24"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3z"/></svg></a>
            <a href="#" aria-label="카카오톡 채널"><svg viewBox="0 0 24 24"><path d="M12 4C6.5 4 2 7.5 2 11.8c0 2.8 1.9 5.2 4.7 6.6l-1 3.6 4.1-2.7c.7.1 1.4.2 2.2.2 5.5 0 10-3.5 10-7.8S17.5 4 12 4z"/></svg></a>
            <a href="#" aria-label="인스타그램"><svg viewBox="0 0 24 24"><path d="M7.5 3h9A4.5 4.5 0 0 1 21 7.5v9a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 16.5v-9A4.5 4.5 0 0 1 7.5 3zm0 2A2.5 2.5 0 0 0 5 7.5v9A2.5 2.5 0 0 0 7.5 19h9a2.5 2.5 0 0 0 2.5-2.5v-9A2.5 2.5 0 0 0 16.5 5zM12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm4.6-3.4a1 1 0 1 1 0 2 1 1 0 0 1 0-2z"/></svg></a>
          </span>
          <p class="f-copy">Copyright © 2026 JINSEONGSA. All rights reserved. · 이 사이트는 가상으로 만든 시안입니다.</p>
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

  // ── 휴대폰 아래 고정 바로가기 (맨 위 띠의 바로가기가 숨는 화면에서만, css/theme.css .tbar) ──
  //    순서: 홈(내리면 '맨 위로') · 공지사항 · 기도 접수(가운데, 가장 많이 씀) · 불사 접수 · 나의 내역
  {
    const IC = {
      home: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 15.5 16 5l13 10.5" fill="none" stroke="#6B3E24" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M2.5 14.2C8 13 11.5 9.5 16 5c4.5 4.5 8 8 13.5 9.2" fill="#8E4A2C" stroke="#5A3018" stroke-width="1.4" stroke-linejoin="round"/><path d="M6.5 15h19v12.5h-19z" fill="#FBF3E2" stroke="#6B3E24" stroke-width="1.8" stroke-linejoin="round"/><path d="M13.2 27.5v-6.8h5.6v6.8" fill="#C9862F" stroke="#6B3E24" stroke-width="1.6" stroke-linejoin="round"/></svg>',
      up: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#3A2A20"/><path d="M16 23V10M10.5 15.5 16 10l5.5 5.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      notice: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 12.5h5.5l11-6v19l-11-6H5z" fill="#E8A33D" stroke="#8A5A1C" stroke-width="1.8" stroke-linejoin="round"/><path d="M5 12.5h5.5v7H5z" fill="#C8463A" stroke="#8A2E25" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 19.5l1.8 6.5h3.4l-1.6-6.5" fill="#FBF3E2" stroke="#8A5A1C" stroke-width="1.6" stroke-linejoin="round"/><path d="M25 12.5c1.4 1 1.4 6 0 7M27.5 10c2.6 2 2.6 10 0 12" fill="none" stroke="#C8463A" stroke-width="1.8" stroke-linecap="round"/></svg>',
      pray: '<svg viewBox="1 6 46 40" aria-hidden="true"><path d="M5 37.5c5 6.5 33 6.5 38 0-6 2.8-32 2.8-38 0z" fill="#9AAA5C" stroke="#5F6B33" stroke-width="1.6" stroke-linejoin="round"/><g fill="#F4A9B9" stroke="#C25570" stroke-width="1.6" stroke-linejoin="round"><path d="M24 38.5C12 40.5 2.5 36.5 1.8 27c9-3.2 19 .5 22.2 11.5z"/><path d="M24 38.5c12 2 21.5-2 22.2-11.5-9-3.2-19 .5-22.2 11.5z"/><path d="M24 38.5C12.5 38.5 6.5 30 8 16.5c10.5 1.5 16 10 16 22z"/><path d="M24 38.5c11.5 0 17.5-8.5 16-22-10.5 1.5-16 10-16 22z"/><path d="M24 11c10.5 5 12 19.5 0 27.5-12-8-10.5-22.5 0-27.5z" fill="#F7BFCB"/></g><path d="M24 39c-7 .3-12-3-13.5-9 6.5-1 11.8 2.5 13.5 9zM24 39c7 .3 12-3 13.5-9-6.5-1-11.8 2.5-13.5 9z" fill="#FBD3DC" stroke="#C25570" stroke-width="1.5" stroke-linejoin="round"/></svg>',
      bulsa: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 13.5C8 12.5 12 9 16 4c4 5 8 8.5 14 9.5" fill="#4E555D" stroke="#2A2E33" stroke-width="1.6" stroke-linejoin="round"/><path d="M3.5 13.8c4 .6 8 .3 12.5-1.6 4.5 1.9 8.5 2.2 12.5 1.6" fill="none" stroke="#9AA1A9" stroke-width="1.6" stroke-linecap="round"/><path d="M7 15h18v3H7z" fill="#B23A2E" stroke="#6E2219" stroke-width="1.4"/><path d="M8.5 18h15v9.5h-15z" fill="#FBF3E2" stroke="#6B3E24" stroke-width="1.6"/><path d="M8.5 18v9.5M23.5 18v9.5" stroke="#B23A2E" stroke-width="2.4"/><path d="M13.5 27.5v-5.5h5v5.5" fill="#C9862F" stroke="#6B3E24" stroke-width="1.4"/><path d="M4.5 27.5h23" stroke="#6B3E24" stroke-width="1.8" stroke-linecap="round"/></svg>',
      my: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="6" y="5" width="20" height="24" rx="2" fill="#B07A3E" stroke="#6B4520" stroke-width="1.6"/><rect x="8.5" y="8" width="15" height="18.5" rx="1" fill="#FFFDF7" stroke="#6B4520" stroke-width="1.2"/><rect x="12" y="3" width="8" height="4.5" rx="1.2" fill="#6B4520"/><path d="M11 13.5l1.6 1.6 2.8-3M11 19.5l1.6 1.6 2.8-3" fill="none" stroke="#2D7A4E" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M17.5 13.5h4M17.5 19.5h4" stroke="#8A7A6C" stroke-width="1.6" stroke-linecap="round"/></svg>',
    };
    const ITEMS = [
      ['home.html', 'home', '홈'],
      ['news.html#notice', 'notice', '공지사항'],
      ['pray.html#pray-online', 'pray', '기도 접수'],
      ['bulsa.html#apply', 'bulsa', '불사 접수'],
      ['my.html', 'my', '나의 내역'],
    ];
    const bar = document.createElement('nav');
    bar.className = 'tbar';
    bar.setAttribute('aria-label', '자주 쓰는 바로가기');
    bar.innerHTML = ITEMS.map(([href, ic, label]) =>
      `<a class="tb-${ic}" href="${href}"${href.split('#')[0] === here && ic !== 'home' ? ' aria-current="page"' : ''}><i>${IC[ic]}</i><span>${label}</span></a>`).join('');
    document.body.appendChild(bar);
    document.body.classList.add('has-tbar');
    // 1번 칸: 화면 맨 위에서는 '홈', 아래로 내리면 '맨 위로'
    const first = bar.querySelector('.tb-home');
    let upMode = null;
    const setFirst = () => {
      const up = window.scrollY > 400;
      if (up === upMode) return;
      upMode = up;
      first.querySelector('i').innerHTML = up ? IC.up : IC.home;
      first.querySelector('span').textContent = up ? '맨 위로' : '홈';
      first.classList.toggle('is-up', up);
    };
    window.addEventListener('scroll', setFirst, { passive: true });
    setFirst();
    first.addEventListener('click', e => {
      if (!upMode) return;
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    // 글을 적는 동안(휴대폰 키보드가 올라와 있을 때)은 바를 숨겨 입력 칸을 가리지 않게
    const typing = el => el && el.matches && el.matches('input:not([type=radio]):not([type=checkbox]), textarea, select');
    document.addEventListener('focusin', e => { if (typing(e.target)) bar.classList.add('typing'); });
    document.addEventListener('focusout', e => { if (typing(e.target)) bar.classList.remove('typing'); });
  }

  // ── 스크롤하면 구역 내용이 아래에서 부드럽게 떠오름 (theme.css의 .rv) ──
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const rvs = document.querySelectorAll('section.band > .wrap > *, section.hs > .wrap > *');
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
    const pop = e.target.closest('.popup, dialog.tp-dlg');   // 메인 팝업 + 산사 체험 프로그램 팝업창
    if (!pop || e.button !== 0 || e.target.closest('a, button, input, label, select, textarea')) return;
    if (e.target === pop && pop.tagName === 'DIALOG') { const b = pop.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) return; }   // 창 바깥(어두운 배경) 누름은 옮기기가 아니라 닫기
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
    // 끌고 난 뒤 손을 뗄 때 생기는 클릭이 '바깥 누르면 닫힘'으로 잘못 읽히지 않게 한 번 막음
    if (drag.pop.tagName === 'DIALOG') { const stop = ev => ev.stopPropagation(); addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, { capture: true }), 0); }
    drag = null;
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
})();

/* ── 사진 위 안의 메뉴(.pt-tabs, 산사 체험): 누른 버튼을 빨갛게, 현재 위치 줄 마지막 글자도 바꿈 ── */
document.querySelectorAll('.pt-tabs').forEach(bar => {
  const now = bar.parentElement.querySelector('.pt-crumb b');
  bar.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a) return;
    bar.querySelectorAll('a').forEach(x => x.classList.toggle('on', x === a));
    if (now) now.textContent = a.textContent;
  });
});

/* ── 둥근 소메뉴(.tn-tabs[data-spy], 기도·참여): 누르거나 스크롤로 보고 있는 구역의 버튼을 빨갛게, 현재 위치 줄 글자도 바꿈 ── */
document.querySelectorAll('.tn-tabs[data-spy]').forEach(bar => {
  const tabs = [...bar.querySelectorAll('a[href^="#"]')];
  const now = bar.closest('.tour-nav')?.querySelector('.tn-now');
  const set = a => {
    tabs.forEach(x => x.classList.toggle('on', x === a));
    if (now) now.textContent = a.textContent;
  };
  tabs.forEach(a => a.addEventListener('click', () => set(a)));
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    const a = tabs.find(x => x.getAttribute('href') === '#' + en.target.id);
    if (a) set(a);
  }), { rootMargin: '-45% 0px -50% 0px' });
  tabs.forEach(a => { const s = document.querySelector(a.getAttribute('href')); if (s) io.observe(s); });
});

/* ── 첫 화면 사진 여러 장(.eh-slides, 기도·참여): 6초마다 저절로 넘김, < > 단추·손가락 밀기로 넘김, 마우스를 올리면 잠시 멈춤 ── */
document.querySelectorAll('.eh-slides').forEach(box => {
  const slides = [...box.querySelectorAll('.eh-slide')];
  const dots = [...box.querySelectorAll('.eh-dots i')];
  if (slides.length < 2) return;
  let cur = 0, timer = null;
  const show = n => {
    cur = (n + slides.length) % slides.length;
    slides.forEach((s, i) => { s.classList.toggle('on', i === cur); s.setAttribute('aria-hidden', i === cur ? 'false' : 'true'); });
    dots.forEach((d, i) => d.classList.toggle('on', i === cur));
  };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const play = () => { clearInterval(timer); if (!still) timer = setInterval(() => show(cur + 1), 6000); };
  box.querySelector('.eh-nav.prev')?.addEventListener('click', () => { show(cur - 1); play(); });
  box.querySelector('.eh-nav.next')?.addEventListener('click', () => { show(cur + 1); play(); });
  box.addEventListener('mouseenter', () => clearInterval(timer));
  box.addEventListener('mouseleave', play);
  let x0 = null;
  box.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) { show(cur + (dx < 0 ? 1 : -1)); play(); }
  });
  show(0); play();
});
