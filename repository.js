const Repository = (() => {
  const limit = 25 * 1024 * 1024;
  let snapshot,
    ready = false;
  function checked(text) {
    if (typeof text !== 'string' || new TextEncoder().encode(text).length > limit)
      throw Error('Dữ liệu vượt 25 MiB.');
    return text;
  }
  function parse(text) {
    let data;
    checked(text);
    try {
      data = JSON.parse(text.replace(/^\uFEFF/, ''));
    } catch {
      throw Error('Tệp JSON bị lỗi.');
    }
    return Core.decode(data);
  }
  async function load() {
    ready = false;
    snapshot = await Platform.read();
    const items = snapshot === '' ? [] : parse(snapshot);
    ready = true;
    return items;
  }
  async function save(events) {
    if (!ready) throw Error('Không đọc được dữ liệu gốc. Đã khóa ghi để bảo vệ dữ liệu.');
    const items = Core.decode({ schema: 1, events });
    const raw = checked(JSON.stringify({ schema: 1, events: items }));
    await Platform.save(raw, snapshot);
    snapshot = raw;
    return items;
  }
  function backup(events) {
    if (!ready) throw Error('Không thể sao lưu khi chưa đọc được dữ liệu gốc.');
    return checked(JSON.stringify({ schema: 1, events }));
  }
  function merge(existing, incoming) {
    const byId = new Map(existing.map((x) => [x.id, x]));
    for (const e of incoming) if (!byId.has(e.id)) byId.set(e.id, e);
    return [...byId.values()];
  }
  return { limit, parse, load, save, backup, merge };
})();
