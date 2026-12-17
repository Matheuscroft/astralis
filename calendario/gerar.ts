import {
  Body,
  EclipseKind,
  Equator,
  Horizon,
  MakeTime,
  NextGlobalSolarEclipse,
  NextLunarEclipse,
  Observer,
  SearchGlobalSolarEclipse,
  SearchLocalSolarEclipse,
  SearchLunarEclipse,
  SearchMoonPhase,
  SearchSunLongitude,
  Seasons,
  type GlobalSolarEclipseInfo,
  type LunarEclipseInfo,
} from 'astronomy-engine';
import { DIA, MINUTO, diaComBarras, diaDeBrasilia, horaDeBrasilia, isoDeBrasilia, meiaNoite, somarDias } from './brasilia.ts';
import { CHUVAS, type ChuvaDeMeteoros } from './meteoros.ts';
import type { Calendario, Fenomeno, TipoDeFenomeno, VisaoDaCidade } from './tipos.ts';

export const CIDADES = [
  { cidade: 'Recife', local: new Observer(-8.05, -34.88, 10) },
  { cidade: 'João Pessoa', local: new Observer(-7.12, -34.86, 40) },
  { cidade: 'Aracaju', local: new Observer(-10.91, -37.07, 5) },
  { cidade: 'São Paulo', local: new Observer(-23.55, -46.63, 760) },
];
type Cidade = (typeof CIDADES)[number];

/** Abaixo desta altura o radiante mal rende meteoros; a cidade conta como sem observação. */
const ALTURA_MINIMA_DO_RADIANTE = 10;
/** Sol a 12 graus abaixo do horizonte: já é noite de verdade para ver meteoros. */
const SOL_NA_NOITE = -12;

const NOME_DO_ECLIPSE: Record<EclipseKind, string> = {
  [EclipseKind.Penumbral]: 'penumbral',
  [EclipseKind.Partial]: 'parcial',
  [EclipseKind.Annular]: 'anular',
  [EclipseKind.Total]: 'total',
};

/** Todos os fenômenos entre a meia-noite do dia de início e a meia-noite `meses` depois. */
export function gerarCalendario(diaInicial: string, meses: number): Calendario {
  const inicio = meiaNoite(diaInicial);
  const fim = new Date(inicio);
  fim.setUTCMonth(fim.getUTCMonth() + meses);

  const fenomenos = [
    ...luas(inicio, fim),
    ...estacoes(inicio, fim),
    ...eclipsesLunares(inicio, fim),
    ...eclipsesSolares(inicio, fim),
    ...chuvasDeMeteoros(inicio, fim),
  ].sort((a, b) => a.instante.localeCompare(b.instante));

  return { inicio: diaInicial, fim: diaDeBrasilia(fim), fenomenos };
}

function fenomeno(tipo: TipoDeFenomeno, nome: string, momento: Date, cidades?: VisaoDaCidade[]): Fenomeno {
  const data = diaDeBrasilia(momento);
  return {
    id: `${tipo}-${data}`,
    tipo,
    nome,
    instante: isoDeBrasilia(momento),
    data,
    quando: `${diaComBarras(data)} às ${horaDeBrasilia(momento)}`,
    ...(cidades ? { cidades } : {}),
  };
}

function luas(inicio: Date, fim: Date): Fenomeno[] {
  const lista: Fenomeno[] = [];
  for (const [fase, tipo, nome] of [[0, 'lua-nova', 'Lua nova'], [180, 'lua-cheia', 'Lua cheia']] as const) {
    let busca = inicio;
    for (;;) {
      const momento = SearchMoonPhase(fase, busca, 40)?.date;
      if (!momento || momento >= fim) break;
      lista.push(fenomeno(tipo, nome, momento));
      busca = new Date(momento.getTime() + 20 * DIA);
    }
  }
  return lista;
}

/** Os nomes são os do Hemisfério Sul. */
function estacoes(inicio: Date, fim: Date): Fenomeno[] {
  const lista: Fenomeno[] = [];
  for (let ano = inicio.getUTCFullYear(); ano <= fim.getUTCFullYear(); ano += 1) {
    const s = Seasons(ano);
    lista.push(
      fenomeno('equinocio', 'Equinócio de outono', s.mar_equinox.date),
      fenomeno('solsticio', 'Solstício de inverno', s.jun_solstice.date),
      fenomeno('equinocio', 'Equinócio de primavera', s.sep_equinox.date),
      fenomeno('solsticio', 'Solstício de verão', s.dec_solstice.date),
    );
  }
  return lista.filter(({ instante }) => new Date(instante) >= inicio && new Date(instante) < fim);
}

/** Altura de um astro no céu da cidade, em graus; negativa quando está abaixo do horizonte. */
function altura(astro: Body, momento: Date, local: Observer) {
  const tempo = MakeTime(momento);
  const { ra, dec } = Equator(astro, tempo, local, true, true);
  return Horizon(tempo, local, ra, dec, 'normal').altitude;
}

/** Primeiro e último minuto, dentro do intervalo, em que a condição vale. */
function janela(de: Date, ate: Date, vale: (momento: Date) => boolean): [Date, Date] | null {
  let primeiro: Date | null = null;
  let ultimo: Date | null = null;
  for (let t = de.getTime(); t <= ate.getTime(); t += MINUTO) {
    const momento = new Date(t);
    if (!vale(momento)) continue;
    primeiro ??= momento;
    ultimo = momento;
  }
  return primeiro && ultimo ? [primeiro, ultimo] : null;
}

const horario = ([de, ate]: [Date, Date]) => `das ${horaDeBrasilia(de)} às ${horaDeBrasilia(ate)}`;

function eclipsesLunares(inicio: Date, fim: Date): Fenomeno[] {
  const lista: Fenomeno[] = [];
  for (let e = SearchLunarEclipse(inicio); e.peak.date < fim; e = NextLunarEclipse(e.peak)) {
    const cidades = CIDADES.map((c) => verEclipseLunar(e, c));
    lista.push(fenomeno('eclipse-lunar', `Eclipse lunar ${NOME_DO_ECLIPSE[e.kind]}`, e.peak.date, cidades));
  }
  return lista;
}

function verEclipseLunar(e: LunarEclipseInfo, { cidade, local }: Cidade): VisaoDaCidade {
  // Num eclipse parcial ou total, o que se vê a olho nu é a fase de sombra; no penumbral só existe a penumbra.
  const meiaDuracao = (e.kind === EclipseKind.Penumbral ? e.sd_penum : e.sd_partial) * MINUTO;
  const pico = e.peak.date.getTime();
  const visto = janela(new Date(pico - meiaDuracao), new Date(pico + meiaDuracao), (m) => altura(Body.Moon, m, local) > 0);
  return visto
    ? { cidade, visivel: true, detalhe: horario(visto) }
    : { cidade, visivel: false, detalhe: 'Lua abaixo do horizonte' };
}

function eclipsesSolares(inicio: Date, fim: Date): Fenomeno[] {
  const lista: Fenomeno[] = [];
  for (let e = SearchGlobalSolarEclipse(inicio); e.peak.date < fim; e = NextGlobalSolarEclipse(e.peak)) {
    const cidades = CIDADES.map((c) => verEclipseSolar(e, c));
    lista.push(fenomeno('eclipse-solar', `Eclipse solar ${NOME_DO_ECLIPSE[e.kind]}`, e.peak.date, cidades));
  }
  return lista;
}

function verEclipseSolar(e: GlobalSolarEclipseInfo, { cidade, local }: Cidade): VisaoDaCidade {
  const naoVisivel = { cidade, visivel: false, detalhe: 'fora da área do eclipse' };
  const aqui = SearchLocalSolarEclipse(new Date(e.peak.date.getTime() - DIA), local);
  if (Math.abs(aqui.peak.time.date.getTime() - e.peak.date.getTime()) > DIA) return naoVisivel;

  const visto = janela(aqui.partial_begin.time.date, aqui.partial_end.time.date, (m) => altura(Body.Sun, m, local) > 0);
  if (!visto) return naoVisivel;
  if (aqui.peak.altitude <= 0) return { cidade, visivel: true, detalhe: `${horario(visto)}, com o Sol perto do horizonte` };
  const cobertura = `${Math.round(aqui.obscuration * 100)}% do Sol coberto`;
  return {
    cidade,
    visivel: true,
    detalhe: `${NOME_DO_ECLIPSE[aqui.kind]}, ${horario(visto)}, máximo às ${horaDeBrasilia(aqui.peak.time.date)} com ${cobertura}`,
  };
}

function chuvasDeMeteoros(inicio: Date, fim: Date): Fenomeno[] {
  const lista: Fenomeno[] = [];
  for (const chuva of CHUVAS) {
    for (let ano = inicio.getUTCFullYear(); ano <= fim.getUTCFullYear(); ano += 1) {
      const pico = picoDaChuva(chuva, ano);
      if (pico < inicio || pico >= fim) continue;
      const noite = noiteDoPico(pico);
      lista.push({
        id: `${chuva.id}-${noite}`,
        tipo: 'meteoros',
        nome: `Chuva de meteoros ${chuva.nome}`,
        instante: isoDeBrasilia(pico),
        data: noite,
        quando: `noite de ${diaComBarras(noite)} para ${diaComBarras(somarDias(noite, 1))}`,
        cidades: CIDADES.map((c) => verChuva(chuva, noite, c)),
      });
    }
  }
  return lista;
}

/** Momento em que o Sol chega à longitude que a IMO dá para o pico daquela chuva. */
export function picoDaChuva(chuva: ChuvaDeMeteoros, ano: number): Date {
  // A IMO usa o equinócio 2000.0 e a biblioteca usa o da data: a precessão soma 0,01397 grau por ano.
  const longitude = (chuva.longitudeSolar + 0.01397 * (ano + 0.5 - 2000)) % 360;
  const pico = SearchSunLongitude(longitude, new Date(Date.UTC(ano, 0, 1)), 367);
  if (!pico) throw new Error(`Não achei o pico de ${chuva.nome} em ${ano}.`);
  return pico.date;
}

/**
 * Dia em que começa a noite mais próxima do pico. Quase toda chuva rende mais perto das 3h, então a
 * divisa entre uma noite e a outra fica às 15h.
 */
export const noiteDoPico = (pico: Date) => diaDeBrasilia(new Date(pico.getTime() - 15 * 60 * MINUTO));

function verChuva(chuva: ChuvaDeMeteoros, noite: string, { cidade, local }: Cidade): VisaoDaCidade {
  const meioDia = new Date(meiaNoite(noite).getTime() + DIA / 2);
  const radianteNoCeu = (m: Date) =>
    Horizon(MakeTime(m), local, chuva.ascensaoRetaGraus / 15, chuva.declinacaoGraus, 'normal').altitude >= ALTURA_MINIMA_DO_RADIANTE;
  const visto = janela(
    meioDia,
    new Date(meioDia.getTime() + DIA),
    (m) => radianteNoCeu(m) && altura(Body.Sun, m, local) < SOL_NA_NOITE,
  );
  return visto
    ? { cidade, visivel: true, detalhe: horario(visto) }
    : { cidade, visivel: false, detalhe: 'o radiante não sobe o bastante durante a noite' };
}
