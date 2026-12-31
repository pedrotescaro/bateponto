// Abre o site em http://localhost:4173, sem dependência nenhuma.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const PASTA = resolve('site');
const PORTA = Number(process.env.PORT ?? 4173);
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

createServer(async (pedido, resposta) => {
  const caminho = decodeURIComponent(new URL(pedido.url, 'http://x').pathname);
  const arquivo = resolve(PASTA, `.${caminho.endsWith('/') ? `${caminho}index.html` : caminho}`);
  if (!arquivo.startsWith(PASTA + sep)) return resposta.writeHead(403).end();
  try {
    const corpo = await readFile(arquivo);
    resposta.writeHead(200, { 'Content-Type': TIPOS[extname(arquivo)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }).end(corpo);
  } catch {
    resposta.writeHead(404).end('Não achei.');
  }
}).listen(PORTA, '127.0.0.1', () => console.log(`Site em http://localhost:${PORTA}`));
