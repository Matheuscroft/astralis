import { DefaultAzureCredential, type TokenCredential } from '@azure/identity';
import { ErroDaAstra, linhaDeHoje, type Astra, type Mensagem } from './conversa.ts';

/**
 * A Astra real: um agente do Microsoft Foundry, chamado pela Responses API.
 *
 * Documentação conferida em 16/12/2026:
 * - endereço: https://learn.microsoft.com/azure/foundry/quickstarts/get-started-code
 * - papéis de acesso: https://learn.microsoft.com/azure/foundry/concepts/rbac-foundry
 * - endereço antigo, de "Agent Application": https://learn.microsoft.com/azure/foundry/agents/how-to/agent-applications
 *
 * O histórico vai inteiro em cada pedido, porque o endereço antigo não guarda conversa. Assim os dois funcionam.
 */
const ESCOPO = 'https://ai.azure.com/.default';
const ESPERA_MAXIMA = 90_000;
/** O gpt-oss-120b às vezes termina sem escrever nada. Perguntar de novo costuma resolver. */
const TENTATIVAS = 2;

export function astraDoFoundry(
  configurado: string,
  credencial: TokenCredential = new DefaultAzureCredential(),
  buscar: typeof fetch = fetch,
): Astra {
  const endereco = enderecoDoAgente(configurado);

  return async (conversa, agora) => {
    const chave = await credencial.getToken(ESCOPO).catch((erro: unknown) => {
      console.error('[astra] login do Azure:', (erro as Error).message);
      return null;
    });
    if (!chave) {
      throw new ErroDaAstra('O servidor não conseguiu entrar no Azure. Rode "az login" no terminal e tente de novo.');
    }

    for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
      let resposta: Response;
      try {
        resposta = await buscar(endereco, {
          method: 'POST',
          headers: { Authorization: `Bearer ${chave.token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ input: entrada(conversa, agora) }),
          signal: AbortSignal.timeout(ESPERA_MAXIMA),
        });
      } catch (erro) {
        console.error('[astra] conexão:', erro);
        throw new ErroDaAstra(
          (erro as Error).name === 'TimeoutError'
            ? 'A Astra demorou demais para responder. Tente de novo.'
            : 'Não foi possível chegar ao Foundry. Confira a internet e o endereço em ASTRA_ENDPOINT.',
        );
      }

      if (!resposta.ok) {
        console.error(`[astra] o Foundry respondeu ${resposta.status}:`, (await resposta.text()).slice(0, 2000));
        throw new ErroDaAstra(motivoDaRecusa(resposta.status));
      }

      const corpo: unknown = await resposta.json().catch(() => null);
      const texto = textoDaResposta(corpo);
      if (texto) return texto;
      console.error(`[astra] resposta sem texto (tentativa ${tentativa}):`, JSON.stringify(corpo)?.slice(0, 500));
    }
    throw new ErroDaAstra('A Astra respondeu sem texto. Tente perguntar de outro jeito.');
  };
}

/** Aceita o endereço com ou sem "/responses" no fim e completa a versão da API quando ela falta. */
export function enderecoDoAgente(configurado: string): string {
  let url: URL;
  try {
    url = new URL(configurado.trim());
  } catch {
    throw new Error('ASTRA_ENDPOINT não é um endereço válido. Veja o exemplo em .env.example.');
  }
  // O login do Azure vai junto no pedido, então ele só pode ir para o Foundry.
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.services.ai.azure.com')) {
    throw new Error('ASTRA_ENDPOINT precisa começar com https:// e terminar o domínio em .services.ai.azure.com.');
  }
  const caminho = url.pathname.replace(/\/+$/, '').replace(/\/responses$/, '');
  if (!/\/(agents\/[^/]+\/endpoint|applications\/[^/]+)\/protocols\/openai$/.test(caminho)) {
    throw new Error('ASTRA_ENDPOINT precisa ser o endereço do agente, e não o do projeto. Veja o exemplo em .env.example.');
  }
  url.pathname = `${caminho}/responses`;
  if (!url.searchParams.has('api-version')) {
    url.searchParams.set('api-version', caminho.includes('/applications/') ? '2025-11-15-preview' : 'v1');
  }
  return url.href;
}

function entrada(conversa: Mensagem[], agora: Date) {
  return conversa.map(({ de, texto }, i) => ({
    role: de === 'pessoa' ? 'user' : 'assistant',
    content: i === conversa.length - 1 ? `${linhaDeHoje(agora)}\n\n${texto}` : texto,
  }));
}

/**
 * Só a última mensagem do agente. Entre uma ferramenta e outra, o gpt-oss costuma escrever mensagens
 * de andamento ("Agora, consulto o catálogo..."), que não são a resposta.
 * Se a última veio vazia, o resultado é vazio: a mensagem de andamento não serve como resposta.
 * Também tira as marcas de citação do arquivo, como 【4:0†catalogo.pdf】 e [Catálogo](#13†source), e
 * parênteses sobrando nos links.
 */
export function textoDaResposta(corpo: unknown): string {
  const saida = (corpo as { output?: { type?: string; content?: { type?: string; text?: string }[] }[] } | null)?.output;
  if (!Array.isArray(saida)) return '';
  const mensagens = saida
    .filter((item) => item.type === 'message')
    .map((item) =>
      (item.content ?? [])
        .filter((parte) => parte.type === 'output_text')
        .map((parte) => parte.text ?? '')
        .join('')
        .replace(/\s*【[^】]*】/g, '')
        .replace(/\s*(\(\[[^\]]*\]\(#[^)]*\)\)|\[[^\]]*\]\(#[^)]*\))/g, '')
        .replace(/(\(\[[^\]]+\]\([^()\s]+\)\))\)+/g, '$1')
        .trim(),
    );
  return mensagens.at(-1) ?? '';
}

function motivoDaRecusa(status: number): string {
  if (status === 401) return 'O Azure não aceitou o login. Rode "az login" na conta que tem acesso ao agente.';
  if (status === 403) return 'Sua conta não tem permissão para conversar com o agente. Veja os papéis de acesso no README.';
  if (status === 404) return 'O agente não foi encontrado. Confira o endereço em ASTRA_ENDPOINT.';
  if (status === 429) return 'O agente atingiu o limite de uso. Espere um minuto e tente de novo.';
  return `O Foundry não conseguiu responder agora (erro ${status}). Tente de novo.`;
}
