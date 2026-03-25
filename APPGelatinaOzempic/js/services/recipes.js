import { supabase } from './supabase.js';

// ─── RECIPES ──────────────────────────────────────────────────────────────────

/**
 * Busca todas as receitas ordenadas pela semana.
 */
export async function getRecipes() {
    const { data, error } = await supabase
        .from('recipes')
        .select('id, title, description, week, time, difficulty, calories, image_url, video_url, ingredients, steps, is_premium')
        .order('week', { ascending: true });

    if (error) throw error;
    return data || [];
}

/**
 * Busca uma receita específica pelo ID.
 */
export async function getRecipeById(recipeId) {
    const { data, error } = await supabase
        .from('recipes')
        .select('id, title, description, week, time, difficulty, calories, image_url, video_url, ingredients, steps, is_premium')
        .eq('id', recipeId)
        .single();

    if (error) throw error;
    return data;
}

/**
 * Busca receitas disponíveis para um determinado nível de semana.
 * Retorna receitas cujo 'week' seja <= currentWeek.
 */
export async function getUnlockedRecipes(currentWeek) {
    const { data, error } = await supabase
        .from('recipes')
        .select('id, title, description, week, time, difficulty, calories, image_url, video_url, ingredients, steps, is_premium')
        .lte('week', currentWeek)
        .order('week', { ascending: true });

    if (error) throw error;
    return data || [];
}

// ─── RECIPE PROGRESS ──────────────────────────────────────────────────────────

/**
 * Busca os IDs das receitas concluídas pelo usuário.
 */
export async function getCompletedRecipes(userId) {
    const { data, error } = await supabase
        .from('user_recipe_progress')
        .select('recipe_id')
        .eq('user_id', userId);

    if (error) throw error;
    return (data || []).map(row => row.recipe_id);
}

/**
 * Marca uma receita como concluída pelo usuário.
 * Retorna true se inserida, false se já existia.
 */
export async function completeRecipe(userId, recipeId) {
    const { error } = await supabase
        .from('user_recipe_progress')
        .insert({ user_id: userId, recipe_id: recipeId });

    if (error) {
        // Código 23505 = unique constraint (já concluída)
        if (error.code === '23505') return false;
        throw error;
    }
    return true;
}

/**
 * Remove a conclusão de uma receita (desmarca como concluída).
 */
export async function uncompleteRecipe(userId, recipeId) {
    const { error } = await supabase
        .from('user_recipe_progress')
        .delete()
        .eq('user_id', userId)
        .eq('recipe_id', recipeId);

    if (error) throw error;
}
