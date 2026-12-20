interface DiarySummaryProps {
  planName?: string;
  cropName?: string;
  varietyName?: string;
  greenhouseName?: string;
  workDate?: string;
  stage?: string | null;
  stageLabel: string;
}

/** 일지 상단 요약 줄: 작기 · 품목 · 온실 · 작업일 · 생육단계 */
export function DiarySummary({ planName, cropName, varietyName, greenhouseName, workDate, stage, stageLabel }: DiarySummaryProps) {
  const facts: Array<[string, string]> = [
    ['작기계획명', planName || '—'],
    ['품목명 · 품종명', planName ? `${cropName || '-'} · ${varietyName || '-'}` : '—'],
    ['온실명', greenhouseName || '—'],
    ['실제 작업일', workDate || '—'],
    [stageLabel, stage || '-'],
  ];
  return (
    <div className="summary-strip">
      {facts.map(([label, value]) => (
        <div key={label} className="summary-fact">
          <span>{label}</span>
          <span className="summary-value" title={value}>
            {value}
          </span>
        </div>
      ))}
    </div>
  );
}
