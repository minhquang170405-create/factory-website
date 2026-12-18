import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.pdf': 'application/pdf' };
export async function startPreview(port = 0) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid preview port');
  const server = createServer(async (req, res) => {
    const route = req.url?.split('?', 1)[0];
    if (!/^(GET|HEAD)$/.test(req.method) || !route || !/^\/(?:(?:index\.html|site\.js)?|(?:en|ja|zh-hans|zh-hant)\/(?:index\.html)?|images\/[A-Za-z0-9_-]+\.(?:webp|jpg|svg)|brochure\/Brochure-DatVietHai-(?:VI|EN|CN|TW)\.pdf)$/.test(route)) {
      res.writeHead(404).end();
      return;
    }
    const file = join(root, route.endsWith('/') ? route + 'index.html' : route);
    try {
      const info = await stat(file);
      if (!info.isFile()) { res.writeHead(404).end(); return; }
      res.writeHead(200, { 'Content-Type': types[extname(file)], 'Content-Length': info.size, 'Cache-Control': 'no-store' });
      if (req.method === 'HEAD') res.end();
      else createReadStream(file).on('error', () => res.destroy()).pipe(res);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolve);
  });
  return { origin: 'http://127.0.0.1:' + server.address().port, close: () => new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
    server.closeAllConnections();
  }) };
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const preview = await startPreview(Number(process.argv[2] ?? 4173));
  console.log('Factory Website preview: ' + preview.origin);
}
