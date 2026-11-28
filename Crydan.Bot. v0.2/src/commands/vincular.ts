import { SlashCommandBuilder, MessageFlags } from 'discord.js';
import { supabase } from '../supabase.js';
import { embed } from '../theme.js';
import { resolveUser } from '../user.js';
import type { Command } from './types.js';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('vincular')
    .setDescription('Vincula seu Discord à sua conta do Crydan'),

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    if (await resolveUser(interaction.user.id)) {
      return interaction.editReply('Seu Discord já está vinculado ao Crydan.');
    }

    const { data: code, error } = await supabase.rpc('bot_create_link_code', {
      p_discord_id: interaction.user.id,
    });
    if (error) {
      // Mensagens do banco são esperadas aqui (ex.: muitos códigos pendentes), mas não vazamos detalhes técnicos.
      const known = /Muitos códigos|já está vinculado/.test(error.message);
      console.error('[vincular]', error.message);
      return interaction.editReply(
        known ? error.message : 'Não foi possível gerar o código agora. Tente em instantes.'
      );
    }

    return interaction.editReply({
      embeds: [
        embed('Vincular conta').setDescription(
          `Seu código: **\`${String(code)}\`**\nValidade: 10 minutos, uso único.\n\n` +
            'No site do Crydan, logado na sua conta, informe este código em *Configurações → Discord*.\n' +
            'Nunca compartilhe este código com ninguém.'
        ),
      ],
    });
  },
};
export default command;
