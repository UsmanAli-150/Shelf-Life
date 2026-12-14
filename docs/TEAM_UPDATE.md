# How to apply this update (read before you copy anything)

This update (Round 3, see `REVIEW_FIXES.md`) fixes five stock and expiry bugs and a checkout deadlock, adds one database migration,
makes all colours come from one palette, renames one owner page and deletes two leftover files.
It also contains everything from Round 2 (client files organised by feature, see `MOVED_FILES.md`).

Because files were moved, renamed and deleted, "copy the zip over the folder" is NOT enough: the old files
would stay next to the new ones. Follow these steps in order. All commands are for PowerShell.

## For the person who applies it (one person only)

1. **Tell the group to push their work first.** Everyone: `git add .`, `git commit`, `git push`. Wait until all have said "done".
2. In your project folder (the one that contains `client` and `server`): `git pull`
3. Make a safety branch: `git checkout -b round3-fixes`
4. **Delete the old client source folder and the leftover icon file** (still in the project folder):
   `Remove-Item -Recurse -Force client\src`
   `Remove-Item -Force client\public\icons.svg -ErrorAction SilentlyContinue`
5. Unzip the new zip. Open the `shelflife-group` folder inside it, select everything (`Ctrl + A`), copy,
   and paste into your project folder. Choose **Replace the files in the destination**.
6. `git add .` and then `git status`. You should see `renamed:`, `modified:`, a few `new file:` lines
   (for example `server/src/infrastructure/db/migrations/1766000000000-BoxExpiry.js`) and `deleted: client/public/icons.svg`.
   There must be **no** `.env` file and **no** `node_modules`.
7. Check everything works (about 3 minutes):
   - `cd server` then `npm test` (expect **117 passed, 16 skipped**)
   - `cd ..\client` then `npm test` (expect **24 passed**), `npm run lint` (no output), `npm run build` (built)
8. Update your own local database (adds the new Mystery Box expiry column; your data is kept):
   `cd ..\server` then `npm run migrate` (it should say `Applied: BoxExpiry1766000000000`)
9. `cd ..`, then `git commit -m "Round 3: stock and expiry fixes, box expiry, one colour palette, cleanup"`
10. Merge and push:
    `git checkout main`, `git merge round3-fixes`, `git push` (this repository) and
    `git push deploy main` (the repository Render and Vercel watch, if you use one).
11. Wait for Render and Vercel to finish (check that the commit ID matches). Render runs `npm run migrate` by itself
    on start, so the live database gets the new column automatically. Then test the live site (below).

## Check the live site

- `/api/ping` says `pong`; `/boxes` shows a "Time left to buy" timer on each box.
- Owner: edit a product, change only the price, save: the stock number must not change.
- Owner: the "View Analytics" button on the Overview has white text.
- If the old demo passwords from before Round 1 still work on the live site, follow
  "What you still have to do" in `REVIEW_FIXES.md` (change them with `npm run demo:passwords`).
- A free Render database expires 30 days after it was created: check its date in the Render dashboard before the demo.

## For everyone else

1. Push your own work **before** the update is applied.
2. Afterwards: `git pull`. You do not need to reinstall anything.
3. If you run the project locally, run `npm run migrate` once in `server` (step 8 above).
4. Open `docs/MOVED_FILES.md` to find your files. The owner "Mystery Boxes" page is now `features/owner/pages/BoxBuilder.jsx`.

## If something goes wrong

Nothing is lost: your old version is still on `main` until step 10. To go back: `git checkout main` and delete the branch
with `git branch -D round3-fixes`. If you already ran `npm run migrate` locally, undo it with
`node src/infrastructure/db/migrate.js --revert` (in `server`).
