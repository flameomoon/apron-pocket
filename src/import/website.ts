/** What an import found. A missing detail stays null, so the form can point it out. Nothing is ever guessed. */
export type RecipeDraft = {
  name: string | null;
  totalMinutes: number | null;
  prepMinutes: number | null;
  serves: string | null;
  ingredients: string[];
  steps: string[];
  credit: { name: string; url: string };
};

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', frac12: '½', frac14: '¼', frac34: '¾', deg: '°',
  ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', eacute: 'é', egrave: 'è', ntilde: 'ñ',
};

/** Plain text from a value that may hold HTML tags and entities, sometimes encoded twice. */
export function plain(value: string): string {
  const decode = (s: string) => s.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|(\w+));/gi, (all, hex, dec, name) => {
    if (name) return NAMED[name.toLowerCase()] ?? all;
    const code = hex ? parseInt(hex, 16) : Number(dec);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
  });
  return decode(decode(value).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

/** Minutes from a duration like PT1H30M. Zero counts as missing, because sites publish it when they don't know. */
export function minutes(value: Json | undefined): number | null {
  const found = typeof value === 'string' && /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:[\d.]+S)?)?$/i.exec(value.trim());
  if (!found) return null;
  return Number(found[1] ?? 0) * 1440 + Number(found[2] ?? 0) * 60 + Number(found[3] ?? 0) || null;
}

const text = (value: Json | undefined): string | null => {
  if (Array.isArray(value)) return text(value[0]);
  if (typeof value === 'number') return String(value);
  return typeof value === 'string' ? plain(value) || null : null;
};

function findRecipe(node: Json): { [key: string]: Json } | null {
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findRecipe(item);
      if (found) return found;
    }
    return null;
  }
  if (!node || typeof node !== 'object') return null;
  const type = node['@type'];
  if ((Array.isArray(type) ? type : [type]).some((t) => typeof t === 'string' && /(^|\/)Recipe$/.test(t))) return node;
  return findRecipe(node['@graph'] ?? null) ?? findRecipe(node.mainEntity ?? null);
}

function stepsOf(node: Json | undefined): string[] {
  if (typeof node === 'string') {
    return node.split(/<\/(?:p|li)>|<br\s*\/?>|\r?\n/i).map(plain).filter(Boolean);
  }
  if (Array.isArray(node)) return node.flatMap(stepsOf);
  if (!node || typeof node !== 'object') return [];
  if (node.itemListElement) return stepsOf(node.itemListElement);
  const step = text(node.text) ?? text(node.name);
  return step ? [step] : [];
}

/** The recipe a page publishes for search engines, or null when it publishes none. */
export function readRecipePage(html: string, url: string): RecipeDraft | null {
  for (const [, body] of html.matchAll(/<script[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data: Json;
    try {
      // Some sites leave raw line breaks inside the text, which strict JSON refuses.
      data = JSON.parse(body!.replace(/[\u0000-\u001f]+/g, ' ')) as Json;
    } catch { continue; }
    const recipe = findRecipe(data);
    if (!recipe) continue;
    const listed = recipe.recipeIngredient ?? recipe.ingredients;
    const ingredients = (Array.isArray(listed) ? listed : [listed]).map((i) => (typeof i === 'string' ? plain(i) : '')).filter(Boolean);
    return {
      name: text(recipe.name),
      totalMinutes: minutes(recipe.totalTime),
      prepMinutes: minutes(recipe.prepTime),
      serves: text(recipe.recipeYield),
      ingredients,
      steps: stepsOf(recipe.recipeInstructions),
      credit: { name: new URL(url).hostname.replace(/^www\./, ''), url },
    };
  }
  return null;
}
