// Loopback-only preview. Explicit file allowlist; never serve the project root.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const allowed = new Set([
  'index.html','demo/main.js','demo/data.js','src/core.js','src/player.js',
  'src/styles.js','src/i18n.js','src/art.js','schema.json'
]);
export function previewServer() {
  return createServer(async (req,res) => {
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; base-uri 'none'");
    const pathname=req.url.split('?')[0];
    const file=pathname==='/' ? 'index.html':pathname.slice(1);
    if (!allowed.has(file) || !['HEAD','GET'].includes(req.method)) {
      res.writeHead(404);
      return res.end('Not found');
    }
    try {
      const body=await readFile(new URL('../'+file,import.meta.url));
      const type=file.endsWith('.html')?'text/html':file.endsWith('.json')?'application/json':'text/javascript';
      res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});
      res.end(req.method==='HEAD'?undefined:body);
    } catch { res.writeHead(500); res.end(); }
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port=Number(process.env.PORT ?? 4173);
  previewServer().listen(port,'127.0.0.1',() => console.log('Demo: http://127.0.0.1:'+port));
}
