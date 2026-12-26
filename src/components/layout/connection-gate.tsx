import { useSyncExternalStore, type ReactNode } from 'react';
import { DatabaseProvider } from '@/contexts/database-context';
import { connectionStore, takeOverDatabase, type ConnectionProblem } from '@/database/connection';
import { detectDeviceLanguage, getTranslations, type TranslationDict } from '@/i18n';
import { Button, Spinner } from '../common/button';
import { Text } from '../common/text';
import s from './connection-gate.module.css';

function problemText(t: TranslationDict, problem: ConnectionProblem) {
  const { connection } = t;
  if (problem === 'unsupported') {
    return { title: connection.unsupportedTitle, body: connection.unsupportedBody };
  }
  if (problem === 'failed') {
    return { title: connection.failedTitle, body: connection.failedBody, action: t.common.retry };
  }
  return { title: connection.busyTitle, body: connection.busyBody, action: connection.useHere };
}

/** Shows the app once this tab has the database, or says why it does not. */
export function ConnectionGate({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(connectionStore.subscribe, connectionStore.getSnapshot);

  if (state.status === 'ready') return <DatabaseProvider value={state.db}>{children}</DatabaseProvider>;
  if (state.status === 'opening') {
    return (
      <div className={s.opening}>
        <Spinner />
      </div>
    );
  }

  // The language setting is in the database, so this follows the browser.
  const text = problemText(getTranslations(detectDeviceLanguage()), state.status);
  return (
    <main className={s.screen}>
      <Text as="h1" variant="display">
        {text.title}
      </Text>
      <Text tone="muted">{text.body}</Text>
      {state.status === 'failed' && state.message ? (
        <Text variant="caption" tone="faint">
          {state.message}
        </Text>
      ) : null}
      {text.action ? <Button label={text.action} size="lg" onPress={takeOverDatabase} /> : null}
    </main>
  );
}
