import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import { criarAtendimento } from '../servidor/api.ts';
import { astraDoFoundry, enderecoDoAgente, textoDaResposta } from '../servidor/astra-foundry.ts';
import { lerConversa, linhaDeHoje } from '../servidor/conversa.ts';

const PROJETO = 'https://exemplo.services.ai.azure.com/api/projects/teste';
const AGENTE = `${PROJETO}/agents/Astra/endpoint/protocols/openai`;
const AGORA = new Date('2026-12-16T02:30:00Z');
const login = { getToken: async () => ({ token: 'token-de-teste', expiresOnTimestamp: 0 }) };

test('a data de hoje é a de Brasília, mesmo quando já virou o dia em UTC', () => {
  assert.equal(linhaDeHoje(AGORA), '[Hoje é terça-feira, 15/12/2026, 23:30, horário de Brasília.]');
});

test('o endereço aceita as duas formas do Foundry e recusa o resto', () => {
  assert.equal(enderecoDoAgente(AGENTE), `${AGENTE}/responses?api-version=v1`);
  assert.equal(enderecoDoAgente(`${AGENTE}/responses?api-version=v1`), `${AGENTE}/responses?api-version=v1`);
  assert.equal(
    enderecoDoAgente(`${PROJETO}/applications/Astra/protocols/openai/`),
    `${PROJETO}/applications/Astra/protocols/openai/responses?api-version=2025-11-15-preview`,
  );
  assert.throws(() => enderecoDoAgente(PROJETO), /endereço do agente/);
  assert.throws(() => enderecoDoAgente(AGENTE.replace('services.ai.azure.com', 'outro-site.com')), /services\.ai\.azure\.com/);
  assert.throws(() => enderecoDoAgente('Astra'), /válido/);
});

test('o pedido ao Foundry leva o login, o histórico e a data de hoje só na última mensagem', async () => {
  let enviado: { url: string; init: RequestInit } | undefined;
  const buscar = (async (url: string, init: RequestInit) => {
    enviado = { url, init };
    return Response.json({ output: [{ type: 'message', content: [{ type: 'output_text', text: 'Oi!' }] }] });
  }) as unknown as typeof fetch;

  const texto = await astraDoFoundry(AGENTE, login, buscar)(
    [{ de: 'pessoa', texto: 'Oi' }, { de: 'astra', texto: 'Olá!' }, { de: 'pessoa', texto: 'Qual é o próximo evento?' }],
    AGORA,
  );

  assert.equal(texto, 'Oi!');
  assert.equal((enviado!.init.headers as Record<string, string>).Authorization, 'Bearer token-de-teste');
  assert.deepEqual(JSON.parse(enviado!.init.body as string), {
    input: [
      { role: 'user', content: 'Oi' },
      { role: 'assistant', content: 'Olá!' },
      { role: 'user', content: `${linhaDeHoje(AGORA)}\n\nQual é o próximo evento?` },
    ],
  });
});

test('cada recusa do Foundry vira uma mensagem que diz o que fazer', async () => {
  const comStatus = (status: number) => (async () => new Response('{}', { status })) as unknown as typeof fetch;
  const perguntar = (buscar: typeof fetch, quem = login) =>
    astraDoFoundry(AGENTE, quem, buscar)([{ de: 'pessoa', texto: 'Oi' }], AGORA);
  await assert.rejects(perguntar(comStatus(401)), /az login/);
  await assert.rejects(perguntar(comStatus(403)), /permissão/);
  await assert.rejects(perguntar(comStatus(404)), /ASTRA_ENDPOINT/);
  await assert.rejects(perguntar(comStatus(429)), /limite/);
  await assert.rejects(perguntar(comStatus(500)), /erro 500/);
  const semLogin = { getToken: async () => Promise.reject(new Error('sem login')) };
  await assert.rejects(perguntar(comStatus(200), semLogin), /az login/);
});

test('as marcas de citação do arquivo saem do texto', () => {
  const corpo = { output: [{ type: 'file_search_call' }, { type: 'message', content: [{ type: 'output_text', text: 'Custa X 【4:0†catalogo.pdf】.' }] }] };
  assert.equal(textoDaResposta(corpo), 'Custa X.');
  const interna = { output: [{ type: 'message', content: [{ type: 'output_text', text: 'Custa X ([Catálogo, página 6](#13†source)).' }] }] };
  assert.equal(textoDaResposta(interna), 'Custa X.');
  assert.equal(textoDaResposta({ output: [] }), '');
});

test('resposta vazia do agente é pedida de novo uma vez, e só depois vira erro', async () => {
  const respostas = (textos: string[]) => {
    let vez = 0;
    const buscar = (async () =>
      Response.json({ output: [{ type: 'message', content: [{ type: 'output_text', text: textos[vez++] }] }] })) as unknown as typeof fetch;
    return { buscar, vezes: () => vez };
  };
  const perguntar = (buscar: typeof fetch) => astraDoFoundry(AGENTE, login, buscar)([{ de: 'pessoa', texto: 'Oi' }], AGORA);

  const segunda = respostas(['', 'Olá!']);
  assert.equal(await perguntar(segunda.buscar), 'Olá!');
  const nenhuma = respostas(['', '', 'tarde demais']);
  await assert.rejects(perguntar(nenhuma.buscar), /sem texto/);
  assert.equal(nenhuma.vezes(), 2);
});

test('a mensagem de andamento entre as ferramentas não aparece: só a resposta final', () => {
  // Mesma sequência de uma execução real do agente, em 16/12/2026.
  const mensagem = (text: string) => ({ type: 'message', content: [{ type: 'output_text', text }] });
  const corpo = {
    output: [
      { type: 'file_search_call' },
      { type: 'web_search_call' },
      mensagem('Agora, consulto o catálogo do Astralis (PDF): permita-me buscar no nosso catálogo...'),
      { type: 'file_search_call' },
      mensagem('O próximo marco é o solstício de verão ([site](http://site.com.br/))).'),
    ],
  };
  assert.equal(textoDaResposta(corpo), 'O próximo marco é o solstício de verão ([site](http://site.com.br/)).');
});

test('a conversa enviada começa e termina pela pessoa, e o vazio é recusado', () => {
  const longa = Array.from({ length: 31 }, (_, i) => ({ de: i % 2 ? 'astra' : 'pessoa', texto: `m${i}` }));
  const lida = lerConversa({ mensagens: longa });
  assert.equal(lida[0].de, 'pessoa');
  assert.equal(lida.at(-1)!.texto, 'm30');
  assert.ok(lida.length <= 20);
  for (const ruim of [null, {}, { mensagens: [] }, { mensagens: [{ de: 'pessoa', texto: ' ' }] }, { mensagens: [null] }]) {
    assert.throws(() => lerConversa(ruim));
  }
});

test('sem endereço configurado, a Astra simulada responde e não informa valores', async () => {
  const servidor = createServer((pedido, resposta) => {
    pedido.url = pedido.url!.replace(/^\/api/, '');
    void criarAtendimento('')(pedido, resposta);
  }).listen(0, '127.0.0.1');
  await new Promise((pronto) => servidor.once('listening', pronto));
  const base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;
  try {
    assert.deepEqual(await (await fetch(`${base}/modo`)).json(), { real: false });
    const perguntar = (tipo: string) =>
      fetch(`${base}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': tipo },
        body: JSON.stringify({ mensagens: [{ de: 'pessoa', texto: 'Quanto custa a experiência do solstício?' }] }),
      });
    const { texto } = (await (await perguntar('application/json')).json()) as { texto: string };
    assert.match(texto, /simulação/);
    assert.doesNotMatch(texto, /R\$/);
    assert.equal((await perguntar('text/plain')).status, 415);
  } finally {
    servidor.close();
  }
});
