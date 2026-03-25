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

// ─── UTILITÁRIOS ──────────────────────────────────────────────────────────────

function escapeHtml(text = '') {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function formatDate(isoString) {
    const d = new Date(isoString);
    const now = new Date();
    const diffMs = now - d;
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'agora';
    if (diffMin < 60) return `${diffMin}min atrás`;
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return `${diffH}h atrás`;
    return d.toLocaleDateString('pt-BR');
}

function getInitial(name) {
    return (name || 'A').charAt(0).toUpperCase();
}

function renderAvatar(profile, fallbackName, sizePx, fontSizePx) {
    const url = profile?.avatar_url;
    if (url) {
        return `<img src="${url}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" alt="User avatar" />`;
    }
    const initial = getInitial(profile?.full_name || fallbackName);
    // Preserva o alinhamento centralizado do css "avatar-circle" usando apenas as inicais.
    return initial;
}

// ─── COMPONENTE PRINCIPAL ─────────────────────────────────────────────────────

export function renderCommunity() {
    const el = document.createElement('div');
    el.className = 'community-container';

    const userName = State.profile?.full_name || State.user?.email?.split('@')[0] || 'Você';
    const userAvatarHtml = renderAvatar(State.profile, userName, 40, 16);

    el.innerHTML = `
        <!-- Header -->
        <header class="community-header mb-4">
            <h2 class="text-gradient" style="font-size:22px;font-weight:700;margin-bottom:2px;">Comunidade</h2>
            <p style="color:var(--color-text-muted);font-size:13px;">Compartilhe sua jornada ✨</p>
        </header>

        <!-- Card: Criar Post -->
        <div class="glass-card create-post-card mb-4">
            <!-- Avatar + Textarea -->
            <div style="display:flex;gap:12px;align-items:flex-start;margin-bottom:12px;">
                <div class="avatar-circle" style="width:40px;height:40px;flex-shrink:0;font-size:16px;">
                    ${userAvatarHtml}
                </div>
                <textarea
                    id="post-input"
                    rows="3"
                    placeholder="No que está pensando? Compartilhe sua jornada..."
                    style="flex:1;background:rgba(255,255,255,0.05);border:1px solid var(--color-border);border-radius:12px;padding:12px;color:white;font-size:14px;font-family:inherit;resize:none;outline:none;line-height:1.5;transition:border-color 0.2s;"
                ></textarea>
            </div>

            <!-- Preview de imagem -->
            <div id="image-preview-wrap" style="display:none;position:relative;margin-bottom:12px;border-radius:12px;overflow:hidden;">
                <img id="image-preview" src="" alt="preview"
                    style="width:100%;max-height:220px;object-fit:cover;border-radius:12px;display:block;" />
                <button id="remove-image-btn"
                    style="position:absolute;top:8px;right:8px;background:rgba(0,0,0,0.6);border:none;color:white;border-radius:50%;width:28px;height:28px;cursor:pointer;font-size:16px;display:flex;align-items:center;justify-content:center;">
                    ×
                </button>
            </div>

            <!-- Barra de ações do post -->
            <div style="display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--color-border);padding-top:12px;">
                <div style="display:flex;gap:8px;">
                    <!-- Botão de imagem -->
                    <label id="image-btn" for="post-image-input"
                        style="display:flex;align-items:center;gap:6px;padding:8px 14px;border-radius:8px;cursor:pointer;border:1px solid var(--color-border);font-size:13px;color:var(--color-text-secondary);transition:all 0.2s;background:transparent;">
                        <i class="ph-image" style="font-size:18px;"></i>
                        <span>Foto</span>
                    </label>
                    <input id="post-image-input" type="file" accept="image/*" style="display:none;" />
                </div>

                <button id="post-btn" class="btn btn-primary"
                    style="padding:8px 24px;font-size:14px;border-radius:10px;width:auto;min-width:100px;">
                    Postar
                </button>
            </div>

            <!-- Barra de progresso do upload -->
            <div id="upload-progress" style="display:none;margin-top:10px;">
                <div style="height:3px;background:var(--color-border);border-radius:4px;overflow:hidden;">
                    <div id="upload-bar" style="height:100%;width:0%;background:var(--gradient-brand);transition:width 0.3s;border-radius:4px;"></div>
                </div>
                <p id="upload-status" style="font-size:11px;color:var(--color-text-muted);margin-top:4px;text-align:center;"></p>
            </div>

            <!-- Erro -->
            <p id="post-error" style="color:var(--color-error);font-size:12px;margin-top:8px;min-height:16px;text-align:center;"></p>
        </div>

        </div>

        <!-- Filtros (Abas) -->
        <div class="community-filters mb-3" style="display:flex;gap:12px;border-bottom:1px solid var(--color-border);padding-bottom:12px;">
            <button id="filter-all" class="filter-btn active" style="background:transparent;border:none;color:white;font-size:14px;font-weight:600;padding:6px 12px;cursor:pointer;position:relative;transition:all 0.2s;">Comunidade</button>
            <button id="filter-saved" class="filter-btn" style="background:transparent;border:none;color:var(--color-text-muted);font-size:14px;font-weight:600;padding:6px 12px;cursor:pointer;position:relative;transition:all 0.2s;">Salvos</button>
        </div>

        <!-- Feed de Posts -->
        <div id="feed" style="display:flex;flex-direction:column;gap:16px;">
            <div class="loader-wrapper"><div class="loader"></div></div>
        </div>
    `;

    // ─── Refs ──────────────────────────────────────────────────────────────────
    const feed         = el.querySelector('#feed');
    const postBtn      = el.querySelector('#post-btn');
    const postInput    = el.querySelector('#post-input');
    const postError    = el.querySelector('#post-error');
    const imageInput   = el.querySelector('#post-image-input');
    const imagePreview = el.querySelector('#image-preview');
    const previewWrap  = el.querySelector('#image-preview-wrap');
    const removeImgBtn = el.querySelector('#remove-image-btn');
    const uploadProgress = el.querySelector('#upload-progress');
    const uploadBar    = el.querySelector('#upload-bar');
    const uploadStatus = el.querySelector('#upload-status');

    let selectedFile    = null;
    let currentFilter   = 'all'; // 'all' | 'saved'

    const filterAllBtn  = el.querySelector('#filter-all');
    const filterSavedBtn= el.querySelector('#filter-saved');

    // Mudar abas visualmente e recarregar feed
    function setFilter(filterType) {
        if (currentFilter === filterType) return;
        currentFilter = filterType;

        if (filterType === 'all') {
            filterAllBtn.style.color = 'white';
            filterAllBtn.classList.add('active');
            filterSavedBtn.style.color = 'var(--color-text-muted)';
            filterSavedBtn.classList.remove('active');
        } else {
            filterSavedBtn.style.color = 'white';
            filterSavedBtn.classList.add('active');
            filterAllBtn.style.color = 'var(--color-text-muted)';
            filterAllBtn.classList.remove('active');
        }

        loadFeed();
    }

    filterAllBtn.addEventListener('click', () => setFilter('all'));
    filterSavedBtn.addEventListener('click', () => setFilter('saved'));

    // ─── Focus style no textarea ───────────────────────────────────────────────
    postInput.addEventListener('focus', () => {
        postInput.style.borderColor = 'var(--color-primary)';
    });
    postInput.addEventListener('blur', () => {
        postInput.style.borderColor = 'var(--color-border)';
    });

    // ─── Helpers de erro de imagem ─────────────────────────────────────────────
    const imageErrorEl = document.createElement('p');
    imageErrorEl.style.cssText = 'color:var(--color-error);font-size:12px;margin-top:6px;min-height:16px;display:none;';
    el.querySelector('.create-post-card').querySelector('#upload-progress').after(imageErrorEl);

    function showImageError(msg) {
        imageErrorEl.textContent = msg;
        imageErrorEl.style.display = 'block';
        // Shake animation no label do botão
        const lbl = el.querySelector('#image-btn');
        lbl.style.borderColor = 'var(--color-error)';
        lbl.style.color       = 'var(--color-error)';
    }

    function clearImageError() {
        imageErrorEl.textContent  = '';
        imageErrorEl.style.display = 'none';
        const lbl = el.querySelector('#image-btn');
        lbl.style.borderColor = 'var(--color-border)';
        lbl.style.color       = 'var(--color-text-secondary)';
    }

    // ─── Preview de imagem ─────────────────────────────────────────────────────
    imageInput.addEventListener('change', () => {
        const file = imageInput.files[0];
        if (!file) return;

        // Validação imediata antes de qualquer coisa
        try {
            validateImageFile(file);
        } catch (err) {
            showImageError(err.message);
            // Limpa seleção inválida
            imageInput.value = '';
            selectedFile     = null;
            imagePreview.src = '';
            previewWrap.style.display = 'none';
            return;
        }

        clearImageError();
        selectedFile = file;

        const reader = new FileReader();
        reader.onload = (e) => {
            imagePreview.src = e.target.result;
            previewWrap.style.display = 'block';
        };
        reader.readAsDataURL(file);
    });

    removeImgBtn.addEventListener('click', () => {
        selectedFile = null;
        imageInput.value = '';
        imagePreview.src = '';
        previewWrap.style.display = 'none';
        clearImageError();
    });

    // ─── Criar Post ────────────────────────────────────────────────────────────
    postBtn.addEventListener('click', async () => {
        const content = postInput.value.trim();
        if (!content && !selectedFile) {
            postError.textContent = 'Escreva algo ou adicione uma foto antes de postar.';
            return;
        }

        // Re-valida o arquivo (por segurança)
        if (selectedFile) {
            try {
                validateImageFile(selectedFile);
            } catch (err) {
                showImageError(err.message);
                return;
            }
        }

        postBtn.disabled = true;
        postBtn.innerHTML = '<div class="loader" style="width:16px;height:16px;border-width:2px;margin:auto;"></div>';
        postError.textContent = '';
        clearImageError();

        try {
            let imageUrl = null;

            // ── PASSO 1: Upload da imagem (sempre antes de criar o post) ──────
            if (selectedFile) {
                uploadProgress.style.display = 'block';
                uploadStatus.textContent     = 'Enviando imagem...';
                uploadBar.style.width        = '30%';

                imageUrl = await uploadPostImage(State.user.id, selectedFile);

                uploadBar.style.width    = '80%';
                uploadStatus.textContent = 'Imagem salva ✓';

                // Pausa visual para o usuário ver o feedback
                await new Promise(r => setTimeout(r, 400));
            }

            // ── PASSO 2: Cria o post com a URL da imagem já salva ─────────────
            uploadBar.style.width    = '100%';
            uploadStatus.textContent = 'Publicando...';

            await createPost(State.user.id, content || ' ', imageUrl);

            // ── Reset do formulário ───────────────────────────────────────────
            postInput.value = '';
            selectedFile    = null;
            imageInput.value = '';
            imagePreview.src = '';
            previewWrap.style.display = 'none';

            await loadFeed();
        } catch (err) {
            console.error('[createPost]', err);
            // Mensagem amigável para erros de imagem
            const msg = err.message || 'Tente novamente.';
            if (selectedFile && (msg.includes('MB') || msg.includes('formato') || msg.includes('Formato'))) {
                showImageError(msg);
            } else {
                postError.textContent = 'Erro ao publicar: ' + msg;
            }
        } finally {
            postBtn.disabled     = false;
            postBtn.textContent  = 'Postar';
            uploadProgress.style.display = 'none';
            uploadBar.style.width        = '0%';
            uploadStatus.textContent     = '';
        }
    });

    // ─── Carregar Feed ─────────────────────────────────────────────────────────
    async function loadFeed() {
        feed.innerHTML = '<div class="loader-wrapper"><div class="loader"></div></div>';
        try {
            let posts = await getPosts();
            
            // Aplica o filtro de salvos em memória
            if (currentFilter === 'saved' && State.user?.id) {
                posts = posts.filter(p => p.saves?.some(s => s.user_id === State.user.id));
            }

            feed.innerHTML = '';

            if (posts.length === 0) {
                const emptyMsg = currentFilter === 'saved' 
                    ? 'Você ainda não salvou nenhum post.' 
                    : 'Nenhum post ainda. Seja o primeiro a compartilhar! ✨';

                feed.innerHTML = `
                    <div style="text-align:center;padding:60px 20px;">
                        <i class="${currentFilter === 'saved' ? 'ph-bookmark-simple' : 'ph-chat-circle-dots'}" style="font-size:48px;color:var(--color-text-muted);display:block;margin-bottom:12px;"></i>
                        <p style="color:var(--color-text-muted);font-size:15px;">${emptyMsg}</p>
                    </div>`;
                return;
            }

            posts.forEach(post => feed.appendChild(buildPostCard(post)));
        } catch (err) {
            console.error('[loadFeed]', err);
            feed.innerHTML = `<p style="text-align:center;color:var(--color-error);padding:24px;">Erro ao carregar posts.</p>`;
        }
    }

    loadFeed();
    return el;
}

// ─── CARD DE POST ─────────────────────────────────────────────────────────────

function buildPostCard(post) {
    const userId       = State.user?.id;
    const authorProfile = post.profiles || {};
    const authorName   = authorProfile.full_name || 'Anônimo';
    const avatarHtml   = renderAvatar(authorProfile, authorName, 38, 14);
    const date         = formatDate(post.created_at);
    const likesCount   = post.likes?.length ?? 0;
    const commentsCount = post.comments?.length ?? 0;
    const userLiked    = post.likes?.some(l => l.user_id === userId) ?? false;
    const userSaved    = post.saves?.some(s => s.user_id === userId) ?? false;
    const isOwner      = userId && post.user_id === userId;
    const isEdited     = post.is_edited ? '&nbsp;&nbsp;<span style="font-size:10px;color:var(--color-text-muted);">(Editado)</span>' : '';

    const card = document.createElement('div');
    card.className = 'glass-card post-card';
    card.style.cssText = 'padding:20px;border-radius:16px;';
    card.dataset.postId = post.id;

    card.innerHTML = `
        <!-- Autor e Opções -->
        <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:14px;">
            <div style="display:flex;align-items:center;gap:12px;">
                <div class="avatar-circle" style="width:38px;height:38px;font-size:14px;flex-shrink:0;">${avatarHtml}</div>
                <div>
                    <h4 style="font-size:14px;font-weight:600;margin:0;line-height:1;">${escapeHtml(authorName)}</h4>
                    <span style="font-size:11px;color:var(--color-text-muted);">${date}${isEdited}</span>
                </div>
            </div>
            
            ${isOwner ? `
            <div class="post-options-wrapper" style="position:relative;">
                <button class="btn-post-options" style="background:transparent;border:none;color:var(--color-text-muted);padding:4px;cursor:pointer;display:flex;align-items:center;justify-content:center;border-radius:50%;">
                    <i class="ph-dots-three-vertical" style="font-size:20px;"></i>
                </button>
                <div class="post-options-menu glass-card" style="display:none;position:absolute;top:100%;right:0;padding:4px;min-width:110px;z-index:10;border-radius:8px;">
                    <button class="btn-edit-post" style="width:100%;text-align:left;background:transparent;border:none;color:white;padding:8px 12px;font-size:13px;cursor:pointer;border-radius:4px;display:flex;gap:6px;align-items:center;">
                        <i class="ph-pencil-simple"></i> Editar
                    </button>
                    <button class="btn-delete-post" style="width:100%;text-align:left;background:transparent;border:none;color:var(--color-error);padding:8px 12px;font-size:13px;cursor:pointer;border-radius:4px;display:flex;gap:6px;align-items:center;">
                        <i class="ph-trash"></i> Excluir
                    </button>
                </div>
            </div>
            ` : ''}
        </div>

        <!-- Conteúdo -->
        <div class="post-content-wrap">
            ${post.content && post.content.trim() !== ' '
                ? `<p class="post-content" style="font-size:14px;line-height:1.7;margin-bottom:${post.image_url ? '14px' : '16px'};color:rgba(255,255,255,0.9);">${escapeHtml(post.content)}</p>`
                : ''}
        </div>

        <!-- Tela de Edição Oculta -->
        <div class="post-edit-wrap" style="display:none;margin-bottom:16px;">
            <textarea class="edit-post-input" rows="3" style="width:100%;background:rgba(255,255,255,0.05);border:1px solid var(--color-border);border-radius:12px;padding:12px;color:white;font-size:14px;font-family:inherit;resize:none;outline:none;line-height:1.5;margin-bottom:8px;">${escapeHtml(post.content || '')}</textarea>
            <div style="display:flex;justify-content:flex-end;gap:8px;">
                <button class="btn-cancel-edit btn-outline" style="padding:4px 12px;border-radius:6px;font-size:12px;width:auto;">Cancelar</button>
                <button class="btn-save-edit btn-primary" style="padding:4px 12px;border-radius:6px;font-size:12px;width:auto;">Salvar</button>
            </div>
        </div>

        <!-- Imagem -->
        ${post.image_url
            ? `<div style="margin-bottom:16px;border-radius:12px;overflow:hidden;">
                   <img src="${escapeHtml(post.image_url)}" alt="Imagem do post"
                        style="width:100%;max-height:300px;object-fit:cover;display:block;border-radius:12px;"
                        loading="lazy" />
               </div>`
            : ''}

        <!-- Ações -->
        <div style="display:flex;align-items:center;gap:4px;border-top:1px solid var(--color-border);padding-top:12px;">
            <!-- Like -->
            <button class="post-action-btn btn-like" data-liked="${userLiked}"
                style="display:flex;align-items:center;gap:5px;padding:7px 12px;border-radius:8px;border:none;background:transparent;cursor:pointer;font-size:13px;color:${userLiked ? 'var(--color-primary-light)' : 'var(--color-text-secondary)'};transition:all 0.2s;">
                <i class="${userLiked ? 'ph-heart-fill' : 'ph-heart'}" style="font-size:18px;"></i>
                <span class="like-count">${likesCount}</span>
            </button>

            <!-- Comentários -->
            <button class="post-action-btn btn-comment"
                style="display:flex;align-items:center;gap:5px;padding:7px 12px;border-radius:8px;border:none;background:transparent;cursor:pointer;font-size:13px;color:var(--color-text-secondary);transition:all 0.2s;">
                <i class="ph-chat-circle" style="font-size:18px;"></i>
                <span class="comment-count">${commentsCount}</span>
            </button>

            <!-- Save (alinhado à direita) -->
            <button class="post-action-btn btn-save" data-saved="${userSaved}"
                style="display:flex;align-items:center;gap:5px;padding:7px 12px;border-radius:8px;border:none;background:transparent;cursor:pointer;font-size:13px;color:${userSaved ? 'var(--color-primary-light)' : 'var(--color-text-secondary)'};transition:all 0.2s;margin-left:auto;">
                <i class="${userSaved ? 'ph-bookmark-fill' : 'ph-bookmark-simple'}" style="font-size:18px;"></i>
            </button>
        </div>

        <!-- Seção de comentários (colapsada) -->
        <div class="comments-section" style="display:none;margin-top:14px;border-top:1px solid var(--color-border);padding-top:14px;">
            <div class="comments-list" style="display:flex;flex-direction:column;gap:10px;margin-bottom:12px;"></div>
            <div style="display:flex;gap:8px;align-items:center;">
                <div class="avatar-circle" style="width:28px;height:28px;font-size:11px;flex-shrink:0;">
                    ${getInitial(State.profile?.full_name || State.user?.email || 'V')}
                </div>
                <div style="flex:1;display:flex;gap:6px;">
                    <input type="text" class="comment-input" placeholder="Comentar..."
                        style="flex:1;background:rgba(255,255,255,0.06);border:1px solid var(--color-border);border-radius:8px;padding:8px 12px;color:white;font-size:13px;font-family:inherit;outline:none;" />
                    <button class="comment-send-btn"
                        style="padding:8px 14px;border-radius:8px;background:var(--gradient-brand);border:none;color:white;font-size:13px;cursor:pointer;white-space:nowrap;font-family:inherit;">
                        Enviar
                    </button>
                </div>
            </div>
        </div>
    `;

    // ─── Post Owner Actions (Edit/Delete) ──────────────────────────────────────
    if (isOwner) {
        const obsBtn       = card.querySelector('.btn-post-options');
        const obsMenu      = card.querySelector('.post-options-menu');
        const contentWrap  = card.querySelector('.post-content-wrap');
        const editWrap     = card.querySelector('.post-edit-wrap');
        const editInput    = card.querySelector('.edit-post-input');
        const btnEditPost  = card.querySelector('.btn-edit-post');
        const btnDeletePost= card.querySelector('.btn-delete-post');
        const btnCancelEdit= card.querySelector('.btn-cancel-edit');
        const btnSaveEdit  = card.querySelector('.btn-save-edit');

        // Toggle menu dropdown
        obsBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            obsMenu.style.display = obsMenu.style.display === 'none' ? 'block' : 'none';
        });

        // Hide menu on outside click
        document.addEventListener('click', () => {
            if(obsMenu) obsMenu.style.display = 'none';
        });

        // Click Edit
        btnEditPost.addEventListener('click', () => {
            obsMenu.style.display = 'none';
            contentWrap.style.display = 'none';
            editWrap.style.display = 'block';
            editInput.focus();
            // Põe o cursor no fim
            editInput.selectionStart = editInput.selectionEnd = editInput.value.length;
        });

        // Cancel Edit
        btnCancelEdit.addEventListener('click', () => {
            editWrap.style.display = 'none';
            contentWrap.style.display = 'block';
            editInput.value = post.content || ''; // Restaura original
        });

        // Save Edit
        btnSaveEdit.addEventListener('click', async () => {
            const novoContent = editInput.value.trim();
            if(!novoContent) return;
            
            btnSaveEdit.disabled = true;
            btnSaveEdit.textContent = '...';

            try {
                await updatePost(post.id, novoContent);
                // Atualiza visualmente simulando reload suave (pode forçar render)
                post.content = novoContent;
                post.is_edited = true;
                
                contentWrap.innerHTML = `<p class="post-content" style="font-size:14px;line-height:1.7;margin-bottom:${post.image_url ? '14px' : '16px'};color:rgba(255,255,255,0.9);">${escapeHtml(novoContent)}</p>`;
                
                if(!contentWrap.parentElement.innerHTML.includes('(Editado)')) {
                    const timeEl = card.querySelector('.avatar-circle').nextElementSibling.querySelector('span');
                    if(timeEl) timeEl.innerHTML = `${date}&nbsp;&nbsp;<span style="font-size:10px;color:var(--color-text-muted);">(Editado)</span>`;
                }
                
                editWrap.style.display = 'none';
                contentWrap.style.display = 'block';
            } catch(e) {
                console.error(e);
                alert('Erro ao editar: ' + e.message);
            } finally {
                btnSaveEdit.disabled = false;
                btnSaveEdit.textContent = 'Salvar';
            }
        });

        // Click Delete
        btnDeletePost.addEventListener('click', async () => {
            obsMenu.style.display = 'none';
            if(!confirm('Deseja excluir este post? Essa ação não pode ser desfeita.')) return;

            try {
                await deletePost(post.id);
                card.remove(); // Remove o card do DOM instantaneamente
            } catch(e) {
                console.error(e);
                alert('Erro ao excluir: ' + e.message);
            }
        });
    }

    // ─── Like ──────────────────────────────────────────────────────────────────
    const likeBtn   = card.querySelector('.btn-like');
    const likeIcon  = likeBtn.querySelector('i');
    const likeCount = likeBtn.querySelector('.like-count');

    likeBtn.addEventListener('click', async () => {
        if (!userId) return;
        const isLiked  = likeBtn.dataset.liked === 'true';
        const newLiked = !isLiked;

        // Optimistic update
        likeBtn.dataset.liked     = newLiked;
        likeIcon.className        = newLiked ? 'ph-heart-fill' : 'ph-heart';
        likeBtn.style.color       = newLiked ? 'var(--color-primary-light)' : 'var(--color-text-secondary)';
        likeCount.textContent     = Math.max(0, parseInt(likeCount.textContent) + (newLiked ? 1 : -1));

        try {
            await toggleLike(post.id, userId);
        } catch (err) {
            // Reverter em erro
            likeBtn.dataset.liked = isLiked;
            likeIcon.className    = isLiked ? 'ph-heart-fill' : 'ph-heart';
            likeBtn.style.color   = isLiked ? 'var(--color-primary-light)' : 'var(--color-text-secondary)';
            likeCount.textContent = Math.max(0, parseInt(likeCount.textContent) + (isLiked ? 1 : -1));
            console.error('[toggleLike]', err);
        }
    });

    // ─── Save ──────────────────────────────────────────────────────────────────
    const saveBtn  = card.querySelector('.btn-save');
    const saveIcon = saveBtn.querySelector('i');

    saveBtn.addEventListener('click', async () => {
        if (!userId) return;
        const isSaved  = saveBtn.dataset.saved === 'true';
        const newSaved = !isSaved;

        saveBtn.dataset.saved = newSaved;
        saveIcon.className    = newSaved ? 'ph-bookmark-fill' : 'ph-bookmark-simple';
        saveBtn.style.color   = newSaved ? 'var(--color-primary-light)' : 'var(--color-text-secondary)';

        try {
            await toggleSave(post.id, userId);
        } catch (err) {
            saveBtn.dataset.saved = isSaved;
            saveIcon.className    = isSaved ? 'ph-bookmark-fill' : 'ph-bookmark-simple';
            saveBtn.style.color   = isSaved ? 'var(--color-primary-light)' : 'var(--color-text-secondary)';
            console.error('[toggleSave]', err);
        }
    });

    // ─── Comentários ───────────────────────────────────────────────────────────
    const commentBtn     = card.querySelector('.btn-comment');
    const commentSection = card.querySelector('.comments-section');
    const commentsList   = card.querySelector('.comments-list');
    const commentInput   = card.querySelector('.comment-input');
    const commentSend    = card.querySelector('.comment-send-btn');
    const commentCount   = card.querySelector('.comment-count');
    let commentsLoaded   = false;

    commentBtn.addEventListener('click', async () => {
        const isOpen = commentSection.style.display !== 'none';

        if (isOpen) {
            commentSection.style.display = 'none';
            return;
        }

        commentSection.style.display = 'block';

        if (!commentsLoaded) {
            commentsList.innerHTML = '<div class="loader-wrapper" style="padding:20px 0;"><div class="loader" style="width:20px;height:20px;border-width:2px;"></div></div>';
            try {
                const comments = await getComments(post.id);
                commentsLoaded = true;
                renderCommentsList(commentsList, comments);
            } catch (err) {
                commentsList.innerHTML = '<p style="font-size:12px;color:var(--color-error);">Erro ao carregar comentários.</p>';
            }
        }
    });

    // Enviar comentário
    async function sendComment() {
        const text = commentInput.value.trim();
        if (!text || !userId) return;

        commentSend.disabled    = true;
        commentSend.textContent = '...';

        try {
            const newComment = await createComment(post.id, userId, text);
            commentInput.value = '';
            commentsLoaded = true;

            // Adiciona na lista
            appendCommentItem(commentsList, newComment);

            // Incrementa contador
            commentCount.textContent = parseInt(commentCount.textContent) + 1;
        } catch (err) {
            console.error('[createComment]', err);
        } finally {
            commentSend.disabled    = false;
            commentSend.textContent = 'Enviar';
        }
    }

    commentSend.addEventListener('click', sendComment);
    commentInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendComment();
        }
    });

    return card;
}

// ─── RENDERIZAR LISTA DE COMENTÁRIOS ─────────────────────────────────────────

function renderCommentsList(container, comments) {
    container.innerHTML = '';
    if (comments.length === 0) {
        container.innerHTML = '<p style="font-size:12px;color:var(--color-text-muted);text-align:center;padding:8px 0;">Nenhum comentário ainda.</p>';
        return;
    }
    comments.forEach(c => appendCommentItem(container, c));
}

function appendCommentItem(container, comment) {
    const authorProfile = comment.profiles || {};
    const authorName = authorProfile.full_name || 'Anônimo';
    const avatarHtml = renderAvatar(authorProfile, authorName, 28, 11);
    const date       = formatDate(comment.created_at);
    
    // Auth context
    const userId     = State.user?.id;
    const isOwner    = userId && comment.user_id === userId;
    const isEdited   = comment.is_edited ? '&nbsp;&nbsp;<span style="font-size:10px;color:var(--color-text-muted);">(Editado)</span>' : '';

    const div = document.createElement('div');
    div.style.cssText = 'display:flex;gap:8px;align-items:flex-start;';
    div.innerHTML = `
        <div class="avatar-circle" style="width:28px;height:28px;font-size:11px;flex-shrink:0;">${avatarHtml}</div>
        <div style="flex:1;background:rgba(255,255,255,0.05);border-radius:10px;padding:8px 12px;position:relative;">
            <div style="display:flex;align-items:baseline;justify-content:space-between;margin-bottom:3px;">
                <div style="display:flex;align-items:baseline;gap:8px;">
                    <span style="font-size:12px;font-weight:600;color:white;">${escapeHtml(authorName)}</span>
                    <span style="font-size:10px;color:var(--color-text-muted);">${date}${isEdited}</span>
                </div>
                ${isOwner ? `
                <div class="comment-options-wrapper">
                    <button class="btn-comment-options" style="background:transparent;border:none;color:var(--color-text-muted);padding:0px 4px;cursor:pointer;">
                        <i class="ph-dots-three-vertical"></i>
                    </button>
                    <div class="comment-options-menu glass-card" style="display:none;position:absolute;top:28px;right:8px;padding:4px;min-width:100px;z-index:20;border-radius:8px;">
                        <button class="btn-edit-comment" style="width:100%;text-align:left;background:transparent;border:none;color:white;padding:6px 10px;font-size:12px;cursor:pointer;border-radius:4px;display:flex;gap:6px;align-items:center;">
                            <i class="ph-pencil-simple"></i> Editar
                        </button>
                        <button class="btn-delete-comment" style="width:100%;text-align:left;background:transparent;border:none;color:var(--color-error);padding:6px 10px;font-size:12px;cursor:pointer;border-radius:4px;display:flex;gap:6px;align-items:center;">
                            <i class="ph-trash"></i> Excluir
                        </button>
                    </div>
                </div>` : ''}
            </div>
            
            <div class="comment-content-wrap">
                <p style="font-size:13px;color:rgba(255,255,255,0.85);line-height:1.5;margin:0;">${escapeHtml(comment.content)}</p>
            </div>

            <div class="comment-edit-wrap" style="display:none;margin-top:8px;">
                <input type="text" class="edit-comment-input" value="${escapeHtml(comment.content)}"
                    style="width:100%;background:rgba(255,255,255,0.06);border:1px solid var(--color-border);border-radius:6px;padding:6px 10px;color:white;font-size:13px;font-family:inherit;outline:none;margin-bottom:6px;" />
                <div style="display:flex;justify-content:flex-end;gap:6px;">
                    <button class="btn-cancel-edit-comment btn-outline" style="padding:4px 10px;border-radius:6px;font-size:11px;width:auto;">Canc.</button>
                    <button class="btn-save-edit-comment btn-primary" style="padding:4px 10px;border-radius:6px;font-size:11px;width:auto;">Salvar</button>
                </div>
            </div>
        </div>
    `;

    if (isOwner) {
        const obsBtn = div.querySelector('.btn-comment-options');
        const obsMenu = div.querySelector('.comment-options-menu');
        const contentWrap = div.querySelector('.comment-content-wrap');
        const editWrap = div.querySelector('.comment-edit-wrap');
        const editInput = div.querySelector('.edit-comment-input');
        const btnEdit = div.querySelector('.btn-edit-comment');
        const btnDelete = div.querySelector('.btn-delete-comment');
        const btnCancel = div.querySelector('.btn-cancel-edit-comment');
        const btnSave = div.querySelector('.btn-save-edit-comment');

        obsBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            obsMenu.style.display = obsMenu.style.display === 'none' ? 'block' : 'none';
        });

        document.addEventListener('click', () => {
            if(obsMenu) obsMenu.style.display = 'none';
        });

        btnEdit.addEventListener('click', () => {
            obsMenu.style.display = 'none';
            contentWrap.style.display = 'none';
            editWrap.style.display = 'block';
            editInput.focus();
            editInput.selectionStart = editInput.selectionEnd = editInput.value.length;
        });

        btnCancel.addEventListener('click', () => {
            editWrap.style.display = 'none';
            contentWrap.style.display = 'block';
            editInput.value = comment.content;
        });

        btnSave.addEventListener('click', async () => {
            const novoContent = editInput.value.trim();
            if(!novoContent) return;
            
            btnSave.disabled = true;
            btnSave.textContent = '...';

            try {
                await updateComment(comment.id, novoContent);
                comment.content = novoContent;
                comment.is_edited = true;
                
                contentWrap.innerHTML = `<p style="font-size:13px;color:rgba(255,255,255,0.85);line-height:1.5;margin:0;">${escapeHtml(novoContent)}</p>`;
                
                if(!contentWrap.parentElement.innerHTML.includes('(Editado)')) {
                    const timeEl = div.querySelector('.avatar-circle').nextElementSibling.querySelector('span:nth-child(2)');
                    if(timeEl) timeEl.innerHTML = `${date}&nbsp;&nbsp;<span style="font-size:10px;color:var(--color-text-muted);">(Editado)</span>`;
                }
                
                editWrap.style.display = 'none';
                contentWrap.style.display = 'block';
            } catch(e) {
                console.error(e);
                alert('Erro ao editar: ' + e.message);
            } finally {
                btnSave.disabled = false;
                btnSave.textContent = 'Salvar';
            }
        });

        btnDelete.addEventListener('click', async () => {
            obsMenu.style.display = 'none';
            if(!confirm('Excluir este comentário?')) return;

            try {
                await deleteComment(comment.id);
                // Decrement comment count on UI
                const postCard = div.closest('.post-card');
                if (postCard) {
                    const countEl = postCard.querySelector('.comment-count');
                    if (countEl) countEl.textContent = Math.max(0, parseInt(countEl.textContent) - 1);
                }
                div.remove();
            } catch(e) {
                console.error(e);
                alert('Erro ao excluir: ' + e.message);
            }
        });
    }

    // Remove o placeholder se existir
    const placeholder = container.querySelector('p');
    if (placeholder && placeholder.textContent.includes('Nenhum')) placeholder.remove();

    container.appendChild(div);
}
