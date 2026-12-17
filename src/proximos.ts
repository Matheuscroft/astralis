import type { Fenomeno } from '../calendario/tipos.ts';

const DIA = 24 * 60 * 60 * 1000;

/**
 * Os próximos fenômenos para os cartões. Chuva de meteoros e eclipse solar que não aparecem em
 * nenhuma das quatro cidades ficam de fora. O eclipse lunar fica sempre, porque também é vivido online.
 */
export function proximosEventos(fenomenos: Fenomeno[], agora: Date, quantos = 4): Fenomeno[] {
  return fenomenos
    .filter((f) => fimDoEvento(f) > agora.getTime())
    .filter((f) => f.tipo === 'eclipse-lunar' || !f.cidades || f.cidades.some((c) => c.visivel))
    .slice(0, quantos);
}

/** O evento vale até o fim do seu dia; a chuva de meteoros, até as 6h da manhã seguinte. */
function fimDoEvento({ tipo, data }: Fenomeno): number {
  const fimDoDia = new Date(`${data}T00:00:00-03:00`).getTime() + DIA;
  return tipo === 'meteoros' ? fimDoDia + DIA / 4 : fimDoDia;
}
