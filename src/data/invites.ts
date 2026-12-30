import { APP_NAME, LATER } from '../config';
import type { Role } from './types';

/** No 0, 1, I or O, so a code read aloud can't be mistaken. */
export const INVITE_LETTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const INVITE_DAYS = 7;

export const showCode = (code: string) => `${code.slice(0, 5)}-${code.slice(5)}`;

/** Finds the code in what someone typed, or in the whole message if that's what they pasted. */
export function readCode(typed: string) {
  const text = typed.toUpperCase();
  const inMessage = text.match(/\b[2-9A-HJ-NP-Z]{5}-[2-9A-HJ-NP-Z]{5}\b/)?.[0];
  return (inMessage ?? text).replace(/[^0-9A-Z]/g, '');
}

export const inviteText = (kitchen: string, role: Role, code: string) =>
  `${!LATER || role === 'cook' ? `Come cook with me in ${kitchen}` : `Come see what’s cooking in ${kitchen}`} on ${APP_NAME}. In the app, tap “I have an invite” and enter ${showCode(code)}. It works for one person, for ${INVITE_DAYS} days.`;
