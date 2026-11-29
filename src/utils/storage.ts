import { DEFAULT_RELIGION_SUBTOPICS } from '../data/subjects';
import { Question, ReligionConfig, UserProgress } from '../types/quiz';

const KEYS = {
  CUSTOM_QUESTIONS: 'bski_custom_questions_v1',
  PROGRESS: 'bski_progress_v1',
  RELIGION_CONFIG: 'bski_religion_config_v1',
  THEME: 'bski_theme_v1',
  GUIDE_SEEN: 'bski_guide_seen_v1',
};

const EMPTY_PROGRESS: UserProgress = {
  answeredById: {},
  quizHistory: [],
};

const DEFAULT_RELIGION_CONFIG: ReligionConfig = {
  defaultSubTopic: 'semua',
  customSubTopics: [],
};

export function loadCustomQuestions(): Question[] {
  try {
    const raw = localStorage.getItem(KEYS.CUSTOM_QUESTIONS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomQuestions(questions: Question[]): void {
  try {
    localStorage.setItem(KEYS.CUSTOM_QUESTIONS, JSON.stringify(questions));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(KEYS.PROGRESS);
    if (!raw) return EMPTY_PROGRESS;
    const parsed = JSON.parse(raw);
    return {
      answeredById: parsed?.answeredById && typeof parsed.answeredById === 'object' ? parsed.answeredById : {},
      quizHistory: Array.isArray(parsed?.quizHistory) ? parsed.quizHistory : [],
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(KEYS.PROGRESS, JSON.stringify(progress));
  } catch {
    // Ignore storage errors
  }
}

export function clearProgress(): UserProgress {
  saveProgress(EMPTY_PROGRESS);
  return EMPTY_PROGRESS;
}

export function loadReligionConfig(): ReligionConfig {
  try {
    const raw = localStorage.getItem(KEYS.RELIGION_CONFIG);
    if (!raw) return DEFAULT_RELIGION_CONFIG;
    const parsed = JSON.parse(raw);
    return {
      defaultSubTopic: typeof parsed?.defaultSubTopic === 'string' ? parsed.defaultSubTopic : 'semua',
      customSubTopics: Array.isArray(parsed?.customSubTopics) ? parsed.customSubTopics : [],
    };
  } catch {
    return DEFAULT_RELIGION_CONFIG;
  }
}

export function saveReligionConfig(config: ReligionConfig): void {
  try {
    localStorage.setItem(KEYS.RELIGION_CONFIG, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
}

export function getAllReligionSubTopics(config: ReligionConfig): string[] {
  const combined = [...DEFAULT_RELIGION_SUBTOPICS];
  for (const item of config.customSubTopics) {
    const trimmed = item.trim();
    if (trimmed && !combined.some((x) => x.toLowerCase() === trimmed.toLowerCase())) {
      combined.push(trimmed);
    }
  }
  return combined;
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const raw = localStorage.getItem(KEYS.THEME);
    if (raw === 'dark' || raw === 'light') return raw;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(KEYS.THEME, theme);
  } catch {
    // Ignore storage errors
  }
}

export function checkAnswer(question: Question, userAnswer: string): boolean {
  const normalizedInput = userAnswer.trim().toLowerCase();
  if (!normalizedInput) return false;

  if (question.type === 'isian') {
    const candidates = [question.correctAnswer, ...(question.acceptedAnswers ?? [])];
    return candidates.some((ans) => ans.trim().toLowerCase() === normalizedInput);
  }

  return question.correctAnswer.trim().toLowerCase() === normalizedInput;
}

export function loadGuideSeen(): boolean {
  try {
    return localStorage.getItem(KEYS.GUIDE_SEEN) === '1';
  } catch {
    return false;
  }
}

export function saveGuideSeen(seen: boolean): void {
  try {
    localStorage.setItem(KEYS.GUIDE_SEEN, seen ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}
