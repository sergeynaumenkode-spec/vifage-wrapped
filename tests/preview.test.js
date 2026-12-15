import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { Script } from 'node:vm';
import { previewServer } from '../tools/server.js';
import { buildHTML } from '../tools/build.js';

test('standalone demo contains a parsable script and no external network dependencies',async()=>{
  const html=await buildHTML();
  assert.equal(html,await buildHTML());
  assert.doesNotMatch(html,/<script[^>]*src=|<link[^>]*href=|<img[^>]*src=|\bfetch\s*\(/i);
  assert.doesNotMatch(html,/BOT_TOKEN|verifyInitData/);
  const code=html.match(/<script>([\s\S]*)<\/script>/)[1];
  assert.doesNotThrow(()=>new Script(code));
});
test('demo only exposes static assets and the public schema',async t=>{
  const server=previewServer();
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const url='http://127.0.0.1:'+server.address().port;
  for(const path of ['/','/demo/main.js','/demo/data.js','/schema.json','/src/core.js','/src/player.js']) {
    const response=await fetch(url+path);
    assert.equal(response.status,200);
    assert.match(response.headers.get('content-security-policy'),/script-src 'self'/);
    assert.ok((await response.text()).length>100);
  }
  for (const path of ['/.git/config','/.env','/examples/telegram/server.js','/package.json']) {
    assert.equal((await fetch(url+path)).status,404);
  }
});
