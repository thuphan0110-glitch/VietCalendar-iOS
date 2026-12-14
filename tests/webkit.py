"""Exercise the actual bundled resource. A fake host implements only the five messages."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import sys
root = Path(__file__).resolve().parents[1]
url = (root / "dist/index.html").as_uri()
shots = Path(sys.argv[1]) if len(sys.argv)>1 else None
if shots: shots.mkdir(exist_ok=True, parents=True)
bridge = """(() => {
 window.host = {calls:[],incoming:'',outgoing:''};
 const handler = {postMessage({id,op,data}) {
    host.calls.push(op);
    let value='', ok=true;
    switch (op) {
      case 'load': value=sessionStorage.getItem('db') || '';break;
      case 'save': sessionStorage.setItem('db',data);break;
      case 'export':host.outgoing=data;break;
      case 'import':value=host.incoming; break;
      case 'haptic':break;
      default:ok=false;
    }
    setTimeout(()=>vietReply(id,ok,value),5);
 }};
 window.webkit={messageHandlers:{viet:handler}};
})();"""
def inspect(page):
    page.wait_for_selector('.app:not([inert]) .day.current:not(.out)')
    assert page.evaluate("document.querySelector('.brand-name').firstChild.textContent")=="VIỆT CALENDAR"
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth && document.querySelector('#menu').getBoundingClientRect().right <= innerWidth+1")
    assert page.evaluate("host.calls.includes('load')")
def go(p,y,m,d):
    for key,value in [('yearList',y),('month',m),('day',d)]:
        p.locator('#'+key).select_option(str(value))
    expect(p.locator("#selectedDate")).to_contain_text(f"{d}/{m}/{y} ")
def run(p):
    go(p,2026,2,16)
    assert '29/12/2025' in p.inner_text('#selectedLunar')
    assert 'Tết Nguyên đán' in p.inner_text('#selectedInfo')
    if shots:p.screenshot(path=shots/'Tet.png')
    go(p,2027,4,30)
    assert 'Ngày Giải phóng miền Nam, thống nhất đất nước' in p.inner_text('#selectedInfo')
    p.click('#marking')
    p.get_by_text('+ Thêm đánh dấu',exact=True).click()
    p.locator('form input[type=text]').fill('Giỗ ông')
    p.locator('form select').first.select_option('lunar')
    p.get_by_text('Lặp lại hằng năm').click()
    p.locator('textarea').fill('Nhớ về quê <b>thăm nhà</b>')
    p.locator('button[type=submit]').click()
    expect(p.locator("#sheet")).to_be_hidden()
    p.reload()
    inspect(p)
    p.click('#agenda')
    p.locator('#sheetBody input').first.fill('gio ong')
    p.locator('.agenda-row').first.click()
    assert '<b>thăm nhà</b>' in p.inner_text('#sheetBody')
    assert p.locator('#sheetBody b').count()==0
    p.click('#closeSheet')
    p.click('#menu')
    p.get_by_text('Xuất JSON',exact=True).click()
    assert p.evaluate("host.outgoing.length>0")
    p.evaluate("host.incoming=host.outgoing")
    p.get_by_text('Nhập JSON',exact=True).click()
    p.get_by_text('Hợp nhất',exact=True).click()
    p.wait_for_selector('#sheet',state='hidden')
    assert p.evaluate("JSON.parse(sessionStorage.db).events.length")==1
    p.click('#menu')
    p.evaluate("host.incoming='invalid JSON'")
    p.get_by_text('Nhập JSON',exact=True).click()
    expect(p.locator("#toast")).to_contain_text("bị lỗi")
    assert p.evaluate("sessionStorage.db===host.outgoing")
    p.click('#closeSheet')
    p.evaluate("sessionStorage.db='{broken'")
    p.reload()
    inspect(p)
    assert 'khóa ghi' in p.text_content('#toast')
    assert p.evaluate("sessionStorage.db==='{broken'")
    print('PASS UI Tết, 30/4, create recurring lunar note, reload, search, escaping, export, merge, corrupt input')
with sync_playwright() as pw:
    b=pw.webkit.launch(executable_path=pw.webkit.executable_path)
    print("Playwright WebKit",b.version,"mock iOS bridge")
    errors=[]
    for w,h,theme,size in [(390,763,'light',16),(320,520,'dark',26),(375,620,'light',16),(430,820,'dark',16),(740,350,'light',16),(1024,722,'dark',20)]:
        p=b.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,color_scheme=theme,device_scale_factor=2)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('request', lambda r:errors.append(r.url) if r.url.startswith('http') else None)
        p.set_default_timeout(4500)
        p.add_init_script(script=bridge)
        p.add_init_script(script=f"document.addEventListener('DOMContentLoaded',()=>document.documentElement.style.fontSize='{size}px')")
        p.goto(url)
        p.wait_for_selector('.app:not([inert]) .day.current:not(.out)')
        if shots:p.screenshot(path=shots/f'{w}.png')
        inspect(p)
        assert p.evaluate("document.documentElement.dataset.theme")==theme
        if w==390:run(p)
        p.close()
        print('PASS',w,h,theme,size)
    b.close()
    assert not errors,errors
    print("PASS no page exceptions or HTTP(S) requests")
