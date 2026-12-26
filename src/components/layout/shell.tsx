import { useEffect, useLayoutEffect, useRef } from 'react';
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useTranslation } from '@/hooks/use-language';
import { cx } from '@/utils/cx';
import { Icon } from '../common/icon';
import { Text } from '../common/text';
import { isActive, MAIN_NAV, MORE_NAV, type NavItem } from './nav-items';
import s from './shell.module.css';
import { UpdateNotice } from './update-notice';

/** Navigation around every page except the timer. */
export function Shell() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const lastPath = useRef(pathname);
  const isTab = MAIN_NAV.some((item) => item.to === pathname);

  // Without this a screen reader stays on the link that was followed.
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  // Before the paint, so the page never shows without its tab bar.
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute('data-tabs', isTab);
    return () => document.documentElement.removeAttribute('data-tabs');
  }, [isTab]);

  return (
    <>
      <a href="#main" className={s.skip}>
        {t.nav.skip}
      </a>
      <nav aria-label={t.nav.main} className={s.nav}>
        <span className={s.brand}>
          <img src="/favicon.svg" width={32} height={32} alt="" />
          Brewmate
        </span>
        <div className={s.group}>
          <NavLinks items={MAIN_NAV} pathname={pathname} />
        </div>
        <div role="group" aria-label={t.nav.more} className={cx(s.group, s.more)}>
          <Text as="span" variant="caption" tone="faint" aria-hidden className={s.moreTitle}>
            {t.nav.more}
          </Text>
          <NavLinks items={MORE_NAV} pathname={pathname} />
        </div>
      </nav>
      <main id="main" ref={mainRef} tabIndex={-1} className={s.main}>
        <Outlet />
      </main>
      <UpdateNotice />
      <ScrollRestoration />
    </>
  );
}

function NavLinks({ items, pathname }: { items: NavItem[]; pathname: string }) {
  const { t } = useTranslation();
  return items.map((item) => {
    const active = isActive(item, pathname);
    return (
      <Link
        key={item.to}
        to={item.to}
        aria-current={active ? 'page' : undefined}
        data-haptic="selection"
        className={s.item}>
        <span className={s.marker}>
          <Icon name={item.icon} size={21} strokeWidth={active ? 2.1 : 1.8} />
        </span>
        {item.label(t)}
      </Link>
    );
  });
}
