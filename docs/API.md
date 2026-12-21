# first skill: backend API contract

The website already calls every endpoint in sections 1–6. Build them to these shapes and the site works without frontend changes. `src/api/index.js` lists the calls.

## Conventions

- Base path: `/api/v1`. JSON in and out, camelCase keys.
- **Auth:** when someone is logged in, every request carries `Authorization: Bearer <Supabase access token>`. Verify its signature with the project's JWKS (`https://<project-ref>.supabase.co/auth/v1/.well-known/jwks.json`), its expiry, and that `aud` is `authenticated`. Return `401` for a bad token. If the API is on another domain, allow the site's origin and the `Authorization` header in CORS.
- **Money:** whole rupees as integers (`1500`). Most gateways want paise, so convert on the server.
- **Times:** ISO 8601 with offset (`2026-12-23T16:00:00+05:30`). Dates: `YYYY-MM-DD`, in IST. The site matches slots by exact string, so always send this format.
- **Enums:** `mode`: `in_person`, `online`. `paymentMethod`: `upi`, `card`, `netbanking`.
- **Errors:** any 4xx/5xx returns `{ "error": { "code": "SLOT_TAKEN", "message": "Shown to the parent as written" } }`.
- Endpoints that return nothing use `204`.
- "Parent" below means logged in. A parent may only reach their own children, sessions, packages and orders; return `404` for anyone else's.

## 1. Catalogue (Supabase tables, no endpoints)

The website reads these straight from Supabase, and the backend must price and check bookings from the same rows.

- **Programs:** text only, in `src/content/programs.js`.
- **`packages`:** one row per doctor's package for one program. `program` holds the program's name or id from that file. Price = `session_amount` × (`child_sessions` + `parent_sessions`), less `discount_percentage`. Rows with `is_active` false are hidden.
- **`psychologists`:** `name`, `qualification`, `languages`, `bio`, `Price` (per session) and `Availability`. `name` must match `packages.doctor_name`. A doctor who is only in `packages` still appears, with that table's fee and an id made from the name.

`Availability` is JSON with start times by weekday, by date, or both, in IST. A date replaces that weekday's times:

```json
{ "monday": ["16:00", "17:00"], "wednesday": ["16:00"], "2026-12-25": [] }
```

The website can't tell which times are already booked, because visitors can't read other families' bookings. `POST /orders` must check, and answer `409 SLOT_TAKEN`.

Where a response below includes `program.tiers`, each tier is:

```jsonc
{ "id": "…", "name": "Child + parent", "childSessions": 8, "parentSessions": 4, "discountPct": 10 }
```

## 2. Accounts

Signup, login, Google, passwords and sessions are handled by Supabase Auth, straight from the browser. The backend has no login endpoints. Setup is in `docs/SUPABASE.md`.

Parent details are in the Supabase table `public.user_profiles`, whose `id` is the Supabase user id (the token's `sub`). The website reads and edits it directly under row-level security. The backend reads it with its own server-side credentials:

| Column | |
|---|---|
| `id`, `email`, `avatar_url` | Kept in step with the login |
| `full_name`, `relationship`, `mobile` | Edited by the parent. The mobile number isn't verified |
| `second_parent` | `{ "fullName": "…", "relationship": "Father" }` or null |

## 3. Referral (parent)

| Method | Path | Returns |
|---|---|---|
| GET | `/me/referral` | `{ code, url }`. The url is `https://<site>/r/<code>` |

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
| POST | `/orders/quote` | parent, packages only | `{ lines: [{ label, amount }], total, newFamilyOffer }` |
| POST | `/orders` | public for sessions, parent for packages | `{ id, amount, paymentUrl }`. `409 SLOT_TAKEN`, `409 OFFER_ALREADY_USED` |
| GET | `/orders/:id` | anyone with the id | `Order`, polled every 2 seconds after payment |
| GET | `/orders/:id/receipt` | parent | PDF file |
| POST | `/webhooks/payments` | payment gateway | Called by the gateway, not the site |

Quote body: `{ type: "package", recommendationId, tierId }`. In `lines`, a discount is a negative `amount`, and `null` shows the label alone. The website works out single sessions itself: ₹99 for a new child, otherwise the psychologist's fee. `POST /orders` must recalculate it.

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
- **Guest bookings:** never attach a booking to an account just because an email was typed. After payment, create a Supabase invite on the server (`auth.admin.generateLink`, type `invite`) and email `/reset-password?token_hash=<hashed_token>&type=invite`. Otherwise attach a booking only when its email matches the token's confirmed email.
- **Order ids:** make them long and random, because guests can open `GET /orders/:id` without logging in.
- **Self-harm answer:** when `signs` includes `Talks about hurting themselves`, alert a person straight away. The site tells the parent the booking will be prioritised.
- **Consent:** store who agreed, when, and to which policy version. If `relationship` is `Self`, reject ages under 18.
- **Health data about children:** encrypt it, log who reads it and limit it to the assigned psychologist. Get legal advice on the DPDP Act and POCSO reporting duties.
- **Rate limits:** quote and orders. Supabase limits login, signup and password emails.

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
| GET, POST, PATCH | `/staff/psychologists` | Manage profiles, fees and photos |
| GET | `/staff/orders` | List orders |
| POST | `/staff/orders/:id/refund` | Refund an order |

## 9. Background jobs

- Reminders a day and 2 hours before each session
- Video links 30 minutes before online sessions
- Booking confirmations and receipts
- The intake form promised on the confirmation page
- New-note alerts and monthly progress summaries
- Releasing held slots when payment isn't completed
