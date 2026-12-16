# Mākena Home Assistant — start here

T2's Home Assistant setup for the Mākena (Maui) house, plus the Wall tablet
kiosk add-on. Several Claude sessions may work on this repo at the same time,
in different chats. They can't see each other; this repo is what they share.
T2 is the owner: explain in plain language, keep changes small, and ask before
anything hard to undo.

## Before you start

1. `git pull` on `main`, then read `git log --oneline -15` and the end of
   `docs/maintenance-2026-11.md` to see what other sessions did recently.
2. Work on a branch (`maint/...`). Pull `main` again right before you merge.

## Rules that keep sessions in step

- **Everything installed in HA is also committed.** Package files live in
  `ha-config/` (installed to `/homeassistant/packages/`); custom integrations in
  `ha-config/custom_components/`. Never leave a change that exists only in HA.
- **Log every change** with one dated line in `docs/maintenance-2026-11.md`:
  what changed, the entity ids, and whether it is installed and tested.
- **One feature, one file** (`maui_<feature>.yaml`). Don't fold new work into
  another session's file unless the change belongs there.
- **Wall add-on versions:** pull `main` immediately before bumping
  `ha-addon/config.yaml`, take the next free number, and add a matching entry
  at the top of `ha-addon/CHANGELOG.md`. If a merge conflicts on the version,
  take the higher number plus one.
- **One at a time** for anything that restarts HA, reloads integrations, or
  ships a Wall update. Say in chat before you do it.
- **Merge to `main` and push** when a change is done and tested (CI builds the
  add-on from `main`). Merge `main` back into your branch after.
- Wall app checks before pushing: `pnpm run typecheck` and `pnpm test` in
  `artifacts/ha-yaml`.

## Hard limits (T2's standing instructions)

- Never enter passwords, API keys, alarm codes or the SPAN passphrases; never
  read Wi-Fi passwords. T2 enters credentials himself.
- No third-party code installs without T2's explicit go-ahead.
- Don't create HA users or set passwords.
- When testing the Wall, restore `wall:role` and the viewport afterwards, and
  don't change live settings.
- Don't touch T2's other repos.
- T2 dislikes hassle and scope creep: prefer the simplest fix.
