import { EmbedBuilder } from 'discord.js';

export const COLOR = 0x8b0000; // vermelho escuro Crydan

export function embed(title) {
  return new EmbedBuilder().setColor(COLOR).setTitle(title).setFooter({ text: 'CRYDAN' });
}

export const fmt = (n) => Number(n || 0).toLocaleString('pt-BR');
