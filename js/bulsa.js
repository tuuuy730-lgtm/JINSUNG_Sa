// 진성사 불사 접수 (pages/bulsa.html)
// 불사 종류를 고르고 수량·동참자·연락처를 적으면 합계를 계산하고, 접수 내용을 확인 화면으로 보여 준다.
// 접수 내용은 js/apply.js 로 Supabase 의 jinseong_requests 표에 저장된다. (표 만들기: sql/01_create_requests.sql)
{
  // 불사 목록: 새 불사를 더하려면 여기에 한 줄 더하면 접수 칸에도 자동으로 나타남
  // [값, 이름, 단위, 단위당 동참금, 발원 칸 이름]
  const KINDS = [
    ['giwa',    '기와불사',   '장',   20000,  '기와에 적을 발원'],
    ['gwaneum', '금동관음불', '구좌', 100000, '복장 발원문에 올릴 발원'],
  ];
  const won = n => n.toLocaleString('ko-KR') + '원';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const form = document.getElementById('bulsa-form');
  const kindsBox = document.getElementById('bf-kinds');
  const qty = document.getElementById('bf-qty');
  const unit = document.getElementById('bf-unit');
  const sum = document.getElementById('bf-sum');
  const qtyLabel = document.getElementById('bf-qty-label');
  const wishLabel = document.getElementById('bf-wish-label');
  const error = document.getElementById('bf-error');
  const done = document.getElementById('bf-done');

  // 불사 카드 왼쪽 그림 (선으로 그린 기와지붕 전각 · 앉은 불상)
  const ICONS = {
    giwa: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13 7h14"/><path d="M13 7c-1 5-5 8-10 8.5 2 1 4 1.5 6 1.2h22c2 .3 4-.2 6-1.2-5-.5-9-3.5-10-8.5"/><path d="M15 8.5l-1 6M20 8v7M25 8.5l1 6"/><path d="M7 20h26"/><path d="M9 16.7V34M31 16.7V34"/><path d="M15 34V24h10v10M20 24v10"/><path d="M5 34h30"/></svg>',
    gwaneum: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="4.5" r="1.6"/><path d="M16 11c0-3 1.8-5 4-5s4 2 4 5-1.8 5-4 5-4-2-4-5z"/><path d="M18 16v1.5M22 16v1.5"/><path d="M18 17.5c-4 .5-6 3-6.5 7l-.5 4M22 17.5c4 .5 6 3 6.5 7l.5 4"/><path d="M15.5 27c2.5 1.5 6.5 1.5 9 0"/><path d="M7 33c1-3.5 6-5 13-5s12 1.5 13 5c-1 2.5-6 3.5-13 3.5S8 35.5 7 33z"/><path d="M12 32.5c4 1.5 12 1.5 16 0"/></svg>',
  };

  // 불사 고르는 칸 (라디오 단추를 카드 모양으로: 그림 · 이름 · 단위당 금액 · 고르면 오른쪽 위 체크)
  kindsBox.innerHTML = KINDS.map(([v, name, u, price], i) =>
    `<label class="kind"><input type="radio" name="kind" value="${v}"${i ? '' : ' checked'}><span>${ICONS[v] || ''}<span class="kt"><b>${name}</b><small>${u}당 ${won(price)}</small></span></span></label>`
  ).join('');

  // 수량 + / − 단추
  form.querySelectorAll('.qb').forEach(b => b.addEventListener('click', () => {
    qty.value = Math.min(99, Math.max(1, (parseInt(qty.value, 10) || 1) + Number(b.dataset.step)));
    update();
  }));

  const current = () => KINDS.find(k => k[0] === form.kind.value) || KINDS[0];
  const update = () => {
    const [, name, u, price, wishName] = current();
    const n = Math.min(99, Math.max(1, parseInt(qty.value, 10) || 1));
    unit.textContent = u;
    qtyLabel.innerHTML = `${u === '장' ? '기와 장 수' : '동참 구좌 수'} <em>*</em>`;
    wishLabel.textContent = wishName;
    sum.textContent = won(n * price);
    return { name, u, price, n };
  };
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  update();

  // 각 불사 구역의 '접수하기' 단추: 그 불사를 골라 둔 채로 접수 칸으로
  document.querySelectorAll('.bulsa-go').forEach(a => a.addEventListener('click', () => {
    const r = form.querySelector(`input[name="kind"][value="${a.dataset.kind}"]`);
    if (r) { r.checked = true; update(); }
  }));

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const f = form.elements;
    const tel = f.tel.value.replace(/[^0-9]/g, '');
    let msg = '';
    if (!f.names.value.trim()) msg = '동참자(축원 받을 분)를 한 분 이상 적어 주세요.';
    else if (!f.name.value.trim()) msg = '신청인 이름을 적어 주세요.';
    else if (tel.length < 9 || tel.length > 11) msg = '연락처를 바르게 적어 주세요. 예) 010-1234-5678';
    error.textContent = msg;
    if (msg) return;

    const { name, u, price, n } = update();
    const d = new Date();
    const no = `BS-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
    const names = f.names.value.trim().split(/\n+/).map(s => s.trim()).filter(Boolean);

    // Supabase 에 저장 (js/apply.js). 실패하면 안내 문구를 보여 주고 신청서는 그대로 둠
    const btn = form.querySelector('.bf-submit');
    const btnText = btn.innerHTML;
    btn.disabled = true; btn.textContent = '보내는 중…';
    try {
      if (!(f.website && f.website.value)) {   // 사람 눈에 안 보이는 칸이 채워져 있으면 로봇이므로 보낸 척만 함
        await window.JS_APPLY.send({
          kind: 'bulsa', req_no: no, name: f.name.value.trim(), phone: f.tel.value.trim(), area: f.area.value.trim() || null,
          detail: { '불사': `${name} ${n}${u}`, '동참금': won(n * price), '동참자': names.join('\n'), ...(f.wish.value.trim() ? { '발원': f.wish.value.trim() } : {}) },
        });
      }
    } catch (err) {
      console.warn('[진성사]', err);
      error.textContent = window.JS_APPLY ? window.JS_APPLY.FAIL : '신청서를 보내지 못했습니다.';
      btn.disabled = false; btn.innerHTML = btnText;
      return;
    }
    btn.disabled = false; btn.innerHTML = btnText;

    done.innerHTML = `
      <h3>불사 접수가 되었습니다</h3>
      <p class="no">접수 번호 <b>${no}</b></p>
      <dl>
        <dt>불사</dt><dd>${esc(name)} ${n}${u}</dd>
        <dt>동참금</dt><dd>${won(n * price)}</dd>
        <dt>동참자</dt><dd>${names.map(esc).join('<br>')}</dd>
        ${f.wish.value.trim() ? `<dt>발원</dt><dd>${esc(f.wish.value.trim())}</dd>` : ''}
        <dt>신청인</dt><dd>${esc(f.name.value.trim())} · ${esc(f.tel.value.trim())}</dd>
        ${f.area.value.trim() ? `<dt>사는 곳</dt><dd>${esc(f.area.value.trim())}</dd>` : ''}
      </dl>
      <p>종무소에서 1~2일 안에 확인 전화를 드리고 동참금 보내실 곳을 안내해 드립니다. 궁금한 점은 종무소(055-000-0000)로 연락해 주세요.</p>
      <button type="button" class="btn" id="bf-again">다른 불사 접수하기</button>`;
    form.hidden = true;
    done.hidden = false;
    done.focus();
    document.getElementById('bf-again').addEventListener('click', () => {
      form.reset(); update(); error.textContent = '';
      done.hidden = true; form.hidden = false;
      form.querySelector('input[name="kind"]').focus();
    });
  });
}
