import { useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { ButtonLink } from '@/components/common/button';
import { ErrorState, LoadingState } from '@/components/common/empty-state';
import { Icon } from '@/components/common/icon';
import { Card, Columns, Section } from '@/components/common/section';
import { OptionSheet } from '@/components/common/sheet';
import { Text } from '@/components/common/text';
import { Page, PageHeader } from '@/components/layout/page';
import { getRatingCategories } from '@/constants/defaults';
import { useQuery } from '@/hooks/use-database';
import { labelVars, useLabel } from '@/hooks/use-label';
import { useTranslation } from '@/hooks/use-language';
import { listGrinders } from '@/services/grinders';
import { listSessions } from '@/services/journal';
import type { BrewSessionDetail } from '@/types';
import { round1 } from '@/utils/calculations';
import {
  formatDate,
  formatDuration,
  formatRating,
  formatRatio,
  formatTemperature,
  formatWeight,
} from '@/utils/formatting';
import { formatSetting } from '@/utils/grinder';
import s from './compare.module.css';

type Slot = 'a' | 'b';

export function ComparePage() {
  const { lang, t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [picker, setPicker] = useState<Slot | null>(null);
  const { data, loading, error, reload } = useQuery(async (db) => {
    const [sessions, grinders] = await Promise.all([listSessions(db, {}), listGrinders(db)]);
    return { sessions, grinders };
  });

  const sessions = data?.sessions ?? [];
  const pick = (slot: Slot, position: number) =>
    sessions.find((session) => session.id === params.get(slot)) ?? sessions[position] ?? null;
  const a = pick('a', 0);
  const b = pick('b', 1);

  const grindLabel = (session: BrewSessionDetail): string => {
    if (session.grindSetting == null) return t.common.notSet;
    const grinder = data?.grinders.find((item) => item.id === session.grinderProfileId);
    return grinder ? formatSetting(grinder, session.grindSetting, lang) : String(session.grindSetting);
  };

  return (
    <Page title={t.journal.compareTitle} width="form">
      <PageHeader title={t.journal.compareTitle} subtitle={t.journal.compareSubtitle} back="/journal" />

      {error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <LoadingState label={t.journal.loading} />
      ) : sessions.length < 2 ? (
        <>
          <Text tone="muted">{t.journal.needTwoBrews}</Text>
          <div>
            <ButtonLink label={t.journal.backToJournalBtn} variant="secondary" to="/journal" />
          </div>
        </>
      ) : (
        <Columns>
          <SlotCard slot="a" session={a} onPress={() => setPicker('a')} />
          <SlotCard slot="b" session={b} onPress={() => setPicker('b')} />
        </Columns>
      )}

      {a && b ? (
        <>
          <Section title={t.journal.parameters} subtitle={t.journal.parametersSub}>
            <CompareTable>
              <CompareRow
                label={t.common.dose}
                a={formatWeight(a.coffeeDoseG, true)}
                b={formatWeight(b.coffeeDoseG, true)}
                delta={round1(b.coffeeDoseG - a.coffeeDoseG)}
              />
              <CompareRow
                label={t.common.water}
                a={formatWeight(a.totalWaterG, true)}
                b={formatWeight(b.totalWaterG, true)}
                delta={round1(b.totalWaterG - a.totalWaterG)}
              />
              <CompareRow label={t.common.ratio} a={formatRatio(a.ratio)} b={formatRatio(b.ratio)} />
              <CompareRow
                label={t.common.temp}
                a={formatTemperature(a.waterTempC)}
                b={formatTemperature(b.waterTempC)}
                delta={round1(b.waterTempC - a.waterTempC)}
              />
              <CompareRow label={t.common.grind} a={grindLabel(a)} b={grindLabel(b)} />
              <CompareRow
                label={t.common.time}
                a={formatDuration(a.totalTimeS)}
                b={formatDuration(b.totalTimeS)}
                delta={b.totalTimeS - a.totalTimeS}
              />
            </CompareTable>
          </Section>

          <Section title={t.journal.cupProfile} subtitle={t.journal.cupProfileDiffSub}>
            <CompareTable>
              {getRatingCategories(lang).map(({ key, label }) => (
                <CompareRow
                  key={key}
                  label={label}
                  a={a.ratings?.[key] ?? '–'}
                  b={b.ratings?.[key] ?? '–'}
                  delta={difference(a.ratings?.[key], b.ratings?.[key])}
                />
              ))}
              <CompareRow
                label={t.journal.average}
                a={a.averageRating != null ? formatRating(a.averageRating) : '–'}
                b={b.averageRating != null ? formatRating(b.averageRating) : '–'}
                delta={difference(a.averageRating, b.averageRating)}
              />
            </CompareTable>
          </Section>

          {a.notes || b.notes ? (
            <Section title={t.journal.notes}>
              <Columns>
                {[a, b].map((session, index) => (
                  <Card key={index}>
                    <Text variant="bodyStrong">{t.journal.brewLabel(index === 0 ? 'A' : 'B')}</Text>
                    <Text variant="small" tone={session.notes ? undefined : 'faint'} className={s.note}>
                      {session.notes ?? t.journal.noNotes}
                    </Text>
                  </Card>
                ))}
              </Columns>
            </Section>
          ) : null}
        </>
      ) : null}

      <OptionSheet
        open={picker != null}
        onClose={() => setPicker(null)}
        title={t.journal.chooseBrewSheetTitle(picker?.toUpperCase() ?? '')}
        subtitle={t.journal.chooseBrewSheetSub}
        options={sessions.map((session) => ({
          value: session.id,
          label: session.beanNameSnapshot ?? session.recipeNameSnapshot ?? t.journal.brewFallback,
          detail: [
            formatDate(session.brewedAt, lang),
            session.averageRating != null ? `${formatRating(session.averageRating)} / 5` : null,
          ]
            .filter(Boolean)
            .join(' · '),
        }))}
        selected={(picker === 'a' ? a?.id : b?.id) ?? null}
        onSelect={(id) => {
          // Both go into the address, so the other brew stays what it was.
          const next = { a: a?.id ?? '', b: b?.id ?? '', [picker ?? 'a']: id };
          setParams(next, { replace: true, preventScrollReset: true });
        }}
      />
    </Page>
  );
}

function difference(a: number | null | undefined, b: number | null | undefined): number | null {
  return a == null || b == null ? null : round1(b - a);
}

interface SlotCardProps {
  slot: Slot;
  session: BrewSessionDetail | null;
  onPress: () => void;
}

function SlotCard({ slot, session, onPress }: SlotCardProps) {
  const { lang, t } = useTranslation();
  const label = useLabel(session?.labelColor);
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={onPress}
      data-haptic="light"
      className={s.slot}
      style={labelVars(label)}>
      <span className={s.slotHead}>
        {t.journal.brewLabel(slot.toUpperCase())}
        <Icon name="chevron-down" />
      </span>
      <Text as="span" variant="h3" lines={2}>
        {session?.beanNameSnapshot ?? session?.recipeNameSnapshot ?? t.journal.chooseBrew}
      </Text>
      {session ? (
        <>
          <Text as="span" variant="caption" tone="labelMuted">
            {formatDate(session.brewedAt, lang)}
          </Text>
          <Text as="span" variant="caption" tone="labelMuted" tabular>
            {formatWeight(session.coffeeDoseG, true)} · {formatRatio(session.ratio)} ·{' '}
            {formatDuration(session.totalTimeS)}
          </Text>
        </>
      ) : null}
    </button>
  );
}

function CompareTable({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <Card>
      <table className={s.table}>
        <thead>
          <tr>
            <th scope="col">{t.journal.metric}</th>
            <th scope="col">A</th>
            <th scope="col">B</th>
            <th scope="col">Δ</th>
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </Card>
  );
}

interface CompareRowProps {
  label: string;
  a: string | number;
  b: string | number;
  /** B minus A; left out where a difference says nothing. */
  delta?: number | null;
}

function CompareRow({ label, a, b, delta }: CompareRowProps) {
  return (
    <tr>
      <th scope="row">{label}</th>
      <td>{a}</td>
      <td>{b}</td>
      <td>{delta == null ? '' : delta === 0 ? '=' : `${delta > 0 ? '+' : ''}${delta}`}</td>
    </tr>
  );
}
