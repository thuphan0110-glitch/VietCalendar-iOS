// Compute one upcoming entry per series, including lunar years crossing January.
function nextDate(e, now) {
  const original = C.base(e);
  if (!e.repeat) return original >= now ? original : null;
  const start = e.type === 'solar' ? C.parts(now).y : C.lunar(now).y;
  for (let y = Math.max(start, e.y); y <= C.MAX; y++) {
    const n = C.occurrence(e, y);
    if (n !== null && n >= now) return n;
  }
  return null;
}
function agenda() {
  if (!close()) return;
  openSheet('Ngày quan trọng');
  const query = textInput('search', '');
  query.placeholder = 'Tên hoặc ghi chú';
  const results = el('div', 'results'),
    count = el('p', '');
  count.setAttribute('role', 'status');
  const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd');
  const rows = state.events.map((e) => ({
    e,
    n: nextDate(e, state.now),
    text: fold(e.title + ' ' + e.note),
  }));
  rows.sort((a, b) => (a.n ?? Infinity) - (b.n ?? Infinity) || a.e.title.localeCompare(b.e.title, 'vi'));
  function draw() {
    const q = fold(query.value.trim());
    results.replaceChildren();
    const found = rows.filter((x) => (q ? x.text.includes(q) : x.n !== null));
    count.textContent = found.length
      ? (q ? 'Kết quả · ' : 'Sắp tới · ') + found.length
      : q
        ? 'Không tìm thấy đánh dấu.'
        : 'Chưa có ngày quan trọng sắp tới. Chọn một ngày trên lịch để thêm đánh dấu.';
    let index = 0;
    function more() {
      for (const { e, n } of found.slice(index, index + 40)) {
        const date = n ?? C.base(e);
        const row = btn('', 'agenda-row', () => {
          if (n === null && e.repeat && e.exceptions.includes(e.y)) {
            choose(date, true);
            openSheet('Chuỗi đã hết lần lặp');
            body.append(
              el('h3', '', e.title),
              el('p', '', e.note),
              el(
                'p',
                '',
                'Không còn lần xuất hiện nào trong phạm vi lịch. Ngày gốc ' + C.fmt(date) + '.',
              ),
            );
            const actions = el('div', 'actions');
            actions.append(
              btn('Sửa', 'secondary', () => form(e)),
              btn('Xóa cả chuỗi', 'danger', async () => {
                if (
                  confirm('Xóa toàn bộ chuỗi đánh dấu?') &&
                  (await changed(state.events.filter((x) => x.id !== e.id)))
                ) {
                  close(true);
                  notify('Đã xóa chuỗi');
                }
              }),
            );
            body.append(actions);
          } else {
            choose(date, true);
            eventList(e.id);
          }
        });
        row.append(
          dot(e.color, true),
          el('strong', '', e.title),
          el('span', '', C.fmt(date) + (n === null ? ' · Gốc' : n === state.now ? ' · Hôm nay' : '')),
        );
        results.append(row);
      }
      index += 40;
      if (index < found.length) {
        const b = btn('Xem thêm', 'secondary', () => {
          b.remove();
          more();
        });
        results.append(b);
      }
    }
    more();
  }
  query.addEventListener('input', draw);
  body.append(field('Tìm đánh dấu', query), count, results);
  draw();
}
function theme(mode) {
  const dark = mode === 'dark' || (mode === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]').content = dark ? '#17191D' : '#FAFAF8';
}
let preference = 'auto';
try {
  preference = localStorage.getItem('viet.theme') || 'auto';
} catch {}
theme(preference);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => theme(preference));
function settings() {
  const picker = select(
    [
      ['auto', 'Theo hệ thống'],
      ['light', 'Sáng'],
      ['dark', 'Tối'],
    ],
    preference,
  );
  picker.addEventListener('change', () => {
    preference = picker.value;
    theme(preference);
    try {
      localStorage.setItem('viet.theme', preference);
    } catch {
      notify('Giao diện này chỉ dùng trong phiên hiện tại.');
    }
  });
  body.append(field('Giao diện', picker));
  const privacy = el('details');
  privacy.append(
    el('summary', '', 'Chính sách riêng tư'),
    el(
      'p',
      '',
      'VIỆT CALENDAR không có tài khoản, quảng cáo hoặc theo dõi. Sự kiện và ghi chú được lưu trên thiết bị. Chỉ khi bạn chọn xuất, chia sẻ hoặc mở liên kết thì dữ liệu tương ứng mới có thể đi tới ứng dụng khác. Xóa từng đánh dấu trong lịch hoặc xóa dữ liệu ứng dụng để xóa toàn bộ. Tệp đã xuất cần được xóa riêng. Gỡ ứng dụng có thể làm mất dữ liệu. Hãy sao lưu trước.',
    ),
  );
  body.append(privacy);
}
