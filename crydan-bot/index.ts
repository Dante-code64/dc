import { Client, Collection, GatewayIntentBits, MessageFlags } from 'discord.js';
import { env } from './env.js';
import { commands } from './commands/index.js';
import type { Command } from './commands/types.js';

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
  // Nomes vêm do banco: impede @everyone/@cargo injetados em embeds/mensagens.
  allowedMentions: { parse: [] },
});

const registry = new Collection<string, Command>(commands.map((c) => [c.data.name, c]));

const COOLDOWN_MS = 3000;
const lastUse = new Map<string, number>();
// Evita crescimento infinito do mapa em memória.
setInterval(() => {
  const limit = Date.now() - 60_000;
  for (const [id, t] of lastUse) if (t < limit) lastUse.delete(id);
}, 60_000).unref();

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  const cmd = registry.get(interaction.commandName);
  if (!cmd) return;

  const now = Date.now();
  if (now - (lastUse.get(interaction.user.id) ?? 0) < COOLDOWN_MS) {
    await interaction.reply({ content: 'Calma — aguarde alguns segundos.', flags: MessageFlags.Ephemeral }).catch(() => {});
    return;
  }
  lastUse.set(interaction.user.id, now);

  try {
    await cmd.execute(interaction);
  } catch (err) {
    console.error(`[${interaction.commandName}]`, err);
    const msg = 'Algo deu errado. Tente novamente em instantes.';
    if (interaction.deferred || interaction.replied) await interaction.editReply(msg).catch(() => {});
    else await interaction.reply({ content: msg, flags: MessageFlags.Ephemeral }).catch(() => {});
  }
});

client.once('ready', (c) => console.log(`Crydan bot online como ${c.user.tag}`));
process.on('unhandledRejection', (e) => console.error('[unhandledRejection]', e));

await client.login(env.discordToken);
