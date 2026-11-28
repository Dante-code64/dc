import { SlashCommandBuilder, MessageFlags } from 'discord.js';
import { supabase } from '../supabase.js';
import { embed, fmt } from '../theme.js';
import { resolveUser, NOT_LINKED } from '../user.js';
import type { Command } from './types.js';

interface ProfileRow {
  name: string | null; username: string | null; class: string | null;
  level: number | null; hp: number | null; max_hp: number | null;
  str: number; dex: number; int_: number; vit: number; wis: number;
  bio: string | null; battles: number | null; quests_completed: number | null;
  avatar_photo: string | null;
}

const command: Command = {
  data: new SlashCommandBuilder().setName('perfil').setDescription('Mostra o seu perfil no Crydan'),

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const uid = await resolveUser(interaction.user.id);
    if (!uid) return interaction.editReply(NOT_LINKED);

    const { data, error } = await supabase
      .from('profiles')
      .select('name,username,class,level,hp,max_hp,str,dex,int_,vit,wis,bio,battles,quests_completed,avatar_photo')
      .eq('id', uid)
      .maybeSingle();
    const p = data as ProfileRow | null;
    if (error || !p) return interaction.editReply('Perfil não encontrado.');

    const e = embed(p.name || 'Aventureiro')
      .setDescription(p.bio ? p.bio.slice(0, 300) : '*Sem bio.*')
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
  },
};
export default command;
