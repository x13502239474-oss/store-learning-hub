# Review instructions

Failure in this repo means broken GitHub Pages subpath PWA hosting (`/store-learning-hub/` assets, `manifest.webmanifest`, or `sw.js` failing), crashes when Supabase env vars are absent, broken admin upload/local storage compatibility, or weakened verification checks. Those are always Important.

- Every claim about behavior must cite a file and line number as evidence.
- If a bug is part of a repeated pattern, call out the pattern so every instance gets fixed.
- When `vite.config.ts`, Supabase client code, or storage helpers change, verify both subpath (`VITE_BASE=/store-learning-hub/`) and missing-env fallback behavior.
- Skip `package-lock.json`, generated icons/media, and anything `scripts/check.sh` already checks.
- Style and naming suggestions are a Nit. Report at most 5 Nits per review.
