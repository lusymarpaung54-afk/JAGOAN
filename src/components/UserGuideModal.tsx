import { useEffect } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  ClipboardList,
  GraduationCap,
  HelpCircle,
  X,
} from 'lucide-react';
import { AppMode } from '../types/quiz';

interface UserGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateMode?: (mode: AppMode) => void;
}

const GUIDE_SECTIONS: Array<{
  step: string;
  title: string;
  mode: AppMode;
  actionLabel: string;
  icon: typeof BookOpenCheck;
  points: string[];
}> = [
  {
    step: '01',
    title: 'Latihan Soal',
    mode: 'latihan',
    actionLabel: 'Buka Latihan Soal',
    icon: BookOpenCheck,
    points: [
      'Pilih salah satu dari 11 mata pelajaran di panel samping atau gunakan kolom pencarian kata kunci.',
      'Saring butir soal berdasarkan jenjang (SD, SMP, SMA/SMK), tingkat kesulitan, jenis soal, atau sub-topik Agama.',
      'Pilih jawaban lalu klik Periksa Jawaban untuk langsung melihat kunci jawaban dan pembahasan lengkap.',
    ],
  },
  {
    step: '02',
    title: 'Simulasi Kuis',
    mode: 'simulasi',
    actionLabel: 'Buka Simulasi Kuis',
    icon: ClipboardList,
    points: [
      'Tentukan jumlah soal (5, 10, 15, 30, atau semua soal sesuai filter) dan aktifkan acak urutan bila perlu.',
      'Kerjakan soal secara beruntun tanpa bocoran pembahasan di awal hingga seluruh nomor selesai.',
      'Klik Selesaikan Kuis untuk melihat skor akhir, ulasan benar/salah, dan riwayat capaian di Statistik.',
    ],
  },
  {
    step: '03',
    title: 'Ruang Guru & Sekolah',
    mode: 'guru',
    actionLabel: 'Buka Ruang Guru',
    icon: GraduationCap,
    points: [
      'Masuk dengan akun Google untuk mendaftarkan profil sekolah di Ruang Sekolah atau bergabung memakai kode gabung guru.',
      'Buat soal cloud (publik/privat), bagikan materi ajar atau RPP, serta rakit Paket Ujian berkode akses.',
      'Siswa dapat membuka Paket Ujian di tab Ruang Guru/Sekolah atau memasukkan kode ujian untuk langsung berlatih.',
    ],
  },
];

export function UserGuideModal({
  isOpen,
  onClose,
  onNavigateMode,
}: UserGuideModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-guide-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-7 py-5 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 dark:text-sky-400">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Panduan Singkat Penggunaan</span>
            </div>
            <h2
              id="user-guide-title"
              className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
            >
              Selamat Datang di Bank Soal Kurikulum Indonesia
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Pelajari cara cepat berlatih soal, menjalankan simulasi kuis, dan berkolaborasi di Ruang Guru.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-7 overflow-y-auto space-y-4">
          {GUIDE_SECTIONS.map((section) => {
            const Icon = section.icon;
            return (
              <section
                key={section.step}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-400 tabular-nums">
                      {section.step}
                    </span>
                    <Icon className="w-4 h-4 text-slate-700 dark:text-slate-300" />
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      {section.title}
                    </h3>
                  </div>

                  {onNavigateMode && (
                    <button
                      type="button"
                      onClick={() => onNavigateMode(section.mode)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      <span>{section.actionLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {section.points.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-2 w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-600 shrink-0"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-7 py-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Anda dapat membuka panduan ini kapan saja melalui tombol <strong>Panduan</strong> di bagian footer.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 transition-colors shrink-0"
          >
            Mengerti, Mulai Belajar
          </button>
        </div>
      </div>
    </div>
  );
}
