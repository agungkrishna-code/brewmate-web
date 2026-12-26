import s from './stat.module.css';
import { Text } from './text';

/** A few counts on one line, without a box around them. */
export function MetricStrip({ items }: { items: { value: string; label: string }[] }) {
  return (
    <dl className={s.strip}>
      {items.map((item, index) => (
        <div key={index} className={s.cell}>
          <Text as="dt" variant="caption" tone="muted" lines={2}>
            {item.label}
          </Text>
          <Text as="dd" variant="metric">
            {item.value}
          </Text>
        </div>
      ))}
    </dl>
  );
}
