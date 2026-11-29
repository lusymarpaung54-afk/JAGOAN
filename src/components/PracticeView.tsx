import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Plus,
  RotateCcw,
  Trash2,
  XCircle,
} from 'lucide-react';
import { getSubjectById } from '../data/subjects';
import { AnsweredRecord, AppMode, Question, SubjectId } from '../types/quiz';
import { checkAnswer } from '../utils/storage';

interface PracticeViewProps {
  questions: Question[];
  selectedSubject: SubjectId | 'semua';
  answeredById: Record<string, AnsweredRecord>;
  onRecordAnswer: (question: Question, selectedAnswer: string, isCorrect: boolean) => void;
  onDeleteCustomQuestion: (id: string) => void;
  onResetFilters: () => void;
  onNavigateMode: (mode: AppMode) => void;
}

function getTypeLabel(type: Question['type']) {
  if (type === 'pilihan-ganda') return 'Pilihan Ganda';
  if (type === 'benar-salah') return 'Benar / Salah';
  return 'Isian Singkat';
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];
const PAGE_SIZE = 10;

export function PracticeView({
  questions,
  selectedSubject,
  answeredById,
  onRecordAnswer,
  onDeleteCustomQuestion,
  onResetFilters,
  onNavigateMode,
}: PracticeViewProps) {
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const totalPages = Math.max(1, Math.ceil(questions.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedSubject, questions.length]);

  const startIdx = (safePage - 1) * PAGE_SIZE;
  const visibleQuestions = questions.slice(startIdx, startIdx + PAGE_SIZE);

  const activeSubjectMeta =
    selectedSubject === 'semua' ? null : getSubjectById(selectedSubject);

  const handleSelectOption = (questionId: string, value: string) => {
    setDraftAnswers((prev) => ({ ...prev, [questionId]: value }));
    // Reset checked state if user changes selection before re-checking
    if (checkedIds[questionId]) {
      setCheckedIds((prev) => ({ ...prev, [questionId]: false }));
    }
  };

  const handleCheck = (question: Question) => {
    const chosen = draftAnswers[question.id] ?? answeredById[question.id]?.selectedAnswer ?? '';
    if (!chosen.trim()) return;
    const isCorrect = checkAnswer(question, chosen);
    setCheckedIds((prev) => ({ ...prev, [question.id]: true }));
    onRecordAnswer(question, chosen, isCorrect);
  };

  const handleRetryQuestion = (questionId: string) => {
    setDraftAnswers((prev) => ({ ...prev, [questionId]: '' }));
    setCheckedIds((prev) => ({ ...prev, [questionId]: false }));
  };

  const goToPage = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      {/* Subject Summary Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            {activeSubjectMeta ? activeSubjectMeta.name : 'Semua Mata Pelajaran'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            {activeSubjectMeta
              ? activeSubjectMeta.description
              : 'Kumpulan soal latihan lintas 11 mata pelajaran Kurikulum Indonesia untuk jenjang SD, SMP, dan SMA/SMK.'}
          </p>
        </div>
        <div className="text-sm text-slate-500 dark:text-slate-400 font-mono tabular-nums shrink-0">
          {questions.length} soal tersedia
        </div>
      </div>

      {/* Empty State */}
      {questions.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 sm:p-12 text-center space-y-4">
          <BookOpenCheck className="w-10 h-10 text-slate-400 dark:text-slate-500 mx-auto" />
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Tidak ada soal yang cocok dengan filter
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Coba ubah kata kunci pencarian, pilih jenjang atau kesulitan lain, atau tambahkan soal baru ke mata pelajaran ini.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onResetFilters}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Reset Filter
            </button>
            <button
              type="button"
              onClick={() => onNavigateMode('tambah')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Soal Baru</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {visibleQuestions.map((q, index) => {
            const absoluteNumber = startIdx + index + 1;
            const subjectMeta = getSubjectById(q.subjectId);
            const savedRecord = answeredById[q.id];
            const currentAnswer =
              draftAnswers[q.id] !== undefined
                ? draftAnswers[q.id]
                : savedRecord?.selectedAnswer ?? '';
            const isChecked = checkedIds[q.id] === true || (draftAnswers[q.id] === undefined && Boolean(savedRecord));
            const isCorrect = isChecked ? checkAnswer(q, currentAnswer) : false;

            return (
              <article
                key={q.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4"
              >
                {/* Unboxed Metadata Line */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                      {String(absoluteNumber).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {subjectMeta?.shortName ?? q.subjectId}
                    </span>
                    {q.subTopic && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-sky-700 dark:text-sky-400">
                          {q.subTopic}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{q.level}</span>
                    <span aria-hidden="true">·</span>
                    <span>{q.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span>{getTypeLabel(q.type)}</span>
                    {q.topic && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-600 dark:text-slate-300">{q.topic}</span>
                      </>
                    )}
                    {q.isCustom && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-700 dark:text-amber-400 font-medium">
                          Buatan Sendiri
                        </span>
                      </>
                    )}
                    {q.isCloud && q.authorName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-sky-700 dark:text-sky-400 font-medium">
                          Guru: {q.authorName}
                          {q.schoolName ? ` (${q.schoolName})` : ''}
                        </span>
                      </>
                    )}
                  </div>

                  {q.isCustom && (
                    <div className="flex items-center gap-2">
                      {confirmDeleteId === q.id ? (
                        <div className="inline-flex items-center gap-2">
                          <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                            Hapus soal ini?
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteCustomQuestion(q.id);
                              setConfirmDeleteId(null);
                            }}
                            className="text-xs font-semibold text-rose-700 dark:text-rose-300 hover:underline"
                          >
                            Ya, Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(q.id)}
                          className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                          title="Hapus soal buatan sendiri"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Question Prompt */}
                <p className="text-base sm:text-[17px] leading-relaxed font-medium text-slate-900 dark:text-slate-100">
                  {q.prompt}
                </p>

                {/* Options / Input Area */}
                {q.type === 'pilihan-ganda' && q.options && (
                  <div className="grid grid-cols-1 gap-2.5 pt-1">
                    {q.options.map((opt, optIdx) => {
                      const isSelected = currentAnswer === opt;
                      const isRightOption =
                        isChecked &&
                        opt.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
                      const isWrongSelected = isChecked && isSelected && !isRightOption;

                      let optionStyle =
                        'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-100/70 dark:hover:bg-slate-800/70';

                      if (isRightOption) {
                        optionStyle =
                          'border-emerald-500 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100';
                      } else if (isWrongSelected) {
                        optionStyle =
                          'border-rose-500 dark:border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-950 dark:text-rose-100';
                      } else if (isSelected) {
                        optionStyle =
                          'border-sky-600 dark:border-sky-400 bg-sky-50/80 dark:bg-sky-950/50 text-sky-950 dark:text-sky-100';
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => handleSelectOption(q.id, opt)}
                          className={`w-full min-h-[44px] px-4 py-2.5 rounded-lg border text-left text-sm sm:text-[15px] flex items-center gap-3 transition-colors focus-visible:outline-2 focus-visible:outline-sky-600 ${optionStyle}`}
                        >
                          <span
                            className={`w-7 h-7 rounded-md font-mono text-xs font-semibold flex items-center justify-center shrink-0 ${
                              isRightOption
                                ? 'bg-emerald-600 text-white'
                                : isWrongSelected
                                ? 'bg-rose-600 text-white'
                                : isSelected
                                ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {OPTION_LETTERS[optIdx] ?? optIdx + 1}
                          </span>
                          <span className="flex-1 leading-snug">{opt}</span>
                          {isRightOption && (
                            <CheckCircle2
                              className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                              aria-label="Jawaban benar"
                            />
                          )}
                          {isWrongSelected && (
                            <XCircle
                              className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0"
                              aria-label="Jawaban salah"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {q.type === 'benar-salah' && (
                  <div className="grid grid-cols-2 gap-3 pt-1 max-w-md">
                    {['Benar', 'Salah'].map((opt) => {
                      const isSelected = currentAnswer === opt;
                      const isRightOption =
                        isChecked &&
                        opt.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
                      const isWrongSelected = isChecked && isSelected && !isRightOption;

                      let btnClass =
                        'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800';
                      if (isRightOption) {
                        btnClass =
                          'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100 font-semibold';
                      } else if (isWrongSelected) {
                        btnClass =
                          'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100 font-semibold';
                      } else if (isSelected) {
                        btnClass =
                          'border-sky-600 dark:border-sky-400 bg-sky-50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-100 font-semibold';
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleSelectOption(q.id, opt)}
                          className={`min-h-[44px] px-4 py-2.5 rounded-lg border text-sm flex items-center justify-center gap-2 transition-colors ${btnClass}`}
                        >
                          <span>{opt}</span>
                          {isRightOption && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                          )}
                          {isWrongSelected && (
                            <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {q.type === 'isian' && (
                  <div className="pt-1 max-w-md">
                    <input
                      type="text"
                      value={currentAnswer}
                      onChange={(e) => handleSelectOption(q.id, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleCheck(q);
                        }
                      }}
                      placeholder="Ketik jawaban singkat Anda..."
                      aria-label="Jawaban isian singkat"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-600"
                    />
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={!currentAnswer.trim()}
                    onClick={() => handleCheck(q)}
                    className="px-4 py-2 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-45 disabled:pointer-events-none text-white dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 transition-colors"
                  >
                    Periksa Jawaban
                  </button>

                  {isChecked && (
                    <button
                      type="button"
                      onClick={() => handleRetryQuestion(q.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Ulangi Soal</span>
                    </button>
                  )}
                </div>

                {/* Result & Explanation Box */}
                {isChecked && (
                  <div
                    className={`rounded-lg border p-4 space-y-2 ${
                      isCorrect
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/70'
                        : 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/70'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                          <span className="text-emerald-900 dark:text-emerald-200">
                            Jawaban Benar
                          </span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 text-rose-700 dark:text-rose-400 shrink-0" />
                          <span className="text-rose-900 dark:text-rose-200">
                            Jawaban Belum Tepat · Kunci Jawaban: {q.correctAnswer}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        Pembahasan:{' '}
                      </span>
                      {q.explanation}
                    </p>
                  </div>
                )}
              </article>
            );
          })}

          {/* Pagination Bar */}
          {totalPages > 1 && (
            <nav
              aria-label="Navigasi halaman soal"
              className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-3.5"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                Menampilkan {startIdx + 1}–{Math.min(startIdx + PAGE_SIZE, questions.length)} dari{' '}
                {questions.length} soal · Halaman {safePage}/{totalPages}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => goToPage(safePage - 1)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Sebelumnya</span>
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => goToPage(safePage + 1)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-40 disabled:pointer-events-none text-white dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Berikutnya</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}
