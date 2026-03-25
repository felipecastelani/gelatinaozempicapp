import { initAuth, isAuthenticated } from './state.js';
import { renderLogin } from './pages/login.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderCommunity } from './pages/community.js';
import { renderRecipes } from './pages/recipes.js';
import { renderProfile } from './pages/profile.js';

const appEl = document.getElementById('app-container');
const navEl = document.getElementById('bottom-nav');
const navItems = document.querySelectorAll('.nav-item');

const PAGES = {
    login: renderLogin,
    dashboard: renderDashboard,
    community: renderCommunity,
    recipes: renderRecipes,
    profile: renderProfile,
};

function getCurrentHash() {
    return window.location.hash.replace('#', '') || 'login';
}

function navigate(page) {
    window.location.hash = `#${page}`;
}

function setActiveNav(page) {
    navItems.forEach(item => {
        item.classList.toggle('active', item.getAttribute('data-target') === page);
    });
}

function render() {
    const page = getCurrentHash();

    // Guard: non-login pages require auth
    if (page !== 'login' && !isAuthenticated()) {
        navigate('login');
        return;
    }

    // Guard: already authenticated, redirect away from login
    if (page === 'login' && isAuthenticated()) {
        navigate('dashboard');
        return;
    }

    const renderFn = PAGES[page] || PAGES.dashboard;

    appEl.innerHTML = '';
    appEl.className = `page page-${page}`;

    if (page === 'login') {
        navEl.classList.add('hidden');
    } else {
        navEl.classList.remove('hidden');
        setActiveNav(page);
    }

    const el = renderFn();
    if (el) appEl.appendChild(el);
}

// Setup nav clicks
navItems.forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        navigate(item.getAttribute('data-target'));
    });
});

// Listen to hash changes
window.addEventListener('hashchange', render);

// Boot
document.addEventListener('DOMContentLoaded', async () => {
    await initAuth();   // Wait for Supabase session to load
    render();           // Then render correct page
});
