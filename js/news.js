// 사찰 소식 게시판: 분류 버튼 · 검색 · 쪽 번호 · 제목을 누르면 내용 펼침
// 글은 관리자 페이지(pages/admin.html)에서 쓰고 고칩니다. (불러오기: js/posts.js)
{
  const POSTS = window.JS_POSTS || [];   // 글 목록은 js/posts.js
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
  document.addEventListener('jsposts', draw);   // 관리자 글(Supabase)을 불러오면 다시 그림
}
