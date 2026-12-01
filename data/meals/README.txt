Per-user meal lists live here, one file per account: <username>.csv  (lowercase, e.g. alex.csv)

Same format as ../meals.csv:
name,calories,protein,carbs,fats,ingredients,instructions

How a file gets here:
  1. The user opens the app -> Body -> "Export meals CSV" and sends you the text (or the downloaded file).
  2. You save it in this folder as <username>.csv and commit it.
  3. The user taps Body -> "Reload meals from repo" to load it (this replaces their meals on that device).

A new account whose file doesn't exist yet starts with the starter meals from ../meals.csv.
These files are public, anyone with the repo address can read them.
