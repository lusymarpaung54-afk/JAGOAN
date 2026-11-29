import { Menu, X } from 'lucide-react';
import { AppMode } from '../types/quiz';

interface HeaderProps {
  activeMode: AppMode;
  onSelectMode: (mode: AppMode) => void;
  mobileSidebarOpen: boolean;
  onToggleMobileSidebar: () => void;
}

const NAV_ITEMS: Array<{ id: AppMode; label: string }> = [
  { id: 'latihan', label: 'Latihan Soal' },
  { id: 'simulasi', label: 'Simulasi Kuis' },
  { id: 'guru', label: 'Ruang Guru' },
  { id: 'sekolah', label: 'Ruang Sekolah' },
  { id: 'statistik', label: 'Statistik' },
];

const MOBILE_NAV_ITEMS: Array<{ id: AppMode; label: string }> = [
  ...NAV_ITEMS,
  { id: 'tambah', label: 'Tambah Soal' },
];

export function Header({
  activeMode,
  onSelectMode,
  mobileSidebarOpen,
  onToggleMobileSidebar,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleMobileSidebar}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-sky-600"
            aria-label={mobileSidebarOpen ? 'Tutup daftar mata pelajaran' : 'Buka daftar mata pelajaran'}
          >
            {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => onSelectMode('latihan')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-sky-600 rounded"
          >
            Bank Soal Kurikulum
          </button>
        </div>

        {/* Zone 2: 5 Concise Single-Line Nav Links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-5 lg:gap-6 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectMode(item.id)}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 ${
                  isActive
                    ? 'border-sky-600 text-sky-700 dark:border-sky-400 dark:text-sky-300 font-semibold'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={() => onSelectMode(activeMode === 'tambah' ? 'latihan' : 'tambah')}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            {activeMode === 'tambah' ? 'Kembali Latihan' : 'Tambah Soal'}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Strip */}
      <nav
        aria-label="Navigasi seluler"
        className="md:hidden flex items-center gap-1 px-4 pb-2 overflow-x-auto border-t border-slate-100 dark:border-slate-900"
      >
        {MOBILE_NAV_ITEMS.map((item) => {
          const isActive = activeMode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectMode(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
