# Plan
- `lib/mode.js`: decides demo vs live from env.
- `lib/state.js`: one store shape (active account, history, webhook deliveries) with a file backend; live uses the TOKEN_STORE_PATH folder, demo uses `DEMO_DIR/<visitor id>/`.
- `lib/demo.js`: fictional accounts, seeding, connect/disconnect, cap on stored visitors.
- `middleware.js`: gives each visitor a random `gauth_demo` cookie id.
- Routes: `POST /api/demo/connect|disconnect|reset`; `/connect` page is the simulated account chooser.
- Plain HTML forms posting to route handlers with 303 redirects (works without JS and through the front-door proxy).
