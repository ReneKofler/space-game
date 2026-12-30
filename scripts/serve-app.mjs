import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../dist/orbita/browser/', import.meta.url)));
const host = '127.0.0.1';
const port = 4201;
const mime = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.json':'application/json',
  '.webmanifest':'application/manifest+json', '.svg':'image/svg+xml',
  '.png':'image/png', '.jpg':'image/jpeg', '.woff2':'font/woff2', '.pdf':'application/pdf'
};

try {
  await readFile(resolve(root,'index.html'));
  await readFile(resolve(root,'ngsw.json'));
} catch {
  console.error('Bitte zuerst npm run build ausführen.');
  process.exit(1);
}

createServer(async (request,response) => {
  try {
    const path = decodeURIComponent(new URL(request.url,`http://${host}:${port}`).pathname);
    const file = resolve(root,'.' + (path === '/' ? '/index.html' : path));
    if (!file.startsWith(root + sep)) {
      response.writeHead(404).end();
      return;
    }
    const content = await readFile(file);
    response.writeHead(200,{
      'Content-Type':mime[extname(file)] ?? 'application/octet-stream',
      'Cache-Control':'no-cache'
    }).end(content);
  } catch {
    response.writeHead(404).end();
  }
}).listen(port,host,() => console.log(`Installierbare Orbita-App unter http://${host}:${port}/`));

