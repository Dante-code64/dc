import { SlashCommandBuilder, MessageFlags } from 'discord.js';
import { supabase } from '../supabase.js';
import { embed, fmt } from '../theme.js';
import { resolveUser, NOT_LINKED } from '../user.js';
import type { Command } from './types.js';

// SOMENTE LEITURA. Cry vem de saves.data (fonte usada por send_pix/guildas);
// Crystar vem de profiles.crystals (só alterado por RPC no servidor).
// Nenhuma escrita de saldo pelo bot até a economia ser redesenhada (ver auditoria §3).
const command: Command = {
  data: new SlashCommandBuilder().setName('saldo').setDescription('Mostra seu saldo de Cry e Crystar'),

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const uid = await resolveUser(interaction.user.id);
    if (!uid) return interaction.editReply(NOT_LINKED);

    const [save, prof] = await Promise.all([
      supabase.from('saves').select('data').eq('id', uid).maybeSingle(),
      supabase.from('profiles').select('crystals').eq('id', uid).maybeSingle(),
    ]);
    if (save.error || prof.error) return interaction.editReply('Não foi possível ler o saldo agora.');

    const d = (save.data?.data ?? {}) as { wallet?: number; bank?: number };
    const crystals = (prof.data as { crystals?: number } | null)?.crystals;

    return interaction.editReply({
      embeds: [
        embed('Seu saldo')
          .addFields(
            { name: 'Carteira', value: `${fmt(d.wallet)} Cry`, inline: true },
            { name: 'Banco', value: `${fmt(d.bank)} Cry`, inline: true },
            { name: 'Crystar', value: `💎 ${fmt(crystals)}`, inline: true }
          )
          .setFooter({ text: 'CRYDAN · conforme o último save do site' }),
      ],
    });
  },
};
export default command;
