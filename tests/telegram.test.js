import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { once } from 'node:events';
import { verifyInitData, wrappedKeyboard, registerWrapped } from '../examples/telegram/auth.js';
import { createTelegramApp } from '../examples/telegram/server.js';
import { fromAggregate, sqliteLoader } from '../examples/telegram/adapter.js';

const secret='intentionally-not-a-live-token';
const period={start:'2024-01-01',end:'2024-01-31'};
const initial=1700000000;
function launch({ now=initial, user={id:123}, signed=true }={}) {
  const params=new URLSearchParams({user:JSON.stringify(user),auth_date:String(now),query_id:'fake + / &' });
  if(signed) params.set('signature','synthetic');
  const body=[...params].map(([k,v])=>k+'='+v).sort().join('\n');
  const key=createHmac('sha256','WebAppData').update(secret).digest();
  params.set('hash',createHmac('sha256',key).update(body).digest('hex'));
  return params.toString();
}
test('checks a Telegram launch with or without the optional signature field',() => {
  for (const signed of [true,false]) {
    const ok=verifyInitData(launch({signed}),secret,{now:initial+2});
    assert.deepEqual(ok,{userId:'123',authDate:initial});
  }
});

test('rejects forged, duplicate, stale and malformed credentials',() => {
  for (const value of [launch().replace('123','456'), launch()+'&auth_date='+initial,
    launch({now:initial-301}),launch({now:initial+31}),launch({user:{id:-2}}),
    launch({user:{id:'123'}}),launch({user:null}),'user=%7B%7D','x'.repeat(17000)]) {
    assert.throws(()=>verifyInitData(value,secret,{now:initial}),/Invalid Telegram launch/);
  }
  assert.throws(()=>verifyInitData(launch(),'wrong',{now:initial}));
  assert.throws(()=>verifyInitData(launch(),secret,{now:initial,maxAge:Infinity}));
});

test('private-chat keyboard requires an HTTPS Web App',() => {
  assert.deepEqual(wrappedKeyboard('https://example.test/','Recap'),{
    inline_keyboard:[[{text:'Recap',web_app:{url:'https://example.test/'}}]]
  });
  assert.throws(()=>wrappedKeyboard('http://example.test'));
  assert.throws(()=>wrappedKeyboard('https://name:password@example.test'));
});

test('adapter omits individual dates; SQL parameters are scoped to one owner and period',() => {
  const args=[];
  const db={prepare:sql=>{
    assert.equal((sql.match(/\?/g)||[]).length,3);
    return {
      all(...params){args.push(params);return [{day:'2024-01-03'},{day:'2024-01-04'}];},
      get(...params){args.push(params);return {received:4,distinct_count:2};}
    };
  }};
  const recap=sqliteLoader(db,period)('42');
  assert.deepEqual(args,[['42',period.start,period.end],['42',period.start,period.end]]);
  assert.equal(recap.dates,undefined);
  assert.deepEqual(recap.streak,{length:2,start:'2024-01-03',end:'2024-01-04'});
  assert.deepEqual(recap.cards,{received:4,distinct:2});
});

test('in-memory SQLite integration scopes owners and date ranges',async t=>{
  let sqlite;
  try {sqlite=await import('node:sqlite');} catch {return t.skip('node:sqlite needs Node 22.13+');}
  const db=new sqlite.DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec("CREATE TABLE activity_days (owner_id TEXT, day TEXT);" +
    "CREATE TABLE awards (owner_id TEXT, day TEXT, card_id TEXT NOT NULL);" +
    "INSERT INTO activity_days VALUES ('a','2024-01-04'),('b','2024-01-05'),('a','2024-03-01');" +
    "INSERT INTO awards VALUES ('a','2024-01-04','m'),('a','2024-01-04','m'),('b','2024-01-04','x');");
  const actual=sqliteLoader(db,period)('a');
  assert.equal(actual.activeDays,1);
  assert.deepEqual(actual.cards,{received:2,distinct:1});
  assert.equal(sqliteLoader(db,period)('nobody').cards.received,0);
});

test('authenticated HTTP response can only use the signed owner; no server files or secrets are served',async t=>{
  const lookups=[];
  const server=createTelegramApp({botToken:secret,loadRecap:async who=>{
    lookups.push(who);
    return {...fromAggregate({period,days:['2024-01-02']}),private:'secret',name:'hidden'};
  }});
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const url='http://127.0.0.1:'+server.address().port;
  const post=payload=>fetch(url+'/api/wrapped',{method:'POST',
    headers:{'content-type':'application/json'},body:JSON.stringify(payload)});
  for(const path of ['/auth.js','/server.js','/.env','/src/../server.js','/api/wrapped?user=42']) {
    assert.equal((await fetch(url+path)).status,404);
  }
  for(const path of ['/','/client.js','/src/player.js','/src/core.js','/src/styles.js','/src/art.js','/src/i18n.js']) {
    const response=await fetch(url+path);
    assert.equal(response.status,200);
    assert.equal((await response.text()).includes(secret),false);
  }
  assert.equal((await fetch(url+'/api/wrapped')).status,405);
  assert.equal((await post({userId:'999'})).status,401);
  assert.equal((await post({initData:launch()})).status,401);
  assert.equal((await post({initData:'x'.repeat(25000)})).status,413);
  const result=await post({userId:'999',initData:launch({now:Math.floor(Date.now()/1000)})});
  assert.equal(result.status,200);
  assert.match(result.headers.get('cache-control'),/no-store/);
  const payload=await result.json();
  assert.equal(payload.private,undefined);
  assert.equal(payload.name,undefined);
  assert.deepEqual(lookups,['123']);
});

test('/wrapped registers once and only replies in a private chat', async () => {
  const replies=[];
  let handle;
  const bot={command(cmd,fn){assert.equal(cmd,'wrapped');handle=fn;}};
  registerWrapped(bot,{url:'https://example.test/recap/',label:'Open',message:'Your year'});
  const reply=(...args)=>{replies.push(args);};
  await handle({chat:{type:'supergroup'},reply});
  assert.equal(replies.length,0);
  await handle({chat:{type:'private'},reply});
  assert.deepEqual(replies,[['Your year',{reply_markup:wrappedKeyboard('https://example.test/recap/','Open')}]]);
});
