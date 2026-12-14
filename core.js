/* Pure calendar, holidays and recurrence. Month table injected by build_web.py. */
const Core = (() => {
  const DAY = 86400000,
    MIN = 1900,
    MAX = 2100;
  const serial = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / DAY);
  const parts = (n) => {
    const t = new Date(n * DAY);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
  };
  const dim = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const valid = (y, m, d) =>
    Number.isInteger(y) &&
    y >= MIN &&
    y <= MAX &&
    Number.isInteger(m) &&
    m >= 1 &&
    m <= 12 &&
    Number.isInteger(d) &&
    d >= 1 &&
    d <= dim(y, m);
  const low = serial(MIN, 1, 1),
    high = serial(MAX, 12, 31),
    clamp = (n) => Math.max(low, Math.min(high, n));
  const key = (n) => {
    const { y, m, d } = parts(n);
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  };
  const fmt = (n) => {
    const { y, m, d } = parts(n);
    return `${d}/${m}/${y}`;
  };
  const monthId = (y, m) => y * 12 + m - 1,
    monthParts = (i) => ({ y: Math.floor(i / 12), m: (i % 12) + 1 });
  const minMonth = monthId(MIN, 1),
    maxMonth = monthId(MAX, 12);
  const today = (date = new Date()) => {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Ho_Chi_Minh',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
      })
        .formatToParts(date)
        .map((x) => [x.type, x.value]),
    );
    return serial(+p.year, +p.month, +p.day);
  };
  const lunarMap = new Map(LUNAR_MONTHS.map((r) => [`${r[1]}/${r[2]}/${r[3]}`, r]));
  const lunarMonth = (y, m, leap = false) => lunarMap.get(`${y}/${m}/${+!!leap}`);
  function lunar(n) {
    let a = 0,
      b = LUNAR_MONTHS.length;
    while (a + 1 < b) {
      const i = (a + b) >> 1;
      if (LUNAR_MONTHS[i][0] <= n) a = i;
      else b = i;
    }
    const [s, y, m, l, len] = LUNAR_MONTHS[a];
    if (n < s || n >= s + len) throw new RangeError('Ngoài bảng lịch âm');
    return { y, m, d: n - s + 1, leap: !!l, len };
  }
  function solar(y, m, d, leap = false) {
    const r = lunarMonth(y, m, leap);
    return r && Number.isInteger(d) && d > 0 && d <= r[4] ? r[0] + d - 1 : null;
  }
  const lunarFmt = (n) => {
    const a = lunar(n);
    return `${a.d}/${a.m}/${a.y}${a.leap ? ' (nhuận)' : ''}`;
  };
  // Fixed holidays, without substitutes or floating days.
  const rules = [
    {
      id: 'tet',
      name: 'Tết Nguyên đán',
      type: 'lunar',
      from: MIN,
      source: 'Từ ngày cuối tháng Chạp đến hết mùng 3 tháng Giêng.',
      matches(a) {
        if (a.m === 1) return !a.leap && a.d <= 3;
        // Only the last day before regular month 1, even if month 12 repeats.
        return a.m === 12 && a.d === a.len && (a.leap || !lunarMonth(a.y, 12, true));
      },
    },
    {
      id: 'newyear',
      name: 'Tết Dương lịch',
      type: 'solar',
      m: 1,
      d: 1,
      from: 2021,
      source: '45/2019/QH14',
    },
    {
      id: 'hung',
      name: 'Giỗ Tổ Hùng Vương',
      type: 'lunar',
      m: 3,
      d: 10,
      from: 2021,
      source: '45/2019/QH14',
    },
    {
      id: 'victory',
      name: 'Ngày Giải phóng miền Nam, thống nhất đất nước',
      type: 'solar',
      m: 4,
      d: 30,
      from: 2021,
      source: '45/2019/QH14',
    },
    {
      id: 'labour',
      name: 'Ngày Quốc tế Lao động',
      type: 'solar',
      m: 5,
      d: 1,
      from: 2021,
      source: '45/2019/QH14',
    },
    { id: 'national', name: 'Quốc khánh', type: 'solar', m: 9, d: 2, from: 2021, source: '45/2019/QH14' },
    {
      id: 'culture',
      name: 'Ngày Văn hóa Việt Nam',
      type: 'solar',
      m: 11,
      d: 24,
      from: 2026,
      source: '28/2026/QH16',
    },
    {
      id: 'tribute',
      name: 'Ngày Tổ quốc tri ân – Ngày Thương binh, liệt sĩ',
      type: 'solar',
      m: 7,
      d: 27,
      from: 2027,
      source: 'Luật sửa đổi được Quốc hội thông qua 21/11/2026, hiệu lực 01/03/2027',
    },
  ];
  function holidays(n) {
    const p = parts(n), a = lunar(n);
    return rules.filter((r) => {
      if (p.y < r.from) return false;
      if (r.type === 'solar') return p.m === r.m && p.d === r.d;
      if (r.matches) return r.matches(a);
      return !a.leap && a.m === r.m && a.d === r.d;
    });
  }
  const colors = ['#7C3AED', '#2563EB', '#15803D', '#C2410C', '#BE185D', '#B91C2D'];
  // Annual recurrence in the event calendar.
  function base(e) {
    return e.type === 'solar'
      ? valid(e.y, e.m, e.d)
        ? serial(e.y, e.m, e.d)
        : null
      : solar(e.y, e.m, e.d, e.leap);
  }
  function occurrence(e, y) {
    if (!e.repeat && y !== e.y) return null;
    const origin = base(e);
    if (y === e.y)
      return origin !== null && origin >= low && origin <= high && !e.exceptions.includes(y)
        ? origin
        : null;
    let n = null;
    if (e.type === 'solar') {
      if (valid(y, e.m, e.d)) n = serial(y, e.m, e.d);
      else if (e.m === 2 && e.d === 29) {
        if (e.policy === 'last') n = serial(y, 2, 28);
        if (e.policy === 'next') n = serial(y, 3, 1);
      }
    } else {
      let l = !!e.leap;
      if (l && e.leapPolicy === 'normal') l = false;
      if (l && e.leapPolicy === 'prefer' && !lunarMonth(y, e.m, true)) l = false;
      const r = lunarMonth(y, e.m, l);
      if (r) {
        if (e.d <= r[4]) n = r[0] + e.d - 1;
        else if (e.policy === 'last') n = r[0] + r[4] - 1;
      }
    }
    const start = origin;
    return n !== null &&
      start !== null &&
      n >= start &&
      n >= low &&
      n <= high &&
      !e.exceptions.includes(y)
      ? n
      : null;
  }
  function eventsAt(events, n) {
    const p = parts(n),
      a = lunar(n),
      out = [];
    for (const e of events) {
      const y = e.type === 'solar' ? p.y : a.y;
      if (e.repeat ? occurrence(e, y) === n : base(e) === n) out.push({ e, y });
    }
    return out;
  }
  // Schema 1 input boundary.
  function normalize(e) {
    if (
      !e ||
      typeof e !== 'object' ||
      typeof e.id !== 'string' ||
      !e.id ||
      e.id.length > 100 ||
      typeof e.title !== 'string' ||
      !e.title.trim() ||
      e.title.length > 200 ||
      typeof e.note !== 'string' ||
      e.note.length > 20000 ||
      !['solar', 'lunar'].includes(e.type) ||
      typeof e.repeat !== 'boolean' ||
      typeof e.leap !== 'boolean' ||
      !Number.isInteger(e.y) ||
      e.y < MIN - 1 ||
      e.y > MAX ||
      !Number.isInteger(e.m) ||
      e.m < 1 ||
      e.m > 12 ||
      !Number.isInteger(e.d) ||
      e.d < 1 ||
      e.d > 31 ||
      !colors.includes(e.color) ||
      !['skip', 'last', 'next'].includes(e.policy) ||
      !['exact', 'normal', 'prefer'].includes(e.leapPolicy) ||
      !Array.isArray(e.exceptions) ||
      !e.exceptions.every((y) => Number.isInteger(y) && y >= MIN - 1 && y <= MAX)
    )
      throw Error('Đánh dấu không hợp lệ');
    const item = {
      id: e.id,
      title: e.title.trim(),
      note: e.note,
      type: e.type,
      y: e.y,
      m: e.m,
      d: e.d,
      leap: e.type === 'lunar' && e.leap,
      repeat: e.repeat,
      color: e.color,
      policy: e.policy,
      leapPolicy: e.leapPolicy,
      exceptions: [...new Set(e.exceptions)],
      created: typeof e.created === 'string' ? e.created : '',
      updated: typeof e.updated === 'string' ? e.updated : '',
    };
    const n = base(item);
    if (n === null || n < low || n > high) throw Error('Ngày không hợp lệ hoặc ngoài phạm vi');
    return item;
  }
  function decode(data) {
    if (!data || data.schema !== 1 || !Array.isArray(data.events) || data.events.length > 10000)
      throw Error('File sao lưu không hợp lệ hoặc khác phiên bản');
    const events = data.events.map(normalize);
    if (new Set(events.map((e) => e.id)).size !== events.length)
      throw Error('File có mã đánh dấu trùng nhau');
    return events;
  }
  return {
    DAY,
    MIN,
    MAX,
    serial,
    parts,
    dim,
    valid,
    low,
    high,
    clamp,
    key,
    fmt,
    monthId,
    monthParts,
    minMonth,
    maxMonth,
    today,
    lunar,
    lunarMonth,
    solar,
    lunarFmt,
    rules,
    holidays,
    colors,
    base,
    occurrence,
    eventsAt,
    normalize,
    decode,
  };
})();
