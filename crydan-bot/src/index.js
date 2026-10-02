import 'dotenv/config';
import { Client, Collection, GatewayIntentBits, MessageFlags } from 'discord.js';
import * as vincular from './commands/vincular.js';
import * as perfil from './commands/perfil.js';
import * as saldo from './commands/saldo.js';
import * as ranking from './commands/ranking.js';

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
  // Nomes de jogador vêm do banco: impede @everyone/@role injetados em embeds/mensagens.
  allowedMentions: { parse: [] },
});

client.commands = new Collection(
  [vincular, perfil, saldo, ranking].map((c) => [c.data.name, c])
);

const COOLDOWN_MS = 3000;
const lastUse = new Map();

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  const cmd = client.commands.get(interaction.commandName);
  if (!cmd) return;

  const now = Date.now();
  if (now - (lastUse.get(interaction.user.id) || 0) < COOLDOWN_MS) {
    return interaction.reply({ content: 'Calma — aguarde alguns segundos.', flags: MessageFlags.Ephemeral });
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
client.login(process.env.DISCORD_TOKEN);
