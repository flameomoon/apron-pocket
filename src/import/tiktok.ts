export type TikTokCredit = { creator: string; creatorUrl: string; url: string };

/** True for TikTok links, including the short ones its Share button makes. */
export function isTikTokLink(link: string): boolean {
  try {
    const { protocol, hostname } = new URL(link);
    return protocol === 'https:' && /^(?:(?:www|m|vm|vt)\.)?tiktok\.com$/.test(hostname);
  } catch { return false; }
}

/** The creator named in a full TikTok link, such as tiktok.com/@name/video/123. */
export function creditFrom(link: string): TikTokCredit | null {
  if (!isTikTokLink(link)) return null;
  const { pathname } = new URL(link);
  const handle = /^\/(@[\w.]+)\/(?:video|photo)\/\d+/.exec(pathname)?.[1];
  return handle ? { creator: handle, creatorUrl: `https://www.tiktok.com/${handle}`, url: `https://www.tiktok.com${pathname}` } : null;
}

/**
 * The creator to credit, following short links to the full one. The page and video are never read.
 * TikTok's embed service stopped giving captions (checked Dec 28, 2026), so the recipe has to come from the person:
 * a screenshot of the caption, or its text pasted in.
 */
export async function readTikTok(link: string, get: typeof fetch = fetch): Promise<TikTokCredit | null> {
  let at = link;
  for (let hop = 0; hop < 4 && isTikTokLink(at); hop++) {
    const credit = creditFrom(at);
    if (credit) return credit;
    const next = (await get(at, { redirect: 'manual' })).headers.get('location');
    if (!next) return null;
    at = new URL(next, at).href;
  }
  return null;
}
