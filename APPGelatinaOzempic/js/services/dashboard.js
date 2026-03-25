import { supabase } from './supabase.js';

// ─── BANNERS ──────────────────────────────────────────────────────────────────

/**
 * Busca todos os banners ativos ordenados pelo campo order_idx.
 */
export async function getBanners() {
    const { data, error } = await supabase
        .from('dashboard_banners')
        .select('id, title, description, image_url, order_idx')
        .eq('is_active', true)
        .order('order_idx', { ascending: true });

    if (error) throw error;
    return data || [];
}

// ─── MODULES ──────────────────────────────────────────────────────────────────

/**
 * Busca todos os módulos (semanas) ordenados pelo número da semana.
 */
export async function getModules() {
    const { data, error } = await supabase
        .from('modules')
        .select('id, week_number, title, summary, video_url, image_url, pdf_url')
        .order('week_number', { ascending: true });

    if (error) throw error;
    return data || [];
}

/**
 * Busca um módulo específico pelo número da semana.
 */
export async function getModuleByWeek(weekNumber) {
    const { data, error } = await supabase
        .from('modules')
        .select('id, week_number, title, summary, video_url, image_url, pdf_url')
        .eq('week_number', weekNumber)
        .single();

    if (error) throw error;
    return data;
}

// ─── MÓDULE PROGRESS ──────────────────────────────────────────────────────────

/**
 * Busca os IDs dos módulos concluídos pelo usuário.
 */
export async function getCompletedModules(userId) {
    const { data, error } = await supabase
        .from('user_module_progress')
        .select('module_id')
        .eq('user_id', userId);

    if (error) throw error;
    return (data || []).map(row => row.module_id);
}

/**
 * Marca um módulo como concluído pelo usuário.
 * Retorna true se inserido, false se já existia.
 */
export async function completeModule(userId, moduleId) {
    const { error } = await supabase
        .from('user_module_progress')
        .insert({ user_id: userId, module_id: moduleId });

    if (error) {
        // Código 23505 = unique constraint (já concluído)
        if (error.code === '23505') return false;
        throw error;
    }
    return true;
}

/**
 * Remove a conclusão de um módulo (desmarca como concluído).
 */
export async function uncompleteModule(userId, moduleId) {
    const { error } = await supabase
        .from('user_module_progress')
        .delete()
        .eq('user_id', userId)
        .eq('module_id', moduleId);

    if (error) throw error;
}
