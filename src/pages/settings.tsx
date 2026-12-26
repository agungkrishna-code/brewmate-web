import { useRef, useState, type ChangeEvent } from 'react';
import { Button, SegmentedControl } from '@/components/common/button';
import { SwitchRow } from '@/components/common/field';
import { RowLink } from '@/components/common/row-link';
import { Card, Section, Stack } from '@/components/common/section';
import { MetricStrip } from '@/components/common/stat';
import { Text } from '@/components/common/text';
import { Page, PageHeader } from '@/components/layout/page';
import { APP_VERSION, getDisclaimers } from '@/constants/defaults';
import type { ThemePreference } from '@/constants/theme';
import { useDialog } from '@/contexts/dialog-context';
import { useSettings } from '@/contexts/settings-context';
import { useDatabase, useQuery } from '@/hooks/use-database';
import { useHaptics } from '@/hooks/use-haptics';
import { useTranslation } from '@/hooks/use-language';
import type { LanguagePreference } from '@/i18n';
import { BackupFileError, downloadBackup, importBackupJson } from '@/services/backup';
import { canVibrate } from '@/utils/haptics';
import { playStageChange, unlockSound } from '@/utils/stage-sound';
import s from './settings.module.css';

export function SettingsPage() {
  const dialog = useDialog();
  const haptics = useHaptics();
  const db = useDatabase();
  const { lang, t } = useTranslation();
  const disclaimers = getDisclaimers(lang);
  const {
    preferences,
    setThemeMode,
    setLanguage,
    setHaptics,
    setStageSound,
    setKeepAwake,
    reload: reloadSettings,
  } = useSettings();
  const [busy, setBusy] = useState<'export' | 'import' | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: counts, reload } = useQuery((database) =>
    database.getFirstAsync<{ beans: number; recipes: number; sessions: number }>(
      `SELECT (SELECT COUNT(*) FROM coffee_beans) AS beans,
              (SELECT COUNT(*) FROM brew_recipes) AS recipes,
              (SELECT COUNT(*) FROM brew_sessions) AS sessions`
    )
  );

  const exportData = async () => {
    setBusy('export');
    try {
      await downloadBackup(db);
    } catch (caught) {
      haptics.error();
      dialog.notify({
        title: t.settings.exportFailedTitle,
        message: caught instanceof Error ? caught.message : t.settings.exportFailedMsg,
        tone: 'error',
      });
    } finally {
      setBusy(null);
    }
  };

  const importData = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setBusy('import');
    try {
      const summary = await importBackupJson(db, await file.text());
      await reloadSettings();
      reload();
      haptics.success();
      dialog.notify({
        title: t.settings.restoreSuccessTitle,
        message: t.settings.restoreSuccessMsg(summary.total),
        tone: 'success',
      });
    } catch (caught) {
      haptics.error();
      const problem = caught instanceof BackupFileError ? caught.problem : null;
      dialog.notify({
        title: t.settings.importFailedTitle,
        message:
          problem === 'notJson'
            ? t.settings.importNotJson
            : problem === 'notBackup'
              ? t.settings.importNotBackup
              : t.settings.importFailedMsg,
        tone: 'error',
      });
    } finally {
      // Otherwise choosing the same file again would not count as a change.
      input.value = '';
      setBusy(null);
    }
  };

  return (
    <Page title={t.settings.title} width="form">
      <PageHeader title={t.settings.title} subtitle={t.settings.subtitle} back="/" inSideNav />

      <Section title={t.settings.appearance}>
        <SegmentedControl<ThemePreference>
          label={t.settings.appearance}
          value={preferences.themeMode}
          onChange={setThemeMode}
          options={[
            { label: t.settings.themeSystem, value: 'system' },
            { label: t.settings.themeLight, value: 'light' },
            { label: t.settings.themeDark, value: 'dark' },
          ]}
        />
      </Section>

      <Section title={t.settings.language} subtitle={t.settings.languageSubtitle}>
        <SegmentedControl<LanguagePreference>
          label={t.settings.language}
          value={preferences.language}
          onChange={setLanguage}
          options={[
            { label: t.settings.langSystem, value: 'system' },
            { label: t.settings.langEn, value: 'en' },
            { label: t.settings.langId, value: 'id' },
          ]}
        />
      </Section>

      <Section title={t.settings.brewing}>
        <Card rows>
          <SwitchRow
            icon="smartphone"
            label={t.settings.keepAwake}
            description={t.settings.keepAwakeDesc}
            value={preferences.keepAwake}
            onChange={setKeepAwake}
          />
          <SwitchRow
            icon="timer"
            label={t.settings.stageSound}
            description={t.settings.stageSoundDesc}
            value={preferences.stageSound ?? !canVibrate}
            onChange={(on) => {
              void setStageSound(on);
              if (!on) return;
              unlockSound();
              playStageChange();
            }}
          />
          {canVibrate ? (
            <SwitchRow
              icon="activity"
              label={t.settings.haptics}
              description={t.settings.hapticsDesc}
              value={preferences.haptics}
              onChange={setHaptics}
            />
          ) : null}
        </Card>
      </Section>

      <Section title={t.settings.library}>
        <RowLink
          to="/beans"
          lead="coffee"
          title={t.settings.coffeeBeans}
          description={t.settings.coffeeBeansSub(counts?.beans ?? 0)}
        />
      </Section>

      <Section title={t.settings.learn} subtitle={t.settings.learnSub}>
        <div className={s.links}>
          <RowLink
            to="/guide"
            lead="book-open"
            title={t.settings.brewGuide}
            description={t.settings.brewGuideDesc}
          />
          <RowLink
            to="/guide/dial-in-grind"
            lead="sliders"
            title={t.settings.dialInGrind}
            description={t.settings.dialInGrindDesc}
          />
          <RowLink
            to="/guide/taste-troubleshooting"
            lead="alert-circle"
            title={t.settings.tasteTroubleshooting}
            description={t.settings.tasteTroubleshootingDesc}
          />
        </div>
      </Section>

      <Section title={t.settings.backup} subtitle={t.settings.backupSub}>
        <MetricStrip
          items={[
            { value: String(counts?.beans ?? 0), label: t.settings.coffeesStat },
            { value: String(counts?.recipes ?? 0), label: t.settings.recipesStat },
            { value: String(counts?.sessions ?? 0), label: t.settings.brewsStat },
          ]}
        />
        <div className={s.buttons}>
          <Button
            label={t.settings.exportBtn}
            icon="download"
            variant="secondary"
            onPress={exportData}
            loading={busy === 'export'}
          />
          <Button
            label={t.settings.restoreBtn}
            icon="upload"
            variant="secondary"
            onPress={() => fileRef.current?.click()}
            loading={busy === 'import'}
          />
        </div>
        <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={importData} />
        <Text variant="caption" tone="faint">
          {disclaimers.offline}
        </Text>
      </Section>

      <Section title={t.settings.about}>
        <Stack>
          <Card>
            <div className={s.about}>
              <Text variant="bodyStrong">Brewmate</Text>
              <Text variant="caption" tone="muted" tabular>
                v{APP_VERSION}
              </Text>
            </div>
            <Text variant="small" tone="muted">
              {t.settings.aboutText}
            </Text>
          </Card>
          <Text variant="caption" tone="faint">
            {disclaimers.starterRecipes} {disclaimers.credits}
          </Text>
        </Stack>
      </Section>
    </Page>
  );
}
