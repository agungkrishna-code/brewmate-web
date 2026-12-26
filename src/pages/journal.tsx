import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { IconLink } from '@/components/common/button';
import { Chip, ChipRow } from '@/components/common/chip';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/empty-state';
import { GuideLink } from '@/components/common/row-link';
import { Grid, Section } from '@/components/common/section';
import { OptionSheet } from '@/components/common/sheet';
import { MetricStrip } from '@/components/common/stat';
import { SessionCard } from '@/components/journal/session-card';
import { Page, PageHeader } from '@/components/layout/page';
import { localizeProcessMethod, localizeRoastLevel } from '@/constants/defaults';
import { useQuery } from '@/hooks/use-database';
import { useTranslation } from '@/hooks/use-language';
import { listBeans } from '@/services/beans';
import { listGrinders } from '@/services/grinders';
import { getBrewStats, listSessions } from '@/services/journal';
import { formatDate, formatRating } from '@/utils/formatting';

type Filter = 'grinder' | 'bean';

export function JournalPage() {
  const { lang, t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [sheet, setSheet] = useState<Filter | null>(null);

  const { data, loading, error, reload } = useQuery(
    async (db) => {
      const [sessions, stats, grinders, beans] = await Promise.all([
        listSessions(db, {}),
        getBrewStats(db),
        listGrinders(db),
        listBeans(db),
      ]);
      return { sessions, stats, grinders, beans };
    },
    { remember: 'journal' }
  );

  // Looked up in the lists, so a deleted grinder or coffee no longer filters.
  const grinder = data?.grinders.find((item) => item.id === params.get('grinder'));
  const bean = data?.beans.find((item) => item.id === params.get('bean'));
  const hasFilters = Boolean(grinder || bean);
  const stats = data?.stats;
  const filtered = (data?.sessions ?? []).filter(
    (session) =>
      (!grinder || session.grinderProfileId === grinder.id) &&
      (!bean || session.coffeeBeanId === bean.id)
  );

  const setFilter = (filter: Filter, value: string) => {
    const next = new URLSearchParams(params);
    if (value === 'all') next.delete(filter);
    else next.set(filter, value);
    setParams(next, { replace: true, preventScrollReset: true });
  };
  const clearFilters = () => setParams({}, { replace: true, preventScrollReset: true });

  return (
    <Page title={t.journal.title}>
      <PageHeader
        title={t.journal.title}
        subtitle={
          stats?.lastBrewedAt
            ? t.journal.lastBrewed(formatDate(stats.lastBrewedAt, lang))
            : t.journal.emptySubtitle
        }
        actions={<IconLink icon="compare" label={t.journal.compareA11y} to="/journal/compare" />}
      />

      {error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <LoadingState label={t.journal.loading} />
      ) : (
        <>
          <MetricStrip
            items={[
              { value: String(stats?.sessionCount ?? 0), label: t.journal.brews },
              {
                value: stats?.averageRating != null ? formatRating(stats.averageRating) : '–',
                label: t.journal.averageCup,
              },
              {
                value: stats?.favouriteBean ? String(stats.favouriteBean.count) : '–',
                label: stats?.favouriteBean ? stats.favouriteBean.name : t.journal.topCoffee,
              },
            ]}
          />

          <ChipRow>
            <Chip
              label={grinder?.name ?? t.journal.allGrinders}
              icon="disc"
              selected={Boolean(grinder)}
              onPress={() => setSheet('grinder')}
            />
            <Chip
              label={bean?.name ?? t.journal.allCoffees}
              icon="coffee"
              selected={Boolean(bean)}
              onPress={() => setSheet('bean')}
            />
            {hasFilters ? <Chip label={t.common.clear} icon="close" onPress={clearFilters} /> : null}
          </ChipRow>

          <Section
            title={hasFilters ? t.journal.filteredBrews : t.journal.brewingHistory}
            subtitle={t.journal.sessionCount(filtered.length)}>
            {filtered.length > 0 ? (
              <Grid>
                {filtered.map((session) => (
                  <SessionCard key={session.id} session={session} />
                ))}
              </Grid>
            ) : hasFilters ? (
              <EmptyState
                icon="notebook-pen"
                title={t.journal.noMatchTitle}
                description={t.journal.noMatchDesc}
                actionLabel={t.journal.clearFilters}
                onAction={clearFilters}
              />
            ) : (
              <EmptyState
                icon="notebook-pen"
                title={t.journal.emptyTitle}
                description={t.journal.emptyDesc}
                actionLabel={t.journal.startBrewing}
                actionTo="/brew"
              />
            )}
          </Section>
        </>
      )}

      <GuideLink title={t.journal.guideTitle} description={t.journal.guideSub} to="/guide/taste-troubleshooting" />

      <OptionSheet
        open={sheet === 'grinder'}
        onClose={() => setSheet(null)}
        title={t.journal.filterByGrinder}
        options={[
          { label: t.journal.allGrinders, value: 'all' },
          ...(data?.grinders ?? []).map((item) => ({ label: item.name, value: item.id })),
        ]}
        selected={grinder?.id ?? 'all'}
        onSelect={(value) => setFilter('grinder', value)}
      />
      <OptionSheet
        open={sheet === 'bean'}
        onClose={() => setSheet(null)}
        title={t.journal.filterByCoffee}
        options={[
          { label: t.journal.allCoffees, value: 'all' },
          ...(data?.beans ?? []).map((item) => ({
            label: item.name,
            value: item.id,
            detail: [
              localizeProcessMethod(item.process, lang),
              localizeRoastLevel(item.roastLevel, lang),
            ].join(' · '),
          })),
        ]}
        selected={bean?.id ?? 'all'}
        onSelect={(value) => setFilter('bean', value)}
      />
    </Page>
  );
}
