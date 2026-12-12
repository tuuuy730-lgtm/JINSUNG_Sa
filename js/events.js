// 법회·행사 페이지: 달력(월간 · 목록 보기)과 안의 메뉴
// 일정 데이터는 js/schedule.js 에 있습니다 (음력 기도는 달마다 날짜가 자동으로 계산됨).
{
  const S = window.JinSchedule;
  const box = document.getElementById('dcal');
  const grid = document.getElementById('grid');
  const title = document.getElementById('mTitle');
  const list = document.getElementById('evList');
  const prev = document.getElementById('prevM');
  const next = document.getElementById('nextM');
  const pad = S.pad;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const WD = ['일', '월', '화', '수', '목', '금', '토'];

  const now = new Date();
  const todayKey = S.key(now);
  // 보여줄 달: 지난달부터 12달 뒤까지
  const MONTHS = [];
  for (let i = -1; i <= 12; i++) { const d = new Date(now.getFullYear(), now.getMonth() + i, 1); MONTHS.push([d.getFullYear(), d.getMonth()]); }
  let idx = 1;

  // 일정 하나를 [색 이름, 굵은 제목, 작은 줄] 로 바꿈
  // 일요 법회 = 붉은색, 음력 재일·정기 기도 = 청록색, 절기·큰 행사 = 주황색
  function chip(e) {
    const kind = e[3] === 'sunday' ? 'c-sun' : e[2] ? 'c-big' : 'c-lunar';
    const parts = e[1].split(' · ');
    let name = e[0], sub;
    if (name.includes(' · ')) { [name, sub] = name.split(' · '); }
    else if (kind === 'c-lunar') {
      const m = e[1].match(/(?:Lunar|음력)\s*([\d.]+)/);
      sub = m ? '음력 ' + m[1] : parts[0];
    } else sub = parts[0];
    return [kind, name, sub];
  }

  function draw() {
    const [y, m] = MONTHS[idx];
    title.textContent = `${y}년 ${m + 1}월`;
    prev.disabled = idx === 0;
    next.disabled = idx === MONTHS.length - 1;

    const first = new Date(y, m, 1).getDay();
    const days = new Date(y, m + 1, 0).getDate();
    let html = WD.map((d, i) => `<div class="wd${i === 0 ? ' sun' : i === 6 ? ' sat' : ''}">${d}</div>`).join('');
    for (let i = 0; i < first; i++) html += '<div class="day empty"></div>';
    const items = [];
    for (let d = 1; d <= days; d++) {
      const date = new Date(y, m, d);
      const w = date.getDay();
      const evs = S.on(date);
      const cls = (w === 0 ? ' sun' : w === 6 ? ' sat' : '') + (S.key(date) === todayKey ? ' today' : '');
      html += `<div class="day${cls}"><span class="n">${d}</span>${evs.map(e => {
        const [k, name, sub] = chip(e);
        return `<i class="${k}" title="${esc(e[0])} · ${esc(e[1])}"><b>${esc(name)}</b><small>${esc(sub)}</small></i>`;
      }).join('')}</div>`;
      evs.forEach(e => items.push([d, w, e]));
    }
    const rest = (7 - (first + days) % 7) % 7;
    for (let i = 0; i < rest; i++) html += '<div class="day empty"></div>';
    grid.innerHTML = html;

    list.innerHTML = items.map(([d, w, e]) => {
      const [k] = chip(e);
      return `<li class="${k}"><span class="d">${m + 1}.${pad(d)} <em>(${WD[w]})</em></span><span class="t"><b>${esc(e[0])}</b><small>${esc(e[1].replace(/^Lunar /, '음력 '))}</small></span></li>`;
    }).join('') || '<li class="none">등록된 일정이 없습니다.</li>';
  }

  prev.addEventListener('click', () => { if (idx > 0) { idx--; draw(); } });
  next.addEventListener('click', () => { if (idx < MONTHS.length - 1) { idx++; draw(); } });

  // 월간 / 목록 보기 바꾸기
  box.querySelectorAll('.dc-view button').forEach(b => b.addEventListener('click', () => {
    box.dataset.view = b.dataset.v;
    box.querySelectorAll('.dc-view button').forEach(x => {
      const on = x === b;
      x.classList.toggle('on', on);
      x.setAttribute('aria-pressed', on);
    });
  }));
  draw();
}

// 안의 메뉴: 화면에 보이는 구역의 버튼을 붉게, 현재 위치 줄의 마지막 이름도 함께 바꿈
(() => {
  const tabs = [...document.querySelectorAll('.tn-tabs a')];
  const now = document.getElementById('tnNow');
  const secs = tabs.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if (!secs.length) return;
  const set = id => tabs.forEach(a => {
    const on = a.getAttribute('href') === '#' + id;
    a.classList.toggle('on', on);
    if (on) { a.setAttribute('aria-current', 'true'); if (now) now.textContent = a.textContent; } else a.removeAttribute('aria-current');
  });
  const pick = () => {
    const y = innerHeight * .35;
    let cur = secs[0];
    secs.forEach(s => { if (s.getBoundingClientRect().top <= y) cur = s; });
    set(cur.id);
  };
  addEventListener('scroll', pick, { passive: true });
  pick();
})();
