# Project audit (2026-12-17)

- **Existing repository:** none. No Uni-Verse code, database, Supabase project or assets existed on this machine; nothing had to be preserved.
- **Supabase:** the connected Supabase account has **no projects**; Docker and the Supabase CLI are not installed, so a local Supabase stack was not possible.
- **GitHub CLI:** not installed. The repo is a local git repository (branch `main`); no remote was created.
- **Toolchain:** Node 24.13, npm 11, git 2.53.
- **Decision:** build a self-contained Next.js 16 app with a local SQLite database (Node's built-in `node:sqlite`, no native packages) so it runs on localhost with zero external setup. Schema is normalized SQL with migrations, so it can be ported to Supabase/Postgres later (see ARCHITECTURE.md).
- **Skill note:** the requested "uilux" skill does not exist in this environment; the closest UI skills were not needed for a greenfield project, so the design system was written directly (purple/lavender, Geist, rounded cards, lucide icons).
