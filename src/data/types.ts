export const SECTION_COLORS = ['orange', 'blue', 'peach', 'green', 'deepBlue'] as const;
export type SectionColor = (typeof SECTION_COLORS)[number];
export const STARTER_SECTIONS = ['Baking', 'Chicken', 'Meat', 'Vegetarian', 'Seafood'] as const;

export const PASSWORD_MIN = 8;
export const KITCHEN_NAME_MAX = 24;
export const SECTION_NAME_MAX = 20;

export type Section = { id: string; name: string; color: SectionColor };
export type Kitchen = { id: string; name: string; sections: Section[] };
export type Person = { id: string; name: string; email: string };
export type Snapshot = { person: Person | null; kitchen: Kitchen | null };

export type Problem = 'wrong-login' | 'email-taken' | 'provider-unfinished' | 'link-expired' | 'section-exists' | 'offline' | 'unknown';
export class AppError extends Error {
  constructor(readonly problem: Problem) { super(problem); }
}

export type Provider = 'apple' | 'google';
/** 'cancelled' means the person closed the sheet themselves, which is not an error. */
export type ProviderResult = 'done' | 'cancelled';

export interface Backend {
  readonly isPreview: boolean;
  load(): Promise<Snapshot>;
  signUp(name: string, email: string, password: string): Promise<'done' | 'confirm-email'>;
  logIn(email: string, password: string): Promise<void>;
  continueWith(provider: Provider): Promise<ProviderResult>;
  sendReset(email: string): Promise<void>;
  /** Turns the code in a reset link into a signed-in session, so a new password can be set. */
  openResetLink(code: string): Promise<void>;
  setPassword(password: string): Promise<void>;
  signOut(): Promise<void>;
  deleteAccount(): Promise<void>;
  createKitchen(name: string): Promise<void>;
  renameKitchen(kitchenId: string, name: string): Promise<void>;
  addSections(kitchenId: string, sections: { name: string; color: SectionColor }[]): Promise<void>;
  removeSection(sectionId: string): Promise<void>;
}
