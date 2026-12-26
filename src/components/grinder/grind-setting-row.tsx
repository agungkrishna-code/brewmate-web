import { useTranslation } from '@/hooks/use-language';
import type { GrinderProfile, GrindSettingDetail } from '@/types';
import { formatDateShort, formatRating } from '@/utils/formatting';
import { formatSetting, settingDetail } from '@/utils/grinder';
import { IconButton } from '../common/button';
import { Icon } from '../common/icon';
import { Text } from '../common/text';
import s from './grinder.module.css';

interface GrindSettingRowProps {
  setting: GrindSettingDetail;
  grinder: GrinderProfile | undefined;
  onDelete: () => void;
  showGrinder?: boolean;
}

export function GrindSettingRow({ setting, grinder, onDelete, showGrinder }: GrindSettingRowProps) {
  const { lang, t } = useTranslation();
  const detail = grinder ? settingDetail(grinder, setting.settingValue, lang) : '';
  const unit: Record<GrinderProfile['settingUnit'], string> = {
    rotations: t.grinder.rotUnitShort,
    clicks: t.grinder.clicksUnitShort,
    dial: t.grinder.dialUnitShort,
  };

  return (
    <div className={s.setting}>
      <div className={s.value}>
        <Text variant="metric">{setting.settingValue}</Text>
        {grinder ? (
          <Text variant="caption" tone="muted">
            {unit[grinder.settingUnit]}
          </Text>
        ) : null}
      </div>

      <div className={s.grow}>
        <Text variant="bodyStrong" lines={1}>
          {setting.beanName ?? t.grinder.noCoffeeAttached}
        </Text>
        <Text variant="caption" tone="muted" tabular lines={2}>
          {showGrinder ? `${setting.grinderName} · ` : ''}
          {grinder
            ? formatSetting(grinder, setting.settingValue, lang)
            : t.grinder.settingFallback(setting.settingValue)}
        </Text>
        {detail ? (
          <Text variant="caption" tone="faint" tabular>
            {detail}
          </Text>
        ) : null}
        {setting.notes ? (
          <Text variant="caption" tone="muted" lines={2}>
            {setting.notes}
          </Text>
        ) : null}
        <div className={s.meta}>
          {setting.recipeName ? (
            <span>
              <Icon name="book-open" size={12} />
              {setting.recipeName}
            </span>
          ) : null}
          {setting.lastRating != null ? (
            <span>
              <Icon name="star" size={12} filled />
              {t.grinder.tastingSuffix(formatRating(setting.lastRating))}
            </span>
          ) : null}
          {setting.lastBrewedAt ? <span>{formatDateShort(setting.lastBrewedAt, lang)}</span> : null}
        </div>
      </div>

      <IconButton icon="trash" label={t.grinder.deleteSettingA11y} variant="plain" onPress={onDelete} />
    </div>
  );
}
