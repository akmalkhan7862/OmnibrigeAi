const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  health: () => request('/health'),

  uploadDocument: (file, storeContent = false) => {
    const form = new FormData();
    form.append('file', file);
    form.append('store_content', String(storeContent));
    return request('/documents/upload', { method: 'POST', body: form });
  },

  loadSample: (sampleKey) =>
    request(`/documents/sample/${sampleKey}`, { method: 'POST' }),

  getRecentDocuments: () => request('/documents/recent'),
  getDocument: (id) => request(`/documents/${id}`),
  getStats: () => request('/stats'),

  simplify: (payload) =>
    request('/ai/simplify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  summarize: (payload) =>
    request('/ai/summarize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  translate: (payload) =>
    request('/ai/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  studyMode: (payload) =>
    request('/ai/study', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  generateFlashcards: (payload) =>
    request('/ai/flashcards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  extractActions: (payload) =>
    request('/ai/actions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  askQuestion: (payload) =>
    request('/ai/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  getHistory: () => request('/history'),
  getHistoryItem: (id) => request(`/history/${id}`),
  deleteHistoryItem: (id) =>
    request(`/history/${id}`, { method: 'DELETE' }),

  getPreferences: () => request('/preferences'),
  updatePreferences: (prefs) =>
    request('/preferences', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(prefs),
    }),

  exportDocx: async (payload) => {
    const res = await fetch(`${API_BASE}/export/docx`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.detail || `Export failed (${res.status})`);
    }
    return res.blob();
  },

  downloadTtsAudio: async (payload) => {
    const res = await fetch(`${API_BASE}/ai/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.detail || `Audio generation failed (${res.status})`);
    }
    return res.blob();
  },
};
