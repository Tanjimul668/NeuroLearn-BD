const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';


const API_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

export function resolveAssetUrl(path) {
  if (!path) return path;
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:')) {
    return path;
  }
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
}

async function request(path, { method = 'GET', body, token } = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.message || 'Request failed');
  }

  return payload;
}

function getToken(overrideToken) {
  return overrideToken || localStorage.getItem('neurolearn_token') || '';
}

export const api = {
  register: (body) => request('/auth/register', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  me: (token) => request('/auth/me', { token: getToken(token) }),
  logout: (token) => request('/auth/logout', { method: 'POST', token: getToken(token) }),

  getCatalog: (token) => request('/learning/catalog', { token: getToken(token) }),
  getLevels: () => request('/learning/levels'),
  getCategories: () => request('/learning/categories'),
  startSession: (body, token) => request('/learning/sessions/start', { method: 'POST', body, token: getToken(token) }),
  submitAnswer: (sessionId, body, token) => request(`/learning/sessions/${sessionId}/answer`, { method: 'POST', body, token: getToken(token) }),
  completeSession: (sessionId, token) => request(`/learning/sessions/${sessionId}/complete`, { method: 'POST', token: getToken(token) }),

  getChildren: (token) => request('/children', { token: getToken(token) }),
  createChild: (body, token) => request('/children', { method: 'POST', body, token: getToken(token) }),
  getChild: (id, token) => request(`/children/${id}`, { token: getToken(token) }),

  getStickers: (id, token) => request(`/children/${id}/stickers`, { token: getToken(token) }),
  buySticker: (id, stickerCode, token) => request(`/children/${id}/stickers/buy`, { method: 'POST', body: { stickerCode }, token: getToken(token) }),

  getParentDashboard: (childId, token) => request(`/dashboard/parent?childId=${childId}`, { token: getToken(token) }),
  getChildDashboard: (id, token) => request(`/dashboard/child/${id}`, { token: getToken(token) }),
  getTeacherDashboard: (token) => request('/dashboard/teacher', { token: getToken(token) }),
  getAdminDashboard: (token) => request('/dashboard/admin', { token: getToken(token) }),
  getRewards: (childId, token) => request(`/dashboard/rewards?childId=${childId}`, { token: getToken(token) }),
  redeemReward: (childId, itemCode, token) => request('/dashboard/rewards/redeem', { method: 'POST', body: { childId, itemCode }, token: getToken(token) }),

  getAdminUsers: (token) => request('/admin/users', { token: getToken(token) }),
  getAdminCategories: (token) => request('/admin/categories', { token: getToken(token) }),
  createAdminCategory: (body, token) => request('/admin/categories', { method: 'POST', body, token: getToken(token) }),
  updateAdminCategory: (id, body, token) => request(`/admin/categories/${id}`, { method: 'PUT', body, token: getToken(token) }),
  deleteAdminCategory: (id, token) => request(`/admin/categories/${id}`, { method: 'DELETE', token: getToken(token) }),

  getAdminQuestions: (params = {}, token) => {
    const search = new URLSearchParams(params).toString();
    return request(`/admin/questions${search ? `?${search}` : ''}`, { token: getToken(token) });
  },
  createAdminQuestion: (body, token) => request('/admin/questions', { method: 'POST', body, token: getToken(token) }),
  updateAdminQuestion: (id, body, token) => request(`/admin/questions/${id}`, { method: 'PUT', body, token: getToken(token) }),
  deleteAdminQuestion: (id, token) => request(`/admin/questions/${id}`, { method: 'DELETE', token: getToken(token) })
,
  getAIStatus: () => request('/ai/status'),
  generateAIQuiz: (body, token) => request('/ai/quiz', { method: 'POST', body, token: getToken(token) }),
  getFunFact: (childId, token) => request(`/ai/children/${childId}/fact`, { token: getToken(token) }),
  getStory: (childId, token) => request(`/ai/children/${childId}/story`, { token: getToken(token) }),
  getGamification: (childId, token) => request(`/ai/children/${childId}/gamification`, { token: getToken(token) }),
  createRoom: (body, token) => request('/ai/rooms', { method: 'POST', body, token: getToken(token) }),
  joinRoom: (body, token) => request('/ai/rooms/join', { method: 'POST', body, token: getToken(token) }),
  getRoom: (id, token) => request(`/ai/rooms/${id}`, { token: getToken(token) }),
  startRoom: (id, token) => request(`/ai/rooms/${id}/start`, { method: 'POST', token: getToken(token) }),
  submitRoom: (id, body, token) => request(`/ai/rooms/${id}/submit`, { method: 'POST', body, token: getToken(token) }),

  askAssistant: (body, token) => request('/ai/assistant/ask', { method: 'POST', body, token: getToken(token) }),
  getParentInsight: (childId, token) => request(`/ai/children/${childId}/insight`, { token: getToken(token) }),
  tutorExplain: (body, token) => request('/ai/tutor/explain', { method: 'POST', body, token: getToken(token) }),
  getQuestionVariation: (body, token) => request('/ai/questions/variation', { method: 'POST', body, token: getToken(token) }),

  // Educational Games (Phase 2 Games module)
  // Pass childId to lock the list to games unlocked for that child's level
  getGames: (childId, token) => request(`/games${childId ? `?childId=${childId}` : ''}`, { token: getToken(token) }),
  getGameDetails: (id, token) => request(`/games/${id}`, { token: getToken(token) }),
  startGame: (childId, gameId, token) => request(`/games/${gameId}/start`, { method: 'POST', body: { childId }, token: getToken(token) }),
  submitGameAnswer: (attemptId, childId, gameId, roundNumber, userAnswer, token) =>
    request(`/games/${gameId}/attempts/${attemptId}/answer`, {
      method: 'POST',
      body: { childId, roundNumber, userAnswer },
      token: getToken(token)
    }),
  getGameHistory: (childId, gameId, token) => request(`/games/${gameId}/history?childId=${childId}`, { token: getToken(token) }),
  getGameSummary: (childId, token) => request(`/games/summary?childId=${childId}`, { token: getToken(token) }),
  getLevelProgress: (childId, token) => request(`/games/level-progress?childId=${childId}`, { token: getToken(token) }),

  // AI Video Learning Adventure
  startAiVideoLesson: (childId, categoryId, token) => request('/ai-video-learning/lessons/start', { method: 'POST', body: { childId, categoryId }, token: getToken(token) }),
  getAiVideoLesson: (lessonId, token) => request(`/ai-video-learning/lessons/${lessonId}`, { token: getToken(token) }),
  getAiVideoProgress: (childId, lessonId, token) => request(`/ai-video-learning/progress/${childId}/${lessonId}`, { token: getToken(token) }),
  updateAiVideoScene: (childId, lessonId, body, token) => request(`/ai-video-learning/progress/${childId}/${lessonId}/scene`, { method: 'POST', body, token: getToken(token) }),
  answerAiVideoQuestion: (childId, lessonId, body, token) => request(`/ai-video-learning/progress/${childId}/${lessonId}/answer`, { method: 'POST', body, token: getToken(token) }),
  completeAiVideoLesson: (childId, lessonId, token) => request(`/ai-video-learning/progress/${childId}/${lessonId}/complete`, { method: 'POST', token: getToken(token) }),
  getAiVideoParentSummary: (childId, token) => request(`/ai-video-learning/parent-summary/${childId}`, { token: getToken(token) })
};

export { API_BASE };