import { SlashCommandBuilder, MessageFlags } from 'discord.js';
import { supabase } from '../lib/supabase.js';
import { embed, fmt } from '../lib/theme.js';

export const data = new SlashCommandBuilder()
  .setName('ranking')
  .setDescription('Top 10 jogadores por nível');

export async function execute(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const { data: rows, error } = await supabase
    .from('profiles')
    .select('name,username,level,class')
    .not('banned', 'is', true)
    .order('level', { ascending: false })
    .limit(10);
  if (error) return interaction.editReply('Não foi possível carregar o ranking.');

  const medals = ['🥇', '🥈', '🥉'];
  const lines = rows.map(
    (r, i) => `${medals[i] || `**${i + 1}.**`} ${r.name || r.username || 'Aventureiro'} — nível ${fmt(r.level)}${r.class ? ` · ${r.class}` : ''}`
  );
  return interaction.editReply({ embeds: [embed('Ranking Crydan').setDescription(lines.join('\n') || '—')] });
}
