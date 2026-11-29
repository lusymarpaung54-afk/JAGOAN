import { useState } from 'react';
import { Moon, Plus, RotateCcw, Search, Sun, X } from 'lucide-react';
import { SUBJECTS } from '../data/subjects';
import {
  DifficultyLevel,
  EducationLevel,
  QuestionType,
  SubjectId,
} from '../types/quiz';

interface FilterToolbarProps {
  selectedSubject: SubjectId | 'semua';
  onSelectSubject: (subject: SubjectId | 'semua') => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  levelFilter: EducationLevel | 'semua';
  onLevelChange: (level: EducationLevel | 'semua') => void;
  difficultyFilter: DifficultyLevel | 'semua';
  onDifficultyChange: (diff: DifficultyLevel | 'semua') => void;
  typeFilter: QuestionType | 'semua';
  onTypeChange: (type: QuestionType | 'semua') => void;
  religionSubTopics: string[];
  selectedReligionSubTopic: string;
  onSelectReligionSubTopic: (subTopic: string) => void;
  defaultReligionSubTopic: string;
  onSetDefaultReligionSubTopic: (subTopic: string) => void;
  onAddCustomReligionSubTopic: (newSubTopic: string) => void;
  onResetFilters: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

const LEVELS: Array<EducationLevel | 'semua'> = ['semua', 'SD', 'SMP', 'SMA/SMK'];
const DIFFICULTIES: Array<DifficultyLevel | 'semua'> = ['semua', 'Mudah', 'Sedang', 'Sulit'];

export function FilterToolbar({
  selectedSubject,
  onSelectSubject,
  searchQuery,
  onSearchChange,
  levelFilter,
  onLevelChange,
  difficultyFilter,
  onDifficultyChange,
  typeFilter,
  onTypeChange,
  religionSubTopics,
  selectedReligionSubTopic,
  onSelectReligionSubTopic,
  defaultReligionSubTopic,
  onSetDefaultReligionSubTopic,
  onAddCustomReligionSubTopic,
  onResetFilters,
  theme,
  onToggleTheme,
}: FilterToolbarProps) {
  const [addingSubTopic, setAddingSubTopic] = useState(false);
  const [customSubTopicInput, setCustomSubTopicInput] = useState('');

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    levelFilter !== 'semua' ||
    difficultyFilter !== 'semua' ||
    typeFilter !== 'semua' ||
    (selectedSubject === 'pendidikan-agama' && selectedReligionSubTopic !== 'semua');

  const handleAddSubTopicSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customSubTopicInput.trim();
    if (!trimmed) return;
    onAddCustomReligionSubTopic(trimmed);
    onSelectReligionSubTopic(trimmed);
    setCustomSubTopicInput('');
    setAddingSubTopic(false);
  };

  return (
    <section
      aria-label="Filter dan pencarian soal"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4"
    >
      {/* Top Row: Search + Mobile Subject Picker + Mobile Theme Toggle */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari kata kunci pertanyaan, topik, atau pembahasan..."
            aria-label="Cari soal berdasarkan kata kunci"
            className="w-full h-11 pl-10 pr-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-600"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Hapus kata kunci pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Mobile Subject Selector & Theme Switcher */}
        <div className="flex lg:hidden items-center gap-2">
          <select
            value={selectedSubject}
            onChange={(e) => onSelectSubject(e.target.value as SubjectId | 'semua')}
            aria-label="Pilih mata pelajaran"
            className="flex-1 h-11 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          >
            <option value="semua">Semua Mata Pelajaran (11)</option>
            {SUBJECTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Ubah ke mode terang' : 'Ubah ke mode gelap'}
            className="h-11 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" />
            )}
          </button>
        </div>
      </div>

      {/* Filter Segmented Controls Row */}
      <div className="flex flex-wrap items-center gap-4 pt-1">
        {/* Jenjang Filter */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Jenjang:
          </span>
          <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {LEVELS.map((lvl) => {
              const active = levelFilter === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onLevelChange(lvl)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {lvl === 'semua' ? 'Semua' : lvl}
                </button>
              );
            })}
          </div>
        </div>

        {/* Kesulitan Filter */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Kesulitan:
          </span>
          <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {DIFFICULTIES.map((diff) => {
              const active = difficultyFilter === diff;
              return (
                <button
                  key={diff}
                  type="button"
                  onClick={() => onDifficultyChange(diff)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {diff === 'semua' ? 'Semua' : diff}
                </button>
              );
            })}
          </div>
        </div>

        {/* Jenis Soal Select */}
        <div className="flex items-center gap-2">
          <label
            htmlFor="type-filter"
            className="text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            Jenis:
          </label>
          <select
            id="type-filter"
            value={typeFilter}
            onChange={(e) => onTypeChange(e.target.value as QuestionType | 'semua')}
            className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          >
            <option value="semua">Semua Jenis</option>
            <option value="pilihan-ganda">Pilihan Ganda</option>
            <option value="benar-salah">Benar / Salah</option>
            <option value="isian">Isian Singkat</option>
          </select>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filter</span>
          </button>
        )}
      </div>

      {/* Contextual Sub-Topic Selector for Pendidikan Agama */}
      {selectedSubject === 'pendidikan-agama' && (
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Sub-Topik Pendidikan Agama
              {defaultReligionSubTopic !== 'semua' && (
                <span className="text-slate-500 dark:text-slate-400">
                  {' '}
                  · Default tersimpan: {defaultReligionSubTopic}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {selectedReligionSubTopic !== defaultReligionSubTopic && (
                <button
                  type="button"
                  onClick={() => onSetDefaultReligionSubTopic(selectedReligionSubTopic)}
                  className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
                >
                  Jadikan Default
                </button>
              )}
              {defaultReligionSubTopic !== 'semua' && (
                <button
                  type="button"
                  onClick={() => onSetDefaultReligionSubTopic('semua')}
                  className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 whitespace-nowrap shrink-0"
                >
                  Hapus Default
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelectReligionSubTopic('semua')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                selectedReligionSubTopic === 'semua'
                  ? 'bg-sky-600 text-white border-sky-600 dark:bg-sky-500 dark:text-slate-950 dark:border-sky-500'
                  : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Semua Agama
            </button>
            {religionSubTopics.map((topic) => {
              const active = selectedReligionSubTopic.toLowerCase() === topic.toLowerCase();
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() => onSelectReligionSubTopic(topic)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-sky-600 text-white border-sky-600 dark:bg-sky-500 dark:text-slate-950 dark:border-sky-500'
                      : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {topic}
                </button>
              );
            })}

            {!addingSubTopic ? (
              <button
                type="button"
                onClick={() => setAddingSubTopic(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg border border-dashed border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Sub-Topik</span>
              </button>
            ) : (
              <form onSubmit={handleAddSubTopicSubmit} className="inline-flex items-center gap-1.5">
                <input
                  type="text"
                  value={customSubTopicInput}
                  onChange={(e) => setCustomSubTopicInput(e.target.value)}
                  placeholder="Nama sub-topik baru..."
                  className="h-8 px-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                  autoFocus
                />
                <button
                  type="submit"
                  className="h-8 px-2.5 text-xs font-medium rounded-lg bg-sky-600 text-white hover:bg-sky-700"
                >
                  Simpan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddingSubTopic(false);
                    setCustomSubTopicInput('');
                  }}
                  className="h-8 px-2 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                >
                  Batal
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
