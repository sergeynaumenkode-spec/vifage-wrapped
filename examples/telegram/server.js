import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { verifyInitData } from './auth.js';
import { normalizeRecap } from '../../src/core.js';
import { fromAggregate } from './adapter.js';

const clientFiles = new Map([
  ['/', './index.html'], ['/client.js','./client.js'],
  ...['player','core','art','i18n','styles'].map(k => ['/src/'+k+'.js', '../../src/'+k+'.js'])
]);
function reply(res, status, value) {
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8'});
  res.end(JSON.stringify(value));
}

export function createTelegramApp({ botToken, loadRecap }) {
  if (typeof botToken !== 'string' || !botToken.trim() || typeof loadRecap !== 'function') {
    throw new TypeError('Configure botToken and loadRecap on the server');
  }
  const app = createServer(async (req,res) => {
    res.setHeader('Cache-Control','private, no-store');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self' https://telegram.org; style-src 'self' 'unsafe-inline'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'");
    const pathname = req.url.split('?')[0];
    try {
      if (req.method === 'GET' && clientFiles.has(pathname)) {
        const bytes = await readFile(new URL(clientFiles.get(pathname), import.meta.url));
        res.setHeader('Content-Type',pathname === '/' ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8');
        return res.end(bytes);
      }
      if (req.url !== '/api/wrapped') return reply(res,404,{error:'not_found'});
      if (req.method !== 'POST') return reply(res,405,{error:'method'});
      if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
        return reply(res,415,{error:'content_type'});
      }
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 20_000) return reply(res,413,{error:'size'});
        chunks.push(chunk);
      }
      let verified;
      try {
        const { initData } = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        verified = verifyInitData(initData,botToken);
      } catch {
        return reply(res,401,{error:'launch'});
      }
      // Never use a query parameter or client-supplied user id for this lookup.
      const raw = await loadRecap(verified.userId);
      if (!raw) return reply(res,404,{error:'no_recap'});
      return reply(res,200,normalizeRecap(raw));
    } catch { return reply(res,500,{error:'unavailable'}); }
  });
  app.requestTimeout = 15_000;
  return app;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.env.WRAPPED_EXAMPLE !== '1' || !process.env.BOT_TOKEN) {
    console.error('Example only: set WRAPPED_EXAMPLE=1 and BOT_TOKEN in the server environment. See docs/TELEGRAM.md.');
    process.exitCode = 1;
  } else {
    // This opt-in demo returns the same obviously fictional story for every verified launch.
    const demo = fromAggregate({
      period:{start:'2026-01-01',end:'2026-11-30'},
      days:['2026-03-20','2026-04-04','2026-04-05','2026-04-06','2026-11-15'],
      received:7, distinct:5
    });
    const loadRecap = () => ({...demo, name:'Демо', privacy:{...demo.privacy,name:true}});
    createTelegramApp({botToken:process.env.BOT_TOKEN,loadRecap})
      .listen(8789,'127.0.0.1',() => console.log('Fictional example at http://127.0.0.1:8789'));
  }
}
