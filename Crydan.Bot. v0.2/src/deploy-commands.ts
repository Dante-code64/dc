import { REST, Routes } from 'discord.js';
import { env } from './env.js';
import { commands } from './commands/index.js';

const body = commands.map((c) => c.data.toJSON());
const rest = new REST().setToken(env.discordToken);
const route = env.discordGuildId
  ? Routes.applicationGuildCommands(env.discordClientId, env.discordGuildId)
  : Routes.applicationCommands(env.discordClientId);

await rest.put(route, { body });
console.log(`${body.length} comandos registrados (${env.discordGuildId ? 'servidor' : 'global'}).`);
