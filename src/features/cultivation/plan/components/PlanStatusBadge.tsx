import { Badge } from '../../../../shared/components/Krds';

/** 작기 상태 배지: 진행(파랑) · 미진행(연황색) · 종료(회색) */
export function PlanStatusBadge({ status }: { status: string | null | undefined }) {
  if (!status) return null;
  const tone = status === '진행' ? 'information' : status === '미진행' ? 'warning' : 'gray';
  return <Badge tone={tone}>{status}</Badge>;
}
