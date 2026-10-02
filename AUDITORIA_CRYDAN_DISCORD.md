# Auditoria Crydan → Discord

Base: commit `64e918d` (= último deploy de produção na Vercel) + banco Supabase `mkwqkedrnmzhyrpwzpse` (consultas somente leitura). Nada foi alterado.

## 1. Arquitetura atual

- SPA em JavaScript puro (Vite). `src/main.js` ~9.900 linhas, `index.html` ~2.000 linhas. O navegador fala direto com o Supabase; não há servidor próprio.
- Edge Functions: `ai-chat`, `gif-search`, `music-search`, `send-push`. Nenhuma toca em economia, RPG ou guildas.
- O repositório não tem `supabase/` nem migrations. Os `.sql` da raiz são snapshots de produção.
- 53 tabelas em `public`, todas com RLS.
- Login com Discord já existe (4 identidades `discord` em `auth.identities`).

## 2. Achados críticos (economia)

### 2.1 O cliente grava o save inteiro
`saveGame()` faz `upsert` de **todo o objeto `G`** em `saves.data`, e `syncProfile()` copia `wallet` e `bank` de `G` para `profiles` a cada ~5 s. Não há realtime em `saves` nem em `profiles`.

Consequência: qualquer alteração de saldo feita no servidor enquanto o site está aberto (Pix recebido, cofre/missão de guilda, convite, PvP, e futuramente uma ação do Discord) pode ser **sobrescrita** no próximo `saveGame()` com o valor antigo da memória do navegador. O trigger `clamp_saves_data` só barra saltos para cima.

Isso já afeta o site hoje (ex.: quem recebe Pix com o jogo aberto). Com o Discord escrevendo no mesmo saldo, o problema aparece com muito mais frequência.

### 2.2 Duas fontes de verdade
| Valor | Onde é gravado |
|---|---|
| Cry (wallet/bank) | `saves.data` (send_pix, guilda, convite, PvE) **e** `profiles.wallet` (PvP, espelho do cliente) |
| Cristais | `profiles.crystals` (somente por RPC; o cliente não escreve — este é o padrão correto) |

### 2.3 Saldo gravável pelo dono
RLS permite o dono atualizar a própria linha de `saves`. O trigger limita o teto (`nível × 10.000 + 5.000`) e bloqueia saltos ≥ 300.000 em < 10 min, mas isso é contenção, não autoridade.

### 2.4 Bônus diário é controlado pelo cliente
`checkDailyLoginBonus()` usa `G.lastDailyBonus` (dentro do save). Não há cooldown no servidor. Um `/diario` no Discord com regra própria criaria um segundo bônus diário.

### 2.5 PvE no servidor existe, mas o site não usa
`resolve_pve_battle` está no banco (4 monstros, 4 armas, cooldown 60 s) e nenhum código do cliente a chama; as batalhas rodam em `src/rpg/battle.js`. Antes de usá-la no `/batalhar`, comparar com `MONSTERS` e os itens do cliente.

### 2.6 Loja, banco, empregos, casas, empresas, inventário
Só no cliente (`src/economy/*.js`, `src/rpg/inventory.js`), escrevendo direto em `saves.data`. Sem RPC.

## 3. Recomendação revisada para a economia

Na versão anterior recomendei `saves.data` como fonte única. Com o achado 2.1, **mudo a recomendação**: seguir o padrão que já funciona para cristais.

- Saldo de Cry em **colunas/tabela de propriedade do servidor** (ex.: `economy_accounts`), nunca escritas pelo cliente.
- Todo movimento passa por uma função de banco que grava também um **ledger** (`economy_ledger`: usuário, delta, motivo, origem `web|discord`, `idempotency_key` única).
- O cliente deixa de enviar `wallet`/`bank` em `saveGame()`/`syncProfile()` e passa a **ler** o saldo do servidor (e, de preferência, assinar mudanças por realtime).
- `send_pix`, cofre/missão de guilda, convite, PvP e PvE passam a usar essa mesma função.
- Migração dos saldos atuais em uma única transação, com backup (cópia da tabela) antes.

Isso é uma mudança no site, não só no bot. Precisa de aprovação e de teste no navegador antes de ir para produção.

## 4. Vinculação Discord ↔ Crydan

- Contas que já entram com Discord: o ID está em `auth.identities.provider_id`.
- Demais contas: `/vincular` no Discord gera um código de uso único; o usuário confirma logado no site. Tabela nova `discord_links` (user_id, discord_id único, criada_em), com RLS ligada.
- O bot usa **service role** só no servidor (nunca no frontend) e chama funções próprias com `p_user` explícito, liberadas apenas para `service_role` (`revoke … from anon, authenticated`).
- Rate limit por usuário e idempotência por interação do Discord.

## 5. Mapa site → Discord

| Sistema | Situação | No Discord |
|---|---|---|
| Vincular conta | Parcial | `discord_links` + `/vincular` |
| Perfil, ranking, conta | Existe | Leitura |
| Saldo, transferência | Existe, fonte duplicada | Após seção 3 |
| Diário | Só cliente | Após seção 3 (regra no servidor) |
| Guildas | Existe (RPCs completas) | Leitura primeiro; ações via funções do bot |
| PvP | Existe (RPC) | Responder desafio via função do bot |
| PvE | RPC não usada | Decidir regras |
| Loja, inventário, empregos | Só cliente | Migrar lógica para o servidor antes |
| Social (posts, amigos, DMs) | Tabelas + RLS | Leitura/notificações |
| Notificações | Existe + push | Reenviar ao Discord (DM/canal) |
| Voz 24/7 | Não existe | Processo externo |

## 6. Voz

A Vercel não mantém conexão de voz persistente. Comandos de barra podem rodar como webhook em função serverless; o bot de call precisa de um processo sempre ligado (Railway, Fly.io ou VPS), com reconexão com backoff, trava contra loops e comando restrito para sair.

## 7. Fases

0. Aprovar o desenho da economia (seção 3).
1. Migration da economia + ajuste mínimo do cliente (parar de gravar saldo) + testes no navegador.
2. `discord_links`, `/vincular`, `/perfil`, `/saldo`, `/ranking`, `/conta`.
3. Guildas (leitura) e notificações no Discord.
4. Transferência, diário e PvP via funções do bot.
5. Voz como serviço separado.
6. Loja e inventário, depois de levar a lógica para o servidor.

## 8. Pendências desta auditoria

- Ler `src/economy/*.js`, `src/rpg/*.js` e as RPCs `guild_*` por completo.
- Conferir `trg_clamp_profile_stats` (o que ele impede em `profiles`).
- Verificar `send-push` (`verify_jwt: false`) e como o gatilho o chama.
- Playwright: ainda não usado; só faz sentido com o projeto rodando (ver `npm run dev`) e a rede liberada para instalar dependências.

## 9. Achados adicionais (segunda passada)

### 9.1 Permissões de funções (segurança)
Verificado com `has_function_privilege`:
- `create_notification` está executável por **anon e authenticated**: qualquer pessoa, até sem login, pode criar notificação com título, texto, link e remetente arbitrários para qualquer usuário (e disparar push). Risco de phishing e falsificação de remetente.
- `log_security_event` e `guild_ensure_active_mission` também estão abertas a anon.
- `admin_grant_crystals` está executável por anon, ao contrário do que o `SECURITY.md` afirma. A trava real é `is_admin()` dentro da função.
- Estão corretamente fechadas: `guild_add_wallet`, `guild_wallet_of`, `guild_add_xp`, `credit_crystals`.
- Correção proposta: `rascunho_01_hardening_grants.sql` (não aplicado). Todos os chamadores internos são `SECURITY DEFINER`, e nenhuma dessas três funções é chamada pelo frontend.

### 9.2 PvP: prêmio perdido quando o desafiante vence
`pvp_respond_challenge` credita o vencedor em `profiles.wallet`. O vencedor que **não** é quem respondeu (o desafiante) não recebe o valor em `saves`, e o próximo `syncProfile()` dele sobrescreve `profiles.wallet` com o saldo do `G`. Resultado: o prêmio desaparece. Só quem responde recebe, porque o cliente soma `gold_gain` localmente (`src/rpg/pvp.js:60`).

### 9.3 `profiles.wallet` e `bank`
Também graváveis pelo dono (apenas `clamp_profile_stats` limita). Não são confiáveis como fonte de saldo.
