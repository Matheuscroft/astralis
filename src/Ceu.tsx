import type { Fenomeno } from '../calendario/tipos.ts';

type Estrela = [ascensaoReta: number, declinacao: number, magnitude: number];

/** Cruzeiro do Sul e as duas guias do Centauro, com posições e brilhos reais. */
const CRUZEIRO: Estrela[] = [
  [186.65, -63.1, 0.8],
  [191.93, -59.69, 1.3],
  [187.79, -57.11, 1.6],
  [183.79, -58.75, 2.8],
  [185.34, -60.4, 3.6],
  [219.9, -60.83, -0.3],
  [210.96, -60.37, 0.6],
];
const CENTRO = { ra: 200, dec: -60 };
const rad = (graus: number) => (graus * Math.PI) / 180;

/** Projeção gnomônica: o desenho sai com as proporções que se veem no céu, com o leste à esquerda. */
function noPlano([ra, dec, magnitude]: Estrela) {
  const d = rad(ra - CENTRO.ra);
  const sen = Math.sin(rad(dec));
  const cos = Math.cos(rad(dec));
  const sen0 = Math.sin(rad(CENTRO.dec));
  const cos0 = Math.cos(rad(CENTRO.dec));
  const c = sen0 * sen + cos0 * cos * Math.cos(d);
  return {
    x: 500 - ((cos * Math.sin(d)) / c) * 2200,
    y: 260 - ((cos0 * sen - sen0 * cos * Math.cos(d)) / c) * 2200,
    r: (5 - magnitude) * 1.6,
  };
}

/** Estrelas de fundo, sempre nos mesmos lugares. */
const FUNDO = Array.from({ length: 90 }, (_, i) => ({
  x: (i * 618.034) % 1000,
  y: (i * 414.214 + (i % 7) * 37) % 1000,
  r: i % 9 === 0 ? 1.6 : 0.9,
}));

export function Ceu() {
  return (
    <div className="ceu" aria-hidden="true">
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMin slice" opacity=".5">
        {FUNDO.map((e, i) => <circle key={i} cx={e.x} cy={e.y} r={e.r} />)}
      </svg>
      <svg className="cruzeiro" viewBox="0 0 1000 520">
        {CRUZEIRO.map(noPlano).map((e, i) => <circle key={i} cx={e.x} cy={e.y} r={e.r} />)}
      </svg>
    </div>
  );
}

const MEIO_CICLO = 14.765 * 24 * 60 * 60 * 1000;

/** A Lua na fase de hoje, tirada da próxima lua nova ou cheia do calendário e vista do Hemisfério Sul. */
export function LuaDeHoje({ fenomenos }: { fenomenos: Fenomeno[] }) {
  const agora = Date.now();
  const proxima = fenomenos.find((f) => (f.tipo === 'lua-nova' || f.tipo === 'lua-cheia') && Date.parse(f.instante) > agora);
  if (!proxima) return null;
  const crescente = proxima.tipo === 'lua-cheia';
  const andado = Math.min(1, Math.max(0, 1 - (Date.parse(proxima.instante) - agora) / MEIO_CICLO));
  const iluminada = (1 - Math.cos(Math.PI * (crescente ? andado : 1 - andado))) / 2;
  const eixo = 44 * Math.abs(1 - 2 * iluminada);
  // A metade esquerda acesa, mais ou menos a elipse do terminador. Na minguante, o desenho é espelhado.
  const luz = `M50 6A44 44 0 0 0 50 94A${eixo} 44 0 0 ${iluminada > 0.5 ? 0 : 1} 50 6Z`;
  return (
    <svg className="lua" viewBox="0 0 100 100" aria-hidden="true">
      <circle className="lua-sombra" cx="50" cy="50" r="44" />
      <path className="lua-luz" d={luz} transform={crescente ? undefined : 'matrix(-1 0 0 1 100 0)'} />
    </svg>
  );
}
