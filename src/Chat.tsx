import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Conversa } from './conversa.ts';
import { Texto } from './Texto.tsx';

const SUGESTOES = [
  'Moro no Recife. O que vocês têm?',
  'Quanto custa a experiência do solstício?',
  'Quais experiências são online?',
];

export function Chat({ mensagens, esperando, erro, real, perguntar, tentarDeNovo, recomecar }: Conversa) {
  const [rascunho, setRascunho] = useState('');
  const lista = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);

  // A última pergunta sobe para o topo, e a resposta é lida desde o começo.
  useEffect(() => {
    const ultima = [...(lista.current?.querySelectorAll<HTMLElement>('.pergunta') ?? [])].at(-1);
    if (ultima) lista.current!.scrollTop = ultima.offsetTop - 16;
  }, [mensagens, erro]);

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (esperando || !rascunho.trim()) return;
    perguntar(rascunho);
    setRascunho('');
  }

  return (
    <main className="chat">
      <div className="chat-topo">
        <h2>Astra</h2>
        {real === false && <span className="selo">Simulação</span>}
        {mensagens.length > 0 && (
          <button
            type="button"
            className="discreto"
            onClick={() => {
              recomecar();
              campo.current?.focus();
            }}
          >
            Nova conversa
          </button>
        )}
      </div>
      {real === false && (
        <p className="aviso">Esta é uma Astra de demonstração. Ela conhece as datas do céu, mas não consulta o catálogo.</p>
      )}

      <div className="conversa" ref={lista} role="log" aria-label="Conversa com a Astra" tabIndex={0}>
        {mensagens.length === 0 && (
          <div className="abertura">
            <p>Oi, eu sou a Astra. Pergunte o que acontece em cada data do céu, onde e por quanto.</p>
            <ul>
              {SUGESTOES.map((sugestao) => (
                <li key={sugestao}>
                  <button type="button" className="sugestao" onClick={() => perguntar(sugestao)}>
                    {sugestao}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {mensagens.map((m, i) =>
          m.de === 'pessoa' ? (
            <p key={i} className="pergunta">
              {m.texto}
            </p>
          ) : (
            <div key={i} className="resposta">
              <Texto>{m.texto}</Texto>
            </div>
          ),
        )}
        {esperando && (
          <p className="espera">
            <span className="orbita" aria-hidden="true" />
            A Astra está consultando o céu…
          </p>
        )}
        {erro && (
          <div className="erro" role="alert">
            <p>{erro}</p>
            <button type="button" onClick={tentarDeNovo}>
              Tentar de novo
            </button>
          </div>
        )}
      </div>

      <form className="escrever" onSubmit={enviar}>
        <input
          ref={campo}
          value={rascunho}
          onChange={(e) => setRascunho(e.target.value)}
          aria-label="Sua pergunta para a Astra"
          placeholder="Pergunte à Astra"
          maxLength={2000}
          autoComplete="off"
          enterKeyHint="send"
        />
        <button type="submit" disabled={esperando || !rascunho.trim()}>
          Enviar
        </button>
      </form>
    </main>
  );
}
