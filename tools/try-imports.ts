/**
 * Tries the website and TikTok readers on real links and prints what each one found.
 * Usage: npm run try-imports -- links.txt     (one link per line)
 */
import { readFileSync } from 'node:fs';
import { amountsIn, isTikTokLink, readTikTok } from '../src/import/tiktok.ts';
import { readRecipePage } from '../src/import/website.ts';

const file = process.argv[2];
if (!file) throw new Error('Give a file with one link per line.');
const links = readFileSync(file, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l.startsWith('http'));

async function tryOne(link: string): Promise<string> {
  try {
    if (isTikTokLink(link)) {
      const post = await readTikTok(link);
      return post ? `tiktok   ${post.creator}: ${post.caption.length} characters, ${amountsIn(post.caption)} amounts` : 'tiktok   not readable';
    }
    const page = await fetch(link, { signal: AbortSignal.timeout(15_000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; RecipeReader/0.1)' } });
    if (!page.ok) return `website  refused (${page.status})`;
    const recipe = readRecipePage(await page.text(), link);
    return recipe
      ? `website  ${recipe.name}: ${recipe.ingredients.length} ingredients, ${recipe.steps.length} steps, ${recipe.totalMinutes ?? 'no'} minutes, serves ${recipe.serves ?? 'not given'}`
      : 'website  no published recipe details';
  } catch (e) { return `failed   ${(e as Error).message}`; }
}

const results = await Promise.all(links.map(tryOne));
links.forEach((link, i) => console.log(`${results[i]}\n         ${link}`));
