export type SubjectId =
  | 'matematika'
  | 'bahasa-indonesia'
  | 'bahasa-inggris'
  | 'ipa'
  | 'ips'
  | 'ppkn'
  | 'informatika'
  | 'seni-budaya'
  | 'pjok'
  | 'bahasa-daerah'
  | 'pendidikan-agama';

export type EducationLevel = 'SD' | 'SMP' | 'SMA/SMK';
export type SchoolLevel = EducationLevel | 'Madrasah/Umum';
export type DifficultyLevel = 'Mudah' | 'Sedang' | 'Sulit';
export type QuestionType = 'pilihan-ganda' | 'benar-salah' | 'isian';
export type AppMode = 'latihan' | 'simulasi' | 'guru' | 'sekolah' | 'statistik' | 'tambah';
export type UserRole = 'guru' | 'admin_sekolah' | 'siswa';
export type TeacherNoteCategory =
  | 'Materi Ajar'
  | 'RPP & Modul'
  | 'Pengumuman Sekolah'
  | 'Tips Mengajar';

export interface SubjectMeta {
  id: SubjectId;
  name: string;
  shortName: string;
  description: string;
  hasSubTopics?: boolean;
}

export interface Question {
  id: string;
  subjectId: SubjectId;
  subTopic?: string;
  level: EducationLevel;
  difficulty: DifficultyLevel;
  type: QuestionType;
  topic: string;
  prompt: string;
  options?: string[];
  correctAnswer: string;
  acceptedAnswers?: string[];
  explanation: string;
  isCustom?: boolean;
  isCloud?: boolean;
  authorUid?: string;
  authorName?: string;
  schoolId?: string;
  schoolName?: string;
  visibility?: 'publik' | 'privat';
  createdAt?: number;
}

export interface AnsweredRecord {
  questionId: string;
  subjectId: SubjectId;
  selectedAnswer: string;
  isCorrect: boolean;
  updatedAt: number;
}

export interface QuizSessionRecord {
  id: string;
  subjectId: SubjectId | 'semua';
  subjectLabel: string;
  levelFilter: EducationLevel | 'semua';
  totalQuestions: number;
  correctCount: number;
  score: number;
  completedAt: number;
}

export interface UserProgress {
  answeredById: Record<string, AnsweredRecord>;
  quizHistory: QuizSessionRecord[];
}

export interface ReligionConfig {
  defaultSubTopic: string;
  customSubTopics: string[];
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  schoolId?: string;
  schoolName?: string;
  nip?: string;
  subjectSpecialty?: string;
  bio?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SchoolRecord {
  id: string;
  npsn: string;
  name: string;
  level: SchoolLevel;
  city: string;
  province: string;
  address?: string;
  principalName?: string;
  description?: string;
  joinCode: string;
  status: 'active';
  ownerUid: string;
  ownerName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SchoolTeacherRecord {
  uid: string;
  schoolId: string;
  displayName: string;
  subjectSpecialty: string;
  levelFocus?: string;
  title?: string;
  bio?: string;
  status: 'active';
  joinedAt?: unknown;
}

export interface ExamPackageRecord {
  id: string;
  authorUid: string;
  authorName: string;
  schoolId?: string;
  schoolName?: string;
  title: string;
  description?: string;
  subjectId: SubjectId;
  level: EducationLevel;
  accessCode: string;
  durationMinutes: number;
  questionIds: string[];
  visibility: 'publik' | 'privat';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeacherNoteRecord {
  id: string;
  authorUid: string;
  authorName: string;
  schoolId?: string;
  schoolName?: string;
  subjectId: SubjectId;
  level: EducationLevel;
  category: TeacherNoteCategory;
  title: string;
  content: string;
  visibility: 'publik' | 'privat';
  createdAt?: unknown;
  updatedAt?: unknown;
}
