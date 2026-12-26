import { RATIO_PRESETS, TEMPERATURE_PRESETS } from '@/constants/defaults';
import type { BrewPlan } from '@/hooks/use-brew-plan';
import { useTranslation } from '@/hooks/use-language';
import { Chip, ChipRow } from '../common/chip';
import { NumberField } from '../common/field';
import { Columns, Stack } from '../common/section';
import { SetupInputs } from './setup-inputs';

interface PlanInputsProps {
  plan: BrewPlan;
  errors?: Partial<Record<'coffeeDoseG' | 'ratio' | 'waterTempC', string>>;
}

export function PlanInputs({ plan, errors }: PlanInputsProps) {
  const { t } = useTranslation();

  return (
    <Stack>
      <Columns>
        <NumberField
          label={t.planInputs.coffeeDose}
          value={plan.doseG}
          onChange={(value) => {
            if (value != null) plan.setDose(value);
          }}
          suffix="g"
          step={0.5}
          min={5}
          max={60}
          stepper
          error={errors?.coffeeDoseG}
        />
        <NumberField
          label={t.planInputs.ratio}
          value={plan.ratio}
          onChange={(value) => {
            if (value != null) plan.setRatio(value);
          }}
          prefix="1:"
          step={0.5}
          decimals={2}
          min={5}
          max={30}
          stepper
          error={errors?.ratio}
        />
      </Columns>

      <ChipRow label={t.planInputs.ratio}>
        {RATIO_PRESETS.map((preset) => (
          <Chip
            key={preset}
            label={`1:${preset}`}
            selected={Math.abs(plan.ratio - preset) < 0.005}
            onPress={() => plan.setRatio(preset)}
          />
        ))}
      </ChipRow>

      <Columns>
        <NumberField
          label={t.planInputs.totalWater}
          value={plan.totalWaterG}
          onChange={(value) => {
            if (value != null) plan.setTotalWater(value);
          }}
          suffix="g"
          step={10}
          min={50}
          max={1000}
          stepper
        />
        <NumberField
          label={t.planInputs.waterTemp}
          value={plan.tempC}
          onChange={(value) => {
            if (value != null) plan.setTemp(value);
          }}
          suffix="°C"
          step={1}
          min={60}
          max={100}
          stepper
          error={errors?.waterTempC}
        />
      </Columns>

      <ChipRow label={t.planInputs.waterTemp}>
        {TEMPERATURE_PRESETS.map((preset) => (
          <Chip
            key={preset}
            label={`${preset}°`}
            selected={plan.tempC === preset}
            onPress={() => plan.setTemp(preset)}
          />
        ))}
      </ChipRow>

      <SetupInputs plan={plan} />
    </Stack>
  );
}
