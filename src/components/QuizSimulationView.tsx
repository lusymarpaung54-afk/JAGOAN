import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Play,
  RotateCcw,
  Shuffle,
  Trophy,
  XCircle,
} from 'lucide-react';
import { getSubjectById } from '../data/subjects';
import {
  EducationLevel,
  ExamPackageRecord,
  Question,
  QuizSessionRecord,
  SubjectId,
} from '../types/quiz';
import { checkAnswer } from '../utils/storage';

interface QuizSimulationViewProps {
  filteredQuestions: Question[];
  allQuestionsPool?: Question[];
  selectedSubject: SubjectId | 'semua';
  levelFilter: EducationLevel | 'semua';
  activeExamPackage?: ExamPackageRecord | null;
  onClearExamPackage?: () => void;
  onCompleteQuiz: (session: QuizSessionRecord, itemResults: Array<{ question: Question; selectedAnswer: string; isCorrect: boolean }>) => void;
  onResetFilters: () => void;
}

type QuizPhase = 'setup' | 'running' | 'result';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function QuizSimulationView({
  filteredQuestions,
  allQuestionsPool,
  selectedSubject,
  levelFilter,
  activeExamPackage = null,
  onClearExamPackage,
  onCompleteQuiz,
  onResetFilters,
}: QuizSimulationViewProps) {
  const [phase, setPhase] = useState<QuizPhase>('setup');
  const [requestedCount, setRequestedCount] = useState<number>(5);
  const [shouldShuffle, setShouldShuffle] = useState<boolean>(true);
  const [quizQuestions, setQuizQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [lastScore, setLastScore] = useState<{ correct: number; total: number; score: number } | null>(null);

  const poolForLookup = allQuestionsPool ?? filteredQuestions;

  const resolvedPackageQuestions = useMemo(() => {
    if (!activeExamPackage) return [];
    const byId = new Map(poolForLookup.map((q) => [q.id, q]));
    return activeExamPackage.questionIds
      .map((id) => byId.get(id))
      .filter((q): q is Question => Boolean(q));
  }, [activeExamPackage, poolForLookup]);

  useEffect(() => {
    if (activeExamPackage && resolvedPackageQuestions.length > 0) {
      setQuizQuestions(resolvedPackageQuestions);
      setCurrentIndex(0);
      setAnswers({});
      setLastScore(null);
      setPhase('running');
    }
  }, [activeExamPackage, resolvedPackageQuestions]);

  const subjectMeta = selectedSubject === 'semua' ? null : getSubjectById(selectedSubject);
  const availableCount = filteredQuestions.length;

  const effectiveCount = useMemo(() => {
    if (availableCount === 0) return 0;
    if (requestedCount === 0 || requestedCount > availableCount) return availableCount;
    return requestedCount;
  }, [availableCount, requestedCount]);

  const startQuiz = () => {
    if (activeExamPackage && resolvedPackageQuestions.length > 0) {
      setQuizQuestions(resolvedPackageQuestions);
      setCurrentIndex(0);
      setAnswers({});
      setLastScore(null);
      setPhase('running');
      return;
    }
    if (filteredQuestions.length === 0) return;
    const pool = shouldShuffle ? shuffleArray(filteredQuestions) : [...filteredQuestions];
    const picked = pool.slice(0, effectiveCount);
    setQuizQuestions(picked);
    setCurrentIndex(0);
    setAnswers({});
    setLastScore(null);
    setPhase('running');
  };

  const handleFinishQuiz = () => {
    const itemResults = quizQuestions.map((q) => {
      const selectedAnswer = answers[q.id] ?? '';
      const isCorrect = checkAnswer(q, selectedAnswer);
      return { question: q, selectedAnswer, isCorrect };
    });

    const correctCount = itemResults.filter((r) => r.isCorrect).length;
    const totalQuestions = quizQuestions.length;
    const score = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    const pkgSubj = activeExamPackage ? getSubjectById(activeExamPackage.subjectId) : null;
    const session: QuizSessionRecord = {
      id: `quiz-${Date.now()}`,
      subjectId: activeExamPackage ? activeExamPackage.subjectId : selectedSubject,
      subjectLabel: activeExamPackage
        ? `${activeExamPackage.title} (${pkgSubj?.shortName ?? activeExamPackage.subjectId})`
        : subjectMeta
        ? subjectMeta.name
        : 'Semua Mata Pelajaran',
      levelFilter: activeExamPackage ? activeExamPackage.level : levelFilter,
      totalQuestions,
      correctCount,
      score,
      completedAt: Date.now(),
    };

    setLastScore({ correct: correctCount, total: totalQuestions, score });
    onCompleteQuiz(session, itemResults);
    setPhase('result');
  };

  const currentQuestion = quizQuestions[currentIndex];
  const answeredTotal = quizQuestions.filter((q) => (answers[q.id] ?? '').trim() !== '').length;

  if (phase === 'setup') {
    return (
      <div className="space-y-6">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Simulasi Kuis Interaktif
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Kerjakan beberapa soal secara beruntun tanpa melihat pembahasan terlebih dahulu, lalu evaluasi skor akhir Anda.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 max-w-2xl space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Cakupan Mata Pelajaran</div>
              <div className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {subjectMeta ? subjectMeta.name : 'Semua Mata Pelajaran'}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Soal Sesuai Filter</div>
              <div className="font-mono text-base font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                {availableCount} soal tersedia
              </div>
            </div>
          </div>

          {availableCount === 0 ? (
            <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-sm text-amber-900 dark:text-amber-200 space-y-3">
              <p>Tidak ada soal yang tersedia untuk kombinasi filter saat ini.</p>
              <button
                type="button"
                onClick={onResetFilters}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-amber-600 text-white hover:bg-amber-700"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-2.5">
                <span className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                  Jumlah Soal Simulasi
                </span>
                <div className="flex flex-wrap gap-2">
                  {[
                    { value: 5, label: '5 Soal' },
                    { value: 10, label: '10 Soal' },
                    { value: 15, label: '15 Soal' },
                    { value: 30, label: '30 Soal' },
                    { value: 0, label: `Semua (${availableCount})` },
                  ].map((opt) => {
                    const isSelected = requestedCount === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setRequestedCount(opt.value)}
                        className={`px-4 py-2 text-sm font-medium rounded-lg border transition-colors ${
                          isSelected
                            ? 'bg-sky-600 text-white border-sky-600 dark:bg-sky-500 dark:text-slate-950 dark:border-sky-500'
                            : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={shouldShuffle}
                  onChange={(e) => setShouldShuffle(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <span className="inline-flex items-center gap-1.5 text-sm text-slate-700 dark:text-slate-300">
                  <Shuffle className="w-4 h-4 text-slate-400" />
                  Acak urutan soal sebelum kuis dimulai
                </span>
              </label>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={startQuiz}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 transition-colors"
                >
                  <Play className="w-4 h-4" />
                  <span>Mulai Simulasi ({effectiveCount} Soal)</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  if (phase === 'running' && currentQuestion) {
    const qSubject = getSubjectById(currentQuestion.subjectId);
    const currentValue = answers[currentQuestion.id] ?? '';
    const progressPercent = Math.round(((currentIndex + 1) / quizQuestions.length) * 100);

    return (
      <div className="space-y-5 max-w-3xl">
        {activeExamPackage && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Paket Ujian Guru · Kode{' '}
                <span className="font-mono font-semibold text-sky-700 dark:text-sky-400">
                  {activeExamPackage.accessCode}
                </span>
                {' · '}
                {activeExamPackage.durationMinutes} menit
              </div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                {activeExamPackage.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Disusun oleh {activeExamPackage.authorName}
                {activeExamPackage.schoolName ? ` (${activeExamPackage.schoolName})` : ''}
                {activeExamPackage.description ? ` — ${activeExamPackage.description}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClearExamPackage?.();
                setPhase('setup');
              }}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              Keluar Paket
            </button>
          </div>
        )}

        {/* Progress Header */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              Soal {String(currentIndex + 1).padStart(2, '0')} dari{' '}
              {String(quizQuestions.length).padStart(2, '0')}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              Terjawab: {answeredTotal}/{quizQuestions.length}
            </div>
          </div>

          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-sky-600 dark:bg-sky-400 transition-all duration-200"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Question Index Navigator */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {quizQuestions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const hasAnswer = (answers[q.id] ?? '').trim() !== '';
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`w-8 h-8 rounded-md font-mono text-xs font-semibold tabular-nums border transition-colors ${
                    isCurrent
                      ? 'bg-sky-600 text-white border-sky-600 dark:bg-sky-500 dark:text-slate-950 dark:border-sky-500'
                      : hasAnswer
                      ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                      : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Question Card */}
        <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {qSubject?.shortName ?? currentQuestion.subjectId}
            </span>
            {currentQuestion.subTopic && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-sky-700 dark:text-sky-400 font-medium">
                  {currentQuestion.subTopic}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{currentQuestion.level}</span>
            <span aria-hidden="true">·</span>
            <span>{currentQuestion.difficulty}</span>
            <span aria-hidden="true">·</span>
            <span>{currentQuestion.topic}</span>
          </div>

          <p className="text-base sm:text-lg leading-relaxed font-medium text-slate-900 dark:text-slate-100">
            {currentQuestion.prompt}
          </p>

          {currentQuestion.type === 'pilihan-ganda' && currentQuestion.options && (
            <div className="space-y-2.5">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = currentValue === opt;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt }))
                    }
                    className={`w-full min-h-[44px] px-4 py-2.5 rounded-lg border text-left text-sm sm:text-[15px] flex items-center gap-3 transition-colors ${
                      isSelected
                        ? 'border-sky-600 dark:border-sky-400 bg-sky-50 dark:bg-sky-950/50 text-sky-950 dark:text-sky-100 font-medium'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-md font-mono text-xs font-semibold flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {OPTION_LETTERS[idx] ?? idx + 1}
                    </span>
                    <span className="flex-1">{opt}</span>
                  </button>
                );
              })}
            </div>
          )}

          {currentQuestion.type === 'benar-salah' && (
            <div className="grid grid-cols-2 gap-3 max-w-md">
              {['Benar', 'Salah'].map((opt) => {
                const isSelected = currentValue === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt }))
                    }
                    className={`min-h-[44px] px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                      isSelected
                        ? 'border-sky-600 dark:border-sky-400 bg-sky-50 dark:bg-sky-950/50 text-sky-950 dark:text-sky-100'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          )}

          {currentQuestion.type === 'isian' && (
            <div className="max-w-md">
              <input
                type="text"
                value={currentValue}
                onChange={(e) =>
                  setAnswers((prev) => ({ ...prev, [currentQuestion.id]: e.target.value }))
                }
                placeholder="Ketik jawaban singkat Anda..."
                className="w-full h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-600"
              />
            </div>
          )}

          {/* Prev / Next / Finish Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Sebelumnya</span>
            </button>

            <div className="flex items-center gap-2.5">
              {currentIndex < quizQuestions.length - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIndex((i) => Math.min(quizQuestions.length - 1, i + 1))
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 transition-colors"
                >
                  <span>Selanjutnya</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleFinishQuiz}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                >
                  <span>Selesaikan Kuis</span>
                </button>
              )}
            </div>
          </div>
        </article>
      </div>
    );
  }

  // Result Phase
  const scoreValue = lastScore?.score ?? 0;
  const feedbackMessage =
    scoreValue >= 85
      ? 'Sangat baik! Pemahaman Anda pada materi ini sudah sangat kuat.'
      : scoreValue >= 65
      ? 'Cukup baik! Tinjau kembali pembahasan untuk menyempurnakan pemahaman.'
      : 'Terus berlatih! Pelajari pembahasan di bawah ini dan coba ulangi kuis.';

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Score Summary Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-sky-700 dark:text-sky-400">
              <Trophy className="w-4 h-4" />
              <span>Hasil Simulasi Kuis</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
              {activeExamPackage
                ? activeExamPackage.title
                : subjectMeta
                ? subjectMeta.name
                : 'Semua Mata Pelajaran'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">{feedbackMessage}</p>
          </div>

          <div className="px-6 py-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center shrink-0">
            <div className="text-xs text-slate-500 dark:text-slate-400">Skor Akhir</div>
            <div className="font-mono text-4xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
              {scoreValue}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
              {lastScore?.correct ?? 0} benar dari {lastScore?.total ?? 0} soal
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={startQuiz}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Ulangi Simulasi</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClearExamPackage?.();
              setPhase('setup');
            }}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {activeExamPackage ? 'Kembali ke Simulasi Umum' : 'Ubah Pengaturan Kuis'}
          </button>
        </div>
      </div>

      {/* Detailed Review */}
      <div className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          Ulasan Jawaban & Pembahasan
        </h2>
        {quizQuestions.map((q, idx) => {
          const userAnswer = answers[q.id] ?? '';
          const isCorrect = checkAnswer(q, userAnswer);
          const qSubj = getSubjectById(q.subjectId);

          return (
            <div
              key={q.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>{' '}
                  · {qSubj?.shortName ?? q.subjectId} · {q.level} · {q.topic}
                </span>
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    isCorrect
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-700 dark:text-rose-400'
                  }`}
                >
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Benar</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4" />
                      <span>Salah</span>
                    </>
                  )}
                </span>
              </div>

              <p className="text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100">
                {q.prompt}
              </p>

              <div className="text-sm space-y-1">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Jawaban Anda: </span>
                  <span
                    className={`font-medium ${
                      isCorrect
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {userAnswer.trim() ? userAnswer : '(Tidak dijawab)'}
                  </span>
                </div>
                {!isCorrect && (
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Kunci Jawaban: </span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                      {q.correctAnswer}
                    </span>
                  </div>
                )}
              </div>

              <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 p-3.5 text-sm text-slate-700 dark:text-slate-300">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  Pembahasan:{' '}
                </span>
                {q.explanation}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
