import React, { useMemo, useState } from 'react';
import { Clapperboard, Edit3, LayoutList, Plus, Search, Trash2 } from 'lucide-react';
import {
  AspectRatio,
  ProductionStage,
  VideoProject,
  VideoStyle,
} from '../../types/hub';
import { formatJakartaDateTime } from '../../utils/datetime';
import { Modal } from '../common/Modal';
import { ProductionStageLabel } from '../common/StatusIndicator';

const ASPECT_RATIOS: AspectRatio[] = ['9:16', '16:9', '1:1', '4:5'];
const VIDEO_STYLES: VideoStyle[] = [
  'Storytelling',
  'Edukasi',
  'Dokumenter',
  'Kinetic Typography',
  'Motion Graphics',
  'Animasi Karakter 3D',
  'Infografik Ilustrasi',
];
const STAGES: ProductionStage[] = [
  'Idea',
  'Planning',
  'Script',
  'Storyboard',
  'Production',
  'Editing',
  'Published',
];

interface VideoStudioViewProps {
  projects: VideoProject[];
  onCreateProject: (payload: Omit<VideoProject, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateProject: (id: string, payload: Partial<VideoProject>) => void;
  onDeleteProject: (id: string) => void;
  onOpenStoryboard: (projectId: string) => void;
}

export const VideoStudioView: React.FC<VideoStudioViewProps> = ({
  projects,
  onCreateProject,
  onUpdateProject,
  onDeleteProject,
  onOpenStoryboard,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [ratioFilter, setRatioFilter] = useState<'all' | AspectRatio>('all');
  const [stageFilter, setStageFilter] = useState<'all' | ProductionStage>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<VideoProject | null>(null);
  const [detailProject, setDetailProject] = useState<VideoProject | null>(null);

  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [platform, setPlatform] = useState('YouTube');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [duration, setDuration] = useState('03:00');
  const [style, setStyle] = useState<VideoStyle>('Edukasi');
  const [targetAudience, setTargetAudience] = useState('');
  const [hook, setHook] = useState('');
  const [script, setScript] = useState('');
  const [visualDirection, setVisualDirection] = useState('');
  const [status, setStatus] = useState<ProductionStage>('Idea');
  const [formError, setFormError] = useState('');

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      if (ratioFilter !== 'all' && p.aspectRatio !== ratioFilter) return false;
      if (stageFilter !== 'all' && p.status !== stageFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.topic.toLowerCase().includes(q) ||
        p.platform.toLowerCase().includes(q) ||
        p.style.toLowerCase().includes(q)
      );
    });
  }, [projects, searchQuery, ratioFilter, stageFilter]);

  const openCreateModal = () => {
    setEditingProject(null);
    setTitle('');
    setTopic('');
    setPlatform('YouTube');
    setAspectRatio('16:9');
    setDuration('03:00');
    setStyle('Edukasi');
    setTargetAudience('');
    setHook('');
    setScript('');
    setVisualDirection('');
    setStatus('Idea');
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (proj: VideoProject) => {
    setEditingProject(proj);
    setTitle(proj.title);
    setTopic(proj.topic);
    setPlatform(proj.platform);
    setAspectRatio(proj.aspectRatio);
    setDuration(proj.duration);
    setStyle(proj.style);
    setTargetAudience(proj.targetAudience);
    setHook(proj.hook);
    setScript(proj.script);
    setVisualDirection(proj.visualDirection);
    setStatus(proj.status);
    setFormError('');
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !topic.trim()) {
      setFormError('Judul proyek dan topik wajib diisi.');
      return;
    }

    const payload = {
      title: title.trim(),
      topic: topic.trim(),
      platform: platform.trim() || 'YouTube',
      aspectRatio,
      duration: duration.trim() || '01:00',
      style,
      targetAudience: targetAudience.trim(),
      hook: hook.trim(),
      script: script.trim(),
      visualDirection: visualDirection.trim(),
      status,
    };

    if (editingProject) {
      onUpdateProject(editingProject.id, payload);
    } else {
      onCreateProject(payload);
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Studio Konten Video
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Rancang konsep video, hook pembuka, naskah, dan arahan visual lintas rasio 9:16 hingga 16:9.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Buat Proyek Video</span>
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul, topik, platform, atau gaya video..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100"
          />
        </div>
        <select
          aria-label="Filter rasio aspek"
          value={ratioFilter}
          onChange={(e) => setRatioFilter(e.target.value as 'all' | AspectRatio)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100"
        >
          <option value="all">Semua Rasio Aspek</option>
          {ASPECT_RATIOS.map((r) => (
            <option key={r} value={r}>
              Rasio {r}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter status produksi"
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value as 'all' | ProductionStage)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100"
        >
          <option value="all">Semua Tahap</option>
          {STAGES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Project List */}
      {filteredProjects.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <Clapperboard className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
            Belum ada proyek video yang sesuai.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredProjects.map((proj) => (
            <article
              key={proj.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {proj.platform} · <span className="font-mono">{proj.aspectRatio}</span> ·{' '}
                      <span className="font-mono">{proj.duration}</span> · {proj.style}
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                      {proj.title}
                    </h3>
                  </div>
                  <ProductionStageLabel stage={proj.status} />
                </div>

                <p className="mt-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                  Topik: {proj.topic}
                </p>

                {proj.hook && (
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    “{proj.hook}”
                  </p>
                )}

                {proj.targetAudience && (
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    Target audiens: {proj.targetAudience}
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenStoryboard(proj.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <LayoutList className="h-3.5 w-3.5" />
                    <span>Storyboard</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailProject(proj)}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/50"
                  >
                    Baca Naskah
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditModal(proj)}
                    aria-label={`Edit ${proj.title}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProject(proj.id)}
                    aria-label={`Hapus ${proj.title}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingProject ? 'Edit Proyek Video' : 'Proyek Video Baru'}
        subtitle="Lengkapi rincian konsep, gaya visual, dan naskah produksi."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Judul Video
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Judul konten video..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Topik Utama
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Contoh: Tata Kota, Produksi AI..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Platform
              </label>
              <input
                type="text"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                placeholder="YouTube / Reels"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Rasio Aspek
              </label>
              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {ASPECT_RATIOS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Durasi
              </label>
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="01:00"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductionStage)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Gaya Video
              </label>
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value as VideoStyle)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {VIDEO_STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Target Audiens
              </label>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="Siapa penonton utama video ini?"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Hook Pembuka
            </label>
            <input
              type="text"
              value={hook}
              onChange={(e) => setHook(e.target.value)}
              placeholder="Kalimat pemantik 3 detik pertama..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Naskah / Ringkasan Narasi
            </label>
            <textarea
              rows={4}
              value={script}
              onChange={(e) => setScript(e.target.value)}
              placeholder="Tulis naskah atau kerangka narasi utama..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Arahan Visual
            </label>
            <textarea
              rows={2}
              value={visualDirection}
              onChange={(e) => setVisualDirection(e.target.value)}
              placeholder="Palet warna, pencahayaan, tipografi, dan transisi..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700"
            >
              {editingProject ? 'Simpan Perubahan' : 'Simpan Proyek'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Script Detail Modal */}
      <Modal
        open={Boolean(detailProject)}
        onClose={() => setDetailProject(null)}
        title={detailProject?.title ?? 'Detail Proyek'}
        subtitle={
          detailProject
            ? `${detailProject.platform} · ${detailProject.aspectRatio} · ${detailProject.style}`
            : ''
        }
        maxWidthClass="max-w-2xl"
      >
        {detailProject && (
          <div className="space-y-4 text-sm">
            <div>
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Hook</h4>
              <p className="mt-1 text-slate-900 dark:text-slate-100">
                {detailProject.hook || 'Belum diisi.'}
              </p>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Naskah</h4>
              <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-700 dark:text-slate-300">
                {detailProject.script || 'Belum diisi.'}
              </p>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Arahan Visual
              </h4>
              <p className="mt-1 text-slate-700 dark:text-slate-300">
                {detailProject.visualDirection || 'Belum diisi.'}
              </p>
            </div>
            <p className="pt-2 text-xs text-slate-400">
              Diperbarui: {formatJakartaDateTime(detailProject.updatedAt)}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
};
