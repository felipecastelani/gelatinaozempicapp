import { State } from '../state.js';
import {
    getRecipes,
    getCompletedRecipes,
    completeRecipe,
    uncompleteRecipe,
} from '../services/recipes.js';

// ─── FALLBACKS ────────────────────────────────────────────────────────────────

const FALLBACK_RECIPES = [
    {
        id: 'fallback_1',
        title: 'Gelatina Detox Roxa',
        description: 'Hibisco, colágeno e segredo vital.',
        week: 1,
        time: '5 min',
        difficulty: 'Muito Fácil',
        calories: 'Baixíssimas',
        image_url: 'https://images.unsplash.com/photo-1549405609-b427cd504ec8?auto=format&fit=crop&q=80&w=400',
        is_premium: false,
        ingredients: [
            '1 sachê de chá de hibisco',
            '1 colher (sopa) de colágeno hidrolisado sem sabor',
            '200ml de água fervente',
            'Gotas de adoçante stevia (opcional)',
        ],
        steps: [
            'Prepare o chá de hibisco em 200ml de água fervente abafando por 5 minutos.',
            'Ainda quente, adicione o colágeno e mexa até dissolver completamente.',
            'Despeje em um recipiente de vidro temperado.',
            'Leve à geladeira por cerca de 3 a 4 horas até ficar firme.',
            'Sirva gelado, garantindo absorção máxima dos nutrientes vitais!',
        ],
    },
];

// ─── RENDER PRINCIPAL ─────────────────────────────────────────────────────────

export function renderRecipes() {
    const container = document.createElement('div');
    container.className = 'recipes-container';

    container.innerHTML = _buildSkeleton();

    _loadAndRender(container).catch(err => {
        console.error('[Recipes] Erro ao carregar:', err);
        _renderList(container, FALLBACK_RECIPES, []);
    });

    return container;
}

// ─── CARREGAMENTO ASSÍNCRONO ──────────────────────────────────────────────────

async function _loadAndRender(container) {
    const userId = State.user?.id;

    const [recipes, completedIds] = await Promise.all([
        getRecipes().catch(() => []),
        userId ? getCompletedRecipes(userId).catch(() => []) : Promise.resolve([]),
    ]);

    const resolvedRecipes = recipes.length ? recipes : FALLBACK_RECIPES;
    _renderList(container, resolvedRecipes, completedIds);
}

// ─── LISTA DE RECEITAS ────────────────────────────────────────────────────────

function _renderList(container, recipes, completedIds) {
    const unlockedWeeks = State.profile?.current_week || 1;

    // Receitas marcadas como bloqueadas se a semana for maior que a atual do usuário
    const enriched = recipes.map(r => ({
        ...r,
        locked: r.week > unlockedWeeks,
        done  : completedIds.includes(r.id),
    }));

    container.innerHTML = `
        <header class="mb-4">
            <h2 class="text-gradient" style="font-size:26px;font-weight:800;margin-bottom:2px;">Receitas</h2>
            <p style="color:var(--color-text-muted);font-size:14px;">Preparações oficiais do método Ozempic.</p>
        </header>

        <div class="d-flex flex-column gap-3 recipe-list-wrap">
            ${enriched.map(r => _buildRecipeCard(r)).join('')}
        </div>
    `;

    // Bind de cliques
    container.querySelectorAll('.recipe-card').forEach(card => {
        card.addEventListener('click', () => {
            if (card.dataset.locked === 'true') return;
            const rec = enriched.find(r => r.id === card.dataset.id);
            if (rec) _openRecipeModal(rec, enriched, completedIds);
        });
    });
}

function _buildRecipeCard(r) {
    return `
    <div class="glass-card recipe-card"
         data-id="${r.id}"
         data-locked="${r.locked}"
         style="padding:0;overflow:hidden;position:relative;cursor:${r.locked ? 'not-allowed' : 'pointer'};transition:transform 0.2s,box-shadow 0.2s;">
        <div style="height:160px;position:relative;background:linear-gradient(to top,rgba(0,0,0,0.95),transparent),url('${r.image_url || ''}') center/cover;">
            ${r.locked
                ? `<span style="position:absolute;top:12px;right:12px;background:rgba(0,0,0,0.6);backdrop-filter:blur(8px);border:1px solid var(--color-border);color:white;padding:6px 14px;border-radius:100px;font-size:11px;font-weight:700;display:flex;align-items:center;gap:6px;"><i class="ph-lock-key"></i> ${r.week}ª Semana</span>`
                : r.done
                    ? `<span style="position:absolute;top:12px;right:12px;background:rgba(140,48,245,0.3);backdrop-filter:blur(8px);border:1px solid rgba(140,48,245,0.4);color:white;padding:6px 14px;border-radius:100px;font-size:11px;font-weight:700;display:flex;align-items:center;gap:6px;"><i class="ph-check-circle"></i> Concluída</span>`
                    : `<span style="position:absolute;top:12px;right:12px;background:var(--gradient-brand);color:white;padding:6px 14px;border-radius:100px;font-size:11px;font-weight:700;display:flex;align-items:center;gap:6px;"><i class="ph-check-circle"></i> Disponível</span>`
            }
        </div>
        <div style="padding:16px;opacity:${r.locked ? '0.6' : '1'};">
            <h3 style="font-size:18px;font-weight:700;margin-bottom:4px;display:flex;align-items:center;gap:8px;">
                ${r.locked ? '<i class="ph-lock-key text-gradient" style="font-size:20px;"></i>' : ''} ${r.title}
            </h3>
            <p style="font-size:14px;color:var(--color-text-secondary);margin-bottom:14px;">${r.description.length > 80 ? r.description.slice(0, 80) + '[...]' : r.description}</p>
            <div class="d-flex align-center gap-3" style="font-size:12px;color:var(--color-text-muted);">
                <span class="d-flex align-center" style="background:rgba(255,255,255,0.05);padding:4px 10px;border-radius:6px;">
                    <i class="ph-clock mr-1 text-gradient" style="font-size:14px;"></i> ${r.time}
                </span>
                <span class="d-flex align-center" style="background:rgba(255,255,255,0.05);padding:4px 10px;border-radius:6px;">
                    <i class="ph-cooking-pot mr-1 text-gradient" style="font-size:14px;"></i> ${r.difficulty}
                </span>
            </div>
        </div>
    </div>`;
}

// ─── HELPER: YOUTUBE EMBED ────────────────────────────────────────────────────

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

// ─── MODAL DE DETALHE ─────────────────────────────────────────────────────────

function _openRecipeModal(recipe, allRecipes, completedIds) {
    const isDone   = completedIds.includes(recipe.id);
    const userId   = State.user?.id;
    const embedUrl = _toYouTubeEmbed(recipe.video_url);


    const modal = document.createElement('div');
    modal.style.cssText = 'position:fixed;inset:0;background:#0d0d0d;z-index:9999;overflow-y:auto;display:flex;flex-direction:column;animation:slideUp 0.3s ease forwards;';

    modal.innerHTML = `
        <!-- Header Sticky -->
        <div style="padding:16px 20px;border-bottom:1px solid var(--color-border);display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;background:rgba(18,18,18,0.8);backdrop-filter:blur(10px);z-index:10;">
            <div style="display:flex;align-items:center;gap:12px;">
                <button id="btn-close-modal" style="background:transparent;border:none;color:white;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:4px;">
                    <i class="ph-caret-left" style="font-size:24px;"></i>
                </button>
                <div>
                    <p style="font-size:11px;color:var(--color-primary-light);font-weight:700;text-transform:uppercase;margin:0;">Visualizar Receita</p>
                    <h2 style="font-size:18px;font-weight:700;margin:0;">Semana ${recipe.week}</h2>
                </div>
            </div>
        </div>

        <div style="padding:20px;flex:1;">
            <!-- Mídia: prioridade vídeo YT > imagem > nada (sem bloco vazio) -->
            ${embedUrl ? `
            <div style="width:100%;aspect-ratio:16/9;border-radius:16px;overflow:hidden;margin-bottom:24px;box-shadow:0 10px 30px rgba(0,0,0,0.5);border:1px solid var(--color-border);">
                <iframe
                    src="${embedUrl}"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowfullscreen
                    loading="lazy"
                    style="width:100%;height:100%;border:none;display:block;"
                ></iframe>
            </div>` : recipe.image_url ? `
            <div style="width:100%;aspect-ratio:16/9;border-radius:16px;overflow:hidden;margin-bottom:24px;box-shadow:0 10px 30px rgba(0,0,0,0.5);border:1px solid var(--color-border);background:#111;">
                <img src="${recipe.image_url}" alt="Foto da receita" style="width:100%;height:100%;object-fit:cover;" />
            </div>` : ``}

            <!-- Título e Descrição -->
            <h1 style="font-size:26px;font-weight:800;margin-bottom:8px;line-height:1.2;">${recipe.title}</h1>
            <p style="color:var(--color-text-secondary);font-size:15px;margin-bottom:20px;">${recipe.description}</p>

            <!-- Stats -->
            <div class="d-flex gap-3 mb-4" style="flex-wrap:wrap;">
                ${_buildStat('ph-clock', 'Tempo', recipe.time)}
                ${_buildStat('ph-cooking-pot', 'Dificuldade', recipe.difficulty)}
                ${_buildStat('ph-fire', 'Calorias', recipe.calories || 'Baixas')}
            </div>

            <!-- Ingredientes -->
            <div class="mb-5">
                <h3 class="mb-3 d-flex align-center gap-2" style="font-size:18px;font-weight:700;">
                    <i class="ph-shopping-cart text-gradient" style="font-size:22px;"></i> Ingredientes
                </h3>
                <ul style="list-style:none;padding:0;display:flex;flex-direction:column;gap:10px;">
                    ${(recipe.ingredients || []).map(ing => `
                    <li class="glass-card" style="padding:14px 16px;border-radius:10px;display:flex;align-items:center;gap:12px;background:rgba(255,255,255,0.03);">
                        <div style="width:8px;height:8px;border-radius:50%;background:var(--gradient-brand);flex-shrink:0;"></div>
                        <span style="font-size:15px;color:rgba(255,255,255,0.9);">${ing}</span>
                    </li>`).join('')}
                </ul>
            </div>

            <!-- Modo de Preparo -->
            <div class="mb-5">
                <h3 class="mb-3 d-flex align-center gap-2" style="font-size:18px;font-weight:700;">
                    <i class="ph-list-numbers text-gradient" style="font-size:22px;"></i> Modo de Preparo
                </h3>
                <div style="display:flex;flex-direction:column;gap:16px;position:relative;padding-left:14px;border-left:2px solid rgba(140,48,245,0.2);margin-left:10px;">
                    ${(recipe.steps || []).map((stp, idx) => `
                    <div style="position:relative;">
                        <div style="position:absolute;left:-26px;top:-2px;width:24px;height:24px;background:var(--color-background);border:2px solid var(--color-primary);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;color:var(--color-primary-light);">
                            ${idx + 1}
                        </div>
                        <p style="font-size:15px;line-height:1.6;color:rgba(255,255,255,0.85);margin:0;padding-left:10px;">${stp}</p>
                    </div>`).join('')}
                </div>
            </div>

            <!-- Botão Concluir -->
            <button id="btn-complete-recipe"
                style="width:100%;font-size:16px;font-weight:600;padding:16px;border-radius:14px;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;
                       background:${isDone ? 'rgba(255,255,255,0.06)' : 'var(--gradient-brand)'};
                       color:${isDone ? 'var(--color-text-muted)' : 'white'};
                       box-shadow:${isDone ? 'none' : 'var(--shadow-glow)'};">
                <i class="${isDone ? 'ph-check-circle' : 'ph-check-circle'}" style="font-size:22px;"></i>
                ${isDone ? 'Receita Já Concluída' : 'Receita Concluída'}
            </button>
            <div style="height:20px;"></div>
        </div>
    `;

    _ensureSlideStyle();
    document.body.appendChild(modal);

    // Fechar
    modal.querySelector('#btn-close-modal').addEventListener('click', () => {
        modal.style.animation = 'slideUp 0.2s ease reverse forwards';
        setTimeout(() => modal.remove(), 200);
    });

    // Concluir / Desconcluir receita
    const btnComplete = modal.querySelector('#btn-complete-recipe');
    if (userId && !recipe.id.startsWith('fallback_')) {
        btnComplete.addEventListener('click', async () => {
            btnComplete.disabled = true;
            try {
                if (isDone) {
                    await uncompleteRecipe(userId, recipe.id);
                } else {
                    await completeRecipe(userId, recipe.id);
                }
                modal.remove();
                window.dispatchEvent(new HashChangeEvent('hashchange'));
            } catch (err) {
                console.error('[Recipes] Erro ao atualizar progresso:', err);
                btnComplete.disabled = false;
            }
        });
    }
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────

function _buildStat(icon, label, value) {
    return `
    <div class="glass-card" style="flex:1;min-width:100px;padding:12px;display:flex;flex-direction:column;align-items:center;border-radius:12px;background:rgba(140,48,245,0.05);">
        <i class="${icon} text-gradient" style="font-size:24px;margin-bottom:4px;"></i>
        <span style="font-size:11px;color:var(--color-text-muted);text-transform:uppercase;">${label}</span>
        <span style="font-size:14px;font-weight:700;color:white;">${value}</span>
    </div>`;
}

function _buildSkeleton() {
    return `
    <div style="animation:pulse 1.5s ease infinite;">
        <div style="height:36px;border-radius:8px;background:rgba(255,255,255,0.05);margin-bottom:8px;width:50%;"></div>
        <div style="height:16px;border-radius:6px;background:rgba(255,255,255,0.04);margin-bottom:24px;width:70%;"></div>
        ${[1,2].map(() => `<div style="height:200px;border-radius:16px;background:rgba(255,255,255,0.04);margin-bottom:16px;"></div>`).join('')}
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
