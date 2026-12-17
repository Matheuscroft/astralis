import type { Fenomeno } from '../calendario/tipos.ts';
import { Glifo } from './Glifo.tsx';
import { proximosEventos } from './proximos.ts';

export function Cartoes({ fenomenos, ocupado, aoEscolher }: {
  fenomenos: Fenomeno[];
  ocupado: boolean;
  aoEscolher: (pergunta: string) => void;
}) {
  const eventos = proximosEventos(fenomenos, new Date());
  return (
    <nav className="eventos" aria-labelledby="titulo-eventos">
      <h2 id="titulo-eventos">Próximos eventos no céu</h2>
      {eventos.length === 0 && <p>O calendário acabou. Rode "npm run calendario" para gerar os próximos meses.</p>}
      <ul>
        {eventos.map((evento) => (
          <li key={evento.id}>
            <button
              type="button"
              className="cartao"
              disabled={ocupado}
              onClick={() => aoEscolher(`Quais experiências acompanham este evento? ${evento.nome}, ${evento.quando}.`)}
            >
              <Glifo tipo={evento.tipo} />
              <span>
                <strong>{evento.nome.replace('Chuva de meteoros', 'Meteoros')}</strong>
                <time dateTime={evento.data}>{dataCurta(evento)}</time>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const emPartes = (dia: Date, opcoes: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', ...opcoes }).format(dia);

/** "21 de dezembro" ou, nas chuvas de meteoros, "noite de 3 para 4 de janeiro". */
function dataCurta({ tipo, data }: Fenomeno) {
  const dia = new Date(`${data}T12:00:00-03:00`);
  const diaEMes = { day: 'numeric', month: 'long' } as const;
  if (tipo !== 'meteoros') return emPartes(dia, diaEMes);
  const seguinte = new Date(dia.getTime() + 24 * 60 * 60 * 1000);
  const mesmoMes = emPartes(dia, { month: 'numeric' }) === emPartes(seguinte, { month: 'numeric' });
  return `noite de ${emPartes(dia, mesmoMes ? { day: 'numeric' } : diaEMes)} para ${emPartes(seguinte, diaEMes)}`;
}
