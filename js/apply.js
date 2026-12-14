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
      <div class="bd-head"><h3><i class="bd-ok" aria-hidden="true"></i>${esc(o.title)}</h3><p>${esc(o.thanks).split(/(?<=\.)\s+/).map(s => `<span class="bd-s">${s}</span>`).join(" ")}</p></div>
      <div class="bd-card">
        <div class="bd-no"><span class="bd-pill">접수 완료</span><small>접수 번호</small><b>${esc(o.no)}</b></div>
        <dl class="bd-list">${rows}</dl>
        <ul class="bd-next">${after}</ul>
        <p class="bd-my">신청인 이름과 연락처만 넣으면 <a href="my.html?no=${encodeURIComponent(o.no)}">나의 동참 내역</a>에서 언제든 확인하실 수 있습니다.</p>
        <div class="bd-btns"><button type="button" class="bd-again">${esc(o.again)}</button><a class="bd-home" href="../index.html">홈으로 이동</a></div>
      </div>`;
    try { localStorage.setItem('jsLastNo', o.no); } catch (e) {}   // 나의 동참 내역 화면에서 번호를 미리 채워 줌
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

  // ── 날짜 고르기 달력: 칸을 누르면 아래에 달력이 열리고, 날짜를 누르면 "2026-12-19 (토)"로 들어감 ──
  //    글자로 직접 적는 방법은 없음(칸은 읽기 전용). 오늘보다 앞 날짜는 누를 수 없음.
  function makeCalendar(input) {
    const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
    const pad = n => String(n).padStart(2, '0');
    const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    input.type = 'text';
    input.readOnly = true;
    input.inputMode = 'none';
    input.autocomplete = 'off';
    input.placeholder = '날짜를 골라 주세요';
    input.classList.add('dp-in');
    input.setAttribute('aria-haspopup', 'dialog');
    input.setAttribute('aria-expanded', 'false');

    const box = input.closest('.bf-field') || input.parentElement;
    box.classList.add('dp-wrap');
    const cal = document.createElement('div');
    cal.className = 'dp-cal';
    cal.setAttribute('role', 'dialog');
    cal.setAttribute('aria-label', '날짜 고르기');
    cal.hidden = true;
    box.appendChild(cal);

    let view = new Date();   // 지금 보고 있는 달
    const draw = () => {
      const y = view.getFullYear(), m = view.getMonth();
      const min = input.min, picked = input.value.slice(0, 10), today = ymd(new Date());
      const first = new Date(y, m, 1).getDay(), last = new Date(y, m + 1, 0).getDate();
      const noPrev = ymd(new Date(y, m, 0)) < min;   // 지난달은 모두 지난 날짜
      let cells = '';
      for (let i = 0; i < first; i++) cells += '<span></span>';
      for (let d = 1; d <= last; d++) {
        const v = `${y}-${pad(m + 1)}-${pad(d)}`, wd = (first + d - 1) % 7;
        const cls = [v === picked && 'on', v === today && 'today', wd === 0 && 'sun', wd === 6 && 'sat'].filter(Boolean).join(' ');
        cells += `<button type="button" data-v="${v}"${cls ? ` class="${cls}"` : ''}${v < min ? ' disabled' : ''} aria-label="${m + 1}월 ${d}일 ${DAYS[wd]}요일"${v === picked ? ' aria-pressed="true"' : ''}>${d}</button>`;
      }
      cal.innerHTML = `<div class="dp-top"><button type="button" class="dp-nav" data-go="-1" aria-label="이전 달"${noPrev ? ' disabled' : ''}>‹</button><strong>${y}년 ${m + 1}월</strong><button type="button" class="dp-nav" data-go="1" aria-label="다음 달">›</button></div>`
        + `<div class="dp-wk">${DAYS.map(d => `<span>${d}</span>`).join('')}</div><div class="dp-days">${cells}</div>`;
    };
    const open = byKey => {
      const p = input.value.slice(0, 10);
      view = p ? new Date(p + 'T00:00') : new Date();
      view.setDate(1);
      draw();
      cal.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      if (byKey) (cal.querySelector('.dp-days .on') || cal.querySelector('.dp-days .today:not([disabled])') || cal.querySelector('.dp-days button:not([disabled])'))?.focus();
    };
    const close = back => {
      if (cal.hidden) return;
      cal.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      if (back) input.focus();
    };
    input.addEventListener('click', e => { e.preventDefault(); cal.hidden ? open() : close(); });
    input.addEventListener('keydown', e => { if (['Enter', ' ', 'ArrowDown'].includes(e.key)) { e.preventDefault(); open(true); } });
    // 라벨을 눌러도 달력이 열리지 않고 칸에만 커서가 가도록, 달력 안 누름은 라벨로 안 넘김
    cal.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.go) { view.setMonth(view.getMonth() + Number(b.dataset.go)); draw(); cal.querySelector(`[data-go="${b.dataset.go}"]`)?.focus(); return; }
      const d = new Date(b.dataset.v + 'T00:00');
      input.value = `${b.dataset.v} (${DAYS[d.getDay()]})`;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      close(true);
    });
    cal.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); close(true); return; }
      const b = e.target.closest('.dp-days button');
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (!b || !step) return;
      e.preventDefault();
      const d = new Date(b.dataset.v + 'T00:00'); d.setDate(d.getDate() + step);
      const v = ymd(d);
      if (v < input.min) return;
      if (d.getMonth() !== view.getMonth()) { view = new Date(d.getFullYear(), d.getMonth(), 1); draw(); }
      cal.querySelector(`[data-v="${v}"]`)?.focus();
    });
    document.addEventListener('pointerdown', e => { if (!box.contains(e.target)) close(); });
    cal.addEventListener('focusout', e => { if (!box.contains(e.relatedTarget) && e.relatedTarget) close(); });
  }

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
      makeCalendar(dateInput);   // 휴대폰 기본 달력(날짜 직접 적는 연필 칸 있음) 대신 사이트 달력
    }

    // 휴대폰에서는 짧은 예시 글(data-ph-m)로 바꿔 보여 줌 (칸이 좁아 뒷글자가 잘리지 않게)
    const phone = matchMedia('(max-width: 47.5em)');
    const phEls = [...form.querySelectorAll('[data-ph-m]')];
    phEls.forEach(el => { el.dataset.phPc = el.placeholder; });
    const syncPh = () => phEls.forEach(el => { el.placeholder = phone.matches ? el.dataset.phM : el.dataset.phPc; });
    if (phEls.length) { syncPh(); phone.addEventListener('change', syncPh); }

    // 특정 프로그램을 골랐을 때만 나타나는 칸 (예: 당일 체험 → 체험 고르기). 보일 때만 꼭 적어야 함
    const extras = [...form.querySelectorAll('[data-show-kind]')];
    const syncExtras = () => {
      const k = form.querySelector('input[name="kind"]:checked');
      extras.forEach(box => {
        const on = !!k && k.value === box.dataset.showKind;
        box.hidden = !on;
        box.querySelectorAll('select, input').forEach(el => { el.required = on; if (!on) el.value = ''; });
      });
    };
    if (extras.length) {
      form.querySelectorAll('input[name="kind"]').forEach(r => r.addEventListener('change', syncExtras));
      form.addEventListener('reset', () => setTimeout(syncExtras));
      syncExtras();
    }

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const f = form.elements;
      let msg = '';
      for (const el of form.querySelectorAll('[required]')) {
        if (!el.value.trim()) { msg = `${josa(el.dataset.label || "필수 칸")} ${el.tagName === 'SELECT' ? '골라' : '적어'} 주세요.`; el.focus(); break; }
      }
      if (!msg && !telOk(f.tel.value)) { msg = '연락처를 바르게 적어 주세요. 예) 010-1234-5678'; f.tel.focus(); }
      if (!msg && dateInput && dateInput.value && dateInput.value.slice(0, 10) < dateInput.min) { msg = '오늘 이후 날짜를 골라 주세요.'; dateInput.focus(); }
      if (!msg && f.agree && !f.agree.checked) { msg = '개인정보 수집·이용에 동의해 주세요.'; f.agree.focus(); }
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
