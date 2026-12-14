(() => {
  'use strict';
  const C = Core,
    $ = (id) => document.getElementById(id),
    cal = $('calendar'),
    sheet = $('sheet'),
    body = $('sheetBody');
  const state = {
    now: C.clamp(C.today()),
    selected: null,
    view: null,
    first: 0,
    last: 0,
    events: [],
    dirty: false,
    busy: false,
    frame: 0,
    toast: 0,
    storageOK: true,
  };
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const btn = (text, cls, fn) => {
    const b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  };
  const option = (v, t) => {
    const o = el('option', '', t);
    o.value = v;
    return o;
  };
  const fill = (s, a, b, selected) => {
    s.replaceChildren();
    for (let i = a; i <= b; i++) s.append(option(i, i));
    s.value = selected;
  };
  function notify(text) {
    (sheet.open ? sheet : document.body).append($('toast'));
    clearTimeout(state.toast);
    $('toast').textContent = text;
    $('toast').classList.add('visible');
    state.toast = setTimeout(() => $('toast').classList.remove('visible'), 3200);
  }
  async function start() {
    try {
      state.events = await Repository.load();
    } catch {
      state.storageOK = false;
      notify('Không đọc được dữ liệu. Đã khóa ghi để bảo vệ bản hiện có.');
    }
    jump(state.now);
    document.querySelector('.app').inert = false;
  }
  function indexOf(n) {
    const p = C.parts(n);
    return C.monthId(p.y, p.m);
  }
  const dot = (color, personal) => {
    const i = el('i', personal ? 'dot personal' : 'dot');
    i.style.setProperty('--dot', color);
    i.setAttribute('aria-hidden', 'true');
    return i;
  };
  // Index one civil year in one pass, including its two intersecting lunar years.
  const eventCache = new Map();
  function at(n) {
    const y = C.parts(n).y;
    if (!eventCache.has(y)) {
      const year = new Map(),
        first = C.serial(y, 1, 1),
        last = C.serial(y, 12, 31);
      const solar = [y],
        lunar = [C.lunar(first).y, C.lunar(last).y];
      for (const e of state.events) {
        for (const yr of e.repeat ? (e.type === 'solar' ? solar : lunar) : [e.y]) {
          const day = e.repeat ? C.occurrence(e, yr) : C.base(e);
          if (day === null || day < first || day > last) continue;
          if (!year.has(day)) year.set(day, []);
          year.get(day).push({ e, y: yr });
        }
      }
      if (eventCache.size >= 4) eventCache.delete(eventCache.keys().next().value);
      eventCache.set(y, year);
    }
    return eventCache.get(y).get(n) || [];
  }
  function paintDay(b, n, out) {
    const p = C.parts(n),
      a = C.lunar(n),
      h = C.holidays(n),
      events = at(n);
    b.className =
      'day' +
      (out ? ' out' : '') +
      (n === state.now ? ' current' : '') +
      (n === state.selected ? ' chosen' : '');
    const w = new Date(n * C.DAY).getUTCDay();
    const weekday = w === 0 ? 'Chủ nhật' : 'Thứ ' + (w + 1);
    b.classList.toggle('sat', w === 6);
    b.classList.toggle('sun', w === 0);
    b.setAttribute('aria-pressed', String(n === state.selected));
    if (n === state.now) b.setAttribute('aria-current', 'date');
    else b.removeAttribute('aria-current');
    b.setAttribute(
      'aria-label',
      `${weekday}, ${C.fmt(n)}, âm lịch ${C.lunarFmt(n)}${h.length ? ', ' + h.map((r) => r.name).join(', ') : ''}${
        events.length
          ? ', ' +
            events
              .slice(0, 3)
              .map((x) => x.e.title)
              .join(', ') +
            (events.length > 3 ? ' và ' + (events.length - 3) + ' đánh dấu khác' : '')
          : ''
      }`,
    );
    b.replaceChildren(
      el('span', 'solar', p.d),
      el('span', 'lunar', a.d === 1 ? `1/${a.m}${a.leap ? 'n' : ''}` : `${a.d}${a.leap ? 'n' : ''}`),
    );
    const dots = el('span', 'dots');
    if (h.length) dots.append(dot('#B91C2D', false));
    for (const { e } of events.slice(0, h.length ? 2 : 3)) dots.append(dot(e.color, true));
    const remaining = events.length - (h.length ? 2 : 3);
    if (remaining > 0) dots.append(el('span', 'more', remaining > 9 ? '+' : `+${remaining}`));
    b.append(dots);
  }
  function makeMonth(id) {
    const { y, m } = C.monthParts(id),
      s = el('section', 'month');
    s.dataset.month = id;
    const head = el('h2', 'month-head', `Tháng ${m}`);
    head.append(el('small', '', y));
    const moon = (d) => {
      const a = C.lunar(C.serial(y, m, d));
      return a.m + (a.leap ? 'n' : '');
    };
    const months = new Set([moon(1), moon(15), moon(C.dim(y, m))]);
    head.append(el('span', 'month-lunar', 'Âm lịch ' + [...months].join(' – ')));
    s.append(head);
    const grid = el('div', 'days');
    const start = C.serial(y, m, 1),
      offset = (new Date(start * C.DAY).getUTCDay() + 6) % 7,
      count = Math.ceil((offset + C.dim(y, m)) / 7) * 7;
    for (let i = 0; i < count; i++) {
      const n = start - offset + i,
        p = C.parts(n);
      if (n < C.low || n > C.high) {
        grid.append(el('span', ''));
        continue;
      }
      const b = el('button', 'day');
      b.type = 'button';
      b.dataset.n = n;
      b.dataset.out = String(p.m !== m);
      paintDay(b, n, p.m !== m);
      grid.append(b);
    }
    s.append(grid);
    return s;
  }
  function refreshDates(ids = null) {
    for (const b of cal.querySelectorAll('.day')) {
      const n = +b.dataset.n;
      if (!ids || ids.has(n)) paintDay(b, n, b.dataset.out === 'true');
    }
  }
  function syncNav(n) {
    const p = C.parts(n);
    if ($('month').value !== String(p.m)) $('month').value = p.m;
    if ($('day').options.length !== C.dim(p.y, p.m)) fill($('day'), 1, C.dim(p.y, p.m), p.d);
    else $('day').value = p.d;
    if (document.activeElement !== $('year')) $('year').value = p.y;
    $('yearList').value = p.y;
  }
  function showPanel() {
    const n = state.selected;
    $('selectedPanel').hidden = n === null;
    if (n === null) return;
    $('selectedDate').textContent = `${C.fmt(n)} · Dương lịch`;
    $('selectedLunar').textContent = `${C.lunarFmt(n)} âm lịch`;
    const h = C.holidays(n).map((r) => r.name),
      e = at(n)
        .slice(0, 3)
        .map((x) => x.e.title);
    if (at(n).length > 3) e.push('+' + (at(n).length - 3));
    $('selectedInfo').textContent = [...h, ...e].join(' • ');
  }
  function clearSelection() {
    const old = state.selected;
    state.selected = null;
    showPanel();
    if (old !== null) refreshDates(new Set([old]));
  }
  function askDiscard() {
    return !state.dirty || confirm('Nội dung chưa lưu. Bạn có muốn bỏ thay đổi không?');
  }
  function close(force = false) {
    if (state.saving || (!force && !askDiscard())) return false;
    state.dirty = false;
    if (sheet.open) sheet.close();
    return true;
  }
  function choose(n, move = false) {
    if (!close()) return;
    Platform.haptic();
    const old = state.selected;
    state.selected = n;
    state.view = n;
    syncNav(n);
    showPanel();
    if (move) jump(n, true);
    else refreshDates(new Set([old, n]));
    const target = cal.querySelector(`.month[data-month="${indexOf(n)}"] .day[data-n="${n}"]`);
    if (target) {
      const r = target.getBoundingClientRect(),
        c = cal.getBoundingClientRect();
      if (r.bottom > c.bottom) cal.scrollTop += r.bottom - c.bottom + 5;
      else if (r.top < c.top) cal.scrollTop -= c.top - r.top + 5;
    }
  }
  function jump(n, keep = false) {
    n = C.clamp(n);
    if (!keep) clearSelection();
    state.view = n;
    syncNav(n);
    const id = indexOf(n);
    state.busy = true;
    state.first = Math.max(C.minMonth, id - 4);
    state.last = Math.min(C.maxMonth, id + 5);
    const f = document.createDocumentFragment();
    for (let i = state.first; i <= state.last; i++) f.append(makeMonth(i));
    cal.replaceChildren(f);
    cal.scrollTop = cal.querySelector(`[data-month="${id}"]`).offsetTop - cal.firstElementChild.offsetTop; // independent of header offset
    if (!keep && n === state.now) {
      const b = cal.querySelector(`.month[data-month="${id}"] .day[data-n="${n}"]`);
      if (b) {
        const r = b.getBoundingClientRect(),
          c = cal.getBoundingClientRect();
        if (r.bottom > c.bottom) cal.scrollTop += r.bottom - c.bottom + 4;
      }
    }
    requestAnimationFrame(() => {
      state.busy = false;
    });
  }
  function onScroll() {
    if (state.busy || state.frame) return;
    state.frame = requestAnimationFrame(() => {
      state.frame = 0;
      if (state.busy) return;
      const cr = cal.getBoundingClientRect();
      let sections = [...cal.children];
      const anchor =
        sections.find((s) => s.getBoundingClientRect().bottom > cr.top + Math.min(70, cr.height / 4)) ||
        sections.at(-1);
      if (!anchor) return;
      const id = +anchor.dataset.month,
        p = C.monthParts(id);
      if (!sheet.open && state.selected !== null && indexOf(state.selected) !== id) {
        const cell = cal.querySelector('.chosen:not(.out)'),
          r = cell?.getBoundingClientRect();
        if (!r || r.bottom <= cr.top || r.top >= cr.bottom) clearSelection();
      }
      if (state.selected === null) {
        const cells = [...anchor.querySelectorAll('.day:not(.out)')];
        const top = cells.find((b) => b.getBoundingClientRect().bottom > cr.top + 6);
        state.view = top ? +top.dataset.n : C.serial(p.y, p.m, 1);
        syncNav(state.view);
      }
      const oldTop = anchor.getBoundingClientRect().top;
      let changed = false;
      if (id - state.first < 2 && state.first > C.minMonth) {
        const first = Math.max(C.minMonth, state.first - 3),
          f = document.createDocumentFragment();
        for (let i = first; i < state.first; i++) f.append(makeMonth(i));
        cal.prepend(f);
        state.first = first;
        changed = true;
      }
      if (state.last - id < 3 && state.last < C.maxMonth) {
        const last = Math.min(C.maxMonth, state.last + 3),
          f = document.createDocumentFragment();
        for (let i = state.last + 1; i <= last; i++) f.append(makeMonth(i));
        cal.append(f);
        state.last = last;
        changed = true;
      }
      while (id - state.first > 5) {
        cal.firstElementChild.remove();
        state.first++;
        changed = true;
      }
      while (state.last - id > 6) {
        cal.lastElementChild.remove();
        state.last--;
        changed = true;
      }
      if (changed) cal.scrollTop += anchor.getBoundingClientRect().top - oldTop;
    });
  }
  function navigate(y, m, d) {
    if (!close()) return;
    const n = C.serial(y, m, Math.min(d, C.dim(y, m)));
    jump(n);
  }
  function openSheet(title) {
    $('sheetTitle').textContent = title;
    body.replaceChildren();
    if (!sheet.open) sheet.showModal();
    body.scrollTop = 0;
  }
  async function changed(events) {
    if (state.saving) return false;
    state.saving = true;
    body.inert = true;
    try {
      state.events = await Repository.save(events);
      state.storageOK = true;
    } catch (e) {
      state.storageOK = false;
      notify(
        e instanceof DOMException
          ? 'Không ghi được vào bộ nhớ. Hãy kiểm tra dung lượng và quyền lưu.'
          : e.message,
      );
      return false;
    } finally {
      state.saving = false;
      body.inert = false;
    }
    eventCache.clear();
    refreshDates();
    showPanel();
    return true;
  }
  function eventList(preferredId) {
    state.dirty = false;
    openSheet('Tùy chỉnh đánh dấu');
    const n = state.selected;
    if (n === null) {
      close(true);
      return;
    }
    body.append(el('p', '', `${C.fmt(n)} dương lịch · ${C.lunarFmt(n)} âm lịch`));
    for (const h of C.holidays(n)) {
      const div = el('div', 'event');
      div.append(
        el('div', 'event-title', h.name),
        el('p', '', h.source),
      );
      body.append(div);
    }
    const items = [...at(n)];
    const match = items.findIndex(({ e }) => e.id === preferredId);
    if (match > 0) items.unshift(...items.splice(match, 1));
    if (!items.length) body.append(el('p', '', 'Chưa có đánh dấu cá nhân cho ngày này.'));
    let index = 0;
    const list = el('div');
    body.append(list);
    function renderMore() {
      for (const { e, y } of items.slice(index, index + 30)) {
        const card = el('div', 'event'),
          t = el('div', 'event-title');
        t.append(dot(e.color, true), el('span', '', e.title));
        card.append(
          t,
          el(
            'p',
            '',
            `${e.d}/${e.m}/${e.y}${e.leap ? ' nhuận' : ''} · ${e.type === 'solar' ? 'Dương lịch' : 'Âm lịch'}${e.repeat ? ' · Hằng năm' : ''}`,
          ),
        );
        if (e.note) card.append(el('p', '', e.note));
        const a = el('div', 'actions');
        a.append(
          btn('Sửa', 'secondary', () => form(e)),
          btn('Xóa', 'danger', () => deleteItem(e, y)),
        );
        card.append(a);
        list.append(card);
      }
      index += 30;
      if (index < items.length) {
        const b = btn('Xem thêm', 'secondary', () => {
          b.remove();
          renderMore();
        });
        list.append(b);
      }
    }
    renderMore();
    body.append(btn('+ Thêm đánh dấu', 'primary', () => form(null)));
  }
  async function deleteItem(e, y) {
    if (!e.repeat) {
      if (
        confirm(`Xóa đánh dấu “${e.title}”?`) &&
        (await changed(state.events.filter((x) => x.id !== e.id)))
      ) {
        close(true);
        notify('Đã xóa đánh dấu');
      }
      return;
    }
    openSheet('Xóa đánh dấu');
    body.append(el('p', '', `“${e.title}” là đánh dấu lặp lại. Chọn phạm vi xóa.`));
    const a = el('div', 'actions');
    a.append(
      btn('Chỉ lần này', 'danger', async () => {
        if (
          confirm('Xóa lần xuất hiện này?') &&
          (await changed(
            state.events.map((x) =>
              x.id === e.id
                ? {
                    ...x,
                    exceptions: [...new Set([...x.exceptions, y])],
                    updated: new Date().toISOString(),
                  }
                : x,
            ),
          ))
        ) {
          close(true);
          notify('Đã xóa lần xuất hiện');
        }
      }),
      btn('Cả chuỗi', 'danger', async () => {
        if (
          confirm('Xóa toàn bộ chuỗi đánh dấu?') &&
          (await changed(state.events.filter((x) => x.id !== e.id)))
        ) {
          close(true);
          notify('Đã xóa chuỗi');
        }
      }),
      btn('Hủy', 'secondary', eventList),
    );
    body.append(a);
  }
  function field(label, input) {
    const l = el('label', 'field', label);
    l.append(input);
    return l;
  }
  function select(opts, value) {
    const s = el('select');
    for (const [v, t] of opts) s.append(option(v, t));
    s.value = value;
    return s;
  }
  function textInput(type, value) {
    const i = el('input');
    i.type = type;
    i.value = value;
    return i;
  }
  function form(e) {
    openSheet(e ? 'Sửa đánh dấu' : 'Thêm đánh dấu');
    const p = C.parts(state.selected),
      d = e || {
        type: 'solar',
        ...p,
        leap: false,
        title: '',
        note: '',
        repeat: false,
        color: C.colors[0],
        policy: 'skip',
        leapPolicy: 'exact',
        exceptions: [],
      };
    const f = el('form');
    const title = textInput('text', d.title);
    title.required = true;
    title.maxLength = 200;
    title.placeholder = 'Ví dụ: Sinh nhật';
    const type = select(
      [
        ['solar', 'Dương lịch'],
        ['lunar', 'Âm lịch'],
      ],
      d.type,
    );
    const yy = textInput('number', d.y);
    yy.min = C.MIN - 1;
    yy.max = C.MAX;
    yy.required = true;
    const mm = select(
      Array.from({ length: 12 }, (_, i) => [i + 1, i + 1]),
      d.m,
    );
    const dd = select([], d.d);
    const leap = el('input');
    leap.type = 'checkbox';
    leap.checked = d.leap;
    const leapLabel = el('label', 'check', '');
    leapLabel.append(leap, el('span', '', 'Tháng âm lịch nhuận'));
    const repeat = el('input');
    repeat.type = 'checkbox';
    repeat.checked = d.repeat;
    const repeatLabel = el('label', 'check');
    repeatLabel.append(repeat, el('span', '', 'Lặp lại hằng năm'));
    const policy = select([], d.policy),
      policyField = field('Nếu ngày không tồn tại', policy);
    const lp = select(
        [
          ['exact', 'Chỉ đúng tháng nhuận'],
          ['normal', 'Tháng thường cùng số'],
          ['prefer', 'Ưu tiên nhuận, nếu không có thì tháng thường'],
        ],
        d.leapPolicy,
      ),
      lpField = field('Quy tắc tháng nhuận', lp);
    const note = el('textarea');
    note.value = d.note;
    note.maxLength = 20000;
    note.placeholder = 'Ghi chú (không bắt buộc)';
    const palette = el('div', 'palette');
    for (const [i, color] of C.colors.entries()) {
      const lab = el('label');
      const r = el('input');
      r.type = 'radio';
      r.name = 'color';
      r.value = color;
      r.checked = color === d.color;
      r.setAttribute('aria-label', ['Tím', 'Xanh dương', 'Xanh lục', 'Cam', 'Hồng', 'Đỏ'][i]);
      const sw = el('span', 'swatch');
      sw.style.setProperty('--sw', color);
      lab.append(r, sw);
      palette.append(lab);
    }
    const error = el('p', 'error');
    error.setAttribute('role', 'alert');
    const dates = el('div', 'date-fields');
    dates.append(field('Ngày', dd), field('Tháng', mm), field('Năm', yy));
    f.append(
      field('Tên đánh dấu', title),
      field('Loại lịch', type),
      dates,
      leapLabel,
      repeatLabel,
      policyField,
      lpField,
      field('Ghi chú', note),
      el('h3', '', 'Màu đánh dấu'),
      palette,
      error,
    );
    const actions = el('div', 'actions'),
      save = el('button', 'primary', 'Lưu');
    save.type = 'submit';
    actions.append(
      save,
      btn('Hủy', 'secondary', () => {
        if (askDiscard()) eventList();
      }),
    );
    f.append(actions);
    body.append(f);
    let prevType = d.type;
    function currentSerial(t = type.value) {
      const y = +yy.value,
        m = +mm.value,
        day = +dd.value;
      return t === 'solar'
        ? C.valid(y, m, day)
          ? C.serial(y, m, day)
          : null
        : C.solar(y, m, day, leap.checked);
    }
    function update(preferred = +dd.value || d.d) {
      const y = +yy.value,
        m = +mm.value,
        l = type.value === 'lunar';
      leapLabel.hidden = !l || !C.lunarMonth(y, m, true);
      if (leapLabel.hidden) leap.checked = false;
      const len = l
        ? C.lunarMonth(y, m, leap.checked)?.[4] || 30
        : Number.isInteger(y) && y >= C.MIN && y <= C.MAX
          ? C.dim(y, m)
          : 31;
      fill(dd, 1, len, Math.min(Math.max(preferred, 1), len));
      const isFeb = !l && m === 2 && +dd.value === 29,
        is30 = l && +dd.value === 30;
      policyField.hidden = !repeat.checked || !(isFeb || is30);
      const old = policy.value || d.policy;
      policy.replaceChildren(
        option('skip', 'Bỏ qua năm đó'),
        option('last', isFeb ? 'Chuyển sang 28/2' : 'Ngày cuối tháng âm'),
      );
      if (isFeb) policy.append(option('next', 'Chuyển sang 01/3'));
      policy.value = [...policy.options].some((o) => o.value === old) ? old : 'skip';
      lpField.hidden = !repeat.checked || !l || !leap.checked;
    }
    update(d.d);
    type.addEventListener('change', () => {
      const n = currentSerial(prevType);
      if (n !== null) {
        const x = type.value === 'solar' ? C.parts(n) : C.lunar(n);
        yy.value = x.y;
        mm.value = x.m;
        leap.checked = !!x.leap;
        update(x.d);
      } else update();
      prevType = type.value;
    });
    for (const x of [yy, mm, leap, dd, repeat]) x.addEventListener('change', () => update());
    f.addEventListener('input', () => (state.dirty = true));
    f.addEventListener('change', () => (state.dirty = true));
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      try {
        const item = C.normalize({
          id: e?.id || globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
          title: title.value,
          note: note.value,
          type: type.value,
          y: +yy.value,
          m: +mm.value,
          d: +dd.value,
          leap: leap.checked,
          repeat: repeat.checked,
          policy: policy.value || 'skip',
          leapPolicy: lp.value || 'exact',
          color: f.querySelector('input[name=color]:checked').value,
          exceptions: e?.exceptions || [],
          created: e?.created || new Date().toISOString(),
          updated: new Date().toISOString(),
        });
        if (e?.repeat && !confirm('Lưu thay đổi cho toàn bộ chuỗi? Các ngoại lệ theo năm được giữ lại.'))
          return;
        const arr = e ? state.events.map((x) => (x.id === e.id ? item : x)) : [...state.events, item];
        if (await changed(arr)) {
          close(true);
          notify('Đã lưu đánh dấu');
        }
      } catch (err) {
        error.textContent = err.message;
      }
    });
    state.dirty = false;
  }
  /*AGENDA*/
  /*BACKUP*/
  function menu() {
    if (!close()) return;
    openSheet('VIỆT CALENDAR · 2.0.0');
    body.append(
      el('h3', '', 'Dữ liệu cá nhân'),
      el(
        'p',
        '',
        `${state.events.length} đánh dấu. ${state.storageOK ? 'Bộ nhớ cục bộ khả dụng.' : 'Bộ nhớ không khả dụng hoặc có lỗi.'} Tệp JSON không mã hóa. Hãy sao lưu trước khi đổi thiết bị, chuyển tệp lịch hoặc gỡ ứng dụng.`,
      ),
    );
    const a = el('div', 'actions');
    a.append(btn('Xuất JSON', 'primary', exportBackup), btn('Nhập JSON', 'secondary', pickFile));
    body.append(a);
    settings();
    body.append(
      el('h3', '', 'Lịch và ngày nghỉ lễ'),
      el(
        'p',
        '',
        'Lịch âm Việt Nam, 1900–2100. Ký hiệu n bên cạnh ngày âm chỉ tháng nhuận. Lịch đánh dấu 4 ngày Tết Nguyên đán hằng năm, từ ngày cuối tháng Chạp (30 nếu tháng đủ, 29 nếu tháng thiếu) đến hết mùng 3 tháng Giêng. Đây là quy ước hiển thị của ứng dụng. Lịch nghỉ thực tế có thể khác. Các ngày lễ khác được đánh dấu từ năm 2021, riêng 24/11 từ 2026 và 27/7 từ 2027. Không tự đánh dấu ngày liền kề Quốc khánh, nghỉ bù hoặc hoán đổi.',
      ),
    );
    body.append(el('h3', '', 'Nguồn tham khảo'));
    const list = el('div', 'info-list');
    for (const [name, url] of [
      [
        'Bộ luật Lao động 45/2019/QH14',
        'https://chinhphu.vn/?classid=1&docid=198540&pageid=27160&typegroupid=3',
      ],
      [
        'Nghị quyết 28/2026/QH16',
        'https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-quyet-so-28-2026-qh16-ve-phat-trien-van-hoa-viet-nam-119260508142130402.htm',
      ],
      [
        'Thông tin luật sửa đổi, hiệu lực 01/03/2027',
        'https://xaydungchinhsach.chinhphu.vn/bo-sung-2-ngay-nghi-le-duoc-huong-nguyen-luong-119261121140345748.htm',
      ],
      ['Swiss Ephemeris – dữ liệu thiên văn phát triển', 'https://www.astro.com/swisseph/'],
    ]) {
      const p = el('div');
      p.append(el('span', '', name + ' · ' + url));
      list.append(p);
    }
    body.append(list);
  }
  $('agenda').addEventListener('click', agenda);
  fill($('month'), 1, 12, 1);
  fill($('yearList'), C.MIN, C.MAX, C.parts(state.now).y);
  cal.addEventListener('scroll', onScroll, { passive: true });
  cal.addEventListener('click', (ev) => {
    const b = ev.target.closest('button.day');
    if (b) choose(+b.dataset.n, b.dataset.out === 'true');
  });
  $('day').addEventListener('change', () => {
    const p = C.parts(state.view);
    choose(C.serial(p.y, p.m, +$('day').value), true);
  });
  $('month').addEventListener('change', () => {
    const p = C.parts(state.view);
    navigate(p.y, +$('month').value, p.d);
  });
  $('yearList').addEventListener('change', () => {
    const p = C.parts(state.view);
    navigate(+$('yearList').value, p.m, p.d);
  });
  function commitYear() {
    const v = $('year').value,
      p = C.parts(state.view);
    if (!/^\d{4}$/.test(v) || +v < C.MIN || +v > C.MAX) {
      $('year').value = p.y;
      notify('Nhập năm từ 1900 đến 2100');
      return;
    }
    if (+v !== p.y) navigate(+v, p.m, p.d);
  }
  $('year').addEventListener('blur', commitYear);
  $('year').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      $('year').blur();
    }
  });
  $('today').addEventListener('click', () => {
    if (close()) {
      state.now = C.clamp(C.today());
      jump(state.now);
    }
  });
  $('menu').addEventListener('click', menu);
  $('marking').addEventListener('click', eventList);
  $('unselect').addEventListener('click', () => {
    if (close()) clearSelection();
  });
  $('closeSheet').addEventListener('click', () => close());
  sheet.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) {
      const r = sheet.getBoundingClientRect();
      if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right) close();
    }
  });
  function checkToday() {
    const n = C.clamp(C.today());
    if (n !== state.now) {
      const old = state.now;
      state.now = n;
      refreshDates(new Set([old, n]));
    }
  }
  let midnight;
  function resume() {
    clearTimeout(midnight);
    if (document.hidden) return;
    checkToday();
    midnight = setTimeout(resume, C.DAY - ((Date.now() + 7 * 3600000) % C.DAY) + 50);
  }
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('pageshow', resume);
  window.addEventListener('focus', resume);
  window.vietResume = resume;
  window.visualViewport?.addEventListener('resize', () => {
    document.documentElement.style.setProperty('--usable', window.visualViewport.height + 'px');
    if (sheet.open && body.contains(document.activeElement))
      document.activeElement.scrollIntoView({ block: 'nearest' });
  });
  start();
  resume();
})();
