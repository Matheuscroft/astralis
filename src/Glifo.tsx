import type { TipoDeFenomeno } from '../calendario/tipos.ts';

/**
 * Ícones dos fenômenos, em grade de 24. Os discos das luas vêm de `glifos-ceu.ts`, do Conselho
 * Elemental (licença MIT, Copyright (c) 2026 Fabio Rodrigues). Os demais são do Astralis.
 */
const CIRCULO = 'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16Z';

const GLIFOS: Record<TipoDeFenomeno, { traco: string; luz?: string }> = {
  'lua-nova': { traco: CIRCULO },
  'lua-cheia': { traco: CIRCULO, luz: CIRCULO },
  solsticio: {
    traco: 'M12 2v2.5 M12 19.5V22 M2 12h2.5 M19.5 12H22 M4.9 4.9 6.7 6.7 M17.3 17.3 19.1 19.1 M4.9 19.1 6.7 17.3 M17.3 6.7 19.1 4.9',
    luz: 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 1 0 0-9Z',
  },
  equinocio: { traco: `${CIRCULO} M2 12h20`, luz: 'M4 12a8 8 0 0 1 16 0Z' },
  'eclipse-solar': { traco: CIRCULO, luz: 'M12 4a8 8 0 1 0 8 8 6.5 6.5 0 1 1-8-8Z' },
  'eclipse-lunar': { traco: CIRCULO, luz: 'M12 4a8 8 0 0 1 0 16 11 11 0 0 0 0-16Z' },
  meteoros: { traco: 'M20 4 9.5 14.5 M21 11l-6 6 M13 3 7 9', luz: 'M7.5 14a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5Z' },
};

export function Glifo({ tipo }: { tipo: TipoDeFenomeno }) {
  const { traco, luz } = GLIFOS[tipo];
  return (
    <svg className="glifo" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {luz && <path d={luz} fill="currentColor" stroke="none" />}
      <path d={traco} />
    </svg>
  );
}
