import { Link } from 'react-router';
import { labelColorForId } from '@/constants/label-colors';
import { useTranslation } from '@/hooks/use-language';
import type { GrinderProfile, GrindSettingDetail } from '@/types';
import {
  formatSetting,
  grinderSpecs,
  preferredRangeLabel,
  referenceRangeLabel,
  settingDetail,
} from '@/utils/grinder';
import { Icon } from '../common/icon';
import { LabelTile } from '../common/label-card';
import { Badge } from '../common/section';
import { Text } from '../common/text';
import s from './grinder.module.css';

interface GrinderCardProps {
  grinder: GrinderProfile;
  lastSetting: GrindSettingDetail | null;
}

export function GrinderCard({ grinder, lastSetting }: GrinderCardProps) {
  const { lang, t } = useTranslation();
  const reference = referenceRangeLabel(grinder, lang);
  const preferred = preferredRangeLabel(grinder, lang);
  const specs = grinderSpecs(grinder, lang);
  const lastDetail = lastSetting ? settingDetail(grinder, lastSetting.settingValue, lang) : '';

  return (
    <Link to={`/grinders/${grinder.id}`} data-haptic="selection" className={s.card}>
      <div className={s.head}>
        <LabelTile label={labelColorForId(grinder.id)}>
          <Icon name="disc" size={24} />
        </LabelTile>
        <div className={s.grow}>
          <Text as="h2" variant="h2">
            {grinder.name}
          </Text>
          <Text variant="caption" tone="muted">
            {grinder.brand}
          </Text>
        </div>
        <Icon name="chevron-right" />
      </div>

      {specs ? (
        <Text variant="caption" tone="muted" tabular>
          {specs}
        </Text>
      ) : null}

      <dl className={s.ranges}>
        {reference ? (
          <div className={s.range}>
            <Text as="dt" variant="caption" tone="muted">
              {t.grinder.publishedRefLabel}
            </Text>
            <Text as="dd" variant="caption" tabular>
              {reference}
            </Text>
          </div>
        ) : null}
        <div className={s.range}>
          <Text as="dt" variant="caption" tone="muted">
            {t.grinder.workingRangeLabel}
          </Text>
          <Text as="dd" variant="caption" tabular tone={preferred ? undefined : 'faint'}>
            {preferred ?? t.common.notSet}
          </Text>
        </div>
      </dl>

      {lastSetting ? (
        <div className={s.last}>
          <div className={s.grow}>
            <Text variant="caption" tone="muted">
              {t.grinder.lastSavedLabel}
            </Text>
            <Text variant="bodyStrong" tabular>
              {formatSetting(grinder, lastSetting.settingValue, lang)}
            </Text>
            {lastDetail ? (
              <Text variant="caption" tone="faint" tabular>
                {lastDetail}
              </Text>
            ) : null}
          </div>
          {lastSetting.beanName ? <Badge label={lastSetting.beanName} /> : null}
        </div>
      ) : null}
    </Link>
  );
}
