/**
 * Gera src/calendario.json, que os cartões leem, e docs/gabarito-do-ceu.txt, a mesma lista em
 * texto, para conferir as datas que a Astra encontra na web. O agente não recebe esta lista.
 *
 *   npm run calendario                  a partir de hoje
 *   npm run calendario -- 2027-06-01    a partir de outro dia
 */
import { writeFileSync } from 'node:fs';
import { diaDeBrasilia } from './brasilia.ts';
import { gerarCalendario } from './gerar.ts';
import { calendarioEmTexto } from './texto.ts';

const MESES = 18;
const inicio = process.argv[2] ?? diaDeBrasilia(new Date());
if (!/^\d{4}-\d{2}-\d{2}$/.test(inicio)) throw new Error('Use a data no formato AAAA-MM-DD.');

const arquivo = (caminho: string) => new URL(`../${caminho}`, import.meta.url);
const calendario = gerarCalendario(inicio, MESES);
writeFileSync(arquivo('src/calendario.json'), `${JSON.stringify(calendario, null, 2)}\n`);
writeFileSync(arquivo('docs/gabarito-do-ceu.txt'), calendarioEmTexto(calendario));
console.log(`${calendario.fenomenos.length} fenômenos, de ${calendario.inicio} a ${calendario.fim}.`);
