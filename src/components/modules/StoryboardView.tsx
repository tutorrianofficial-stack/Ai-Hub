import React, { useMemo, useState } from 'react';
import { Check, Copy, Edit3, Plus, Trash2 } from 'lucide-react';
import { StoryboardScene, VideoProject } from '../../types/hub';
import { Modal } from '../common/Modal';

interface StoryboardViewProps {
  projects: VideoProject[];
  scenes: StoryboardScene[];
  selectedProjectId: string;
  onSelectProject: (projectId: string) => void;
  onCreateScene: (payload: Omit<StoryboardScene, 'id'>) => void;
  onUpdateScene: (id: string, payload: Partial<StoryboardScene>) => void;
  onDeleteScene: (id: string) => void;
}

export const StoryboardView: React.FC<StoryboardViewProps> = ({
  projects,
  scenes,
  selectedProjectId,
  onSelectProject,
  onCreateScene,
  onUpdateScene,
  onDeleteScene,
}) => {
  const activeProject =
    projects.find((p) => p.id === selectedProjectId) ?? projects[0] ?? null;

  const projectScenes = useMemo(() => {
    if (!activeProject) return [];
    return scenes
      .filter((sc) => sc.projectId === activeProject.id)
      .sort((a, b) => a.sceneNumber - b.sceneNumber);
  }, [scenes, activeProject]);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingScene, setEditingScene] = useState<StoryboardScene | null>(null);

  const [sceneNumber, setSceneNumber] = useState(1);
  const [duration, setDuration] = useState('00:08');
  const [narration, setNarration] = useState('');
  const [onScreenText, setOnScreenText] = useState('');
  const [visualDescription, setVisualDescription] = useState('');
  const [imagePrompt, setImagePrompt] = useState('');
  const [videoPrompt, setVideoPrompt] = useState('');

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  const openCreateModal = () => {
    if (!activeProject) return;
    setEditingScene(null);
    setSceneNumber(projectScenes.length + 1);
    setDuration('00:08');
    setNarration('');
    setOnScreenText('');
    setVisualDescription('');
    setImagePrompt('');
    setVideoPrompt('');
    setFormOpen(true);
  };

  const openEditModal = (scene: StoryboardScene) => {
    setEditingScene(scene);
    setSceneNumber(scene.sceneNumber);
    setDuration(scene.duration);
    setNarration(scene.narration);
    setOnScreenText(scene.onScreenText);
    setVisualDescription(scene.visualDescription);
    setImagePrompt(scene.imagePrompt);
    setVideoPrompt(scene.videoPrompt);
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;
    const payload = {
      projectId: activeProject.id,
      sceneNumber: Number(sceneNumber) || 1,
      duration: duration.trim() || '00:05',
      narration: narration.trim(),
      onScreenText: onScreenText.trim(),
      visualDescription: visualDescription.trim(),
      imagePrompt: imagePrompt.trim(),
      videoPrompt: videoPrompt.trim(),
    };

    if (editingScene) {
      onUpdateScene(editingScene.id, payload);
    } else {
      onCreateScene(payload);
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Storyboard Adegan
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Susun rincian adegan per proyek lengkap dengan durasi, narasi, teks layar, serta prompt gambar dan video.
          </p>
        </div>
        {activeProject && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Adegan</span>
          </button>
        )}
      </div>

      {/* Project Selector */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div className="flex-1">
          <label
            htmlFor="storyboard-project-select"
            className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            Pilih Proyek Video
          </label>
          <select
            id="storyboard-project-select"
            value={activeProject?.id ?? ''}
            onChange={(e) => onSelectProject(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.aspectRatio} · {p.platform})
              </option>
            ))}
          </select>
        </div>
        {activeProject && (
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
            Total adegan: <strong className="text-slate-900 dark:text-slate-100">{projectScenes.length}</strong> · Gaya: {activeProject.style}
          </div>
        )}
      </div>

      {/* Scenes List */}
      {!activeProject ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          Buat proyek di Studio Konten Video terlebih dahulu untuk menyusun storyboard.
        </div>
      ) : projectScenes.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Belum ada adegan pada storyboard proyek ini.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Adegan Pertama</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {projectScenes.map((scene) => (
            <article
              key={scene.id}
              className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                    Adegan {String(scene.sceneNumber).padStart(2, '0')}
                  </span>
                  <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                  <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                    Durasi {scene.duration}
                  </span>
                  {scene.onScreenText && (
                    <>
                      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                      <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                        Teks Layar: “{scene.onScreenText}”
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditModal(scene)}
                    aria-label={`Edit Adegan ${scene.sceneNumber}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteScene(scene.id)}
                    aria-label={`Hapus Adegan ${scene.sceneNumber}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="space-y-3">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Narasi / Voiceover
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-900 dark:text-slate-100">
                      {scene.narration || '—'}
                    </p>
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Deskripsi Visual
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {scene.visualDescription || '—'}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Prompt Gambar
                      </span>
                      {scene.imagePrompt && (
                        <button
                          type="button"
                          onClick={() => handleCopy(scene.imagePrompt, `${scene.id}-img`)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          {copiedKey === `${scene.id}-img` ? (
                            <>
                              <Check className="h-3 w-3" />
                              <span>Tersalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Salin</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                    <p className="mt-1.5 font-mono text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {scene.imagePrompt || '—'}
                    </p>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Prompt Video
                      </span>
                      {scene.videoPrompt && (
                        <button
                          type="button"
                          onClick={() => handleCopy(scene.videoPrompt, `${scene.id}-vid`)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          {copiedKey === `${scene.id}-vid` ? (
                            <>
                              <Check className="h-3 w-3" />
                              <span>Tersalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Salin</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                    <p className="mt-1.5 font-mono text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {scene.videoPrompt || '—'}
                    </p>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Scene Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingScene ? `Edit Adegan ${editingScene.sceneNumber}` : 'Tambah Adegan Storyboard'}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Nomor Adegan
              </label>
              <input
                type="number"
                min={1}
                value={sceneNumber}
                onChange={(e) => setSceneNumber(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Durasi Adegan
              </label>
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="00:08"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Teks di Layar (On-Screen Text)
            </label>
            <input
              type="text"
              value={onScreenText}
              onChange={(e) => setOnScreenText(e.target.value)}
              placeholder="Contoh: INDUCED DEMAND"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Narasi / Voiceover
            </label>
            <textarea
              rows={2}
              value={narration}
              onChange={(e) => setNarration(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Deskripsi Visual
            </label>
            <textarea
              rows={2}
              value={visualDescription}
              onChange={(e) => setVisualDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Prompt Gambar
            </label>
            <textarea
              rows={2}
              value={imagePrompt}
              onChange={(e) => setImagePrompt(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Prompt Video
            </label>
            <textarea
              rows={2}
              value={videoPrompt}
              onChange={(e) => setVideoPrompt(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
              Simpan Adegan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
