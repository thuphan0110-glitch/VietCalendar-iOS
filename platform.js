// Native builds refuse to fall back to a different, empty web store.
const Platform = (() => {
  const pending = new Map();
  let sequence = 0;
  window.vietReply = (id, ok, value) => {
    const task = pending.get(id);
    if (!task) return;
    pending.delete(id);
    clearTimeout(task.timer);
    if (ok === true && typeof value === 'string') task.resolve(value);
    else
      task.reject(
        new Error(value === 'cancel' ? 'cancel' : 'Không thể hoàn tất thao tác trên thiết bị.'),
      );
  };
  function call(op, data = '') {
    return new Promise((resolve, reject) => {
      const id = ++sequence,
        packet = { id, op, data };
      const timer = setTimeout(
        () => window.vietReply(id, false, 'timeout'),
        ['export', 'import'].includes(op) ? 600000 : 60000,
      );
      pending.set(id, { resolve, reject, timer });
      try {
        window.webkit.messageHandlers.viet.postMessage(packet);
      } catch {
        window.vietReply(id, false, 'unavailable');
      }
    });
  }
  const read = () => call('load');
  async function save(raw, previous) {
    if ((await read()) !== previous) throw Error('Dữ liệu đã thay đổi. Hãy mở lại lịch trước khi lưu.');
    await call('save', raw);
  }
  return { read, save, call, haptic() { call('haptic').catch(() => {}); } };
})();
