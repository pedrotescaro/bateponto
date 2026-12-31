// Abre o app no celular pelo Wi-Fi. Com VPN ou WSL ligados o Expo pode pôr o endereço errado no QR, então ele vai escolhido aqui.
import { spawn } from 'node:child_process';
import { networkInterfaces } from 'node:os';

const redes = Object.entries(networkInterfaces()).flatMap(([nome, lista]) =>
  lista.filter((r) => r.family === 'IPv4' && !r.internal).map((r) => ({ nome, ip: r.address })));
const rede = redes.find((r) => /^(wi-?fi|wlan|en0)/i.test(r.nome)) ?? redes.find((r) => /^(ethernet|eth|en)/i.test(r.nome));
if (!rede) {
  console.error('Não achei o Wi-Fi. Conecta o computador na mesma rede do celular e tenta de novo.');
  process.exit(1);
}
console.log(`Rede ${rede.nome}. Se o QR não abrir, digita no Expo Go: exp://${rede.ip}:8090`);
spawn('npx expo start --go --lan --port 8090', {
  shell: true,
  stdio: 'inherit',
  env: { ...process.env, REACT_NATIVE_PACKAGER_HOSTNAME: rede.ip },
}).on('exit', (c) => process.exit(c ?? 0));
