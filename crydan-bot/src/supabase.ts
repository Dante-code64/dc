import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

// Service role ignora RLS. Por isso o bot NUNCA aceita ids de usuário vindos do
// Discord como parâmetro: o dono da conta é sempre resolvido por interaction.user.id.
export const supabase = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
