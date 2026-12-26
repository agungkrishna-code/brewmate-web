import type { IconName } from '@/components/common/icon';
import type { TranslationDict } from '@/i18n';

export interface NavItem {
  to: string;
  icon: IconName;
  label: (t: TranslationDict) => string;
  /** Start of the addresses that belong to this item. */
  prefixes: string[];
}

/** The tab bar on a phone, the first group of the side navigation elsewhere. */
export const MAIN_NAV: NavItem[] = [
  { to: '/', icon: 'home', label: (t) => t.tabs.home, prefixes: [] },
  { to: '/brew', icon: 'timer', label: (t) => t.tabs.brew, prefixes: ['/brew'] },
  { to: '/recipes', icon: 'book-open', label: (t) => t.tabs.recipes, prefixes: ['/recipes'] },
  { to: '/grinder', icon: 'disc', label: (t) => t.tabs.grinder, prefixes: ['/grinder', '/grinders'] },
  { to: '/journal', icon: 'notebook-pen', label: (t) => t.tabs.journal, prefixes: ['/journal'] },
];

/** Reached from inside pages on a phone. */
export const MORE_NAV: NavItem[] = [
  { to: '/beans', icon: 'coffee', label: (t) => t.beans.title, prefixes: ['/beans'] },
  { to: '/guide', icon: 'compass', label: (t) => t.guide.title, prefixes: ['/guide'] },
  { to: '/settings', icon: 'settings', label: (t) => t.settings.title, prefixes: ['/settings'] },
];

export function isActive(item: NavItem, pathname: string): boolean {
  if (item.to === pathname) return true;
  return item.prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}
