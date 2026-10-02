import { SlashCommandBuilder, MessageFlags } from 'discord.js';
import { supabase } from '../lib/supabase.js';
import { embed, fmt } from '../lib/theme.js';
import { resolveUser, NOT_LINKED } from '../lib/user.js';

export const data = new SlashCommandBuilder()
  .setName('saldo')
  .setDescription('Mostra seu saldo de Cry e Crystar');

// SOMENTE LEITURA. Cry vem de saves.data (fonte usada por send_pix/guildas);
// Crystar vem de profiles.crystals (só alterado por RPC no servidor).
// Nenhuma escrita de saldo pelo bot até a economia ser redesenhada (ver auditoria §3).
export async function execute(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const uid = await resolveUser(interaction.user.id);
  if (!uid) return interaction.editReply(NOT_LINKED);

  const [{ data: save }, { data: prof }] = await Promise.all([
    supabase.from('saves').select('data').eq('id', uid).maybeSingle(),
    supabase.from('profiles').select('crystals').eq('id', uid).maybeSingle(),
  ]);
  const d = save?.data || {};

  return interaction.editReply({
    embeds: [
      embed('Seu saldo').addFields(
        { name: 'Carteira', value: `${fmt(d.wallet)} Cry`, inline: true },
        { name: 'Banco', value: `${fmt(d.bank)} Cry`, inline: true },
        { name: 'Crystar', value: `💎 ${fmt(prof?.crystals)}`, inline: true }
      ),
    ],
  });
}
