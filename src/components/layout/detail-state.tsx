import { EmptyState, ErrorState, LoadingState } from '../common/empty-state';
import { Page, PageHeader } from './page';

interface DetailStateProps {
  query: { loading: boolean; error: string | null; reload: () => void };
  title: string;
  /** The list this record belongs to. */
  back: string;
  loadingLabel: string;
  notFound: { title: string; description: string; actionLabel: string };
}

/** Stands in for a record's page while it loads, or when it cannot be shown. */
export function DetailState({ query, title, back, loadingLabel, notFound }: DetailStateProps) {
  return (
    <Page title={title} width="form">
      <PageHeader title={title} back={back} />
      {query.error ? (
        <ErrorState message={query.error} onRetry={query.reload} />
      ) : query.loading ? (
        <LoadingState label={loadingLabel} />
      ) : (
        <EmptyState icon="alert-circle" {...notFound} actionTo={back} />
      )}
    </Page>
  );
}
