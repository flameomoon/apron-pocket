import { describe, expect, it } from 'vitest';
import { creditFrom, isTikTokLink, readTikTok } from '../src/import/tiktok';
import { minutes, readRecipePage } from '../src/import/website';

const page = (data: unknown) => `<html><script type="application/ld+json">{"@type":"WebSite"}</script><script class="x" type='application/ld+json'>${JSON.stringify(data)}</script></html>`;
const url = 'https://www.example.com/soup';

describe('website', () => {
  it('reads a recipe inside a graph, with sections, tags and entities', () => {
    const recipe = readRecipePage(page({ '@graph': [{ '@type': 'Person' }, {
      '@type': ['Recipe', 'NewsArticle'], name: 'Mac &amp;amp; Cheese', totalTime: 'PT1H30M', prepTime: 'PT0M', recipeYield: ['4', '4 servings'],
      recipeIngredient: ['&frac12; cup <b>milk</b>', '  ', '2 eggs'],
      recipeInstructions: [{ '@type': 'HowToSection', name: 'Sauce', itemListElement: [{ '@type': 'HowToStep', text: 'Stir.' }] }, { '@type': 'HowToStep', text: 'Bake at 350&#176;F.' }],
    }] }), url);
    expect(recipe).toEqual({
      name: 'Mac & Cheese', totalMinutes: 90, prepMinutes: null, serves: '4', ingredients: ['½ cup milk', '2 eggs'],
      steps: ['Stir.', 'Bake at 350°F.'], credit: { name: 'example.com', url },
    });
  });
  it('splits steps written as one block, and leaves missing details empty', () => {
    const recipe = readRecipePage(page([{ '@type': 'http://schema.org/Recipe', recipeInstructions: '<p>Chop.</p><p>Fry.</p>' }]), url);
    expect(recipe).toMatchObject({ name: null, totalMinutes: null, serves: null, ingredients: [], steps: ['Chop.', 'Fry.'] });
  });
  it('survives broken data and pages without a recipe', () => {
    expect(readRecipePage('<script type="application/ld+json">{oops</script>', url)).toBeNull();
    expect(readRecipePage(`<script type="application/ld+json">{"@type":"Recipe","name":"A\nB"}</script>`, url)?.name).toBe('A B');
  });
  it('reads durations', () => {
    expect([minutes('PT45M'), minutes('P1DT2H'), minutes('PT0M'), minutes('45 minutes'), minutes(undefined)]).toEqual([45, 1560, null, null, null]);
  });
});

describe('tiktok', () => {
  it('only accepts TikTok links', () => {
    expect(isTikTokLink('https://vm.tiktok.com/abc/')).toBe(true);
    for (const bad of ['https://tiktok.com.evil.example/x', 'http://www.tiktok.com/x', 'https://eviltiktok.com/x', 'nope']) expect(isTikTokLink(bad)).toBe(false);
  });
  it('takes the creator from a full link and drops tracking', () => {
    expect(creditFrom('https://www.tiktok.com/@kay.cooks/video/123?lang=en&_t=abc')).toEqual({
      creator: '@kay.cooks', creatorUrl: 'https://www.tiktok.com/@kay.cooks', url: 'https://www.tiktok.com/@kay.cooks/video/123',
    });
    expect(creditFrom('https://www.tiktok.com/@kay')).toBeNull();
  });
  it('follows a short link, but never off TikTok', async () => {
    const asked: string[] = [];
    const to = (location: string) => (async (u: string) => { asked.push(u); return new Response(null, { status: 302, headers: { location } }); }) as unknown as typeof fetch;
    expect((await readTikTok('https://vm.tiktok.com/abc/', to('https://www.tiktok.com/@kay/video/1?x=1')))?.creator).toBe('@kay');
    expect(await readTikTok('https://vm.tiktok.com/abc/', to('https://evil.example/@kay/video/1'))).toBeNull();
    expect(asked).toEqual(['https://vm.tiktok.com/abc/', 'https://vm.tiktok.com/abc/']);
  });
});
