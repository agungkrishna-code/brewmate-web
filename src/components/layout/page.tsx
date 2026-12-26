import { useEffect, type ReactNode } from 'react';
import { useBack } from '@/hooks/use-back';
import { labelVars, type LabelTone } from '@/hooks/use-label';
import { useTranslation } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';
import { cx } from '@/utils/cx';
import { IconButton } from '../common/button';
import { Text } from '../common/text';
import s from './page.module.css';

const narrow = matchMedia('(max-width: 767px)');

/** Colours the browser's own bar like the top of the page. */
export function useThemeColor(label?: LabelTone): void {
  const { bg } = useTheme();
  const onPhone = label?.bg ?? bg;
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    const update = () => meta?.setAttribute('content', narrow.matches ? onPhone : bg);
    update();
    narrow.addEventListener('change', update);
    return () => narrow.removeEventListener('change', update);
  }, [bg, onPhone]);
}

interface PageProps {
  /** Shown in the browser tab. */
  title: string;
  /** How wide the content may get: lists and split pages, forms, or running text. */
  width?: 'wide' | 'form' | 'read';
  /** Set when the page starts with a `LabelHeader`. */
  label?: LabelTone;
  children: ReactNode;
}

export function Page({ title, width = 'wide', label, children }: PageProps) {
  useThemeColor(label);
  return (
    <div className={cx(s.page, s[width])}>
      <title>{title === 'Brewmate' ? title : `${title} · Brewmate`}</title>
      {children}
    </div>
  );
}

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  /** Where "back" leads when there is no history. Leave out on the main pages. */
  back?: string;
  /** The page is in the side navigation, so only phones need the back button. */
  inSideNav?: boolean;
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, back, inSideNav, actions }: PageHeaderProps) {
  return (
    <header className={cx(s.header, inSideNav && s.inSideNav)}>
      {back ? (
        <div className={s.nav}>
          <BackButton fallback={back} />
          <div className={s.actions}>{actions}</div>
        </div>
      ) : null}
      <div className={s.titleRow}>
        <div className={s.titles}>
          <Text as="h1" variant="display">
            {title}
          </Text>
          {subtitle ? (
            <Text variant="small" tone="muted" tabular className={s.subtitle}>
              {subtitle}
            </Text>
          ) : null}
        </div>
        {back ? null : <div className={s.actions}>{actions}</div>}
      </div>
    </header>
  );
}

interface LabelHeaderProps {
  label: LabelTone;
  back: string;
  actions?: ReactNode;
  children: ReactNode;
}

/** Page top in a recipe's or coffee's colour. Pair with `Page label`. */
export function LabelHeader({ label, back, actions, children }: LabelHeaderProps) {
  return (
    <header className={s.labelHeader} style={labelVars(label)}>
      <div className={s.nav}>
        <BackButton fallback={back} onLabel />
        <div className={s.actions}>{actions}</div>
      </div>
      {children}
    </header>
  );
}

function BackButton({ fallback, onLabel }: { fallback: string; onLabel?: boolean }) {
  const { t } = useTranslation();
  const back = useBack(fallback);
  return (
    <IconButton
      icon="chevron-left"
      label={t.common.back}
      variant={onLabel ? 'label' : 'surface'}
      onPress={back}
      haptic="selection"
    />
  );
}

/** The page's main action: fixed at the bottom on small screens, in the column on wide ones. */
export function ActionBar({ children }: { children: ReactNode }) {
  return <div className={s.bar}>{children}</div>;
}

interface SplitProps {
  aside: ReactNode;
  /** Side of the aside on wide screens. On small ones it always comes first. */
  side: 'start' | 'end';
  children: ReactNode;
}

/** Two columns on wide screens, one below the other otherwise. */
export function Split({ aside, side, children }: SplitProps) {
  const main = <div className={s.main}>{children}</div>;
  if (side === 'start') {
    return (
      <div className={cx(s.split, s.asideFirst)}>
        <div className={s.aside}>{aside}</div>
        {main}
      </div>
    );
  }
  return (
    <div className={cx(s.split, s.asideLast)}>
      {main}
      <div className={cx(s.aside, s.asideEnd)}>{aside}</div>
    </div>
  );
}
