import type { Calendario } from '../calendario/tipos.ts';
import { proximosEventos } from '../src/proximos.ts';
import type { Astra } from './conversa.ts';

/**
 * Faz o papel da Astra enquanto o agente do Foundry não está ligado. Usa só o calendário, que é
 * calculado. Não conhece o catálogo: preço, horário e local só a Astra real responde.
 */
export function astraSimulada({ fenomenos }: Calendario, espera = 900): Astra {
  return async (conversa, agora) => {
    await new Promise((pronto) => setTimeout(pronto, espera));
    const pergunta = semAcento(conversa.at(-1)!.texto);

    const citado = fenomenos.find((f) => pergunta.includes(semAcento(f.nome)) && pergunta.includes(semAcento(f.quando)));
    if (citado) {
      return `**${citado.nome}**: ${citado.quando}.\n\nAqui a Astra real cruza essa data com o catálogo e diz quais experiências acontecem, em que formato, onde e por quanto.`;
    }
    if (/quanto|preco|valor|custa/.test(pergunta)) {
      return 'Os preços estão no catálogo, e só a Astra real consulta o catálogo. Nesta simulação eu não informo valores.';
    }
    if (/cidade|recife|joao pessoa|aracaju|sao paulo/.test(pergunta)) {
      return 'Os encontros presenciais são em **Recife**, **João Pessoa**, **Aracaju** e **São Paulo**, e os online valem para todo o Brasil. A Astra real pergunta a sua cidade e mostra o que está previsto nela.';
    }
    const proximos = proximosEventos(fenomenos, agora, 3).map((f) => `- **${f.nome}**: ${f.quando}`);
    return `Os próximos fenômenos do calendário são:\n\n${proximos.join('\n')}\n\nA Astra real conta quais experiências acompanham cada um.`;
  };
}

const semAcento = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
