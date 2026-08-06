import { create } from 'zustand';

// Defensive localStorage utility
const safeGetRecent = () => {
  try {
    const data = localStorage.getItem('witty_recent_searches');
    return data ? JSON.parse(data) : ['Diwali', 'Ganesha', 'Romper'];
  } catch {
    return ['Diwali', 'Ganesha', 'Romper'];
  }
};

const safeSetRecent = (searches) => {
  try {
    localStorage.setItem('witty_recent_searches', JSON.stringify(searches));
  } catch {
    // Fail silently
  }
};

const safeRemoveRecent = () => {
  try {
    localStorage.removeItem('witty_recent_searches');
  } catch {
    // Fail silently
  }
};

export const useSearchStore = create((set, get) => ({
  query: '',
  results: [],
  loading: false,
  recentSearches: safeGetRecent(),

  setQuery: (query) => set({ query }),
  setResults: (results) => set({ results }),
  setLoading: (loading) => set({ loading }),

  addRecentSearch: (term) => {
    if (!term || !term.trim()) return;
    const cleanTerm = term.trim();
    const current = get().recentSearches;
    
    // De-duplicate: remove the term if it exists, then prepend it
    const filtered = current.filter(t => t.toLowerCase() !== cleanTerm.toLowerCase());
    const updated = [cleanTerm, ...filtered].slice(0, 5);

    safeSetRecent(updated);
    set({ recentSearches: updated });
  },

  clearRecentSearches: () => {
    safeRemoveRecent();
    set({ recentSearches: [] });
  }
}));
