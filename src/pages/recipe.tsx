import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Facts } from '@/components/brewing/facts';
import { LiveProfile, ProfileAxis } from '@/components/brewing/pour-profile';
import { StageList } from '@/components/brewing/stage-list';
import { Button, ButtonLink, IconButton, IconLink } from '@/components/common/button';
import { Card, DataList, DataRow, Section, Stack } from '@/components/common/section';
import { Text } from '@/components/common/text';
import { DetailState } from '@/components/layout/detail-state';
import { ActionBar, LabelHeader, Page, Split } from '@/components/layout/page';
import { brewerName, grindSizeHint, grindSizeName } from '@/constants/brewers';
import { getDisclaimers, localizeStarterRecipe } from '@/constants/defaults';
import { useBrewDraft } from '@/contexts/brew-draft-context';
import { useDialog } from '@/contexts/dialog-context';
import { useSettings } from '@/contexts/settings-context';
import { useBack } from '@/hooks/use-back';
import { useDatabase, useQuery } from '@/hooks/use-database';
import { useLabel } from '@/hooks/use-label';
import { useTranslation } from '@/hooks/use-language';
import { brewDraftFromRecipe, buildTimeline, timelineDuration } from '@/services/brewing/timeline';
import { listGrinders } from '@/services/grinders';
import { deleteRecipe, duplicateRecipe, getRecipe, setRecipeFavorite } from '@/services/recipes';
import { roundTo } from '@/utils/calculations';
import { formatDuration, formatRatio, formatTemperature, formatWeight } from '@/utils/formatting';
import { formatSetting, settingDetail, startingRange, startingRangeLabel } from '@/utils/grinder';
import s from './record.module.css';

export function RecipePage() {
  const { id = '' } = useParams();
  return <RecipeDetail key={id} recipeId={id} />;
}

function RecipeDetail({ recipeId }: { recipeId: string }) {
  const dialog = useDialog();
  const db = useDatabase();
  const navigate = useNavigate();
  const back = useBack('/recipes');
  const { lang, t } = useTranslation();
  const { beginBrew } = useBrewDraft();
  const { lastGrinderId } = useSettings().preferences;
  const [busy, setBusy] = useState(false);

  const query = useQuery(
    async (database) => {
      const recipe = await getRecipe(database, recipeId);
      if (!recipe) return null;
      const grinders = await listGrinders(database);
      const grinder = grinders.find((item) => item.id === recipe.grinderProfileId) ?? null;
      // The grinder to translate the grind size for: the recipe's, else the usual one.
      const ownGrinder =
        grinder ?? grinders.find((item) => item.id === lastGrinderId) ?? grinders[0] ?? null;
      return { recipe, grinder, ownGrinder };
    },
    { key: lastGrinderId ?? '' }
  );
  const { data, reload } = query;
  const label = useLabel(data?.recipe.labelColor);

  if (!data) {
    return (
      <DetailState
        query={query}
        title={t.recipes.title}
        back="/recipes"
        loadingLabel={t.recipes.detailLoading}
        notFound={{
          title: t.recipes.notFoundTitle,
          description: t.recipes.notFoundDesc,
          actionLabel: t.recipes.backToRecipes,
        }}
      />
    );
  }

  const { grinder, ownGrinder } = data;
  const recipe = localizeStarterRecipe(data.recipe, lang);
  const start = ownGrinder ? startingRange(ownGrinder, recipe.grindSize) : null;
  const clickMaths =
    grinder && recipe.grindSetting != null ? settingDetail(grinder, recipe.grindSetting, lang) : '';
  const timeline = buildTimeline(recipe.steps);

  const toggleFavorite = async () => {
    await setRecipeFavorite(db, recipe.id, !recipe.isFavorite);
    reload();
  };

  const startBrew = () => {
    beginBrew(brewDraftFromRecipe(data.recipe));
    navigate('/brewing/timer');
  };

  const duplicate = async () => {
    setBusy(true);
    try {
      const newId = await duplicateRecipe(db, recipe.id, t.recipes.copySuffix);
      if (newId) navigate(`/recipes/${newId}`);
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    const confirmed = await dialog.confirm({
      title: t.recipes.deleteTitle,
      message: t.recipes.deleteMsg(recipe.name),
      confirmLabel: t.common.delete,
      labelColor: recipe.labelColor,
    });
    if (!confirmed) return;
    await deleteRecipe(db, recipe.id);
    back();
  };

  return (
    <Page title={recipe.name} label={label}>
      <Split
        side="start"
        aside={
          <>
            <LabelHeader
              label={label}
              back="/recipes"
              actions={
                <>
                  <IconButton
                    icon="star"
                    pressed={recipe.isFavorite}
                    variant="label"
                    label={recipe.isFavorite ? t.recipes.removeFavA11y : t.recipes.addFavA11y}
                    onPress={toggleFavorite}
                    haptic="selection"
                  />
                  <IconLink
                    icon="edit"
                    variant="label"
                    label={t.recipes.editA11y}
                    to={`/recipes/edit?id=${recipe.id}`}
                  />
                </>
              }>
              <Text as="h1" variant="display" className={s.title}>
                {recipe.name}
              </Text>
              {recipe.author ? (
                <Text variant="bodyStrong" className={s.below}>
                  {t.recipes.byAuthor(recipe.author)}
                </Text>
              ) : null}
              {recipe.description ? (
                <Text variant="small" tone="labelMuted" className={s.below}>
                  {recipe.description}
                </Text>
              ) : null}
              <LiveProfile stages={timeline} height={136} className={s.profile} />
              <ProfileAxis totalWaterG={recipe.totalWaterG} durationS={timelineDuration(timeline)} />
              <div className={s.facts}>
                <Facts
                  items={[
                    { label: t.common.dose, value: formatWeight(recipe.coffeeDoseG), unit: 'g' },
                    { label: t.common.water, value: formatWeight(recipe.totalWaterG), unit: 'g' },
                    { label: t.common.ratio, value: formatRatio(recipe.ratio) },
                    { label: t.common.temp, value: String(roundTo(recipe.waterTempC, 1)), unit: '°C' },
                  ]}
                />
              </div>
            </LabelHeader>
            <ActionBar>
              <Button label={t.recipes.startBrewing} icon="play" size="lg" onPress={startBrew} fullWidth />
            </ActionBar>
          </>
        }>
        <Section
          title={t.recipes.schedule}
          subtitle={t.recipes.scheduleSub(
            timeline.length,
            formatWeight(recipe.coffeeDoseG * recipe.bloomMultiplier, true),
            roundTo(recipe.bloomMultiplier, 1)
          )}>
          <StageList stages={timeline} label={label} waterTempC={recipe.waterTempC} />
        </Section>

        <Section title={t.recipes.equipment}>
          <Stack>
            <DataList>
              {recipe.brewer ? (
                <DataRow label={t.recipes.dripper} value={brewerName(recipe.brewer, lang)} emphasis />
              ) : null}
              {recipe.grindSize ? (
                <DataRow
                  label={t.recipes.grindSize}
                  value={`${grindSizeName(recipe.grindSize, lang)} · ${grindSizeHint(recipe.grindSize, lang)}`}
                />
              ) : null}
              {recipe.grindSize && ownGrinder ? (
                <DataRow
                  label={t.recipes.startAt(ownGrinder.name)}
                  value={startingRangeLabel(ownGrinder, recipe.grindSize, lang) ?? t.recipes.noStartingPoint}
                  emphasis={start != null}
                />
              ) : null}
              {grinder ? <DataRow label={t.recipes.grinder} value={grinder.name} /> : null}
              {grinder && recipe.grindSetting != null ? (
                <DataRow
                  label={t.recipes.grindSetting}
                  value={formatSetting(grinder, recipe.grindSetting, lang)}
                  emphasis
                />
              ) : null}
              {clickMaths ? <DataRow label={t.recipes.clickMaths} value={clickMaths} /> : null}
              {recipe.iceG != null ? (
                <DataRow label={t.recipes.ice} value={formatWeight(recipe.iceG, true)} />
              ) : null}
              <DataRow label={t.recipes.waterTemp} value={formatTemperature(recipe.waterTempC)} />
              <DataRow label={t.recipes.targetBrewTime} value={formatDuration(recipe.targetTimeS)} />
              {recipe.source ? <DataRow label={t.recipes.source} value={recipe.source} /> : null}
            </DataList>
            {start ? (
              <Text variant="caption" tone="muted">
                {t.recipes.startFrom(start.source)}
              </Text>
            ) : null}
            {recipe.grindSize && !ownGrinder ? (
              <>
                <Text variant="small" tone="muted">
                  {t.recipes.addGrinderDesc}
                </Text>
                <div>
                  <ButtonLink label={t.brew.addGrinder} icon="disc" variant="secondary" to="/grinders/new" />
                </div>
              </>
            ) : null}
          </Stack>
        </Section>

        {recipe.notes ? (
          <Section title={t.recipes.notes}>
            <Card>
              <Text className={s.notes}>{recipe.notes}</Text>
            </Card>
          </Section>
        ) : null}

        <Section title={t.recipes.manage}>
          <Stack>
            <div className={s.buttons}>
              <Button
                label={t.recipes.duplicate}
                icon="copy"
                variant="secondary"
                onPress={duplicate}
                loading={busy}
              />
              <Button label={t.common.delete} icon="trash" variant="danger" onPress={confirmDelete} />
            </div>
            <Text variant="caption" tone="faint">
              {recipe.isStarter ? getDisclaimers(lang).starterRecipes : t.common.savedLocally}
            </Text>
          </Stack>
        </Section>
      </Split>
    </Page>
  );
}
