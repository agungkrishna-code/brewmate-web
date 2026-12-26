import { useMemo, useState } from 'react';
import { IconLink } from '@/components/common/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/empty-state';
import { GuideLink } from '@/components/common/row-link';
import { Grid, Section, Stack } from '@/components/common/section';
import { Text } from '@/components/common/text';
import { GrindSettingRow } from '@/components/grinder/grind-setting-row';
import { GrindSettingSheet } from '@/components/grinder/grind-setting-sheet';
import { GrinderCard } from '@/components/grinder/grinder-card';
import { Page, PageHeader } from '@/components/layout/page';
import { getDisclaimers } from '@/constants/defaults';
import { useDialog } from '@/contexts/dialog-context';
import { useDatabase, useQuery } from '@/hooks/use-database';
import { useTranslation } from '@/hooks/use-language';
import { listBeans } from '@/services/beans';
import { deleteGrindSetting, listGrinders, listGrindSettings } from '@/services/grinders';
import { listRecipeSummaries } from '@/services/recipes';

export function GrindersPage() {
  const db = useDatabase();
  const dialog = useDialog();
  const { lang, t } = useTranslation();
  const [sheetOpen, setSheetOpen] = useState(false);

  const { data, loading, error, reload } = useQuery(
    async (database) => {
      const [grinders, settings, beans, recipes] = await Promise.all([
        listGrinders(database),
        listGrindSettings(database),
        listBeans(database),
        listRecipeSummaries(database),
      ]);
      return { grinders, settings, beans, recipes };
    },
    { remember: 'grinders' }
  );

  // Settings come newest first, so the first one found is the last one saved.
  const lastByGrinder = useMemo(() => {
    const map = new Map<string, NonNullable<typeof data>['settings'][number]>();
    for (const setting of data?.settings ?? []) {
      if (!map.has(setting.grinderProfileId)) map.set(setting.grinderProfileId, setting);
    }
    return map;
  }, [data]);

  const confirmDelete = async (id: string) => {
    const confirmed = await dialog.confirm({
      title: t.grinder.deleteSettingTitle,
      message: t.grinder.deleteSettingMsg,
      confirmLabel: t.common.delete,
    });
    if (!confirmed) return;
    await deleteGrindSetting(db, id);
    reload();
  };

  return (
    <Page title={t.grinder.title}>
      <PageHeader
        title={t.grinder.title}
        subtitle={t.grinder.subtitle}
        actions={<IconLink icon="plus" label={t.grinder.addCustomA11y} variant="accent" to="/grinders/new" />}
      />

      {error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <LoadingState label={t.grinder.loading} />
      ) : !data || data.grinders.length === 0 ? (
        <EmptyState
          icon="disc"
          title={t.grinder.emptyTitle}
          description={t.grinder.emptyDesc}
          actionLabel={t.grinder.chooseFromList}
          actionVariant="accent"
          actionTo="/grinders/new"
        />
      ) : (
        <>
          <Grid>
            {data.grinders.map((grinder) => (
              <GrinderCard
                key={grinder.id}
                grinder={grinder}
                lastSetting={lastByGrinder.get(grinder.id) ?? null}
              />
            ))}
          </Grid>

          <Section
            title={t.grinder.savedSettings}
            subtitle={t.grinder.savedSettingsSub}
            actionLabel={t.common.add}
            onAction={() => setSheetOpen(true)}>
            {data.settings.length > 0 ? (
              <Grid>
                {data.settings.map((setting) => (
                  <GrindSettingRow
                    key={setting.id}
                    setting={setting}
                    grinder={data.grinders.find((item) => item.id === setting.grinderProfileId)}
                    onDelete={() => confirmDelete(setting.id)}
                    showGrinder
                  />
                ))}
              </Grid>
            ) : (
              <EmptyState
                compact
                icon="bookmark"
                title={t.grinder.nothingSavedTitle}
                description={t.grinder.nothingSavedDesc}
                actionLabel={t.common.save}
                onAction={() => setSheetOpen(true)}
              />
            )}
          </Section>
        </>
      )}

      <Stack>
        <GuideLink title={t.grinder.guideTitle} description={t.grinder.guideSub} to="/guide/grinder-calibration" />
        <Text variant="caption" tone="faint">
          {getDisclaimers(lang).grinder}
        </Text>
      </Stack>

      {sheetOpen && data ? (
        <GrindSettingSheet
          onClose={() => setSheetOpen(false)}
          onSaved={reload}
          grinders={data.grinders}
          beans={data.beans}
          recipes={data.recipes}
        />
      ) : null}
    </Page>
  );
}
