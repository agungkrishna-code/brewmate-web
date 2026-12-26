import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { PlanInputs } from '@/components/brewing/plan-inputs';
import { LiveProfile, ProfileAxis } from '@/components/brewing/pour-profile';
import { StageEditor } from '@/components/brewing/stage-editor';
import { Button } from '@/components/common/button';
import { FormError } from '@/components/common/empty-state';
import { NumberField, SelectField, SwitchRow, TextField } from '@/components/common/field';
import { LabelCard } from '@/components/common/label-card';
import { LabelColorPicker } from '@/components/common/label-color-picker';
import { Section, Stack } from '@/components/common/section';
import { OptionSheet } from '@/components/common/sheet';
import { Text } from '@/components/common/text';
import { ActionBar, Page, PageHeader, Split } from '@/components/layout/page';
import { grindSizeName } from '@/constants/brewers';
import { getDisclaimers, localizeStarterRecipe } from '@/constants/defaults';
import { useBack } from '@/hooks/use-back';
import { useBrewPlan } from '@/hooks/use-brew-plan';
import { useDatabase, useQuery } from '@/hooks/use-database';
import { useHaptics } from '@/hooks/use-haptics';
import { useLabel } from '@/hooks/use-label';
import { useTranslation } from '@/hooks/use-language';
import { buildTimeline } from '@/services/brewing/timeline';
import { listGrinders } from '@/services/grinders';
import { createRecipe, updateRecipe } from '@/services/recipes';
import type { BrewRecipe, BrewSetup, PourStep, RecipeDraft } from '@/types';
import { formatDuration } from '@/utils/formatting';
import { grinderSpecs, referenceRangeLabel, startingRangeLabel, unitLabel } from '@/utils/grinder';
import { validateRecipe, type RecipeErrorKey, type ValidationErrors } from '@/utils/validation';

export interface RecipePrefill extends BrewSetup {
  name?: string;
  description?: string;
  coffeeDoseG: number;
  ratio: number;
  waterTempC: number;
  bloomMultiplier: number;
  bloomDurationS: number;
  grinderProfileId: string | null;
  grindSetting: number | null;
  notes?: string;
  steps: PourStep[];
}

interface RecipeFormProps {
  initialRecipe?: BrewRecipe | null;
  prefill?: RecipePrefill | null;
}

function seedFromPrefill(prefill: RecipePrefill): BrewRecipe {
  const lastStep = prefill.steps[prefill.steps.length - 1];
  return {
    id: 'prefill',
    name: prefill.name ?? '',
    description: prefill.description ?? null,
    coffeeDoseG: prefill.coffeeDoseG,
    ratio: prefill.ratio,
    totalWaterG: lastStep?.targetWaterG ?? Math.round(prefill.coffeeDoseG * prefill.ratio * 10) / 10,
    waterTempC: prefill.waterTempC,
    bloomMultiplier: prefill.bloomMultiplier,
    bloomDurationS: prefill.bloomDurationS,
    grinderProfileId: prefill.grinderProfileId,
    grindSetting: prefill.grindSetting,
    targetTimeS: 0,
    notes: prefill.notes ?? null,
    isFavorite: false,
    isStarter: false,
    author: null,
    source: null,
    brewer: prefill.brewer,
    grindSize: prefill.grindSize,
    iceG: prefill.iceG,
    labelColor: null,
    createdAt: '',
    updatedAt: '',
    steps: prefill.steps,
  };
}

export function RecipeForm({ initialRecipe, prefill }: RecipeFormProps) {
  const haptics = useHaptics();
  const db = useDatabase();
  const { lang, t } = useTranslation();
  const navigate = useNavigate();
  const back = useBack(initialRecipe ? `/recipes/${initialRecipe.id}` : '/recipes');
  const disclaimers = getDisclaimers(lang);

  const seed = useMemo(() => {
    if (initialRecipe) return initialRecipe;
    if (prefill) return seedFromPrefill(prefill);
    return null;
  }, [initialRecipe, prefill]);

  const plan = useBrewPlan(seed);
  const { data: grinders } = useQuery(async (database) => listGrinders(database));
  const grinderList = grinders ?? [];

  const [name, setName] = useState(initialRecipe?.name ?? prefill?.name ?? '');
  // Starter texts are stored in English and shown in the app's language.
  const [shown] = useState(() => (initialRecipe ? localizeStarterRecipe(initialRecipe, lang) : null));
  const [description, setDescription] = useState(shown?.description ?? prefill?.description ?? '');
  const [notes, setNotes] = useState(shown?.notes ?? prefill?.notes ?? '');
  const [isFavorite, setIsFavorite] = useState(initialRecipe?.isFavorite ?? false);
  const [labelColor, setLabelColor] = useState<number | null>(initialRecipe?.labelColor ?? null);
  const label = useLabel(labelColor);
  const [grinderId, setGrinderId] = useState<string | null>(
    initialRecipe?.grinderProfileId ?? prefill?.grinderProfileId ?? null
  );
  const [grindSetting, setGrindSetting] = useState<number | null>(
    initialRecipe?.grindSetting ?? prefill?.grindSetting ?? null
  );
  const [grinderSheetOpen, setGrinderSheetOpen] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors<RecipeErrorKey>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const grinder = grinderList.find((item) => item.id === grinderId) ?? null;
  const isEditing = Boolean(initialRecipe);
  const startingAt = grinder ? startingRangeLabel(grinder, plan.grindSize, lang) : null;

  const save = async () => {
    const nextErrors = validateRecipe(
      {
        name,
        coffeeDoseG: plan.doseG,
        ratio: plan.ratio,
        waterTempC: plan.tempC,
        bloomMultiplier: plan.bloomMultiplier,
        bloomDurationS: plan.bloomDurationS,
        steps: plan.steps,
        totalWaterG: plan.totalWaterG,
      },
      lang
    );
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      // Validation failed: buzz distinct from the tap so the user looks up.
      haptics.error();
      return;
    }

    const draft: RecipeDraft = {
      name: name.trim(),
      // An untouched starter text goes back in English, so it still follows the language.
      description:
        shown && description === shown.description ? (initialRecipe?.description ?? '') : description,
      coffeeDoseG: plan.doseG,
      ratio: plan.ratio,
      waterTempC: plan.tempC,
      bloomMultiplier: plan.bloomMultiplier,
      bloomDurationS: plan.bloomDurationS,
      grinderProfileId: grinderId,
      grindSetting,
      notes: shown && notes === shown.notes ? (initialRecipe?.notes ?? '') : notes,
      isFavorite,
      author: initialRecipe?.author ?? null,
      source: initialRecipe?.source ?? null,
      brewer: plan.brewer,
      grindSize: plan.grindSize,
      iceG: plan.iceG,
      labelColor,
      steps: plan.steps,
    };

    setSaving(true);
    setSaveError(null);
    try {
      if (initialRecipe) {
        await updateRecipe(db, initialRecipe.id, draft);
        haptics.success();
        back();
      } else {
        const id = await createRecipe(db, draft);
        haptics.success();
        navigate(`/recipes/${id}`, { replace: true });
      }
    } catch (caught) {
      haptics.error();
      setSaveError(caught instanceof Error ? caught.message : t.recipeForm.saveError);
      setSaving(false);
    }
  };

  const title = isEditing ? t.recipeForm.editTitle : t.recipeForm.newTitle;
  const stepErrors = [errors.steps, errors.bloomMultiplier, errors.bloomDurationS].filter(Boolean).join(' ');

  return (
    <Page title={title}>
      <PageHeader
        title={title}
        subtitle={t.recipeForm.subtitle(
          formatDuration(plan.totalTimeS),
          plan.pours.length,
          Math.round(plan.bloomWaterG * 10) / 10
        )}
        back={initialRecipe ? `/recipes/${initialRecipe.id}` : '/recipes'}
      />
      <Split
        side="end"
        aside={
          <>
            <LabelCard label={label}>
              <LiveProfile stages={buildTimeline(plan.steps)} height={96} />
              <ProfileAxis totalWaterG={plan.totalWaterG} durationS={plan.totalTimeS} />
            </LabelCard>
            <FormError message={saveError ?? Object.values(errors).find(Boolean)} />
            <ActionBar>
              <Button
                label={isEditing ? t.recipeForm.saveChanges : t.recipeForm.createRecipe}
                onPress={save}
                loading={saving}
                size="lg"
                fullWidth
                // Result feedback comes from the save handler.
                haptic="none"
              />
            </ActionBar>
          </>
        }>
        <Section title={t.recipeForm.basics}>
          <Stack>
            <TextField
              label={t.recipeForm.recipeName}
              value={name}
              onChange={setName}
              placeholder={t.recipeForm.recipeNamePlaceholder}
              error={errors.name}
              required
              maxLength={60}
            />
            <TextField
              label={t.recipeForm.shortDesc}
              value={description}
              onChange={setDescription}
              placeholder={t.recipeForm.shortDescPlaceholder}
              multiline
              maxLength={140}
            />
            <LabelColorPicker value={labelColor} onChange={setLabelColor} />
          </Stack>
        </Section>

        <Section title={t.recipeForm.coffeeAndWater}>
          <PlanInputs plan={plan} errors={errors} />
        </Section>

        <Section title={t.recipeForm.bloomAndPours} subtitle={t.recipeForm.bloomAndPoursSub}>
          <Stack>
            {stepErrors ? (
              <Text variant="caption" tone="danger">
                {stepErrors}
              </Text>
            ) : null}
            <StageEditor plan={plan} />
          </Stack>
        </Section>

        <Section title={t.recipeForm.grinder} subtitle={t.recipeForm.grinderSub}>
          <Stack>
            <SelectField
              label={t.recipeForm.grinderModel}
              value={grinder?.name ?? t.recipeForm.noGrinderSelected}
              icon="disc"
              onPress={() => setGrinderSheetOpen(true)}
              hint={t.recipeForm.grinderHint}
            />
            <NumberField
              label={t.recipeForm.grindSetting}
              value={grindSetting}
              onChange={setGrindSetting}
              suffix={grinder ? unitLabel(grinder, grindSetting, lang) : undefined}
              step={0.5}
              decimals={2}
              stepper
              allowEmpty
              placeholder={t.recipeForm.grindPlaceholder}
              hint={
                grinder
                  ? startingAt
                    ? t.brew.startingHint(grindSizeName(plan.grindSize, lang) ?? '', startingAt)
                    : (referenceRangeLabel(grinder, lang) ?? undefined)
                  : undefined
              }
            />
            {grinder ? (
              <div>
                <Button
                  label={t.recipeForm.clearGrinder}
                  variant="ghost"
                  onPress={() => {
                    setGrinderId(null);
                    setGrindSetting(null);
                  }}
                />
              </div>
            ) : null}
          </Stack>
        </Section>

        <Section title={t.recipeForm.notes}>
          <Stack>
            <TextField
              label={t.recipeForm.personalNotes}
              value={notes}
              onChange={setNotes}
              placeholder={t.recipeForm.personalNotesPlaceholder}
              multiline
              maxLength={600}
            />
            <SwitchRow
              label={t.recipeForm.favouriteLabel}
              description={t.recipeForm.favouriteDesc}
              value={isFavorite}
              onChange={setIsFavorite}
            />
            <Text variant="caption" tone="faint">
              {disclaimers.starterRecipes}
            </Text>
          </Stack>
        </Section>
      </Split>

      <OptionSheet
        open={grinderSheetOpen}
        onClose={() => setGrinderSheetOpen(false)}
        title={t.recipeForm.grinderModel}
        options={[
          {
            label: t.recipeForm.noGrinderOption,
            value: 'none',
            detail: t.recipeForm.noGrinderOptionDetail,
          },
          ...grinderList.map((item) => ({
            label: item.name,
            value: item.id,
            detail: [item.brand, grinderSpecs(item, lang)].filter(Boolean).join(' · '),
          })),
        ]}
        selected={grinderId ?? 'none'}
        onSelect={(value) => {
          if (value === 'none') {
            setGrinderId(null);
            setGrindSetting(null);
            return;
          }
          if (value !== grinderId) setGrindSetting(null);
          setGrinderId(value);
        }}
      />
    </Page>
  );
}
