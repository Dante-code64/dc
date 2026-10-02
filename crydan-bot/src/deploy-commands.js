import 'dotenv/config';
import { REST, Routes } from 'discord.js';
import * as vincular from './commands/vincular.js';
import * as perfil from './commands/perfil.js';
import * as saldo from './commands/saldo.js';
import * as ranking from './commands/ranking.js';

const body = [vincular, perfil, saldo, ranking].map((c) => c.data.toJSON());
const { DISCORD_TOKEN, DISCORD_CLIENT_ID, DISCORD_GUILD_ID } = process.env;
const rest = new REST().setToken(DISCORD_TOKEN);

const route = DISCORD_GUILD_ID
  ? Routes.applicationGuildCommands(DISCORD_CLIENT_ID, DISCORD_GUILD_ID)
  : Routes.applicationCommands(DISCORD_CLIENT_ID);

await rest.put(route, { body });
console.log(`${body.length} comandos registrados (${DISCORD_GUILD_ID ? 'servidor' : 'global'}).`);
