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
    giwa: '<svg class="ill" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="gw-a" x1="0" x2="1"><stop offset="0" stop-color="#2F343A"/><stop offset=".35" stop-color="#555C64"/><stop offset=".55" stop-color="#6B727B"/><stop offset=".8" stop-color="#4A5058"/><stop offset="1" stop-color="#2C3036"/></linearGradient></defs><path d="M7 41.5Q24 45.5 41 41.5L41 43.6Q24 47.6 7 43.6Z" fill="#23272C" stroke="#15181B" stroke-width=".8" stroke-linejoin="round"/><path d="M9.5 6.5Q24 3.6 38.5 6.5L41 41.5Q24 45.5 7 41.5Z" fill="url(#gw-a)" stroke="#1A1D21" stroke-width=".9" stroke-linejoin="round"/><path d="M9.5 6.5Q24 3.6 38.5 6.5Q24 10 9.5 6.5Z" fill="#9AA1A9" stroke="#1A1D21" stroke-width=".7" stroke-linejoin="round"/><path d="M13 10l-.9 28.5M35 10l.9 28.5" stroke="#262A2F" stroke-width=".5" opacity=".5"/><g fill="#FFFFFF" font-family="Noto Serif KR, Nanum Myeongjo, Batang, serif" font-weight="700" font-size="8.4" text-anchor="middle"><text x="29.2" y="18">家</text><text x="29.2" y="27.4">內</text><text x="29.2" y="36.8">平</text><text x="18.8" y="18">安</text><text x="18.8" y="27.4">吉</text><text x="18.8" y="36.8">祥</text></g></svg>',
    gwaneum: '<svg class="ill" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="gn-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF0B8"/><stop offset=".4" stop-color="#E9BC58"/><stop offset="1" stop-color="#A8721E"/></linearGradient><linearGradient id="gn-d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D19A3C"/><stop offset="1" stop-color="#8A5814"/></linearGradient><radialGradient id="gn-h" cx=".5" cy=".45" r=".55"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".95"/><stop offset=".75" stop-color="#E8B654" stop-opacity=".75"/><stop offset="1" stop-color="#C98F2E" stop-opacity=".9"/></radialGradient></defs><g stroke="#7E5112" stroke-width=".75" stroke-linejoin="round" stroke-linecap="round"><path d="M24 2.5c8 0 13 6 13 13.5 0 4.5-2 8.2-5 10.6 3.5 2.4 5.6 6.2 5.6 10.4H10.4c0-4.2 2.1-8 5.6-10.4-3-2.4-5-6.1-5-10.6C11 8.5 16 2.5 24 2.5z" fill="url(#gn-h)" stroke="#B9852E" stroke-width=".6"/><circle cx="24" cy="14" r="7.3" fill="#F6D27A" opacity=".8" stroke="none"/><path d="M24 19.6c-6.2 0-10.2 3.6-11.2 9.8l-1.2 5.4h24.8l-1.2-5.4c-1-6.2-5-9.8-11.2-9.8z" fill="url(#gn-g)"/><path d="M19.8 10.4 20.4 6.6l1.7 1.9L24 4.4l1.9 4.1 1.7-1.9.6 3.8z" fill="url(#gn-d)"/><circle cx="24" cy="7.6" r=".95" fill="#FFF0B8" stroke-width=".45"/><path d="M20.4 12.6c-.9 0-1.2 1.2-1 2.6.2 1.4.5 2.6 1 3.4M27.6 12.6c.9 0 1.2 1.2 1 2.6-.2 1.4-.5 2.6-1 3.4" fill="#E9BC58" stroke-width=".6"/><path d="M24 9.6c-2.3 0-3.8 1.9-3.8 4.6 0 3 1.6 5.4 3.8 5.4s3.8-2.4 3.8-5.4c0-2.7-1.5-4.6-3.8-4.6z" fill="url(#gn-g)"/><path d="M20.3 11.2c1.1-1.2 6.3-1.2 7.4 0" fill="none" stroke="#7E5112" stroke-width=".55"/><circle cx="24" cy="12.1" r=".38" fill="#7E5112" stroke="none"/><path d="M21.3 13.1q1.1-.6 2.1-.1M24.6 13q1-.5 2.1.1" fill="none" stroke-width=".42"/><path d="M21.5 14.5q.95.45 1.9 0M24.6 14.5q.95.45 1.9 0" fill="none" stroke-width=".48"/><path d="M24 14.6l-.35 1.9h.7" fill="none" stroke-width=".38"/><path d="M23.25 17.45q.75.35 1.5 0" fill="none" stroke-width=".45"/><path d="M22.5 19.3h3v1.2h-3z" fill="#D9A64A" stroke-width=".4"/><path d="M19.3 20.6c-1.4 3-1.7 6.6-.9 9.6M28.7 20.6c1.4 3 1.7 6.6.9 9.6" stroke="#A8721E" stroke-width=".7" fill="none"/><path d="M21 20.6q3 3.2 6 0" stroke="#FFF0B8" stroke-width=".85" fill="none"/><circle cx="24" cy="22.9" r=".8" fill="#FFF0B8" stroke-width=".4"/><path d="M15.4 25.5c1.6 1.2 2.4 3.4 2.6 5.6M32.6 25.5c-1.6 1.2-2.4 3.4-2.6 5.6" stroke="#A8721E" stroke-width=".55" fill="none" opacity=".8"/><ellipse cx="24" cy="30.6" rx="4.4" ry="1.9" fill="#F9DD94" stroke-width=".6"/><path d="M10.8 34.6c2.6-2.4 23.8-2.4 26.4 0-.8 2.1-25.6 2.1-26.4 0z" fill="url(#gn-d)"/><path d="M7.2 39.2Q7.2 36 10 35.85 Q12.8 36 12.8 39.2Z" fill="url(#gn-g)" stroke-width=".6"/><path d="M12 39.2Q12 36 14.8 34.6 Q17.6 36 17.6 39.2Z" fill="#F3CD72" stroke-width=".6"/><path d="M16.8 39.2Q16.8 36 19.6 33.85 Q22.4 36 22.4 39.2Z" fill="url(#gn-g)" stroke-width=".6"/><path d="M21.6 39.2Q21.6 36 24.4 33.6 Q27.2 36 27.2 39.2Z" fill="#F3CD72" stroke-width=".6"/><path d="M26.4 39.2Q26.4 36 29.2 33.85 Q32 36 32 39.2Z" fill="url(#gn-g)" stroke-width=".6"/><path d="M31.2 39.2Q31.2 36 34 34.6 Q36.8 36 36.8 39.2Z" fill="#F3CD72" stroke-width=".6"/><path d="M36 39.2Q36 36 38.8 35.85 Q41.6 36 41.6 39.2Z" fill="url(#gn-g)" stroke-width=".6"/><path d="M8 38.3c3.5 2.4 28.5 2.4 32 0-.6 2.2-3 3.4-16 3.4S8.6 40.5 8 38.3z" fill="url(#gn-d)"/><rect x="11.5" y="41.6" width="25" height="3.4" rx="1.2" fill="#8A5814"/></g></svg>',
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
    else if (f.agree && !f.agree.checked) { msg = '개인정보 수집·이용에 동의해 주세요.'; f.agree.focus(); }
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

    const wish = f.wish.value.trim(), area = f.area.value.trim();
    window.JS_APPLY.showDone(form, done, {
      title: '불사 접수가 완료되었습니다',
      thanks: '불사에 동참해 주셔서 감사합니다. 정성껏 축원하겠습니다.',
      no,
      rows: [
        ['불사 선택', `${name} ${n}${u}`],
        ['동참금', won(n * price)],
        ['동참자', names.join('\n')],
        ...(wish ? [['발원', wish]] : []),
        ['신청인', `${f.name.value.trim()} · ${f.tel.value.trim()}`],
        ...(area ? [['사는 곳', area]] : []),
      ],
      after: ['종무소에서 1~2일 안에 확인 전화를 드립니다.', '동참금 보내실 곳은 그때 안내해 드립니다.'],
      again: '추가로 접수하기',
      onAgain: () => { form.reset(); update(); error.textContent = ''; form.querySelector('input[name="kind"]').focus(); },
    });
  });
}

// 휴대폰에서는 짧은 예시 글(data-ph-m)로 바꿔 보여 줌 (기도 신청서와 같게, 칸이 좁아 뒷글자가 잘리지 않게)
{
  const form = document.getElementById('bulsa-form');
  const phone = matchMedia('(max-width: 47.5em)');
  const phEls = form ? [...form.querySelectorAll('[data-ph-m]')] : [];
  phEls.forEach(el => { el.dataset.phPc = el.placeholder; });
  const syncPh = () => phEls.forEach(el => { el.placeholder = phone.matches ? el.dataset.phM : el.dataset.phPc; });
  if (phEls.length) { syncPh(); phone.addEventListener('change', syncPh); }
}
