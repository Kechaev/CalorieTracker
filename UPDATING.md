# Updating to v2 (and rolling back)

v2 adds accounts, English/Russian, and per-user meal files. It is a **drop-in update**: same repo, same address.

## Files
Upload / replace these (everything else stays as it is):

| File | Status |
|---|---|
| `index.html`, `style.css`, `app.js` | replaced |
| `i18n.js`, `auth.js` | **new** |
| `data/meals/README.txt` | **new** (creates the `data/meals/` folder for per-user CSVs) |
| `README.md`, `UPDATING.md` | updated / new (optional) |
| `manifest.json`, `icons/*`, `data/meals.csv` | unchanged |

## Safe update, step by step
1. **Bookmark the working version.** On GitHub: *Releases → Create a new release*, tag `v1`, publish. (Takes 20 s, and gives you a permanent snapshot to go back to.)
2. **Back up the phone data** (the person who already used the app): open the app → Body → *Backup everything* → Copy, and paste it into Notes. This is the safety net for step 5.
3. **Upload through a Pull Request** so it can be undone with one click:
   *Add file → Upload files* → drag in the files above → at the bottom choose **"Create a new branch"** (name it `v2`) → *Propose changes* → *Create pull request* → **Merge pull request**.
4. Wait about a minute for Pages to rebuild. Open the site; the Body tab (after login) shows `Version 2.0.0`.
5. **Migrate the existing user** (see below).

## If something is broken: roll back
- Open the merged pull request (repo → *Pull requests → Closed → "v2"*) and click **Revert**. GitHub makes a new PR that undoes it; merge that. The site returns to v1 within a minute.
- Or from a terminal: `git revert -m 1 <merge-commit>` then `git push`.
- Or set Settings → Pages → Branch to a branch/tag holding the old files.

Phone data is safe either way: v2 **never changes or deletes** the v1 data on the phone (`calorie-tracker.v1`). It copies it into the new account. If you roll back, v1 opens with exactly what it had before the upgrade. (Anything logged inside v2 accounts is not visible to v1.)

## Migrating the user who has used the app already
Their data is on their phone, in the same place v2 reads from, so it moves over by itself:
1. Open the app **from the same Home Screen icon** after the update. You will see *Create account*.
2. Pick a username and password. Leave **"Import the data already saved on this device"** ticked.
3. Done: their meals, today's log and Body settings are in the new account. The checkbox disappears after the first account claims the data, so it can't be taken twice.

If the checkbox doesn't appear (cleared browser data, new phone, app re-added): create the account, then Body → *Restore backup* → paste the backup text from step 2 above. The backup format didn't change between v1 and v2.

## Giving a user their own meals in the repo
1. User: Body → *Export meals CSV* → send you the text.
2. You: save it as `data/meals/<username>.csv` (lowercase) and commit.
3. User: Body → *Reload meals from repo*.

Accounts without a file start with the starter list in `data/meals.csv`.

## About the login (read once)
There is no server, so accounts live in each phone's storage. Passwords are never stored: only a salted PBKDF2-SHA256 hash (random 16-byte salt, 600,000 rounds). This keeps people on a shared phone out of each other's accounts. It is not protection against someone with full access to the device, and there is no password recovery (the login screen offers "remove account from this device", then restore from a backup). Meal CSVs in the repo are public.

## Next updates
Edit files, bump the version in `app.js` (`VERSION`) and the `?v=` numbers in `index.html`, upload via a branch + PR as above.
