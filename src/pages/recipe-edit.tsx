import { useLocation, useSearchParams } from 'react-router';
import { DetailState } from '@/components/layout/detail-state';
import { RecipeForm, type RecipePrefill } from '@/components/recipes/recipe-form';
import { useQuery } from '@/hooks/use-database';
import { useTranslation } from '@/hooks/use-language';
import { getRecipe } from '@/services/recipes';

/** The calculator hands its plan over as `state.prefill`. */
export function NewRecipePage() {
  const { state } = useLocation();
  return <RecipeForm prefill={(state as { prefill?: RecipePrefill } | null)?.prefill} />;
}

export function EditRecipePage() {
  const { t } = useTranslation();
  const id = useSearchParams()[0].get('id') ?? '';
  const query = useQuery(async (db) => (id ? getRecipe(db, id) : null), { key: id });

  if (query.data?.id === id) return <RecipeForm key={id} initialRecipe={query.data} />;
  return (
    <DetailState
      query={query}
      title={t.recipeForm.editTitle}
      back="/recipes"
      loadingLabel={t.recipes.detailLoading}
      notFound={{
        title: t.recipes.notFoundTitle,
        description: t.recipes.editNotFoundDesc,
        actionLabel: t.recipes.backToRecipes,
      }}
    />
  );
}
