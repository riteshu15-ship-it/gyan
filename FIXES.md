# GYAN-26 backend: fixes (copy these files over your project, same paths)

Not run: dependencies could not be installed here, so `npm test` / `tsc` were NOT run.
Files were syntax-checked only. Run `cd backend && npm run build && npm test` after copying.

## Do first (not code)
1. backend/.env in your zip held REAL secrets (Mongo URI, JWT, Cloudinary, EmailJS private key). Rotate all of them.
2. Set NODE_ENV=production on your host. (Default is now production; local dev .env keeps NODE_ENV=development.)
3. `npm install multer@^2` in backend (multer 1.x has known DoS CVEs). Commit package.json + lock together.

## Security
- Deactivated / deleted / demoted / password-reset users lose access immediately (utils/tokenRevocation.ts, auth middleware, socket).
- An `admin` could deactivate a `superAdmin`: now only superAdmin can change admin accounts. Status body validated.
- game:ready and game answers had no team-membership check: fixed.
- Regex injection/ReDoS in player search and team names: escaped. Player search no longer lists users by partial email.
- Draft competitions were public via ?status=Draft and GET /competitions/:id: now hidden.
- CSV export formula injection (=, +, -, @) fixed; UTF-8 BOM added for Hindi/Marathi names.
- Refresh tokens stored hashed; unique jti (same-second tokens were identical, breaking rotation); JWT algorithm pinned.
- OTP attempt limit was bypassable with parallel requests: now atomic; OTP uses its own HMAC key.
- Login timing no longer reveals unknown emails; forgot-password never errors/delays for real accounts.
- Avatar: real image signature checked (not client MIME); Cloudinary avatar deleted on account deletion.
- Socket errors no longer leak internal messages; Socket CORS now matches REST CORS (was missing the frontend origin / Capacitor).
- Body limit 10mb -> 1mb; malformed JSON / oversized upload now 400/413 (were 500); API responses no-store.
- Rate limits: login counts failures only; general limit per user (300); refresh and public certificate endpoints limited.
- env: JWT secrets must differ; CORS "*" rejected in production.

## Bugs
- Password reset now clears the account lock (message told users to reset, but it didn't help).
- Guardian check runs before the one-time code is burned.
- Live game: stale/rehydrated timers could close the NEXT question; games stuck after restart during the pause/countdown; double start; double finish recording results twice; speed bonus ignored per-question time override; random question pick was not random, could include typed-answer or teachers' private questions; avatar read from a field that doesn't exist (photo).
- Two students with the same full name could not register for the same solo competition; deleting a 2nd solo account in a category failed (unique team name).
- assignQuestions accepted non-existent ids and could leave a competition empty on failure.
- Pagination values (NaN, negative, huge) are now bounded everywhere that was unbounded.

## Known, not changed
- Certificate PDF download is public by design (QR/share) and ids are sequential; now rate-limited. Consider random ids.
- Fallback certificate URL uses /api/v1/... which doesn't exist in this API.
- @types/express is v5 but runtime express is v4.
- Existing sessions stored with plain refresh tokens will need one re-login.
- Revocation is in-memory (fine for the current single-instance setup).
- Response shapes differ ({status:'success'} vs {success:true}); left alone to avoid breaking the frontend.
