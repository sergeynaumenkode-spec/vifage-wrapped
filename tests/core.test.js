import test from 'node:test';
import assert from 'node:assert/strict';
import { readPeriod, normalizeRecap, summarizeDays, mediaURL, posterData, storyOrder } from '../src/core.js';
import { vocabulary } from '../src/i18n.js';
import { sampleRecap } from '../demo/data.js';

const period={start:'2024-02-01',end:'2024-03-02'};
const base={version:1,period};
const bad=input => assert.throws(() => normalizeRecap({...base,...input}),TypeError);

test('inclusive clipped month capacities, leap years, no fabricated December',() => {
  assert.deepEqual(readPeriod(period).capacities,[29,2]);
  assert.equal(readPeriod({start:'2024-01-01',end:'2024-12-31'}).days,366);
  assert.deepEqual(readPeriod({start:'2026-03-22',end:'2026-03-27'}).capacities,[6]);
  assert.equal(normalizeRecap(sampleRecap()).months.length,11);
});

test('rejects invalid dates, reversed spans and different years',() => {
  for(const [start,end] of [['2026-02-29','2026-03-01'],['2024-04-04','2024-04-01'],
    ['2024-01-01','2025-01-01'],['2024-2-02','2024-02-15']]) bad({period:{start,end}});
  bad({dates:['2024-04-02']});
  bad({firstDay:'2024-03-03'});
});

test('unsorted duplicates, first tied streak and month boundary',() => {
  const values=['2024-03-01','2024-02-02','2024-02-29','2024-02-01','2024-02-29'];
  const d=summarizeDays(period,values);
  assert.deepEqual(d.months,[3,1]);
  assert.equal(d.activeDays,4);
  assert.deepEqual(d.streak,{length:2,start:'2024-02-01',end:'2024-02-02'});
  assert.equal(normalizeRecap({...base,dates:values}).firstDay,'2024-02-01');
  assert.equal(normalizeRecap({...base,dates:values.slice(0,3)}).streak.end,'2024-03-01');
});

test('null is missing, never zero; totals are derived only from complete rows',() => {
  assert.equal(normalizeRecap({...base,months:[4,null]}).activeDays,undefined);
  assert.equal(normalizeRecap({...base,months:[4,0]}).activeDays,4);
  assert.deepEqual(storyOrder({...base,months:[null,null]}),['cover','empty','final']);
  assert.deepEqual(storyOrder({...base,months:[0,0]}),['cover','calendar','final']);
  bad({months:[8,null],activeDays:11});
  bad({months:[8,2],activeDays:8});
  bad({months:[4]});
  bad({months:[0,3]});
  bad({months:[0,-1]});
  bad({months:[1.1,2]});
});

test('contradictory dates, streaks and counts fail closed',() => {
  bad({dates:['2024-02-01'],activeDays:2});
  bad({dates:[],streak:{length:2}});
  bad({activeDays:0,streak:{length:1}});
  bad({activeDays:2,streak:{length:2,start:'2024-02-02',end:'2024-02-05'}});
  bad({streak:{length:2,start:'2024-02-02'}});
  bad({cards:{distinct:8,received:2}});
  bad({privacy:{rank:true},rank:{place:4,total:3}});
  bad({version:2});
  bad({privacy:{name:'true'}});
  bad({highlights:Array(9).fill({title:'No',value:1})});
  bad({cards:{items:Array(25).fill({title:'No'})}});
});

test('defaults strip identity, rank, media, identifiers and unexpected fields',() => {
  const safe=normalizeRecap({...base,telegramId:'private',token:'private',name:'private',
    cards:{items:[{title:'Leaf',image:'private',backImage:'private',id:'private'}]},
    rank:{place:1,label:'private'},highlights:[{title:'Music',value:3,image:'private'}]});
  assert.equal(JSON.stringify(safe).includes('private'),false);
  assert.equal(safe.cards.items[0].title,'Leaf');
  assert.equal(posterData(safe),null);
  const hidden=normalizeRecap({...sampleRecap(),privacy:{cards:false,highlights:false}});
  assert.equal(hidden.cards,undefined);
  assert.equal(hidden.highlights,undefined);
  assert.deepEqual(storyOrder(hidden),['cover','first','calendar','streak','final']);
});

test('the poster is an allowlist, not a redacted screenshot',() => {
  const raw={...base,activeDays:9,privacy:{name:true,rank:true,images:true,export:true},
    name:'private',rank:{place:1,label:'private'},cards:{received:12,items:[{title:'private',image:'private'}]},
    highlights:[{title:'private',value:9001}]};
  assert.deepEqual(posterData(raw),{period,metrics:[['activeDays',9],['received',12]]});
  assert.equal(posterData({...base,privacy:{export:true}}),null);
});

test('same-origin relative images by default; custom resolver must use HTTPS off-origin',() => {
  const origin='https://example.test/recap/';
  assert.equal(mediaURL('../a.png',origin),'https://example.test/a.png');
  assert.equal(mediaURL('/image.png',origin),'https://example.test/image.png');
  for(const src of ['//example.org/p.png','https://example.test/image.png','data:image/png;base64,abc',
    'javascript:void(0)','blob:abc','file:///book','http://example.test','\\evil.test/image.jpg',' https://a.test/p']) {
    assert.equal(mediaURL(src,origin),null);
  }
  assert.equal(mediaURL('flower',origin,key=>'https://images.example.test/'+key),'https://images.example.test/flower');
  assert.equal(mediaURL('a',origin,()=>'http://images.example.test/a'),null);
  assert.equal(mediaURL('a',origin,()=>{throw new Error('not available');}),null);
});

test('all examples normalize idempotently; partial and empty stories skip absent chapters',() => {
  for(const mode of ['full','compact','empty']) {
    const raw=sampleRecap(mode);
    const copy=structuredClone(raw);
    const d=normalizeRecap(raw);
    assert.deepEqual(normalizeRecap(d),d);
    assert.deepEqual(raw,copy);
    assert.deepEqual(storyOrder(d),storyOrder(raw));
  }
  assert.equal(storyOrder(sampleRecap()).length,9);
  assert.equal(storyOrder(sampleRecap('compact')).includes('rare'),false);
  assert.deepEqual(storyOrder(base),['cover','empty','final']);
});

test('English/Russian plurals and UTC dates are independent of device offset', () => {
  const ru=vocabulary('ru');
  assert.deepEqual([1,2,5,11,21,23].map(n=>ru.dayWord(n)),['день','дня','дней','дней','день','дня']);
  assert.equal(vocabulary('en').dayWord(1),'day');
  assert.equal(vocabulary('en').dayWord(2,true),'active days');
  assert.equal(vocabulary('en').dayWord(2),'days');
  assert.match(ru.date('2024-02-29'),/^29 /);
  assert.throws(()=>vocabulary('xx'),RangeError);
});
