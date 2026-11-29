import { useState } from 'react';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { getSubjectById, SUBJECTS } from '../data/subjects';
import {
  DifficultyLevel,
  EducationLevel,
  Question,
  QuestionType,
  SubjectId,
} from '../types/quiz';

interface AddQuestionViewProps {
  initialSubject: SubjectId | 'semua';
  religionSubTopics: string[];
  defaultReligionSubTopic: string;
  customQuestions: Question[];
  onAddQuestion: (question: Question) => void;
  onDeleteCustomQuestion: (id: string) => void;
  onAddCustomReligionSubTopic: (subTopic: string) => void;
  onGoToPracticeSubject: (subject: SubjectId) => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

export function AddQuestionView({
  initialSubject,
  religionSubTopics,
  defaultReligionSubTopic,
  customQuestions,
  onAddQuestion,
  onDeleteCustomQuestion,
  onAddCustomReligionSubTopic,
  onGoToPracticeSubject,
}: AddQuestionViewProps) {
  const [subjectId, setSubjectId] = useState<SubjectId>(
    initialSubject === 'semua' ? 'matematika' : initialSubject
  );
  const [subTopic, setSubTopic] = useState<string>(
    defaultReligionSubTopic !== 'semua' ? defaultReligionSubTopic : 'Islam'
  );
  const [customSubTopicText, setCustomSubTopicText] = useState<string>('');
  const [regionSubTopic, setRegionSubTopic] = useState<string>('');
  const [level, setLevel] = useState<EducationLevel>('SMP');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Sedang');
  const [type, setType] = useState<QuestionType>('pilihan-ganda');
  const [topic, setTopic] = useState<string>('');
  const [prompt, setPrompt] = useState<string>('');
  const [pgOptions, setPgOptions] = useState<string[]>(['', '', '', '']);
  const [pgCorrectIndex, setPgCorrectIndex] = useState<number>(0);
  const [bsCorrect, setBsCorrect] = useState<'Benar' | 'Salah'>('Benar');
  const [isianCorrect, setIsianCorrect] = useState<string>('');
  const [isianAliases, setIsianAliases] = useState<string>('');
  const [explanation, setExplanation] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [savedBanner, setSavedBanner] = useState<{ subjectId: SubjectId; topic: string } | null>(
    null
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSavedBanner(null);

    if (!topic.trim()) {
      setErrorMsg('Mohon isi topik atau materi soal terlebih dahulu.');
      return;
    }
    if (!prompt.trim()) {
      setErrorMsg('Mohon isi teks pertanyaan.');
      return;
    }
    if (!explanation.trim()) {
      setErrorMsg('Mohon isi pembahasan singkat agar peserta didik dapat belajar dari kunci jawaban.');
      return;
    }

    let resolvedSubTopic: string | undefined;
    if (subjectId === 'pendidikan-agama') {
      if (subTopic === '__custom__') {
        const trimmed = customSubTopicText.trim();
        if (!trimmed) {
          setErrorMsg('Mohon isi nama sub-topik agama kustom.');
          return;
        }
        onAddCustomReligionSubTopic(trimmed);
        resolvedSubTopic = trimmed;
      } else {
        resolvedSubTopic = subTopic;
      }
    } else if (subjectId === 'bahasa-daerah' && regionSubTopic.trim()) {
      resolvedSubTopic = regionSubTopic.trim();
    }

    let options: string[] | undefined;
    let correctAnswer = '';
    let acceptedAnswers: string[] | undefined;

    if (type === 'pilihan-ganda') {
      const cleaned = pgOptions.map((o) => o.trim());
      if (cleaned.some((o) => !o)) {
        setErrorMsg('Semua 4 pilihan jawaban (A, B, C, D) wajib diisi.');
        return;
      }
      options = cleaned;
      correctAnswer = cleaned[pgCorrectIndex] ?? cleaned[0];
    } else if (type === 'benar-salah') {
      options = ['Benar', 'Salah'];
      correctAnswer = bsCorrect;
    } else {
      if (!isianCorrect.trim()) {
        setErrorMsg('Mohon isi kunci jawaban singkat.');
        return;
      }
      correctAnswer = isianCorrect.trim();
      const aliasList = isianAliases
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (aliasList.length > 0) {
        acceptedAnswers = [correctAnswer, ...aliasList];
      }
    }

    const newQuestion: Question = {
      id: `custom-${Date.now()}`,
      subjectId,
      subTopic: resolvedSubTopic,
      level,
      difficulty,
      type,
      topic: topic.trim(),
      prompt: prompt.trim(),
      options,
      correctAnswer,
      acceptedAnswers,
      explanation: explanation.trim(),
      isCustom: true,
      createdAt: Date.now(),
    };

    onAddQuestion(newQuestion);
    setSavedBanner({ subjectId, topic: topic.trim() });

    // Reset prompt/answers while keeping subject/level convenient for batch entry
    setTopic('');
    setPrompt('');
    setPgOptions(['', '', '', '']);
    setPgCorrectIndex(0);
    setIsianCorrect('');
    setIsianAliases('');
    setExplanation('');
    setCustomSubTopicText('');
  };

  return (
    <div className="space-y-8 max-w-3xl">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Tambah Soal Sendiri
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Buat soal baru untuk mata pelajaran mana pun. Semua soal yang Anda tambahkan tersimpan otomatis di peramban (localStorage).
        </p>
      </div>

      {savedBanner && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-emerald-900 dark:text-emerald-200">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>
              Soal topik <strong>{savedBanner.topic}</strong> berhasil disimpan ke bank soal lokal.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onGoToPracticeSubject(savedBanner.subjectId)}
            className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 underline underline-offset-2"
          >
            Lihat di Latihan Soal
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-7 space-y-5"
      >
        {errorMsg && (
          <div className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-800 dark:text-rose-200">
            {errorMsg}
          </div>
        )}

        {/* Subject & Sub-Topic Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="add-subject"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Mata Pelajaran
            </label>
            <select
              id="add-subject"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value as SubjectId)}
              className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            >
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {subjectId === 'pendidikan-agama' ? (
            <div className="space-y-1.5">
              <label
                htmlFor="add-religion-subtopic"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Sub-Topik Agama
              </label>
              <select
                id="add-religion-subtopic"
                value={subTopic}
                onChange={(e) => setSubTopic(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              >
                {religionSubTopics.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
                <option value="__custom__">+ Tulis Sub-Topik Kustom...</option>
              </select>
              {subTopic === '__custom__' && (
                <input
                  type="text"
                  value={customSubTopicText}
                  onChange={(e) => setCustomSubTopicText(e.target.value)}
                  placeholder="Contoh: Kepercayaan / Budi Pekerti"
                  className="mt-2 w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                />
              )}
            </div>
          ) : subjectId === 'bahasa-daerah' ? (
            <div className="space-y-1.5">
              <label
                htmlFor="add-region-subtopic"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Bahasa / Muatan Lokal (Opsional)
              </label>
              <input
                id="add-region-subtopic"
                type="text"
                value={regionSubTopic}
                onChange={(e) => setRegionSubTopic(e.target.value)}
                placeholder="Contoh: Bahasa Jawa, Bahasa Sunda, Bahasa Bali"
                className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <label
                htmlFor="add-topic"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Topik / Materi Pokok
              </label>
              <input
                id="add-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Contoh: Persamaan Kuadrat, Fotosintesis"
                className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
            </div>
          )}
        </div>

        {/* Topic Input when Pendidikan Agama or Bahasa Daerah uses the 2nd column */}
        {(subjectId === 'pendidikan-agama' || subjectId === 'bahasa-daerah') && (
          <div className="space-y-1.5">
            <label
              htmlFor="add-topic-secondary"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Topik / Materi Pokok
            </label>
            <input
              id="add-topic-secondary"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Contoh: Toleransi Antarumat, Aksara Daerah"
              className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            />
          </div>
        )}

        {/* Level, Difficulty, Question Type */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="add-level"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Jenjang
            </label>
            <select
              id="add-level"
              value={level}
              onChange={(e) => setLevel(e.target.value as EducationLevel)}
              className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="SD">SD</option>
              <option value="SMP">SMP</option>
              <option value="SMA/SMK">SMA/SMK</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="add-difficulty"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Tingkat Kesulitan
            </label>
            <select
              id="add-difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
              className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="Mudah">Mudah</option>
              <option value="Sedang">Sedang</option>
              <option value="Sulit">Sulit</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="add-type"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Jenis Soal
            </label>
            <select
              id="add-type"
              value={type}
              onChange={(e) => setType(e.target.value as QuestionType)}
              className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="pilihan-ganda">Pilihan Ganda</option>
              <option value="benar-salah">Benar / Salah</option>
              <option value="isian">Isian Singkat</option>
            </select>
          </div>
        </div>

        {/* Prompt */}
        <div className="space-y-1.5">
          <label
            htmlFor="add-prompt"
            className="block text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            Pertanyaan
          </label>
          <textarea
            id="add-prompt"
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Tuliskan isi pertanyaan secara jelas dan lengkap..."
            className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          />
        </div>

        {/* Dynamic Answer Builder */}
        {type === 'pilihan-ganda' && (
          <div className="space-y-3">
            <span className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              Pilihan Jawaban (pilih tombol radio untuk menandai kunci jawaban)
            </span>
            <div className="space-y-2.5">
              {OPTION_LABELS.map((letter, idx) => (
                <div key={letter} className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="pg-correct"
                    checked={pgCorrectIndex === idx}
                    onChange={() => setPgCorrectIndex(idx)}
                    aria-label={`Tandai opsi ${letter} sebagai kunci jawaban`}
                    className="w-4 h-4 text-sky-600 focus:ring-sky-500 shrink-0"
                  />
                  <span className="font-mono text-xs font-semibold w-6 text-slate-500 dark:text-slate-400 shrink-0">
                    {letter}.
                  </span>
                  <input
                    type="text"
                    value={pgOptions[idx]}
                    onChange={(e) => {
                      const next = [...pgOptions];
                      next[idx] = e.target.value;
                      setPgOptions(next);
                    }}
                    placeholder={`Isi pilihan ${letter}`}
                    className="flex-1 h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {type === 'benar-salah' && (
          <div className="space-y-2">
            <span className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              Kunci Jawaban Benar / Salah
            </span>
            <div className="flex gap-3">
              {(['Benar', 'Salah'] as const).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setBsCorrect(val)}
                  className={`px-5 py-2 text-sm font-medium rounded-lg border transition-colors ${
                    bsCorrect === val
                      ? 'bg-sky-600 text-white border-sky-600 dark:bg-sky-500 dark:text-slate-950 dark:border-sky-500'
                      : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {val}
                </button>
              ))}
            </div>
          </div>
        )}

        {type === 'isian' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="add-isian-key"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Kunci Jawaban Utama
              </label>
              <input
                id="add-isian-key"
                type="text"
                value={isianCorrect}
                onChange={(e) => setIsianCorrect(e.target.value)}
                placeholder="Contoh: 24"
                className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="add-isian-aliases"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Alternatif Jawaban Diterima (pisahkan koma, opsional)
              </label>
              <input
                id="add-isian-aliases"
                type="text"
                value={isianAliases}
                onChange={(e) => setIsianAliases(e.target.value)}
                placeholder="Contoh: 24 cm, dua puluh empat"
                className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        )}

        {/* Explanation */}
        <div className="space-y-1.5">
          <label
            htmlFor="add-explanation"
            className="block text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            Pembahasan Singkat
          </label>
          <textarea
            id="add-explanation"
            rows={3}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Jelaskan langkah penyelesaian atau alasan di balik kunci jawaban..."
            className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          />
        </div>

        <div className="pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Simpan Soal ke Bank Soal</span>
          </button>
        </div>
      </form>

      {/* List of Custom Questions */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Soal Buatan Sendiri ({customQuestions.length})
          </h2>
        </div>

        {customQuestions.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-500 dark:text-slate-400">
            Belum ada soal buatan sendiri. Gunakan formulir di atas untuk menambahkan soal baru.
          </div>
        ) : (
          <div className="space-y-3">
            {customQuestions.map((cq) => {
              const subj = getSubjectById(cq.subjectId);
              return (
                <div
                  key={cq.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {subj?.shortName ?? cq.subjectId}
                      </span>
                      {cq.subTopic && <span> · {cq.subTopic}</span>}
                      <span> · {cq.level}</span>
                      <span> · {cq.difficulty}</span>
                      <span> · {cq.topic}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {cq.prompt}
                    </p>
                    <p className="text-xs text-emerald-700 dark:text-emerald-400">
                      Kunci: {cq.correctAnswer}
                    </p>
                  </div>

                  <div className="shrink-0">
                    {confirmDeleteId === cq.id ? (
                      <div className="inline-flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteCustomQuestion(cq.id);
                            setConfirmDeleteId(null);
                          }}
                          className="font-semibold text-rose-600 dark:text-rose-400 hover:underline"
                        >
                          Ya, Hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(cq.id)}
                        className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600 dark:hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
