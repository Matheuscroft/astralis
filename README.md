# Astralis

App de uma página para conversar com a Astra, a atendente do Astralis. Os cartões mostram os próximos eventos do céu; quem busca as datas na web e associa cada uma às experiências, cidades e preços do catálogo é a Astra, um agente do Microsoft Foundry.

## Rodar

Precisa do Node 22.18 ou mais novo.

```powershell
npm install
```

```powershell
npm start
```

O navegador abre em `http://localhost:5173`. Para parar, aperte Ctrl+C no terminal. Se aparecer "Found another Vite dev process", o app já está aberto em outro terminal.

Sem nenhuma configuração, quem responde é uma **Astra simulada**, marcada na tela. Ela conhece as datas, mas não consulta o catálogo nem informa preços.

## Trocar para a Astra real

A troca é uma configuração só: `ASTRA_ENDPOINT`, no arquivo `.env`.

1. Instale a CLI do Azure, uma vez só, e abra um terminal novo:

   ```powershell
   winget install --exact --id Microsoft.AzureCLI
   ```

2. Entre com a conta que tem acesso ao agente:

   ```powershell
   az login
   ```

   Se a janela do Windows só oferecer uma chave de segurança USB, faça o login pelo navegador. Ela não aceita a chave de acesso do Microsoft Authenticator em [versões anteriores ao Windows 11 22H2](https://learn.microsoft.com/en-us/entra/identity/authentication/concept-fido2-compatibility).

   ```powershell
   az config set core.enable_broker_on_windows=false
   ```

   ```powershell
   az login
   ```

3. Crie o `.env` a partir do exemplo e cole nele o endereço do agente:

   ```powershell
   Copy-Item .env.example .env
   ```

   O endereço tem este formato: `https://RECURSO.services.ai.azure.com/api/projects/PROJETO/agents/NOME-DO-AGENTE/endpoint/protocols/openai/responses`. O endereço antigo, com `/applications/` no lugar de `/agents/`, também funciona.

4. Pare o app e rode `npm start` de novo. O selo "Simulação" some.

**O login pode vencer.** Algumas empresas pedem um novo a cada 12 horas. Antes de usar, rode `az login`, abra o app e faça uma pergunta.

**"Too many requests" ou "limite de uso"** é temporário: o modelo tem um limite de tokens por minuto, e cada pergunta com busca gasta de 10 a 20 mil. Espere um minuto e tente de novo.

Para voltar à simulação, apague o valor de `ASTRA_ENDPOINT` e reinicie.

Não existe chave de API: o servidor usa o seu login do Azure, e nada disso chega ao navegador. A conta precisa do papel **Foundry Agent Consumer** ou **Foundry User** (antes chamado Azure AI User) no projeto. Se algo falhar, a tela diz o que fazer e o terminal mostra o detalhe.

## Preparar o agente no Foundry

O agente funciona sozinho, sem o app:

- Modelo: `gpt-4.1-mini`, com temperatura 0,2.
- Instruções: o texto de [docs/prompt-da-astra.txt](docs/prompt-da-astra.txt).
- Ferramentas: busca em arquivos, com o PDF do catálogo, e busca na web, obrigatória em toda resposta (`tool_choice` igual a `web_search`).

## Calendário do céu

```powershell
npm run calendario
```

Refaz os próximos 18 meses a partir de hoje, em `src/calendario.json` (cartões) e em `docs/gabarito-do-ceu.txt` (para conferir as respostas). O agente não recebe essa lista: ele busca as datas na web.

As datas são calculadas com `astronomy-engine`. Os picos das chuvas de meteoros vêm da tabela da International Meteor Organization, citada em `calendario/meteoros.ts`.

## Testes

```powershell
npm test
```

## Pastas

- `calendario/`: cálculo das datas e da visibilidade em cada cidade
- `servidor/`: o servidor entre a tela e o agente, com a Astra simulada e a real
- `src/`: a tela
- `docs/`: o prompt do agente e a lista de datas calculadas
- `testes/`: testes do calendário e do servidor

O PDF do catálogo e o `.env` ficam fora do git.
