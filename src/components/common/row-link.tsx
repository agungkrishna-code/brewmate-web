import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cx } from '@/utils/cx';
import { Icon, type IconName } from './icon';
import s from './row-link.module.css';
import { Text } from './text';

interface RowProps {
  title: string;
  description?: string;
  /** Sits in front of the text; an icon name or a tile of its own. */
  lead: IconName | ReactNode;
  quiet?: boolean;
}

function RowContent({ title, description, lead }: RowProps) {
  return (
    <>
      {typeof lead === 'string' ? <Icon name={lead as IconName} size={20} /> : lead}
      <span className={s.text}>
        <Text as="div" variant="bodyStrong">
          {title}
        </Text>
        {description ? (
          <Text as="div" variant="caption" tone="muted">
            {description}
          </Text>
        ) : null}
      </span>
      <Icon name="chevron-right" />
    </>
  );
}

/** A full-width row that leads to another page. */
export function RowLink({ to, ...row }: RowProps & { to: string }) {
  return (
    <Link to={to} data-haptic="selection" className={cx(s.row, row.quiet && s.quiet)}>
      <RowContent {...row} />
    </Link>
  );
}

/** Row at the end of a page that leads to the matching guide article. */
export function GuideLink({ title, description, to }: { title: string; description: string; to: string }) {
  return <RowLink to={to} title={title} description={description} lead="book-open" quiet />;
}
