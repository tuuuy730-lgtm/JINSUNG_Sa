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
