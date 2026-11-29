import { Question } from '../types/quiz';
import { BAHASA_DAERAH_QUESTIONS } from './questions/bahasaDaerah';
import { BAHASA_INDONESIA_QUESTIONS } from './questions/bahasaIndonesia';
import { BAHASA_INGGRIS_QUESTIONS } from './questions/bahasaInggris';
import { INFORMATIKA_QUESTIONS } from './questions/informatika';
import { IPA_QUESTIONS } from './questions/ipa';
import { IPS_QUESTIONS } from './questions/ips';
import { MATEMATIKA_QUESTIONS } from './questions/matematika';
import { PENDIDIKAN_AGAMA_QUESTIONS } from './questions/pendidikanAgama';
import { PJOK_QUESTIONS } from './questions/pjok';
import { PPKN_QUESTIONS } from './questions/ppkn';
import { SENI_BUDAYA_QUESTIONS } from './questions/seniBudaya';

export const SAMPLE_QUESTIONS: Question[] = [
  ...MATEMATIKA_QUESTIONS,
  ...BAHASA_INDONESIA_QUESTIONS,
  ...BAHASA_INGGRIS_QUESTIONS,
  ...IPA_QUESTIONS,
  ...IPS_QUESTIONS,
  ...PPKN_QUESTIONS,
  ...INFORMATIKA_QUESTIONS,
  ...SENI_BUDAYA_QUESTIONS,
  ...PJOK_QUESTIONS,
  ...BAHASA_DAERAH_QUESTIONS,
  ...PENDIDIKAN_AGAMA_QUESTIONS,
];
