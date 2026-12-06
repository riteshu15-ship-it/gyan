# CHANGELOG: GYAN-26 update (batches 1 to 3)

## Verification (run on this exact code)
| Check | Result |
|---|---|
| Backend `tsc --noEmit` and `npm run build` | pass |
| Backend tests | **236 pass** (107 before) |
| Frontend `tsc -b` and `npm run build` | pass |
| Frontend tests | **153 pass** (28 before) |

**Not verified:** anything visual (no browser was available: dark mode, 360px layout, focus rings), the Android build, a real MongoDB, Render or EmailJS. Treat the manual checklist (`MANUAL_TEST_CHECKLIST.md`) as required before release.

## Delete these three files by hand (a zip cannot delete)
- `frontend/src/pages/InstructionsPage.tsx` (replaced by the Help drawer)
- `frontend/src/pages/MatchHistoryPage.tsx` (replaced by My results)
- `frontend/src/components/auth/AuthHero.tsx` (the blue box on the sign-in page, removed)

Then run `npm install` in `frontend/` (two font packages were added).

## Batch 3 (latest)

### Teachers can create and edit competitions
- Teachers, admins and superAdmins can **create, edit, open registration, close, start, finish, archive and choose questions for** competitions. **A teacher can manage only the competitions they created**; admins and superAdmins manage all of them. Competitions created before this update have no owner, so teachers cannot touch them.
- Teachers get a **Competitions** item in the Quiz Studio menu (`/studio/competitions`). Everything else under `/api/admin` (users, stats, audit log, teachers, donations, CSV export, bulk certificate issue) stays closed to teachers. A teacher can only use questions they can see (their own plus the shared admin bank).
- **New Edit dialog** (the old page could only create). Rules, enforced by the server: in a **Draft** everything can change; once registration opens, the game rules (level, mode, team size, number of questions, seconds per question, tie-break) are **locked** while name, description, dates and rules text stay editable; from **Live** onward only the wording can change. Questions can no longer be swapped while a competition is Live, Completed or Archived.
- **Safety fix:** the old create and edit endpoints copied whatever the request contained straight into the competition (including `status`). Create and edit now accept only a fixed list of fields with validation (dates in order, sensible limits); `status` and the owner can never be set that way.
- The competitions page now uses a new list endpoint (`GET /api/admin/competitions`: all for admins, own for teachers). The old page asked the public list, which hides Drafts, so a newly created Draft was invisible. It is also a card list on phones, has loading, empty and error states, and treats times you type as **India time** whatever your device's time zone is.
- Typed-answer questions are hidden when choosing questions for a live competition.
- New: `Competition.createdBy` (optional, no migration).

### Sign-in page
- The blue promotional box (AuthHero) is gone; the page is just the Sign In / Register form, centred, on every screen size.

### Registration location fields
- **Country** is a searchable list of 243 countries (India first). **State** is a searchable list of India's 28 states and 8 union territories, shown only when the country is India. **City** is a searchable list of that state's cities and towns, with **Other** to type a place that is not listed. Outside India, state/province is optional and the city is typed. Changing the country clears the state and city; changing the state clears the city.
- The city lists are a **curated set of major cities and towns per state** (about 6 to 50 each), not every town in India. Country names come from the browser's own region names. All of this is bundled in the app (no new dependency, works offline in the Android app).
- New reusable `Combobox` (searchable dropdown with keyboard support and screen-reader labels).
- Server unchanged for this: it still accepts any text for city, state and country, so older app versions keep working.

## Bug fixes
- **Render log warning** "Duplicate schema index {code:1}": removed the duplicate in `Subject.ts`.
- **Registration "Validation failed"** (your screenshot): the form accepted phone numbers (spaces, `+91 …`, `91…`, any country) and special characters that the server rejected. Both sides now share one rule: spaces, dashes, `+91`, `91` and a leading `0` are accepted and cleaned, passwords may use any symbol, and the app now shows *which field* failed ("Phone: Enter a valid 10-digit Indian mobile number") instead of the bare headline. Login by phone works for numbers typed any of those ways and for accounts stored with or without `+91`, with no migration.
- The register step's **Complete Registration button ran off a 360px screen**: buttons now stack on phones.
- CORS: the origin of `FRONTEND_URL` is always allowed.
- `user-scalable=no` removed (blocked pinch-zoom).
- Creating a typed-answer question would have been rejected by the old "answers must be option IDs" check; fixed.

## Part A: design (largely done)
- Tokens (light and dark) defined once in `index.css`, mapped in `tailwind.config.ts`; type scale, radii, two shadow levels; Inter and Noto Sans Devanagari bundled locally.
- **Every page and component** was converted from raw palette classes to tokens (about 1,970 usages, 72 files), gradients and blur removed from content, hero panels are flat. `src/noHardcodedColours.test.ts` now fails the build if a palette class, hex/rgb value, gradient or blur returns. `src/theme.test.ts` checks WCAG AA for every text pair in both modes.
- Palette adjustments needed for AA: accent text uses #B45309 (accent #D97706 is 3.19:1 on white), danger text #B91C1C, dark-mode button text is dark ink (white on #818CF8 is 2.98:1), form borders use a stronger `line-strong` token, dark pressed primary #C7D2FE. Dark soft backgrounds were my choice (not in your brief).
- Rebuilt on tokens: Button, Card, Badge, Input, Textarea, Select, Modal, Tabs, Table, Skeleton, EmptyState, Pagination, Avatar, ProgressRing, Stepper, PasswordStrength, CopyButton, new **Switch**, TopBar, BottomNav, AppLayout, AdminLayout.

## Part B: remove or hide (done)
- `FEATURE_DONATIONS` and `FEATURE_TEAMS` (default `false`), `GET /api/config/features`; hidden routes return 404; menus, routes, dashboard widgets hide; no data deleted. Teams off: individual competitions still work; registering a team for a team competition is blocked.
- `/donate` redirect removed (that URL is now a 404). `/instructions` redirects to the new **Help and FAQ drawer** (`/dashboard?help=1`); competition pages show the organiser's rules text.

## Part C
- **C1 done:** one **My results** page (`/my-results`) with Competitions, Quizzes and Practice tabs. `/history` and a bare `/results` redirect to it; `/results?session=…` and `/solo/:id/result` still work (the solo result page links back to My results). Competition results are a card list on phones and a table on desktop.
- **C3 done:** dashboard explains Competitions versus Quizzes in one sentence each.
- **C4:** `/studio/questions` and `/admin/questions` already render the same page and the same backend rules, so filters and permissions are identical (unchanged).
- **C2 not done** (single certificate service/list).

## Part D
- **D1 done (except the items under "Not done"):** per-account login lockout (5 wrong passwords → 15 minutes); leaderboards show first name plus last initial everywhere and "Anonymous player" for anyone who opts out; *Profile > Privacy and data* has the hide switch and **Delete my account and data**; Privacy Policy and Terms pages; Sentry-ready error hook (off unless `SENTRY_DSN` is set and `@sentry/node` is installed); startup env validation (already existed, extended). The audit log already recorded question deletes and role changes.
- **D3 partly done:** typed-answer and fill-in-the-blank questions (case, spacing, punctuation, digit-script and number-format insensitive; Devanagari vowel signs are kept so wrong answers don't pass). Authoring in the question bank, a text box in the quiz player, typed answers in results review. Solo quizzes and practice only; live competitions refuse them. Daily streak, daily goal and badges already existed. Explanations already show after each answer.
- **D4 partly done:** CSV bulk import (max 500 rows, template download, dry run by default, row-by-row errors, duplicates skipped on re-upload); question quality flags on quiz analytics (percent correct per question already existed).
- **D2:** randomised question and option order per student already existed for solo quizzes (live competitions share one order by design). Tie-break (time, then accuracy) is shown in the Help drawer.

## Part E
- `ci.yml` runs type check, tests and build for both apps on every push; the APK workflow now needs a passing `verify` job first. Lint: no ESLint is configured and I did not add one; strict TypeScript is the gate.
- Indexes for attempts, answers, results and notifications already existed and are adequate; I added none.
- README: environment variables, feature flags, deployment, backup and restore, CSV import, privacy.

## New environment variables
| Name | Default |
|---|---|
| `FEATURE_DONATIONS` | `false` |
| `FEATURE_TEAMS` | `false` |
| `SENTRY_DSN` | unset (off) |
| `VITE_PRIVACY_CONTACT_EMAIL` (frontend) | unset |

## Migrations
None destructive. New optional User fields (`failedLoginAttempts`, `lockUntil`, `hideFromLeaderboards`, `deletedAt`) and answer field (`typedAnswer`) all have safe defaults. Question types `text_answer` and `fill_blank` were added to the enum.

## Dependencies added
`@fontsource-variable/inter`, `@fontsource/noto-sans-devanagari` (frontend; local font files). Nothing else.

## Not done (be aware before relying on it)
- **Part A:** Tooltip, Checkbox, Radio, ProgressBar and StatCard were not rebuilt; tables other than My results are not card lists on phones; the dashboard was not restructured into the four sections; quiz-player and certificate layouts were recoloured but not redesigned (no QR/print work); a per-page loading/empty/error audit was not done.
- **Part C:** C2 (unified certificate service).
- Part C item "teachers create competitions" from your latest request is now done (see Batch 3).
- **Part D:** D1 rate limit on OTP (no OTP exists; reset and login are already limited); D2 "Report this question", answer-key re-grading and exam-mode anti-cheat (tab-leave warnings, auto-submit, no certificate); D3 weak-topic report and "Revise my mistakes"; D4 Excel (.xlsx) import (needs a spreadsheet dependency; use CSV UTF-8), class analytics CSV export, weekly teacher email, question review/approval workflow; **all of D5** (live quiz, offline pack); **all of D6** (push notifications, Hindi/Marathi strings; only the font is in).
- Existing places that still show a person's full name: a player's own scorecards, team pages, and teacher/admin tools (by design). Access tokens of a deleted account stay valid until they expire (minutes); the refresh token is removed.
- Privacy Policy and Terms are plain-language drafts, not legal advice.
- `npm audit` backend vulnerabilities untouched.
