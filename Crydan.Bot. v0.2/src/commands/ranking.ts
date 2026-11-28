import { SlashCommandBuilder, MessageFlags } from 'discord.js';
import { supabase } from '../supabase.js';
import { embed, fmt } from '../theme.js';
import type { Command } from './types.js';

interface Row { name: string | null; username: string | null; level: number | null; class: string | null }

const command: Command = {
  data: new SlashCommandBuilder().setName('ranking').setDescription('Top 10 jogadores por nível'),

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const { data, error } = await supabase
      .from('profiles')
      .select('name,username,level,class')
      .not('banned', 'is', true)
      .order('level', { ascending: false })
      .limit(10);
    if (error) return interaction.editReply('Não foi possível carregar o ranking.');

    const medals = ['🥇', '🥈', '🥉'];
    const lines = ((data ?? []) as Row[]).map(
      (r, i) =>
        `${medals[i] ?? `**${i + 1}.**`} ${r.name || r.username || 'Aventureiro'} — nível ${fmt(r.level)}${r.class ? ` · ${r.class}` : ''}`
    );
    return interaction.editReply({ embeds: [embed('Ranking Crydan').setDescription(lines.join('\n') || '—')] });
  },
};
export default command;
