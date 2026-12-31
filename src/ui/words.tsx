import { LATER } from '../config';
import type { Problem } from '../data/types';

/** One plain sentence for each thing that can go wrong. */
export const words: Record<Problem, string> = {
  'wrong-login': 'That email and password don’t match. Try again, or reset your password.',
  'email-taken': 'This email already has an account. Log in instead, or use Continue with Apple if that’s how you started.',
  'provider-unfinished': LATER ? 'Sign-in didn’t finish. Try again, or pick another way in.' : 'Sign-in didn’t finish. Try again.',
  'wrong-code': 'That code doesn’t work. Check it, or ask for a new one.',
  'confirm-first': 'Confirm your email first. We can send you a new code.',
  'slow-down': 'That was a lot of tries in a row. Wait a few minutes, then try again.',
  'bad-email': 'We can’t send to that email address. Check it, or use another one.',
  'weak-password': 'That password is too easy to guess. Try a longer one.',
  'same-password': 'That’s already your password. Pick a new one, or go back and log in.',
  'section-exists': 'You already have a section with that name.',
  'invite-over': 'This invite doesn’t work. Check the code, or ask your friend for a new one. Each invite lets one person in and lasts 7 days.',
  'already-in': 'You’re already in this kitchen.',
  'has-kitchen': `You already have a kitchen of your own, and it’s one each.${LATER ? ' Ask your friend for a guest invite instead.' : ''}`,
  offline: 'We can’t connect right now. Check your Wi-Fi or cell signal, then try again. Nothing you typed is lost.',
  unknown: 'Something went wrong on our side. Try again in a minute. Nothing you typed is lost.',
};
