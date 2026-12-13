// 신청서 공통 (불사 접수 · 기도 접수 · 템플스테이 신청)
// 신청 내용을 Supabase 의 jinseong_requests 표에 한 줄로 저장한다. (js/supabase-config.js 를 먼저 불러와야 함)
// 홈페이지에서는 "넣기"만 할 수 있고, 들어온 신청은 Supabase 대시보드에서 종무소 담당자만 볼 수 있다.
{
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // 접수 번호: 앞글자-날짜-네 자리 (예: PR-261213-4821)
  const makeNo = prefix => {
    const d = new Date();
    const p = n => String(n).padStart(2, '0');
    return `${prefix}-${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${Math.floor(Math.random() * 9000) + 1000}`;
  };

  // Supabase 에 한 줄 넣기. 실패하면 오류를 던짐 (화면에서 안내 문구를 보여 줌)
  const send = async row => {
    if (typeof SUPABASE_URL !== 'string' || typeof SUPABASE_KEY !== 'string') throw new Error('Supabase 설정 없음');
    const res = await fetch(`${SUPABASE_URL}/rest/v1/jinseong_requests`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(row),
    });
    if (!res.ok) throw new Error(`저장 실패 (${res.status}) ${await res.text().catch(() => '')}`);
  };

  const FAIL = '신청서를 보내지 못했습니다. 잠시 뒤 다시 눌러 주시거나, 종무소(055-000-0000)로 전화해 주세요.';
  const telOk = v => { const n = v.replace(/[^0-9]/g, ''); return n.length >= 9 && n.length <= 11; };
  // 받침이 있으면 "을", 없으면 "를" (예: 이름을, 날짜를)
  const josa = w => { const c = w.charCodeAt(w.length - 1); return w + ((c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28) ? "을" : "를"); };

  // 접수 완료 화면 (세 신청서가 함께 씀)
  // o = { title, thanks, no, rows: [[이름, 값], …], after: [안내 줄, …], again: 단추 글자, onAgain: 다시 쓰기 }
  const showDone = (form, done, o) => {
    const head = form.previousElementSibling;   // 신청서 위 제목 (있으면 완료 화면 동안 숨김)
    const hasHead = head && head.classList.contains('bf-head');
    const rows = o.rows.map(([k, v], i) =>
      `<div><dt>${esc(k)}${i ? '' : '<i class="bd-mark" aria-hidden="true"></i>'}</dt><dd>${esc(v).replace(/\n/g, '<br>')}</dd></div>`).join('');
    const after = [...o.after, '궁금한 점은 종무소(055-000-0000)로 연락해 주세요.'].map(s => `<li>${esc(s).replace("(055-000-0000)로", "<span class=\"nw\">(055-000-0000)로</span>")}</li>`).join('');
    done.innerHTML = `
      <div class="bd-head"><h3><i class="bd-ok" aria-hidden="true"></i>${esc(o.title)}</h3><p>${esc(o.thanks)}</p></div>
      <div class="bd-card">
        <div class="bd-no"><span class="bd-pill">접수 완료</span><small>접수 번호</small><b>${esc(o.no)}</b></div>
        <dl class="bd-list">${rows}</dl>
        <ul class="bd-next">${after}</ul>
        <div class="bd-btns"><button type="button" class="bd-again">${esc(o.again)}</button><a class="bd-home" href="../index.html">홈으로 이동</a></div>
      </div>`;
    form.hidden = true;
    if (hasHead) head.hidden = true;
    done.hidden = false;
    done.focus();
    done.scrollIntoView({ block: 'start' });
    done.querySelector('.bd-again').addEventListener('click', () => {
      done.hidden = true; form.hidden = false;
      if (hasHead) head.hidden = false;
      o.onAgain();
    });
  };

  window.JS_APPLY = { esc, makeNo, send, FAIL, telOk, showDone };

  // ── 기도 접수 · 템플스테이 신청서: <form data-apply="prayer|stay" data-no="PR|TS"> ──
  // 칸마다 data-label 이 확인 화면과 저장 내용의 이름이 됨. 신청인 이름(name) · 연락처(tel) · 사는 곳(area)은 따로 저장.
  document.querySelectorAll('form[data-apply]').forEach(form => {
    const error = form.querySelector('.bf-error');
    const done = form.nextElementSibling;
    const btn = form.querySelector('[type="submit"]');
    const btnText = btn.innerHTML;
    const dateInput = form.querySelector('input[type="date"]');
    if (dateInput) {   // 오늘보다 앞 날짜는 고를 수 없게
      const t = new Date(); t.setMinutes(t.getMinutes() - t.getTimezoneOffset());
      dateInput.min = t.toISOString().slice(0, 10);
    }

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const f = form.elements;
      let msg = '';
      for (const el of form.querySelectorAll('[required]')) {
        if (!el.value.trim()) { msg = `${josa(el.dataset.label || "필수 칸")} 적어 주세요.`; el.focus(); break; }
      }
      if (!msg && !telOk(f.tel.value)) { msg = '연락처를 바르게 적어 주세요. 예) 010-1234-5678'; f.tel.focus(); }
      if (!msg && dateInput && dateInput.value && dateInput.value < dateInput.min) { msg = '오늘 이후 날짜를 골라 주세요.'; dateInput.focus(); }
      error.textContent = msg;
      if (msg) return;

      // 저장할 내용 모으기 (고른 단추 · 적은 칸, 비어 있는 칸은 뺌)
      const detail = {};
      const kind = form.querySelector('input[name="kind"]:checked');
      if (kind) detail[form.querySelector('.bf-kind legend').textContent.replace('*', '').trim()] = kind.value;
      form.querySelectorAll('[data-label]').forEach(el => {
        if (['name', 'tel', 'area'].includes(el.name)) return;
        const v = el.value.trim();
        if (v) detail[el.dataset.label] = v + (el.dataset.unit || '');
      });
      const no = makeNo(form.dataset.no);
      const row = { kind: form.dataset.apply, req_no: no, name: f.name.value.trim(), phone: f.tel.value.trim(), area: f.area ? f.area.value.trim() || null : null, detail };

      // 자동 입력 로봇 막기: 사람 눈에 안 보이는 칸이 채워져 있으면 보낸 척만 함
      const bot = f.website && f.website.value;
      btn.disabled = true; btn.textContent = '보내는 중…';
      try {
        if (!bot) await send(row);
      } catch (err) {
        console.warn('[진성사]', err);
        error.textContent = FAIL;
        btn.disabled = false; btn.innerHTML = btnText;
        return;
      }
      btn.disabled = false; btn.innerHTML = btnText;

      showDone(form, done, {
        title: form.dataset.title || '접수가 완료되었습니다',
        thanks: form.dataset.thanks || '',
        no,
        rows: [...Object.entries(detail), ['신청인', `${row.name} · ${row.phone}`], ...(row.area ? [['사는 곳', row.area]] : [])],
        after: (form.dataset.after || '종무소에서 1~2일 안에 확인 전화를 드립니다.').split('|'),
        again: form.dataset.again || '추가로 접수하기',
        onAgain: () => { form.reset(); error.textContent = ''; form.querySelector('input, textarea').focus(); },
      });
    });
  });
}
