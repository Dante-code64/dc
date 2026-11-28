import { EmbedBuilder } from 'discord.js';

export const COLOR = 0x2563eb; // azul Crydan

export function embed(title: string): EmbedBuilder {
  return new EmbedBuilder().setColor(COLOR).setTitle(title).setFooter({ text: 'CRYDAN' });
}

export const fmt = (n: unknown): string => Number(n ?? 0).toLocaleString('pt-BR');
