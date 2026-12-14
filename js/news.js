// 사찰 소식 게시판: 분류 버튼 · 검색 · 쪽 번호 · 제목을 누르면 내용 펼침
// 글을 더하거나 고치려면 아래 POSTS 목록만 바꾸면 됩니다. (맨 위가 최신 글)
//   [분류('notice' 공지 | 'event' 행사 | 'news' 사찰 소식), 제목, 날짜, 본문 문단들, 맨 위 고정(true면 📌)]
{
  const POSTS = [
    ['news', '천일기도 100일 회향 법회를 봉행했습니다', '2026.12.14', [
      '9월에 입재한 천일기도가 12월 14일로 100일째를 맞아 대웅전에서 회향 법회를 올렸습니다. 함께 정진해 주신 모든 분께 감사드립니다.',
      '천일기도는 계속 이어지며, 중간에 동참하시는 분도 종무소에서 접수하실 수 있습니다.']],
    ['event', '지장재일 기도 안내 (12월 26일)', '2026.12.12', [
      '음력 18일 지장재일을 맞아 12월 26일(토) 오전 10시 대웅전에서 지장 기도를 올립니다. 먼저 가신 가족과 인연 있는 영가의 왕생극락을 함께 발원합니다.',
      '위패 접수는 12월 24일까지 종무소에서 받습니다.']],
    ['notice', '2027년 신년 해맞이 및 발원 기도 안내', '2026.12.12', [
      '2027년 1월 1일 새벽 6시 30분, 대웅전 앞마당에서 새해 첫 해를 맞으며 발원 기도를 올립니다. 기도를 마친 뒤에는 떡국 공양을 함께 나눕니다.',
      '새해 발원문은 12월 31일까지 종무소에서 받습니다. 새벽 산길이 어둡고 미끄러우니 손전등과 등산화를 꼭 챙겨 주세요.']],
    ['event', '2026 제야의 종 타종 안내', '2026.12.08', [
      '12월 31일 밤 11시 30분부터 범종각에서 제야의 종을 108번 울립니다. 타종에 참여하실 분은 당일 오후 9시까지 종무소에서 번호표를 받아 주세요.',
      '밤 산길이 어두우니 손전등을 꼭 챙기시고, 주차장에서 일주문까지 봉사자들이 길을 안내합니다.']],
    ['notice', '동지 팥죽 나눔 봉사자를 모십니다', '2026.12.05', [
      '12월 22일 동지를 맞아 팥죽을 쑤어 방문객과 아랫마을에 나눕니다. 전날(21일) 오후 팥 씻기와 새알심 빚기, 당일 배식을 함께해 주실 봉사자 20분을 모십니다.',
      '신청: 종무소 방문 또는 전화 (12월 18일까지)'], true],
    ['notice', '겨울철 산길 결빙 구간 안전 안내', '2026.12.01', [
      '계곡길 중간 다리 앞 약 200m 구간이 아침저녁으로 얼 수 있습니다. 미끄럼 방지 매트를 깔아 두었지만, 아이젠이나 등산화를 신고 오시기를 권합니다.',
      '눈이 많이 온 날은 안전을 위해 산문 개방 시간을 늦출 수 있습니다.']],
    ['news', '진성사 겨울 어린이·청소년 템플스테이 참가자 모집', '2026.11.26', [
      '겨울방학을 맞아 초등학생과 중·고등학생을 위한 1박 2일 템플스테이를 엽니다. 예불과 발우공양, 연등 만들기, 숲길 명상을 함께합니다.',
      '일정: 2027년 1월 9일(토) ~ 10일(일) · 모집 인원 30명 (선착순) · 자세한 내용은 <a href="stay.html#program">산사 체험</a>에서 볼 수 있습니다.']],
    ['news', '대웅전 단청 보수 불사를 회향했습니다', '2026.11.20', [
      '지난 5월부터 이어진 대웅전 단청 보수 불사를 무사히 마쳤습니다. 빛이 바랜 처마 아래 단청을 전통 안료로 다시 칠해, 1664년 중창 당시의 색을 되살렸습니다.',
      '불사에 정성을 보태 주신 모든 분께 감사드립니다.']],
    ['event', '김장 나눔 행사를 원만히 회향했습니다', '2026.11.14', [
      '신도 60여 분이 함께 배추 800포기를 담가, 아랫마을 어르신 120가구에 나누었습니다. 추운 날씨에도 함께해 주신 모든 분께 감사드립니다.']],
    ['news', '본각산 산불 예방 및 겨울철 화재 안전 점검 실시', '2026.11.08', [
      '겨울철 산불 조심 기간을 맞아 소방서와 함께 전각의 소화 설비와 전기 시설을 점검했습니다.',
      '산에서는 흡연과 불 피우기가 금지되어 있습니다. 촛불과 향은 법당 안 정해진 자리에서만 켜 주세요.']],
    ['news', '3D 가상 사찰 서비스를 준비하고 있습니다', '2026.11.02', [
      '산에 오르기 어려운 분들도 진성사를 만날 수 있도록 휴대폰으로 걸어 다니는 3D 가상 사찰을 준비하고 있습니다. 일주문에서 대웅전까지 걷고, 소원 연등을 달 수 있게 만들 예정입니다.']],
    ['event', '본각산 산사 음악회에 함께해 주셔서 감사합니다', '2026.10.19', [
      '단풍이 물든 앞마당에서 열린 제5회 산사 음악회에 300여 분이 함께해 주셨습니다. 가야금 병창과 첼로 연주가 본각산의 가을밤을 채웠습니다.']],
    ['notice', '2027년도 템플스테이 상반기 예약 일정 안내', '2026.10.05', [
      '2027년 1월부터 6월까지의 템플스테이 예약을 11월 1일부터 받습니다. 겨울(1~2월)에는 체험형 프로그램을 주말에만 운영합니다.',
      '자세한 내용은 <a href="stay.html">산사 체험</a> 페이지를 확인해 주세요.']],
    ['notice', '매월 초하루·보름 정기 법회 안내 및 동참 안내', '2026.09.25', [
      '매월 음력 초하루(1일)와 보름(15일) 오전 10시, 대웅전에서 정기 법회를 올립니다. 처음 오신 분도 누구나 함께하실 수 있습니다.',
      '달마다 바뀌는 날짜는 <a href="events.html#month">법회·행사 › 이달의 일정</a>에서 확인해 주세요.']],
    ['notice', '종무소 운영 시간 변경 안내', '2026.09.01', [
      '9월부터 종무소 운영 시간이 오전 9시부터 오후 5시까지로 바뀝니다. 점심시간(12시~1시)에는 기도 접수가 어렵습니다.']],
  ];
  const NAME = { notice: '공지', event: '행사', news: '사찰 소식' };
  const PER = 12;          // 한 쪽에 보이는 글 수
  const NEW_DAYS = 3;      // 올린 지 며칠 안 된 글에 N 표시

  const list = document.getElementById('posts');
  const pager = document.getElementById('pager');
  const btns = [...document.querySelectorAll('.nb-filters button')];
  const form = document.getElementById('nbSearch');
  const input = form.querySelector('input');
  const strip = s => s.replace(/<[^>]+>/g, '');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const isNew = d => { const [y, m, dd] = d.split('.').map(Number); return (today - new Date(y, m - 1, dd)) / 864e5 <= NEW_DAYS; };
  const pin = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l-1 6 3 3v2H7v-2l3-3z"/><path d="M12 14v7"/></svg>';

  let cat = 'all', page = 1, q = '';

  function draw() {
    const found = POSTS
      .filter(p => cat === 'all' || p[0] === cat)
      .filter(p => !q || (p[1] + ' ' + strip(p[3].join(' '))).toLowerCase().includes(q))
      .sort((a, b) => (b[4] ? 1 : 0) - (a[4] ? 1 : 0));   // 고정 글은 맨 위
    const pages = Math.max(1, Math.ceil(found.length / PER));
    page = Math.min(page, pages);
    const show = found.slice((page - 1) * PER, page * PER);

    list.innerHTML = show.map(([c, t, d, body, top]) => `
      <li class="c-${c}${top ? ' pinned' : ''}"><details>
        <summary><span class="nb-tag">${top ? pin : ''}${NAME[c]}</span><span class="ttl">${esc(t)}${isNew(d) ? '<i class="nb-new" aria-label="새 글">N</i>' : ''}</span><time datetime="${d.replace(/\./g, '-')}">${d}</time><span class="nb-arrow" aria-hidden="true"></span></summary>
        <div class="body">${body.map(p => `<p>${p}</p>`).join('')}</div>
      </details></li>`).join('') || `<li class="nb-empty">${q ? '‘' + esc(q) + '’에 맞는 글이 없습니다.' : '등록된 글이 없습니다.'}</li>`;

    // 쪽 번호: ‹ 1 2 … ›
    const btn = (n, label, dis, cur) => `<button type="button" data-p="${n}"${dis ? ' disabled' : ''}${cur ? ' aria-current="page" class="on"' : ''}${label ? ` aria-label="${label}"` : ''}>`;
    pager.innerHTML =
      btn(page - 1, '이전 쪽', page === 1) + '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button>' +
      Array.from({ length: pages }, (_, i) => btn(i + 1, '', false, i + 1 === page) + (i + 1) + '</button>').join('') +
      btn(page + 1, '다음 쪽', page === pages) + '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>';
  }

  // 맨 위 소메뉴(둥근 버튼)와 현재 위치 글자도 고른 분류에 맞춰 바꿈
  const tabs = [...document.querySelectorAll('.tn-tabs a')];
  const tnNow = document.getElementById('tnNow');
  const syncTabs = c => {
    tabs.forEach(a => a.classList.toggle('on', a.dataset.f === c));
    const on = tabs.find(a => a.dataset.f === c);
    if (on && tnNow) tnNow.textContent = on.textContent;
  };
  tabs.forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    history.replaceState(null, '', '#' + a.dataset.f);
    setCat(a.dataset.f);
    document.getElementById('list').scrollIntoView({ behavior: 'smooth' });
  }));

  const setCat = c => {
    cat = c; page = 1;
    btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.f === c));
    syncTabs(c);
    draw();
  };
  btns.forEach(b => b.addEventListener('click', () => setCat(b.dataset.f)));
  form.addEventListener('submit', e => { e.preventDefault(); q = input.value.trim().toLowerCase(); page = 1; draw(); });
  input.addEventListener('input', () => { if (!input.value.trim() && q) { q = ''; page = 1; draw(); } });
  pager.addEventListener('click', e => {
    const b = e.target.closest('button[data-p]');
    if (!b || b.disabled) return;
    page = +b.dataset.p; draw();
    document.getElementById('list').scrollIntoView({ behavior: 'smooth' });
  });

  // 위 메뉴에서 news.html#notice 처럼 들어오면 그 분류를 골라서 보여 줌 (#all = 전체)
  const pick = () => {
    const c = location.hash.slice(1);
    if (!btns.some(b => b.dataset.f === c)) return false;
    setCat(c);
    document.getElementById('list').scrollIntoView();
    return true;
  };
  if (!pick()) draw();
  // 맨 위 '주요 공지' 상자를 누르면: 전체 목록에서 고정(📌) 글을 펼쳐서 보여 줌
  const hpin = document.querySelector('.nh-pin');
  if (hpin) hpin.addEventListener('click', e => {
    e.preventDefault();
    q = ''; input.value = '';
    setCat('all');
    const d = list.querySelector('li.pinned details');
    if (d) { d.open = true; d.closest('li').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  });
  addEventListener('hashchange', pick);
}
