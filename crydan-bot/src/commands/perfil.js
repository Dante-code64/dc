import { SlashCommandBuilder, MessageFlags } from 'discord.js';
import { supabase } from '../lib/supabase.js';
import { embed, fmt } from '../lib/theme.js';
import { resolveUser, NOT_LINKED } from '../lib/user.js';

export const data = new SlashCommandBuilder()
  .setName('perfil')
  .setDescription('Mostra o seu perfil no Crydan');

export async function execute(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const uid = await resolveUser(interaction.user.id);
  if (!uid) return interaction.editReply(NOT_LINKED);

  const { data: p, error } = await supabase
    .from('profiles')
    .select('name,username,class,level,hp,max_hp,str,dex,int_,vit,wis,bio,battles,quests_completed,avatar_photo')
    .eq('id', uid)
    .maybeSingle();
  if (error || !p) return interaction.editReply('Perfil não encontrado.');

  const e = embed(p.name || 'Aventureiro')
    .setDescription(p.bio ? String(p.bio).slice(0, 300) : '*Sem bio.*')
    .addFields(
      { name: 'Classe', value: p.class || '—', inline: true },
      { name: 'Nível', value: fmt(p.level), inline: true },
      { name: 'HP', value: `${fmt(p.hp)}/${fmt(p.max_hp)}`, inline: true },
      { name: 'Atributos', value: `STR ${p.str} · DEX ${p.dex} · INT ${p.int_} · VIT ${p.vit} · WIS ${p.wis}` },
      { name: 'Batalhas', value: fmt(p.battles), inline: true },
      { name: 'Missões', value: fmt(p.quests_completed), inline: true }
    );
  if (p.username) e.setAuthor({ name: `@${p.username}` });
  if (p.avatar_photo && /^https:\/\//.test(p.avatar_photo)) e.setThumbnail(p.avatar_photo);

  return interaction.editReply({ embeds: [e] });
}
