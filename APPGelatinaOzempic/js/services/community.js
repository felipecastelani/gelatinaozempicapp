import { supabase } from './supabase.js';

export async function getPosts() {
    const { data, error } = await supabase
        .from('posts')
        .select(`
            id,
            content,
            image_url,
            created_at,
            is_edited,
            user_id,
            profiles ( id, full_name, avatar_url ),
            likes ( user_id ),
            comments ( id ),
            saves ( user_id )
        `)
        .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
}

export async function createPost(userId, content, imageUrl = null) {
    const payload = { user_id: userId, content };
    if (imageUrl) payload.image_url = imageUrl;

    const { data, error } = await supabase
        .from('posts')
        .insert(payload)
        .select(`
            id,
            content,
            image_url,
            created_at,
            is_edited,
            user_id,
            profiles ( id, full_name, avatar_url ),
            likes ( user_id ),
            comments ( id ),
            saves ( user_id )
        `)
        .single();

    if (error) throw error;
    return data;
}

export async function updatePost(postId, content) {
    const { data, error } = await supabase
        .from('posts')
        .update({ content, is_edited: true })
        .eq('id', postId)
        .select()
        .single();

    if (error) throw error;
    return data;
}

export async function deletePost(postId) {
    const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', postId);

    if (error) throw error;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const ALLOWED_TYPES_LABEL = 'JPEG, PNG, WebP o GIF';
const MAX_FILE_SIZE = 5 * 1024 * 1024;

export function validateImageFile(file) {
    if (!ALLOWED_TYPES.includes(file.type)) {
        throw new Error(
            `Formato no valido: "${file.type || file.name.split('.').pop().toUpperCase()}". ` +
            `Usa ${ALLOWED_TYPES_LABEL}.`
        );
    }

    if (file.size > MAX_FILE_SIZE) {
        const mb = (file.size / (1024 * 1024)).toFixed(1);
        throw new Error(`Imagen demasiado grande: ${mb} MB. El limite es de 5 MB.`);
    }
}

export async function uploadPostImage(userId, file) {
    validateImageFile(file);

    const ext = file.name.split('.').pop().toLowerCase();
    const path = `${userId}/${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
        .from('post-images')
        .upload(path, file, {
            cacheControl: '3600',
            upsert: false,
            contentType: file.type,
        });

    if (uploadError) {
        if (uploadError.statusCode === '413' || uploadError.message?.includes('too large')) {
            throw new Error('Imagen demasiado grande. El limite es de 5 MB.');
        }
        if (uploadError.message?.includes('mime')) {
            throw new Error(`Formato no permitido. Usa ${ALLOWED_TYPES_LABEL}.`);
        }
        throw uploadError;
    }

    const { data: urlData } = supabase.storage
        .from('post-images')
        .getPublicUrl(path);

    return urlData.publicUrl;
}

export async function toggleLike(postId, userId) {
    const { data: existing } = await supabase
        .from('likes')
        .select('id')
        .eq('post_id', postId)
        .eq('user_id', userId)
        .maybeSingle();

    if (existing) {
        const { error } = await supabase.from('likes').delete().eq('id', existing.id);
        if (error) throw error;
        return false;
    }

    const { error } = await supabase
        .from('likes')
        .insert({ post_id: postId, user_id: userId });
    if (error) throw error;
    return true;
}

export async function toggleSave(postId, userId) {
    const { data: existing } = await supabase
        .from('saves')
        .select('id')
        .eq('post_id', postId)
        .eq('user_id', userId)
        .maybeSingle();

    if (existing) {
        const { error } = await supabase.from('saves').delete().eq('id', existing.id);
        if (error) throw error;
        return false;
    }

    const { error } = await supabase
        .from('saves')
        .insert({ post_id: postId, user_id: userId });
    if (error) throw error;
    return true;
}

export async function getComments(postId) {
    const { data, error } = await supabase
        .from('comments')
        .select(`
            id,
            content,
            created_at,
            is_edited,
            user_id,
            profiles ( id, full_name, avatar_url )
        `)
        .eq('post_id', postId)
        .order('created_at', { ascending: true });

    if (error) throw error;
    return data || [];
}

export async function createComment(postId, userId, content) {
    const { data, error } = await supabase
        .from('comments')
        .insert({ post_id: postId, user_id: userId, content })
        .select(`
            id,
            content,
            created_at,
            is_edited,
            user_id,
            profiles ( id, full_name, avatar_url )
        `)
        .single();

    if (error) throw error;
    return data;
}

export async function updateComment(commentId, content) {
    const { data, error } = await supabase
        .from('comments')
        .update({ content, is_edited: true })
        .eq('id', commentId)
        .select()
        .single();

    if (error) throw error;
    return data;
}

export async function deleteComment(commentId) {
    const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', commentId);

    if (error) throw error;
}
