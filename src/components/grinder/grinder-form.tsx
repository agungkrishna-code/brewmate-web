import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/common/button';
import { FormError } from '@/components/common/empty-state';
import { NumberField, SelectField, TextField } from '@/components/common/field';
import { Columns, Section, Stack } from '@/components/common/section';
import { OptionSheet } from '@/components/common/sheet';
import { ActionBar, Page, PageHeader } from '@/components/layout/page';
import { EMPTY_GRINDER_DRAFT } from '@/constants/defaults';
import { useSettings } from '@/contexts/settings-context';
import { useBack } from '@/hooks/use-back';
import { useDatabase } from '@/hooks/use-database';
import { useHaptics } from '@/hooks/use-haptics';
import { useTranslation } from '@/hooks/use-language';
import { createGrinder, updateGrinder } from '@/services/grinders';
import type { GrinderDraft, GrinderProfile, GrinderSettingUnit } from '@/types';
import { validateGrinder, type GrinderErrorKey, type ValidationErrors } from '@/utils/validation';

/** Manual entry for grinders outside the catalogue, and the editor for saved ones. */
export function GrinderForm({ grinder }: { grinder?: GrinderProfile }) {
  const haptics = useHaptics();
  const db = useDatabase();
  const navigate = useNavigate();
  const back = useBack(grinder ? `/grinders/${grinder.id}` : '/grinder');
  const { lang, t } = useTranslation();
  const { setLastGrinderId } = useSettings();

  const [draft, setDraft] = useState<GrinderDraft>(grinder ?? EMPTY_GRINDER_DRAFT);
  const [unitSheet, setUnitSheet] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors<GrinderErrorKey>>({});
  const [saveError, setSaveError] = useState<string | null>(null);

  const change = (patch: Partial<GrinderDraft>) =>
    setDraft((current) => ({ ...current, ...patch }));

  // A range the user has rewritten is no longer the maker's or a tester's.
  const changeRange = (patch: Pick<Partial<GrinderDraft>, 'referenceMin' | 'referenceMax'>) =>
    change({ ...patch, referenceSource: null });

  const save = async () => {
    const nextErrors = validateGrinder(draft, lang);
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      haptics.error();
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      if (grinder) {
        await updateGrinder(db, grinder.id, draft);
        haptics.success();
        back();
      } else {
        await setLastGrinderId(await createGrinder(db, draft));
        haptics.success();
        navigate('/grinder', { replace: true });
      }
    } catch (caught) {
      haptics.error();
      setSaveError(caught instanceof Error ? caught.message : t.grinder.saveError);
      setSaving(false);
    }
  };

  const message = saveError ?? Object.values(errors).find(Boolean);
  const unitExample: Record<GrinderSettingUnit, string> = {
    clicks: t.grinder.clicksExample,
    dial: t.grinder.dialExample,
    rotations: t.grinder.rotationsExample,
  };

  const title = grinder ? t.grinder.editTitle : t.grinder.customTitle;

  return (
    <Page title={title} width="form">
      <PageHeader
        title={title}
        subtitle={grinder ? undefined : t.grinder.customSubtitle}
        back={grinder ? `/grinders/${grinder.id}` : '/grinders/new'}
      />
      <FormError message={message} />

      <Stack>
        <TextField
          label={t.grinder.grinderName}
          value={draft.name}
          onChange={(name) => change({ name })}
          placeholder={t.grinder.grinderNamePlaceholder}
          error={errors.name}
          required
          maxLength={60}
        />
        <TextField
          label={t.grinder.brand}
          value={draft.brand}
          onChange={(brand) => change({ brand })}
          placeholder={t.grinder.brandPlaceholder}
          maxLength={40}
        />
        <SelectField
          label={t.grinder.howYouEnter}
          value={unitExample[draft.settingUnit]}
          icon="sliders"
          // Recipes, brews and saved settings all store values in this unit.
          disabled={Boolean(grinder)}
          hint={grinder ? t.grinder.unitLocked : undefined}
          onPress={() => setUnitSheet(true)}
        />
      </Stack>

      <Section title={t.grinder.manufacturerRef} subtitle={t.grinder.manufacturerRefSub}>
        <Columns>
          <NumberField
            label={t.grinder.from}
            value={draft.referenceMin}
            onChange={(referenceMin) => changeRange({ referenceMin })}
            step={0.5}
            decimals={2}
            stepper
            allowEmpty
            placeholder="–"
            error={errors.referenceRange}
          />
          <NumberField
            label={t.grinder.to}
            value={draft.referenceMax}
            onChange={(referenceMax) => changeRange({ referenceMax })}
            step={0.5}
            decimals={2}
            stepper
            allowEmpty
            placeholder="–"
          />
        </Columns>
      </Section>

      <Section title={t.grinder.adjustmentSection} subtitle={t.grinder.adjustmentSub}>
        <Stack>
          <Columns>
            <NumberField
              label={t.grinder.clicksPerRotation}
              value={draft.clicksPerRotation || null}
              onChange={(value) => change({ clicksPerRotation: value ?? 0 })}
              decimals={0}
              allowEmpty
              placeholder="–"
              error={errors.clicksPerRotation}
            />
            <NumberField
              label={t.grinder.micronsPerClick}
              value={draft.micronsPerClick || null}
              onChange={(value) => change({ micronsPerClick: value ?? 0 })}
              suffix="µm"
              decimals={1}
              allowEmpty
              placeholder="–"
              error={errors.micronsPerClick}
            />
          </Columns>
          {draft.settingUnit === 'dial' ? (
            <NumberField
              label={t.grinder.clicksPerNumber}
              value={draft.clicksPerNumber}
              onChange={(clicksPerNumber) => change({ clicksPerNumber })}
              decimals={1}
              allowEmpty
              placeholder="–"
              hint={t.grinder.clicksPerNumberHint}
              error={errors.clicksPerNumber}
            />
          ) : null}
          {draft.settingUnit === 'clicks' ? (
            <NumberField
              label={t.grinder.macroStepsLabel}
              value={draft.macroStepsPerRotation}
              onChange={(macroStepsPerRotation) => change({ macroStepsPerRotation })}
              decimals={0}
              allowEmpty
              placeholder="–"
              hint={t.grinder.macroStepsHint}
            />
          ) : null}
        </Stack>
      </Section>

      {grinder ? null : (
        <Section title={t.grinder.notesSection}>
          <TextField
            label={t.grinder.notesLabel}
            value={draft.notes ?? ''}
            onChange={(notes) => change({ notes })}
            placeholder={t.grinder.notesPlaceholder}
            multiline
            maxLength={400}
          />
        </Section>
      )}

      <ActionBar>
        <Button
          label={t.grinder.saveGrinder}
          onPress={save}
          loading={saving}
          size="lg"
          fullWidth
          // Result feedback comes from the save handler.
          haptic="none"
        />
      </ActionBar>

      <OptionSheet<GrinderSettingUnit>
        open={unitSheet}
        onClose={() => setUnitSheet(false)}
        title={t.grinder.settingUnitSheetTitle}
        subtitle={t.grinder.settingUnitSheetSub}
        options={[
          { label: t.grinder.clicksFromZero, value: 'clicks', detail: t.grinder.clicksDetail },
          { label: t.grinder.dialNumber, value: 'dial', detail: t.grinder.dialDetail },
          { label: t.grinder.dialRotations, value: 'rotations', detail: t.grinder.rotationsDetail },
        ]}
        selected={draft.settingUnit}
        onSelect={(settingUnit) => change({ settingUnit })}
      />
    </Page>
  );
}
