import React from 'react';
import { LayoutList } from 'lucide-react';
import { ProductionStage, VideoProject } from '../../types/hub';
import { formatJakartaDateTime } from '../../utils/datetime';
import { ProductionStageLabel } from '../common/StatusIndicator';

const STAGES: ProductionStage[] = [
  'Idea',
  'Planning',
  'Script',
  'Storyboard',
  'Production',
  'Editing',
  'Published',
];

interface ProductionTrackerViewProps {
  projects: VideoProject[];
  onChangeStage: (projectId: string, newStage: ProductionStage) => void;
  onOpenStoryboard: (projectId: string) => void;
}

export const ProductionTrackerView: React.FC<ProductionTrackerViewProps> = ({
  projects,
  onChangeStage,
  onOpenStoryboard,
}) => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Pelacak Produksi
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Pantau dan pindahkan proyek video dari tahap Idea hingga Published secara terstruktur.
        </p>
      </div>

      {/* Stage Summary Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
        {STAGES.map((stage) => {
          const count = projects.filter((p) => p.status === stage).length;
          return (
            <div
              key={stage}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-3 dark:border-slate-800 dark:bg-slate-900"
            >
              <ProductionStageLabel stage={stage} />
              <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {count}
              </p>
            </div>
          );
        })}
      </div>

      {/* Pipeline Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {projects.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            Belum ada proyek video untuk dilacak.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                  <th className="px-4 py-3">Judul Proyek</th>
                  <th className="px-4 py-3">Platform & Format</th>
                  <th className="px-4 py-3">Tahap Saat Ini</th>
                  <th className="px-4 py-3">Ubah Tahap</th>
                  <th className="px-4 py-3">Diperbarui</th>
                  <th className="px-4 py-3 text-right">Pintasan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {projects.map((proj) => (
                  <tr
                    key={proj.id}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {proj.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {proj.topic}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs text-slate-600 dark:text-slate-400">
                      {proj.platform} · <span className="font-mono">{proj.aspectRatio}</span> ·{' '}
                      {proj.style}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <ProductionStageLabel stage={proj.status} />
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <select
                        aria-label={`Ubah tahap ${proj.title}`}
                        value={proj.status}
                        onChange={(e) =>
                          onChangeStage(proj.id, e.target.value as ProductionStage)
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        {STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap font-mono text-xs text-slate-500 dark:text-slate-400">
                      {formatJakartaDateTime(proj.updatedAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenStoryboard(proj.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <LayoutList className="h-3.5 w-3.5" />
                        <span>Storyboard</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
