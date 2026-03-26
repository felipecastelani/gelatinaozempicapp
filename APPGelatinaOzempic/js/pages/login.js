import { login } from '../state.js';

export function renderLogin() {
    const el = document.createElement('div');
    el.style.cssText = 'display:flex; flex-direction:column; align-items:center; justify-content:center; min-height:100vh; padding:24px;';

    el.innerHTML = `
        <div class="text-center mb-4">
            <img src="./midias/GelatinaOzempic-Logo.png" alt="Gelatina Ozempic" style="width:200px; max-width:70vw; margin-bottom:12px; display:block; margin-left:auto; margin-right:auto;" />
            <p style="color:var(--color-text-muted); font-size:14px;">Transformacion inteligente</p>
        </div>

        <div class="glass-card" style="width:100%; max-width:420px;">
            <form id="login-form">
                <div class="input-group">
                    <label class="input-label">Correo electronico</label>
                    <div style="position:relative;">
                        <input id="email" type="email" class="input-field" placeholder="tu@email.com" autocomplete="email" required>
                        <i class="ph-envelope-simple" style="position:absolute; left:16px; top:50%; transform:translateY(-50%); font-size:20px; color:var(--color-text-muted); pointer-events:none;"></i>
                    </div>
                </div>

                <div class="input-group" style="margin-bottom:28px;">
                    <label class="input-label">Contrasena</label>
                    <div style="position:relative;">
                        <input id="password" type="password" class="input-field" placeholder="********" autocomplete="current-password" required>
                        <i class="ph-lock-key" style="position:absolute; left:16px; top:50%; transform:translateY(-50%); font-size:20px; color:var(--color-text-muted); pointer-events:none;"></i>
                    </div>
                </div>

                <button type="submit" id="login-btn" class="btn btn-primary">Entrar al portal</button>

                <p id="login-error" style="text-align:center; margin-top:12px; color:var(--color-error); font-size:13px; min-height:18px;"></p>
            </form>
        </div>
    `;

    const form = el.querySelector('#login-form');
    const btn = el.querySelector('#login-btn');
    const errorEl = el.querySelector('#login-error');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = el.querySelector('#email').value.trim();
        const password = el.querySelector('#password').value;

        btn.disabled = true;
        btn.innerHTML = '<div class="loader" style="width:18px;height:18px;border-width:2px;margin:auto;"></div>';
        errorEl.textContent = '';

        try {
            await login(email, password);
            window.location.hash = '#dashboard';
        } catch (err) {
            errorEl.textContent = err.message || 'Correo o contrasena invalidos.';
            btn.disabled = false;
            btn.textContent = 'Entrar al portal';
        }
    });

    return el;
}
