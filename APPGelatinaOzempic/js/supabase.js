// Preparado para integração com o Supabase
// Para usar no futuro, basta descomentar e instalar o SDK:
// import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'

const SUPABASE_URL = 'SUA_URL_AQUI';
const SUPABASE_KEY = 'SUA_KEY_AQUI';

// export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export const supabaseConfigInfo = {
    message: 'App preparado para Supabase. Insira as credenciais quando o backend estiver pronto.',
    url: SUPABASE_URL
};
