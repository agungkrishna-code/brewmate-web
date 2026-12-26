import { useSearchParams } from 'react-router';
import { GrinderForm } from '@/components/grinder/grinder-form';
import { DetailState } from '@/components/layout/detail-state';
import { useQuery } from '@/hooks/use-database';
import { useTranslation } from '@/hooks/use-language';
import { getGrinder } from '@/services/grinders';

/** Adds a grinder by hand, or edits an existing one when opened with an `id`. */
export function GrinderEditPage() {
  const { t } = useTranslation();
  const id = useSearchParams()[0].get('id') ?? '';
  const query = useQuery(async (db) => (id ? getGrinder(db, id) : null), { key: id });

  if (!id) return <GrinderForm key="new" />;
  if (query.data?.id === id) return <GrinderForm key={id} grinder={query.data} />;
  return (
    <DetailState
      query={query}
      title={t.grinder.editTitle}
      back="/grinder"
      loadingLabel={t.grinder.loadingSingle}
      notFound={{
        title: t.grinder.notFoundTitle,
        description: t.grinder.notFoundDesc,
        actionLabel: t.grinder.backToGrinders,
      }}
    />
  );
}
