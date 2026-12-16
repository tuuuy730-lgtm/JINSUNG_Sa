// 진성사 관리자 페이지 (pages/admin.html)
// 비밀번호는 이 코드 어디에도 없습니다. 적은 비밀번호를 요청마다 Supabase 함수(sql/04_admin.sql)에 함께 보내고,
// Supabase 안에서 맞는지 확인한 뒤에만 신청서를 보여 주거나 글을 고칩니다.
// 적은 비밀번호는 이 탭을 닫으면 사라지는 sessionStorage 에만 잠시 둡니다.
{
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY_STORE = 'jinseong-admin';
  let key = sessionStorage.getItem(KEY_STORE) || '';

  const KIND = { prayer: '기도', bulsa: '불사', stay: '템플스테이' };
  const CAT = { notice: '공지', event: '행사', news: '사찰 소식' };
  const STATUS = ['접수', '확인', '완료', '취소'];
  const day = iso => { const d = new Date(iso); return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`; };
  const time = iso => { const d = new Date(iso); return `${day(iso)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const isNew = iso => Date.now() - new Date(iso) < 2 * 864e5;   // 이틀 안에 들어온 신청

  // 알림
  const toastEl = $('toast');
  let toastT;
  const toast = (msg, bad) => {
    toastEl.textContent = msg; toastEl.classList.toggle('bad', !!bad); toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2600);
  };

  // Supabase 함수 부르기. 비밀번호가 틀리면(ok:false) 비밀번호 화면으로 돌아감
  class Locked extends Error {}
  const rpc = async (fn, args = {}) => {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_key: key, ...args }),
    });
    const text = await res.text();
    if (!res.ok) {
      if (/locked|잠겼/.test(text)) throw new Locked('비밀번호를 여러 번 틀려 잠겼습니다. 15분 뒤 다시 해 주세요.');
      if (res.status === 404) throw new Error('Supabase 에 관리자 설정(sql/04_admin.sql)이 아직 없습니다.');
      throw new Error(`요청 실패 (${res.status}) ${text}`);
    }
    const data = JSON.parse(text);
    if (!data.ok && data.ok !== undefined && fn !== 'jinseong_admin_login') { logout('비밀번호가 바뀌었거나 맞지 않습니다. 다시 들어와 주세요.'); throw new Locked('logout'); }
    return data;
  };
  const fail = err => {
    if (err instanceof Locked && err.message === 'logout') return;
    console.warn('[진성사 관리자]', err);
    toast(err instanceof Locked ? err.message : '저장하지 못했습니다. 인터넷 연결을 확인하고 다시 해 주세요.', true);
  };

  // ── 1. 비밀번호 화면 ──
  const lockForm = $('lock-form');
  const lockErr = lockForm.querySelector('.ad-err');
  const lockBtn = lockForm.querySelector('button');
  const showApp = on => { $('lock').hidden = on; $('app').hidden = !on; };
  const logout = msg => {
    key = ''; sessionStorage.removeItem(KEY_STORE);
    showApp(false); lockForm.reset(); lockErr.textContent = msg || '';
    lockForm.key.focus();
  };
  const login = async () => {
    lockBtn.disabled = true; lockBtn.textContent = '확인 중…';
    try {
      const r = await rpc('jinseong_admin_login');
      if (!r.ok) { logout('비밀번호가 맞지 않습니다.'); return; }
      sessionStorage.setItem(KEY_STORE, key);
      showApp(true); lockErr.textContent = '';
      loadRequests(); loadPosts();
    } catch (err) {
      key = ''; sessionStorage.removeItem(KEY_STORE); showApp(false);
      lockErr.textContent = err instanceof Locked ? err.message : (err.message.includes('sql/04') ? err.message : '지금은 확인하지 못했습니다. 잠시 뒤 다시 해 주세요.');
      console.warn('[진성사 관리자]', err);
    } finally { lockBtn.disabled = false; lockBtn.textContent = '들어가기'; }
  };
  lockForm.addEventListener('submit', e => {
    e.preventDefault();
    key = lockForm.key.value;
    if (key.length < 8) { lockErr.textContent = '비밀번호는 8자 이상입니다.'; return; }
    login();
  });
  $('logout').addEventListener('click', () => logout());
  if (key) login();

  // ── 메뉴 탭 ──
  const tabs = [...document.querySelectorAll('.ad-tabs [role="tab"]')];
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(b => { b.setAttribute('aria-selected', b === t); $('tab-' + b.dataset.tab).hidden = b !== t; });
    scrollTo(0, 0);
  }));

  // ── 2. 신청서 관리 ──
  let reqs = [], fKind = '', fStatus = '', fQ = '', openId = null;
  const rowsEl = $('reqRows');

  const drawSum = () => {
    const pool = reqs.filter(r => !fKind || r.kind === fKind);
    const n = s => pool.filter(r => !s || r.status === s).length;
    $('sum').innerHTML = ['', ...STATUS].map(s =>
      `<button type="button" class="s-${s || 'all'}" data-s="${s}" aria-pressed="${fStatus === s}"><small>${s || '전체'}</small><b>${n(s)}</b></button>`).join('');
    const nNew = reqs.filter(r => r.status === '접수').length;
    $('newCount').hidden = !nNew; $('newCount').textContent = nNew;
  };

  const shown = () => {
    const q = fQ.replace(/\s/g, '').toLowerCase(), qd = fQ.replace(/[^0-9]/g, '');
    return reqs.filter(r => (!fKind || r.kind === fKind) && (!fStatus || r.status === fStatus) && (!q ||
      r.name.replace(/\s/g, '').toLowerCase().includes(q) || r.req_no.toLowerCase().includes(q) ||
      (qd.length >= 3 && r.phone.replace(/[^0-9]/g, '').includes(qd))));
  };

  const drawReqs = () => {
    drawSum();
    const list = shown();
    $('reqEmpty').hidden = !!list.length;
    rowsEl.innerHTML = list.map(r => {
      const open = r.id === openId;
      const opts = STATUS.map(s => `<option${s === r.status ? ' selected' : ''}>${s}</option>`).join('');
      const items = [['접수 시각', time(r.created_at)], ['사는 곳', r.area || '-'], ...Object.entries(r.detail || {})]
        .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v).replace(/\n/g, '<br>')}</dd></div>`).join('');
      return `
        <tr class="r-main${open ? ' is-open' : ''}" data-id="${r.id}">
          <td class="c-date">${day(r.created_at)}</td>
          <td class="c-kind"><span class="k-${r.kind}">${KIND[r.kind] || r.kind}</span></td>
          <td class="c-name"><b>${esc(r.name)}</b>${isNew(r.created_at) && r.status === '접수' ? '<em>새 신청</em>' : ''}</td>
          <td class="c-tel"><a href="tel:${esc(r.phone.replace(/[^0-9]/g, ''))}">${esc(r.phone)}</a></td>
          <td class="c-no">${esc(r.req_no)}</td>
          <td class="c-st"><select class="ad-st v-${esc(r.status)}" aria-label="${esc(r.name)} 신청 상태">${opts}</select></td>
          <td class="c-more"><button type="button" class="ad-open" aria-expanded="${open}" aria-label="자세히"><i class="ad-arrow"></i></button></td>
        </tr>
        ${open ? `<tr class="r-detail"><td colspan="7"><div class="ad-detail">
          <dl>${items}</dl>
          <label class="ad-memo"><span>종무소 메모</span><small>신도님께는 보이지 않습니다.</small>
            <textarea rows="4" maxlength="1000">${esc(r.staff_memo || '')}</textarea>
            <button type="button" class="ad-btn ad-save-memo">메모 저장</button></label>
        </div></td></tr>` : ''}`;
    }).join('');
  };

  const loadRequests = async () => {
    rowsEl.innerHTML = '<tr><td colspan="7" class="ad-empty">불러오는 중…</td></tr>';
    try { const r = await rpc('jinseong_admin_requests'); reqs = r.rows || []; drawReqs(); }
    catch (err) { fail(err); rowsEl.innerHTML = ''; }
  };

  const save = async (r, status, memo) => {
    const res = await rpc('jinseong_admin_update_request', { p_id: r.id, p_status: status, p_memo: memo });
    if (!res.ok) throw new Error('없는 신청서');
    r.status = status; r.staff_memo = memo.trim() || null;
  };

  $('sum').addEventListener('click', e => {
    const b = e.target.closest('button[data-s]'); if (!b) return;
    fStatus = b.dataset.s; drawReqs();
  });
  $('kindSeg').addEventListener('click', e => {
    const b = e.target.closest('button[data-k]'); if (!b) return;
    fKind = b.dataset.k;
    $('kindSeg').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    drawReqs();
  });
  const sInput = $('reqSearch').querySelector('input');
  $('reqSearch').addEventListener('submit', e => { e.preventDefault(); fQ = sInput.value.trim(); drawReqs(); });
  sInput.addEventListener('input', () => { if (!sInput.value.trim() && fQ) { fQ = ''; drawReqs(); } });
  $('reload').addEventListener('click', loadRequests);

  // 줄을 누르면 자세히 펼치기 (상태 고르기·전화 걸기는 제외)
  rowsEl.addEventListener('click', e => {
    const tr = e.target.closest('tr.r-main');
    if (!tr || e.target.closest('select, a')) return;
    const id = +tr.dataset.id;
    openId = openId === id ? null : id; drawReqs();
  });
  // 상태 바꾸기: 고르자마자 저장
  rowsEl.addEventListener('change', async e => {
    const sel = e.target.closest('select.ad-st'); if (!sel) return;
    const r = reqs.find(x => x.id === +sel.closest('tr').dataset.id);
    const before = r.status;
    sel.disabled = true;
    try { await save(r, sel.value, r.staff_memo || ''); toast(`${r.name} 님 신청을 ‘${sel.value}’(으)로 바꿨습니다.`); }
    catch (err) { r.status = before; fail(err); }
    drawReqs();
  });
  // 메모 저장
  rowsEl.addEventListener('click', async e => {
    const b = e.target.closest('.ad-save-memo'); if (!b) return;
    const r = reqs.find(x => x.id === openId);
    b.disabled = true; b.textContent = '저장 중…';
    try { await save(r, r.status, b.previousElementSibling.value); toast('메모를 저장했습니다.'); }
    catch (err) { fail(err); }
    b.disabled = false; b.textContent = '메모 저장';
  });

  // 엑셀로 받기 (지금 보이는 목록, 한글이 깨지지 않게 BOM 포함 CSV)
  $('csv').addEventListener('click', () => {
    const list = shown();
    if (!list.length) { toast('받을 신청서가 없습니다.', true); return; }
    const keys = [...new Set(list.flatMap(r => Object.keys(r.detail || {})))];
    const head = ['접수 시각', '종류', '접수 번호', '신청인', '연락처', '사는 곳', '상태', ...keys, '종무소 메모'];
    const cell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [head, ...list.map(r => [time(r.created_at), KIND[r.kind] || r.kind, r.req_no, r.name, r.phone, r.area, r.status,
      ...keys.map(k => (r.detail || {})[k]), r.staff_memo])].map(row => row.map(cell).join(','));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = `진성사_신청서_${day(new Date()).replace(/\./g, '')}.csv`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  // ── 3. 소식 글 관리 ──
  let posts = [], editId = null;
  const postForm = $('postForm'), postErr = postForm.querySelector('.ad-err'), postList = $('postList');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  const loadPosts = async () => {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/jinseong_posts?select=*&order=post_date.desc,id.desc`, { headers: { apikey: SUPABASE_KEY } });
      if (!res.ok) throw new Error('소식 글 ' + res.status);
      posts = await res.json(); drawPosts();
    } catch (err) { fail(err); }
  };
  const drawPosts = () => {
    const sorted = [...posts].sort((a, b) => b.pinned - a.pinned);
    postList.innerHTML = sorted.map(p => `
      <li data-id="${p.id}">
        <span class="p-cat p-${p.cat}">${CAT[p.cat]}</span>
        <span class="p-ttl">${p.pinned ? '<em>고정</em>' : ''}${esc(p.title)}</span>
        <time>${p.post_date.replace(/-/g, '.')}</time>
        <span class="p-act"><button type="button" class="p-edit">고치기</button><button type="button" class="p-del">지우기</button></span>
      </li>`).join('') || '<li class="p-empty">아직 글이 없습니다. ‘새 글 쓰기’를 눌러 첫 글을 올려 보세요.</li>';
  };
  const openEditor = p => {
    editId = p ? p.id : null;
    $('editorTitle').textContent = p ? '글 고치기' : '새 글 쓰기';
    postForm.cat.value = p ? p.cat : 'notice';
    postForm.date.value = p ? p.post_date : today();
    postForm.title.value = p ? p.title : '';
    postForm.body.value = p ? (p.body || []).join('\n\n') : '';
    postForm.pinned.checked = p ? p.pinned : false;
    postForm.querySelector('[type="submit"]').textContent = p ? '고친 내용 저장' : '올리기';
    postErr.textContent = '';
    postForm.hidden = false;
    postForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
    postForm.title.focus({ preventScroll: true });
  };
  $('newPost').addEventListener('click', () => openEditor(null));
  $('cancelPost').addEventListener('click', () => { postForm.hidden = true; });
  postList.addEventListener('click', async e => {
    const li = e.target.closest('li[data-id]'); if (!li) return;
    const p = posts.find(x => x.id === +li.dataset.id);
    if (e.target.closest('.p-edit')) openEditor(p);
    if (e.target.closest('.p-del')) {
      if (!confirm(`‘${p.title}’ 글을 지울까요?\n지운 글은 되살릴 수 없습니다.`)) return;
      try { await rpc('jinseong_admin_delete_post', { p_id: p.id }); posts = posts.filter(x => x !== p); drawPosts(); toast('글을 지웠습니다.'); if (editId === p.id) postForm.hidden = true; }
      catch (err) { fail(err); }
    }
  });
  postForm.addEventListener('submit', async e => {
    e.preventDefault();
    const title = postForm.title.value.trim();
    const body = postForm.body.value.replace(/\r/g, '').split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);
    if (!title) { postErr.textContent = '제목을 적어 주세요.'; postForm.title.focus(); return; }
    if (!body.length) { postErr.textContent = '본문을 적어 주세요.'; postForm.body.focus(); return; }
    if (!postForm.date.value) { postErr.textContent = '날짜를 골라 주세요.'; return; }
    const btn = postForm.querySelector('[type="submit"]');
    btn.disabled = true;
    try {
      await rpc('jinseong_admin_save_post', { p_id: editId, p_cat: postForm.cat.value, p_title: title, p_date: postForm.date.value, p_body: body, p_pinned: postForm.pinned.checked });
      toast(editId ? '고친 내용을 저장했습니다.' : '새 글을 올렸습니다.');
      postForm.hidden = true;
      await loadPosts();
    } catch (err) { fail(err); }
    btn.disabled = false;
  });

  // ── 4. 비밀번호 바꾸기 ──
  const passForm = $('passForm'), passErr = passForm.querySelector('.ad-err');
  passForm.addEventListener('submit', async e => {
    e.preventDefault();
    const p1 = passForm.p1.value, p2 = passForm.p2.value;
    if (p1.length < 8) { passErr.textContent = '새 비밀번호는 8자 이상으로 해 주세요.'; return; }
    if (p1 !== p2) { passErr.textContent = '두 칸의 비밀번호가 다릅니다.'; return; }
    passErr.textContent = '';
    try {
      const r = await rpc('jinseong_admin_change_pass', { p_new: p1 });
      if (!r.changed) { passErr.textContent = '바꾸지 못했습니다.'; return; }
      key = p1; sessionStorage.setItem(KEY_STORE, key); passForm.reset();
      toast('비밀번호를 바꿨습니다. 다음부터 새 비밀번호로 들어오세요.');
    } catch (err) { fail(err); }
  });
}
