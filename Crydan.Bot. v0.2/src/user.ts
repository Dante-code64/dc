import { supabase } from './supabase.js';

// uuid do Crydan para um id do Discord, ou null se não vinculado.
export async function resolveUser(discordId: string): Promise<string | null> {
  const { data, error } = await supabase.rpc('bot_resolve_user', { p_discord_id: discordId });
  if (error) throw error;
  return (data as string | null) ?? null;
}

export const NOT_LINKED = 'Sua conta do Discord ainda não está vinculada ao Crydan. Use `/vincular`.';
