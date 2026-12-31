# Apron Pocket

One shared kitchen of recipes for the people you cook with. The name is set in `src/config.ts` and `app.json`.

## Try it

You need [Node](https://nodejs.org) 22.13 or newer.

```bash
npm install
npm run web
```

With no server connected, the app runs in preview mode. Everything stays on your device, and passwords aren't stored or checked. To connect a server, copy `.env.example` to `.env.local` and fill it in. Never commit that file, because this repository is public. A release build for iPhone stops with an error until both values are filled in, so a preview version can't reach the App Store.

Version 1 leaves out what isn't finished yet, such as the Kitchens tab and reading recipes from photos. `tools/leave-out-later.js` takes that code out of each build. To see all of it, set `EXPO_PUBLIC_SHOW_LATER=1` in `.env.local` and restart with `npx expo start --clear`.

## Run it in Xcode's simulator

You need a Mac with Xcode and an iOS simulator installed, and [CocoaPods](https://cocoapods.org). If you use nvm, run `nvm use` first.

```bash
npm install
npm run xcode
```

This makes the Xcode project in `ios/` and opens it. Pick an iPhone simulator at the top and press Run (▶). The first build takes several minutes. The app gets its code from Metro, so keep the Terminal window that Xcode opens running. If the app can't load, run `npx expo start --localhost`. No Apple developer account is needed for a simulator.

`npm run ios` does the same without opening Xcode. The `ios/` folder is generated, so change `app.json` instead of editing it, and run `npm run xcode` again after adding a package or changing `app.json`. The simulator has no camera.

## Check it

```bash
npm run typecheck
npm test
TEST_DATABASE_URL=postgres://... npm run test:db   # an empty database that can be thrown away
npm run try-imports -- links.txt                   # one recipe or TikTok link per line
```

## Where things are

| Folder | What it holds |
| --- | --- |
| `app/` | One file for each screen |
| `src/ui/` | Shared pieces such as buttons, text boxes, folder tabs and the logo |
| `src/data/` | Accounts, kitchens, sections and recipes, with a preview version and a Supabase version |
| `src/import/` | Readers for recipe websites and TikTok credit, plus the pretend recipe used until imports are connected |
| `supabase/functions/` | Code that runs on Supabase, such as ending the Sign in with Apple connection. Its keys live in Supabase's secrets, never here |
| `supabase/emails/` | The two emails with a code, for confirming an account and resetting a password. They're pasted into Supabase by hand |
| `supabase/` | The database, its privacy rules, and the tests for them |
