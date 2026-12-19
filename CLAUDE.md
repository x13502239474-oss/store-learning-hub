# Project Rules

Run `bash scripts/check.sh` to verify changes. CI runs the exact same script on every PR.

## What you cannot see from the code

- Production is deployed to GitHub Pages at `/store-learning-hub/` using `VITE_BASE=/store-learning-hub/` (note the variable name is `VITE_BASE`, not `VITE_BASE_PATH`). Keep `vite-plugin-pwa` `start_url`, `scope`, `navigateFallback`, and asset paths aligned with `VITE_BASE` so production does not 404.
- Supabase (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) is optional at build and runtime. The app must build and run cleanly in offline/local fallback mode when those variables are unset.
- Never commit real Supabase keys or admin credentials; keep `.env*` untracked.
- Do not modify `scripts/check.sh`, `.claude/hooks/`, `.claude/settings.json`, or `tests/acceptance/` to make a failing check pass; if a check appears wrong, stop and explain why.
- Do not push directly to `main` or merge PRs autonomously, because pushes to `main` automatically publish to `gh-pages`.
