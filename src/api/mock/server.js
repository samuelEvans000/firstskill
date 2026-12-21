// In-browser stand-in for the backend, used only in sample mode (see api/client.js).
// It answers the same endpoints as docs/API.md. Data lives in this browser tab.
import { addDays, formatDay, formatTime, timeKey, toDateKey, todayKey, toIsoIST, weekday } from '../../lib/dates.js';
import { packagePrice, rupees } from '../../lib/money.js';
import { ApiError } from '../client.js';
import { programs, psychologists, schedules, seedDatabase } from './seed.js';

const KEY = 'fs-mock-db';
const HOUR = 3600_000;
const FIRST_SESSION_PRICE = 99;
const METHODS = { upi: 'UPI', card: 'Card', netbanking: 'Net banking' };

let db;
function load() {
  if (db) return;
  try {
    db = JSON.parse(sessionStorage.getItem(KEY));
  } catch {
    db = null;
  }
  db ??= seedDatabase();
}
function save() {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    // Keep going in memory.
  }
}

const newId = (prefix) => `${prefix}-${Math.random().toString(36).slice(2, 12)}`;
const notFound = (what) => new ApiError(404, 'NOT_FOUND', `We couldn’t find that ${what}.`);

function byId(list, id, what) {
  const item = list.find((x) => x.id === id);
  if (!item) throw notFound(what);
  return item;
}
const program = (id) => byId(programs, id, 'program');
const psychologist = (id) => byId(psychologists, id, 'psychologist');
function psychologistRef(psychologistId) {
  const { id, name, initials, fee, availabilityText } = psychologist(psychologistId);
  return { id, name, initials, fee, availabilityText };
}

function currentUser() {
  const user = db.users.find((x) => x.id === db.currentUserId);
  if (!user) throw new ApiError(401, 'UNAUTHENTICATED', 'Please log in to continue.');
  return user;
}
function ownChild(childId) {
  const user = currentUser();
  const child = db.children.find((x) => x.id === childId && x.parentId === user.id);
  if (!child) throw notFound('child');
  return child;
}
function ownSession(sessionId) {
  const session = byId(db.sessions, sessionId, 'session');
  ownChild(session.childId);
  return session;
}

const lastTen = (v) => (v ?? '').replace(/\D/g, '').slice(-10);
const lower = (v) => (v ?? '').trim().toLowerCase();
function sameContact(user, contact) {
  const emailMatch = lower(contact.email) && lower(user.email) === lower(contact.email);
  const mobileMatch = lastTen(contact.mobile).length === 10 && lastTen(user.mobile) === lastTen(contact.mobile);
  return Boolean(emailMatch || mobileMatch);
}
const asContact = (identifier) => (identifier.includes('@') ? { email: identifier } : { mobile: identifier });

function isFree(psychologistId, startsAt) {
  const date = toDateKey(startsAt);
  const schedule = schedules[psychologistId];
  const booked = db.sessions.some(
    (s) => s.status === 'upcoming' && s.psychologistId === psychologistId && +new Date(s.startsAt) === +new Date(startsAt),
  );
  return (
    date > todayKey() &&
    !date.endsWith('-12-25') &&
    schedule.days.includes(weekday(startsAt)) &&
    schedule.times.includes(timeKey(startsAt)) &&
    !booked
  );
}
function assertFree(psychologistId, startsAt) {
  if (!isFree(psychologistId, startsAt)) {
    throw new ApiError(409, 'SLOT_TAKEN', 'That time has just been taken. Please choose another slot.');
  }
}

const childSummary = ({ id, firstName, age }) => ({ id, firstName, age });
const childDetail = (c) => ({
  ...childSummary(c),
  school: c.school,
  program: { id: c.programId, name: program(c.programId).name },
  psychologist: psychologistRef(c.psychologistId),
  signs: c.signs,
  duration: c.duration,
  description: c.description,
});
const sessionView = (s) => ({
  id: s.id,
  kind: s.kind,
  label: s.label,
  startsAt: s.startsAt,
  mode: s.mode,
  status: s.status,
  psychologist: psychologistRef(s.psychologistId),
  canReschedule: s.status === 'upcoming' && new Date(s.startsAt) - Date.now() > 24 * HOUR,
});
function sessionsOf(childId, status) {
  const direction = status === 'upcoming' ? 1 : -1;
  return db.sessions
    .filter((s) => s.childId === childId && s.status === status)
    .sort((a, b) => direction * (new Date(a.startsAt) - new Date(b.startsAt)))
    .map(sessionView);
}
function packageOf(childId) {
  const p = db.packages.find((x) => x.childId === childId);
  if (!p) return null;
  return { ...p, programName: program(p.programId).name, psychologist: psychologistRef(p.psychologistId) };
}
const openRecommendation = (childId) => db.recommendations.find((r) => r.childId === childId && r.status === 'open');
function recommendationView(r) {
  const { id, name, tiers } = program(r.programId);
  return {
    id: r.id,
    tierId: r.tierId,
    note: r.note,
    firstSessionDate: r.firstSessionDate,
    child: childSummary(byId(db.children, r.childId, 'child')),
    program: { id, name, tiers },
    psychologist: psychologistRef(r.psychologistId),
  };
}

function todosFor(child) {
  const todos = [];
  const recommendation = openRecommendation(child.id);
  const [next] = sessionsOf(child.id, 'upcoming');
  const [note] = child.notes;
  if (recommendation) {
    todos.push({
      id: 'plan',
      type: 'plan',
      title: `Plan recommended for ${child.firstName}`,
      text: `${psychologist(recommendation.psychologistId).name} has recommended a package. Review it to schedule ${child.firstName}’s sessions.`,
    });
  }
  if (next) {
    const tomorrow = toDateKey(next.startsAt) === addDays(todayKey(), 1);
    todos.push({
      id: 'session',
      type: 'session',
      title: tomorrow ? 'Session tomorrow' : 'Session coming up',
      text: `${child.firstName}’s ${next.label.toLowerCase()} with ${next.psychologist.name} is at ${formatTime(next.startsAt)} on ${formatDay(next.startsAt)}.`,
    });
  }
  if (note) {
    todos.push({ id: 'note', type: 'note', title: `New note from ${note.psychologistName}`, text: `A summary and next steps from ${note.title} are ready.` });
    todos.push({ id: 'home', type: 'home_practice', title: 'Try at home this week', text: note.tryAtHome[0] });
  }
  return todos;
}

function quotePackage({ recommendationId, tierId }) {
  const recommendation = byId(db.recommendations, recommendationId, 'recommendation');
  ownChild(recommendation.childId);
  const tier = byId(program(recommendation.programId).tiers, tierId, 'package');
  const { fee } = psychologist(recommendation.psychologistId);
  const { sessions, price, discount, total } = packagePrice(tier, fee);
  return {
    lines: [
      { label: `${tier.name} package · ${tier.childSessions} child + ${tier.parentSessions} parent sessions`, amount: null },
      { label: `Price (${sessions} × ${rupees(fee)})`, amount: price },
      { label: `Package discount (${tier.discountPct}%)`, amount: -discount },
    ],
    total,
    newFamilyOffer: false,
  };
}
function quoteSession({ psychologistId, childId }) {
  const { name, fee } = psychologist(psychologistId);
  if (childId && db.sessions.some((s) => s.childId === childId)) {
    return { lines: [{ label: `Session · ${name}`, amount: fee }], total: fee, newFamilyOffer: false };
  }
  return {
    lines: [
      { label: `First session · ${name}`, amount: fee },
      { label: 'New family offer', amount: FIRST_SESSION_PRICE - fee },
    ],
    total: FIRST_SESSION_PRICE,
    newFamilyOffer: true,
  };
}

/** What the real backend does when the payment gateway's webhook confirms the money arrived. */
function fulfil(order) {
  order.status = 'paid';
  order.date = todayKey();
  if (order.body.type === 'package') fulfilPackage(order);
  else fulfilSession(order);
}
function fulfilPackage(order) {
  const recommendation = byId(db.recommendations, order.body.recommendationId, 'recommendation');
  const { childId, programId, psychologistId } = recommendation;
  const tier = byId(program(programId).tiers, order.body.tierId, 'package');
  const { sessions, price, discount, total } = packagePrice(tier, psychologist(psychologistId).fee);
  recommendation.status = 'purchased';
  order.childId = childId;
  order.item = `${tier.name} package · ${sessions} sessions`;
  db.packages.push({
    id: newId('pkg'),
    childId,
    programId,
    psychologistId,
    name: `${tier.name} package`,
    childSessions: tier.childSessions,
    parentSessions: tier.parentSessions,
    sessionsDone: 0,
    childSessionsUnscheduled: tier.childSessions,
    price,
    discount,
    paid: total,
    validUntil: addDays(todayKey(), 100),
  });
}
function fulfilSession(order) {
  const { booking, parent } = order.body;
  let child = db.children.find((c) => c.id === booking.child.id);
  if (!child) {
    child = {
      id: newId('chd'),
      parentId: order.userId,
      contact: parent,
      firstName: booking.child.firstName || 'Your child',
      age: booking.child.age,
      school: '',
      programId: booking.programId,
      psychologistId: booking.psychologistId,
      signs: booking.signs,
      duration: booking.duration,
      description: booking.description,
      goals: [],
      notes: [],
    };
    db.children.push(child);
  }
  order.childId = child.id;
  order.item = order.newFamilyOffer ? 'First session · new family offer' : 'Single session';
  db.sessions.push({
    id: newId('ses'),
    childId: child.id,
    psychologistId: booking.psychologistId,
    kind: order.newFamilyOffer ? 'first' : 'child',
    label: order.newFamilyOffer ? 'First session' : 'Child session',
    startsAt: booking.startsAt,
    mode: booking.mode,
    status: 'upcoming',
  });
}

function orderView(order) {
  const view = {
    id: order.id,
    type: order.body.type,
    status: order.status,
    amount: order.amount,
    childName: db.children.find((c) => c.id === order.childId)?.firstName ?? null,
  };
  if (order.body.type === 'package') {
    const recommendation = byId(db.recommendations, order.body.recommendationId, 'recommendation');
    const tier = byId(program(recommendation.programId).tiers, order.body.tierId, 'package');
    return {
      ...view,
      psychologistName: psychologist(recommendation.psychologistId).name,
      packageName: `${tier.name} package`,
      childSessions: tier.childSessions,
      parentSessions: tier.parentSessions,
    };
  }
  const { psychologistId, startsAt, mode } = order.body.booking;
  return { ...view, psychologistName: psychologist(psychologistId).name, startsAt, mode };
}

const routes = {
  'GET /programs': () => programs,
  'GET /psychologists': () => psychologists,
  'GET /psychologists/:id/availability': ({ params, query }) => {
    psychologist(params.id);
    const slots = [];
    for (let date = query.from; date <= query.to; date = addDays(date, 1)) {
      for (const time of schedules[params.id].times) {
        const startsAt = toIsoIST(date, time);
        if (isFree(params.id, startsAt)) slots.push(startsAt);
      }
    }
    return { slots };
  },

  'POST /auth/signup': ({ body }) => {
    const contact = asContact(body.identifier);
    if (db.users.some((u) => sameContact(u, contact))) {
      throw new ApiError(409, 'ACCOUNT_EXISTS', 'You already have an account with these details. Please log in instead.');
    }
    const firstName = body.fullName.split(' ')[0].toUpperCase().replace(/[^A-Z]/g, '');
    const user = {
      id: newId('usr'),
      fullName: body.fullName,
      relationship: '',
      mobile: '',
      email: '',
      ...contact,
      secondParent: null,
      notifications: { sms: true, whatsapp: true, email: true },
      referralCode: `${firstName || 'FAMILY'}99`,
    };
    db.users.push(user);
    for (const child of db.children) {
      if (!child.parentId && sameContact(user, child.contact)) child.parentId = user.id;
    }
    db.currentUserId = user.id;
    return user;
  },
  'POST /auth/login': ({ body }) => {
    const user = db.users.find((u) => sameContact(u, asContact(body.identifier)));
    if (!user) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Those details don’t match an account. Check them and try again.');
    db.currentUserId = user.id;
    return user;
  },
  'POST /auth/logout': () => {
    db.currentUserId = null;
    return null;
  },
  'POST /auth/forgot-password': () => null,
  'POST /auth/reset-password': () => null,

  'GET /me': () => currentUser(),
  'PATCH /me': ({ body }) => Object.assign(currentUser(), body),
  'POST /me/password': () => {
    currentUser();
    return null;
  },
  'PATCH /me/notifications': ({ body }) => Object.assign(currentUser().notifications, body),
  'GET /me/referral': () => {
    const { referralCode: code } = currentUser();
    return { code, url: `https://firstskill.in/r/${code}` };
  },

  'GET /children': () => {
    const user = currentUser();
    return db.children.filter((c) => c.parentId === user.id).map(childSummary);
  },
  'GET /children/:id': ({ params }) => childDetail(ownChild(params.id)),
  'PATCH /children/:id': ({ params, body }) => childDetail(Object.assign(ownChild(params.id), body)),
  'GET /children/:id/overview': ({ params }) => {
    const child = ownChild(params.id);
    const recommendation = openRecommendation(child.id);
    return {
      recommendation: recommendation ? recommendationView(recommendation) : null,
      nextSession: sessionsOf(child.id, 'upcoming')[0] ?? null,
      package: packageOf(child.id),
      todos: todosFor(child),
    };
  },
  'GET /children/:id/sessions': ({ params }) => {
    const { id } = ownChild(params.id);
    return { upcoming: sessionsOf(id, 'upcoming'), completed: sessionsOf(id, 'completed'), package: packageOf(id) };
  },
  'GET /children/:id/progress': ({ params }) => {
    const { goals, notes } = ownChild(params.id);
    return { goals, notes };
  },
  'GET /children/:id/payments': ({ params }) => {
    const child = ownChild(params.id);
    const payments = db.orders
      .filter((o) => o.childId === child.id && o.status === 'paid')
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(({ id, item, date, method, amount }) => ({ orderId: id, item, date, method, amount }));
    return { package: packageOf(child.id), payments };
  },

  'POST /sessions/:id/reschedule': ({ params, body }) => {
    const session = ownSession(params.id);
    if (!sessionView(session).canReschedule) {
      throw new ApiError(409, 'TOO_LATE', 'This session starts in less than 24 hours, so it can’t be moved online. Please call us.');
    }
    assertFree(session.psychologistId, body.startsAt);
    session.startsAt = body.startsAt;
    return sessionView(session);
  },
  'GET /sessions/:id/join': ({ params }) => {
    const session = ownSession(params.id);
    if (new Date(session.startsAt) - Date.now() > HOUR / 2) {
      throw new ApiError(409, 'TOO_EARLY', 'Your video link opens 30 minutes before the session.');
    }
    return { url: 'https://example.com/' };
  },
  'POST /packages/:id/weekly-slot': ({ params, body }) => {
    const pkg = byId(db.packages, params.id, 'package');
    ownChild(pkg.childId);
    assertFree(pkg.psychologistId, body.firstSessionAt);
    const time = timeKey(body.firstSessionAt);
    for (let date = toDateKey(body.firstSessionAt); pkg.childSessionsUnscheduled > 0; date = addDays(date, 7)) {
      const startsAt = toIsoIST(date, time);
      if (!isFree(pkg.psychologistId, startsAt)) continue; // Holiday or already booked: carry on the week after.
      db.sessions.push({
        id: newId('ses'),
        childId: pkg.childId,
        psychologistId: pkg.psychologistId,
        kind: 'child',
        label: 'Child session',
        startsAt,
        mode: 'in_person',
        status: 'upcoming',
      });
      pkg.childSessionsUnscheduled -= 1;
    }
    return { upcoming: sessionsOf(pkg.childId, 'upcoming') };
  },

  'GET /recommendations/:id': ({ params }) => {
    const recommendation = byId(db.recommendations, params.id, 'recommendation');
    ownChild(recommendation.childId);
    if (recommendation.status !== 'open') throw new ApiError(409, 'ALREADY_PURCHASED', 'This package has already been bought.');
    return recommendationView(recommendation);
  },
  'POST /orders/quote': ({ body }) => (body.type === 'package' ? quotePackage(body) : quoteSession(body)),
  'POST /orders': ({ body }) => {
    let quote;
    if (body.type === 'package') {
      quote = quotePackage(body);
    } else {
      const { psychologistId, startsAt, child } = body.booking;
      assertFree(psychologistId, startsAt);
      quote = quoteSession({ psychologistId, childId: child.id });
    }
    const order = {
      id: newId('ord'),
      userId: db.currentUserId,
      status: 'pending',
      amount: quote.total,
      newFamilyOffer: quote.newFamilyOffer,
      method: METHODS[body.paymentMethod],
      date: todayKey(),
      body,
    };
    db.orders.push(order);
    // The real backend returns the payment gateway's hosted page here.
    return { id: order.id, amount: order.amount, paymentUrl: `/checkout/confirmation?order=${order.id}` };
  },
  'GET /orders/:id': ({ params }) => {
    const order = byId(db.orders, params.id, 'order');
    if (order.status === 'pending') fulfil(order);
    return orderView(order);
  },
  'GET /orders/:id/receipt': ({ params }) => {
    const order = byId(db.orders, params.id, 'receipt');
    ownChild(order.childId);
    const text = `SAMPLE RECEIPT - not a real payment\n\nfirst skill\n${order.item}\n${order.date} - ${order.method}\nPaid: Rs. ${order.amount}\n`;
    return new Blob([text], { type: 'text/plain' });
  },
};

const compiled = Object.entries(routes).map(([key, handler]) => {
  const [method, pattern] = key.split(' ');
  return { method, handler, regex: new RegExp(`^${pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)')}$`) };
});

export async function handle(method, path, { body, query } = {}) {
  await new Promise((resolve) => setTimeout(resolve, 200));
  load();
  for (const route of compiled) {
    const match = route.method === method && path.match(route.regex);
    if (match) {
      const result = route.handler({ params: { ...match.groups }, body, query });
      save();
      return result instanceof Blob ? result : structuredClone(result);
    }
  }
  throw new ApiError(404, 'NOT_FOUND', `No sample endpoint for ${method} ${path}`);
}
