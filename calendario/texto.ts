import { diaComBarras } from './brasilia.ts';
import type { Calendario, Fenomeno, VisaoDaCidade } from './tipos.ts';

/** A lista dos cartões em texto curto: o gabarito para conferir as datas que o agente acha na web. */
export function calendarioEmTexto({ inicio, fim, fenomenos }: Calendario): string {
  return [
    'GABARITO PARA CONFERIR AS RESPOSTAS DA ASTRA. Não cole no Foundry: lá, o agente busca as datas na web.',
    '',
    `CALENDÁRIO DO CÉU, de ${diaComBarras(inicio)} a ${diaComBarras(fim)}. Todos os horários são de Brasília.`,
    'Eclipses e chuvas de meteoros trazem a visibilidade calculada para cada cidade, com o horário em que dá para observar.',
    'Um eclipse lunar penumbral só escurece a Lua de leve e é difícil de notar a olho nu.',
    '',
    ...fenomenos.map(linha),
    '',
  ].join('\n');
}

function linha({ nome, quando, cidades }: Fenomeno): string {
  const base = `- ${quando}: ${nome}.`;
  if (!cidades) return base;
  const visiveis = cidades.filter((c) => c.visivel);
  if (visiveis.length === 0) return `${base} Não visível em nenhuma das quatro cidades.`;
  const fora = cidades.filter((c) => !c.visivel).map((c) => c.cidade);
  return [base, `Visível em ${agrupar(visiveis)}.`, ...(fora.length ? [`Não visível em ${fora.join(', ')}.`] : [])].join(' ');
}

/** "Recife, João Pessoa (das 20:12 às 22:00); São Paulo (...)": junta cidades com o mesmo detalhe. */
function agrupar(cidades: VisaoDaCidade[]): string {
  const porDetalhe = new Map<string, string[]>();
  for (const { cidade, detalhe } of cidades) porDetalhe.set(detalhe, [...(porDetalhe.get(detalhe) ?? []), cidade]);
  return [...porDetalhe].map(([detalhe, nomes]) => `${nomes.join(', ')} (${detalhe})`).join('; ');
}
