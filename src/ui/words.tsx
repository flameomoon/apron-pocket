import type { Problem } from '../data/types';

/** One plain sentence for each thing that can go wrong. */
export const words: Record<Problem, string> = {
  'wrong-login': 'That email and password don’t match. Try again, or reset your password.',
  'email-taken': 'This email already has an account. Log in instead.',
  'provider-unfinished': 'Sign-in didn’t finish. Try again, or pick another way in.',
  'link-expired': 'This link has run out. Ask for a new one.',
  'section-exists': 'You already have a section with that name.',
  offline: 'We can’t connect right now. Check your Wi-Fi or cell signal, then try again. Nothing you typed is lost.',
  unknown: 'Something went wrong on our side. Try again in a minute. Nothing you typed is lost.',
};
