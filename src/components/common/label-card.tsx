import type { ReactNode } from 'react';
import { labelVars, type LabelTone } from '@/hooks/use-label';
import { cx } from '@/utils/cx';
import s from './label-card.module.css';

interface LabelCardProps {
  label: LabelTone;
  children: ReactNode;
  className?: string;
}

/** Solid block in a recipe's or coffee's label colour. */
export function LabelCard({ label, children, className }: LabelCardProps) {
  return (
    <div className={cx(s.card, className)} style={labelVars(label)}>
      {children}
    </div>
  );
}

/** Small colour tile that identifies a coffee, brew, grinder or article in a list. */
export function LabelTile({ label, children, large }: { label: LabelTone; children: ReactNode; large?: boolean }) {
  return (
    <div className={cx(s.tile, large && s.large)} style={labelVars(label)}>
      {children}
    </div>
  );
}
