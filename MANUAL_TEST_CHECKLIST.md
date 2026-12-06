# Manual test checklist

Do each item in **light and dark mode**, at **360px (phone), 768px (tablet) and 1280px (desktop)**, and once using **only the keyboard** (Tab, Shift+Tab, Enter, Space, Esc). A visible focus ring must always show.

## Every role (student, teacher, admin, superAdmin)
- [ ] Sign in with email, and with a phone typed as `98765 43210` and as `+91 98765 43210`.
- [ ] Top bar (desktop) or bottom bar (phone) shows only features that are on.
- [ ] Theme toggle works; nothing unreadable in either mode; no sideways scrolling.
- [ ] Help icon opens the drawer; Esc closes it and focus returns to the button.
- [ ] Teacher/admin: Studio or Admin layout opens; mobile menu button announces open/closed.

## Registration (the reported bug)
- [ ] Register with phone `+91 98765 43210` and password `Pass.word1`: succeeds.
- [ ] Register with phone `12345`: step 1 blocks it with "Enter a valid 10-digit Indian mobile number".
- [ ] A server-side rejection shows the field name and reason, not "Validation failed".
- [ ] At 360px both buttons on step 3 are fully visible and stacked.
- [ ] Under-18 date of birth asks for guardian details and consent.

## Feature flags
- [ ] Default (both off): no Teams or Support in menus, dashboard or bottom bar; `/teams` and `/support` go to the dashboard; `/instructions` opens the Help drawer; `/donate` is a 404; `GET /api/config/features` returns both false.
- [ ] Set `FEATURE_TEAMS=true` and `FEATURE_DONATIONS=true`, restart: items return; a team competition can be registered.
- [ ] With teams off, an individual competition still registers and plays.

## My results
- [ ] `/my-results` shows three tabs; `?tab=quizzes` and `?tab=practice` open the right one.
- [ ] `/history` and `/results` redirect; `/results?session=<id>` still opens a scorecard.
- [ ] Competition results are cards on phones and a table on desktop; empty and error states look right.
- [ ] Solo result page has "Back to My results".

## Privacy and safety
- [ ] Competition and quiz leaderboards show "Aarav S." never a surname; solo entries read "Aarav S. (Solo)".
- [ ] Profile > Privacy and data: hide switch turns your leaderboard name into "Anonymous player" with no photo; turning it off restores it.
- [ ] Delete my account: wrong password is refused; correct password signs you out; the old login no longer works; the scorecards of other players are unchanged. Admin accounts have no delete button.
- [ ] Five wrong passwords lock the account for about 15 minutes with a clear message.
- [ ] `/privacy` and `/terms` open without signing in; links appear on the sign-in page, footer and profile.

## Questions
- [ ] Add a "Typed answer" question with two accepted answers; add a "Fill in the blank" question without `____` (blocked) and with it.
- [ ] Play it in a quiz: type the answer in different case/spacing/digits (e.g. Devanagari `२५` for `25`); Enter submits; a wrong answer shows the accepted answers.
- [ ] A typed question cannot be assigned to a live competition.
- [ ] Question Bank > Import CSV: download template; check it; upload a file with one bad row (row number and reason shown); import; upload again (nothing added).
- [ ] Quiz results show "Check the answer key" or "Very hard" flags once a question has 10+ answers.

## Accessibility
- [ ] Zoom to 200%: nothing is cut off. Reduced-motion OS setting: modals and skeletons do not animate.
- [ ] Every dialog has a title and a Close button of at least 44px; the footer buttons stay visible while the body scrolls.

## CI and release
- [ ] Push a branch: `CI` runs type check, tests and build for both apps.
- [ ] On Render: no "Duplicate schema index" warning; the web app can call the API (set `FRONTEND_URL`).

## Teachers and competitions (batch 3)
- [ ] Sign in as a teacher: **Competitions** appears in the Studio menu and opens `/studio/competitions`.
- [ ] Create a competition as a teacher: it appears as a Draft in the list straight away (also at 360px as a card).
- [ ] Edit it in Draft: change the number of questions and the dates; save; values stick.
- [ ] Add questions (typed-answer questions are not offered); open registration; try editing again: game rules are greyed out with a hint, name and dates still editable.
- [ ] Move it through Registration Closed, Live and Finish; after Live, only name, description and rules text can be edited, and the Questions button is gone.
- [ ] Times: type a start time of 6:30 pm; a student in the competitions list sees 6:30 pm India time.
- [ ] A second teacher cannot see or edit the first teacher's competition. An admin sees and can edit both.
- [ ] A teacher gets nothing at `/admin` (redirected), and `GET /api/admin/users` returns 403 for a teacher.
- [ ] A player who types `/studio/competitions` is sent away.

## Sign-in and registration pages (batch 3)
- [ ] `/auth` shows only the Sign In / Register card, centred, at 360px, tablet and desktop, in light and dark mode.
- [ ] Register step 2: pick India, then a state (the city box is disabled until you do), then a city. Search by typing part of a name; arrow keys + Enter work; Esc closes the list.
- [ ] Changing the state clears the city; changing the country clears both.
- [ ] Choose "Other (type it)" and type a town not in the list; registration continues.
- [ ] Pick Nepal (or any other country): the state box becomes optional text and the city is typed.
- [ ] Leaving the state empty for India shows "Choose your state" and blocks Continue.
- [ ] With a screen reader or keyboard only, each box announces its label and the highlighted option.
