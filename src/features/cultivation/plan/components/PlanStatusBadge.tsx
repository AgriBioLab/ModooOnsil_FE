import { Badge } from '../../../../shared/components/Krds';

/** 작기 상태 배지: 진행(초록) · 종료(회색) · 미진행(노랑) */
export function PlanStatusBadge({ status }: { status: string | null | undefined }) {
  if (!status) return null;
  const tone = status === '진행' ? 'success' : status === '종료' ? 'gray' : 'warning';
  return <Badge tone={tone}>{status}</Badge>;
}
