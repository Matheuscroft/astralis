/** Brasília e as quatro cidades do Astralis ficam em UTC-3 o ano todo, sem horário de verão. */
const TRES_HORAS = 3 * 60 * 60 * 1000;
export const MINUTO = 60 * 1000;
export const DIA = 24 * 60 * MINUTO;

/** "2026-12-21T17:50:00-03:00". Os segundos são cortados, como num relógio. */
export const isoDeBrasilia = (data: Date) =>
  `${new Date(data.getTime() - TRES_HORAS).toISOString().slice(0, 16)}:00-03:00`;

/** "2026-12-21" */
export const diaDeBrasilia = (data: Date) => isoDeBrasilia(data).slice(0, 10);

/** "17:50" */
export const horaDeBrasilia = (data: Date) => isoDeBrasilia(data).slice(11, 16);

/** "2026-12-21" vira "21/12/2026" */
export const diaComBarras = (dia: string) => dia.split('-').reverse().join('/');

export const meiaNoite = (dia: string) => new Date(`${dia}T00:00:00-03:00`);

export const somarDias = (dia: string, dias: number) =>
  diaDeBrasilia(new Date(meiaNoite(dia).getTime() + dias * DIA));
