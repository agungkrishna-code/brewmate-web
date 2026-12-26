import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBlocker, useNavigate } from 'react-router';
import { LiveProfile } from '@/components/brewing/pour-profile';
import { Button, ButtonLink, IconButton } from '@/components/common/button';
import { NumberField, SelectField, TextField } from '@/components/common/field';
import { Stack } from '@/components/common/section';
import { OptionList, Sheet, SheetBack } from '@/components/common/sheet';
import { Text } from '@/components/common/text';
import { RatingFields } from '@/components/journal/rating-fields';
import { useThemeColor } from '@/components/layout/page';
import { grindSizeName } from '@/constants/brewers';
import {
  EMPTY_RATINGS,
  getStageInstructions,
  localizeProcessMethod,
  localizeRoastLevel,
  localizeStepLabel,
} from '@/constants/defaults';
import { useBrewDraft } from '@/contexts/brew-draft-context';
import { useDialog } from '@/contexts/dialog-context';
import { useSettings } from '@/contexts/settings-context';
import { useBack } from '@/hooks/use-back';
import { useBrewingTimer } from '@/hooks/use-brewing-timer';
import { useDatabase, useQuery } from '@/hooks/use-database';
import { useHaptics } from '@/hooks/use-haptics';
import { labelVars, useLabel } from '@/hooks/use-label';
import { useTranslation } from '@/hooks/use-language';
import { useWakeLock } from '@/hooks/use-wake-lock';
import { listBeans } from '@/services/beans';
import { buildTimeline, stageCue, totalWaterOfSteps } from '@/services/brewing/timeline';
import { listGrinders } from '@/services/grinders';
import { createSession } from '@/services/journal';
import type { BrewDraft, BrewRatings } from '@/types';
import { cx } from '@/utils/cx';
import { formatDuration, formatStopwatch, formatTemperature, formatWeight } from '@/utils/formatting';
import { grinderSpecs, referenceRangeLabel, startingRangeLabel, unitLabel } from '@/utils/grinder';
import { canVibrate } from '@/utils/haptics';
import s from './timer.module.css';

/** The next stage counts in over its last seconds, so there is time to lift the kettle. */
const COUNT_IN_S = 3;

export function TimerPage() {
  // Read once: the plan is cleared on the way out, while this page still shows.
  const [draft] = useState(useBrewDraft().draft);
  return draft ? <BrewingTimer draft={draft} /> : <EmptyTimer />;
}

function EmptyTimer() {
  const { t } = useTranslation();
  const label = useLabel(0);
  useThemeColor(label);
  return (
    <main className={s.root} style={labelVars(label)}>
      <title>{`${t.timer.emptyTitle} · Brewmate`}</title>
      <div className={s.empty}>
        <Text as="h1" variant="display">
          {t.timer.emptyTitle}
        </Text>
        <Text tone="labelMuted">{t.timer.emptyDesc}</Text>
        <ButtonLink label={t.timer.goToCalculator} variant="onLabel" size="lg" to="/brew" replace />
      </div>
    </main>
  );
}

function BrewingTimer({ draft }: { draft: BrewDraft }) {
  const dialog = useDialog();
  const back = useBack('/brew');
  const { clearBrew } = useBrewDraft();
  const { lang, t } = useTranslation();
  const { preferences } = useSettings();
  const [saving, setSaving] = useState(false);
  const savedRef = useRef(false);

  const stages = useMemo(() => buildTimeline(draft.steps), [draft.steps]);
  const timer = useBrewingTimer({
    stages,
    hapticsEnabled: preferences.haptics,
    soundEnabled: preferences.stageSound ?? !canVibrate,
  });
  const started = timer.status !== 'idle';
  const label = useLabel(draft.labelColor ?? 0);
  useThemeColor(label);
  useWakeLock(preferences.keepAwake && (timer.isRunning || timer.isPaused));

  // Every way out asks first once the brew has started, the browser's own "back" included.
  const blocker = useBlocker(useCallback(() => started && !savedRef.current, [started]));
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    let current = true;
    void dialog
      .confirm({
        ...(timer.isFinished
          ? {
              title: t.timer.discardTitle,
              message: t.timer.discardMsg,
              confirmLabel: t.timer.discardBrew,
              cancelLabel: t.common.back,
            }
          : {
              title: t.timer.leaveTitle,
              message: t.timer.leaveMsg,
              confirmLabel: t.timer.leave,
              cancelLabel: t.timer.keepBrewing,
            }),
        icon: 'timer',
        labelColor: draft.labelColor ?? 0,
      })
      .then((confirmed) => {
        if (!current) return;
        if (!confirmed) {
          blocker.reset();
          return;
        }
        clearBrew();
        blocker.proceed();
      });
    return () => {
      current = false;
    };
  }, [blocker, clearBrew, dialog, draft.labelColor, t, timer.isFinished]);

  // Closing or reloading the tab only allows the browser's own question.
  useEffect(() => {
    if (!started) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [started]);

  const exit = () => {
    if (!started) clearBrew();
    back();
  };

  const totalWaterG = totalWaterOfSteps(draft.steps);
  const { activeStage, nextStage } = timer;
  const addedWaterG = activeStage?.addedWaterG ?? 0;
  const countIn =
    timer.isRunning && nextStage && timer.stageRemainingS <= COUNT_IN_S
      ? Math.max(1, Math.ceil(timer.stageRemainingS))
      : null;

  // What the hands have to do beyond pouring: ice, valve and kettle.
  const cue = stageCue(stages, timer.activeIndex, draft.waterTempC);
  const cueText = [
    draft.iceG && timer.activeIndex === 0 ? t.timer.addIce(formatWeight(draft.iceG, true)) : null,
    cue.valve ? (cue.valve === 'open' ? t.timer.openValve : t.timer.closeValve) : null,
    cue.waterTempC != null ? t.timer.useWaterAt(formatTemperature(cue.waterTempC)) : null,
  ]
    .filter(Boolean)
    .join(' ');
  const nextCue = stageCue(stages, timer.activeIndex + 1, draft.waterTempC);
  const nextText = nextStage
    ? [
        t.timer.nextStageDetail(
          localizeStepLabel(nextStage.label, nextStage.kind, lang),
          nextStage.addedWaterG > 0 ? formatWeight(nextStage.targetWaterG, true) : null
        ),
        nextCue.valve && (nextCue.valve === 'open' ? t.timer.nextOpenValve : t.timer.nextCloseValve),
        nextCue.waterTempC != null && formatTemperature(nextCue.waterTempC),
      ]
        .filter(Boolean)
        .join(' · ')
    : null;

  const statusLabel =
    timer.status === 'idle'
      ? t.timer.readyWhenYouAre
      : timer.isPaused
        ? t.timer.paused
        : t.timer.stageOf(timer.activeIndex + 1, stages.length);
  const stageLabel = activeStage
    ? localizeStepLabel(activeStage.label, activeStage.kind, lang)
    : t.timer.readyLabel;

  return (
    <main className={s.root} style={labelVars(label)}>
      <title>{`${draft.recipeName} · Brewmate`}</title>
      <header className={s.header}>
        <IconButton
          icon="chevron-down"
          label={t.timer.leaveA11y}
          variant="label"
          onPress={exit}
          haptic="selection"
        />
        <Text variant="bodyStrong" lines={1}>
          {draft.recipeName}
        </Text>
      </header>

      <div className={s.body}>
        <div className={s.stage}>
          <div>
            <Text as="h1" variant="h1" aria-live="polite">
              {timer.isFinished ? t.timer.brewComplete : stageLabel}
            </Text>
            {timer.isFinished ? null : (
              <Text tone="labelMuted" tabular>
                {statusLabel}
              </Text>
            )}
          </div>

          <div>
            <Text variant="bodyStrong" tone="labelMuted">
              {timer.isFinished ? t.timer.finalWeight : t.timer.pourTo}
            </Text>
            <p className={s.target}>
              {formatWeight(timer.isFinished ? totalWaterG : (activeStage?.targetWaterG ?? 0))}
              <Text as="span" variant="h1">
                g
              </Text>
            </p>
            <Text variant="bodyStrong" tone="labelMuted" tabular>
              {timer.isFinished
                ? t.timer.completeMeta(
                    formatDuration(timer.elapsedS || timer.totalDurationS),
                    formatWeight(totalWaterG, true),
                    formatWeight(draft.coffeeDoseG, true)
                  )
                : addedWaterG > 0
                  ? t.timer.addInStage(formatWeight(addedWaterG, true))
                  : t.timer.noWaterInStage}
            </Text>
          </div>

          <LiveProfile
            stages={stages}
            height={128}
            elapsedS={timer.isFinished ? timer.totalDurationS : timer.elapsedS}
          />
        </div>

        <div className={s.side}>
          <div className={s.clocks}>
            <Clock
              title={t.timer.elapsed}
              // Rounded like the saved session, so the final time matches the journal.
              value={timer.isFinished ? formatDuration(timer.elapsedS) : formatStopwatch(timer.elapsedMs)}
            />
            {timer.isFinished ? null : (
              <Clock
                title={nextStage ? t.timer.nextIn : t.timer.remaining}
                value={countIn != null ? String(countIn) : formatDuration(timer.stageRemainingS)}
                solid={countIn != null}
              />
            )}
          </div>

          <div className={s.guidance}>
            {timer.isFinished ? (
              <Text>{t.timer.finishedInstruction}</Text>
            ) : (
              <>
                {cueText ? <Text variant="h3">{cueText}</Text> : null}
                <Text>
                  {activeStage ? getStageInstructions(lang)[activeStage.kind] : t.timer.defaultInstruction}
                </Text>
                {nextText ? (
                  <Text variant="small" tone="labelMuted" tabular>
                    {t.timer.nextStage}: {nextText}
                  </Text>
                ) : null}
              </>
            )}
          </div>

          <div className={s.controls}>
            {timer.isFinished ? (
              <>
                <Button
                  label={t.timer.saveToJournal}
                  icon="book"
                  variant="onLabel"
                  size="lg"
                  fullWidth
                  onPress={() => setSaving(true)}
                />
                <button type="button" onClick={exit} data-haptic="heavy" className={s.quiet}>
                  {t.timer.discardBrew}
                </button>
              </>
            ) : (
              <>
                <Button
                  label={
                    timer.isRunning
                      ? t.timer.pause
                      : timer.isPaused
                        ? t.timer.resume
                        : t.timer.startBrewing
                  }
                  icon={timer.isRunning ? 'pause' : 'play'}
                  variant="onLabel"
                  size="lg"
                  fullWidth
                  onPress={timer.toggle}
                />
                <div className={s.pair}>
                  <Button
                    label={t.timer.skipStage}
                    icon="skip-forward"
                    variant="onLabelQuiet"
                    disabled={!started}
                    onPress={timer.skipStage}
                  />
                  <Button
                    label={t.timer.reset}
                    icon="reset"
                    variant="onLabelQuiet"
                    disabled={!started}
                    onPress={timer.reset}
                    haptic="heavy"
                  />
                </div>
                {started ? (
                  // Finishing gives its own signal, so the press stays quiet.
                  <button type="button" onClick={timer.finish} className={s.quiet}>
                    {t.timer.finishEarly}
                  </button>
                ) : null}
              </>
            )}
          </div>
        </div>
      </div>

      {saving ? (
        <SaveSheet
          draft={draft}
          totalTimeS={Math.round(timer.elapsedS || timer.totalDurationS)}
          onClose={() => setSaving(false)}
          onSaved={() => {
            savedRef.current = true;
            clearBrew();
          }}
        />
      ) : null}
    </main>
  );
}

function Clock({ title, value, solid }: { title: string; value: string; solid?: boolean }) {
  return (
    <div className={cx(s.clock, solid && s.solid)}>
      <Text variant="small" lines={1}>
        {title}
      </Text>
      <Text variant="metricHero">{value}</Text>
    </div>
  );
}

interface SaveSheetProps {
  draft: BrewDraft;
  totalTimeS: number;
  onClose: () => void;
  /** Runs before the journal opens. */
  onSaved: () => void;
}

/** Adds coffee, grinder and tasting notes to a finished brew. */
function SaveSheet({ draft, totalTimeS, onClose, onSaved }: SaveSheetProps) {
  const db = useDatabase();
  const dialog = useDialog();
  const haptics = useHaptics();
  const navigate = useNavigate();
  const { lang, t } = useTranslation();
  const { preferences, setLastGrinderId } = useSettings();

  const [beanId, setBeanId] = useState(draft.coffeeBeanId);
  // A recipe without a grinder is brewed on the last one used, as its page shows.
  // The calculator has its own grinder field, so leaving that empty is a choice.
  const [grinderId, setGrinderId] = useState(
    draft.grinderProfileId ?? (draft.recipeId ? preferences.lastGrinderId : null)
  );
  const [grindSetting, setGrindSetting] = useState(draft.grindSetting);
  const [ratings, setRatings] = useState<BrewRatings>(EMPTY_RATINGS);
  const [notes, setNotes] = useState('');
  const [picker, setPicker] = useState<'bean' | 'grinder' | null>(null);
  const [saving, setSaving] = useState(false);

  const { data: library } = useQuery(async (database) => {
    const [beans, grinders] = await Promise.all([listBeans(database), listGrinders(database)]);
    return { beans, grinders };
  });
  const beans = library?.beans ?? [];
  const grinders = library?.grinders ?? [];
  const bean = beans.find((item) => item.id === beanId) ?? null;
  // Null when the grinder was deleted since, which a foreign key would reject.
  const grinder = grinders.find((item) => item.id === grinderId) ?? null;
  const startingAt = grinder ? startingRangeLabel(grinder, draft.grindSize, lang) : null;

  const save = async () => {
    setSaving(true);
    try {
      const id = await createSession(db, {
        brewedAt: new Date().toISOString(),
        coffeeBeanId: beanId,
        recipeId: draft.recipeId,
        recipeNameFallback: draft.recipeName,
        grinderProfileId: grinder?.id ?? null,
        grindSetting,
        coffeeDoseG: draft.coffeeDoseG,
        ratio: draft.ratio,
        waterTempC: draft.waterTempC,
        totalWaterG: totalWaterOfSteps(draft.steps) || draft.coffeeDoseG * draft.ratio,
        bloomWaterG: draft.steps.find((step) => step.kind === 'bloom')?.targetWaterG ?? null,
        totalTimeS,
        notes,
        ratings,
        steps: draft.steps,
        brewer: draft.brewer,
        grindSize: draft.grindSize,
        iceG: draft.iceG,
      });
      if (grinder) await setLastGrinderId(grinder.id);
      haptics.success();
      onSaved();
      navigate(`/journal/${id}`, { replace: true });
    } catch (caught) {
      haptics.error();
      setSaving(false);
      dialog.notify({
        title: t.timer.saveErrorTitle,
        message: caught instanceof Error ? caught.message : t.timer.tryAgain,
        tone: 'error',
      });
    }
  };

  return (
    <Sheet
      onClose={onClose}
      title={t.timer.saveSheetTitle}
      subtitle={t.timer.saveSheetSub}
      footer={
        picker ? undefined : (
          <Button
            label={t.timer.saveToJournal}
            onPress={save}
            // Saving before the lists are in would drop the grinder.
            loading={saving || !library}
            size="lg"
            fullWidth
            // Result feedback comes from the save handler.
            haptic="none"
          />
        )
      }>
      {picker === 'bean' ? (
        <>
          <SheetBack onPress={() => setPicker(null)} />
          <OptionList
            options={[
              { label: t.timer.noCoffeeOption, value: 'none', detail: t.timer.noCoffeeDetail },
              ...beans.map((item) => ({
                label: item.name,
                value: item.id,
                detail: [
                  localizeProcessMethod(item.process, lang),
                  localizeRoastLevel(item.roastLevel, lang),
                ].join(' · '),
              })),
            ]}
            selected={bean?.id ?? 'none'}
            onSelect={(value) => {
              setBeanId(value === 'none' ? null : value);
              setPicker(null);
            }}
          />
        </>
      ) : picker === 'grinder' ? (
        <>
          <SheetBack onPress={() => setPicker(null)} />
          <OptionList
            options={[
              { label: t.timer.noGrinderOption, value: 'none', detail: t.timer.noGrinderDetail },
              ...grinders.map((item) => ({
                label: item.name,
                value: item.id,
                detail: [item.brand, grinderSpecs(item, lang)].filter(Boolean).join(' · '),
              })),
            ]}
            selected={grinder?.id ?? 'none'}
            onSelect={(value) => {
              // A setting never carries over to another grinder.
              if (value !== grinder?.id) setGrindSetting(null);
              setGrinderId(value === 'none' ? null : value);
              setPicker(null);
            }}
          />
          {grinders.length === 0 ? (
            <Text variant="small" tone="muted">
              {t.timer.noGrindersHint}
            </Text>
          ) : null}
        </>
      ) : (
        <Stack>
          <SelectField
            label={t.timer.coffeeLabel}
            value={bean?.name ?? t.timer.noCoffeeSelected}
            icon="coffee"
            onPress={() => setPicker('bean')}
          />
          <SelectField
            label={t.timer.grinderLabel}
            value={grinder?.name ?? t.timer.noGrinderSelected}
            icon="disc"
            onPress={() => setPicker('grinder')}
          />
          <NumberField
            label={t.timer.grindSettingLabel}
            value={grindSetting}
            onChange={setGrindSetting}
            suffix={grinder ? unitLabel(grinder, grindSetting, lang) : undefined}
            step={0.5}
            decimals={2}
            stepper
            allowEmpty
            placeholder={t.timer.grindPlaceholder}
            hint={
              grinder
                ? startingAt
                  ? t.brew.startingHint(grindSizeName(draft.grindSize, lang) ?? '', startingAt)
                  : (referenceRangeLabel(grinder, lang) ?? undefined)
                : undefined
            }
          />
          <RatingFields ratings={ratings} onChange={setRatings} />
          <TextField
            label={t.timer.notesLabel}
            value={notes}
            onChange={setNotes}
            placeholder={t.timer.notesPlaceholder}
            multiline
            maxLength={600}
          />
        </Stack>
      )}
    </Sheet>
  );
}
