import { useRouteError } from 'react-router';
import { Button } from '@/components/common/button';
import { Text } from '@/components/common/text';
import { Page, PageHeader } from '@/components/layout/page';
import { useTranslation } from '@/hooks/use-language';

/** Shown when a page fails to render or its code cannot be loaded. */
export function CrashPage() {
  const { t } = useTranslation();
  const error = useRouteError();
  return (
    <Page title={t.common.errorTitle} width="form">
      <PageHeader title={t.common.errorTitle} />
      <Text tone="muted">{error instanceof Error ? error.message : t.common.errorFallback}</Text>
      <div>
        <Button label={t.common.retry} onPress={() => window.location.reload()} />
      </div>
    </Page>
  );
}
