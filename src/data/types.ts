export const SECTION_COLORS = ['orange', 'blue', 'peach', 'green', 'deepBlue'] as const;
export type SectionColor = (typeof SECTION_COLORS)[number];
export const STARTER_SECTIONS = ['Baking', 'Chicken', 'Meat', 'Vegetarian', 'Seafood'] as const;

export const PASSWORD_MIN = 8;
export const PERSON_NAME_MAX = 80;
export const KITCHEN_NAME_MAX = 24;
export const SECTION_NAME_MAX = 20;

export type Section = { id: string; name: string; color: SectionColor };

export const MEASURES = ['cup', 'g', 'tbsp', 'tsp', 'whole', 'handful', 'lb', 'oz', 'ml', 'taste'] as const;
export type Measure = (typeof MEASURES)[number];
/** Amounts are kept as typed, so ½ and "2-3" survive. */
export type Ingredient = { name: string; amount: string; measure: Measure };
/** Where a recipe first came from. It can't be changed once the recipe is saved. */
export type Credit = { from: 'tiktok' | 'website'; name: string; url: string };
/** A detail nobody gave stays null or empty, never 0. */
export type RecipeDraft = {
  name: string; total: number | null; prep: number | null; serves: number | null;
  stove: boolean; oven: boolean; pots: string; ovenF: number | null;
  ingredients: Ingredient[]; steps: string[]; credit: Credit | null;
  /** Something an image can show: a picture just picked (data:) or a link to a saved one (https:). */
  photo: string | null;
};
export type Recipe = RecipeDraft & { id: string; sectionIds: string[]; addedAt: string; /** Null until someone cooks it. */ lastMade: string | null };

export type Kitchen = { id: string; name: string; sections: Section[]; recipes: Recipe[] };
export type Person = { id: string; name: string; email: string; /** Like a recipe's photo: a picture just picked, or a link to the saved one. */ photo: string | null; /** They sign in with Apple. */ apple?: boolean };
/** `kitchen` is the one this person cooks in. `visiting` are the friends' kitchens where they are a guest. */
export type Snapshot = { person: Person | null; kitchen: Kitchen | null; visiting: Kitchen[] };

/** A Cook adds and edits. A Guest sees everything and changes nothing. */
export type Role = 'cook' | 'guest';
export type Member = { id: string; name: string; role: Role };
export type Invite = { kitchen: string; from: string; role: Role };

/**
 * Two cooks choosing between two recipes. `mine`, `theirs` and `kept` are 0 or 1, one of the two cards.
 * `theirs` stays null until both have chosen, and `kept` is dinner. `either` means you said you're happy with either.
 */
export type Decision = {
  id: string; startedBy: string; joinedBy: string | null; cards: [string, string];
  mine: number | null; theirs: number | null; kept: number | null; either: boolean; /** "Neither" can still pull two more. */ more: boolean; swapped: boolean;
};

export type Problem = 'wrong-login' | 'email-taken' | 'provider-unfinished' | 'wrong-code' | 'confirm-first' | 'slow-down' | 'bad-email' | 'weak-password' | 'same-password' | 'section-exists' | 'invite-over' | 'already-in' | 'has-kitchen' | 'offline' | 'unknown';
export class AppError extends Error {
  constructor(readonly problem: Problem) { super(problem); }
}

export type Provider = 'apple' | 'google';
/** 'cancelled' means the person closed the sheet themselves, which is not an error. */
export type ProviderResult = 'done' | 'cancelled';

export type CodeFor = 'confirm' | 'reset';

export interface Backend {
  readonly isPreview: boolean;
  load(): Promise<Snapshot>;
  signUp(name: string, email: string, password: string): Promise<'done' | 'confirm-email'>;
  logIn(email: string, password: string): Promise<void>;
  continueWith(provider: Provider): Promise<ProviderResult>;
  /** Emails a new code, to confirm a new account or to reset a password. */
  sendCode(email: string, why: CodeFor): Promise<void>;
  /** The right code signs them in. After a reset they still pick a new password. */
  enterCode(email: string, code: string, why: CodeFor): Promise<void>;
  setPassword(password: string): Promise<void>;
  changeMe(me: Pick<Person, 'name' | 'photo'>): Promise<void>;
  signOut(): Promise<void>;
  /**
   * 'cancelled' means they closed Apple's sheet, so nothing was deleted. 'apple-left' means the account is gone,
   * but the Sign in with Apple connection couldn't be ended for them.
   */
  deleteAccount(): Promise<'done' | 'cancelled' | 'apple-left'>;
  createKitchen(name: string): Promise<void>;
  renameKitchen(kitchenId: string, name: string): Promise<void>;
  addSections(kitchenId: string, sections: { name: string; color: SectionColor }[]): Promise<void>;
  changeSection(sectionId: string, section: { name: string; color: SectionColor }): Promise<void>;
  /** Puts the sections in this order. */
  orderSections(kitchenId: string, sectionIds: string[]): Promise<void>;
  removeSection(sectionId: string): Promise<void>;
  /** Returns the new recipe's id. */
  addRecipe(kitchenId: string, recipe: RecipeDraft): Promise<string>;
  /** Changes everything except the credit. */
  changeRecipe(recipeId: string, recipe: RecipeDraft): Promise<void>;
  setRecipeSections(recipeId: string, sectionIds: string[]): Promise<void>;
  removeRecipe(recipeId: string): Promise<void>;
  /** Records that it was cooked just now, and returns that record's id. */
  cookedIt(recipeId: string): Promise<string>;
  shareCooked(cookedId: string): Promise<void>;
  undoCooked(cookedId: string): Promise<void>;
  /** Takes the other cook out. What they added stays. */
  removeCook(kitchenId: string, personId: string): Promise<void>;
  /** Everyone in a kitchen. Only its cooks can ask. */
  people(kitchenId: string): Promise<Member[]>;
  /** Returns a code that lets one person in within 7 days. */
  makeInvite(kitchenId: string, role: Role): Promise<string>;
  lookAtInvite(code: string): Promise<Invite>;
  /** Returns the id of the kitchen just joined. */
  acceptInvite(code: string): Promise<string>;
  /** Takes a guest out of a kitchen. A guest can also leave with their own id. */
  removeGuest(kitchenId: string, personId: string): Promise<void>;
  /** Puts these recipes in the pocket for two cooks on two phones. */
  startDeciding(kitchenId: string, recipeIds: string[]): Promise<void>;
  /** The one going on in this kitchen, as this person may see it. */
  decision(kitchenId: string): Promise<Decision | null>;
  /** `recipeId` is null for "I'm happy with either". */
  chooseDinner(decisionId: string, recipeId: string | null): Promise<void>;
  pullTwoMore(decisionId: string): Promise<void>;
  stopDeciding(decisionId: string): Promise<void>;
}
