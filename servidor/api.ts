import { readFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { astraDoFoundry } from './astra-foundry.ts';
import { astraSimulada } from './astra-simulada.ts';
import { ErroDaAstra, lerConversa } from './conversa.ts';

const CORPO_MAXIMO = 200_000;

/**
 * O servidor entre a tela e o agente. Roda dentro do Vite, para o app abrir com um comando só.
 * Com ASTRA_ENDPOINT preenchido responde o agente do Foundry; vazio, a Astra simulada.
 */
export function servidorDaAstra(endpoint?: string): Plugin {
  const atender = criarAtendimento(endpoint);
  return {
    name: 'servidor-da-astra',
    configureServer: ({ middlewares }) => void middlewares.use('/api', atender),
    configurePreviewServer: ({ middlewares }) => void middlewares.use('/api', atender),
  };
}

export function criarAtendimento(endpoint?: string) {
  const real = Boolean(endpoint?.trim());
  const astra = real
    ? astraDoFoundry(endpoint!)
    : astraSimulada(JSON.parse(readFileSync(new URL('../src/calendario.json', import.meta.url), 'utf8')));

  return async (pedido: IncomingMessage, resposta: ServerResponse) => {
    const responder = (status: number, corpo: object) => {
      resposta.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      resposta.end(JSON.stringify(corpo));
    };

    if (pedido.method === 'GET' && pedido.url === '/modo') return responder(200, { real });
    if (pedido.method !== 'POST' || pedido.url !== '/chat') return responder(404, { erro: 'Endereço não encontrado.' });
    // Exigir JSON impede que outro site, aberto no mesmo navegador, use este servidor às escondidas.
    if (!pedido.headers['content-type']?.startsWith('application/json')) {
      return responder(415, { erro: 'O pedido precisa ser JSON.' });
    }

    try {
      responder(200, { texto: await astra(lerConversa(await lerJson(pedido)), new Date()) });
    } catch (erro) {
      if (erro instanceof ErroDaAstra) return responder(502, { erro: erro.message });
      console.error('[astra]', erro);
      responder(500, { erro: 'Algo deu errado no servidor do Astralis. Tente de novo.' });
    }
  };
}

async function lerJson(pedido: IncomingMessage): Promise<unknown> {
  const partes: Buffer[] = [];
  let tamanho = 0;
  for await (const parte of pedido) {
    tamanho += parte.length;
    if (tamanho > CORPO_MAXIMO) throw new ErroDaAstra('A conversa ficou longa demais. Comece uma nova.');
    partes.push(parte);
  }
  try {
    return JSON.parse(Buffer.concat(partes).toString('utf8'));
  } catch {
    return null;
  }
}
