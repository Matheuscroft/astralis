export type TipoDeFenomeno =
  | 'lua-nova'
  | 'lua-cheia'
  | 'solsticio'
  | 'equinocio'
  | 'eclipse-solar'
  | 'eclipse-lunar'
  | 'meteoros';

/** O que se vê do fenômeno em cada cidade. Só existe em eclipses e chuvas de meteoros. */
export interface VisaoDaCidade {
  cidade: string;
  visivel: boolean;
  detalhe: string;
}

export interface Fenomeno {
  id: string;
  tipo: TipoDeFenomeno;
  nome: string;
  /** Momento exato, com o fuso de Brasília. Em chuvas de meteoros, é o pico calculado. */
  instante: string;
  /** Dia do fenômeno em Brasília. Em chuvas de meteoros, o dia em que a noite do pico começa. */
  data: string;
  /** Texto pronto para mostrar: "21/12/2026 às 17:50" ou "noite de 03/01 para 04/01/2027". */
  quando: string;
  cidades?: VisaoDaCidade[];
}

export interface Calendario {
  inicio: string;
  fim: string;
  fenomenos: Fenomeno[];
}
