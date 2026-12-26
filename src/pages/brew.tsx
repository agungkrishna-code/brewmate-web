import { useState } from 'react';
import { useNavigate } from 'react-router';
import { PlanInputs } from '@/components/brewing/plan-inputs';
import { LiveProfile, ProfileAxis } from '@/components/brewing/pour-profile';
import { StageEditor } from '@/components/brewing/stage-editor';
import { Button, IconButton } from '@/components/common/button';
import { Chip } from '@/components/common/chip';
import { ErrorState } from '@/components/common/empty-state';
import { NumberField, SelectField } from '@/components/common/field';
import { LabelCard } from '@/components/common/label-card';
import { GuideLink } from '@/components/common/row-link';
import { Section, Stack } from '@/components/common/section';
import { OptionSheet } from '@/components/common/sheet';
import { Text } from '@/components/common/text';
import { ActionBar, Page, PageHeader, Split } from '@/components/layout/page';
import type { RecipePrefill } from '@/components/recipes/recipe-form';
import { grindSizeName } from '@/constants/brewers';
import { useBrewDraft } from '@/contexts/brew-draft-context';
import { useCalculator } from '@/contexts/calculator-context';
import { useDialog } from '@/contexts/dialog-context';
import { useSettings } from '@/contexts/settings-context';
import { useQuery } from '@/hooks/use-database';
import { useHaptics } from '@/hooks/use-haptics';
import { useLabel } from '@/hooks/use-label';
import { useTranslation } from '@/hooks/use-language';
import { buildTimeline } from '@/services/brewing/timeline';
import { listGrinders } from '@/services/grinders';
import type { GrinderProfile } from '@/types';
import { formatDuration, formatRatio, formatWeight } from '@/utils/formatting';
import {
  clicksForSetting,
  grinderSpecs,
  referenceRangeLabel,
  referenceStatus,
  settingDetail,
  startingRangeLabel,
  unitLabel,
} from '@/utils/grinder';
import { validateRecipe } from '@/utils/validation';
import s from './brew.module.css';

export function BrewPage() {
  const dialog = useDialog();
  const haptics = useHaptics();
  const navigate = useNavigate();
  const { lang, t } = useTranslation();
  const { plan, grinderId: pickedGrinderId, setGrinderId, grindSetting, setGrindSetting } = useCalculator();
  const { beginBrew } = useBrewDraft();
  const { preferences, setLastGrinderId } = useSettings();
  const [grinderSheetOpen, setGrinderSheetOpen] = useState(false);
  const label = useLabel(0);

  const { data, error, reload } = useQuery(listGrinders, { remember: 'calculator-grinders' });
  const grinders = data ?? [];
  // Looked up in the list, so a grinder deleted meanwhile is never brewed with.
  const grinder =
    grinders.find((item) => item.id === pickedGrinderId) ??
    grinders.find((item) => item.id === preferences.lastGrinderId) ??
    grinders[0] ??
    null;
  const grinderId = grinder?.id ?? null;
  const noGrinders = data != null && grinders.length === 0;

  const setup = {
    coffeeDoseG: plan.doseG,
    ratio: plan.ratio,
    waterTempC: plan.tempC,
    bloomMultiplier: plan.bloomMultiplier,
    bloomDurationS: plan.bloomDurationS,
    steps: plan.steps,
  };
  const shared = {
    ...setup,
    grinderProfileId: grinderId,
    grindSetting: grinder ? grindSetting : null,
    notes: '',
    brewer: plan.brewer,
    grindSize: plan.grindSize,
    iceG: plan.iceG,
  };

  const start = () => {
    // Fields report what is typed before leaving them clamps it, so an
    // impossible plan can get this far.
    const name = t.brew.calculatorBrewName;
    const problem = Object.values(
      validateRecipe({ name, ...setup, totalWaterG: plan.totalWaterG }, lang)
    ).find(Boolean);
    if (problem) {
      haptics.warning();
      dialog.notify({ title: t.brew.checkPlanTitle, message: problem, tone: 'info' });
      return;
    }
    if (grinderId) setLastGrinderId(grinderId).catch(() => undefined);
    beginBrew({
      ...shared,
      recipeId: null,
      recipeName: name,
      coffeeBeanId: null,
      labelColor: null,
      source: 'calculator',
    });
    navigate('/brewing/timer');
  };

  const saveAsRecipe = () => {
    navigate('/recipes/new', { state: { prefill: shared satisfies RecipePrefill } });
  };

  return (
    <Page title={t.brew.title}>
      <PageHeader
        title={t.brew.title}
        subtitle={t.brew.subtitle}
        actions={
          <>
            <IconButton
              icon="reset"
              label={t.brew.resetA11y}
              onPress={() => {
                plan.reset();
                setGrindSetting(null);
              }}
              haptic="heavy"
            />
            <IconButton icon="book" label={t.brew.saveRecipeA11y} onPress={saveAsRecipe} />
          </>
        }
      />
      <Split
        side="end"
        aside={
          <>
            <LabelCard label={label}>
              <Text variant="metricHero">{formatWeight(plan.totalWaterG, true)}</Text>
              <Text variant="small" tone="labelMuted" tabular>
                {t.brew.summaryLine(
                  formatWeight(plan.doseG, true),
                  formatRatio(plan.ratio),
                  formatWeight(plan.bloomWaterG, true),
                  plan.pours.length
                )}
              </Text>
              <LiveProfile stages={buildTimeline(plan.steps)} height={104} className={s.profile} />
              <ProfileAxis totalWaterG={plan.totalWaterG} durationS={plan.totalTimeS} />
            </LabelCard>
            <ActionBar>
              <div className={s.time}>
                <Text variant="caption" tone="faint">
                  {t.brew.totalTime}
                </Text>
                <Text variant="metric">{formatDuration(plan.totalTimeS)}</Text>
              </div>
              <Button label={t.brew.startBrewing} icon="play" size="lg" onPress={start} />
            </ActionBar>
          </>
        }>
        <Section title={t.brew.coffeeAndWater} subtitle={t.brew.coffeeAndWaterSub}>
          <PlanInputs plan={plan} />
        </Section>

        <Section title={t.brew.bloomAndPours} subtitle={t.brew.bloomAndPoursSub}>
          <StageEditor plan={plan} />
        </Section>

        <Section title={t.brew.grinderSection} subtitle={t.brew.grinderSectionSub}>
          <Stack>
            {error && !data ? <ErrorState message={error} onRetry={reload} /> : null}
            <SelectField
              label={t.brew.grinderModel}
              value={grinder?.name ?? (noGrinders ? t.brew.addGrinder : t.brew.chooseGrinder)}
              icon="disc"
              hint={grinder ? undefined : t.brew.pickGrinderHint}
              onPress={() => (noGrinders ? navigate('/grinders/new') : setGrinderSheetOpen(true))}
            />
            {grinder ? <GrindSetting grinder={grinder} /> : null}
          </Stack>
        </Section>

        <GuideLink title={t.brew.guideTitle} description={t.brew.guideSubtitle} to="/guide/water-and-ratio" />
      </Split>

      <OptionSheet
        open={grinderSheetOpen}
        onClose={() => setGrinderSheetOpen(false)}
        title={t.brew.grinderModel}
        subtitle={t.brew.grinderSheetSub}
        options={grinders.map((item) => ({
          label: item.name,
          value: item.id,
          detail: [item.brand, grinderSpecs(item, lang)].filter(Boolean).join(' · '),
        }))}
        selected={grinderId}
        onSelect={(value) => {
          // A setting never carries over to another grinder.
          if (value !== grinderId) setGrindSetting(null);
          setGrinderId(value);
          setLastGrinderId(value).catch(() => undefined);
        }}
      />
    </Page>
  );
}

function GrindSetting({ grinder }: { grinder: GrinderProfile }) {
  const { lang, t } = useTranslation();
  const { plan, grindSetting, setGrindSetting } = useCalculator();
  const startingAt = startingRangeLabel(grinder, plan.grindSize, lang);
  const publishedRef = referenceRangeLabel(grinder, lang);
  const clicks = clicksForSetting(grinder, grindSetting);
  const status = {
    inside: t.brew.withinRange,
    below: t.brew.finerThanRange,
    above: t.brew.coarserThanRange,
    unknown: null,
  }[referenceStatus(grinder, grindSetting)];

  return (
    <>
      <NumberField
        label={t.brew.grindSetting}
        value={grindSetting}
        onChange={setGrindSetting}
        suffix={unitLabel(grinder, grindSetting, lang)}
        step={0.5}
        decimals={2}
        stepper
        allowEmpty
        placeholder={t.brew.grindPlaceholder}
        hint={[
          grindSetting != null ? settingDetail(grinder, grindSetting, lang) : null,
          startingAt
            ? t.brew.startingHint(grindSizeName(plan.grindSize, lang) ?? '', startingAt)
            : publishedRef
              ? t.brew.publishedReference(publishedRef)
              : t.brew.noPublishedReference,
        ]
          .filter(Boolean)
          .join(' · ')}
      />
      {grindSetting != null ? (
        <div className={s.clear}>
          <Text variant="caption" tone="muted" tabular>
            {[clicks != null ? t.brew.clicksOnGrinder(clicks, grinder.name) : null, status]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          <Chip label={t.common.clear} icon="close" onPress={() => setGrindSetting(null)} />
        </div>
      ) : null}
    </>
  );
}
