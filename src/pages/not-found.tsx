import { ButtonLink } from '@/components/common/button';
import { Text } from '@/components/common/text';
import { Page, PageHeader } from '@/components/layout/page';
import { useTranslation } from '@/hooks/use-language';

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <Page title={t.notFound.title} width="form">
      <PageHeader title={t.notFound.title} />
      <Text tone="muted">{t.notFound.body}</Text>
      <div>
        <ButtonLink label={t.notFound.backHome} to="/" replace />
      </div>
    </Page>
  );
}
