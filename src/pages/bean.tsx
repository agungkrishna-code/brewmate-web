import { useParams } from 'react-router';
import { BeanForm } from '@/components/beans/bean-form';
import { DetailState } from '@/components/layout/detail-state';
import { useQuery } from '@/hooks/use-database';
import { useTranslation } from '@/hooks/use-language';
import { getBean } from '@/services/beans';

/** Adds a coffee, or edits the one in the address. */
export function BeanPage() {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const query = useQuery(async (db) => (id ? getBean(db, id) : null), { key: id });

  if (!id) return <BeanForm key="new" />;
  if (query.data?.id === id) return <BeanForm key={id} initialBean={query.data} />;
  return (
    <DetailState
      query={query}
      title={t.beans.editTitle}
      back="/beans"
      loadingLabel={t.beans.loadingSingle}
      notFound={{
        title: t.beans.notFoundTitle,
        description: t.beans.notFoundDesc,
        actionLabel: t.beans.backToCoffees,
      }}
    />
  );
}
