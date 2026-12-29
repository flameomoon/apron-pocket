import type { Credit } from '../data/types';
import { creditFrom, isTikTokLink, readTikTok } from './tiktok';

/** Adds https:// when someone types an address without it. Null when it isn't a web address. */
export function webAddress(typed: string): URL | null {
  const text = typed.trim();
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`);
    return /^https?:$/.test(url.protocol) && /\.[a-z\d-]{2,}$/i.test(url.hostname) && !/\s/.test(text) ? url : null;
  } catch { return null; }
}

/** Who to credit for a link, or null when the link doesn't say. */
export async function creditForLink(from: Credit['from'], typed: string): Promise<Credit | null> {
  const url = webAddress(typed);
  if (!url) return null;
  if (from === 'website') return isTikTokLink(url.href) ? null : { from, name: url.hostname.replace(/^www\./, ''), url: url.href };
  // The full link names the creator. Short ones have to be followed first, which a browser may refuse.
  const found = creditFrom(url.href) ?? (await readTikTok(url.href).catch(() => null));
  return found && { from, name: found.creator, url: found.url };
}
