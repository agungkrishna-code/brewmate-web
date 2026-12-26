import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Facts } from '@/components/brewing/facts';
import { LiveProfile, ProfileAxis } from '@/components/brewing/pour-profile';
import { StageList } from '@/components/brewing/stage-list';
import { Button, IconButton } from '@/components/common/button';
import { TextField } from '@/components/common/field';
import { Icon } from '@/components/common/icon';
import { RatingBar } from '@/components/common/rating';
import { Card, DataList, DataRow, Section, Stack } from '@/components/common/section';
import { Sheet } from '@/components/common/sheet';
import { Text } from '@/components/common/text';
import { RatingFields } from '@/components/journal/rating-fields';
import { DetailState } from '@/components/layout/detail-state';
import { ActionBar, LabelHeader, Page, Split } from '@/components/layout/page';
import { brewerName, grindSizeName } from '@/constants/brewers';
import { EMPTY_RATINGS, getRatingCategories } from '@/constants/defaults';
import { useBrewDraft } from '@/contexts/brew-draft-context';
import { useDialog } from '@/contexts/dialog-context';
import { useBack } from '@/hooks/use-back';
import { useDatabase, useQuery } from '@/hooks/use-database';
import { useHaptics } from '@/hooks/use-haptics';
import { useLabel } from '@/hooks/use-label';
import { useTranslation } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';
import { buildTimeline, timelineDuration } from '@/services/brewing/timeline';
import { calculateBrew } from '@/services/calculator/v60';
import { getGrinder } from '@/services/grinders';
import { deleteSession, getSession, updateSessionReview } from '@/services/journal';
import type { BrewRatings, BrewSessionDetail } from '@/types';
import {
  formatDateTime,
  formatDuration,
  formatRating,
  formatRatio,
  formatTemperature,
  formatWeight,
} from '@/utils/formatting';
import { formatSetting } from '@/utils/grinder';
import s from './record.module.css';

export function SessionPage() {
  const { id = '' } = useParams();
  return <SessionDetail key={id} sessionId={id} />;
}

function SessionDetail({ sessionId }: { sessionId: string }) {
  const theme = useTheme();
  const dialog = useDialog();
  const db = useDatabase();
  const navigate = useNavigate();
  const back = useBack('/journal');
  const { lang, t } = useTranslation();
  const { beginBrew } = useBrewDraft();
  const [reviewing, setReviewing] = useState(false);

  const query = useQuery(async (database) => {
    const session = await getSession(database, sessionId);
    if (!session) return null;
    const grinder = session.grinderProfileId
      ? await getGrinder(database, session.grinderProfileId)
      : null;
    return { session, grinder };
  });
  const { data, reload } = query;
  const label = useLabel(data?.session.labelColor);

  if (!data) {
    return (
      <DetailState
        query={query}
        title={t.journal.title}
        back="/journal"
        loadingLabel={t.journal.loadingSingle}
        notFound={{
          title: t.journal.notFoundTitle,
          description: t.journal.notFoundDesc,
          actionLabel: t.journal.backToJournal,
        }}
      />
    );
  }

  const { session, grinder } = data;
  const timeline = buildTimeline(session.steps);
  const title = session.beanNameSnapshot ?? session.recipeNameSnapshot ?? t.journal.defaultSessionTitle;
  const rated = Object.values(session.ratings ?? {}).filter((value): value is number => value != null);
  const average = rated.length > 0 ? rated.reduce((sum, value) => sum + value, 0) / rated.length : null;

  const confirmDelete = async () => {
    const confirmed = await dialog.confirm({
      title: t.journal.deleteTitle,
      message: t.journal.deleteMsg,
      confirmLabel: t.common.delete,
      labelColor: session.labelColor,
    });
    if (!confirmed) return;
    await deleteSession(db, session.id);
    back();
  };

  const brewAgain = () => {
    const bloomMultiplier =
      session.bloomWaterG != null && session.coffeeDoseG > 0
        ? Math.round((session.bloomWaterG / session.coffeeDoseG) * 100) / 100
        : 3;
    const bloomDurationS = session.steps[0]?.durationS ?? 45;
    beginBrew({
      recipeId: session.recipeId,
      recipeName: session.recipeNameSnapshot ?? t.journal.rebrewName,
      coffeeDoseG: session.coffeeDoseG,
      ratio: session.ratio,
      waterTempC: session.waterTempC,
      bloomMultiplier,
      bloomDurationS,
      steps:
        session.steps.length > 0
          ? session.steps
          : calculateBrew({
              doseG: session.coffeeDoseG,
              ratio: session.ratio,
              bloomMultiplier,
              bloomDurationS,
              pourCount: 3,
              drawdownDurationS: 45,
            }).steps,
      grinderProfileId: session.grinderProfileId,
      grindSetting: session.grindSetting,
      coffeeBeanId: session.coffeeBeanId,
      notes: '',
      labelColor: session.labelColor,
      brewer: session.brewer,
      grindSize: session.grindSize,
      iceG: session.iceG,
      source: 'recipe',
    });
    navigate('/brewing/timer');
  };

  return (
    <Page title={title} label={label}>
      <Split
        side="start"
        aside={
          <>
            <LabelHeader
              label={label}
              back="/journal"
              actions={
                <IconButton
                  icon="trash"
                  variant="label"
                  label={t.journal.deleteSessionA11y}
                  onPress={confirmDelete}
                />
              }>
              <div className={s.titleRow}>
                <div className={s.grow}>
                  <Text as="h1" variant="display">
                    {title}
                  </Text>
                  <Text variant="small" tone="labelMuted" tabular>
                    {formatDateTime(session.brewedAt, lang)}
                  </Text>
                  {session.beanNameSnapshot && session.recipeNameSnapshot ? (
                    <Text variant="small" tone="labelMuted">
                      {t.journal.brewedWith(session.recipeNameSnapshot)}
                    </Text>
                  ) : null}
                </div>
                <div
                  role="img"
                  aria-label={`${t.journal.tastingScore}: ${
                    average != null ? formatRating(average) : t.journal.notRated
                  }`}
                  className={s.score}>
                  {average != null ? (
                    <>
                      <Text variant="metricHero">{formatRating(average)}</Text>
                      <Icon name="star" filled />
                    </>
                  ) : (
                    <Text variant="small" tone="labelMuted">
                      {t.journal.notRated}
                    </Text>
                  )}
                </div>
              </div>
              {timeline.length > 0 ? (
                <>
                  <LiveProfile stages={timeline} height={104} className={s.profile} />
                  <ProfileAxis totalWaterG={session.totalWaterG} durationS={timelineDuration(timeline)} />
                </>
              ) : null}
              <div className={s.facts}>
                <Facts
                  items={[
                    { label: t.common.dose, value: formatWeight(session.coffeeDoseG), unit: 'g' },
                    { label: t.common.water, value: formatWeight(session.totalWaterG), unit: 'g' },
                    { label: t.common.ratio, value: formatRatio(session.ratio) },
                    { label: t.common.time, value: formatDuration(session.totalTimeS) },
                  ]}
                />
              </div>
            </LabelHeader>
            <ActionBar>
              <Button label={t.journal.brewAgain} icon="repeat" size="lg" onPress={brewAgain} fullWidth />
            </ActionBar>
          </>
        }>
        <Section
          title={t.journal.cupProfile}
          actionLabel={t.common.edit}
          onAction={() => setReviewing(true)}>
          <Card>
            <Stack>
              {getRatingCategories(lang).map((category) => (
                <RatingBar
                  key={category.key}
                  label={category.label}
                  value={session.ratings?.[category.key] ?? null}
                  // Whichever shade of the label stands out on the card.
                  color={label.isDark === (theme.mode === 'dark') ? label.profile : label.bg}
                />
              ))}
            </Stack>
          </Card>
        </Section>

        <Section title={t.journal.brewDetails}>
          <DataList>
            <DataRow label={t.journal.coffee} value={session.beanNameSnapshot ?? t.common.notRecorded} />
            <DataRow
              label={t.journal.grinder}
              value={
                session.grinderNameSnapshot && grinder
                  ? `${session.grinderNameSnapshot} · ${
                      session.grindSetting != null
                        ? formatSetting(grinder, session.grindSetting, lang)
                        : t.journal.noSetting
                    }`
                  : (session.grinderNameSnapshot ?? t.common.notRecorded)
              }
            />
            {session.brewer ? (
              <DataRow label={t.recipes.dripper} value={brewerName(session.brewer, lang)} />
            ) : null}
            {session.grindSize ? (
              <DataRow label={t.recipes.grindSize} value={grindSizeName(session.grindSize, lang)} />
            ) : null}
            {session.iceG != null ? (
              <DataRow label={t.recipes.ice} value={formatWeight(session.iceG, true)} />
            ) : null}
            <DataRow label={t.journal.waterTemp} value={formatTemperature(session.waterTempC)} />
            <DataRow
              label={t.journal.bloomWater}
              value={session.bloomWaterG != null ? formatWeight(session.bloomWaterG, true) : '–'}
            />
            <DataRow label={t.journal.totalBrewTime} value={formatDuration(session.totalTimeS)} />
            <DataRow label={t.journal.stages} value={timeline.length} />
          </DataList>
        </Section>

        {timeline.length > 0 ? (
          <Section title={t.journal.stageBreakdown}>
            <StageList stages={timeline} label={label} waterTempC={session.waterTempC} />
          </Section>
        ) : null}

        {session.notes ? (
          <Section title={t.journal.notes}>
            <Card>
              <Text className={s.notes}>{session.notes}</Text>
            </Card>
          </Section>
        ) : null}
      </Split>

      {reviewing ? (
        <ReviewSheet
          session={session}
          onClose={() => setReviewing(false)}
          onSaved={() => {
            setReviewing(false);
            reload();
          }}
        />
      ) : null}
    </Page>
  );
}

interface ReviewSheetProps {
  session: BrewSessionDetail;
  onClose: () => void;
  onSaved: () => void;
}

function ReviewSheet({ session, onClose, onSaved }: ReviewSheetProps) {
  const db = useDatabase();
  const dialog = useDialog();
  const haptics = useHaptics();
  const { t } = useTranslation();
  const [ratings, setRatings] = useState<BrewRatings>(session.ratings ?? EMPTY_RATINGS);
  const [notes, setNotes] = useState(session.notes ?? '');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await updateSessionReview(db, session.id, notes, ratings);
      haptics.success();
      onSaved();
    } catch (caught) {
      haptics.error();
      setSaving(false);
      dialog.notify({
        title: t.journal.reviewSaveErr,
        message: caught instanceof Error ? caught.message : t.timer.tryAgain,
        tone: 'error',
      });
    }
  };

  return (
    <Sheet
      onClose={onClose}
      title={t.journal.reviewTitle}
      subtitle={t.journal.reviewSub}
      footer={
        <Button
          label={t.journal.saveReview}
          onPress={save}
          loading={saving}
          size="lg"
          fullWidth
          // Result feedback comes from the save handler.
          haptic="none"
        />
      }>
      <Stack>
        <RatingFields ratings={ratings} onChange={setRatings} hints />
        <TextField
          label={t.journal.whatStoodOut}
          value={notes}
          onChange={setNotes}
          placeholder={t.journal.reviewNotesPlaceholder}
          multiline
          maxLength={600}
        />
      </Stack>
    </Sheet>
  );
}
