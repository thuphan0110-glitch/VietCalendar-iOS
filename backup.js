async function exportBackup() {
  try {
    const raw = Repository.backup(state.events);
    await Platform.call('export', raw);
    notify('Đã xử lý yêu cầu xuất tệp.');
  } catch (e) {
    if (e.message !== 'cancel') notify(e.message);
  }
}
let importing = false;
async function pickFile() {
  if (importing) return;
  importing = true;
  try {
    preview(await Platform.call('import'));
  } catch (e) {
    if (e.message !== 'cancel') notify(e.message);
  } finally {
    importing = false;
  }
}
function preview(raw) {
  const incoming = Repository.parse(raw);
  const merged = Repository.merge(state.events, incoming);
  const dups = incoming.length + state.events.length - merged.length;
  openSheet('Khôi phục dữ liệu');
  body.append(
    el(
      'p',
      '',
      'Tệp có ' +
        incoming.length +
        ' đánh dấu, ' +
        dups +
        ' mã trùng. Hợp nhất giữ bản hiện tại khi trùng mã. Thay thế sẽ xóa toàn bộ dữ liệu hiện tại.',
    ),
  );
  const actions = el('div', 'actions');
  actions.append(
    btn('Hợp nhất', 'primary', async () => {
      if (await changed(merged)) {
        close(true);
        notify('Đã hợp nhất dữ liệu');
      }
    }),
    btn('Thay thế', 'danger', async () => {
      if (confirm('Thay thế toàn bộ đánh dấu hiện tại?') && (await changed(incoming))) {
        close(true);
        notify('Đã khôi phục dữ liệu');
      }
    }),
    btn('Hủy', 'secondary', menu),
  );
  body.append(actions);
}
