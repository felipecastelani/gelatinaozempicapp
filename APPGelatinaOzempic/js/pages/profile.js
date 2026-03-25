import { State, logout } from '../state.js';
import { AuthService } from '../services/auth.js';

export function renderProfile() {
    const el = document.createElement('div');
    el.className = 'profile-container';

    const userId = State.user?.id;
    let name = State.profile?.full_name || State.user?.email?.split('@')[0] || 'Usuário';
    const email = State.user?.email || '';
    let avatarUrl = State.profile?.avatar_url;
    let initial = name.charAt(0).toUpperCase();

    // Renderiza avatar ou inicial
    const avatarHtml = avatarUrl 
        ? `<img src="${avatarUrl}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" />`
        : initial;

    el.innerHTML = `
        <header class="mb-4 d-flex justify-between align-center">
            <h2 style="font-size:24px;">Meu Perfil</h2>
            <button id="logout-btn" style="color:var(--color-error); font-size:24px; padding:8px; cursor:pointer; background:transparent; border:none;">
                <i class="ph-sign-out"></i>
            </button>
        </header>

        <div class="glass-card mb-4 text-center">
            <!-- Avatar Edit -->
            <div style="position:relative;width:80px;height:80px;margin:0 auto 16px;">
                <div id="profile-avatar-display" style="width:100%;height:100%;border-radius:50%;background:var(--gradient-brand);display:flex;align-items:center;justify-content:center;font-size:32px;font-weight:bold;color:white;box-shadow:0 0 20px rgba(140,48,245,0.4);overflow:hidden;">
                    ${avatarHtml}
                </div>
                <label for="avatar-upload" style="position:absolute;bottom:0;right:-4px;background:var(--color-surface);border:1px solid var(--color-border);border-radius:50%;width:30px;height:30px;display:flex;align-items:center;justify-content:center;cursor:pointer;color:white;box-shadow:var(--shadow-glass);transition:all 0.2s;">
                    <i class="ph-camera" style="font-size:16px;"></i>
                </label>
                <input type="file" id="avatar-upload" accept="image/jpeg, image/png, image/webp" style="display:none;" />
            </div>
            
            <!-- Nome Edit -->
            <div style="display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:4px;">
                <h3 id="profile-name-display" style="font-size:20px;font-weight:600;margin:0;">${name}</h3>
                <button id="btn-edit-name" style="background:transparent;border:none;color:var(--color-text-muted);cursor:pointer;padding:4px;display:flex;align-items:center;transition:color 0.2s;"><i class="ph-pencil-simple" style="font-size:16px;"></i></button>
            </div>
            <p style="color:var(--color-text-muted);font-size:14px;margin-bottom:8px;">${email}</p>
            
            <!-- Loading and Error -->
            <div id="profile-loader" style="display:none;font-size:13px;color:var(--color-primary-light);">Atualizando...</div>
            <div id="profile-error" style="display:none;font-size:13px;color:var(--color-error);margin-top:4px;"></div>
        </div>

        <div class="glass-card">
            <h4 class="mb-3 d-flex align-center gap-2" style="font-size:16px;border-bottom:1px solid var(--color-border);padding-bottom:12px;">
                <i class="ph-star text-gradient"></i> Informações do Plano
            </h4>
            <div class="d-flex justify-between align-center mb-3">
                <span style="color:var(--color-text-secondary);font-size:14px;">Plano Atual</span>
                <span class="text-gradient" style="font-weight:600;">Gelatina Ozempic PRO</span>
            </div>
            <div class="d-flex justify-between align-center mb-3">
                <span style="color:var(--color-text-secondary);font-size:14px;">Semanas Liberadas</span>
                <span style="color:white;font-weight:600;">${State.profile?.current_week || 1} de 5</span>
            </div>
            <div class="d-flex justify-between align-center">
                <span style="color:var(--color-text-secondary);font-size:14px;">Status</span>
                <span style="color:var(--color-success);font-weight:600;font-size:13px;background:rgba(0,230,118,0.1);padding:4px 10px;border-radius:100px;">Ativo</span>
            </div>
        </div>
    `;

    // Elementos Interativos
    const btnLogout     = el.querySelector('#logout-btn');
    const avatarUpload  = el.querySelector('#avatar-upload');
    const avatarDisplay = el.querySelector('#profile-avatar-display');
    const nameDisplay   = el.querySelector('#profile-name-display');
    const btnEditName   = el.querySelector('#btn-edit-name');
    const loader        = el.querySelector('#profile-loader');
    const errorMsg      = el.querySelector('#profile-error');

    function setLoading(isLoading) {
        loader.style.display = isLoading ? 'block' : 'none';
        errorMsg.style.display = 'none';
    }

    function showError(msg) {
        errorMsg.textContent = msg;
        errorMsg.style.display = 'block';
    }

    btnLogout.addEventListener('click', async () => {
        await logout();
        window.location.hash = '#login';
    });

    // ---------- Edit Name (inline, sem prompt do browser) ----------
    // Usa event delegation no container para suportar re-renderização do DOM
    const nameSection = el.querySelector('.glass-card.mb-4');

    function activateNameEdit() {
        if (el.querySelector('#name-input-inline')) return; // já aberto

        const nameRow    = el.querySelector('#profile-name-display').closest('div');
        const currentName = el.querySelector('#profile-name-display').textContent.trim();

        nameRow.innerHTML = `
            <div style="display:flex;align-items:center;gap:8px;width:100%;justify-content:center;">
                <input
                    id="name-input-inline"
                    type="text"
                    value="${currentName}"
                    maxlength="60"
                    style="
                        background:rgba(255,255,255,0.07);
                        border:1px solid var(--color-primary);
                        border-radius:8px;
                        color:white;
                        font-size:18px;
                        font-weight:600;
                        padding:6px 12px;
                        outline:none;
                        width:170px;
                        text-align:center;
                        font-family:inherit;
                    "
                />
                <button id="btn-save-name" title="Salvar" style="background:var(--gradient-brand);border:none;border-radius:8px;width:34px;height:34px;display:flex;align-items:center;justify-content:center;cursor:pointer;color:white;flex-shrink:0;">
                    <i class="ph-check-bold" style="font-size:16px;"></i>
                </button>
                <button id="btn-cancel-name" title="Cancelar" style="background:rgba(255,255,255,0.06);border:none;border-radius:8px;width:34px;height:34px;display:flex;align-items:center;justify-content:center;cursor:pointer;color:var(--color-text-muted);flex-shrink:0;">
                    <i class="ph-x" style="font-size:16px;"></i>
                </button>
            </div>
        `;

        const input = el.querySelector('#name-input-inline');
        input.focus();
        input.select();

        function restoreRow(displayName) {
            nameRow.innerHTML = `
                <h3 id="profile-name-display" style="font-size:20px;font-weight:600;margin:0;">${displayName}</h3>
                <button id="btn-edit-name" style="background:transparent;border:none;color:var(--color-text-muted);cursor:pointer;padding:4px;display:flex;align-items:center;transition:color 0.2s;">
                    <i class="ph-pencil-simple" style="font-size:16px;"></i>
                </button>
            `;
        }

        async function saveHandler() {
            const newName = el.querySelector('#name-input-inline')?.value.trim();
            if (!newName || newName === currentName) { restoreRow(currentName); return; }

            el.querySelector('#btn-save-name').disabled = true;
            el.querySelector('#name-input-inline').disabled = true;

            try {
                setLoading(true);
                const updated = await AuthService.updateProfile(userId, { full_name: newName });
                State.profile = { ...State.profile, ...updated };
                restoreRow(newName);
                if (!State.profile?.avatar_url) avatarDisplay.innerHTML = newName.charAt(0).toUpperCase();
            } catch (err) {
                console.error(err);
                showError('Erro ao atualizar nome.');
                restoreRow(currentName);
            } finally {
                setLoading(false);
            }
        }

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter')  saveHandler();
            if (e.key === 'Escape') restoreRow(currentName);
        });

        el.querySelector('#btn-save-name').addEventListener('click', saveHandler);
        el.querySelector('#btn-cancel-name').addEventListener('click', () => restoreRow(currentName));
    }

    // Delegation: captura cliques no lápis, inclusive após re-render do DOM
    el.addEventListener('click', (e) => {
        if (e.target.closest('#btn-edit-name')) activateNameEdit();
    });

    // Upload Avatar
    avatarUpload.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Limita o tamanho (ex 3MB)
        if (file.size > 3 * 1024 * 1024) {
            return showError('A foto deve ter no máximo 3MB.');
        }

        try {
            setLoading(true);
            const publicUrl = await AuthService.uploadAvatar(file, userId);
            const updated = await AuthService.updateProfile(userId, { avatar_url: publicUrl });
            State.profile = { ...State.profile, ...updated };
            
            avatarDisplay.innerHTML = `<img src="${publicUrl}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" />`;
        } catch (err) {
            console.error(err);
            showError('Erro ao enviar foto.');
        } finally {
            setLoading(false);
            e.target.value = ''; // reseta o input
        }
    });

    return el;
}
