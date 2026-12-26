import type { ReactNode } from 'react';
import { hasValve } from '@/constants/brewers';
import { MAX_POUR_STAGES } from '@/constants/defaults';
import type { BrewPlan } from '@/hooks/use-brew-plan';
import { useTranslation } from '@/hooks/use-language';
import type { ValveState } from '@/types';
import { round1, roundTo } from '@/utils/calculations';
import { IconButton } from '../common/button';
import { Chip, ChipRow } from '../common/chip';
import { NumberField, SwitchRow } from '../common/field';
import { Icon } from '../common/icon';
import { Text } from '../common/text';
import s from './stages.module.css';

interface StageNumberProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  suffix: string;
  step?: number;
  decimals?: number;
  min: number;
  max?: number;
}

/** Changing one stage moves water in the others, so a typed value waits until it is complete. */
function StageNumber({ onChange, decimals = 0, ...props }: StageNumberProps) {
  return (
    <NumberField
      {...props}
      decimals={decimals}
      onChange={(value) => {
        if (value != null) onChange(value);
      }}
      stepper
      lazy
    />
  );
}

/** Valve position during one stage, for drippers that have one. */
function ValveChips({ value, onChange }: { value: ValveState; onChange: (value: ValveState) => void }) {
  const { t } = useTranslation();
  return (
    <div className={s.valve}>
      <Text variant="fieldLabel" tone="muted">
        {t.stageEditor.valve}
      </Text>
      <ChipRow label={t.stageEditor.valve}>
        <Chip label={t.stageEditor.valveOpen} selected={value === 'open'} onPress={() => onChange('open')} />
        <Chip label={t.stageEditor.valveClosed} selected={value === 'closed'} onPress={() => onChange('closed')} />
      </ChipRow>
    </div>
  );
}

function StageHead({ index, title, meta, action }: { index: ReactNode; title: string; meta: string; action?: ReactNode }) {
  return (
    <div className={s.head}>
      <span className={s.index}>{index}</span>
      <div className={s.grow}>
        <Text variant="bodyStrong">{title}</Text>
        <Text variant="caption" tone="muted" tabular>
          {meta}
        </Text>
      </div>
      {action}
    </div>
  );
}

export function StageEditor({ plan }: { plan: BrewPlan }) {
  const { lang, t } = useTranslation();
  const seconds = lang === 'id' ? 'dtk' : 's';
  const valved = hasValve(plan.brewer);
  const stageTemps = plan.pours.some((pour) => pour.waterTempC != null);
  const full = plan.pours.length >= MAX_POUR_STAGES;
  // Every other pour keeps at least 0.1 g, so this is the largest value one
  // stage can take without pushing the schedule off its total.
  const maxAmount = Math.max(0.1, round1(plan.remainingWaterG - 0.1 * (plan.pours.length - 1)));

  return (
    <div className={s.editor}>
      <ol>
        <li className={s.stage}>
          <StageHead
            index={1}
            title={t.stageEditor.bloom}
            meta={t.stageEditor.bloomMeta(plan.bloomWaterG, roundTo(plan.bloomMultiplier, 1))}
          />
          <div className={s.controls}>
            <StageNumber
              label={t.stageEditor.bloomWater}
              value={plan.bloomWaterG}
              onChange={(water) => plan.setBloomMultiplier(water / Math.max(0.1, plan.doseG))}
              step={0.5}
              decimals={1}
              min={Math.max(0.1, plan.doseG)}
              max={round1(plan.doseG * 6)}
              suffix="g"
            />
            <StageNumber
              label={t.stageEditor.duration}
              value={plan.bloomDurationS}
              onChange={plan.setBloomDuration}
              step={5}
              min={10}
              max={120}
              suffix={seconds}
            />
          </div>
          {valved ? <ValveChips value={plan.bloomValve ?? 'open'} onChange={plan.setBloomValve} /> : null}
        </li>

        {plan.pours.map((pour, index) => {
          const poured = plan.pours.slice(0, index + 1).reduce((sum, item) => sum + item.amountG, 0);
          return (
            <li key={index} className={s.stage}>
              <StageHead
                index={index + 2}
                title={pour.label}
                meta={t.stageEditor.pourMeta(pour.amountG, round1(plan.bloomWaterG + poured))}
                action={
                  plan.pours.length > 1 ? (
                    <IconButton
                      icon="close"
                      variant="plain"
                      label={t.stageEditor.removeStage(pour.label)}
                      onPress={() => plan.removePour(index)}
                      // Rewrites the whole schedule, so it weighs more than a tap.
                      haptic="heavy"
                    />
                  ) : null
                }
              />
              <div className={s.controls}>
                <StageNumber
                  label={t.stageEditor.water}
                  value={pour.amountG}
                  onChange={(amount) => plan.setPourAmount(index, amount)}
                  step={5}
                  decimals={1}
                  min={0.1}
                  max={maxAmount}
                  suffix="g"
                />
                <StageNumber
                  label={t.stageEditor.duration}
                  value={pour.durationS}
                  onChange={(duration) => plan.setPourDuration(index, duration)}
                  step={5}
                  min={5}
                  suffix={seconds}
                />
                {valved ? (
                  <ValveChips
                    value={pour.valve ?? 'closed'}
                    onChange={(valve) => plan.setPourValve(index, valve)}
                  />
                ) : null}
                {stageTemps ? (
                  <StageNumber
                    label={t.stageEditor.temp}
                    value={pour.waterTempC ?? plan.tempC}
                    onChange={(celsius) => plan.setPourTemp(index, celsius)}
                    decimals={1}
                    min={60}
                    max={100}
                    suffix="°C"
                  />
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>

      <button type="button" disabled={full} onClick={plan.addPour} data-haptic="medium" className={s.add}>
        <Icon name="plus" size={16} />
        {full ? t.stageEditor.maxPoursReached : t.stageEditor.addPour}
      </button>

      <div className={s.temps}>
        <SwitchRow
          label={t.stageEditor.stageTemps}
          description={t.stageEditor.stageTempsDesc}
          value={stageTemps}
          onChange={plan.setStageTemps}
        />
      </div>

      <div className={s.temps}>
        <SwitchRow
          icon="droplets"
          label={t.stageEditor.drawdown}
          description={plan.drawdownEnabled ? t.stageEditor.drawdownEnabled : t.stageEditor.drawdownDisabled}
          value={plan.drawdownEnabled}
          onChange={plan.setDrawdownEnabled}
        />
      </div>
      {plan.drawdownEnabled ? (
        <div className={s.stage}>
          <div className={s.controls}>
            <StageNumber
              label={t.stageEditor.duration}
              value={plan.drawdownDurationS}
              onChange={plan.setDrawdownDuration}
              step={5}
              min={5}
              suffix={seconds}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
