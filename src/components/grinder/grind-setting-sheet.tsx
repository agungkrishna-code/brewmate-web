import { useState } from 'react';
import { Button } from '@/components/common/button';
import { FormError } from '@/components/common/empty-state';
import { NumberField, SelectField, TextField } from '@/components/common/field';
import { Stack } from '@/components/common/section';
import { OptionList, Sheet, SheetBack, type Option } from '@/components/common/sheet';
import { Text } from '@/components/common/text';
import { localizeProcessMethod, localizeRoastLevel } from '@/constants/defaults';
import { useSettings } from '@/contexts/settings-context';
import { useDatabase } from '@/hooks/use-database';
import { useHaptics } from '@/hooks/use-haptics';
import { useTranslation } from '@/hooks/use-language';
import { saveGrindSetting } from '@/services/grinders';
import type { BrewRecipeSummary, CoffeeBeanWithStats, GrinderProfile } from '@/types';
import { formatRatio, formatWeight } from '@/utils/formatting';
import { clicksForSetting, referenceRangeLabel, settingDetail, unitLabel } from '@/utils/grinder';

interface GrindSettingSheetProps {
  onClose: () => void;
  onSaved: () => void;
  grinders: GrinderProfile[];
  beans: CoffeeBeanWithStats[];
  recipes: BrewRecipeSummary[];
  /** Locks the grinder when opened from a grinder's own page. */
  fixedGrinderId?: string;
}

type PickerMode = 'grinder' | 'bean' | 'recipe' | null;

/** Mount it to open it. */
export function GrindSettingSheet({
  onClose,
  onSaved,
  grinders,
  beans,
  recipes,
  fixedGrinderId,
}: GrindSettingSheetProps) {
  const haptics = useHaptics();
  const db = useDatabase();
  const { lang, t } = useTranslation();
  const { preferences, setLastGrinderId } = useSettings();

  const initialGrinder =
    fixedGrinderId ??
    grinders.find((item) => item.id === preferences.lastGrinderId)?.id ??
    grinders[0]?.id ??
    '';
  const [grinderId, setGrinderId] = useState(initialGrinder);
  const [setting, setSetting] = useState<number | null>(null);
  const [beanId, setBeanId] = useState<string | null>(null);
  const [recipeId, setRecipeId] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [picker, setPicker] = useState<PickerMode>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const grinder = grinders.find((item) => item.id === grinderId) ?? null;
  const bean = beans.find((item) => item.id === beanId) ?? null;
  const recipe = recipes.find((item) => item.id === recipeId) ?? null;

  const save = async () => {
    if (!grinder) {
      haptics.error();
      setError(t.grinder.sheetChooseGrinderErr);
      return;
    }
    if (setting == null || setting <= 0) {
      haptics.error();
      setError(t.grinder.sheetEnterSettingErr);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await saveGrindSetting(db, {
        grinderProfileId: grinder.id,
        coffeeBeanId: beanId,
        recipeId,
        settingValue: setting,
        clicks: clicksForSetting(grinder, setting),
        notes: notes || null,
      });
      await setLastGrinderId(grinder.id);
      // Saved: confirm with the success pulse, not the button tap.
      haptics.success();
      onSaved();
      onClose();
    } catch (caught) {
      haptics.error();
      setError(caught instanceof Error ? caught.message : t.grinder.sheetSaveErr);
    } finally {
      setSaving(false);
    }
  };

  const options: Option<string>[] =
    picker === 'grinder'
      ? grinders.map((item) => ({
          label: item.name,
          value: item.id,
          detail: item.brand,
        }))
      : picker === 'bean'
        ? [
            { label: t.grinder.noCoffee, value: 'none', detail: t.grinder.noCoffeeDetail },
            ...beans.map((item) => ({
              label: item.name,
              value: item.id,
              detail: [
                localizeProcessMethod(item.process, lang),
                localizeRoastLevel(item.roastLevel, lang),
              ]
                .filter(Boolean)
                .join(' · '),
            })),
          ]
        : picker === 'recipe'
          ? [
              { label: t.grinder.noRecipe, value: 'none' },
              ...recipes.map((item) => ({
                label: item.name,
                value: item.id,
                detail: `${formatWeight(item.coffeeDoseG, true)} · ${formatRatio(item.ratio)}`,
              })),
            ]
          : [];

  const pick = (value: string) => {
    if (picker === 'grinder') {
      if (value !== grinderId) setSetting(null);
      setGrinderId(value);
    }
    if (picker === 'bean') setBeanId(value === 'none' ? null : value);
    if (picker === 'recipe') setRecipeId(value === 'none' ? null : value);
    setPicker(null);
  };

  const currentValue =
    picker === 'grinder' ? grinderId : picker === 'bean' ? (beanId ?? 'none') : (recipeId ?? 'none');
  const publishedRef = grinder ? referenceRangeLabel(grinder, lang) : null;

  return (
    <Sheet
      onClose={onClose}
      title={picker ? t.grinder.sheetChooseTitle : t.grinder.sheetTitle}
      subtitle={picker ? undefined : t.grinder.sheetSub}
      footer={
        picker ? undefined : (
          <Button
            label={t.grinder.sheetSaveBtn}
            onPress={save}
            loading={saving}
            size="lg"
            fullWidth
            // Result feedback comes from the save handler.
            haptic="none"
          />
        )
      }>
      {picker ? (
        <>
          <SheetBack onPress={() => setPicker(null)} />
          {options.length === 0 ? (
            <Text variant="small" tone="muted">
              {t.grinder.nothingToChoose}
            </Text>
          ) : null}
          <OptionList options={options} selected={currentValue} onSelect={pick} />
        </>
      ) : (
        <Stack>
          <SelectField
            label={t.journal.grinder}
            value={grinder?.name ?? t.grinder.chooseGrinder}
            icon="disc"
            disabled={Boolean(fixedGrinderId)}
            onPress={() => setPicker('grinder')}
          />
          <NumberField
            label={t.brew.grindSetting}
            value={setting}
            onChange={setSetting}
            suffix={grinder ? unitLabel(grinder, setting, lang) : undefined}
            step={0.5}
            decimals={2}
            stepper
            allowEmpty
            placeholder={t.brew.grindPlaceholder}
            hint={
              grinder
                ? [
                    setting != null ? settingDetail(grinder, setting, lang) : null,
                    publishedRef ? t.grinder.publishedPrefix(publishedRef) : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : undefined
            }
          />
          <SelectField
            label={t.journal.coffee}
            value={bean?.name ?? t.grinder.noCoffee}
            icon="coffee"
            onPress={() => setPicker('bean')}
          />
          <SelectField
            label={t.tabs.recipes}
            value={recipe?.name ?? t.grinder.noRecipe}
            icon="book-open"
            onPress={() => setPicker('recipe')}
          />
          <TextField
            label={t.journal.notes}
            value={notes}
            onChange={setNotes}
            placeholder={t.grinder.sheetNotesPlaceholder}
            multiline
            maxLength={300}
          />
          <FormError message={error} />
        </Stack>
      )}
    </Sheet>
  );
}
