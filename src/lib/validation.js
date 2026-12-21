export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/** Indian mobile number, with or without +91 / 0 and spaces. */
export const isMobile = (v) => /^(\+?91|0)?[6-9]\d{9}$/.test(v.replace(/[\s-]/g, ''));

export const MIN_PASSWORD = 8;

/** Only allow redirects to paths on this site. */
export const safeNext = (next, fallback) => (next && /^\/(?![/\\])/.test(next) ? next : fallback);
