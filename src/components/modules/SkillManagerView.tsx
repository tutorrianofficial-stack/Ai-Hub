import React, { useMemo, useRef, useState } from 'react';
import { BookOpen, Edit3, FileUp, HelpCircle, Plus, Search, Trash2 } from 'lucide-react';
import { SkillCategory, SkillRecord } from '../../types/hub';
import { formatJakartaDateTime } from '../../utils/datetime';
import { Modal } from '../common/Modal';

const SKILL_CATEGORIES: SkillCategory[] = [
  'Storytelling',
  'Scriptwriting',
  'Motion Graphics',
  'Visual Design',
  'Storyboarding',
  'Image Generation',
  'Video Production',
];

interface SkillManagerViewProps {
  skills: SkillRecord[];
  onCreateSkill: (payload: Omit<SkillRecord, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateSkill: (id: string, payload: Partial<SkillRecord>) => void;
  onDeleteSkill: (id: string) => void;
}

export const SkillManagerView: React.FC<SkillManagerViewProps> = ({
  skills,
  onCreateSkill,
  onUpdateSkill,
  onDeleteSkill,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | SkillCategory>('all');
  const [showGuide, setShowGuide] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<SkillRecord | null>(null);
  const [previewSkill, setPreviewSkill] = useState<SkillRecord | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Storytelling');
  const [description, setDescription] = useState('');
  const [source, setSource] = useState('');
  const [notes, setNotes] = useState('');
  const [fileName, setFileName] = useState('');
  const [rawContent, setRawContent] = useState('');
  const [formError, setFormError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredSkills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return skills.filter((s) => {
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.source.toLowerCase().includes(q) ||
        s.notes.toLowerCase().includes(q)
      );
    });
  }, [skills, searchQuery, categoryFilter]);

  const openCreateModal = () => {
    setEditingSkill(null);
    setName('');
    setCategory('Storytelling');
    setDescription('');
    setSource('');
    setNotes('');
    setFileName('');
    setRawContent('');
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (skill: SkillRecord) => {
    setEditingSkill(skill);
    setName(skill.name);
    setCategory(skill.category);
    setDescription(skill.description);
    setSource(skill.source);
    setNotes(skill.notes);
    setFileName(skill.fileName ?? '');
    setRawContent(skill.rawContent ?? '');
    setFormError('');
    setFormOpen(true);
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();

    let parsedName = file.name.replace(/\.(skill\.md|md|txt|json)$/i, '');
    const headingMatch = text.match(/^#\s+(.+)$/m);
    if (headingMatch?.[1]) {
      parsedName = headingMatch[1].trim();
    }

    setEditingSkill(null);
    setName(parsedName);
    setCategory('Scriptwriting');
    setDescription(text.slice(0, 220).replace(/\s+/g, ' ').trim());
    setSource(`Impor Berkas Lokal (${file.name})`);
    setNotes('Diimpor melalui arsitektur impor berkas Claude Skill.');
    setFileName(file.name);
    setRawContent(text);
    setFormError('');
    setFormOpen(true);
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !description.trim()) {
      setFormError('Nama skill dan deskripsi wajib diisi.');
      return;
    }

    const payload = {
      name: name.trim(),
      category,
      description: description.trim(),
      source: source.trim() || 'Koleksi Pribadi',
      notes: notes.trim(),
      fileName: fileName.trim() || undefined,
      rawContent: rawContent.trim() || undefined,
    };

    if (editingSkill) {
      onUpdateSkill(editingSkill.id, payload);
    } else {
      onCreateSkill(payload);
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Manajer Skill
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Simpan dan organisasikan pustaka Claude Skills serta panduan instruksi produksi konten Anda.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".md,.txt,.json"
            onChange={handleFileImport}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <FileUp className="h-4 w-4" />
            <span>Impor Berkas Skill (.md)</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Skill</span>
          </button>
        </div>
      </div>

      {/* Beginner-Friendly Explanation */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Panduan Pemula: Apa itu Claude Skill & Cara Menggunakannya?
              </h2>
              {showGuide && (
                <div className="mt-2 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  <p>
                    <strong>Claude Skill</strong> adalah berkas instruksi terstruktur (biasanya berformat Markdown <code className="font-mono">.md</code>) yang berisi aturan penulisan, gaya visual, atau langkah kerja berulang agar hasil AI tetap konsisten.
                  </p>
                  <p>
                    Di modul ini, Anda dapat mencatat skill secara manual atau mengimpor berkas <code className="font-mono">.md/.txt/.json</code> sebagai arsip siap pakai. <strong>Catatan penting:</strong> Skill yang tersimpan di sini tidak dijalankan otomatis tanpa integrasi API AI yang kompatibel—gunakan catatan ini sebagai referensi saat menyusun naskah dan prompt.
                  </p>
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400 whitespace-nowrap shrink-0"
          >
            {showGuide ? 'Sembunyikan' : 'Baca Panduan'}
          </button>
        </div>
      </section>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama skill, deskripsi, atau sumber..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100"
          />
        </div>
        <select
          aria-label="Filter kategori skill"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'all' | SkillCategory)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100"
        >
          <option value="all">Semua Kategori ({skills.length})</option>
          {SKILL_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Skills Grid */}
      {filteredSkills.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Belum ada skill yang cocok dengan pencarian Anda.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredSkills.map((skill) => (
            <article
              key={skill.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                      {skill.category}
                      {skill.fileName ? ` · ${skill.fileName}` : ''}
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                      {skill.name}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(skill)}
                      aria-label={`Edit ${skill.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSkill(skill.id)}
                      aria-label={`Hapus ${skill.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {skill.description}
                </p>

                {skill.notes && (
                  <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                    Catatan: {skill.notes}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <span className="truncate">{skill.source}</span>
                {skill.rawContent ? (
                  <button
                    type="button"
                    onClick={() => setPreviewSkill(skill)}
                    className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline dark:text-indigo-400 whitespace-nowrap shrink-0"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Lihat Isi Berkas</span>
                  </button>
                ) : (
                  <span className="font-mono text-[11px] whitespace-nowrap shrink-0">
                    {formatJakartaDateTime(skill.updatedAt)}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Create / Edit Skill Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingSkill ? 'Edit Catatan Skill' : 'Tambah Skill Baru'}
        subtitle="Simpan panduan kerja atau templat instruksi untuk referensi produksi."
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
                Nama Skill
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Arsitek Hook 3 Detik"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SkillCategory)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {SKILL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Deskripsi Singkat
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan fungsi utama skill ini dan kapan sebaiknya dipakai..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Sumber / Referensi
              </label>
              <input
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="Contoh: Claude Skill (.md) / Internal"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Nama Berkas (Opsional)
              </label>
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="contoh.skill.md"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Catatan Penggunaan
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tips pemakaian atau batasan penting..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Isi Instruksi / Berkas Skill (Opsional)
            </label>
            <textarea
              rows={4}
              value={rawContent}
              onChange={(e) => setRawContent(e.target.value)}
              placeholder="Tempel isi Markdown / instruksi skill di sini..."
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
              {editingSkill ? 'Simpan Perubahan' : 'Simpan Skill'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Preview Imported Skill Content */}
      <Modal
        open={Boolean(previewSkill)}
        onClose={() => setPreviewSkill(null)}
        title={previewSkill?.name ?? 'Isi Berkas Skill'}
        subtitle={
          previewSkill
            ? `${previewSkill.category} · ${previewSkill.fileName ?? previewSkill.source}`
            : ''
        }
      >
        {previewSkill && (
          <div className="space-y-4">
            <pre className="max-h-96 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 whitespace-pre-wrap dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
              {previewSkill.rawContent}
            </pre>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Catatan: Isi berkas ini disimpan sebagai templat referensi lokal dan tidak dieksekusi otomatis tanpa integrasi AI eksternal.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
};
