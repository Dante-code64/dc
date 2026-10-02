# Crydan Discord Bot (v0.1 — somente leitura)

Comandos: `/vincular`, `/perfil`, `/saldo`, `/ranking`.
Nada aqui escreve saldo, itens ou XP. Escritas (transferir, diário, PvP) só depois de a economia
ser redesenhada — ver `AUDITORIA_CRYDAN_DISCORD.md` §3.

## Pré-requisitos
1. Aplicar `rascunho_02_discord_links.sql` no Supabase (depois de revisar). Sem isso `/vincular` e todos os
   comandos falham em `bot_resolve_user`.
2. Criar o app no Discord Developer Portal e gerar o token.
3. `cp .env.example .env` e preencher. A `SUPABASE_SERVICE_ROLE_KEY` fica só no servidor do bot.

## Rodar
```
npm install
npm run deploy-commands
npm start
```

## Hospedagem
Processo de longa duração (Railway, Fly.io, VPS). Não rodar na Vercel: o bot usa o Gateway e a futura
função de voz precisa de conexão persistente.

## Segurança (decisões já embutidas)
- O dono da conta é sempre resolvido por `interaction.user.id`; nenhum comando aceita id de usuário Crydan.
- Respostas efêmeras; `allowedMentions` vazio (nomes vindos do banco não podem marcar @everyone).
- Cooldown de 3 s por usuário em memória.
- Service role nunca sai deste processo.

## Não testado
Só foi verificada a sintaxe (`node --check`). Não rodou contra o Discord nem contra o Supabase: o ambiente
em que foi escrito não tem rede.
