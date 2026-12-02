import type { ReactNode } from 'react';
import type { IconName } from '@/types/survey';
import { Icon } from './Icon';

interface KpiCardProps {
  icon: IconName;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: 'bad';
}

export function KpiCard({ icon, label, value, hint, tone }: KpiCardProps) {
  return (
    <div className={`ud-kpi${tone === 'bad' ? ' is-bad' : ''}`}>
      <span className="ud-kic">
        <Icon name={icon} />
      </span>
      <div className="ud-kbody">
        <div className="ud-kl">{label}</div>
        <div className="ud-kv">{value}</div>
        {hint ? <div className="ud-kh">{hint}</div> : null}
      </div>
    </div>
  );
}
