import { useEffect, useRef, useState } from 'react';
import type { Mensagem } from '../servidor/conversa.ts';

/** A conversa vive só na memória da página: recarregar começa outra. */
export function useConversa() {
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [esperando, setEsperando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [real, setReal] = useState<boolean | null>(null);
  const pedido = useRef<AbortController | null>(null);

  useEffect(() => {
    fetch('/api/modo')
      .then((r) => r.json())
      .then((modo: { real: boolean }) => setReal(modo.real))
      .catch(() => setReal(null));
  }, []);

  async function enviar(lista: Mensagem[]) {
    const atual = new AbortController();
    pedido.current = atual;
    setMensagens(lista);
    setErro(null);
    setEsperando(true);
    try {
      const texto = await pedir(lista, atual.signal);
      if (!atual.signal.aborted) setMensagens([...lista, { de: 'astra', texto }]);
    } catch (e) {
      if (!atual.signal.aborted) setErro((e as Error).message);
    } finally {
      if (!atual.signal.aborted) setEsperando(false);
    }
  }

  return {
    mensagens,
    esperando,
    erro,
    real,
    perguntar(texto: string) {
      if (esperando || !texto.trim()) return;
      // Se a última pergunta falhou, a nova entra no lugar dela.
      const anteriores = mensagens.at(-1)?.de === 'pessoa' ? mensagens.slice(0, -1) : mensagens;
      void enviar([...anteriores, { de: 'pessoa', texto: texto.trim() }]);
    },
    tentarDeNovo: () => void enviar(mensagens),
    recomecar() {
      pedido.current?.abort();
      setMensagens([]);
      setErro(null);
      setEsperando(false);
    },
  };
}

export type Conversa = ReturnType<typeof useConversa>;

async function pedir(mensagens: Mensagem[], signal: AbortSignal): Promise<string> {
  let resposta: Response;
  try {
    resposta = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mensagens }),
      signal,
    });
  } catch {
    throw new Error('O servidor do Astralis não respondeu. Veja se ele continua aberto no terminal.');
  }
  const corpo = (await resposta.json().catch(() => ({}))) as { texto?: string; erro?: string };
  if (!resposta.ok || !corpo.texto) throw new Error(corpo.erro ?? 'A Astra não conseguiu responder agora.');
  return corpo.texto;
}
