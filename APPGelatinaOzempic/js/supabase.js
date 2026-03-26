// Preparado para integracion con Supabase
// Para usarlo en el futuro, solo descomenta e instala el SDK:
// import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'

const SUPABASE_URL = 'SUA_URL_AQUI';
const SUPABASE_KEY = 'SUA_KEY_AQUI';

// export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export const supabaseConfigInfo = {
    message: 'La app ya esta lista para Supabase. Agrega las credenciales cuando el backend este listo.',
    url: SUPABASE_URL
};
