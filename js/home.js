// 진성사 홈 화면: 휴대폰 메뉴(☰) 열고 닫기
{
  const burger = document.getElementById('burger');
  const nav = document.getElementById('nav');

  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  });

  // 메뉴에서 항목을 누르면 메뉴를 닫는다
  nav.addEventListener('click', e => {
    if (e.target.tagName === 'A') {
      nav.classList.remove('open');
      burger.setAttribute('aria-expanded', false);
      burger.setAttribute('aria-label', '메뉴 열기');
    }
  });
}

// 맨 위로 버튼: 조금 내려가면 나타나고, 누르면 맨 위로 이동
{
  const totop = document.getElementById('totop');
  const check = () => totop.classList.toggle('show', window.scrollY > 400);
  window.addEventListener('scroll', check, { passive: true });
  check();
  totop.addEventListener('click', e => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}
