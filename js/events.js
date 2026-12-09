// 법회·행사 페이지: 달력과 일정 목록
// 일정 추가하는 법: EVENTS에 '연-월-일': [['행사 이름', '시간·장소', 큰 행사면 true]] 형식으로 한 줄 추가
{
  const EVENTS = {
    '2026-12-02': [['관음재일 기도', '오전 10시 · 관음전']],
    '2026-12-06': [['일요 가족법회', '오전 11시 · 대웅전']],
    '2026-12-09': [['초하루 법회', '오전 10시 · 대웅전']],
    '2026-12-13': [['일요 가족법회', '오전 11시 · 대웅전']],
    '2026-12-16': [['약사재일 기도', '오전 10시 · 대웅전']],
    '2026-12-20': [['일요 가족법회', '오전 11시 · 대웅전']],
    '2026-12-22': [['동지 기도·팥죽 나눔', '종일 · 앞마당', true]],
    '2026-12-23': [['보름 법회', '오전 10시 · 대웅전']],
    '2026-12-26': [['지장재일 기도', '오전 10시 · 대웅전']],
    '2026-12-27': [['일요 가족법회', '오전 11시 · 대웅전']],
    '2026-12-31': [['제야의 종 타종', '밤 11시 30분 · 범종각', true]],
    '2027-01-01': [['신년 해맞이 기도', '오전 7시 · 산신각', true], ['관음재일 기도', '오전 10시 · 관음전']],
    '2027-01-03': [['일요 가족법회', '오전 11시 · 대웅전']],
    '2027-01-10': [['일요 가족법회', '오전 11시 · 대웅전']],
    '2027-01-16': [['겨울 템플스테이', '1박 2일 · 요사채']],
    '2027-01-17': [['일요 가족법회', '오전 11시 · 대웅전']],
    '2027-01-24': [['일요 가족법회', '오전 11시 · 대웅전']],
    '2027-01-31': [['일요 가족법회', '오전 11시 · 대웅전']],
  };
  const MONTHS = [[2026, 11], [2027, 0]]; // 보여줄 달 (월은 0부터: 11 = 12월)

  const grid = document.getElementById('grid');
  const title = document.getElementById('mTitle');
  const list = document.getElementById('evList');
  const prev = document.getElementById('prevM');
  const next = document.getElementById('nextM');
  const pad = n => String(n).padStart(2, '0');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const now = new Date();
  const todayKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  let idx = Math.max(0, MONTHS.findIndex(([y, m]) => y === now.getFullYear() && m === now.getMonth()));

  function draw() {
    const [y, m] = MONTHS[idx];
    title.textContent = `${y}년 ${m + 1}월`;
    prev.disabled = idx === 0;
    next.disabled = idx === MONTHS.length - 1;

    const first = new Date(y, m, 1).getDay();
    const days = new Date(y, m + 1, 0).getDate();
    let html = ['일', '월', '화', '수', '목', '금', '토'].map(d => `<div class="wd">${d}</div>`).join('');
    for (let i = 0; i < first; i++) html += '<div class="day empty"></div>';
    const items = [];
    for (let d = 1; d <= days; d++) {
      const key = `${y}-${pad(m + 1)}-${pad(d)}`;
      const evs = EVENTS[key] || [];
      const sun = new Date(y, m, d).getDay() === 0;
      html += `<div class="day${sun ? ' sun' : ''}${key === todayKey ? ' today' : ''}"><span class="n">${d}</span>${
        evs.map(e => `<i class="${e[2] ? 'big' : ''}" title="${esc(e[0])} · ${esc(e[1])}"><b>${esc(e[0])}</b><small>${esc(e[1])}</small></i>`).join('')}</div>`;
      evs.forEach(e => items.push([`${m + 1}.${pad(d)}`, e]));
    }
    grid.innerHTML = html;
    list.innerHTML = items.map(([d, e]) =>
      `<li><span class="d">${d}</span><span>${e[2] ? '<b>' + esc(e[0]) + '</b>' : esc(e[0])}<small>${esc(e[1])}</small></span></li>`
    ).join('') || '<li>등록된 일정이 없습니다.</li>';
  }

  prev.addEventListener('click', () => { if (idx > 0) { idx--; draw(); } });
  next.addEventListener('click', () => { if (idx < MONTHS.length - 1) { idx++; draw(); } });
  draw();
}
