// 나의 동참 내역 (pages/my.html)
// 접수 번호 + 연락처를 Supabase 의 jinseong_lookup 함수(sql/02_lookup_requests.sql)에 보내서,
// 둘이 맞으면 같은 연락처로 접수한 내역을 받아 카드로 보여 준다. 표를 직접 읽지는 않는다.
{
  const form = document.getElementById('my-form');
  const out = document.getElementById('my-result');
  const error = form.querySelector('.my-error');
  const btn = form.querySelector('.my-btn');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const KIND = { prayer: ['기도', 'k-pray'], bulsa: ['불사', 'k-bulsa'], stay: ['템플스테이', 'k-stay'] };
  const STATUS = {
    '접수': ['접수됨', '종무소에서 곧 확인 전화를 드립니다.'],
    '확인': ['확인 완료', '종무소에서 접수를 확인했습니다.'],
    '완료': ['완료', '잘 마무리되었습니다. 함께해 주셔서 감사합니다.'],
    '취소': ['취소', '취소된 접수입니다.'],
  };
  const day = iso => { const d = new Date(iso); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`; };

  // 접수를 마친 화면에서 넘어오면 번호를 미리 채움 (my.html?no=PR-…), 아니면 이 기기에서 마지막으로 접수한 번호
  const fromUrl = new URLSearchParams(location.search).get('no');
  let last = '';
  try { last = localStorage.getItem('jsLastNo') || ''; } catch (e) {}
  form.no.value = (fromUrl || last).toUpperCase();

  const lookup = async (no, tel) => {
    if (typeof SUPABASE_URL !== 'string' || typeof SUPABASE_KEY !== 'string') throw new Error('Supabase 설정 없음');
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/jinseong_lookup`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_no: no, p_phone: tel }),
    });
    if (!res.ok) throw new Error(`조회 실패 (${res.status}) ${await res.text().catch(() => '')}`);
    return res.json();
  };

  const draw = (rows, no) => {
    const cards = rows.map(r => {
      const [kname, kcls] = KIND[r.kind] || ['신청', ''];
      const [sname, snote] = STATUS[r.status] || [r.status, ''];
      const items = Object.entries(r.detail || {}).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v).replace(/\n/g, '<br>')}</dd></div>`).join('');
      const mine = r.req_no.toUpperCase() === no;
      return `
        <article class="my-card ${kcls}${mine ? ' is-now' : ''}">
          <header class="mc-head">
            <span class="mc-kind">${kname}</span>
            <span class="mc-st st-${esc(r.status)}">${esc(sname)}</span>
          </header>
          <p class="mc-no"><small>접수 번호</small><b>${esc(r.req_no)}</b></p>
          <dl class="mc-list">
            <div><dt>접수일</dt><dd>${day(r.created_at)}</dd></div>
            <div><dt>신청인</dt><dd>${esc(r.name)}</dd></div>
            ${items}
          </dl>
          ${snote ? `<p class="mc-note">${snote}</p>` : ''}
        </article>`;
    }).join('');
    out.innerHTML = `<h2 class="my-count">접수 내역 <b>${rows.length}</b>건</h2><div class="my-cards">${cards}</div>`;
    out.hidden = false;
    out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const no = form.no.value.trim().toUpperCase();
    const tel = form.tel.value.trim();
    const digits = tel.replace(/[^0-9]/g, '');
    let msg = '';
    if (!no) { msg = '접수 번호를 적어 주세요.'; form.no.focus(); }
    else if (digits.length < 9 || digits.length > 11) { msg = '연락처를 바르게 적어 주세요. 예) 010-1234-5678'; form.tel.focus(); }
    error.textContent = msg;
    if (msg) return;

    btn.disabled = true; btn.textContent = '찾는 중…';
    try {
      const rows = await lookup(no, tel);
      if (!rows.length) {
        out.hidden = true;
        error.textContent = '맞는 접수 내역이 없습니다. 접수 번호와 연락처를 다시 확인해 주세요.';
      } else {
        try { localStorage.setItem('jsLastNo', no); } catch (e2) {}
        draw(rows, no);
      }
    } catch (err) {
      console.warn('[진성사]', err);
      error.textContent = '지금은 내역을 불러오지 못했습니다. 잠시 뒤 다시 눌러 주시거나, 종무소(055-000-0000)로 전화해 주세요.';
    }
    btn.disabled = false; btn.textContent = '내역 보기';
  });
}
