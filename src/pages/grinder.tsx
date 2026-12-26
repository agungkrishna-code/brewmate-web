import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { Button, IconButton, IconLink } from '@/components/common/button';
import { EmptyState } from '@/components/common/empty-state';
import { NumberField, TextField } from '@/components/common/field';
import { Card, Columns, DataList, DataRow, Section, Stack } from '@/components/common/section';
import { Text } from '@/components/common/text';
import { GrindSettingRow } from '@/components/grinder/grind-setting-row';
import { GrindSettingSheet } from '@/components/grinder/grind-setting-sheet';
import { DetailState } from '@/components/layout/detail-state';
import { Page, PageHeader, Split } from '@/components/layout/page';
import { getDisclaimers } from '@/constants/defaults';
import { useDialog } from '@/contexts/dialog-context';
import { useSettings } from '@/contexts/settings-context';
import { useBack } from '@/hooks/use-back';
import { useDatabase, useQuery } from '@/hooks/use-database';
import { useHaptics } from '@/hooks/use-haptics';
import { useTranslation } from '@/hooks/use-language';
import { listBeans } from '@/services/beans';
import {
  deleteGrinder,
  deleteGrindSetting,
  getGrinder,
  listGrinders,
  listGrindSettings,
  updateGrinder,
} from '@/services/grinders';
import { listRecipeSummaries } from '@/services/recipes';
import type { GrinderDraft, GrinderProfile } from '@/types';
import { referenceRangeLabel, unitLabel } from '@/utils/grinder';
import { validateGrinder } from '@/utils/validation';

export function GrinderPage() {
  const { id = '' } = useParams();
  return <GrinderDetail key={id} grinderId={id} />;
}

function GrinderDetail({ grinderId }: { grinderId: string }) {
  const dialog = useDialog();
  const db = useDatabase();
  const back = useBack('/grinder');
  const { lang, t } = useTranslation();
  const { preferences, setLastGrinderId } = useSettings();
  const [sheetOpen, setSheetOpen] = useState(false);

  const query = useQuery(async (database) => {
    const grinder = await getGrinder(database, grinderId);
    if (!grinder) return null;
    const [settings, beans, recipes, grinders] = await Promise.all([
      listGrindSettings(database, grinder.id),
      listBeans(database),
      listRecipeSummaries(database),
      listGrinders(database),
    ]);
    return { grinder, settings, beans, recipes, grinders };
  });
  const { data, reload } = query;

  if (!data) {
    return (
      <DetailState
        query={query}
        title={t.grinder.title}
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

  const { grinder, settings, beans, recipes, grinders } = data;

  const confirmDeleteGrinder = async () => {
    const confirmed = await dialog.confirm({
      title: t.grinder.deleteGrinderTitle,
      message: t.grinder.deleteGrinderMsg,
      confirmLabel: t.common.delete,
    });
    if (!confirmed) return;
    await deleteGrinder(db, grinder.id);
    if (preferences.lastGrinderId === grinder.id) await setLastGrinderId(null);
    back();
  };

  const confirmDeleteSetting = async (settingId: string) => {
    const confirmed = await dialog.confirm({
      title: t.grinder.deleteSettingTitle,
      message: t.grinder.deleteSettingMsg,
      confirmLabel: t.common.delete,
    });
    if (!confirmed) return;
    await deleteGrindSetting(db, settingId);
    reload();
  };

  const published = referenceRangeLabel(grinder, lang);
  const referenceNote =
    grinder.referenceNote ??
    (published == null
      ? t.grinder.noPublishedNote
      : grinder.referenceSource === 'maker'
        ? t.grinder.sourceMaker
        : grinder.referenceSource === 'tested'
          ? t.grinder.sourceTested
          : t.grinder.sourceOwn);

  return (
    <Page title={grinder.name}>
      <PageHeader
        title={grinder.name}
        subtitle={grinder.brand}
        back="/grinder"
        actions={
          <>
            <IconLink icon="edit" label={t.grinder.editA11y} to={`/grinders/custom?id=${grinder.id}`} />
            <IconButton icon="trash" label={t.grinder.deleteGrinderA11y} onPress={confirmDeleteGrinder} />
          </>
        }
      />

      <Split
        side="start"
        aside={
          <>
            <DataList>
              {grinder.micronsPerClick > 0 ? (
                <DataRow label={t.grinder.adjustmentPerClick} value={`${grinder.micronsPerClick} µm`} emphasis />
              ) : null}
              {grinder.clicksPerRotation > 0 ? (
                <DataRow label={t.grinder.clicksPerRotation} value={grinder.clicksPerRotation} emphasis />
              ) : null}
              {grinder.settingUnit === 'dial' && grinder.clicksPerNumber ? (
                <DataRow label={t.grinder.clicksPerNumber} value={grinder.clicksPerNumber} />
              ) : null}
              {grinder.macroStepsPerRotation ? (
                <DataRow label={t.grinder.macroStepsPerRotation} value={grinder.macroStepsPerRotation} />
              ) : null}
              <DataRow
                label={t.grinder.settingUnit}
                value={
                  grinder.settingUnit === 'rotations'
                    ? t.grinder.dialRotations
                    : grinder.settingUnit === 'dial'
                      ? t.grinder.dialNumber
                      : t.grinder.clicksFromZero
                }
              />
            </DataList>
            <Section title={t.grinder.publishedRefSection}>
              <Card>
                <Text variant="bodyStrong" tabular>
                  {published ?? t.grinder.noPublishedRange}
                </Text>
                <Text variant="small" tone="muted">
                  {referenceNote}
                </Text>
              </Card>
            </Section>
          </>
        }>
        <CalibrationForm grinder={grinder} onSaved={reload} />

        <Section
          title={t.grinder.savedSettings}
          subtitle={t.grinder.savedSettingsCount(settings.length)}
          actionLabel={t.common.add}
          onAction={() => setSheetOpen(true)}>
          {settings.length > 0 ? (
            <Stack>
              {settings.map((setting) => (
                <GrindSettingRow
                  key={setting.id}
                  setting={setting}
                  grinder={grinder}
                  onDelete={() => confirmDeleteSetting(setting.id)}
                />
              ))}
            </Stack>
          ) : (
            <EmptyState
              compact
              icon="bookmark"
              title={t.grinder.nothingSavedYet}
              description={t.grinder.nothingSavedDesc}
              actionLabel={t.grinder.saveSettingBtn}
              onAction={() => setSheetOpen(true)}
            />
          )}
        </Section>
      </Split>

      {sheetOpen ? (
        <GrindSettingSheet
          onClose={() => setSheetOpen(false)}
          onSaved={reload}
          grinders={grinders}
          fixedGrinderId={grinder.id}
          beans={beans}
          recipes={recipes}
        />
      ) : null}
    </Page>
  );
}

function CalibrationForm({
  grinder,
  onSaved,
}: {
  grinder: GrinderProfile;
  onSaved: () => void;
}) {
  const db = useDatabase();
  const dialog = useDialog();
  const haptics = useHaptics();
  const { lang, t } = useTranslation();
  const [preferredMin, setPreferredMin] = useState<number | null>(grinder.preferredMin);
  const [preferredMax, setPreferredMax] = useState<number | null>(grinder.preferredMax);
  const [notes, setNotes] = useState(grinder.notes ?? '');
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [savedFlash, setSavedFlash] = useState(false);
  const [saving, setSaving] = useState(false);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, []);

  const save = async () => {
    const draft: GrinderDraft = {
      ...grinder,
      preferredMin,
      preferredMax,
      notes: notes.trim() || null,
    };
    const errors = validateGrinder(draft, lang);
    if (errors.preferredRange) {
      haptics.error();
      setRangeError(errors.preferredRange);
      return;
    }
    setRangeError(null);
    setSaving(true);
    try {
      await updateGrinder(db, grinder.id, draft);
      haptics.success();
      setSavedFlash(true);
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      flashTimerRef.current = setTimeout(() => setSavedFlash(false), 1800);
      onSaved();
    } catch (caught) {
      haptics.error();
      dialog.notify({
        title: t.grinder.saveError,
        message: caught instanceof Error ? caught.message : t.timer.tryAgain,
        tone: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section title={t.grinder.yourCalibration} subtitle={t.grinder.yourCalibrationSub}>
      <Stack>
        <Columns>
          <NumberField
            label={t.grinder.from}
            value={preferredMin}
            onChange={setPreferredMin}
            suffix={unitLabel(grinder, preferredMin, lang)}
            step={0.5}
            decimals={2}
            stepper
            allowEmpty
            placeholder="–"
            error={rangeError ?? undefined}
          />
          <NumberField
            label={t.grinder.to}
            value={preferredMax}
            onChange={setPreferredMax}
            suffix={unitLabel(grinder, preferredMax, lang)}
            step={0.5}
            decimals={2}
            stepper
            allowEmpty
            placeholder="–"
          />
        </Columns>
        <TextField
          label={t.grinder.calibrationNotes}
          value={notes}
          onChange={setNotes}
          placeholder={t.grinder.calibrationNotesPlaceholder}
          multiline
          maxLength={400}
        />
        <div>
          <Button
            label={savedFlash ? t.common.saved : t.grinder.saveCalibration}
            icon={savedFlash ? 'check' : 'save'}
            variant="secondary"
            onPress={save}
            loading={saving}
            // Result feedback comes from the save handler.
            haptic="none"
          />
        </div>
        <Text variant="caption" tone="faint">
          {getDisclaimers(lang).grinder}
        </Text>
      </Stack>
    </Section>
  );
}
