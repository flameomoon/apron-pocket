import { EMAIL_SIGN_IN, LATER } from '../config';
import type { Problem } from '../data/types';

/** One plain sentence for each thing that can go wrong. */
export const words: Record<Problem, string> = {
  'wrong-login': `That email and password don’t match. Try again${EMAIL_SIGN_IN ? ', or reset your password' : ''}.`,
  'email-taken': 'This email already has an account. Log in instead.',
  'provider-unfinished': LATER ? 'Sign-in didn’t finish. Try again, or pick another way in.' : 'Sign-in didn’t finish. Try again.',
  'link-expired': 'This link has run out. Ask for a new one.',
  'section-exists': 'You already have a section with that name.',
  'invite-over': 'This invite doesn’t work. Check the code, or ask your friend for a new one. Each invite lets one person in and lasts 7 days.',
  'already-in': 'You’re already in this kitchen.',
  'has-kitchen': `You already have a kitchen of your own, and it’s one each.${LATER ? ' Ask your friend for a guest invite instead.' : ''}`,
  offline: 'We can’t connect right now. Check your Wi-Fi or cell signal, then try again. Nothing you typed is lost.',
  unknown: 'Something went wrong on our side. Try again in a minute. Nothing you typed is lost.',
};
