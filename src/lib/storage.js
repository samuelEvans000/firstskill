// Booking answers are sensitive, so they live in sessionStorage: gone when the tab closes.
function read(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key));
  } catch {
    return null;
  }
}
function write(key, value) {
  try {
    if (value == null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be blocked in private browsing.
  }
}

export const bookingDraft = {
  get: () => read('fs-booking'),
  set: (draft) => write('fs-booking', draft),
  clear: () => write('fs-booking', null),
};

export const referral = {
  get: () => read('fs-referral'),
  set: (code) => write('fs-referral', code),
};
