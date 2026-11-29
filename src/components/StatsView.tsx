import { useState } from 'react';
import { BarChart3, RotateCcw } from 'lucide-react';
import { SUBJECTS } from '../data/subjects';
import { Question, SubjectId, UserProgress } from '../types/quiz';

interface StatsViewProps {
  allQuestions: Question[];
  customQuestionCount: number;
  progress: UserProgress;
  onResetProgress: () => void;
  onJumpToSubject: (subjectId: SubjectId) => void;
}

export function StatsView({
  allQuestions,
  customQuestionCount,
  progress,
  onResetProgress,
  onJumpToSubject,
}: StatsViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const answeredList = Object.values(progress.answeredById);
  const totalAnswered = answeredList.length;
  const totalCorrect = answeredList.filter((r) => r.isCorrect).length;
  const overallAccuracy =
    totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

  const avgQuizScore =
    progress.quizHistory.length > 0
      ? Math.round(
          progress.quizHistory.reduce((sum, item) => sum + item.score, 0) /
            progress.quizHistory.length
        )
      : 0;

  const formatDate = (ts: number) => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(ts));
    } catch {
      return '-';
    }
  };

  return (
    <div className="space-y-8">
      {/* Header + Reset Button */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Statistik & Progres Belajar
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Ringkasan capaian latihan soal dan hasil simulasi kuis per mata pelajaran yang tersimpan otomatis.
          </p>
        </div>

        <div className="shrink-0">
          {!confirmReset ? (
            <button
              type="button"
              disabled={totalAnswered === 0 && progress.quizHistory.length === 0}
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-rose-200 dark:border-rose-900/70 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Progres</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-2.5 p-2 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50">
              <span className="text-xs font-medium text-rose-900 dark:text-rose-200">
                Hapus semua progres?
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="px-2.5 py-1 text-xs font-semibold rounded-md bg-rose-600 text-white hover:bg-rose-700"
              >
                Ya, Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:underline"
              >
                Batal
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 4-Column Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Soal Terjawab</div>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1.5">
            {totalAnswered}
            <span className="text-sm font-normal text-slate-400 dark:text-slate-500">
              /{allQuestions.length}
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Akurasi Jawaban</div>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1.5">
            {overallAccuracy}%
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Rata-Rata Simulasi</div>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1.5">
            {progress.quizHistory.length > 0 ? avgQuizScore : '-'}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Soal Buatan Sendiri</div>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1.5">
            {customQuestionCount}
          </div>
        </div>
      </div>

      {/* Per-Subject Breakdown Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Progres per Mata Pelajaran
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Klik mata pelajaran untuk berlatih
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/60">
                <th className="py-3 px-5">Mata Pelajaran</th>
                <th className="py-3 px-4 text-right">Bank Soal</th>
                <th className="py-3 px-4 text-right">Dijawab</th>
                <th className="py-3 px-4 text-right">Benar</th>
                <th className="py-3 px-5 w-48">Akurasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {SUBJECTS.map((subject) => {
                const subjQuestions = allQuestions.filter((q) => q.subjectId === subject.id);
                const subjAnswered = subjQuestions.filter(
                  (q) => Boolean(progress.answeredById[q.id])
                );
                const subjCorrect = subjAnswered.filter(
                  (q) => progress.answeredById[q.id]?.isCorrect
                );
                const accuracy =
                  subjAnswered.length > 0
                    ? Math.round((subjCorrect.length / subjAnswered.length) * 100)
                    : 0;

                return (
                  <tr
                    key={subject.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-5">
                      <button
                        type="button"
                        onClick={() => onJumpToSubject(subject.id)}
                        className="font-medium text-slate-900 dark:text-slate-100 hover:text-sky-600 dark:hover:text-sky-400 text-left"
                      >
                        {subject.name}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {subjQuestions.length}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {subjAnswered.length}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      {subjCorrect.length}
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-sky-600 dark:bg-sky-400 transition-all duration-200"
                            style={{ width: `${accuracy}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 w-10 text-right">
                          {subjAnswered.length > 0 ? `${accuracy}%` : '-'}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Quiz Simulation History */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Riwayat Simulasi Kuis
          </h2>
        </div>

        {progress.quizHistory.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <BarChart3 className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Belum ada riwayat simulasi kuis. Selesaikan minimal satu sesi di menu Simulasi Kuis untuk melihat rekam skor di sini.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {progress.quizHistory.slice(0, 10).map((session) => (
              <div
                key={session.id}
                className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div>
                  <div className="font-medium text-slate-900 dark:text-slate-100">
                    {session.subjectLabel}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {formatDate(session.completedAt)} · Jenjang:{' '}
                    {session.levelFilter === 'semua' ? 'Semua' : session.levelFilter}
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <span className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Skor {session.score}
                  </span>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {session.correctCount}/{session.totalQuestions} benar
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
