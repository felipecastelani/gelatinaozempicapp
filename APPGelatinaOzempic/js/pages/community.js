import { State } from '../state.js';
import {
    getPosts,
    createPost,
    updatePost,
    deletePost,
    uploadPostImage,
    validateImageFile,
    toggleLike,
    toggleSave,
    getComments,
    createComment,
    updateComment,
    deleteComment,
} from '../services/community.js';

function escapeHtml(text = '') {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function formatDate(isoString) {
    const date = new Date(isoString);
    const diffMin = Math.floor((Date.now() - date.getTime()) / 60000);
    if (diffMin < 1) return 'ahora';
    if (diffMin < 60) return `hace ${diffMin} min`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `hace ${diffHours} h`;
    return date.toLocaleDateString('es-419');
}

function getInitial(name) {
    return (name || 'A').charAt(0).toUpperCase();
}

function renderAvatar(profile, fallbackName) {
    if (profile?.avatar_url) {
        return `<img src="${profile.avatar_url}" alt="Avatar del usuario" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" />`;
    }
    return getInitial(profile?.full_name || fallbackName);
}

function editedTag(isEdited) {
    return isEdited ? '&nbsp;&nbsp;<span style="font-size:10px;color:var(--color-text-muted);">(Editado)</span>' : '';
}

export function renderCommunity() {
    const el = document.createElement('div');
    const userName = State.profile?.full_name || State.user?.email?.split('@')[0] || 'Tu';
    const userAvatar = renderAvatar(State.profile, userName);

    el.className = 'community-container';
    el.innerHTML = `
        <header class="community-header mb-4">
            <h2 class="text-gradient" style="font-size:22px;font-weight:700;margin-bottom:2px;">Comunidad</h2>
            <p style="color:var(--color-text-muted);font-size:13px;">Comparte tu proceso</p>
        </header>

        <div class="glass-card create-post-card mb-4">
            <div style="display:flex;gap:12px;align-items:flex-start;margin-bottom:12px;">
                <div class="avatar-circle" style="width:40px;height:40px;font-size:16px;flex-shrink:0;">${userAvatar}</div>
                <textarea id="post-input" rows="3" placeholder="Que estas pensando? Comparte tu proceso..."
                    style="flex:1;background:rgba(255,255,255,0.05);border:1px solid var(--color-border);border-radius:12px;padding:12px;color:white;font-size:14px;font-family:inherit;resize:none;outline:none;line-height:1.5;"></textarea>
            </div>

            <div id="image-preview-wrap" style="display:none;position:relative;margin-bottom:12px;border-radius:12px;overflow:hidden;">
                <img id="image-preview" alt="Vista previa" style="width:100%;max-height:220px;object-fit:cover;display:block;" />
                <button id="remove-image-btn" style="position:absolute;top:8px;right:8px;width:28px;height:28px;border:none;border-radius:50%;background:rgba(0,0,0,0.6);color:white;cursor:pointer;">x</button>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--color-border);padding-top:12px;">
                <label id="image-btn" for="post-image-input" style="display:flex;align-items:center;gap:6px;padding:8px 14px;border-radius:8px;cursor:pointer;border:1px solid var(--color-border);font-size:13px;color:var(--color-text-secondary);">
                    <i class="ph-image" style="font-size:18px;"></i>
                    <span>Foto</span>
                </label>
                <input id="post-image-input" type="file" accept="image/*" style="display:none;" />
                <button id="post-btn" class="btn btn-primary" style="padding:8px 24px;font-size:14px;border-radius:10px;width:auto;min-width:100px;">Publicar</button>
            </div>

            <div id="upload-progress" style="display:none;margin-top:10px;">
                <div style="height:3px;background:var(--color-border);border-radius:4px;overflow:hidden;">
                    <div id="upload-bar" style="height:100%;width:0%;background:var(--gradient-brand);transition:width 0.3s;"></div>
                </div>
                <p id="upload-status" style="font-size:11px;color:var(--color-text-muted);margin-top:4px;text-align:center;"></p>
            </div>

            <p id="post-error" style="color:var(--color-error);font-size:12px;margin-top:8px;min-height:16px;text-align:center;"></p>
        </div>

        <div class="community-filters mb-3" style="display:flex;gap:12px;border-bottom:1px solid var(--color-border);padding-bottom:12px;">
            <button id="filter-all" class="filter-btn active" style="background:transparent;border:none;color:white;font-size:14px;font-weight:600;padding:6px 12px;cursor:pointer;">Comunidad</button>
            <button id="filter-saved" class="filter-btn" style="background:transparent;border:none;color:var(--color-text-muted);font-size:14px;font-weight:600;padding:6px 12px;cursor:pointer;">Guardados</button>
        </div>

        <div id="feed" style="display:flex;flex-direction:column;gap:16px;">
            <div class="loader-wrapper"><div class="loader"></div></div>
        </div>
    `;

    const refs = {
        feed: el.querySelector('#feed'),
        postBtn: el.querySelector('#post-btn'),
        postInput: el.querySelector('#post-input'),
        postError: el.querySelector('#post-error'),
        imageInput: el.querySelector('#post-image-input'),
        imagePreview: el.querySelector('#image-preview'),
        previewWrap: el.querySelector('#image-preview-wrap'),
        removeImgBtn: el.querySelector('#remove-image-btn'),
        uploadProgress: el.querySelector('#upload-progress'),
        uploadBar: el.querySelector('#upload-bar'),
        uploadStatus: el.querySelector('#upload-status'),
        filterAllBtn: el.querySelector('#filter-all'),
        filterSavedBtn: el.querySelector('#filter-saved'),
        imageBtn: el.querySelector('#image-btn'),
    };

    let selectedFile = null;
    let currentFilter = 'all';

    const imageErrorEl = document.createElement('p');
    imageErrorEl.style.cssText = 'color:var(--color-error);font-size:12px;margin-top:6px;min-height:16px;display:none;';
    refs.uploadProgress.after(imageErrorEl);

    const clearImageError = () => {
        imageErrorEl.textContent = '';
        imageErrorEl.style.display = 'none';
        refs.imageBtn.style.borderColor = 'var(--color-border)';
        refs.imageBtn.style.color = 'var(--color-text-secondary)';
    };

    const showImageError = (msg) => {
        imageErrorEl.textContent = msg;
        imageErrorEl.style.display = 'block';
        refs.imageBtn.style.borderColor = 'var(--color-error)';
        refs.imageBtn.style.color = 'var(--color-error)';
    };

    const resetComposer = () => {
        refs.postInput.value = '';
        refs.imageInput.value = '';
        refs.imagePreview.removeAttribute('src');
        refs.previewWrap.style.display = 'none';
        selectedFile = null;
        clearImageError();
    };

    const setFilter = (filterType) => {
        if (currentFilter === filterType) return;
        currentFilter = filterType;
        refs.filterAllBtn.style.color = filterType === 'all' ? 'white' : 'var(--color-text-muted)';
        refs.filterSavedBtn.style.color = filterType === 'saved' ? 'white' : 'var(--color-text-muted)';
        refs.filterAllBtn.classList.toggle('active', filterType === 'all');
        refs.filterSavedBtn.classList.toggle('active', filterType === 'saved');
        loadFeed();
    };

    refs.filterAllBtn.addEventListener('click', () => setFilter('all'));
    refs.filterSavedBtn.addEventListener('click', () => setFilter('saved'));

    refs.postInput.addEventListener('focus', () => {
        refs.postInput.style.borderColor = 'var(--color-primary)';
    });
    refs.postInput.addEventListener('blur', () => {
        refs.postInput.style.borderColor = 'var(--color-border)';
    });

    refs.imageInput.addEventListener('change', () => {
        const file = refs.imageInput.files[0];
        if (!file) return;

        try {
            validateImageFile(file);
        } catch (err) {
            refs.imageInput.value = '';
            selectedFile = null;
            refs.imagePreview.removeAttribute('src');
            refs.previewWrap.style.display = 'none';
            showImageError(err.message);
            return;
        }

        clearImageError();
        selectedFile = file;
        const reader = new FileReader();
        reader.onload = (e) => {
            refs.imagePreview.src = e.target.result;
            refs.previewWrap.style.display = 'block';
        };
        reader.readAsDataURL(file);
    });

    refs.removeImgBtn.addEventListener('click', resetComposer);

    refs.postBtn.addEventListener('click', async () => {
        const content = refs.postInput.value.trim();
        if (!content && !selectedFile) {
            refs.postError.textContent = 'Escribe algo o agrega una foto antes de publicar.';
            return;
        }

        if (selectedFile) {
            try {
                validateImageFile(selectedFile);
            } catch (err) {
                showImageError(err.message);
                return;
            }
        }

        refs.postBtn.disabled = true;
        refs.postBtn.innerHTML = '<div class="loader" style="width:16px;height:16px;border-width:2px;margin:auto;"></div>';
        refs.postError.textContent = '';
        clearImageError();

        try {
            let imageUrl = null;
            if (selectedFile) {
                refs.uploadProgress.style.display = 'block';
                refs.uploadStatus.textContent = 'Subiendo imagen...';
                refs.uploadBar.style.width = '30%';
                imageUrl = await uploadPostImage(State.user.id, selectedFile);
                refs.uploadBar.style.width = '80%';
                refs.uploadStatus.textContent = 'Imagen guardada';
                await new Promise(resolve => setTimeout(resolve, 400));
            }

            refs.uploadBar.style.width = '100%';
            refs.uploadStatus.textContent = 'Publicando...';
            await createPost(State.user.id, content || ' ', imageUrl);
            resetComposer();
            await loadFeed();
        } catch (err) {
            const msg = err.message || 'Intentalo de nuevo.';
            if (selectedFile && (msg.includes('MB') || msg.includes('formato') || msg.includes('Formato'))) {
                showImageError(msg);
            } else {
                refs.postError.textContent = `Error al publicar: ${msg}`;
            }
        } finally {
            refs.postBtn.disabled = false;
            refs.postBtn.textContent = 'Publicar';
            refs.uploadProgress.style.display = 'none';
            refs.uploadBar.style.width = '0%';
            refs.uploadStatus.textContent = '';
        }
    });

    async function loadFeed() {
        refs.feed.innerHTML = '<div class="loader-wrapper"><div class="loader"></div></div>';
        try {
            let posts = await getPosts();
            if (currentFilter === 'saved' && State.user?.id) {
                posts = posts.filter(post => post.saves?.some(save => save.user_id === State.user.id));
            }

            if (!posts.length) {
                refs.feed.innerHTML = `
                    <div style="text-align:center;padding:60px 20px;">
                        <i class="${currentFilter === 'saved' ? 'ph-bookmark-simple' : 'ph-chat-circle-dots'}" style="font-size:48px;color:var(--color-text-muted);display:block;margin-bottom:12px;"></i>
                        <p style="color:var(--color-text-muted);font-size:15px;">${currentFilter === 'saved'
                            ? 'Todavia no guardaste ninguna publicacion.'
                            : 'Todavia no hay publicaciones. Se la primera persona en compartir.'}</p>
                    </div>`;
                return;
            }

            refs.feed.innerHTML = '';
            posts.forEach(post => refs.feed.appendChild(buildPostCard(post)));
        } catch (err) {
            console.error('[loadFeed]', err);
            refs.feed.innerHTML = '<p style="text-align:center;color:var(--color-error);padding:24px;">Error al cargar las publicaciones.</p>';
        }
    }

    loadFeed();
    return el;
}

function buildPostCard(post) {
    const userId = State.user?.id;
    const authorProfile = post.profiles || {};
    const authorName = authorProfile.full_name || 'Anonimo';
    const userLiked = post.likes?.some(like => like.user_id === userId) ?? false;
    const userSaved = post.saves?.some(save => save.user_id === userId) ?? false;
    const isOwner = userId && post.user_id === userId;

    const card = document.createElement('div');
    card.className = 'glass-card post-card';
    card.style.cssText = 'padding:20px;border-radius:16px;';
    card.dataset.postId = post.id;
    card.innerHTML = `
        <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:14px;">
            <div style="display:flex;align-items:center;gap:12px;">
                <div class="avatar-circle" style="width:38px;height:38px;font-size:14px;flex-shrink:0;">${renderAvatar(authorProfile, authorName)}</div>
                <div>
                    <h4 style="font-size:14px;font-weight:600;margin:0;">${escapeHtml(authorName)}</h4>
                    <span style="font-size:11px;color:var(--color-text-muted);">${formatDate(post.created_at)}${editedTag(post.is_edited)}</span>
                </div>
            </div>
            ${isOwner ? `
                <div class="post-options-wrapper" style="position:relative;">
                    <button class="btn-post-options" style="background:transparent;border:none;color:var(--color-text-muted);padding:4px;cursor:pointer;">
                        <i class="ph-dots-three-vertical" style="font-size:20px;"></i>
                    </button>
                    <div class="post-options-menu glass-card" style="display:none;position:absolute;top:100%;right:0;padding:4px;min-width:110px;z-index:10;border-radius:8px;">
                        <button class="btn-edit-post" style="width:100%;text-align:left;background:transparent;border:none;color:white;padding:8px 12px;font-size:13px;cursor:pointer;">Editar</button>
                        <button class="btn-delete-post" style="width:100%;text-align:left;background:transparent;border:none;color:var(--color-error);padding:8px 12px;font-size:13px;cursor:pointer;">Eliminar</button>
                    </div>
                </div>` : ''}
        </div>

        <div class="post-content-wrap">
            ${post.content && post.content.trim() !== ' '
                ? `<p class="post-content" style="font-size:14px;line-height:1.7;margin-bottom:${post.image_url ? '14px' : '16px'};color:rgba(255,255,255,0.9);">${escapeHtml(post.content)}</p>`
                : ''}
        </div>

        <div class="post-edit-wrap" style="display:none;margin-bottom:16px;">
            <textarea class="edit-post-input" rows="3" style="width:100%;background:rgba(255,255,255,0.05);border:1px solid var(--color-border);border-radius:12px;padding:12px;color:white;font-size:14px;font-family:inherit;resize:none;outline:none;line-height:1.5;margin-bottom:8px;">${escapeHtml(post.content || '')}</textarea>
            <div style="display:flex;justify-content:flex-end;gap:8px;">
                <button class="btn-cancel-edit btn-outline" style="padding:4px 12px;border-radius:6px;font-size:12px;width:auto;">Cancelar</button>
                <button class="btn-save-edit btn-primary" style="padding:4px 12px;border-radius:6px;font-size:12px;width:auto;">Guardar</button>
            </div>
        </div>

        ${post.image_url ? `<div style="margin-bottom:16px;border-radius:12px;overflow:hidden;"><img src="${escapeHtml(post.image_url)}" alt="Foto de la publicacion" style="width:100%;max-height:300px;object-fit:cover;display:block;" loading="lazy" /></div>` : ''}

        <div style="display:flex;align-items:center;gap:4px;border-top:1px solid var(--color-border);padding-top:12px;">
            <button class="post-action-btn btn-like" data-liked="${userLiked}" style="display:flex;align-items:center;gap:5px;padding:7px 12px;border-radius:8px;border:none;background:transparent;cursor:pointer;font-size:13px;color:${userLiked ? 'var(--color-primary-light)' : 'var(--color-text-secondary)'};">
                <i class="${userLiked ? 'ph-heart-fill' : 'ph-heart'}" style="font-size:18px;"></i>
                <span class="like-count">${post.likes?.length ?? 0}</span>
            </button>
            <button class="post-action-btn btn-comment" style="display:flex;align-items:center;gap:5px;padding:7px 12px;border-radius:8px;border:none;background:transparent;cursor:pointer;font-size:13px;color:var(--color-text-secondary);">
                <i class="ph-chat-circle" style="font-size:18px;"></i>
                <span class="comment-count">${post.comments?.length ?? 0}</span>
            </button>
            <button class="post-action-btn btn-save" data-saved="${userSaved}" style="display:flex;align-items:center;gap:5px;padding:7px 12px;border-radius:8px;border:none;background:transparent;cursor:pointer;font-size:13px;color:${userSaved ? 'var(--color-primary-light)' : 'var(--color-text-secondary)'};margin-left:auto;">
                <i class="${userSaved ? 'ph-bookmark-fill' : 'ph-bookmark-simple'}" style="font-size:18px;"></i>
            </button>
        </div>

        <div class="comments-section" style="display:none;margin-top:14px;border-top:1px solid var(--color-border);padding-top:14px;">
            <div class="comments-list" style="display:flex;flex-direction:column;gap:10px;margin-bottom:12px;"></div>
            <div style="display:flex;gap:8px;align-items:center;">
                <div class="avatar-circle" style="width:28px;height:28px;font-size:11px;flex-shrink:0;">${getInitial(State.profile?.full_name || State.user?.email || 'T')}</div>
                <div style="flex:1;display:flex;gap:6px;">
                    <input type="text" class="comment-input" placeholder="Escribe un comentario..." style="flex:1;background:rgba(255,255,255,0.06);border:1px solid var(--color-border);border-radius:8px;padding:8px 12px;color:white;font-size:13px;font-family:inherit;outline:none;" />
                    <button class="comment-send-btn" style="padding:8px 14px;border-radius:8px;background:var(--gradient-brand);border:none;color:white;font-size:13px;cursor:pointer;">Enviar</button>
                </div>
            </div>
        </div>
    `;

    bindPostActions(card, post, isOwner);
    bindLike(card, post.id, userId);
    bindSave(card, post.id, userId);
    bindComments(card, post.id, userId);
    return card;
}

function bindPostActions(card, post, isOwner) {
    if (!isOwner) return;

    const menu = card.querySelector('.post-options-menu');
    const toggleBtn = card.querySelector('.btn-post-options');
    const contentWrap = card.querySelector('.post-content-wrap');
    const editWrap = card.querySelector('.post-edit-wrap');
    const editInput = card.querySelector('.edit-post-input');
    const saveBtn = card.querySelector('.btn-save-edit');

    toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
    });

    document.addEventListener('click', () => {
        menu.style.display = 'none';
    });

    card.querySelector('.btn-edit-post').addEventListener('click', () => {
        menu.style.display = 'none';
        contentWrap.style.display = 'none';
        editWrap.style.display = 'block';
        editInput.focus();
        editInput.selectionStart = editInput.selectionEnd = editInput.value.length;
    });

    card.querySelector('.btn-cancel-edit').addEventListener('click', () => {
        editWrap.style.display = 'none';
        contentWrap.style.display = 'block';
        editInput.value = post.content || '';
    });

    saveBtn.addEventListener('click', async () => {
        const nextContent = editInput.value.trim();
        if (!nextContent) return;

        saveBtn.disabled = true;
        saveBtn.textContent = '...';
        try {
            await updatePost(post.id, nextContent);
            post.content = nextContent;
            post.is_edited = true;
            contentWrap.innerHTML = `<p class="post-content" style="font-size:14px;line-height:1.7;margin-bottom:${post.image_url ? '14px' : '16px'};color:rgba(255,255,255,0.9);">${escapeHtml(nextContent)}</p>`;
            const timeEl = card.querySelector('.avatar-circle').nextElementSibling.querySelector('span');
            if (timeEl) timeEl.innerHTML = `${formatDate(post.created_at)}${editedTag(true)}`;
            editWrap.style.display = 'none';
            contentWrap.style.display = 'block';
        } catch (err) {
            alert('Error al editar: ' + err.message);
        } finally {
            saveBtn.disabled = false;
            saveBtn.textContent = 'Guardar';
        }
    });

    card.querySelector('.btn-delete-post').addEventListener('click', async () => {
        menu.style.display = 'none';
        if (!confirm('Quieres eliminar esta publicacion? Esta accion no se puede deshacer.')) return;
        try {
            await deletePost(post.id);
            card.remove();
        } catch (err) {
            alert('Error al eliminar: ' + err.message);
        }
    });
}

function bindLike(card, postId, userId) {
    const likeBtn = card.querySelector('.btn-like');
    const likeIcon = likeBtn.querySelector('i');
    const likeCount = likeBtn.querySelector('.like-count');

    likeBtn.addEventListener('click', async () => {
        if (!userId) return;
        const isLiked = likeBtn.dataset.liked === 'true';
        const nextLiked = !isLiked;

        likeBtn.dataset.liked = String(nextLiked);
        likeIcon.className = nextLiked ? 'ph-heart-fill' : 'ph-heart';
        likeBtn.style.color = nextLiked ? 'var(--color-primary-light)' : 'var(--color-text-secondary)';
        likeCount.textContent = Math.max(0, parseInt(likeCount.textContent) + (nextLiked ? 1 : -1));

        try {
            await toggleLike(postId, userId);
        } catch (err) {
            likeBtn.dataset.liked = String(isLiked);
            likeIcon.className = isLiked ? 'ph-heart-fill' : 'ph-heart';
            likeBtn.style.color = isLiked ? 'var(--color-primary-light)' : 'var(--color-text-secondary)';
            likeCount.textContent = Math.max(0, parseInt(likeCount.textContent) + (isLiked ? 1 : -1));
        }
    });
}

function bindSave(card, postId, userId) {
    const saveBtn = card.querySelector('.btn-save');
    const saveIcon = saveBtn.querySelector('i');

    saveBtn.addEventListener('click', async () => {
        if (!userId) return;
        const isSaved = saveBtn.dataset.saved === 'true';
        const nextSaved = !isSaved;

        saveBtn.dataset.saved = String(nextSaved);
        saveIcon.className = nextSaved ? 'ph-bookmark-fill' : 'ph-bookmark-simple';
        saveBtn.style.color = nextSaved ? 'var(--color-primary-light)' : 'var(--color-text-secondary)';

        try {
            await toggleSave(postId, userId);
        } catch (err) {
            saveBtn.dataset.saved = String(isSaved);
            saveIcon.className = isSaved ? 'ph-bookmark-fill' : 'ph-bookmark-simple';
            saveBtn.style.color = isSaved ? 'var(--color-primary-light)' : 'var(--color-text-secondary)';
        }
    });
}

function renderCommentsList(container, comments) {
    container.innerHTML = '';
    if (!comments.length) {
        container.innerHTML = '<p style="font-size:12px;color:var(--color-text-muted);text-align:center;padding:8px 0;">Todavia no hay comentarios.</p>';
        return;
    }
    comments.forEach(comment => appendCommentItem(container, comment));
}

function bindComments(card, postId, userId) {
    const commentBtn = card.querySelector('.btn-comment');
    const section = card.querySelector('.comments-section');
    const list = card.querySelector('.comments-list');
    const input = card.querySelector('.comment-input');
    const sendBtn = card.querySelector('.comment-send-btn');
    const count = card.querySelector('.comment-count');
    let loaded = false;

    commentBtn.addEventListener('click', async () => {
        const isOpen = section.style.display !== 'none';
        section.style.display = isOpen ? 'none' : 'block';
        if (isOpen || loaded) return;

        list.innerHTML = '<div class="loader-wrapper" style="padding:20px 0;"><div class="loader" style="width:20px;height:20px;border-width:2px;"></div></div>';
        try {
            const comments = await getComments(postId);
            loaded = true;
            renderCommentsList(list, comments);
        } catch (err) {
            list.innerHTML = '<p style="font-size:12px;color:var(--color-error);">Error al cargar los comentarios.</p>';
        }
    });

    const sendComment = async () => {
        const text = input.value.trim();
        if (!text || !userId) return;

        sendBtn.disabled = true;
        sendBtn.textContent = '...';
        try {
            const newComment = await createComment(postId, userId, text);
            input.value = '';
            loaded = true;
            appendCommentItem(list, newComment);
            count.textContent = parseInt(count.textContent) + 1;
        } catch (err) {
            console.error('[createComment]', err);
        } finally {
            sendBtn.disabled = false;
            sendBtn.textContent = 'Enviar';
        }
    };

    sendBtn.addEventListener('click', sendComment);
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendComment();
        }
    });
}

function appendCommentItem(container, comment) {
    const userId = State.user?.id;
    const isOwner = userId && comment.user_id === userId;
    const authorProfile = comment.profiles || {};
    const authorName = authorProfile.full_name || 'Anonimo';

    const item = document.createElement('div');
    item.style.cssText = 'display:flex;gap:8px;align-items:flex-start;';
    item.innerHTML = `
        <div class="avatar-circle" style="width:28px;height:28px;font-size:11px;flex-shrink:0;">${renderAvatar(authorProfile, authorName)}</div>
        <div style="flex:1;background:rgba(255,255,255,0.05);border-radius:10px;padding:8px 12px;position:relative;">
            <div style="display:flex;align-items:baseline;justify-content:space-between;margin-bottom:3px;">
                <div style="display:flex;align-items:baseline;gap:8px;">
                    <span style="font-size:12px;font-weight:600;color:white;">${escapeHtml(authorName)}</span>
                    <span class="comment-time" style="font-size:10px;color:var(--color-text-muted);">${formatDate(comment.created_at)}${editedTag(comment.is_edited)}</span>
                </div>
                ${isOwner ? `
                    <div class="comment-options-wrapper">
                        <button class="btn-comment-options" style="background:transparent;border:none;color:var(--color-text-muted);padding:0 4px;cursor:pointer;">
                            <i class="ph-dots-three-vertical"></i>
                        </button>
                        <div class="comment-options-menu glass-card" style="display:none;position:absolute;top:28px;right:8px;padding:4px;min-width:100px;z-index:20;border-radius:8px;">
                            <button class="btn-edit-comment" style="width:100%;text-align:left;background:transparent;border:none;color:white;padding:6px 10px;font-size:12px;cursor:pointer;">Editar</button>
                            <button class="btn-delete-comment" style="width:100%;text-align:left;background:transparent;border:none;color:var(--color-error);padding:6px 10px;font-size:12px;cursor:pointer;">Eliminar</button>
                        </div>
                    </div>` : ''}
            </div>

            <div class="comment-content-wrap">
                <p style="font-size:13px;color:rgba(255,255,255,0.85);line-height:1.5;margin:0;">${escapeHtml(comment.content)}</p>
            </div>

            <div class="comment-edit-wrap" style="display:none;margin-top:8px;">
                <input type="text" class="edit-comment-input" value="${escapeHtml(comment.content)}" style="width:100%;background:rgba(255,255,255,0.06);border:1px solid var(--color-border);border-radius:6px;padding:6px 10px;color:white;font-size:13px;font-family:inherit;outline:none;margin-bottom:6px;" />
                <div style="display:flex;justify-content:flex-end;gap:6px;">
                    <button class="btn-cancel-edit-comment btn-outline" style="padding:4px 10px;border-radius:6px;font-size:11px;width:auto;">Cancelar</button>
                    <button class="btn-save-edit-comment btn-primary" style="padding:4px 10px;border-radius:6px;font-size:11px;width:auto;">Guardar</button>
                </div>
            </div>
        </div>
    `;

    if (isOwner) {
        const menu = item.querySelector('.comment-options-menu');
        const editWrap = item.querySelector('.comment-edit-wrap');
        const contentWrap = item.querySelector('.comment-content-wrap');
        const editInput = item.querySelector('.edit-comment-input');
        const saveBtn = item.querySelector('.btn-save-edit-comment');

        item.querySelector('.btn-comment-options').addEventListener('click', (e) => {
            e.stopPropagation();
            menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
        });

        document.addEventListener('click', () => {
            menu.style.display = 'none';
        });

        item.querySelector('.btn-edit-comment').addEventListener('click', () => {
            menu.style.display = 'none';
            contentWrap.style.display = 'none';
            editWrap.style.display = 'block';
            editInput.focus();
            editInput.selectionStart = editInput.selectionEnd = editInput.value.length;
        });

        item.querySelector('.btn-cancel-edit-comment').addEventListener('click', () => {
            editWrap.style.display = 'none';
            contentWrap.style.display = 'block';
            editInput.value = comment.content;
        });

        saveBtn.addEventListener('click', async () => {
            const nextContent = editInput.value.trim();
            if (!nextContent) return;

            saveBtn.disabled = true;
            saveBtn.textContent = '...';
            try {
                await updateComment(comment.id, nextContent);
                comment.content = nextContent;
                comment.is_edited = true;
                contentWrap.innerHTML = `<p style="font-size:13px;color:rgba(255,255,255,0.85);line-height:1.5;margin:0;">${escapeHtml(nextContent)}</p>`;
                item.querySelector('.comment-time').innerHTML = `${formatDate(comment.created_at)}${editedTag(true)}`;
                editWrap.style.display = 'none';
                contentWrap.style.display = 'block';
            } catch (err) {
                alert('Error al editar: ' + err.message);
            } finally {
                saveBtn.disabled = false;
                saveBtn.textContent = 'Guardar';
            }
        });

        item.querySelector('.btn-delete-comment').addEventListener('click', async () => {
            menu.style.display = 'none';
            if (!confirm('Eliminar este comentario?')) return;
            try {
                await deleteComment(comment.id);
                const postCard = item.closest('.post-card');
                const countEl = postCard?.querySelector('.comment-count');
                if (countEl) countEl.textContent = Math.max(0, parseInt(countEl.textContent) - 1);
                item.remove();
            } catch (err) {
                alert('Error al eliminar: ' + err.message);
            }
        });
    }

    const placeholder = container.querySelector('p');
    if (placeholder && placeholder.textContent.includes('Todavia no hay')) placeholder.remove();
    container.appendChild(item);
}
