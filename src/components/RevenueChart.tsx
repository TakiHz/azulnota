import { useState } from 'react';
import { formatBRL } from '../lib/format';

interface SeriesPoint {
  key: string;
  label: string;
  revenue: number;
  taxes: number;
}

export function RevenueChart({ data }: { data: SeriesPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(1000, ...data.map((d) => d.revenue));
  const chartHeight = 190;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Faturamento e tributos emitidos</h2>
          <p className="text-xs text-slate-500">Notas autorizadas nos últimos 6 meses</p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-blue-600" aria-hidden="true" />
            Faturamento bruto
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-300" aria-hidden="true" />
            Tributos estimados
          </span>
        </div>
      </div>

      <div className="relative pt-2">
        <div className="grid grid-cols-6 items-end gap-3 sm:gap-5" style={{ height: `${chartHeight + 36}px` }}>
          {data.map((point, idx) => {
            const revHeight = Math.max(8, Math.round((point.revenue / maxVal) * chartHeight));
            const taxHeight = Math.max(4, Math.round((point.taxes / maxVal) * chartHeight));
            const isHovered = hoveredIdx === idx;

            return (
              <div
                key={point.key}
                className="relative flex h-full flex-col items-center justify-end"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                {isHovered && (
                  <div className="pointer-events-none absolute -top-2 z-10 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-900 px-2.5 py-1.5 text-xs text-white shadow-sm">
                    <div className="font-medium">{point.label}</div>
                    <div className="font-mono tabular-nums text-blue-300">{formatBRL(point.revenue)}</div>
                    <div className="font-mono tabular-nums text-slate-300">Imp: {formatBRL(point.taxes)}</div>
                  </div>
                )}

                <div className="flex w-full max-w-[54px] items-end justify-center gap-1.5">
                  <div
                    className={`w-1/2 rounded-t-md transition-colors duration-150 ${
                      isHovered ? 'bg-blue-700' : 'bg-blue-600'
                    }`}
                    style={{ height: `${revHeight}px` }}
                    aria-label={`${point.label} faturamento ${formatBRL(point.revenue)}`}
                  />
                  <div
                    className="w-1/3 rounded-t-md bg-slate-300"
                    style={{ height: `${taxHeight}px` }}
                    aria-label={`${point.label} tributos ${formatBRL(point.taxes)}`}
                  />
                </div>
                <span className="mt-2 font-mono text-xs text-slate-500">{point.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
