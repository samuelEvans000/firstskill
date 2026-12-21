# first skill: backend API contract

The website already calls every endpoint in sections 1–6. Build them to these shapes, set `VITE_USE_MOCK=false`, and the site works without frontend changes. `src/api/index.js` lists the calls and `src/api/mock/server.js` is a working reference for the rules.

## Conventions

- Base path: `/api/v1`. JSON in and out, camelCase keys.
- **Auth:** an httpOnly, Secure, SameSite=Lax session cookie set by the backend. The site never sees a token. Reject cross-origin state-changing requests.
- **Money:** whole rupees as integers (`1500`). Most gateways want paise, so convert on the server.
- **Times:** ISO 8601 with offset (`2026-12-23T16:00:00+05:30`). Dates: `YYYY-MM-DD`, in IST. The site matches slots by exact string, so always send this format.
- **Enums:** `mode`: `in_person`, `online`. `paymentMethod`: `upi`, `card`, `netbanking`.
- **Errors:** any 4xx/5xx returns `{ "error": { "code": "SLOT_TAKEN", "message": "Shown to the parent as written" } }`.
- Endpoints that return nothing use `204`.
- "Parent" below means logged in. A parent may only reach their own children, sessions, packages and orders; return `404` for anyone else's.

## 1. Catalogue (public)

| Method | Path | Returns |
|---|---|---|
| GET | `/programs` | `Program[]` |
| GET | `/psychologists` | `Psychologist[]` |
| GET | `/psychologists/:id/availability?from&to` | `{ slots: string[] }`: open start times, sorted, excluding booked, held and past ones |

```jsonc
// Program
{
  "id": "adhd-attention", "name": "ADHD & attention",
  "summary": "…", "description": "…", "signs": ["…"], "help": "…",
  "tiers": [{ "id": "child-parent", "name": "Child + parent", "childSessions": 8, "parentSessions": 4, "discountPct": 10, "recommended": true }]
}
// Psychologist
{
  "id": "psy-1", "name": "…", "initials": "AB", "photoUrl": "https://… or null",
  "title": "Clinical Psychologist", "credentials": "PhD, …", "rciNumber": "…",
  "tagline": "ADHD & behaviour", "focusAreas": ["ADHD"], "specialisms": ["ADHD & attention"],
  "yearsExperience": "12+", "casesHandled": "800+", "parentsCounselled": "500+", "ageRange": "10–18",
  "bio": "…", "qualifications": ["…"], "languages": ["English"], "modes": ["in_person", "online"],
  "fee": 1500, "availabilityText": "Mon, Wed, Fri · 4–8 pm"
}
```

Program icons and colours are matched by `id` in `src/content/visuals.js`, so keep these ids: `adhd-attention`, `abuse-trauma`, `emotional-neglect`, `anxiety-exam-stress`, `depression-low-mood`, `anger-behaviour`, `screen-gaming`, `self-esteem-identity`.

## 2. Accounts

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/auth/signup` | `{ fullName, identifier, password }` | `User` + cookie. `409 ACCOUNT_EXISTS` |
| POST | `/auth/login` | `{ identifier, password }` | `User` + cookie. `401 INVALID_CREDENTIALS` |
| POST | `/auth/logout` | – | 204 |
| POST | `/auth/forgot-password` | `{ identifier }` | 204 always, so it never reveals who has an account |
| POST | `/auth/reset-password` | `{ token, password }` | 204. The link sent is `/reset-password?token=…` |
| GET | `/auth/google?next=/path` | – | Redirects to Google |
| GET | `/auth/google/callback` | – | Sets the cookie, then redirects to `next` (same-site paths only) |

`identifier` is a mobile number or an email.

```jsonc
// User
{
  "id": "…", "fullName": "Priya Sharma", "relationship": "Mother", "mobile": "+919000000000", "email": "…",
  "secondParent": { "fullName": "…", "relationship": "Father" }, // or null
  "notifications": { "sms": true, "whatsapp": true, "email": false }
}
```

Send `""`, not `null`, for a missing `relationship`, `mobile` or `email`.

## 3. Parent profile (parent)

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/me` | – | `User`, or `401` when logged out. Called on every page load |
| PATCH | `/me` | `{ fullName, relationship, mobile, email, secondParent }` | `User`. Verify a changed mobile or email before using it for login |
| POST | `/me/password` | `{ currentPassword, newPassword }` | 204 |
| PATCH | `/me/notifications` | any of `{ sms, whatsapp, email }` | the updated settings |
| GET | `/me/referral` | – | `{ code, url }`. The url is `https://<site>/r/<code>` |

## 4. Children (parent)

| Method | Path | Returns |
|---|---|---|
| GET | `/children` | `[{ id, firstName, age }]` |
| GET | `/children/:id` | `{ id, firstName, age, school, program: { id, name }, psychologist: PsychologistRef, signs, duration, description }` |
| PATCH | `/children/:id` | Same as above. Body: `{ firstName, age, school, description }` |
| GET | `/children/:id/overview` | `{ recommendation, nextSession, package, todos }`. The first three can be null |
| GET | `/children/:id/sessions` | `{ upcoming: Session[], completed: Session[], package }`: upcoming soonest first, completed latest first |
| GET | `/children/:id/progress` | `{ goals: string[], notes: Note[] }`, latest first |
| GET | `/children/:id/payments` | `{ package, payments: [{ orderId, item, date, method, amount }] }` |

There is no "create child" call: a child is created when their first order is paid.

```jsonc
// PsychologistRef
{ "id": "…", "name": "…", "initials": "AB", "fee": 1500, "availabilityText": "…" }
// Session. canReschedule is false within 24 hours of the start.
{ "id": "…", "kind": "first | child | parent", "label": "Child session 5", "startsAt": "…", "mode": "in_person", "status": "upcoming | completed", "psychologist": PsychologistRef, "canReschedule": true }
// Package
{
  "id": "…", "name": "Child + parent package", "programName": "ADHD & attention", "psychologist": PsychologistRef,
  "childSessions": 8, "parentSessions": 4, "sessionsDone": 5, "childSessionsUnscheduled": 3,
  "price": 18000, "discount": 1800, "paid": 16200, "validUntil": "2027-03-31"
}
// Note: only what the psychologist chose to share with the parent, never private clinical notes
{ "id": "…", "title": "Child session 5", "date": "2026-12-18", "psychologistName": "…", "summary": "…", "tryAtHome": ["…"] }
// Todo
{ "id": "…", "type": "plan | session | note | home_practice", "title": "…", "text": "…" }
// Recommendation
{
  "id": "…", "tierId": "child-parent", "note": "…", "firstSessionDate": "2026-12-19",
  "child": { "id": "…", "firstName": "Meera", "age": 11 },
  "program": { "id": "…", "name": "…", "tiers": [] }, "psychologist": PsychologistRef
}
```

## 5. Sessions and packages (parent)

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/sessions/:id/reschedule` | `{ startsAt }` | `Session`. `409 SLOT_TAKEN`, `409 TOO_LATE` |
| GET | `/sessions/:id/join` | – | `{ url }`. `409 TOO_EARLY` until 30 minutes before |
| POST | `/packages/:id/weekly-slot` | `{ firstSessionAt }` | `{ upcoming: Session[] }`. Books the unscheduled child sessions weekly from that time, skipping holidays and taken weeks |
| GET | `/recommendations/:id` | – | `Recommendation`. `409 ALREADY_PURCHASED` |

## 6. Checkout

| Method | Path | Who | Returns |
|---|---|---|---|
| POST | `/orders/quote` | public for sessions, parent for packages | `{ lines: [{ label, amount }], total, newFamilyOffer }` |
| POST | `/orders` | public for sessions, parent for packages | `{ id, amount, paymentUrl }`. `409 SLOT_TAKEN`, `409 OFFER_ALREADY_USED` |
| GET | `/orders/:id` | anyone with the id | `Order`, polled every 2 seconds after payment |
| GET | `/orders/:id/receipt` | parent | PDF file |
| POST | `/webhooks/payments` | payment gateway | Called by the gateway, not the site |

Quote body: `{ type: "session", psychologistId, childId? }` or `{ type: "package", recommendationId, tierId }`. In `lines`, a discount is a negative `amount`, and `null` shows the label alone. For a first session the full fee must be the first line.

```jsonc
// POST /orders, session
{
  "type": "session",
  "booking": {
    "programId": "adhd-attention", "psychologistId": "psy-1", "startsAt": "…", "mode": "in_person",
    "child": { "id": null, "firstName": "Aarav", "age": 13 }, // id is set for a child already on the account
    "signs": ["Trouble focusing"], "duration": "1–6 months", "description": "…", "seenBefore": false
  },
  "parent": { "fullName": "…", "relationship": "Mother | Father | Legal guardian | Self", "mobile": "…", "email": "…" },
  "paymentMethod": "upi", "consents": { "guardian": true, "policies": true }, "referralCode": "PRIYA99"
}
// POST /orders, package
{ "type": "package", "recommendationId": "…", "tierId": "child-parent", "paymentMethod": "upi", "consents": { "guardian": true, "policies": true } }

// Order
{
  "id": "…", "type": "session | package", "status": "pending | paid | failed", "amount": 99, "childName": "Aarav", "psychologistName": "…",
  "startsAt": "…", "mode": "in_person",                                       // sessions
  "packageName": "Child + parent package", "childSessions": 8, "parentSessions": 4 // packages
}
```

**Payment flow**

1. `POST /orders` works out the price, holds the slot for about 10 minutes and creates a payment with the gateway.
2. The site sends the parent to `paymentUrl`, the gateway's hosted page.
3. The gateway calls `/webhooks/payments`. Verify its signature, handle repeats safely, then mark the order `paid`, confirm the session or activate the package, and send the SMS and email.
4. The gateway returns the parent to `/checkout/confirmation?order=<id>`, which polls `GET /orders/:id`.

## 7. Rules the backend must enforce

- **Price:** always recalculate. Package total = sessions × fee, less `round(price × discountPct / 100)`. Never trust an amount from the browser.
- **₹99 offer:** once per child. Guests must be checked by mobile and email when the order is created.
- **Slots:** use a database constraint so two parents can't book the same one.
- **Guest bookings:** never attach a booking to an account just because an email was typed. Send a set-password link (`/reset-password?token=…`) after payment, or verify the contact first. The sample backend skips this check.
- **Order ids:** make them long and random, because guests can open `GET /orders/:id` without logging in.
- **Self-harm answer:** when `signs` includes `Talks about hurting themselves`, alert a person straight away. The site tells the parent the booking will be prioritised.
- **Consent:** store who agreed, when, and to which policy version. If `relationship` is `Self`, reject ages under 18.
- **Health data about children:** encrypt it, log who reads it and limit it to the assigned psychologist. Get legal advice on the DPDP Act and POCSO reporting duties.
- **Rate limits:** login, signup, forgot-password, quote and orders.

## 8. Staff side (no screens designed yet)

Parents see nothing in their account until staff can enter it, so these are needed too. Shapes are open.

| Method | Path | Purpose |
|---|---|---|
| POST | `/staff/auth/login` | Separate staff login with roles: psychologist, admin |
| GET | `/staff/sessions?from&to` | A psychologist's calendar |
| PATCH | `/staff/sessions/:id` | Mark completed, missed or cancelled |
| POST | `/staff/sessions` | Schedule parent sessions |
| POST | `/staff/sessions/:id/notes` | Share a note and "try at home" list |
| PUT | `/staff/children/:id/goals` | Set goals |
| POST | `/staff/children/:id/recommendations` | Recommend a package |
| PUT | `/staff/psychologists/:id/schedule` | Weekly hours, holidays, time off |
| GET, POST, PATCH | `/staff/psychologists`, `/staff/programs` | Manage profiles, fees, photos and packages |
| GET | `/staff/orders` | List orders |
| POST | `/staff/orders/:id/refund` | Refund an order |

## 9. Background jobs

- Reminders a day and 2 hours before each session, following the parent's notification settings
- Video links 30 minutes before online sessions
- Booking confirmations and receipts
- The intake form promised on the confirmation page
- New-note alerts and monthly progress summaries
- Releasing held slots when payment isn't completed
