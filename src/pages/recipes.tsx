import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { IconLink } from '@/components/common/button';
import { Chip, ChipRow } from '@/components/common/chip';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/empty-state';
import { GuideLink } from '@/components/common/row-link';
import { Grid, Stack } from '@/components/common/section';
import { Text } from '@/components/common/text';
import { Page, PageHeader } from '@/components/layout/page';
import { RecipeCard } from '@/components/recipes/recipe-card';
import { brewerName } from '@/constants/brewers';
import { getDisclaimers } from '@/constants/defaults';
import { useQuery } from '@/hooks/use-database';
import { useTranslation } from '@/hooks/use-language';
import { listRecipeSummaries } from '@/services/recipes';
import { filterRecipes, recipeFilters, type RecipeFilter } from '@/utils/recipe-filter';

export function RecipesPage() {
  const { lang, t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const { data, loading, error, reload } = useQuery(listRecipeSummaries, { remember: 'recipes' });
  const recipes = useMemo(() => data ?? [], [data]);

  const filters = useMemo(() => recipeFilters(recipes), [recipes]);
  // A dripper's chip goes away with its last recipe; fall back to everything.
  const active = filters.find((option) => option === params.get('filter')) ?? 'all';
  const filtered = useMemo(() => filterRecipes(recipes, active), [active, recipes]);

  const filterLabel = (option: RecipeFilter): string => {
    switch (option) {
      case 'all':
        return t.recipes.filterAll(recipes.length);
      case 'favorites':
        return t.recipes.filterFavourites;
      case 'mine':
        return t.recipes.filterMine;
      case 'iced':
        return t.recipes.filterIced;
      default:
        return brewerName(option, lang) ?? option;
    }
  };

  return (
    <Page title={t.recipes.title}>
      <PageHeader
        title={t.recipes.title}
        subtitle={recipes.length === 0 ? t.recipes.emptySubtitle : t.recipes.countSubtitle(recipes.length)}
        actions={<IconLink icon="plus" label={t.recipes.newRecipe} variant="accent" to="/recipes/new" />}
      />

      {error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <LoadingState label={t.recipes.loading} />
      ) : (
        <Stack>
          <ChipRow scroll label={t.recipes.title}>
            {filters.map((option) => (
              <Chip
                key={option}
                label={filterLabel(option)}
                icon={option === 'favorites' ? 'star' : option === 'iced' ? 'snowflake' : undefined}
                selected={active === option}
                onPress={() =>
                  setParams(option === 'all' ? {} : { filter: option }, {
                    replace: true,
                    preventScrollReset: true,
                  })
                }
              />
            ))}
          </ChipRow>
          {filtered.length > 0 ? (
            <Grid>
              {filtered.map((recipe) => (
                <RecipeCard key={recipe.id} recipe={recipe} />
              ))}
            </Grid>
          ) : (
            <EmptyState
              icon="book-open"
              title={active === 'all' ? t.recipes.emptyAllTitle : t.recipes.emptyFilterTitle}
              description={
                active === 'favorites'
                  ? t.recipes.emptyFavDesc
                  : active === 'mine'
                    ? t.recipes.emptyMineDesc
                    : t.recipes.emptyAllDesc
              }
              actionLabel={t.recipes.newRecipe}
              actionTo="/recipes/new"
            />
          )}
        </Stack>
      )}

      <Stack>
        <GuideLink
          title={t.recipes.starterGuideTitle}
          description={t.recipes.starterGuideSub}
          to="/guide/v60-basics"
        />
        <Text variant="caption" tone="faint">
          {getDisclaimers(lang).starterRecipes}
        </Text>
      </Stack>
    </Page>
  );
}
