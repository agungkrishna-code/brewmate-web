import { useState } from 'react';
import { Button } from '@/components/common/button';
import { Chip, ChipRow } from '@/components/common/chip';
import { FormError } from '@/components/common/empty-state';
import { SelectField, SwitchRow, TextField } from '@/components/common/field';
import { LabelColorPicker } from '@/components/common/label-color-picker';
import { Columns, Section, Stack } from '@/components/common/section';
import { OptionSheet } from '@/components/common/sheet';
import { ActionBar, Page, PageHeader } from '@/components/layout/page';
import {
  PROCESS_METHODS,
  ROAST_LEVELS,
  localizeProcessMethod,
  localizeRoastLevel,
} from '@/constants/defaults';
import { useDialog } from '@/contexts/dialog-context';
import { useBack } from '@/hooks/use-back';
import { useDatabase } from '@/hooks/use-database';
import { useHaptics } from '@/hooks/use-haptics';
import { useTranslation } from '@/hooks/use-language';
import { createBean, deleteBean, setBeanArchived, updateBean } from '@/services/beans';
import type { CoffeeBeanWithStats, ProcessMethod, RoastLevel } from '@/types';
import { formatRoastDate, parseIsoDateOnly, todayIsoDate } from '@/utils/formatting';
import { validateBean, type BeanErrorKey, type ValidationErrors } from '@/utils/validation';

interface BeanFormProps {
  initialBean?: CoffeeBeanWithStats | null;
}

export function BeanForm({ initialBean }: BeanFormProps) {
  const dialog = useDialog();
  const haptics = useHaptics();
  const db = useDatabase();
  const back = useBack('/beans');
  const { lang, t } = useTranslation();

  const [name, setName] = useState(initialBean?.name ?? '');
  const [origin, setOrigin] = useState(initialBean?.origin ?? '');
  const [country, setCountry] = useState(initialBean?.country ?? '');
  const [region, setRegion] = useState(initialBean?.region ?? '');
  const [farm, setFarm] = useState(initialBean?.farm ?? '');
  const [variety, setVariety] = useState(initialBean?.variety ?? '');
  const [process, setProcess] = useState<ProcessMethod>(initialBean?.process ?? 'Washed');
  const [roastLevel, setRoastLevel] = useState<RoastLevel>(initialBean?.roastLevel ?? 'Light');
  const [roastDate, setRoastDate] = useState(initialBean?.roastDate ?? '');
  const [tastingNotes, setTastingNotes] = useState(initialBean?.tastingNotes ?? '');
  const [notes, setNotes] = useState(initialBean?.notes ?? '');
  const [labelColor, setLabelColor] = useState<number | null>(initialBean?.labelColor ?? null);
  const [archived, setArchived] = useState(initialBean?.isArchived ?? false);
  const [processSheet, setProcessSheet] = useState(false);
  const [roastSheet, setRoastSheet] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors<BeanErrorKey>>({});
  const [error, setError] = useState<string | null>(null);

  const isEditing = Boolean(initialBean);

  const save = async () => {
    const draft = {
      name,
      origin,
      country,
      region,
      farm,
      variety,
      process,
      roastLevel,
      roastDate: roastDate.trim() || null,
      tastingNotes,
      notes,
      labelColor,
    };
    const errors = validateBean(draft, lang);
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) {
      haptics.error();
      setError(Object.values(errors).filter(Boolean).join(' '));
      return;
    }

    setSaving(true);
    setError(null);
    try {
      if (initialBean) {
        await updateBean(db, initialBean.id, draft);
        if (archived !== initialBean.isArchived) {
          await setBeanArchived(db, initialBean.id, archived);
        }
      } else {
        await createBean(db, draft);
      }
      haptics.success();
      back();
    } catch (caught) {
      haptics.error();
      setError(caught instanceof Error ? caught.message : t.beans.saveError);
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!initialBean) return;
    const confirmed = await dialog.confirm({
      title: t.beans.deleteTitle,
      message: t.beans.deleteMsg,
      confirmLabel: t.common.delete,
      labelColor: initialBean.labelColor,
    });
    if (!confirmed) return;
    await deleteBean(db, initialBean.id);
    back();
  };

  const title = isEditing ? t.beans.editTitle : t.beans.newTitle;

  return (
    <Page title={initialBean?.name ?? title} width="form">
      <PageHeader title={title} subtitle={initialBean?.name ?? t.beans.newSubtitle} back="/beans" />
      <FormError message={error} />

      <Stack>
        <TextField
          label={t.beans.coffeeName}
          value={name}
          onChange={setName}
          placeholder={t.beans.coffeeNamePlaceholder}
          error={fieldErrors.name}
          required
          maxLength={80}
        />
        <LabelColorPicker value={labelColor} onChange={setLabelColor} />
      </Stack>

      <Section title={t.beans.originSection} subtitle={t.beans.originSectionSub}>
        <Stack>
          <Columns>
            <TextField
              label={t.beans.country}
              value={country}
              onChange={setCountry}
              placeholder={t.beans.countryPlaceholder}
              maxLength={50}
            />
            <TextField
              label={t.beans.region}
              value={region}
              onChange={setRegion}
              placeholder={t.beans.regionPlaceholder}
              maxLength={50}
            />
          </Columns>
          <Columns>
            <TextField
              label={t.beans.farm}
              value={farm}
              onChange={setFarm}
              placeholder={t.common.optional}
              maxLength={60}
            />
            <TextField
              label={t.beans.variety}
              value={variety}
              onChange={setVariety}
              placeholder={t.beans.varietyPlaceholder}
              maxLength={60}
            />
          </Columns>
          <TextField
            label={t.beans.originLabel}
            value={origin}
            onChange={setOrigin}
            placeholder={t.beans.originPlaceholder}
            hint={t.beans.originHint}
            maxLength={80}
          />
        </Stack>
      </Section>

      <Section title={t.beans.processingSection}>
        <Stack>
          <SelectField
            label={t.beans.processingMethod}
            value={localizeProcessMethod(process, lang)}
            icon="droplets"
            onPress={() => setProcessSheet(true)}
          />
          <SelectField
            label={t.beans.roastLevel}
            value={localizeRoastLevel(roastLevel, lang)}
            icon="flame"
            onPress={() => setRoastSheet(true)}
          />
          <TextField
            type="date"
            label={t.beans.roastDate}
            value={roastDate}
            onChange={setRoastDate}
            error={fieldErrors.roastDate}
            hint={
              parseIsoDateOnly(roastDate)
                ? t.beans.roastedPrefix(formatRoastDate(roastDate, lang))
                : t.beans.roastDateHint
            }
          />
          <ChipRow>
            <Chip label={t.common.today} onPress={() => setRoastDate(todayIsoDate())} />
            {roastDate ? <Chip label={t.common.clear} icon="close" onPress={() => setRoastDate('')} /> : null}
          </ChipRow>
        </Stack>
      </Section>

      <Section title={t.beans.tasteSection}>
        <Stack>
          <TextField
            label={t.beans.tastingNotes}
            value={tastingNotes}
            onChange={setTastingNotes}
            placeholder={t.beans.tastingNotesPlaceholder}
            multiline
            maxLength={400}
          />
          <TextField
            label={t.beans.personalNotes}
            value={notes}
            onChange={setNotes}
            placeholder={t.beans.personalNotesPlaceholder}
            multiline
            maxLength={600}
          />
        </Stack>
      </Section>

      {isEditing ? (
        <Section title={t.beans.manageSection}>
          <Stack>
            <SwitchRow
              label={t.beans.archiveLabel}
              description={t.beans.archiveDesc}
              value={archived}
              onChange={setArchived}
            />
            <div>
              <Button label={t.beans.deleteBtn} icon="trash" variant="danger" onPress={confirmDelete} />
            </div>
          </Stack>
        </Section>
      ) : null}

      <ActionBar>
        <Button
          label={isEditing ? t.beans.saveChanges : t.beans.addCoffeeBtn}
          onPress={save}
          loading={saving}
          size="lg"
          fullWidth
          // Result feedback comes from the save handler.
          haptic="none"
        />
      </ActionBar>

      <OptionSheet<ProcessMethod>
        open={processSheet}
        onClose={() => setProcessSheet(false)}
        title={t.beans.processingMethod}
        options={PROCESS_METHODS.map((method) => ({
          label: localizeProcessMethod(method, lang),
          value: method,
        }))}
        selected={process}
        onSelect={setProcess}
      />
      <OptionSheet<RoastLevel>
        open={roastSheet}
        onClose={() => setRoastSheet(false)}
        title={t.beans.roastLevel}
        options={ROAST_LEVELS.map((level) => ({
          label: localizeRoastLevel(level, lang),
          value: level,
        }))}
        selected={roastLevel}
        onSelect={setRoastLevel}
      />
    </Page>
  );
}
