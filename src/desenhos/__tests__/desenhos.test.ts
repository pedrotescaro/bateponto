import topicos from '../../conteudo/topicos.json';
import { cores } from '../../ui/tokens';
import { DESENHOS, desenhoDaMateria, desenhoDe } from '../desenhos';

test('cada anotação ganha a figurinha do assunto dela', () => {
  const casos = {
    'Tomar remédio às 8h': 'remedio',
    'Pagar a luz dia 10': 'conta',
    'Dentista sexta às 14h': 'dente',
    'Comprar pão amanhã': 'cesta',
    'Aniversário da vó 18/05': 'bolo',
    'Regar as plantas toda quarta': 'planta',
    'Ligar pra vó domingo': 'telefone',
  };
  for (const [texto, nome] of Object.entries(casos)) expect([texto, desenhoDe(texto)]).toEqual([texto, nome]);
});

test('sem assunto conhecido, lembrete vira sino e matéria vira livro', () => {
  expect(desenhoDe('xyz')).toBe('sino');
  expect(desenhoDaMateria('Matéria nova')).toBe('livro');
});

test('toda matéria do catálogo tem uma figurinha que existe', () => {
  const nomes = [...JSON.stringify(topicos).matchAll(/"nome":"([^"]+)"/g)].map((m) => m[1]);
  expect(nomes.length).toBeGreaterThan(5);
  for (const nome of nomes) expect(DESENHOS).toHaveProperty(desenhoDaMateria(nome));
});

test('as figurinhas só usam cores do app', () => {
  const paleta = new Set([...Object.values(cores).flatMap((c) => (typeof c === 'string' ? [c.toLowerCase()] : [])), '#dd9738', '#b93a60', '#8f2748', '#fff8df']);
  const fora = Object.entries(DESENHOS).flatMap(([nome, d]) => [d.fundo, ...d.formas.map((f) => f.cor)].filter((c) => !paleta.has(c.toLowerCase())).map((c) => `${nome} ${c}`));
  expect(fora).toEqual([]);
});
