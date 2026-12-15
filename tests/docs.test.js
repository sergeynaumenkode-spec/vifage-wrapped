import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { Script } from 'node:vm';
import { normalizeRecap } from '../src/core.js';

const file = name=>new URL('../'+name, import.meta.url);

test('documentation links resolve locally and public example JSON normalizes',async()=>{
  for (const name of ['README.md','CONTRIBUTING.md','SECURITY.md','docs/API.md','docs/RU.md','docs/TELEGRAM.md']) {
    const path=file(name);
    const docs=await readFile(path,'utf8');
    for (const [,url] of docs.matchAll(/\]\(([^)]+)\)/g)) {
      if (/^(?:https?:|#)/.test(url)) continue;
      await access(new URL(url,path));
    }
    for (const [,json] of docs.matchAll(/\x60{3}json\n([\s\S]*?)\n\x60{3}/g)) {
      const obj=JSON.parse(json);
      if(obj.version) assert.equal(normalizeRecap(obj).version,1);
    }
  }
});

test('both quickstart HTML snippets produce valid recap data',async()=>{
  for (const name of ['README.md','docs/RU.md']) {
    const docs=await readFile(file(name),'utf8');
    const js=docs.match(/<script type="module">([\s\S]*?)<\/script>/)[1].replace(/^\s*import [^\n]*/m,'');
    let mounted=false;
    const script=new Script(js);
    script.runInNewContext({
      document:{querySelector(){return {};}},
      mountWrapped(_target,raw,options) {
        mounted=true;
        assert.equal(normalizeRecap(raw).version,1);
        assert.equal(options.locale,name==='README.md'?'en':'ru');
      }
    },{timeout:1000});
    assert.ok(mounted);
  }
});
