import type { ReactNode } from 'react';

/**
 * Mostra o pouco de Markdown que a Astra usa: parágrafos, listas, negrito e links. Tudo vira elemento do
 * React, nunca HTML solto, então uma resposta não consegue colocar código na página.
 */
export function Texto({ children }: { children: string }) {
  const blocos: ReactNode[] = [];
  let itens: string[] = [];
  let numerada = false;

  const fecharLista = () => {
    if (itens.length === 0) return;
    const Lista = numerada ? 'ol' : 'ul';
    blocos.push(<Lista key={blocos.length}>{itens.map((item, i) => <li key={i}>{formatar(item)}</li>)}</Lista>);
    itens = [];
  };

  for (const linha of children.split('\n').map((l) => l.trim())) {
    const item = /^(?:[-*•]|(\d+)[.)])\s+(.*)$/.exec(linha);
    if (item) {
      const ehNumerada = item[1] !== undefined;
      if (ehNumerada !== numerada) fecharLista();
      numerada = ehNumerada;
      itens.push(item[2]);
    } else if (linha) {
      fecharLista();
      const titulo = /^#{1,6}\s+(.*)$/.exec(linha);
      blocos.push(<p key={blocos.length}>{titulo ? <strong>{titulo[1].replaceAll('**', '')}</strong> : formatar(linha)}</p>);
    }
  }
  fecharLista();
  return blocos;
}

/** Negrito e links das fontes que a busca na web cita. Só endereços http e https viram link. */
function formatar(texto: string): ReactNode[] {
  return texto.split(/(\*\*.+?\*\*|\[[^\]]+\]\(https?:\/\/[^()\s]+\))/g).map((parte, i) => {
    if (i % 2 === 0) return parte;
    if (parte.startsWith('**')) return <strong key={i}>{formatar(parte.slice(2, -2))}</strong>;
    const [, nome, endereco] = /^\[(.+)\]\((.+)\)$/.exec(parte)!;
    return (
      <a key={i} href={endereco} target="_blank" rel="noreferrer">
        {nome}
      </a>
    );
  });
}
