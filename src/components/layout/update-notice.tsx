import { useRegisterSW } from 'virtual:pwa-register/react';
import { useTranslation } from '@/hooks/use-language';
import { Button, IconButton } from '../common/button';
import { Text } from '../common/text';
import s from './shell.module.css';

/** Offers a new version once it has been downloaded. Not shown on the timer. */
export function UpdateNotice() {
  const { t } = useTranslation();
  const {
    needRefresh: [ready, setReady],
    updateServiceWorker,
  } = useRegisterSW();

  if (!ready) return null;
  return (
    <div role="status" className={s.update}>
      <Text variant="small">{t.nav.updateReady}</Text>
      <Button label={t.nav.updateNow} onPress={() => void updateServiceWorker(true)} />
      <IconButton icon="close" label={t.common.close} variant="plain" onPress={() => setReady(false)} />
    </div>
  );
}
