import React from 'react';
import { AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import { AccountStatus, ProductionStage } from '../../types/hub';

export const AccountStatusLabel: React.FC<{ status: AccountStatus }> = ({ status }) => {
  if (status === 'ready') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Siap Digunakan</span>
      </span>
    );
  }
  if (status === 'limited') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400 whitespace-nowrap">
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Terbatas</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Menunggu Reset</span>
    </span>
  );
};

const STAGE_LABEL_MAP: Record<ProductionStage, string> = {
  Idea: 'Idea',
  Planning: 'Planning',
  Script: 'Script',
  Storyboard: 'Storyboard',
  Production: 'Production',
  Editing: 'Editing',
  Published: 'Published',
};

const STAGE_COLOR_MAP: Record<ProductionStage, string> = {
  Idea: 'text-slate-600 dark:text-slate-400',
  Planning: 'text-indigo-700 dark:text-indigo-400',
  Script: 'text-sky-700 dark:text-sky-400',
  Storyboard: 'text-violet-700 dark:text-violet-400',
  Production: 'text-amber-700 dark:text-amber-400',
  Editing: 'text-orange-700 dark:text-orange-400',
  Published: 'text-emerald-700 dark:text-emerald-400',
};

export const ProductionStageLabel: React.FC<{ stage: ProductionStage }> = ({ stage }) => {
  return (
    <span className={`text-xs font-semibold whitespace-nowrap ${STAGE_COLOR_MAP[stage]}`}>
      {STAGE_LABEL_MAP[stage]}
    </span>
  );
};
