import type { Calendario } from '../calendario/tipos.ts';
import calendario from './calendario.json';
import { Cartoes } from './Cartoes.tsx';
import { Ceu, LuaDeHoje } from './Ceu.tsx';
import { Chat } from './Chat.tsx';
import { useConversa } from './conversa.ts';

const { fenomenos } = calendario as Calendario;

export function App() {
  const conversa = useConversa();
  return (
    <div className="pagina">
      <Ceu />
      <header className="topo">
        <LuaDeHoje fenomenos={fenomenos} />
        <div>
          <h1>Astralis</h1>
          <p>Experiências que seguem o céu.</p>
        </div>
      </header>
      <Cartoes fenomenos={fenomenos} ocupado={conversa.esperando} aoEscolher={conversa.perguntar} />
      <Chat {...conversa} />
    </div>
  );
}
