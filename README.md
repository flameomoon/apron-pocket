# RecipiTab

One shared kitchen of recipes for the people you cook with. The name is a trial and is set in `src/config.ts` and `app.json`.

## Try it

You need [Node](https://nodejs.org) 22.13 or newer.

```bash
npm install
npm run web
```

With no server connected, the app runs in preview mode. Everything stays on your device, and passwords aren't stored or checked. To connect a server, copy `.env.example` to `.env.local` and fill it in. Never commit that file, because this repository is public.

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
| `supabase/` | The database, its privacy rules, and the tests for them |
