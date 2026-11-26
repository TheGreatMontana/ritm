import type {
  LottieAnimationKey,
  MealBalanceTag,
  MealTriggerTag,
  MealType,
  NavTab,
  RoutineCategory,
} from '../types/domain';

export type Locale = 'ru' | 'uz' | 'en';

export interface Translations {
  app: {
    name: string;
    subtitle: string;
    nonMedicalNotice: string;
    syncCloud: string;
    syncDemo: string;
    signOut: string;
    languageLabel: string;
    languageHint: string;
  };
  nav: Record<NavTab, string>;
  auth: {
    title: string;
    subtitle: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    signInButton: string;
    signUpButton: string;
    switchToSignUp: string;
    switchToSignIn: string;
    signUpSuccess: string;
    demoButton: string;
    demoNote: string;
    envMissingTitle: string;
    envMissingBody: string;
    loading: string;
  };
  categories: Record<RoutineCategory, string>;
  animations: Record<LottieAnimationKey, string>;
  mealTypes: Record<MealType, string>;
  mealTriggers: Record<MealTriggerTag, string>;
  mealBalanceTags: Record<MealBalanceTag, string>;
  satietyLevels: Record<1 | 2 | 3 | 4 | 5, string>;
  skinLevels: Record<1 | 2 | 3 | 4 | 5, string>;
  common: {
    save: string;
    saved: string;
    cancel: string;
    delete: string;
    edit: string;
    add: string;
    close: string;
    minShort: string;
    secShort: string;
    hoursShort: string;
    kgShort: string;
    today: string;
    empty: string;
    loading: string;
  };
}
