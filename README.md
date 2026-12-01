# Calorie Tracker (v2)

A plain HTML/CSS/JS calorie counter. No build step, no dependencies.

## Deploy on GitHub Pages
1. Create a repo and put all of these files in the root (keep `data/` and `icons/` as folders).
2. Repo → Settings → Pages → Source: "Deploy from a branch" → `main` / `(root)`.
3. Open `https://<you>.github.io/<repo>/` in Safari → Share → **Add to Home Screen**.

## Accounts and the "database"
GitHub Pages is static, so the page can't write back to the repo. Instead:
- Each person creates an account in the app (username + password; salted PBKDF2-SHA256 hash, never the password itself). Accounts and data live in that phone's `localStorage`, separately per account.
- `data/meals.csv` is the **starter** meal list for new accounts.
- `data/meals/<username>.csv` is an optional **per-user** meal list in the repo (public). It is used when that account is created and by Body → *Reload meals from repo*.
- To publish a user's meals: they use Body → *Export meals CSV*, you commit the text as `data/meals/<username>.csv`.
- *Backup everything* / *Restore backup* only touch the logged-in account. Note the Home Screen app and Safari have **separate** storage.
- Language (English / Russian) is switched on the login screen or in the Body tab.

### CSV format
`name,calories,protein,carbs,fats,ingredients,instructions`
- `carbs`, `fats`, `instructions` may be blank.
- `ingredients` is `Name:grams;Name:grams` (e.g. `Chicken breast:200;Rice:250`).
- Calories/protein/carbs/fats are per serving. Quote any field that contains commas or line breaks.

See `UPDATING.md` for how to upgrade from v1, migrate existing data, and roll back.

## Targets and colours
- Maintenance = Mifflin-St Jeor BMR (height, weight, age, sex) × activity.
- Bulk +300 kcal, Cut −500 kcal. Protein: bulk 1.8, maintenance 1.6, cut 2.2 g per kg.
- Finished day: **green** = calories within −200/+200 of goal and protein ≥ goal − 10 g (more protein is never penalised); **yellow** = one of them; **red** = neither.
- Today tab: calories are fine until you pass goal + 200; protein is judged against the share of the day's calories eaten so far (protein goal × kcal eaten ÷ kcal goal, with the 10 g buffer scaled down the same way).
- Each day keeps the targets it was judged with, so changing your weight later doesn't recolour history.
- All tweakable constants are at the top of the targets section in `app.js` (`BUF`, `GOALS`).
