// Every backend call the site makes. docs/API.md describes each endpoint.
import { API_BASE, USE_MOCK, request } from './client.js';

const get = (path, query) => request('GET', path, { query });
const post = (path, body) => request('POST', path, { body });
const patch = (path, body) => request('PATCH', path, { body });

// Programs and psychologists change rarely, so each is fetched once per visit.
function once(load) {
  let promise;
  return () => {
    promise ??= load().catch((e) => {
      promise = undefined;
      throw e;
    });
    return promise;
  };
}

export const api = {
  // Catalogue
  programs: once(() => get('/programs')),
  psychologists: once(() => get('/psychologists')),
  availability: (psychologistId, from, to) => get(`/psychologists/${psychologistId}/availability`, { from, to }),

  // Auth
  signup: (body) => post('/auth/signup', body),
  login: (body) => post('/auth/login', body),
  logout: () => post('/auth/logout'),
  forgotPassword: (identifier) => post('/auth/forgot-password', { identifier }),
  resetPassword: (token, password) => post('/auth/reset-password', { token, password }),
  /** Browser redirect, not a fetch. Null in sample mode. */
  googleUrl: (next) => (USE_MOCK ? null : `${API_BASE}/auth/google?next=${encodeURIComponent(next)}`),

  // Parent
  me: () => get('/me'),
  updateMe: (body) => patch('/me', body),
  changePassword: (body) => post('/me/password', body),
  updateNotifications: (body) => patch('/me/notifications', body),
  referral: () => get('/me/referral'),

  // Children
  children: () => get('/children'),
  child: (id) => get(`/children/${id}`),
  updateChild: (id, body) => patch(`/children/${id}`, body),
  childOverview: (id) => get(`/children/${id}/overview`),
  childSessions: (id) => get(`/children/${id}/sessions`),
  childProgress: (id) => get(`/children/${id}/progress`),
  childPayments: (id) => get(`/children/${id}/payments`),

  // Sessions
  rescheduleSession: (id, startsAt) => post(`/sessions/${id}/reschedule`, { startsAt }),
  joinSession: (id) => get(`/sessions/${id}/join`),
  scheduleWeekly: (packageId, firstSessionAt) => post(`/packages/${packageId}/weekly-slot`, { firstSessionAt }),

  // Checkout
  recommendation: (id) => get(`/recommendations/${id}`),
  quote: (body) => post('/orders/quote', body),
  createOrder: (body) => post('/orders', body),
  order: (id) => get(`/orders/${id}`),
  receipt: (orderId) => request('GET', `/orders/${orderId}/receipt`, { blob: true }),
};
