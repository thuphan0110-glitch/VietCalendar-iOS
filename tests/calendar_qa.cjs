/* Additional black-box checks. Run with node tests/calendar_qa.cjs [project-root]. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const read = file => fs.readFileSync(path.join(ROOT,file),'utf8');
const table = JSON.parse(read('lunar_months.json'));
let clock = 0;
class PinnedDate extends Date {
  constructor(...args) { super(...(args.length ? args : [clock])); }
  static now(){return clock;}
}
const C = vm.runInNewContext('const LUNAR_MONTHS='+JSON.stringify(table)+';\n'+read('core.js')+'\n;Core',{Date:PinnedDate});
const index = new Map();
const key = (y,m,l) => y+'-'+m+'-'+(+l);
for (let i=0; i<table.length; i++) {
  const [n,y,m,l,len] = table[i];
  assert.ok([29,30].includes(len));
  assert.ok([0,1].includes(l));
  assert.ok(m>=1 && m<=12);
  assert.ok(!index.has(key(y,m,l)));
  index.set(key(y,m,l), {n,len});
  if (!i) continue;
  const [lastN,lastY,lastM,lastL,lastLen] = table[i-1];
  assert.equal(n,lastN+lastLen);
  assert.equal(m,l?lastM:(lastM%12)+1);
  assert.equal(y,lastY+Number(!l && m===1));
  if (l) assert.equal(lastL,0);
}
for(let y=1899;y<=2100;y++) {
  const year=table.filter(r=>r[1]===y);
  assert.ok(year.length===12 || year.length===13);
  assert.equal(year.filter(r=>r[3]===1).length,year.length-12);
}
console.log('PASS lunar table continuity and sequence:',table.length,'rows');
// Independent Gregorian enumeration, count the days between 1900-01-01 and 1970-01-01.
let n=-(70*365+17), total=0, idx=0, checks=0, holidays=0;
const event = {id:'qa', title:'Kỷ niệm', note:'âm lịch', type:'lunar', leap:false, repeat:true,
               color:'#7C3AED', policy:'skip', leapPolicy:'exact', exceptions:[]};
for(let y=1900;y<=2100;y++){
  const days = [31,(y%4===0 && y!==1900 && y!==2100)?29:28,31,30,31,30,31,31,30,31,30,31];
  for(let m=1;m<=12;m++) for(let d=1;d<=days[m-1];d++,n++,total++) {
    assert.equal(C.serial(y,m,d),n);
    assert.equal(C.fmt(n),[d,m,y].join('/'));
    while (table[idx+1][0]<=n) idx++;
    const [start,ly,lm,l,len] = table[idx];
    const ld=n-start+1;
    const a=C.lunar(n);
    assert.deepEqual([a.y,a.m,a.d,a.leap,a.len],[ly,lm,ld,!!l,len]);
    assert.equal(C.solar(ly,lm,ld,!!l),n);
    assert.equal(C.solar(ly,lm,len+1,!!l),null);
    const expected=[];
    if ((!l && lm===1 && ld<=3) || table[idx+1][0]===n+1 && table[idx+1][2]===1 && !table[idx+1][3])
      expected.push('tet');
    if(y>=2021){
      if(m===1 && d===1) expected.push('newyear');
      if(lm===3 && ld===10 && !l) expected.push('hung');
      if(m===4 && d===30) expected.push('victory');
      if(m===5 && d===1) expected.push('labour');
      if(m===9 && d===2) expected.push('national');
      if(y>=2026 && m===11 && d===24) expected.push('culture');
      if(y>=2027 && m===7 && d===27) expected.push('tribute');
    }
    assert.deepEqual(Array.from(C.holidays(n),h=>h.id).sort(),expected.sort());
    holidays+=expected.length;
    const e=C.normalize({...event,y:ly,m:lm,d:ld,leap:!!l});
    assert.equal(C.occurrence(e,ly),n);
    assert.equal(C.occurrence({...e,exceptions:[ly]},ly),null);
    assert.equal(C.occurrence(e,ly-1),null);
    for(const leapPolicy of (l?['exact','normal','prefer']:['exact'])){
      const leap=index.get(key(ly+1,lm,true)), base=index.get(key(ly+1,lm,false));
      const month = (!l || leapPolicy==='normal') ? base : (leapPolicy==='prefer'?(leap||base):leap);
      for(const policy of ['skip','last']){
        const next = !month || (policy==='skip' && month.len<ld) ? null : month.n+Math.min(ld,month.len)-1;
        assert.equal(C.occurrence({...e,policy,leapPolicy},ly+1),next===null || next>C.high ? null : next);
        checks++;
      }
    }
  }
}
assert.equal(total,73414);
assert.equal(C.high,n-1);
console.log('PASS',total,'dates,',holidays,'fixed holiday matches,',checks,'next-year lunar recurrence checks');
// Published Vietnamese reference dates from the original fixtures.
for(const [y,m,d,ly,lm,ld] of [[2022,4,10,2022,3,10],[2024,2,5,2023,12,26],[2024,2,18,2024,1,9],[2025,4,7,2025,3,10]]){
  assert.equal(C.solar(ly,lm,ld,false),C.serial(y,m,d));
}
console.log('PASS 4 independent published dates');
for(const zone of ['UTC','Pacific/Kiritimati','America/Los_Angeles','Asia/Ho_Chi_Minh']){
  process.env.TZ=zone;
  for(const [y,m,d] of [[2024,2,29],[2024,3,1],[2026,12,1],[2027,1,1],[2027,2,6]]){
    for(const offset of [-1,0,1]){
      clock=Date.UTC(y,m-1,d)-7*3600000+offset;
      assert.equal(C.today(),C.serial(y,m,d)-(offset<0));
    }
  }
}
console.log('PASS 60 UTC+7 midnight checks in four host zones');

const eves={29:0,30:0};
for(let y=1900; y<=2100; y++){
  const first=C.solar(y,1,1), eve=C.lunar(first-1);
  assert.equal(eve.m,12);
  assert.equal(eve.d,eve.len);
  eves[eve.d]++;
  for (let d=-2; d<=3; d++) {
    assert.equal(C.holidays(first+d).some(r=>r.id==='tet'),d>=-1 && d<=2);
  }
}
assert.equal(eves[29]+eves[30],201);
console.log('PASS 201 Tết windows. Last day of month 12:',eves);
