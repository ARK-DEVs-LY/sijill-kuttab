# سجل الكُتّاب

Read [docs/spec.md](docs/spec.md) first, then [docs/progress.md](docs/progress.md). Work on one milestone only.

## Commands

Needs Node 24 (24.3+), pnpm 12.31.0, JDK 17 and `ANDROID_HOME`. If a git-ignored `.tools/` exists, run `. .tools/env.sh` first.

Run in `trial/` (the milestone 0 app; the real app starts in milestone 1):

```sh
pnpm install --frozen-lockfile
pnpm check          # types
pnpm check-setup    # expo-svelte doctor
pnpm exec expo prebuild --platform android --no-install
cd android && ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
```

## Architecture

- `src/routes/`: screens. No rules, no SQL.
- `src/lib/domain/`: rules in plain TypeScript. Imports nothing from Svelte, Expo, `storage` or `platform`.
- `src/lib/storage/`: the only place with SQL.
- `src/lib/platform/`: the only place for device differences.
- `modules/`: our own native module for the page scanner.
- `src/lib/strings.ts`: every Arabic string the user sees.
- `android/` is generated. Change `app.json` or a config plugin instead.

## Rules

- Never push to `main` and never merge. One branch and one pull request per milestone.
- A pull request is merged only after CI passes and two independent expert reviews approve it.
- Pin exact versions. Do not upgrade inside a milestone. New runtime dependencies need approval.
- Never log or commit names, phone numbers, marks, real databases, backups or signing keys.
- A test that was not run on the tablet is "not tested".
