// 진성사 일정 (홈 '주요 법회 및 사찰 일정' 칸과 법회·행사 달력이 함께 씀)
// 음력 날짜는 브라우저에 들어 있는 한국 음력 달력(dangi)으로 계산하므로, 해마다·달마다 양력 날짜가 자동으로 바뀝니다.
// 고치는 법
//  - 매월 음력 기도: LUNAR_MONTHLY에 '음력 날짜: [이름, 시간·장소]'
//  - 해마다 음력 큰 행사: LUNAR_YEARLY에 '음력 월-일': [이름, 시간·장소]
//  - 동지는 자동 계산 (아래 solsticeDay)
//  - 해마다 같은 양력 날짜: SOLAR_YEARLY에 '월-일': [이름, 시간·장소, 큰 행사면 true]
//  - 한 번만 있는 행사: SOLAR_ONCE에 '연-월-일': [[이름, 시간·장소, 큰 행사면 true]]
window.JinSchedule = (() => {
  const LUNAR_MONTHLY = {
    1: ['초하루 기도', '오전 10시 · 대웅전'],
    3: ['산신재일 기도', '오전 10시 · 산신각'],
    7: ['치성광여래 기도', '오전 10시 · 대웅전'],
    8: ['약사재일 기도', '오전 10시 · 대웅전'],
    9: ['용왕재일 기도', '오전 10시 · 대웅전'],
    15: ['미타재일 기도', '오전 10시 · 대웅전'],
    18: ['지장재일 기도', '오전 10시 · 대웅전'],
    24: ['관음재일 기도', '오전 10시 · 관음전'],
  };
  const LUNAR_YEARLY = {        // 윤달에는 하지 않음
    '1-1': ['설날 합동 차례', '오전 9시 · 대웅전'],
    '1-15': ['정월대보름 달맞이', '저녁 6시 · 앞마당'],
    '4-8': ['부처님오신날 봉축 법요식', '오전 10시 · 앞마당'],
    '7-15': ['백중 (우란분재)', '오전 10시 · 대웅전'],
  };
  const SOLAR_YEARLY = {
    '12-31': ['제야의 종 타종', '밤 11시 30분 · 범종각', true],
    '1-1': ['신년 해맞이 기도', '오전 7시 · 산신각', true],
  };
  const SOLAR_ONCE = {
    '2027-01-16': [['겨울 템플스테이', '1박 2일 · 요사채']],
  };
  const SUNDAY = ['일요 가족법회', '오전 11시 · 대웅전'];

  // 동지(冬至): 해의 움직임으로 정하는 절기라 음력이 아님 → 천문 계산(Meeus 공식)으로 해마다 한국 시간 날짜를 구함 (12월 21일 또는 22일)
  const SOLSTICE = ['동지 기도 · 팥죽 나눔', '종일 · 앞마당', true];
  const solCache = {};
  const TERMS = [[485,324.96,1934.136],[203,337.23,32964.467],[199,342.08,20.186],[182,27.85,445267.112],[156,73.14,45036.886],[136,171.52,22518.443],[77,222.54,65928.934],[74,296.72,3034.906],[70,243.58,9037.513],[58,119.81,33718.147],[52,297.17,150.678],[50,21.02,2281.23],[45,247.54,29929.562],[44,325.15,31555.956],[29,60.93,4443.417],[18,155.12,67555.328],[17,288.79,4562.452],[16,198.04,62894.029],[14,199.76,31436.921],[12,95.39,14577.848],[12,287.11,31931.756],[12,320.81,34777.259],[9,227.73,1222.114],[8,15.45,16859.074]];
  function solsticeDay(year) {
    if (solCache[year]) return solCache[year];
    const rad = Math.PI / 180, Y = (year - 2000) / 1000;
    const jde0 = 2451900.05952 + 365242.74049 * Y - 0.06223 * Y * Y - 0.00823 * Y ** 3 + 0.00032 * Y ** 4;
    const T = (jde0 - 2451545) / 36525, W = (35999.373 * T - 2.47) * rad;
    const dl = 1 + 0.0334 * Math.cos(W) + 0.0007 * Math.cos(2 * W);
    const s = TERMS.reduce((a, [A, B, C]) => a + A * Math.cos((B + C * T) * rad), 0);
    const jde = jde0 + 0.00001 * s / dl;
    const kst = new Date((jde - 2440587.5) * 86400000 - 69000 + 9 * 3600000);   // 지구 시각 보정 약 69초, 한국 시간 +9시간
    return (solCache[year] = kst.getUTCDate());
  }

  const pad = n => String(n).padStart(2, '0');
  const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  let fmt = null;
  try { fmt = new Intl.DateTimeFormat('ko-KR-u-ca-dangi', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric' }); } catch (e) { fmt = null; }

  // 양력 날짜 → 음력 { m: 월, d: 일, leap: 윤달인지, text: '11.1' 또는 '윤6.1' }
  function lunar(date) {
    if (!fmt) return null;
    const noon = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
    let m = '', d = '';
    for (const p of fmt.formatToParts(noon)) { if (p.type === 'month') m = p.value; if (p.type === 'day') d = p.value; }
    const leap = /윤|bis/.test(m);
    const mm = parseInt(m.replace(/\D/g, ''), 10), dd = parseInt(d, 10);
    if (!mm || !dd) return null;
    return { m: mm, d: dd, leap, text: `${leap ? '윤' : ''}${mm}.${dd}` };
  }

  // 그날의 일정 목록: [이름, 시간·장소, 큰 행사, 종류('lunar' | 'sunday' | '')]
  function on(date) {
    const out = [];
    const k = key(date);
    const md = `${date.getMonth() + 1}-${date.getDate()}`;
    const lu = lunar(date);
    if (SOLAR_YEARLY[md]) out.push([...SOLAR_YEARLY[md], '']);
    if (date.getMonth() === 11 && date.getDate() === solsticeDay(date.getFullYear())) out.push([...SOLSTICE, '']);
    (SOLAR_ONCE[k] || []).forEach(e => out.push([e[0], e[1], !!e[2], '']));
    if (lu) {
      const y = !lu.leap && LUNAR_YEARLY[`${lu.m}-${lu.d}`];
      if (y) out.push([y[0], `음력 ${lu.text} · ${y[1]}`, true, 'lunar']);
      const mo = LUNAR_MONTHLY[lu.d];
      if (mo) out.push([mo[0], `음력 ${lu.text} · ${mo[1]}`, false, 'lunar']);
    }
    if (date.getDay() === 0) out.push([...SUNDAY, false, 'sunday']);
    return out;
  }

  return { on, lunar, key, pad };
})();
