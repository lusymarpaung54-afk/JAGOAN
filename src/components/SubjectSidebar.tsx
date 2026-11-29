import {
  Activity,
  BookOpen,
  Calculator,
  Compass,
  Cpu,
  FlaskConical,
  Globe,
  Languages,
  Layers,
  Moon,
  Palette,
  Scale,
  Sun,
  X,
} from 'lucide-react';
import { SUBJECTS } from '../data/subjects';
import { Question, SubjectId, UserProgress } from '../types/quiz';

interface SubjectSidebarProps {
  selectedSubject: SubjectId | 'semua';
  onSelectSubject: (subject: SubjectId | 'semua') => void;
  allQuestions: Question[];
  progress: UserProgress;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function getSubjectIcon(id: SubjectId) {
  switch (id) {
    case 'matematika':
      return Calculator;
    case 'bahasa-indonesia':
      return BookOpen;
    case 'bahasa-inggris':
      return Languages;
    case 'ipa':
      return FlaskConical;
    case 'ips':
      return Globe;
    case 'ppkn':
      return Scale;
    case 'informatika':
      return Cpu;
    case 'seni-budaya':
      return Palette;
    case 'pjok':
      return Activity;
    case 'bahasa-daerah':
      return Compass;
    case 'pendidikan-agama':
      return Layers;
  }
}

export function SubjectSidebar({
  selectedSubject,
  onSelectSubject,
  allQuestions,
  progress,
  theme,
  onToggleTheme,
  mobileOpen,
  onCloseMobile,
}: SubjectSidebarProps) {
  const totalQuestions = allQuestions.length;
  const totalAnswered = Object.keys(progress.answeredById).length;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Mata Pelajaran
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
            11 Mapel · {totalQuestions} Soal
          </p>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Tutup sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        <button
          type="button"
          onClick={() => {
            onSelectSubject('semua');
            onCloseMobile();
          }}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-left text-sm transition-colors ${
            selectedSubject === 'semua'
              ? 'bg-sky-50 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 font-semibold'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
          }`}
        >
          <span className="truncate">Semua Mata Pelajaran</span>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
            {totalAnswered}/{totalQuestions}
          </span>
        </button>

        <div className="pt-2 pb-1 px-3">
          <div className="h-px bg-slate-200 dark:bg-slate-800" />
        </div>

        {SUBJECTS.map((subject) => {
          const Icon = getSubjectIcon(subject.id);
          const subjectQuestions = allQuestions.filter((q) => q.subjectId === subject.id);
          const answeredCount = subjectQuestions.filter(
            (q) => Boolean(progress.answeredById[q.id])
          ).length;
          const isActive = selectedSubject === subject.id;

          return (
            <button
              key={subject.id}
              type="button"
              onClick={() => {
                onSelectSubject(subject.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-left text-sm transition-colors ${
                isActive
                  ? 'bg-sky-50 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 font-semibold'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive
                      ? 'text-sky-600 dark:text-sky-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span className="truncate">{subject.shortName}</span>
              </span>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                {answeredCount}/{subjectQuestions.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Theme Switcher Footer */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 transition-colors"
        >
          <span className="flex items-center gap-2.5">
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" />
            )}
            <span>{theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}</span>
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {theme === 'dark' ? 'Gelap' : 'Terang'}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 sticky top-16 h-[calc(100vh-4rem)]">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-50 w-72 max-w-[85vw] h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
