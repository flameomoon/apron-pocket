import { describe, expect, it } from 'vitest';
import { amountsIn, isTikTokLink, readTikTok } from '../src/import/tiktok';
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
  it('keeps the creator and caption, and nothing else', async () => {
    const get = (async () => new Response(JSON.stringify({ title: ' 2 cups flour ', author_name: 'Kay', author_url: 'https://www.tiktok.com/@kay', html: '<x>' }))) as typeof fetch;
    const link = 'https://www.tiktok.com/@kay/video/1';
    expect(await readTikTok(link, get)).toEqual({ creator: 'Kay', creatorUrl: 'https://www.tiktok.com/@kay', caption: '2 cups flour', url: link });
    expect(await readTikTok(link, (async () => new Response('', { status: 404 })) as typeof fetch)).toBeNull();
  });
  it('counts amounts in a caption', () => {
    expect(amountsIn('1 cup rice, 2 tbsp soy, ½ tsp salt and 200g salmon')).toBe(4);
    expect(amountsIn('the best pasta of 2026!!')).toBe(0);
  });
});
