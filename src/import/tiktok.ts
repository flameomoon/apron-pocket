export type TikTokPost = { creator: string; creatorUrl: string | null; caption: string; url: string };

/** True for TikTok video links, including the short ones its Share button makes. */
export function isTikTokLink(link: string): boolean {
  try {
    const { protocol, hostname } = new URL(link);
    return protocol === 'https:' && /^(?:(?:www|m|vm|vt)\.)?tiktok\.com$/.test(hostname);
  } catch { return false; }
}

/** The creator and caption, from the service TikTok offers for showing its posts. The video itself is never fetched. */
export async function readTikTok(link: string, get: typeof fetch = fetch): Promise<TikTokPost | null> {
  if (!isTikTokLink(link)) return null;
  const reply = await get(`https://www.tiktok.com/oembed?url=${encodeURIComponent(link)}`);
  if (!reply.ok) return null;
  const post = (await reply.json()) as { title?: unknown; author_name?: unknown; author_url?: unknown };
  if (typeof post.author_name !== 'string' || !post.author_name) return null;
  return {
    creator: post.author_name,
    creatorUrl: typeof post.author_url === 'string' ? post.author_url : null,
    caption: typeof post.title === 'string' ? post.title.trim() : '',
    url: link,
  };
}

const AMOUNT = /(?:\d|[¼½¾⅓⅔⅛])\s*(?:[-–/]\s*\d+\s*)?(?:cups?|c\.|tbsps?|tablespoons?|tsps?|teaspoons?|grams?|g|kg|ml|oz|ounces?|lbs?|pounds?|cloves?|cans?|sticks?)\b/gi;

/** How many measured amounts a caption holds. Used only to report how often captions contain a recipe. */
export const amountsIn = (caption: string) => caption.match(AMOUNT)?.length ?? 0;
