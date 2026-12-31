// Leva pro site as contas, o Tico, os desenhos e os dados do app, sem os tipos.
// O site não tem cópia escrita à mão: mudou no app, rode `npm run site:gera`.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { basename } from 'node:path';

const PASTA = 'site/js/app';
const ARQUIVOS = [
  'src/ui/tokens.ts',
  'src/tico/desenho.ts',
  'src/tico/movimento.ts',
  'src/desenhos/desenhos.ts',
  'src/dominio/datas.ts',
  'src/dominio/estudo.ts',
  'src/dominio/lembretes.ts',
  'src/dominio/entende.ts',
  'src/dominio/plano.ts',
  'src/lembretes/frases.ts',
];
const AVISO = (de) => `// Gerado de ${de} por scripts/gera-site.mjs. Não edite aqui.\n`;
const conhecidos = new Set(ARQUIVOS.map((a) => basename(a, '.ts')));

mkdirSync(PASTA, { recursive: true });
for (const arquivo of ARQUIVOS) {
  const js = stripTypeScriptTypes(readFileSync(arquivo, 'utf8'))
    .replace(/from '(?:@\/[\w/]+\/|\.\/)([\w-]+)'/g, (_, nome) => {
      if (!conhecidos.has(nome)) throw new Error(`${arquivo} usa ${nome}, que não vai pro site`);
      return `from './${nome}.js'`;
    })
    .replace(/^\s*'worklet';\n/gm, '')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n');
  writeFileSync(`${PASTA}/${basename(arquivo, '.ts')}.js`, AVISO(arquivo) + js);
}

const le = (nome) => JSON.parse(readFileSync(`src/conteudo/${nome}.json`, 'utf8'));
const topicos = le('topicos');
/** Só o que as cenas usam: o Enem e a FUVEST. */
const PROVAS = [
  ['enem', ''],
  ['fuvest', ''],
];
const provas = PROVAS.map(([id, cargo]) => {
  const { nome, banca, data, ultima } = le('provas').find((p) => p.id === id);
  const { fonte, cargos } = topicos.find((t) => t.prova === id);
  return { id, nome, banca, data, ultima, cargo, fonte, materias: cargos.find((c) => c.nome === cargo).materias };
});
const caiu = le('caiu').filter((c) => PROVAS.some(([id]) => id === c.prova)).map((c) => ({ ...c, assuntos: c.assuntos.map(({ nome, parte }) => ({ nome, parte })) }));
writeFileSync(`${PASTA}/conteudo.js`, `${AVISO('src/conteudo')}export const PROVAS = ${JSON.stringify(provas)};\nexport const CAIU = ${JSON.stringify(caiu)};\n`);
console.log(`${ARQUIVOS.length + 1} arquivos em ${PASTA}`);

// WhatsApp e redes só mostram a prévia do link com o endereço inteiro da imagem: npm run site:gera -- https://seu-endereco
const endereco = process.argv[2];
if (endereco) {
  const imagem = new URL('previa.png', new URL(endereco).href.replace(/\/?$/, '/')).href;
  const pagina = readFileSync('site/index.html', 'utf8');
  writeFileSync('site/index.html', pagina.replace(/(<meta property="og:image" content=")[^"]*/, `$1${imagem}`));
  console.log(`prévia do link em ${imagem}`);
}
