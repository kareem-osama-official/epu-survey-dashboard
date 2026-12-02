import type { IconName } from '@/types/survey';
import { CustomSelect } from './CustomSelect';
import { Icon } from './Icon';

interface SelectFieldProps {
  label: string;
  icon: IconName;
  value: number;
  options: readonly string[];
  onPick: (index: number) => void;
}

export function SelectField({ label, icon, value, options, onPick }: SelectFieldProps) {
  const mapped = options.map((option, index) => ({
    value: String(index),
    label: option,
  }));

  return (
    <div className="ud-sel">
      <span className="ud-sel-l">
        <Icon name={icon} />
        {label}
      </span>
      <CustomSelect
        value={String(value)}
        options={mapped}
        onChange={(val) => onPick(Number(val))}
        ariaLabel={label}
        variant="hero"
      />
    </div>
  );
}
