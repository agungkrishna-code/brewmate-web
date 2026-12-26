import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router';
import { BeanRow } from '@/components/beans/bean-row';
import { LiveProfile, ProfileAxis } from '@/components/brewing/pour-profile';
import { Button, IconLink } from '@/components/common/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/empty-state';
import { Icon } from '@/components/common/icon';
import { LabelCard } from '@/components/common/label-card';
import { GuideLink } from '@/components/common/row-link';
import { Section, Stack } from '@/components/common/section';
import { MetricStrip } from '@/components/common/stat';
import { Text } from '@/components/common/text';
import { Page, PageHeader } from '@/components/layout/page';
import { RecipeCard, RecipeStrip } from '@/components/recipes/recipe-card';
import { useBrewDraft } from '@/contexts/brew-draft-context';
import { useQuery } from '@/hooks/use-database';
import { useLabel } from '@/hooks/use-label';
import { useTranslation } from '@/hooks/use-language';
import { listBeans, recentBeans } from '@/services/beans';
import {
  brewDraftFromRecipe,
  buildTimeline,
  defaultBrewDraft,
  timelineDuration,
  totalWaterOfSteps,
} from '@/services/brewing/timeline';
import { getBrewStats } from '@/services/journal';
import { countFavoriteRecipes, getLastUsedRecipe, listFavoriteRecipes } from '@/services/recipes';
import type { BrewRecipe } from '@/types';
import { formatRating, formatRatio, formatTemperature, formatWeight, greeting } from '@/utils/formatting';
import s from './home.module.css';

export function HomePage() {
  const { lang, t } = useTranslation();
  const { data, loading, error, reload } = useQuery(
    async (db) => {
      const [favorites, favouriteCount, beans, allBeans, stats, lastRecipe] = await Promise.all([
        listFavoriteRecipes(db, 4),
        countFavoriteRecipes(db),
        recentBeans(db, 3),
        listBeans(db),
        getBrewStats(db),
        getLastUsedRecipe(db),
      ]);
      return {
        favorites,
        favouriteCount,
        beans,
        hasCoffees: allBeans.length > 0,
        stats,
        lastRecipe,
      };
    },
    { remember: 'home' }
  );

  return (
    <Page title="Brewmate">
      <PageHeader
        title={greeting(new Date(), lang)}
        actions={
          <span className={s.settings}>
            <IconLink icon="settings" label={t.home.settingsLabel} to="/settings" />
          </span>
        }
      />

      {error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <LoadingState label={t.home.loadingBar} />
      ) : data ? (
        <>
          <div className={s.top}>
            <BrewHero lastRecipe={data.lastRecipe} />

            <Section
              title={t.home.recentCoffees}
              subtitle={t.home.recentSubtitle}
              actionLabel={t.home.allCoffees}
              actionTo="/beans">
              {data.beans.length > 0 ? (
                <Stack>
                  {data.beans.map((bean) => (
                    <BeanRow key={bean.id} bean={bean} />
                  ))}
                </Stack>
              ) : data.hasCoffees ? (
                <EmptyState
                  compact
                  icon="coffee"
                  title={t.home.noneBrewedTitle}
                  description={t.home.noneBrewedDesc}
                  actionLabel={t.home.startBrewing}
                  actionTo="/brew"
                />
              ) : (
                <EmptyState
                  compact
                  icon="coffee"
                  title={t.home.noCoffeesTitle}
                  description={t.home.noCoffeesDesc}
                  actionLabel={t.home.addBag}
                  actionTo="/beans/new"
                />
              )}
            </Section>
          </div>

          {data.stats.sessionCount > 0 ? (
            <MetricStrip
              items={[
                { value: String(data.stats.sessionCount), label: t.home.brewsLogged },
                { value: String(data.favouriteCount), label: t.home.favourites },
                {
                  value: data.stats.averageRating != null ? formatRating(data.stats.averageRating) : '–',
                  label: t.home.averageCup,
                },
              ]}
            />
          ) : null}

          <Section
            title={t.home.pinnedRecipes}
            subtitle={t.home.pinnedSubtitle}
            actionLabel={t.home.allRecipes}
            actionTo="/recipes">
            {data.favorites.length > 0 ? (
              <RecipeStrip>
                {data.favorites.map((recipe) => (
                  <RecipeCard key={recipe.id} recipe={recipe} compact />
                ))}
              </RecipeStrip>
            ) : (
              <EmptyState
                compact
                icon="star"
                title={t.home.noPinnedTitle}
                description={t.home.noPinnedDesc}
                actionLabel={t.home.browse}
                actionTo="/recipes"
              />
            )}
          </Section>
        </>
      ) : null}

      <Stack>
        <GuideLink title={t.home.brewGuideTitle} description={t.home.brewGuideSubtitle} to="/guide" />
        <Text variant="caption" tone="faint">
          {t.home.footerNote}
        </Text>
      </Stack>
    </Page>
  );
}

/** Starts the last used recipe, or the default plan when there is none. */
function BrewHero({ lastRecipe }: { lastRecipe: BrewRecipe | null }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { beginBrew } = useBrewDraft();
  const draft = useMemo(
    () => (lastRecipe ? brewDraftFromRecipe(lastRecipe) : defaultBrewDraft()),
    [lastRecipe]
  );
  const timeline = useMemo(() => buildTimeline(draft.steps), [draft]);
  const label = useLabel(draft.labelColor ?? 0);

  return (
    <LabelCard label={label}>
      <Text as="h2" variant="h1">
        {lastRecipe?.name ?? t.home.defaultHeroTitle}
      </Text>
      <Text variant="small" tone="labelMuted">
        {lastRecipe ? t.home.lastUsedRecipe : t.home.readyToBrew}
      </Text>
      <LiveProfile stages={timeline} height={112} className={s.profile} />
      <ProfileAxis totalWaterG={totalWaterOfSteps(draft.steps)} durationS={timelineDuration(timeline)} />
      <Text variant="bodyStrong" tabular className={s.facts}>
        {[
          t.home.heroFacts(formatWeight(draft.coffeeDoseG, true)),
          formatRatio(draft.ratio),
          formatTemperature(draft.waterTempC),
        ].join(' · ')}
      </Text>
      <Button
        label={t.home.startBrewing}
        icon="play"
        variant="onLabel"
        size="lg"
        fullWidth
        onPress={() => {
          beginBrew(draft);
          navigate('/brewing/timer');
        }}
      />
      <Link to="/brew" data-haptic="selection" className={s.adjust}>
        {t.home.adjustPlan}
        <Icon name="arrow-right" size={16} />
      </Link>
    </LabelCard>
  );
}
