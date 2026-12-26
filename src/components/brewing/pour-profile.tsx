import { pourProfile } from '@/services/brewing/timeline';
import type { TimelineStage } from '@/types';
import { cx } from '@/utils/cx';
import { formatDuration, formatWeight } from '@/utils/formatting';
import { Text } from '../common/text';
import s from './profile.module.css';

interface PourProfileProps {
  stages: TimelineStage[];
  height: number;
  className?: string;
}

/**
 * A recipe's shape: how high the scale should read, stage by stage, over time.
 * It takes the label colours around it and is hidden from screen readers, because
 * the numbers are always written out next to it.
 */
export function PourProfile({ stages, height, className }: PourProfileProps) {
  return (
    <div aria-hidden className={cx(s.profile, className)} style={{ height, gap: 2 }}>
      {pourProfile(stages).map((block, index) => (
        <span
          key={index}
          data-kind={block.kind}
          className={s.block}
          style={{ flexGrow: block.width, height: `${block.height * 100}%` }}
        />
      ))}
    </div>
  );
}

interface LiveProfileProps extends PourProfileProps {
  /** Elapsed brew time; leaves the profile solid when omitted. */
  elapsedS?: number;
}

/** Profile that eases to a new shape and fills from the left as the brew runs. */
export function LiveProfile({ stages, height, className, elapsedS }: LiveProfileProps) {
  return (
    <div aria-hidden className={cx(s.profile, className)} style={{ height, gap: 3 }}>
      {pourProfile(stages).map((block, index) => {
        const { startS, endS } = stages[index];
        const share = ((elapsedS ?? endS) - startS) / Math.max(0.001, endS - startS);
        const filled = elapsedS == null ? 1 : Math.min(1, Math.max(0, share));
        return (
          <span
            key={index}
            data-kind={block.kind}
            className={s.live}
            style={{ flexGrow: block.width, height: `${block.height * 100}%` }}>
            <span
              className={cx(s.fill, elapsedS != null && s.timed)}
              style={{ transform: `scaleX(${filled})` }}
            />
          </span>
        );
      })}
    </div>
  );
}

/** Reads a pour profile out: where it starts, the water it ends on, and when. */
export function ProfileAxis({ totalWaterG, durationS }: { totalWaterG: number; durationS: number }) {
  return (
    <div className={s.axis}>
      <Text variant="caption" tone="labelMuted" tabular>
        0:00
      </Text>
      <Text variant="caption" tone="labelMuted" tabular>
        {formatWeight(totalWaterG, true)} · {formatDuration(durationS)}
      </Text>
    </div>
  );
}
