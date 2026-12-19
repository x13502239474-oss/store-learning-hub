---
name: verify
description: Build and verify store-learning-hub as a subpath PWA without real Supabase secrets.
---

# Verify

Run these steps after any non-trivial change and include the actual output in your PR description:

1. Run the deterministic check script:
   ```bash
   bash scripts/check.sh
   ```
2. Start the preview server locally without real Supabase credentials:
   ```bash
   VITE_BASE=/store-learning-hub/ npm run build
   npm run preview
   ```
3. Verify the real rendered app and an error/offline path:
   - Confirm `http://127.0.0.1:4173/store-learning-hub/` returns HTTP 200 and serves the built entry and `manifest.webmanifest`.
   - Confirm the app renders cleanly in offline/local demo mode when `VITE_SUPABASE_URL` is unset (no uncaught errors).
   - Exercise one invalid input or empty-state path in the changed flow.
4. Stop the preview server cleanly and report the exact commands and observed output.
