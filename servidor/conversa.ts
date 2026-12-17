/** O que a tela e o servidor trocam. */
export interface Mensagem {
  de: 'pessoa' | 'astra';
  texto: string;
}

/** Erro que pode aparecer na tela: diz o que houve e o que fazer. */
export class ErroDaAstra extends Error {}

/** Quem responde no lugar da Astra: a simulada ou a do Foundry. */
export type Astra = (conversa: Mensagem[], agora: Date) => Promise<string>;

const MAXIMO_DE_MENSAGENS = 20;
const MAXIMO_DE_LETRAS = 4000;

/** Confere o corpo do pedido e guarda só o fim da conversa, sempre começando e terminando pela pessoa. */
export function lerConversa(corpo: unknown): Mensagem[] {
  const recebidas = (corpo as { mensagens?: unknown } | null)?.mensagens;
  const validas =
    Array.isArray(recebidas) &&
    recebidas.every(
      (m) =>
        (m?.de === 'pessoa' || m?.de === 'astra') &&
        typeof m.texto === 'string' &&
        m.texto.trim() !== '',
    );
  if (!validas) throw new ErroDaAstra('A mensagem chegou vazia ou incompleta. Escreva de novo.');

  const conversa: Mensagem[] = recebidas.slice(-MAXIMO_DE_MENSAGENS).map(({ de, texto }) => ({ de, texto }));
  while (conversa[0]?.de === 'astra') conversa.shift();
  const ultima = conversa.at(-1);
  if (ultima?.de !== 'pessoa') throw new ErroDaAstra('A mensagem chegou vazia ou incompleta. Escreva de novo.');
  if (ultima.texto.length > MAXIMO_DE_LETRAS) throw new ErroDaAstra('A mensagem ficou longa demais. Tente resumir.');
  return conversa;
}

/** "[Hoje é quarta-feira, 16/12/2026, 09:30, horário de Brasília.]" O agente não deve adivinhar o dia. */
export function linhaDeHoje(agora: Date): string {
  const parte = (opcoes: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', ...opcoes }).format(agora);
  const dia = parte({ day: '2-digit', month: '2-digit', year: 'numeric' });
  const hora = parte({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  return `[Hoje é ${parte({ weekday: 'long' })}, ${dia}, ${hora}, horário de Brasília.]`;
}
