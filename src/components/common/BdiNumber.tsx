import type { ReactNode } from 'react';

interface BdiNumberProps {
  value: ReactNode;
}

/** عزل الأرقام داخل النصوص العربية لمنع انقلاب الاتجاه */
export function BdiNumber({ value }: BdiNumberProps) {
  return <bdi>{value}</bdi>;
}
