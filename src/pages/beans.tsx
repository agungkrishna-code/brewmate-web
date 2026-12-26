import { useState } from 'react';
import { BeanRow } from '@/components/beans/bean-row';
import { IconLink } from '@/components/common/button';
import { Chip, ChipRow } from '@/components/common/chip';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/empty-state';
import { GuideLink } from '@/components/common/row-link';
import { Grid, Stack } from '@/components/common/section';
import { Page, PageHeader } from '@/components/layout/page';
import { useQuery } from '@/hooks/use-database';
import { useTranslation } from '@/hooks/use-language';
import { listBeans } from '@/services/beans';

export function BeansPage() {
  const { t } = useTranslation();
  const [showArchived, setShowArchived] = useState(false);
  const { data, loading, error, reload } = useQuery((db) => listBeans(db, { includeArchived: true }), {
    remember: 'beans',
  });

  const beans = data ?? [];
  const active = beans.filter((bean) => !bean.isArchived);
  const archived = beans.filter((bean) => bean.isArchived);
  const shown = showArchived ? archived : active;

  return (
    <Page title={t.beans.title}>
      <PageHeader
        title={t.beans.title}
        subtitle={t.beans.activeSubtitle(active.length)}
        back="/"
        inSideNav
        actions={<IconLink icon="plus" label={t.beans.addCoffee} variant="accent" to="/beans/new" />}
      />

      {error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <LoadingState label={t.beans.loading} />
      ) : (
        <Stack>
          <ChipRow label={t.beans.title}>
            <Chip
              label={t.beans.activeChip(active.length)}
              selected={!showArchived}
              onPress={() => setShowArchived(false)}
            />
            <Chip
              label={t.beans.archivedChip(archived.length)}
              selected={showArchived}
              onPress={() => setShowArchived(true)}
            />
          </ChipRow>
          {shown.length > 0 ? (
            <Grid>
              {shown.map((bean) => (
                <BeanRow key={bean.id} bean={bean} />
              ))}
            </Grid>
          ) : showArchived ? (
            <EmptyState
              compact
              icon="archive"
              title={t.beans.nothingArchivedTitle}
              description={t.beans.nothingArchivedDesc}
            />
          ) : (
            <EmptyState
              icon="coffee"
              title={t.beans.emptyTitle}
              description={t.beans.emptyDesc}
              actionLabel={t.beans.addCoffee}
              actionTo="/beans/new"
            />
          )}
        </Stack>
      )}

      <GuideLink title={t.beans.guideTitle} description={t.beans.guideSub} to="/guide/beans-and-freshness" />
    </Page>
  );
}
