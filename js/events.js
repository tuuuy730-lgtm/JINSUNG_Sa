// 법회·행사 페이지: 달력과 일정 목록
// 일정 데이터는 js/schedule.js 에 있습니다 (음력 기도는 달마다 날짜가 자동으로 계산됨).
{
  const S = window.JinSchedule;
  const grid = document.getElementById('grid');
  const title = document.getElementById('mTitle');
  const list = document.getElementById('evList');
  const prev = document.getElementById('prevM');
  const next = document.getElementById('nextM');
  const pad = S.pad;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const now = new Date();
  const todayKey = S.key(now);
  // 보여줄 달: 지난달부터 12달 뒤까지
  const MONTHS = [];
  for (let i = -1; i <= 12; i++) { const d = new Date(now.getFullYear(), now.getMonth() + i, 1); MONTHS.push([d.getFullYear(), d.getMonth()]); }
  let idx = 1;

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
      const date = new Date(y, m, d);
      const key = S.key(date);
      const evs = S.on(date);
      html += `<div class="day${date.getDay() === 0 ? ' sun' : ''}${key === todayKey ? ' today' : ''}"><span class="n">${d}</span>${
        evs.map(e => `<i class="${e[2] ? 'big' : ''}" title="${esc(e[0])} · ${esc(e[1])}"><b>${esc(e[0])}</b><small>${esc(e[1].split(" · ")[0])}</small></i>`).join('')}</div>`;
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
