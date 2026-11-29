import { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardList,
  FileText,
  LogIn,
  LogOut,
  Play,
  Plus,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { getSubjectById, SUBJECTS } from '../data/subjects';
import {
  createExamPackage,
  createOrUpdateUserProfile,
  createTeacherNote,
  createTeacherQuestion,
  deleteExamPackage,
  deleteTeacherNote,
  deleteTeacherQuestion,
} from '../services/firestoreService';
import {
  DifficultyLevel,
  EducationLevel,
  ExamPackageRecord,
  Question,
  QuestionType,
  SchoolRecord,
  SubjectId,
  TeacherNoteCategory,
  TeacherNoteRecord,
  UserProfile,
  UserRole,
} from '../types/quiz';

interface TeacherRoomViewProps {
  user: User | null;
  userProfile: UserProfile | null;
  schools: SchoolRecord[];
  allQuestions: Question[];
  teacherQuestions: Question[];
  examPackages: ExamPackageRecord[];
  teacherNotes: TeacherNoteRecord[];
  religionSubTopics: string[];
  authError?: string;
  signingIn?: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onStartExamPackage: (pkg: ExamPackageRecord) => void;
  onGoToSchoolRoom: () => void;
}

type TeacherTab = 'soal' | 'paket' | 'materi' | 'profil';

const OPTION_LABELS = ['A', 'B', 'C', 'D'];
const NOTE_CATEGORIES: TeacherNoteCategory[] = [
  'Materi Ajar',
  'RPP & Modul',
  'Pengumuman Sekolah',
  'Tips Mengajar',
];

export function TeacherRoomView({
  user,
  userProfile,
  schools,
  allQuestions,
  teacherQuestions,
  examPackages,
  teacherNotes,
  religionSubTopics,
  authError,
  signingIn = false,
  onSignIn,
  onSignOut,
  onStartExamPackage,
  onGoToSchoolRoom,
}: TeacherRoomViewProps) {
  const [activeTab, setActiveTab] = useState<TeacherTab>('soal');
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  // ==================== TAB 1: BUAT SOAL GURU ====================
  const [qSubjectId, setQSubjectId] = useState<SubjectId>('matematika');
  const [qSubTopic, setQSubTopic] = useState('Islam');
  const [qLevel, setQLevel] = useState<EducationLevel>('SMP');
  const [qDifficulty, setQDifficulty] = useState<DifficultyLevel>('Sedang');
  const [qType, setQType] = useState<QuestionType>('pilihan-ganda');
  const [qTopic, setQTopic] = useState('');
  const [qPrompt, setQPrompt] = useState('');
  const [qOptions, setQOptions] = useState<string[]>(['', '', '', '']);
  const [qCorrectIdx, setQCorrectIdx] = useState(0);
  const [qBsCorrect, setQBsCorrect] = useState<'Benar' | 'Salah'>('Benar');
  const [qIsianCorrect, setQIsianCorrect] = useState('');
  const [qExplanation, setQExplanation] = useState('');
  const [qVisibility, setQVisibility] = useState<'publik' | 'privat'>('publik');
  const [confirmDeleteQId, setConfirmDeleteQId] = useState<string | null>(null);

  // ==================== TAB 2: PAKET UJIAN ====================
  const [pkgTitle, setPkgTitle] = useState('');
  const [pkgDesc, setPkgDesc] = useState('');
  const [pkgSubject, setPkgSubject] = useState<SubjectId>('matematika');
  const [pkgLevel, setPkgLevel] = useState<EducationLevel>('SMP');
  const [pkgCode, setPkgCode] = useState('');
  const [pkgDuration, setPkgDuration] = useState(30);
  const [pkgVisibility, setPkgVisibility] = useState<'publik' | 'privat'>('publik');
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  const [pkgPickerSearch, setPkgPickerSearch] = useState('');
  const [codeLookup, setCodeLookup] = useState('');
  const [confirmDeletePkgId, setConfirmDeletePkgId] = useState<string | null>(null);

  // ==================== TAB 3: MATERI & INFO GURU ====================
  const [noteCategory, setNoteCategory] = useState<TeacherNoteCategory>('Materi Ajar');
  const [noteSubject, setNoteSubject] = useState<SubjectId>('matematika');
  const [noteLevel, setNoteLevel] = useState<EducationLevel>('SMP');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteVisibility, setNoteVisibility] = useState<'publik' | 'privat'>('publik');
  const [noteFilterCat, setNoteFilterCat] = useState<TeacherNoteCategory | 'semua'>('semua');
  const [confirmDeleteNoteId, setConfirmDeleteNoteId] = useState<string | null>(null);

  // ==================== TAB 4: PROFIL GURU ====================
  const [profName, setProfName] = useState(
    userProfile?.displayName || user?.displayName || ''
  );
  const [profRole, setProfRole] = useState<UserRole>(userProfile?.role || 'guru');
  const [profNip, setProfNip] = useState(userProfile?.nip || '');
  const [profSpecialty, setProfSpecialty] = useState(
    userProfile?.subjectSpecialty || 'Matematika'
  );
  const [profBio, setProfBio] = useState(userProfile?.bio || '');

  useEffect(() => {
    setProfName(userProfile?.displayName || user?.displayName || '');
    setProfRole(userProfile?.role || 'guru');
    setProfNip(userProfile?.nip || '');
    setProfSpecialty(userProfile?.subjectSpecialty || 'Matematika');
    setProfBio(userProfile?.bio || '');
  }, [userProfile, user]);

  const affiliatedSchool = useMemo(
    () => schools.find((s) => s.id === userProfile?.schoolId) ?? null,
    [schools, userProfile?.schoolId]
  );

  const myQuestions = useMemo(
    () => (user ? teacherQuestions.filter((q) => q.authorUid === user.uid) : []),
    [teacherQuestions, user]
  );

  const pickerCandidates = useMemo(() => {
    const qLower = pkgPickerSearch.trim().toLowerCase();
    return allQuestions
      .filter((item) => item.subjectId === pkgSubject && item.level === pkgLevel)
      .filter((item) => {
        if (!qLower) return true;
        return (
          item.prompt.toLowerCase().includes(qLower) ||
          item.topic.toLowerCase().includes(qLower)
        );
      })
      .slice(0, 40);
  }, [allQuestions, pkgSubject, pkgLevel, pkgPickerSearch]);

  const filteredNotes = useMemo(() => {
    return teacherNotes.filter((n) => {
      if (noteFilterCat !== 'semua' && n.category !== noteFilterCat) return false;
      return true;
    });
  }, [teacherNotes, noteFilterCat]);

  const clearFeedback = () => {
    setNotice('');
    setErrorMsg('');
  };

  const handleCreateTeacherQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    clearFeedback();

    if (qTopic.trim().length < 2) {
      setErrorMsg('Topik soal minimal 2 karakter.');
      return;
    }
    if (qPrompt.trim().length < 5) {
      setErrorMsg('Pertanyaan minimal 5 karakter.');
      return;
    }
    if (qExplanation.trim().length < 5) {
      setErrorMsg('Pembahasan minimal 5 karakter.');
      return;
    }

    let options: string[] | undefined;
    let correctAnswer = '';
    if (qType === 'pilihan-ganda') {
      const cleaned = qOptions.map((o) => o.trim());
      if (cleaned.some((o) => !o)) {
        setErrorMsg('Semua 4 pilihan jawaban (A, B, C, D) wajib diisi.');
        return;
      }
      options = cleaned;
      correctAnswer = cleaned[qCorrectIdx] ?? cleaned[0];
    } else if (qType === 'benar-salah') {
      options = ['Benar', 'Salah'];
      correctAnswer = qBsCorrect;
    } else {
      if (!qIsianCorrect.trim()) {
        setErrorMsg('Kunci jawaban isian wajib diisi.');
        return;
      }
      correctAnswer = qIsianCorrect.trim();
    }

    setSaving(true);
    try {
      const authorName = userProfile?.displayName || user.displayName || 'Guru';
      await createTeacherQuestion({
        authorUid: user.uid,
        authorName,
        schoolId: affiliatedSchool?.id,
        schoolName: affiliatedSchool?.name,
        subjectId: qSubjectId,
        subTopic: qSubjectId === 'pendidikan-agama' ? qSubTopic : undefined,
        level: qLevel,
        difficulty: qDifficulty,
        type: qType,
        topic: qTopic,
        prompt: qPrompt,
        options,
        correctAnswer,
        explanation: qExplanation,
        visibility: qVisibility,
      });
      setNotice('Soal guru berhasil disimpan ke cloud Firestore.');
      setQTopic('');
      setQPrompt('');
      setQOptions(['', '', '', '']);
      setQIsianCorrect('');
      setQExplanation('');
    } catch {
      setErrorMsg('Gagal menyimpan soal. Pastikan panjang teks sesuai ketentuan.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePickerQuestion = (id: string) => {
    setSelectedQuestionIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 50) return prev;
      return [...prev, id];
    });
  };

  const handleCreateExamPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    clearFeedback();

    const cleanCode = pkgCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (pkgTitle.trim().length < 3) {
      setErrorMsg('Judul paket ujian minimal 3 karakter.');
      return;
    }
    if (cleanCode.length < 3) {
      setErrorMsg('Kode akses minimal 3 karakter huruf kapital/angka (contoh: UH-MTK-7).');
      return;
    }
    if (selectedQuestionIds.length === 0) {
      setErrorMsg('Pilih minimal 1 soal untuk dimasukkan ke paket ujian.');
      return;
    }

    setSaving(true);
    try {
      const authorName = userProfile?.displayName || user.displayName || 'Guru';
      await createExamPackage({
        authorUid: user.uid,
        authorName,
        schoolId: affiliatedSchool?.id,
        schoolName: affiliatedSchool?.name,
        title: pkgTitle,
        description: pkgDesc,
        subjectId: pkgSubject,
        level: pkgLevel,
        accessCode: cleanCode,
        durationMinutes: pkgDuration,
        questionIds: selectedQuestionIds,
        visibility: pkgVisibility,
      });
      setNotice(`Paket ujian "${pkgTitle.trim()}" berhasil dibuat dengan kode ${cleanCode}.`);
      setPkgTitle('');
      setPkgDesc('');
      setPkgCode('');
      setSelectedQuestionIds([]);
    } catch {
      setErrorMsg('Gagal membuat paket ujian. Periksa kembali isian Anda.');
    } finally {
      setSaving(false);
    }
  };

  const handleLaunchByCode = (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    const code = codeLookup.trim().toUpperCase();
    if (!code) return;
    const found = examPackages.find((p) => p.accessCode.toUpperCase() === code);
    if (!found) {
      setErrorMsg(`Paket ujian dengan kode "${code}" tidak ditemukan atau bersifat privat.`);
      return;
    }
    onStartExamPackage(found);
  };

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    clearFeedback();

    if (noteTitle.trim().length < 3) {
      setErrorMsg('Judul materi/pengumuman minimal 3 karakter.');
      return;
    }
    if (noteContent.trim().length < 5) {
      setErrorMsg('Isi konten minimal 5 karakter.');
      return;
    }

    setSaving(true);
    try {
      const authorName = userProfile?.displayName || user.displayName || 'Guru';
      await createTeacherNote({
        authorUid: user.uid,
        authorName,
        schoolId: affiliatedSchool?.id,
        schoolName: affiliatedSchool?.name,
        subjectId: noteSubject,
        level: noteLevel,
        category: noteCategory,
        title: noteTitle,
        content: noteContent,
        visibility: noteVisibility,
      });
      setNotice(`"${noteTitle.trim()}" berhasil dipublikasikan di Ruang Guru.`);
      setNoteTitle('');
      setNoteContent('');
    } catch {
      setErrorMsg('Gagal mempublikasikan catatan guru.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    clearFeedback();

    if (profName.trim().length < 2) {
      setErrorMsg('Nama tampilan minimal 2 karakter.');
      return;
    }

    setSaving(true);
    try {
      await createOrUpdateUserProfile(userProfile, {
        uid: user.uid,
        displayName: profName,
        email: user.email || '',
        role: profRole,
        schoolId: userProfile?.schoolId,
        schoolName: userProfile?.schoolName,
        nip: profNip,
        subjectSpecialty: profSpecialty,
        bio: profBio,
      });
      setNotice('Profil guru berhasil diperbarui.');
    } catch {
      setErrorMsg('Gagal memperbarui profil guru.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Ruang Guru &amp; Penyusunan Soal
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Kelola soal buatan guru, rakit paket ujian berkode akses, bagikan RPP dan materi ajar, serta hubungkan profil dengan sekolah Anda.
          </p>
        </div>

        <div className="shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar ({userProfile?.displayName || user.displayName || 'Akun'})</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={signingIn}
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              <span>{signingIn ? 'Menghubungkan...' : 'Masuk dengan Google'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Affiliation Status Card (when signed in) */}
      {user ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Akun Guru Aktif · {user.email}
            </div>
            <div className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-2">
              <span>{userProfile?.displayName || user.displayName || 'Guru'}</span>
              {affiliatedSchool ? (
                <span className="text-xs font-medium text-sky-700 dark:text-sky-400">
                  · {affiliatedSchool.name}
                </span>
              ) : (
                <span className="text-xs font-normal text-amber-700 dark:text-amber-400">
                  · Belum terhubung ke sekolah
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToSchoolRoom}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>{affiliatedSchool ? 'Lihat Ruang Sekolah' : 'Daftar / Gabung Sekolah'}</span>
          </button>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Masuk untuk membuat soal, paket ujian, dan materi guru
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Tanpa masuk, Anda tetap dapat mengerjakan paket ujian publik dan membaca materi ajar guru di bawah ini.
              </p>
            </div>
            <button
              type="button"
              disabled={signingIn}
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white shrink-0 disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              <span>{signingIn ? 'Menghubungkan...' : 'Masuk Google'}</span>
            </button>
          </div>
          {authError && (
            <div className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs sm:text-sm text-rose-800 dark:text-rose-200">
              {authError}
            </div>
          )}
        </div>
      )}

      {/* Sub-Navigation Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
        {[
          { id: 'soal' as const, label: 'Buat & Kelola Soal', icon: BookOpen },
          { id: 'paket' as const, label: `Paket Ujian (${examPackages.length})`, icon: ClipboardList },
          { id: 'materi' as const, label: `Materi & Info (${teacherNotes.length})`, icon: FileText },
          { id: 'profil' as const, label: 'Profil Guru', icon: UserCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                clearFeedback();
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-4 flex items-center gap-2.5 text-sm text-emerald-900 dark:text-emerald-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-800 dark:text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* ==================== TAB 1: BUAT & KELOLA SOAL ==================== */}
      {activeTab === 'soal' && (
        <div className="space-y-6">
          {user && (
            <form
              onSubmit={handleCreateTeacherQuestion}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Buat Soal Baru (Tersimpan di Cloud Guru)
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {affiliatedSchool ? `Sekolah: ${affiliatedSchool.name}` : 'Mandiri (Tanpa Sekolah)'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="space-y-1 sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Mata Pelajaran
                  </label>
                  <select
                    value={qSubjectId}
                    onChange={(e) => setQSubjectId(e.target.value as SubjectId)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Jenjang
                  </label>
                  <select
                    value={qLevel}
                    onChange={(e) => setQLevel(e.target.value as EducationLevel)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  >
                    <option value="SD">SD</option>
                    <option value="SMP">SMP</option>
                    <option value="SMA/SMK">SMA/SMK</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Kesulitan
                  </label>
                  <select
                    value={qDifficulty}
                    onChange={(e) => setQDifficulty(e.target.value as DifficultyLevel)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  >
                    <option value="Mudah">Mudah</option>
                    <option value="Sedang">Sedang</option>
                    <option value="Sulit">Sulit</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {qSubjectId === 'pendidikan-agama' && (
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Sub-Topik Agama
                    </label>
                    <select
                      value={qSubTopic}
                      onChange={(e) => setQSubTopic(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                    >
                      {religionSubTopics.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Jenis Soal
                  </label>
                  <select
                    value={qType}
                    onChange={(e) => setQType(e.target.value as QuestionType)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  >
                    <option value="pilihan-ganda">Pilihan Ganda</option>
                    <option value="benar-salah">Benar / Salah</option>
                    <option value="isian">Isian Singkat</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Visibilitas
                  </label>
                  <select
                    value={qVisibility}
                    onChange={(e) => setQVisibility(e.target.value as 'publik' | 'privat')}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  >
                    <option value="publik">Publik (Tampil di Bank Soal &amp; Sekolah)</option>
                    <option value="privat">Privat (Hanya Saya)</option>
                  </select>
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Topik / Kompetensi Dasar *
                  </label>
                  <input
                    type="text"
                    value={qTopic}
                    onChange={(e) => setQTopic(e.target.value)}
                    placeholder="Contoh: SPLDV, Teks Berita, Hukum Newton"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Pertanyaan *
                </label>
                <textarea
                  rows={3}
                  value={qPrompt}
                  onChange={(e) => setQPrompt(e.target.value)}
                  placeholder="Tulis butir soal dengan jelas..."
                  className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                />
              </div>

              {qType === 'pilihan-ganda' && (
                <div className="space-y-2">
                  <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Pilihan Jawaban (pilih radio untuk kunci jawaban)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {OPTION_LABELS.map((letter, idx) => (
                      <div key={letter} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="teacher-pg-key"
                          checked={qCorrectIdx === idx}
                          onChange={() => setQCorrectIdx(idx)}
                          className="w-4 h-4 text-sky-600"
                        />
                        <span className="font-mono text-xs font-semibold w-5 text-slate-500">
                          {letter}.
                        </span>
                        <input
                          type="text"
                          value={qOptions[idx]}
                          onChange={(e) => {
                            const next = [...qOptions];
                            next[idx] = e.target.value;
                            setQOptions(next);
                          }}
                          placeholder={`Opsi ${letter}`}
                          className="flex-1 h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {qType === 'benar-salah' && (
                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Kunci:
                  </span>
                  {(['Benar', 'Salah'] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setQBsCorrect(v)}
                      className={`px-4 py-1.5 text-xs font-medium rounded-lg border ${
                        qBsCorrect === v
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              )}

              {qType === 'isian' && (
                <div className="space-y-1 max-w-md">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Kunci Jawaban Singkat *
                  </label>
                  <input
                    type="text"
                    value={qIsianCorrect}
                    onChange={(e) => setQIsianCorrect(e.target.value)}
                    placeholder="Contoh: 24"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Pembahasan Singkat *
                </label>
                <textarea
                  rows={2}
                  value={qExplanation}
                  onChange={(e) => setQExplanation(e.target.value)}
                  placeholder="Jelaskan langkah atau alasan jawaban benar..."
                  className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>{saving ? 'Menyimpan...' : 'Simpan Soal Guru'}</span>
              </button>
            </form>
          )}

          {/* List of Teacher Questions */}
          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              {user ? `Soal Saya (${myQuestions.length})` : `Soal Publik dari Guru (${teacherQuestions.length})`}
            </h2>
            {(user ? myQuestions : teacherQuestions).length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-500 dark:text-slate-400">
                Belum ada soal guru tersimpan. Buat soal pertama Anda melalui formulir di atas.
              </div>
            ) : (
              (user ? myQuestions : teacherQuestions).map((tq) => {
                const subj = getSubjectById(tq.subjectId);
                return (
                  <div
                    key={tq.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {subj?.shortName ?? tq.subjectId}
                        </span>
                        {' · '}
                        <span>{tq.level}</span>
                        {' · '}
                        <span>{tq.difficulty}</span>
                        {' · '}
                        <span>{tq.topic}</span>
                        {tq.schoolName && <span> · {tq.schoolName}</span>}
                        {tq.visibility === 'privat' && (
                          <span className="text-amber-700 dark:text-amber-400 font-medium">
                            {' '}
                            · Privat
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {tq.prompt}
                      </p>
                      <p className="text-xs text-emerald-700 dark:text-emerald-400">
                        Kunci: {tq.correctAnswer} · Oleh {tq.authorName}
                      </p>
                    </div>

                    {user && tq.authorUid === user.uid && (
                      <div className="shrink-0">
                        {confirmDeleteQId === tq.id ? (
                          <div className="inline-flex items-center gap-2 text-xs">
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteTeacherQuestion(tq.id);
                                setConfirmDeleteQId(null);
                              }}
                              className="font-semibold text-rose-600 hover:underline"
                            >
                              Ya, Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteQId(null)}
                              className="text-slate-500"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteQId(tq.id)}
                            className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </section>
        </div>
      )}

      {/* ==================== TAB 2: PAKET UJIAN & KUIS ==================== */}
      {activeTab === 'paket' && (
        <div className="space-y-6">
          {/* Quick Access Code Launcher */}
          <form
            onSubmit={handleLaunchByCode}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3"
          >
            <div className="flex-1 space-y-0.5">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Punya Kode Paket Ujian dari Guru?
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Masukkan kode akses (contoh: UH-MTK-7) untuk langsung mengerjakan paket soal tersebut.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={codeLookup}
                onChange={(e) => setCodeLookup(e.target.value.toUpperCase())}
                placeholder="KODE UJIAN"
                className="h-10 w-40 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono uppercase"
              />
              <button
                type="submit"
                className="h-10 px-4 text-sm font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90"
              >
                Buka Ujian
              </button>
            </div>
          </form>

          {user && (
            <form
              onSubmit={handleCreateExamPackage}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Rakit Paket Ujian / Kuis Baru
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1 sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Judul Paket Ujian *
                  </label>
                  <input
                    type="text"
                    value={pkgTitle}
                    onChange={(e) => setPkgTitle(e.target.value)}
                    placeholder="Contoh: Ulangan Harian 1 - Sistem Persamaan Linear"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Mata Pelajaran
                  </label>
                  <select
                    value={pkgSubject}
                    onChange={(e) => {
                      setPkgSubject(e.target.value as SubjectId);
                      setSelectedQuestionIds([]);
                    }}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Jenjang
                  </label>
                  <select
                    value={pkgLevel}
                    onChange={(e) => {
                      setPkgLevel(e.target.value as EducationLevel);
                      setSelectedQuestionIds([]);
                    }}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  >
                    <option value="SD">SD</option>
                    <option value="SMP">SMP</option>
                    <option value="SMA/SMK">SMA/SMK</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Kode Akses Paket *
                  </label>
                  <input
                    type="text"
                    value={pkgCode}
                    onChange={(e) => setPkgCode(e.target.value.toUpperCase())}
                    placeholder="Contoh: UH-MTK-8A"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono uppercase"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Durasi (Menit)
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={240}
                      value={pkgDuration}
                      onChange={(e) => setPkgDuration(Number(e.target.value) || 30)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Visibilitas
                    </label>
                    <select
                      value={pkgVisibility}
                      onChange={(e) => setPkgVisibility(e.target.value as 'publik' | 'privat')}
                      className="w-full h-10 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                    >
                      <option value="publik">Publik</option>
                      <option value="privat">Privat</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Petunjuk Pengerjaan (Opsional)
                  </label>
                  <input
                    type="text"
                    value={pkgDesc}
                    onChange={(e) => setPkgDesc(e.target.value)}
                    placeholder="Contoh: Kerjakan secara jujur dan periksa kembali sebelum mengumpulkan."
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  />
                </div>
              </div>

              {/* Question Picker */}
              <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Pilih Soal untuk Paket ({selectedQuestionIds.length}/50 terpilih)
                  </span>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={pkgPickerSearch}
                      onChange={(e) => setPkgPickerSearch(e.target.value)}
                      placeholder="Filter soal..."
                      className="w-full h-8 pl-8 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                    />
                  </div>
                </div>

                <div className="max-h-60 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800">
                  {pickerCandidates.length === 0 ? (
                    <div className="p-4 text-xs text-slate-500">
                      Tidak ada soal untuk kombinasi mapel &amp; jenjang ini.
                    </div>
                  ) : (
                    pickerCandidates.map((cand) => {
                      const checked = selectedQuestionIds.includes(cand.id);
                      return (
                        <label
                          key={cand.id}
                          className="flex items-start gap-3 p-3 text-xs cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleTogglePickerQuestion(cand.id)}
                            className="mt-0.5 w-4 h-4 rounded text-sky-600"
                          />
                          <div className="space-y-0.5 min-w-0">
                            <div className="text-slate-500 dark:text-slate-400">
                              {cand.topic} · {cand.difficulty}
                              {cand.authorName ? ` · Guru: ${cand.authorName}` : ''}
                            </div>
                            <div className="text-slate-900 dark:text-slate-100 line-clamp-2">
                              {cand.prompt}
                            </div>
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>{saving ? 'Menyimpan...' : 'Terbitkan Paket Ujian'}</span>
              </button>
            </form>
          )}

          {/* Available Exam Packages */}
          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Daftar Paket Ujian Guru ({examPackages.length})
            </h2>
            {examPackages.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-500 dark:text-slate-400">
                Belum ada paket ujian yang diterbitkan guru.
              </div>
            ) : (
              examPackages.map((pkg) => {
                const subj = getSubjectById(pkg.subjectId);
                const isOwn = Boolean(user && pkg.authorUid === user.uid);
                return (
                  <div
                    key={pkg.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                        Kode: {pkg.accessCode} · {subj?.shortName ?? pkg.subjectId} · {pkg.level} ·{' '}
                        {pkg.questionIds.length} Soal · {pkg.durationMinutes} Menit
                        {pkg.visibility === 'privat' ? ' · Privat' : ''}
                      </div>
                      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                        {pkg.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Oleh {pkg.authorName}
                        {pkg.schoolName ? ` · ${pkg.schoolName}` : ''}
                      </p>
                      {pkg.description && (
                        <p className="text-sm text-slate-600 dark:text-slate-400 pt-1">
                          {pkg.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onStartExamPackage(pkg)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white"
                      >
                        <Play className="w-4 h-4" />
                        <span>Mulai Ujian</span>
                      </button>
                      {isOwn && (
                        confirmDeletePkgId === pkg.id ? (
                          <div className="inline-flex items-center gap-1.5 text-xs">
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteExamPackage(pkg.id);
                                setConfirmDeletePkgId(null);
                              }}
                              className="font-semibold text-rose-600 hover:underline"
                            >
                              Ya
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeletePkgId(null)}
                              className="text-slate-500"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeletePkgId(pkg.id)}
                            className="p-2 text-slate-400 hover:text-rose-600"
                            title="Hapus paket ujian"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </section>
        </div>
      )}

      {/* ==================== TAB 3: MATERI, RPP & INFO GURU ==================== */}
      {activeTab === 'materi' && (
        <div className="space-y-6">
          {user && (
            <form
              onSubmit={handleCreateNote}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Bagikan Materi Ajar, RPP / Modul, atau Pengumuman
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Kategori
                  </label>
                  <select
                    value={noteCategory}
                    onChange={(e) => setNoteCategory(e.target.value as TeacherNoteCategory)}
                    className="w-full h-10 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  >
                    {NOTE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Mata Pelajaran
                  </label>
                  <select
                    value={noteSubject}
                    onChange={(e) => setNoteSubject(e.target.value as SubjectId)}
                    className="w-full h-10 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.shortName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Jenjang
                  </label>
                  <select
                    value={noteLevel}
                    onChange={(e) => setNoteLevel(e.target.value as EducationLevel)}
                    className="w-full h-10 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  >
                    <option value="SD">SD</option>
                    <option value="SMP">SMP</option>
                    <option value="SMA/SMK">SMA/SMK</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Visibilitas
                  </label>
                  <select
                    value={noteVisibility}
                    onChange={(e) => setNoteVisibility(e.target.value as 'publik' | 'privat')}
                    className="w-full h-10 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  >
                    <option value="publik">Publik</option>
                    <option value="privat">Privat</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Judul *
                </label>
                <input
                  type="text"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Contoh: Ringkasan Modul Ajar Aljabar Kelas VII / Jadwal PTS Semester Ganjil"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Isi Materi / Catatan *
                </label>
                <textarea
                  rows={4}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Tuliskan ringkasan materi, langkah pembelajaran, atau informasi untuk siswa dan rekan guru..."
                  className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>{saving ? 'Menyimpan...' : 'Publikasikan Catatan Guru'}</span>
              </button>
            </form>
          )}

          {/* Notes List */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Papan Materi &amp; Info Guru ({filteredNotes.length})
              </h2>
              <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
                {(['semua', ...NOTE_CATEGORIES] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setNoteFilterCat(cat)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                      noteFilterCat === cat
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {cat === 'semua' ? 'Semua' : cat}
                  </button>
                ))}
              </div>
            </div>

            {filteredNotes.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-500 dark:text-slate-400">
                Belum ada materi atau pengumuman pada kategori ini.
              </div>
            ) : (
              filteredNotes.map((note) => {
                const subj = getSubjectById(note.subjectId);
                const isOwn = Boolean(user && note.authorUid === user.uid);
                return (
                  <article
                    key={note.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <div>
                        <span className="font-medium text-sky-700 dark:text-sky-400">
                          {note.category}
                        </span>
                        {' · '}
                        <span>{subj?.shortName ?? note.subjectId}</span>
                        {' · '}
                        <span>{note.level}</span>
                        {' · '}
                        <span>Oleh {note.authorName}</span>
                        {note.schoolName && <span> ({note.schoolName})</span>}
                      </div>
                      {isOwn && (
                        confirmDeleteNoteId === note.id ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteTeacherNote(note.id);
                                setConfirmDeleteNoteId(null);
                              }}
                              className="font-semibold text-rose-600 hover:underline"
                            >
                              Ya, Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteNoteId(null)}
                              className="text-slate-500"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteNoteId(note.id)}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            Hapus
                          </button>
                        )
                      )}
                    </div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      {note.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
                      {note.content}
                    </p>
                  </article>
                );
              })
            )}
          </section>
        </div>
      )}

      {/* ==================== TAB 4: PROFIL GURU ==================== */}
      {activeTab === 'profil' && (
        <div className="max-w-2xl">
          {!user ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Silakan masuk dengan akun Google untuk melengkapi profil guru, NIP/NUPTK, dan afiliasi sekolah Anda.
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white"
              >
                <LogIn className="w-4 h-4" />
                <span>Masuk dengan Google</span>
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSaveProfile}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Profil Pendidik &amp; Pengelola
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Nama Lengkap &amp; Gelar *
                  </label>
                  <input
                    type="text"
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    placeholder="Contoh: Siti Rahmawati, S.Pd."
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Peran di Platform
                  </label>
                  <select
                    value={profRole}
                    onChange={(e) => setProfRole(e.target.value as UserRole)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  >
                    <option value="guru">Guru / Tenaga Pendidik</option>
                    <option value="admin_sekolah">Pengelola / Admin Sekolah</option>
                    <option value="siswa">Siswa / Peserta Didik</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    NIP / NUPTK (Opsional)
                  </label>
                  <input
                    type="text"
                    value={profNip}
                    onChange={(e) => setProfNip(e.target.value)}
                    placeholder="Nomor induk pegawai / pendidik"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Mata Pelajaran Utama
                  </label>
                  <select
                    value={profSpecialty}
                    onChange={(e) => setProfSpecialty(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Bio &amp; Pengalaman Mengajar
                </label>
                <textarea
                  rows={3}
                  value={profBio}
                  onChange={(e) => setProfBio(e.target.value)}
                  placeholder="Tuliskan kelas yang diampu, fokus pembelajaran, atau catatan singkat..."
                  className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white disabled:opacity-50"
              >
                {saving ? 'Menyimpan...' : 'Simpan Profil Guru'}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
