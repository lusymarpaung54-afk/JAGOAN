import { SubjectMeta } from '../types/quiz';

export const DEFAULT_RELIGION_SUBTOPICS: string[] = [
  'Islam',
  'Kristen',
  'Katolik',
  'Hindu',
  'Buddha',
  'Khonghucu',
];

export const SUBJECTS: SubjectMeta[] = [
  {
    id: 'matematika',
    name: 'Matematika',
    shortName: 'Matematika',
    description: 'Bilangan, aljabar, geometri, statistika, dan kalkulus dasar.',
  },
  {
    id: 'bahasa-indonesia',
    name: 'Bahasa Indonesia',
    shortName: 'B. Indonesia',
    description: 'Pemahaman bacaan, struktur teks, ejaan (EYD V), dan sastra.',
  },
  {
    id: 'bahasa-inggris',
    name: 'Bahasa Inggris',
    shortName: 'B. Inggris',
    description: 'Reading comprehension, grammar, vocabulary, dan text types.',
  },
  {
    id: 'ipa',
    name: 'IPA (Ilmu Pengetahuan Alam)',
    shortName: 'IPA',
    description: 'Fisika, kimia, biologi, ekosistem, dan fenomena alam.',
  },
  {
    id: 'ips',
    name: 'IPS (Ilmu Pengetahuan Sosial)',
    shortName: 'IPS',
    description: 'Sejarah, geografi, ekonomi, dan dinamika sosial masyarakat.',
  },
  {
    id: 'ppkn',
    name: 'Pendidikan Pancasila (PPKn)',
    shortName: 'PPKn',
    description: 'Nilai Pancasila, UUD 1945, Bhinneka Tunggal Ika, dan kewarganegaraan.',
  },
  {
    id: 'informatika',
    name: 'Informatika',
    shortName: 'Informatika',
    description: 'Berpikir komputasional, algoritma, jaringan, dan literasi digital.',
  },
  {
    id: 'seni-budaya',
    name: 'Seni Budaya',
    shortName: 'Seni Budaya',
    description: 'Seni rupa, seni musik, seni tari, teater, dan warisan budaya.',
  },
  {
    id: 'pjok',
    name: 'PJOK',
    shortName: 'PJOK',
    description: 'Pendidikan Jasmani, Olahraga, kebugaran, dan pola hidup sehat.',
  },
  {
    id: 'bahasa-daerah',
    name: 'Bahasa Daerah & Muatan Lokal',
    shortName: 'Bahasa Daerah',
    description: 'Bahasa daerah (Jawa, Sunda, Bali, Batak, dll.), aksara, dan kearifan lokal.',
    hasSubTopics: true,
  },
  {
    id: 'pendidikan-agama',
    name: 'Pendidikan Agama',
    shortName: 'Pend. Agama',
    description: 'Pendidikan Agama Islam, Kristen, Katolik, Hindu, Buddha, dan Khonghucu.',
    hasSubTopics: true,
  },
];

export function getSubjectById(id: string) {
  return SUBJECTS.find((s) => s.id === id);
}
