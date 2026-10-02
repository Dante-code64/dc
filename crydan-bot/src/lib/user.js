import { supabase } from './supabase.js';

// Retorna o uuid do Crydan para um id do Discord, ou null se não vinculado.
// (discord_links primeiro; depois contas que entraram no site com Discord OAuth.)
export async function resolveUser(discordId) {
  const { data, error } = await supabase.rpc('bot_resolve_user', { p_discord_id: String(discordId) });
  if (error) throw error;
  return data || null;
}

export const NOT_LINKED =
  'Sua conta do Discord ainda não está vinculada ao Crydan. Use `/vincular`.';
