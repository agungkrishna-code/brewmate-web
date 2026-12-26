import { localizeStepLabel } from '@/constants/defaults';
import { labelVars, type LabelTone } from '@/hooks/use-label';
import { useTranslation } from '@/hooks/use-language';
import { stageCue } from '@/services/brewing/timeline';
import type { TimelineStage } from '@/types';
import { formatDuration, formatTemperature, formatWeight } from '@/utils/formatting';
import { Text } from '../common/text';
import s from './stages.module.css';

interface StageListProps {
  stages: TimelineStage[];
  label: LabelTone;
  /** The brew's own temperature; stages that differ from it say so. */
  waterTempC: number;
}

/** Pour schedule: when each stage starts and what the scale should read after it. */
export function StageList({ stages, label, waterTempC }: StageListProps) {
  const { lang, t } = useTranslation();

  const detail = (stage: TimelineStage, index: number) => {
    const cue = stageCue(stages, index, waterTempC);
    return [
      t.stageList.added(
        stage.addedWaterG > 0 ? formatWeight(stage.addedWaterG, true) : null,
        formatDuration(stage.durationS)
      ),
      cue.valve && (cue.valve === 'open' ? t.stageList.valveOpen : t.stageList.valveClosed),
      cue.waterTempC != null && formatTemperature(cue.waterTempC),
    ]
      .filter(Boolean)
      .join(' · ');
  };

  return (
    <ol className={s.list} style={labelVars(label)}>
      {stages.map((stage, index) => (
        <li key={stage.stepOrder} className={s.row}>
          <Text variant="metricSmall" tone="label" className={s.time}>
            {formatDuration(stage.startS)}
          </Text>
          <div className={s.grow}>
            <Text variant="bodyStrong">{localizeStepLabel(stage.label, stage.kind, lang)}</Text>
            <Text variant="caption" tone="muted" tabular>
              {detail(stage, index)}
            </Text>
          </div>
          <Text variant="metric" className={s.target}>
            {formatWeight(stage.targetWaterG, true)}
          </Text>
        </li>
      ))}
    </ol>
  );
}
