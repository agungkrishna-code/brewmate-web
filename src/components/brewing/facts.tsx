import { Text } from '../common/text';
import s from './profile.module.css';

interface Fact {
  label: string;
  value: string;
  unit?: string;
}

/** Key numbers of a recipe or brew, on its label colour. */
export function Facts({ items }: { items: Fact[] }) {
  return (
    <dl className={s.facts}>
      {items.map((item) => (
        <div key={item.label} className={s.fact}>
          <Text as="dt" variant="caption" tone="labelMuted" lines={1}>
            {item.label}
          </Text>
          <Text as="dd" variant="metric" tone="label" className={s.value}>
            {item.value}
            {item.unit ? (
              <Text as="span" variant="caption" tone="labelMuted">
                {item.unit}
              </Text>
            ) : null}
          </Text>
        </div>
      ))}
    </dl>
  );
}
