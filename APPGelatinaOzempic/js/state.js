import { supabase } from './services/supabase.js';

// Global state - single source of truth
export const State = {
    session: null,
    user: null,
    profile: null,
};

// Initialize: load session from Supabase
export async function initAuth() {
    const { data } = await supabase.auth.getSession();
    if (data.session) {
        State.session = data.session;
        State.user = data.session.user;
        await loadProfile();
    }

    // Listen for future auth changes
    supabase.auth.onAuthStateChange((_event, session) => {
        State.session = session;
        State.user = session?.user ?? null;
    });
}

async function loadProfile() {
    if (!State.user) return;
    const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', State.user.id)
        .single();
    State.profile = data;
}

export async function login(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    State.session = data.session;
    State.user = data.user;
    await loadProfile();
    return data.user;
}

export async function logout() {
    await supabase.auth.signOut();
    State.session = null;
    State.user = null;
    State.profile = null;
}

export function isAuthenticated() {
    return State.session !== null && State.user !== null;
}
