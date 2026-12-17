import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gerarCalendario, noiteDoPico, picoDaChuva } from '../calendario/gerar.ts';
import { CHUVAS } from '../calendario/meteoros.ts';
import { calendarioEmTexto } from '../calendario/texto.ts';
import type { Calendario } from '../calendario/tipos.ts';
import { proximosEventos } from '../src/proximos.ts';

const ler = (caminho: string) => readFileSync(new URL(`../${caminho}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const salvo: Calendario = JSON.parse(ler('src/calendario.json'));
const calendario = gerarCalendario('2026-12-16', 18);

const achar = (tipo: string, data: string) => {
  const achado = calendario.fenomenos.find((f) => f.tipo === tipo && f.data === data);
  assert.ok(achado, `faltou ${tipo} em ${data}`);
  return achado;
};
const naCidade = (tipo: string, data: string, cidade: string) =>
  achar(tipo, data).cidades!.find((c) => c.cidade === cidade)!;

test('horários conferidos, em Brasília', () => {
  for (const [tipo, data, hora, nome] of [
    ['solsticio', '2026-12-21', '17:50', 'Solstício de verão'],
    ['lua-cheia', '2026-12-23', '22:28', 'Lua cheia'],
    ['lua-nova', '2027-01-07', '17:25', 'Lua nova'],
    ['eclipse-solar', '2027-02-06', '12:59', 'Eclipse solar anular'],
    ['eclipse-lunar', '2027-02-20', '20:12', 'Eclipse lunar penumbral'],
  ] as const) {
    const f = achar(tipo, data);
    assert.equal(f.instante, `${data}T${hora}:00-03:00`);
    assert.equal(f.nome, nome);
  }
});

test('a lista está em ordem, sem repetição, e cobre 18 meses', () => {
  const instantes = calendario.fenomenos.map((f) => f.instante);
  assert.deepEqual(instantes, [...instantes].sort());
  assert.equal(new Set(calendario.fenomenos.map((f) => f.id)).size, calendario.fenomenos.length);
  assert.equal(calendario.fim, '2028-06-16');
  const quantos = (tipo: string) => calendario.fenomenos.filter((f) => f.tipo === tipo).length;
  assert.equal(quantos('lua-nova'), 18);
  assert.equal(quantos('lua-cheia'), 19);
  assert.equal(quantos('solsticio'), 3);
  assert.equal(quantos('equinocio'), 3);
});

test('as noites de pico das chuvas seguem a tabela da IMO para 2027', () => {
  // Tabela 5 do calendário de 2027 da IMO: máximos em 4/1, 23/4, 6/5, 31/7, 13/8, 22/10, 18/11, 14/12 e 23/12 (UT).
  // Aqui vai o dia em que começa, no Brasil, a noite mais próxima de cada máximo.
  const esperado: Record<string, string> = {
    quadrantideas: '2027-01-03',
    lirideas: '2027-04-22',
    'eta-aquarideas': '2027-05-05',
    'delta-aquarideas-do-sul': '2027-07-31',
    perseidas: '2027-08-12',
    orionideas: '2027-10-21',
    leonideas: '2027-11-17',
    geminideas: '2027-12-14',
    ursideas: '2027-12-22',
  };
  for (const chuva of CHUVAS) assert.equal(noiteDoPico(picoDaChuva(chuva, 2027)), esperado[chuva.id], chuva.nome);
});

test('eclipse solar de 06/02/2027: parcial nas cidades, com a cobertura publicada por outras fontes', () => {
  // orbitalradar.com: São Paulo com 78%, início 11:31 e máximo 13:21. absoluteeclipse.eu: Recife com 70,9%.
  const saoPaulo = naCidade('eclipse-solar', '2027-02-06', 'São Paulo');
  assert.equal(saoPaulo.detalhe, 'parcial, das 11:31 às 14:59, máximo às 13:21 com 78% do Sol coberto');
  assert.match(naCidade('eclipse-solar', '2027-02-06', 'Recife').detalhe, /71% do Sol coberto/);
});

test('eclipse fora do céu das cidades não é dado como visível', () => {
  assert.ok(achar('eclipse-solar', '2027-08-02').cidades!.every((c) => !c.visivel));
  assert.ok(achar('eclipse-lunar', '2027-07-18').cidades!.every((c) => !c.visivel));
});

test('chuvas do norte do céu: Ursídeas em nenhuma cidade, Quadrântidas só no Nordeste', () => {
  assert.ok(achar('meteoros', '2026-12-22').cidades!.every((c) => !c.visivel));
  assert.equal(naCidade('meteoros', '2027-01-03', 'São Paulo').visivel, false);
  assert.equal(naCidade('meteoros', '2027-01-03', 'Recife').visivel, true);
});

test('os cartões trazem os quatro próximos que dão para ver ou viver', () => {
  const nomes = proximosEventos(calendario.fenomenos, new Date('2026-12-16T12:00:00-03:00')).map((f) => f.nome);
  assert.deepEqual(nomes, ['Solstício de verão', 'Lua cheia', 'Chuva de meteoros Quadrântidas', 'Lua nova']);
});

test('um evento fica nos cartões até o fim do seu dia', () => {
  const primeiro = (momento: string) => proximosEventos(calendario.fenomenos, new Date(momento))[0].nome;
  assert.equal(primeiro('2026-12-21T23:30:00-03:00'), 'Solstício de verão');
  assert.equal(primeiro('2026-12-22T00:10:00-03:00'), 'Lua cheia');
  assert.equal(primeiro('2027-01-04T02:00:00-03:00'), 'Chuva de meteoros Quadrântidas');
});

test('eclipse solar invisível não vira cartão; eclipse lunar vira, porque tem experiência online', () => {
  const nomes = proximosEventos(calendario.fenomenos, new Date('2027-07-18T08:00:00-03:00'), 6).map((f) => f.nome);
  assert.ok(nomes.includes('Eclipse lunar penumbral'));
  assert.ok(!nomes.includes('Eclipse solar total'));
});

test('cartões e gabarito usam a mesma lista, e ela não foi editada à mão', () => {
  assert.deepEqual(salvo, gerarCalendario(salvo.inicio, 18));
  assert.equal(ler('docs/gabarito-do-ceu.txt'), calendarioEmTexto(salvo));
});

test('o prompt do agente não traz datas: quem acha é a busca na web', () => {
  const prompt = ler('docs/prompt-da-astra.txt');
  assert.doesNotMatch(prompt, /\b20\d\d\b|\b\d{1,2}\/\d{1,2}\b/);
  assert.match(prompt, /Web Search/);
});
