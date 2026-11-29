import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { HelpCircle } from 'lucide-react';
import { AddQuestionView } from './components/AddQuestionView';
import { FilterToolbar } from './components/FilterToolbar';
import { Header } from './components/Header';
import { PracticeView } from './components/PracticeView';
import { QuizSimulationView } from './components/QuizSimulationView';
import { SchoolRoomView } from './components/SchoolRoomView';
import { StatsView } from './components/StatsView';
import { SubjectSidebar } from './components/SubjectSidebar';
import { TeacherRoomView } from './components/TeacherRoomView';
import { UserGuideModal } from './components/UserGuideModal';
import { SAMPLE_QUESTIONS } from './data/sampleQuestions';
import { getSubjectById } from './data/subjects';
import { auth, googleProvider } from './firebase';
import {
  createOrUpdateUserProfile,
  subscribeActiveSchools,
  subscribeExamPackages,
  subscribeTeacherNotes,
  subscribeTeacherQuestions,
  subscribeUserProfile,
} from './services/firestoreService';
import {
  AppMode,
  DifficultyLevel,
  EducationLevel,
  ExamPackageRecord,
  Question,
  QuestionType,
  QuizSessionRecord,
  ReligionConfig,
  SchoolRecord,
  SubjectId,
  TeacherNoteRecord,
  UserProfile,
  UserProgress,
} from './types/quiz';
import {
  clearProgress,
  getAllReligionSubTopics,
  loadCustomQuestions,
  loadGuideSeen,
  loadProgress,
  loadReligionConfig,
  loadTheme,
  saveCustomQuestions,
  saveGuideSeen,
  saveProgress,
  saveReligionConfig,
  saveTheme,
} from './utils/storage';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [activeMode, setActiveMode] = useState<AppMode>('latihan');
  const [selectedSubject, setSelectedSubject] = useState<SubjectId | 'semua'>('semua');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [levelFilter, setLevelFilter] = useState<EducationLevel | 'semua'>('semua');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'semua'>('semua');
  const [typeFilter, setTypeFilter] = useState<QuestionType | 'semua'>('semua');

  const [religionConfig, setReligionConfig] = useState<ReligionConfig>(() => loadReligionConfig());
  const [selectedReligionSubTopic, setSelectedReligionSubTopic] = useState<string>(
    () => loadReligionConfig().defaultSubTopic || 'semua'
  );

  const [customQuestions, setCustomQuestions] = useState<Question[]>(() => loadCustomQuestions());
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);

  // Firebase Auth & Cloud Firestore State
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [schools, setSchools] = useState<SchoolRecord[]>([]);
  const [teacherQuestions, setTeacherQuestions] = useState<Question[]>([]);
  const [examPackages, setExamPackages] = useState<ExamPackageRecord[]>([]);
  const [teacherNotes, setTeacherNotes] = useState<TeacherNoteRecord[]>([]);
  const [activeExamPackage, setActiveExamPackage] = useState<ExamPackageRecord | null>(null);
  const [authError, setAuthError] = useState<string>('');
  const [signingIn, setSigningIn] = useState<boolean>(false);
  const [guideOpen, setGuideOpen] = useState<boolean>(() => !loadGuideSeen());

  const handleCloseGuide = () => {
    setGuideOpen(false);
    saveGuideSeen(true);
  };

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setAuthError('');
      }
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (!user) {
      setUserProfile(null);
      return;
    }
    const unsubProfile = subscribeUserProfile(user.uid, (profile) => {
      setUserProfile(profile);
      if (!profile) {
        void createOrUpdateUserProfile(null, {
          uid: user.uid,
          displayName: user.displayName || 'Guru',
          email: user.email || '',
          role: 'guru',
          subjectSpecialty: 'Matematika',
        }).catch(() => {});
      }
    });
    return () => unsubProfile();
  }, [user]);

  useEffect(() => {
    const unsubSchools = subscribeActiveSchools(setSchools);
    const unsubQuestions = subscribeTeacherQuestions(user?.uid ?? null, setTeacherQuestions);
    const unsubPackages = subscribeExamPackages(user?.uid ?? null, setExamPackages);
    const unsubNotes = subscribeTeacherNotes(user?.uid ?? null, setTeacherNotes);

    return () => {
      unsubSchools();
      unsubQuestions();
      unsubPackages();
      unsubNotes();
    };
  }, [user?.uid]);

  const handleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const host = typeof window !== 'undefined' ? window.location.hostname : '';

      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `Domain "${host}" belum diizinkan untuk login Google. Buka Firebase Console (project: evocative-datum-9drm3) → Authentication → Settings → Authorized domains → Add domain, lalu tambahkan "${host}".`
        );
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Pop-up login Google diblokir oleh peramban. Izinkan pop-up untuk situs ini lalu klik Masuk dengan Google lagi.'
        );
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Metode masuk Google belum diaktifkan di Firebase Console → Authentication → Sign-in method.'
        );
      } else if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        setAuthError('Jendela login Google ditutup sebelum proses selesai. Silakan coba lagi.');
      } else {
        setAuthError(
          `Gagal masuk dengan akun Google${code ? ` (${code})` : ''}. Pastikan koneksi internet stabil dan pop-up diizinkan.`
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch {
      // ignore sign-out error
    }
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const religionSubTopics = useMemo(
    () => getAllReligionSubTopics(religionConfig),
    [religionConfig]
  );

  const allQuestions = useMemo(() => {
    const merged = [...teacherQuestions, ...customQuestions, ...SAMPLE_QUESTIONS];
    const seen = new Set<string>();
    return merged.filter((q) => {
      if (seen.has(q.id)) return false;
      seen.add(q.id);
      return true;
    });
  }, [teacherQuestions, customQuestions]);

  const filteredQuestions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();

    return allQuestions.filter((item) => {
      if (selectedSubject !== 'semua' && item.subjectId !== selectedSubject) {
        return false;
      }
      if (levelFilter !== 'semua' && item.level !== levelFilter) {
        return false;
      }
      if (difficultyFilter !== 'semua' && item.difficulty !== difficultyFilter) {
        return false;
      }
      if (typeFilter !== 'semua' && item.type !== typeFilter) {
        return false;
      }
      if (
        selectedSubject === 'pendidikan-agama' &&
        selectedReligionSubTopic !== 'semua'
      ) {
        if (
          !item.subTopic ||
          item.subTopic.toLowerCase() !== selectedReligionSubTopic.toLowerCase()
        ) {
          return false;
        }
      }
      if (qLower) {
        const subjectName = getSubjectById(item.subjectId)?.name.toLowerCase() ?? '';
        const haystack = [
          item.prompt,
          item.topic,
          item.explanation,
          item.subTopic ?? '',
          item.authorName ?? '',
          item.schoolName ?? '',
          subjectName,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(qLower)) {
          return false;
        }
      }
      return true;
    });
  }, [
    allQuestions,
    selectedSubject,
    levelFilter,
    difficultyFilter,
    typeFilter,
    selectedReligionSubTopic,
    searchQuery,
  ]);

  const handleSelectSubject = (subj: SubjectId | 'semua') => {
    setSelectedSubject(subj);
    if (
      activeMode === 'statistik' ||
      activeMode === 'tambah' ||
      activeMode === 'guru' ||
      activeMode === 'sekolah'
    ) {
      setActiveMode('latihan');
    }
  };

  const handleSelectMode = (mode: AppMode) => {
    if (mode !== 'simulasi') {
      setActiveExamPackage(null);
    }
    setActiveMode(mode);
  };

  const handleStartExamPackage = (pkg: ExamPackageRecord) => {
    setActiveExamPackage(pkg);
    setActiveMode('simulasi');
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setLevelFilter('semua');
    setDifficultyFilter('semua');
    setTypeFilter('semua');
    if (selectedSubject === 'pendidikan-agama') {
      setSelectedReligionSubTopic('semua');
    }
  };

  const handleRecordAnswer = (
    question: Question,
    selectedAnswer: string,
    isCorrect: boolean
  ) => {
    setProgress((prev) => {
      const next: UserProgress = {
        ...prev,
        answeredById: {
          ...prev.answeredById,
          [question.id]: {
            questionId: question.id,
            subjectId: question.subjectId,
            selectedAnswer,
            isCorrect,
            updatedAt: Date.now(),
          },
        },
      };
      saveProgress(next);
      return next;
    });
  };

  const handleCompleteQuiz = (
    session: QuizSessionRecord,
    itemResults: Array<{ question: Question; selectedAnswer: string; isCorrect: boolean }>
  ) => {
    setProgress((prev) => {
      const updatedAnswered = { ...prev.answeredById };
      const now = Date.now();
      for (const res of itemResults) {
        if (res.selectedAnswer.trim()) {
          updatedAnswered[res.question.id] = {
            questionId: res.question.id,
            subjectId: res.question.subjectId,
            selectedAnswer: res.selectedAnswer,
            isCorrect: res.isCorrect,
            updatedAt: now,
          };
        }
      }

      const next: UserProgress = {
        answeredById: updatedAnswered,
        quizHistory: [session, ...prev.quizHistory].slice(0, 30),
      };
      saveProgress(next);
      return next;
    });
  };

  const handleAddQuestion = (question: Question) => {
    setCustomQuestions((prev) => {
      const next = [question, ...prev];
      saveCustomQuestions(next);
      return next;
    });
  };

  const handleDeleteCustomQuestion = (id: string) => {
    setCustomQuestions((prev) => {
      const next = prev.filter((q) => q.id !== id);
      saveCustomQuestions(next);
      return next;
    });
  };

  const handleResetProgress = () => {
    const empty = clearProgress();
    setProgress(empty);
  };

  const handleSetDefaultReligionSubTopic = (subTopic: string) => {
    const next: ReligionConfig = {
      ...religionConfig,
      defaultSubTopic: subTopic,
    };
    setReligionConfig(next);
    saveReligionConfig(next);
  };

  const handleAddCustomReligionSubTopic = (newSubTopic: string) => {
    const trimmed = newSubTopic.trim();
    if (!trimmed) return;
    if (religionSubTopics.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
      return;
    }
    const next: ReligionConfig = {
      ...religionConfig,
      customSubTopics: [...religionConfig.customSubTopics, trimmed],
    };
    setReligionConfig(next);
    saveReligionConfig(next);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Header
        activeMode={activeMode}
        onSelectMode={handleSelectMode}
        mobileSidebarOpen={mobileSidebarOpen}
        onToggleMobileSidebar={() => setMobileSidebarOpen((v) => !v)}
      />

      <div className="flex-1 max-w-[1440px] w-full mx-auto flex">
        <SubjectSidebar
          selectedSubject={selectedSubject}
          onSelectSubject={handleSelectSubject}
          allQuestions={allQuestions}
          progress={progress}
          theme={theme}
          onToggleTheme={toggleTheme}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="max-w-4xl mx-auto space-y-6">
            {authError && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-3.5 text-sm text-rose-800 dark:text-rose-200">
                {authError}
              </div>
            )}

            {(activeMode === 'latihan' || (activeMode === 'simulasi' && !activeExamPackage)) && (
              <FilterToolbar
                selectedSubject={selectedSubject}
                onSelectSubject={setSelectedSubject}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                levelFilter={levelFilter}
                onLevelChange={setLevelFilter}
                difficultyFilter={difficultyFilter}
                onDifficultyChange={setDifficultyFilter}
                typeFilter={typeFilter}
                onTypeChange={setTypeFilter}
                religionSubTopics={religionSubTopics}
                selectedReligionSubTopic={selectedReligionSubTopic}
                onSelectReligionSubTopic={setSelectedReligionSubTopic}
                defaultReligionSubTopic={religionConfig.defaultSubTopic}
                onSetDefaultReligionSubTopic={handleSetDefaultReligionSubTopic}
                onAddCustomReligionSubTopic={handleAddCustomReligionSubTopic}
                onResetFilters={handleResetFilters}
                theme={theme}
                onToggleTheme={toggleTheme}
              />
            )}

            {activeMode === 'latihan' && (
              <PracticeView
                questions={filteredQuestions}
                selectedSubject={selectedSubject}
                answeredById={progress.answeredById}
                onRecordAnswer={handleRecordAnswer}
                onDeleteCustomQuestion={handleDeleteCustomQuestion}
                onResetFilters={handleResetFilters}
                onNavigateMode={handleSelectMode}
              />
            )}

            {activeMode === 'simulasi' && (
              <QuizSimulationView
                filteredQuestions={filteredQuestions}
                allQuestionsPool={allQuestions}
                selectedSubject={selectedSubject}
                levelFilter={levelFilter}
                activeExamPackage={activeExamPackage}
                onClearExamPackage={() => setActiveExamPackage(null)}
                onCompleteQuiz={handleCompleteQuiz}
                onResetFilters={handleResetFilters}
              />
            )}

            {activeMode === 'guru' && (
              <TeacherRoomView
                user={user}
                userProfile={userProfile}
                schools={schools}
                allQuestions={allQuestions}
                teacherQuestions={teacherQuestions}
                examPackages={examPackages}
                teacherNotes={teacherNotes}
                religionSubTopics={religionSubTopics}
                authError={authError}
                signingIn={signingIn}
                onSignIn={handleSignIn}
                onSignOut={handleSignOut}
                onStartExamPackage={handleStartExamPackage}
                onGoToSchoolRoom={() => handleSelectMode('sekolah')}
              />
            )}

            {activeMode === 'sekolah' && (
              <SchoolRoomView
                user={user}
                userProfile={userProfile}
                schools={schools}
                teacherQuestions={teacherQuestions}
                examPackages={examPackages}
                teacherNotes={teacherNotes}
                authError={authError}
                signingIn={signingIn}
                onSignIn={handleSignIn}
                onStartExamPackage={handleStartExamPackage}
                onGoToTeacherRoom={() => handleSelectMode('guru')}
              />
            )}

            {activeMode === 'statistik' && (
              <StatsView
                allQuestions={allQuestions}
                customQuestionCount={customQuestions.length}
                progress={progress}
                onResetProgress={handleResetProgress}
                onJumpToSubject={(subj) => {
                  setSelectedSubject(subj);
                  handleSelectMode('latihan');
                }}
              />
            )}

            {activeMode === 'tambah' && (
              <AddQuestionView
                initialSubject={selectedSubject}
                religionSubTopics={religionSubTopics}
                defaultReligionSubTopic={religionConfig.defaultSubTopic}
                customQuestions={customQuestions}
                onAddQuestion={handleAddQuestion}
                onDeleteCustomQuestion={handleDeleteCustomQuestion}
                onAddCustomReligionSubTopic={handleAddCustomReligionSubTopic}
                onGoToPracticeSubject={(subj) => {
                  setSelectedSubject(subj);
                  handleSelectMode('latihan');
                }}
              />
            )}
          </div>
        </main>
      </div>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>Bank Soal Kurikulum Indonesia · 11 Mata Pelajaran (SD, SMP, SMA/SMK)</span>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span>Ruang Guru &amp; Ruang Sekolah tersinkronisasi aman di Cloud Firestore.</span>
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>Panduan</span>
            </button>
          </div>
        </div>
      </footer>

      <UserGuideModal
        isOpen={guideOpen}
        onClose={handleCloseGuide}
        onNavigateMode={(mode) => {
          handleCloseGuide();
          handleSelectMode(mode);
        }}
      />
    </div>
  );
}
