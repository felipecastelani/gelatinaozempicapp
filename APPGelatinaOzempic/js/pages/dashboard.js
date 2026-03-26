import { State } from '../state.js';
import {
    getBanners,
    getModules,
    getCompletedModules,
    completeModule,
    uncompleteModule,
} from '../services/dashboard.js';

const FALLBACK_BANNERS = [
    { title: 'Tu progreso empieza', description: 'Sigue el plan con constancia y observa los cambios.' },
    { title: 'Resultados reales', description: 'Descubre el impacto del metodo en tu bienestar.' },
    { title: 'Comunidad activa', description: 'Comparte tus avances con mas personas de la comunidad.' },
];

const FALLBACK_MODULES = [
    { id: null, week_number: 1, title: 'Primera semana de Gelatina Ozempic', summary: 'Adapta tu cuerpo al nuevo estimulo con constancia.' },
    { id: null, week_number: 2, title: 'Segunda semana de Gelatina Ozempic', summary: 'Los primeros cambios ya se notan. Sigue adelante.' },
    { id: null, week_number: 3, title: 'Tercera semana de Gelatina Ozempic', summary: 'Manten el ritmo y potencia tus resultados.' },
    { id: null, week_number: 4, title: 'Cuarta semana de Gelatina Ozempic', summary: 'La disciplina de esta semana marca la diferencia.' },
    { id: null, week_number: 5, title: 'Quinta semana de Gelatina Ozempic', summary: 'Ultima etapa: tu transformacion esta cada vez mas cerca.' },
];

export function renderDashboard() {
    const el = document.createElement('div');
    el.className = 'dashboard-container';

    el.innerHTML = _buildSkeleton();

    _loadAndRender(el).catch(err => {
        console.error('[Dashboard] Error al cargar:', err);
        _renderContent(el, FALLBACK_BANNERS, FALLBACK_MODULES, []);
    });

    return el;
}

async function _loadAndRender(el) {
    const userId = State.user?.id;
    const [banners, modules, completedIds] = await Promise.all([
        getBanners().catch(() => []),
        getModules().catch(() => []),
        userId ? getCompletedModules(userId).catch(() => []) : Promise.resolve([]),
    ]);

    const resolvedBanners = banners.length ? banners : FALLBACK_BANNERS;
    const resolvedModules = modules.length ? modules : FALLBACK_MODULES;

    _renderContent(el, resolvedBanners, resolvedModules, completedIds);
}

function _renderContent(el, banners, modules, completedIds) {
    const name = State.profile?.full_name || State.user?.email?.split('@')[0] || 'Tu';
    const firstName = name.split(' ')[0];
    const unlockedWeeks = State.profile?.current_week || 1;

    el.innerHTML = `
        <header class="d-flex justify-between align-center mb-4">
            <div>
                <h2 style="font-size:24px;margin-bottom:4px;">Hola, <span class="text-gradient">${firstName}</span></h2>
                <p style="color:var(--color-text-muted);font-size:14px;">Todo listo para avanzar?</p>
            </div>
            <div style="width:48px;height:48px;border-radius:50%;background:var(--gradient-brand);display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:bold;color:white;box-shadow:0 0 16px rgba(140,48,245,0.4);overflow:hidden;flex-shrink:0;">
                ${State.profile?.avatar_url
                    ? `<img src="${State.profile.avatar_url}" alt="avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" />`
                    : firstName.charAt(0).toUpperCase()
                }
            </div>
        </header>

        <div class="glass-card mb-4" style="position:relative;overflow:hidden;padding:28px;">
            <div id="banner-inner" style="transition:opacity 0.5s ease;">
                <p style="font-size:11px;color:var(--color-primary-light);font-weight:600;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;">Consejo del dia</p>
                <h3 id="banner-title" style="font-size:20px;color:white;margin-bottom:6px;">${banners[0]?.title || ''}</h3>
                <p id="banner-desc" style="color:var(--color-text-secondary);font-size:14px;">${banners[0]?.description || ''}</p>
            </div>
            <i class="ph-sparkle" style="position:absolute;right:-20px;bottom:-20px;font-size:120px;opacity:0.04;color:white;pointer-events:none;"></i>
        </div>

        <h3 style="font-size:18px;margin-bottom:16px;font-weight:700;">Tu progreso</h3>

        <div class="weeks-timeline" style="position:relative;margin-left:8px;">
            <div style="position:absolute;left:21px;top:20px;bottom:20px;width:2px;background:rgba(255,255,255,0.08);z-index:0;"></div>
            ${modules.map(mod => _buildWeekCard(mod, unlockedWeeks, completedIds)).join('')}
        </div>

        <div style="height:20px;"></div>
    `;

    _bindWeekCards(el, modules, completedIds);
    _startBannerRotation(el, banners);
}

function _buildWeekCard(mod, unlockedWeeks, completedIds) {
    const unlocked = mod.week_number <= unlockedWeeks;
    const current = mod.week_number === unlockedWeeks;
    const done = completedIds.includes(mod.id) || mod.week_number < unlockedWeeks;

    return `
    <div style="position:relative;z-index:1;display:flex;gap:16px;margin-bottom:24px;align-items:center;">
        <div style="width:44px;height:44px;border-radius:50%;background:${unlocked ? 'var(--gradient-brand)' : 'var(--color-surface)'};border:2px solid ${unlocked ? 'transparent' : 'var(--color-border)'};display:flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:${current ? 'var(--shadow-glow)' : 'none'};transition:all 0.3s;z-index:2;">
            <i class="${done ? 'ph-check-bold' : current ? 'ph-play-fill' : 'ph-lock-key'}" style="color:${unlocked ? 'white' : 'var(--color-text-muted)'};font-size:20px;"></i>
        </div>
        <div class="glass-card week-card"
             data-unlocked="${unlocked}"
             data-week="${mod.week_number}"
             data-module-id="${mod.id || ''}"
             data-title="${mod.title}"
             data-summary="${mod.summary || ''}"
             data-video="${mod.video_url || ''}"
             data-image="${mod.image_url || ''}"
             data-pdf="${mod.pdf_url || ''}"
             style="flex:1;padding:20px;opacity:${unlocked ? 1 : 0.5};cursor:${unlocked ? 'pointer' : 'default'};transition:transform 0.2s,box-shadow 0.2s;position:relative;overflow:hidden;">
            ${current ? `<div style="position:absolute;top:0;left:0;right:0;height:3px;background:var(--gradient-brand);"></div>` : ''}
            <div style="display:flex;justify-content:space-between;align-items:center;">
                <div>
                    <span style="font-size:11px;color:${current ? 'var(--color-primary-light)' : 'var(--color-text-muted)'};font-weight:800;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;display:block;">
                        Semana ${mod.week_number} ${current ? '- Actual' : ''}
                    </span>
                    <h4 style="font-size:16px;font-weight:700;color:${unlocked ? 'white' : 'rgba(255,255,255,0.4)'};margin:0 0 6px 0;line-height:1.2;">${mod.title}</h4>
                    <p style="font-size:13px;color:var(--color-text-secondary);margin:0;">${unlocked ? 'Modulo disponible. Toca para entrar.' : 'Disponible en la fecha programada.'}</p>
                </div>
                ${unlocked ? `<div style="width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,0.05);display:flex;align-items:center;justify-content:center;flex-shrink:0;"><i class="ph-caret-right" style="color:white;font-size:16px;"></i></div>` : ''}
            </div>
        </div>
    </div>`;
}

function _bindWeekCards(el, modules, completedIds) {
    el.querySelectorAll('.week-card').forEach(card => {
        card.addEventListener('click', () => {
            if (card.dataset.unlocked !== 'true') return;
            _openModuleModal(card, modules, completedIds);
        });
    });
}

function _toYouTubeEmbed(url) {
    if (!url) return null;
    try {
        const u = new URL(url);
        let videoId = null;

        if (u.hostname === 'youtu.be') {
            videoId = u.pathname.slice(1).split('?')[0];
        } else if (u.hostname.includes('youtube.com')) {
            videoId = u.searchParams.get('v')
                   || u.pathname.replace(/\/(shorts|embed)\//, '').split('/')[1]
                   || null;
        }

        if (!videoId) return null;
        return `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1`;
    } catch {
        return null;
    }
}

function _openModuleModal(card, modules, completedIds) {
    const weekNum = card.dataset.week;
    const moduleId = card.dataset.moduleId;
    const weekTitle = card.dataset.title;
    const summary = card.dataset.summary;
    const videoUrl = card.dataset.video;
    const imageUrl = card.dataset.image || '';
    const pdfUrl = card.dataset.pdf;
    const userId = State.user?.id;
    const isDone = completedIds.includes(moduleId);

    const embedUrl = _toYouTubeEmbed(videoUrl);

    const modal = document.createElement('div');
    modal.style.cssText = 'position:fixed;inset:0;background:#0d0d0d;z-index:9999;overflow-y:auto;display:flex;flex-direction:column;animation:slideUp 0.3s ease forwards;';
    
    modal.innerHTML = `
        <div style="padding:16px 20px;border-bottom:1px solid var(--color-border);display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;background:rgba(18,18,18,0.8);backdrop-filter:blur(10px);z-index:10;">
            <div style="display:flex;align-items:center;gap:12px;">
                <button id="btn-close-modal" style="background:transparent;border:none;color:white;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:4px;">
                    <i class="ph-caret-left" style="font-size:24px;"></i>
                </button>
                <div>
                    <p style="font-size:11px;color:var(--color-primary-light);font-weight:700;text-transform:uppercase;margin:0;">Modulo activo</p>
                    <h2 style="font-size:18px;font-weight:700;margin:0;">Semana ${weekNum}</h2>
                </div>
            </div>
        </div>

        <div style="padding:20px;flex:1;">
            <h3 style="font-size:24px;font-weight:800;margin-bottom:20px;">${weekTitle}</h3>

            ${embedUrl ? `
            <div style="width:100%;aspect-ratio:16/9;border-radius:16px;overflow:hidden;margin-bottom:24px;box-shadow:0 10px 30px rgba(0,0,0,0.5);border:1px solid var(--color-border);">
                <iframe
                    src="${embedUrl}"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowfullscreen
                    loading="lazy"
                    style="width:100%;height:100%;border:none;display:block;"
                ></iframe>
            </div>` : imageUrl ? `
            <div style="width:100%;aspect-ratio:16/9;border-radius:16px;overflow:hidden;margin-bottom:24px;box-shadow:0 10px 30px rgba(0,0,0,0.5);border:1px solid var(--color-border);background:#111;">
                <img src="${imageUrl}" alt="Imagen del modulo" style="width:100%;height:100%;object-fit:cover;" />
            </div>` : ``}

            <h4 style="font-size:18px;font-weight:700;margin-bottom:12px;">Resumen de la etapa</h4>
            <p style="color:var(--color-text-secondary);font-size:15px;line-height:1.6;margin-bottom:24px;">
                ${summary || 'Esta semana se enfoca en adaptar tu cuerpo al nuevo estimulo. Sigue el plan completo para obtener mejores resultados.'}
            </p>

            ${pdfUrl ? `
            <a href="${pdfUrl}" target="_blank" rel="noopener" style="text-decoration:none;">
                <div class="glass-card mb-4" style="display:flex;align-items:center;gap:16px;padding:16px;cursor:pointer;">
                    <div style="width:48px;height:48px;border-radius:12px;background:rgba(140,48,245,0.1);display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                        <i class="ph-file-pdf text-gradient" style="font-size:24px;"></i>
                    </div>
                    <div style="flex:1;">
                        <h5 style="font-size:15px;font-weight:600;margin:0 0 4px 0;">Plan de alimentacion PDF</h5>
                        <p style="font-size:13px;color:var(--color-text-muted);margin:0;">Descarga el material de apoyo.</p>
                    </div>
                    <i class="ph-download-simple" style="font-size:20px;color:white;"></i>
                </div>
            </a>` : `
            <div class="glass-card mb-4" style="display:flex;align-items:center;gap:16px;padding:16px;opacity:0.5;">
                <div style="width:48px;height:48px;border-radius:12px;background:rgba(140,48,245,0.1);display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                    <i class="ph-file-pdf text-gradient" style="font-size:24px;"></i>
                </div>
                <div style="flex:1;">
                    <h5 style="font-size:15px;font-weight:600;margin:0 0 4px 0;">Plan de alimentacion PDF</h5>
                    <p style="font-size:13px;color:var(--color-text-muted);margin:0;">Disponible muy pronto.</p>
                </div>
            </div>`}

            <button id="btn-complete-module"
                style="width:100%;padding:16px;border-radius:12px;font-weight:700;font-size:16px;border:none;cursor:pointer;
                       background:${isDone ? 'rgba(255,255,255,0.06)' : 'var(--gradient-brand)'};
                       color:${isDone ? 'var(--color-text-muted)' : 'white'};
                       box-shadow:${isDone ? 'none' : 'var(--shadow-glow)'};">
                ${isDone
                    ? '<i class="ph-check-circle" style="margin-right:8px;"></i> Ya completado'
                    : '<i class="ph-check-circle" style="margin-right:8px;"></i> Marcar como completado'}
            </button>
        </div>
    `;

    _ensureSlideStyle();
    document.body.appendChild(modal);

    modal.querySelector('#btn-close-modal').addEventListener('click', () => {
        modal.style.animation = 'slideUp 0.2s ease reverse forwards';
        setTimeout(() => modal.remove(), 200);
    });

    const btnComplete = modal.querySelector('#btn-complete-module');
    if (userId && moduleId) {
        btnComplete.addEventListener('click', async () => {
            btnComplete.disabled = true;
            try {
                if (isDone) {
                    await uncompleteModule(userId, moduleId);
                } else {
                    await completeModule(userId, moduleId);
                }
                modal.remove();
                window.dispatchEvent(new HashChangeEvent('hashchange'));
            } catch (err) {
                console.error('[Dashboard] Error al actualizar el progreso:', err);
                btnComplete.disabled = false;
            }
        });
    }
}

function _startBannerRotation(el, banners) {
    if (banners.length < 2) return;

    let idx = 0;
    const inner = el.querySelector('#banner-inner');
    const titleEl = el.querySelector('#banner-title');
    const descEl = el.querySelector('#banner-desc');

    setInterval(() => {
        if (!titleEl?.isConnected) return;
        idx = (idx + 1) % banners.length;
        inner.style.opacity = '0';
        setTimeout(() => {
            titleEl.textContent = banners[idx].title;
            descEl.textContent = banners[idx].description;
            inner.style.opacity = '1';
        }, 500);
    }, 5000);
}

function _buildSkeleton() {
    return `
    <div style="animation:pulse 1.5s ease infinite;">
        <div style="height:32px;border-radius:8px;background:rgba(255,255,255,0.05);margin-bottom:24px;width:60%;"></div>
        <div style="height:120px;border-radius:16px;background:rgba(255,255,255,0.04);margin-bottom:24px;"></div>
        <div style="height:20px;border-radius:6px;background:rgba(255,255,255,0.05);margin-bottom:16px;width:40%;"></div>
        ${[1, 2, 3].map(() => `<div style="height:80px;border-radius:16px;background:rgba(255,255,255,0.04);margin-bottom:16px;"></div>`).join('')}
    </div>
    <style>
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
    </style>`;
}

function _ensureSlideStyle() {
    if (!document.getElementById('slide-style')) {
        const style = document.createElement('style');
        style.id = 'slide-style';
        style.innerHTML = `@keyframes slideUp { from {opacity:0;transform:translateY(20px);} to {opacity:1;transform:translateY(0);} }`;
        document.head.appendChild(style);
    }
}
