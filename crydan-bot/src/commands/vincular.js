import { SlashCommandBuilder, MessageFlags } from 'discord.js';
import { supabase } from '../lib/supabase.js';
import { embed } from '../lib/theme.js';
import { resolveUser } from '../lib/user.js';

export const data = new SlashCommandBuilder()
  .setName('vincular')
  .setDescription('Vincula seu Discord à sua conta do Crydan');

export async function execute(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  if (await resolveUser(interaction.user.id)) {
    return interaction.editReply('Seu Discord já está vinculado ao Crydan.');
  }

  const { data: code, error } = await supabase.rpc('bot_create_link_code', {
    p_discord_id: interaction.user.id,
  });
  if (error) return interaction.editReply(`Não foi possível gerar o código: ${error.message}`);

  return interaction.editReply({
    embeds: [
      embed('Vincular conta')
        .setDescription(
          `Seu código: **\`${code}\`**\nValidade: 10 minutos, uso único.\n\n` +
            'No site do Crydan, logado na sua conta, informe este código em *Configurações → Discord*.\n' +
            'Nunca compartilhe este código com ninguém.'
        ),
    ],
  });
}
