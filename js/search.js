// 진성사 사이트 검색 (pages/search.html)
// 주소의 ?q=검색어 를 읽어, 모든 페이지를 불러와 구역(section)마다 글을 살펴보고 검색어가 들어 있는 구역을 보여 준다.
// 검색어가 여러 낱말이면 모든 낱말이 들어 있는 구역만 보여 준다.
// 컴퓨터에서 파일을 바로 열어(file://) 페이지를 불러올 수 없을 때는 메뉴 이름에서만 찾는다.
{
  const MENU = window.JS_MENU || [];
  // 메뉴에 속한 페이지를 한 번씩만 (한 메뉴에 여러 페이지가 묶여 있음)
  const PAGES = [['home.html', '홈']];
  MENU.forEach(([, name, , pages]) => pages.forEach(p => { if (!PAGES.some(([h]) => h === p)) PAGES.push([p, name]); }));
  const q = (new URLSearchParams(location.search).get('q') || '').trim();
  const input = document.getElementById('sr-q');
  const count = document.getElementById('sr-count');
  const list = document.getElementById('sr-list');
  input.value = q;

  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = text => { const t = text.toLowerCase(); return terms.every(w => t.includes(w)); };

  // 검색어가 처음 나오는 곳 앞뒤로 글을 잘라, 검색어에 형광 표시
  const snippet = text => {
    const low = text.toLowerCase();
    const found = terms.map(w => low.indexOf(w)).filter(i => i >= 0);
    const at = found.length ? Math.min(...found) : 0;   // 검색어가 제목에만 있으면 본문 첫머리부터
    const from = Math.max(0, at - 50), to = Math.min(text.length, at + 110);
    let s = esc(text.slice(from, to));
    // 검색어 안의 특수 문자(. * ? 등)는 글자 그대로 찾도록 \ 를 붙임
    terms.forEach(w => { s = s.replace(new RegExp(esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), m => `<mark>${m}</mark>`); });
    return (from > 0 ? '… ' : '') + s + (to < text.length ? ' …' : '');
  };

  const show = (results, note) => {
    count.innerHTML = `'<b>${esc(q)}</b>' 검색 결과 <b>${results.length}</b>건${note ? ' · ' + note : ''}`;
    list.innerHTML = results.length
      ? results.map(r => `<li><a href="${r.href}"><small>${esc(r.page)}</small><b>${esc(r.title)}</b>${r.text ? `<p>${snippet(r.text)}</p>` : ''}</a></li>`).join('')
      : '<li class="sr-empty">찾는 내용이 없습니다. 다른 낱말로 검색해 보세요.</li>';
  };

  // 메뉴 이름에서만 찾기 (페이지를 불러올 수 없을 때)
  const menuOnly = () => {
    const out = [];
    MENU.forEach(([href, name, subs]) => {
      if (hit(name)) out.push({ href, page: name, title: name, text: '' });
      subs.forEach(([link, label]) => { if (hit(label)) out.push({ href: link, page: name, title: label, text: '' }); });
    });
    return out;
  };

  if (!terms.length) {
    count.textContent = '찾고 싶은 낱말을 입력해 주세요. 예: 템플스테이, 연등, 예불 시간';
    input.focus();
  } else {
    count.textContent = '찾는 중입니다…';
    Promise.all(PAGES.map(([href, name]) =>
      fetch(href).then(r => { if (!r.ok) throw 0; return r.text(); }).then(html => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const out = [];
        // 글 조각(제목·문단·목록 칸)마다 띄어 붙여, 서로 다른 칸의 글이 붙어 보이지 않게
        const plain = el => {
          const parts = [], walk = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          while (walk.nextNode()) if (!walk.currentNode.parentElement.closest('script, style')) parts.push(walk.currentNode.nodeValue);
          return parts.join(' ').replace(/\s+/g, ' ').trim();
        };
        doc.querySelectorAll('main section, body > section, body > div.phero').forEach(sec => {
          const text = plain(sec);
          const head = sec.querySelector('h1, h2, h3');
          const title = head ? head.textContent.replace(/\s+/g, ' ').trim() : name;
          if (text && hit(title + ' ' + text)) out.push({ href: sec.id ? `${href}#${sec.id}` : href, page: name, title, text });
        });
        return out;
      })
    )).then(all => {
      // 제목에 검색어가 들어 있는 구역을 먼저 보여 줌
      const res = all.flat();
      res.sort((a, b) => hit(b.title) - hit(a.title));
      show(res);
    })
      .catch(() => show(menuOnly(), '컴퓨터에서 파일을 바로 열면 메뉴 이름에서만 찾습니다 (Live Server나 홈페이지 주소에서는 본문 전체를 찾음)'));
  }
}
