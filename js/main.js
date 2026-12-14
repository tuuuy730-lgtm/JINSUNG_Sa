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

  // ── 알림 팝업: '오늘 하루 보지 않기'를 고르면 24시간 동안 안 보임 ──
  const pop = document.getElementById('popup');
  if (pop) {
    const KEY = 'jinseongsa-popup-hide-until';
    let until = 0;
    try { until = Number(localStorage.getItem(KEY)) || 0; } catch (e) {}
    // data-until="2026-12-22" : 팝업에 적힌 행사 날짜. 그날이 지나면(다음 날 0시부터) 팝업을 더 이상 띄우지 않음
    const endDay = pop.dataset.until ? new Date(pop.dataset.until + "T23:59:59") : null;
    const over = endDay && Date.now() > endDay.getTime();
    if (!over && Date.now() > until) pop.hidden = false;
    document.getElementById('popClose').addEventListener('click', () => {
      if (document.getElementById('popToday').checked) {
        try { localStorage.setItem(KEY, Date.now() + 24 * 60 * 60 * 1000); } catch (e) {}
      }
      pop.hidden = true;
    });
    // 팝업 자리 계산
    //  · 넓은 PC 화면(--pop-top): 큰 사진의 위아래 가운데
    //  · 모바일·작은 화면(--pop-top-s): 큰 사진 아래 끝에 조금 걸치게, 오른쪽에 (화면 밖으로 나가면 화면 안으로 올림)
    const slider = document.querySelector('.slider');
    const centerPop = () => {
      if (!slider || pop.hidden) return;
      const s = slider.getBoundingClientRect(), y = window.scrollY, h = pop.offsetHeight;
      pop.style.setProperty('--pop-top', Math.max(s.top + y + (s.height - h) / 2, 0) + 'px');
      const hdr = document.querySelector('header')?.getBoundingClientRect().bottom || 0;
      // 휴대폰 아래 고정바(.tbar)가 보이면 그 위로 띄움 (닫기 줄이 가려지지 않게)
      const tb = document.querySelector('.tbar');
      const tbH = tb && getComputedStyle(tb).display !== 'none' ? tb.offsetHeight : 0;
      const low = Math.min(s.bottom + y - 32, window.innerHeight - h - 16 - tbH);
      pop.style.setProperty('--pop-top-s', Math.max(low, hdr + 8, 8) + 'px');
    };
    centerPop();
    addEventListener('load', centerPop);
    addEventListener('resize', centerPop);
  }
}

// ── 진성사 소식 탭 (공지사항 · 사찰 소식 · 행사 소식): 누르면 목록과 '더보기' 단추가 바뀜, 좌우 화살표 키로도 이동 ──
{
  const bar = document.querySelector('.nt-bar');
  if (bar) {
    const tabs = [...bar.querySelectorAll('[role="tab"]')];
    const more = document.getElementById('nt-more');
    const pick = t => {
      tabs.forEach(b => {
        const on = b === t;
        b.setAttribute('aria-selected', on);
        b.tabIndex = on ? 0 : -1;
        document.getElementById(b.getAttribute('aria-controls')).hidden = !on;
      });
      more.href = t.dataset.more;
      more.textContent = t.dataset.label;
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(t));
      t.addEventListener('keydown', e => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
        pick(n); n.focus();
      });
    });
  }
}

// ── 사계 사진 줄: 화살표를 누르면 사진 한 장 너비만큼 옆으로 ──
{
  const row = document.getElementById('ssRow');
  if (row) {
    const step = () => (row.firstElementChild.getBoundingClientRect().width + parseFloat(getComputedStyle(row).columnGap || 0));
    document.querySelector('.ss-prev').addEventListener('click', () => row.scrollBy({ left: -step(), behavior: 'smooth' }));
    document.querySelector('.ss-next').addEventListener('click', () => row.scrollBy({ left: step(), behavior: 'smooth' }));
  }
}

// 홈 '주요 법회 및 사찰 일정': 오늘부터 다가오는 일정 5개를 자동으로 보여줌 (음력 기도 날짜는 js/schedule.js 가 계산)
{
  const box = document.querySelector('.mcal');
  const S = window.JinSchedule;
  if (box && S && S.lunar(new Date())) {
    const now = new Date();
    const WD = ['일', '월', '화', '수', '목', '금', '토'];
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const items = [];
    // 7줄: 이번 달에 바로 지난 일정 1개(맨 위) + 이번 달 남은 큰 행사(동지·제야의 종 등)는 꼭 넣고, 나머지는 가까운 기도부터 채움
    const MAX = 7, all = [], past = [];
    const today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    for (let i = -31; i < 70; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      S.on(d).filter(e => e[3] !== 'sunday').forEach(e => (d < today0 ? past : all).push([d, e]));
    }
    const last = past.filter(([d]) => d.getMonth() === now.getMonth()).slice(-1);
    const must = all.filter(([d, e]) => e[2] && d.getMonth() === now.getMonth()).slice(0, MAX - last.length);
    const rest = all.filter(x => !must.includes(x)).slice(0, MAX - last.length - must.length);
    items.push(...last, ...[...must, ...rest].sort((a, b) => a[0] - b[0]));
    const head = box.querySelector('.mcal-head span');
    if (head) head.textContent = `${now.getFullYear()}년 ${now.getMonth() + 1}월`;
    box.setAttribute('aria-label', `${now.getMonth() + 1}월 법회·행사`);
    let c = 0;
    box.querySelector('ul').innerHTML = items.map(([d, e]) => {
      const cls = 'c' + (c++ % 4 + 1);   // 날짜 색: 노랑 → 청록 → 분홍 → 초록 순서로 되풀이
      const hl = e[0].includes("팥죽") ? " hl" : "";   // 동지 팥죽 나눔 줄만 팥죽색 글씨로 강조
      return `<li class="${cls}${hl}" title="${esc(e[1])}"><b>${d.getMonth() + 1}월 ${S.pad(d.getDate())}일 (${WD[d.getDay()]})</b><span>${esc(e[0])}</span></li>`;
    }).join('');
  }
}

// ── 메뉴가 세 줄 단추(☰)로 바뀌는 화면(모바일·태블릿): 분홍 '기도 및 불사 접수' 아이콘은
//    기도 신청서 · 불사 신청서를 나란히 고르는 쪽(apply.html)으로 바로 감. PC는 원래대로 기도 안내로 감.
{
  const q3 = document.querySelector('a.q3');
  if (q3) {
    const pcHref = q3.getAttribute('href');
    const mq = matchMedia('(max-width: 67.5em)');
    const set = () => q3.setAttribute('href', mq.matches ? 'apply.html' : pcHref);
    set();
    mq.addEventListener('change', set);
  }
}
