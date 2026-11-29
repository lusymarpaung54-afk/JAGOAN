import { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  FileText,
  GraduationCap,
  LogIn,
  MapPin,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { getSubjectById, SUBJECTS } from '../data/subjects';
import {
  createOrUpdateUserProfile,
  createSchoolRecord,
  deleteSchoolRecord,
  joinSchoolTeacher,
  removeSchoolTeacher,
  subscribeSchoolTeachers,
  updateSchoolRecord,
} from '../services/firestoreService';
import {
  ExamPackageRecord,
  Question,
  SchoolLevel,
  SchoolRecord,
  SchoolTeacherRecord,
  TeacherNoteRecord,
  UserProfile,
} from '../types/quiz';

interface SchoolRoomViewProps {
  user: User | null;
  userProfile: UserProfile | null;
  schools: SchoolRecord[];
  teacherQuestions: Question[];
  examPackages: ExamPackageRecord[];
  teacherNotes: TeacherNoteRecord[];
  authError?: string;
  signingIn?: boolean;
  onSignIn: () => void;
  onStartExamPackage: (pkg: ExamPackageRecord) => void;
  onGoToTeacherRoom: () => void;
}

const SCHOOL_LEVELS: SchoolLevel[] = ['SD', 'SMP', 'SMA/SMK', 'Madrasah/Umum'];

export function SchoolRoomView({
  user,
  userProfile,
  schools,
  teacherQuestions,
  examPackages,
  teacherNotes,
  authError,
  signingIn = false,
  onSignIn,
  onStartExamPackage,
  onGoToTeacherRoom,
}: SchoolRoomViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<SchoolLevel | 'semua'>('semua');
  const [selectedSchoolId, setSelectedSchoolId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<'guru' | 'ujian' | 'materi'>('guru');

  // Create / Edit School Form State
  const [showForm, setShowForm] = useState(false);
  const [editingSchoolId, setEditingSchoolId] = useState<string | null>(null);
  const [npsn, setNpsn] = useState('');
  const [name, setName] = useState('');
  const [level, setLevel] = useState<SchoolLevel>('SMP');
  const [city, setCity] = useState('');
  const [province, setProvince] = useState('');
  const [address, setAddress] = useState('');
  const [principalName, setPrincipalName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');

  // Join School as Teacher State
  const [schoolTeachers, setSchoolTeachers] = useState<SchoolTeacherRecord[]>([]);
  const [showJoinForm, setShowJoinForm] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [teacherSubject, setTeacherSubject] = useState(
    userProfile?.subjectSpecialty || SUBJECTS[0].name
  );
  const [teacherLevelFocus, setTeacherLevelFocus] = useState('SMP');
  const [teacherTitle, setTeacherTitle] = useState('Guru Mata Pelajaran');
  const [teacherBio, setTeacherBio] = useState('');
  const [joinError, setJoinError] = useState('');
  const [confirmDeleteSchoolId, setConfirmDeleteSchoolId] = useState<string | null>(null);

  const selectedSchool = useMemo(
    () => schools.find((s) => s.id === selectedSchoolId) ?? null,
    [schools, selectedSchoolId]
  );

  useEffect(() => {
    if (!selectedSchoolId) {
      setSchoolTeachers([]);
      return;
    }
    const unsub = subscribeSchoolTeachers(selectedSchoolId, setSchoolTeachers);
    return () => unsub();
  }, [selectedSchoolId]);

  const filteredSchools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return schools.filter((sch) => {
      if (levelFilter !== 'semua' && sch.level !== levelFilter) return false;
      if (q) {
        const hay = [sch.name, sch.npsn, sch.city, sch.province, sch.principalName ?? '']
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [schools, searchQuery, levelFilter]);

  const openCreateForm = () => {
    setEditingSchoolId(null);
    setNpsn('');
    setName('');
    setLevel('SMP');
    setCity('');
    setProvince('');
    setAddress('');
    setPrincipalName('');
    setJoinCode('');
    setDescription('');
    setFormError('');
    setShowForm(true);
  };

  const openEditForm = (sch: SchoolRecord) => {
    setEditingSchoolId(sch.id);
    setNpsn(sch.npsn);
    setName(sch.name);
    setLevel(sch.level);
    setCity(sch.city);
    setProvince(sch.province);
    setAddress(sch.address ?? '');
    setPrincipalName(sch.principalName ?? '');
    setJoinCode(sch.joinCode);
    setDescription(sch.description ?? '');
    setFormError('');
    setShowForm(true);
  };

  const handleSaveSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFormError('');
    setStatusNotice('');

    const cleanNpsn = npsn.trim().replace(/[^a-zA-Z0-9-]/g, '');
    const cleanJoin = joinCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');

    if (cleanNpsn.length < 4) {
      setFormError('NPSN atau kode sekolah minimal 4 karakter (huruf/angka).');
      return;
    }
    if (name.trim().length < 3) {
      setFormError('Nama sekolah minimal 3 karakter.');
      return;
    }
    if (city.trim().length < 2 || province.trim().length < 2) {
      setFormError('Kota/Kabupaten dan Provinsi wajib diisi.');
      return;
    }
    if (cleanJoin.length < 4) {
      setFormError('Kode gabung guru minimal 4 karakter huruf kapital/angka (contoh: SMPN1-BDG).');
      return;
    }

    setSubmitting(true);
    try {
      const ownerName = userProfile?.displayName || user.displayName || 'Pengelola Sekolah';
      if (editingSchoolId) {
        await updateSchoolRecord(editingSchoolId, {
          npsn: cleanNpsn,
          name,
          level,
          city,
          province,
          address,
          principalName,
          description,
          joinCode: cleanJoin,
          ownerName,
        });
        setStatusNotice(`Data sekolah "${name.trim()}" berhasil diperbarui.`);
      } else {
        const created = await createSchoolRecord({
          npsn: cleanNpsn,
          name,
          level,
          city,
          province,
          address,
          principalName,
          description,
          joinCode: cleanJoin,
          ownerUid: user.uid,
          ownerName,
        });

        await createOrUpdateUserProfile(userProfile, {
          uid: user.uid,
          displayName: ownerName,
          email: user.email || '',
          role: 'admin_sekolah',
          schoolId: created.id,
          schoolName: created.name,
          nip: userProfile?.nip,
          subjectSpecialty: userProfile?.subjectSpecialty,
          bio: userProfile?.bio,
        });

        setSelectedSchoolId(created.id);
        setStatusNotice(`Sekolah "${created.name}" berhasil didaftarkan!`);
      }
      setShowForm(false);
    } catch {
      setFormError('Gagal menyimpan data sekolah. Periksa kembali isian Anda.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinAsTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedSchool) return;
    setJoinError('');

    if (joinCodeInput.trim().toUpperCase() !== selectedSchool.joinCode.toUpperCase()) {
      setJoinError('Kode gabung guru tidak cocok dengan kode sekolah ini.');
      return;
    }
    if (!teacherSubject.trim()) {
      setJoinError('Pilih atau tulis mata pelajaran utama Anda.');
      return;
    }

    setSubmitting(true);
    try {
      const displayName = userProfile?.displayName || user.displayName || 'Guru';
      await joinSchoolTeacher({
        schoolId: selectedSchool.id,
        uid: user.uid,
        displayName,
        subjectSpecialty: teacherSubject,
        levelFocus: teacherLevelFocus,
        title: teacherTitle,
        bio: teacherBio,
      });

      await createOrUpdateUserProfile(userProfile, {
        uid: user.uid,
        displayName,
        email: user.email || '',
        role: userProfile?.role === 'admin_sekolah' ? 'admin_sekolah' : 'guru',
        schoolId: selectedSchool.id,
        schoolName: selectedSchool.name,
        nip: userProfile?.nip,
        subjectSpecialty: teacherSubject,
        bio: teacherBio || userProfile?.bio,
      });

      setShowJoinForm(false);
      setJoinCodeInput('');
      setStatusNotice(`Anda resmi tergabung sebagai guru di ${selectedSchool.name}.`);
    } catch {
      setJoinError('Gagal bergabung ke sekolah. Coba beberapa saat lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLeaveSchool = async (teacherUid: string) => {
    if (!selectedSchool) return;
    try {
      await removeSchoolTeacher(selectedSchool.id, teacherUid);
      if (user && user.uid === teacherUid) {
        await createOrUpdateUserProfile(userProfile, {
          uid: user.uid,
          displayName: userProfile?.displayName || user.displayName || 'Guru',
          email: user.email || '',
          role: userProfile?.role || 'guru',
          schoolId: '',
          schoolName: '',
          nip: userProfile?.nip,
          subjectSpecialty: userProfile?.subjectSpecialty,
          bio: userProfile?.bio,
        });
      }
      setStatusNotice('Status keanggotaan guru di sekolah telah diperbarui.');
    } catch {
      setJoinError('Gagal memperbarui keanggotaan guru.');
    }
  };

  const handleDeleteOwnedSchool = async (schoolId: string, schoolName: string) => {
    try {
      await deleteSchoolRecord(schoolId);
      if (user && userProfile?.schoolId === schoolId) {
        await createOrUpdateUserProfile(userProfile, {
          uid: user.uid,
          displayName: userProfile.displayName || user.displayName || 'Pengguna',
          email: user.email || '',
          role: userProfile.role,
          schoolId: '',
          schoolName: '',
          nip: userProfile.nip,
          subjectSpecialty: userProfile.subjectSpecialty,
          bio: userProfile.bio,
        });
      }
      setConfirmDeleteSchoolId(null);
      if (selectedSchoolId === schoolId) {
        setSelectedSchoolId(null);
      }
      setStatusNotice(`Sekolah "${schoolName}" berhasil dihapus.`);
    } catch {
      setFormError('Gagal menghapus sekolah. Pastikan Anda masuk dengan akun pembuat sekolah.');
    }
  };

  // ==================== DETAIL SCHOOL VIEW ====================
  if (selectedSchool) {
    const isOwner = Boolean(user && selectedSchool.ownerUid === user.uid);
    const isMemberTeacher = Boolean(user && schoolTeachers.some((t) => t.uid === user.uid));
    const schoolQuestions = teacherQuestions.filter((q) => q.schoolId === selectedSchool.id);
    const schoolPackages = examPackages.filter((p) => p.schoolId === selectedSchool.id);
    const schoolNotes = teacherNotes.filter((n) => n.schoolId === selectedSchool.id);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedSchoolId(null);
              setShowJoinForm(false);
              setStatusNotice('');
            }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Direktori Sekolah</span>
          </button>

          {isOwner && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openEditForm(selectedSchool)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Profil Sekolah</span>
              </button>
              {confirmDeleteSchoolId === selectedSchool.id ? (
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs">
                  <span className="text-rose-800 dark:text-rose-200">Hapus sekolah?</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteOwnedSchool(selectedSchool.id, selectedSchool.name)}
                    className="font-semibold text-rose-700 dark:text-rose-300 hover:underline"
                  >
                    Ya
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteSchoolId(null)}
                    className="text-slate-500"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteSchoolId(selectedSchool.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-rose-200 dark:border-rose-900/70 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              )}
            </div>
          )}
        </div>

        {statusNotice && (
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-4 flex items-center gap-2.5 text-sm text-emerald-900 dark:text-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{statusNotice}</span>
          </div>
        )}

        {/* School Overview Header */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                NPSN {selectedSchool.npsn} · {selectedSchool.level}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
                {selectedSchool.name}
              </h1>
              <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  {selectedSchool.city}, {selectedSchool.province}
                </span>
                {selectedSchool.principalName && (
                  <span>· Kepala Sekolah: {selectedSchool.principalName}</span>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:items-end gap-2 shrink-0">
              {isOwner && (
                <div className="px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">Kode Gabung Guru: </span>
                  <span className="font-mono font-bold text-sky-700 dark:text-sky-400">
                    {selectedSchool.joinCode}
                  </span>
                </div>
              )}

              {!isMemberTeacher && (
                user ? (
                  <button
                    type="button"
                    onClick={() => setShowJoinForm((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 transition-colors"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Gabung sebagai Guru</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={onSignIn}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white disabled:opacity-60"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{signingIn ? 'Menghubungkan...' : 'Masuk untuk Gabung Guru'}</span>
                  </button>
                )
              )}
            </div>
          </div>

          {authError && !user && (
            <div className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs sm:text-sm text-rose-800 dark:text-rose-200">
              {authError}
            </div>
          )}

          {selectedSchool.address && (
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Alamat: {selectedSchool.address}
            </p>
          )}
          {selectedSchool.description && (
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
              {selectedSchool.description}
            </p>
          )}

          {/* Metrics Row */}
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Guru Terdaftar</div>
              <div className="font-mono text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                {schoolTeachers.length}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Soal Sekolah</div>
              <div className="font-mono text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                {schoolQuestions.length}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Paket Ujian</div>
              <div className="font-mono text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                {schoolPackages.length}
              </div>
            </div>
          </div>
        </section>

        {/* Join School Form */}
        {showJoinForm && user && (
          <form
            onSubmit={handleJoinAsTeacher}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
          >
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Gabung ke Daftar Guru {selectedSchool.name}
            </h2>
            {joinError && (
              <div className="rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 px-3.5 py-2.5 text-sm text-rose-800 dark:text-rose-200">
                {joinError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Kode Gabung Sekolah
                </label>
                <input
                  type="text"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="Masukkan kode dari pengelola sekolah"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono uppercase"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Mata Pelajaran Utama
                </label>
                <select
                  value={teacherSubject}
                  onChange={(e) => setTeacherSubject(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                >
                  {SUBJECTS.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Jabatan / Peran
                </label>
                <input
                  type="text"
                  value={teacherTitle}
                  onChange={(e) => setTeacherTitle(e.target.value)}
                  placeholder="Contoh: Guru Matematika / Wali Kelas"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Jenjang Fokus
                </label>
                <select
                  value={teacherLevelFocus}
                  onChange={(e) => setTeacherLevelFocus(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                >
                  <option value="SD">SD</option>
                  <option value="SMP">SMP</option>
                  <option value="SMA/SMK">SMA/SMK</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Catatan Singkat Guru (Opsional)
              </label>
              <input
                type="text"
                value={teacherBio}
                onChange={(e) => setTeacherBio(e.target.value)}
                placeholder="Contoh: Mengampu kelas VIII & pembina olimpiade sains"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white disabled:opacity-50"
              >
                {submitting ? 'Memproses...' : 'Konfirmasi Gabung'}
              </button>
              <button
                type="button"
                onClick={() => setShowJoinForm(false)}
                className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              >
                Batal
              </button>
            </div>
          </form>
        )}

        {/* School Sub-Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
          {[
            { id: 'guru' as const, label: `Daftar Guru (${schoolTeachers.length})` },
            { id: 'ujian' as const, label: `Paket Ujian & Soal (${schoolPackages.length})` },
            { id: 'materi' as const, label: `Pengumuman & Materi (${schoolNotes.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setDetailTab(t.id)}
              className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                detailTab === t.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {detailTab === 'guru' && (
          <div className="space-y-3">
            {schoolTeachers.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-2">
                <Users className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Belum ada guru yang bergabung di sekolah ini. Guru dapat bergabung menggunakan Kode Gabung Sekolah.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {schoolTeachers.map((teacher) => (
                  <div
                    key={teacher.uid}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {teacher.subjectSpecialty}
                        {teacher.levelFocus ? ` · ${teacher.levelFocus}` : ''}
                      </div>
                      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                        {teacher.displayName}
                      </h3>
                      {teacher.title && (
                        <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
                          {teacher.title}
                        </p>
                      )}
                      {teacher.bio && (
                        <p className="text-sm text-slate-600 dark:text-slate-400 pt-1">
                          {teacher.bio}
                        </p>
                      )}
                    </div>
                    {(user?.uid === teacher.uid || isOwner) && (
                      <button
                        type="button"
                        onClick={() => handleLeaveSchool(teacher.uid)}
                        className="text-xs text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 shrink-0"
                      >
                        Keluarkan
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {detailTab === 'ujian' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Paket ujian dan soal buatan guru yang terafiliasi dengan {selectedSchool.name}.
              </p>
              <button
                type="button"
                onClick={onGoToTeacherRoom}
                className="text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
              >
                + Buat di Ruang Guru
              </button>
            </div>

            {schoolPackages.length === 0 && schoolQuestions.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                Belum ada paket ujian atau soal dari sekolah ini. Guru sekolah dapat membuatnya melalui tab Ruang Guru.
              </div>
            ) : (
              <div className="space-y-3">
                {schoolPackages.map((pkg) => {
                  const subj = getSubjectById(pkg.subjectId);
                  return (
                    <div
                      key={pkg.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                          Kode: {pkg.accessCode} · {subj?.shortName ?? pkg.subjectId} · {pkg.level} ·{' '}
                          {pkg.questionIds.length} Soal · {pkg.durationMinutes} Menit
                        </div>
                        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                          {pkg.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Disusun oleh {pkg.authorName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onStartExamPackage(pkg)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white shrink-0"
                      >
                        <Play className="w-4 h-4" />
                        <span>Kerjakan Ujian</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {detailTab === 'materi' && (
          <div className="space-y-3">
            {schoolNotes.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-2">
                <FileText className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Belum ada pengumuman atau materi ajar dari sekolah ini.
                </p>
              </div>
            ) : (
              schoolNotes.map((note) => {
                const subj = getSubjectById(note.subjectId);
                return (
                  <article
                    key={note.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2"
                  >
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-sky-700 dark:text-sky-400">
                        {note.category}
                      </span>
                      {' · '}
                      <span>{subj?.shortName ?? note.subjectId}</span>
                      {' · '}
                      <span>{note.level}</span>
                      {' · '}
                      <span>Oleh {note.authorName}</span>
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
          </div>
        )}

        {/* Edit Modal inline when editingSchoolId is active */}
        {showForm && (
          <SchoolFormModal
            editing={Boolean(editingSchoolId)}
            npsn={npsn}
            setNpsn={setNpsn}
            name={name}
            setName={setName}
            level={level}
            setLevel={setLevel}
            city={city}
            setCity={setCity}
            province={province}
            setProvince={setProvince}
            address={address}
            setAddress={setAddress}
            principalName={principalName}
            setPrincipalName={setPrincipalName}
            joinCode={joinCode}
            setJoinCode={setJoinCode}
            description={description}
            setDescription={setDescription}
            formError={formError}
            submitting={submitting}
            onSubmit={handleSaveSchool}
            onClose={() => setShowForm(false)}
          />
        )}
      </div>
    );
  }

  // ==================== DIRECTORY VIEW ====================
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Ruang Sekolah Indonesia
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Daftarkan sekolah Anda untuk mengelola daftar guru, bank soal sekolah, paket ujian bersama, dan pengumuman akademik.
          </p>
        </div>

        <div className="shrink-0">
          {user ? (
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Daftarkan Sekolah</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={signingIn}
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              <span>{signingIn ? 'Menghubungkan...' : 'Masuk Google untuk Daftar Sekolah'}</span>
            </button>
          )}
        </div>
      </div>

      {authError && !user && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-800 dark:text-rose-200">
          {authError}
        </div>
      )}

      {statusNotice && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-4 flex items-center gap-2.5 text-sm text-emerald-900 dark:text-emerald-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{statusNotice}</span>
        </div>
      )}

      {showForm && (
        <SchoolFormModal
          editing={Boolean(editingSchoolId)}
          npsn={npsn}
          setNpsn={setNpsn}
          name={name}
          setName={setName}
          level={level}
          setLevel={setLevel}
          city={city}
          setCity={setCity}
          province={province}
          setProvince={setProvince}
          address={address}
          setAddress={setAddress}
          principalName={principalName}
          setPrincipalName={setPrincipalName}
          joinCode={joinCode}
          setJoinCode={setJoinCode}
          description={description}
          setDescription={setDescription}
          formError={formError}
          submitting={submitting}
          onSubmit={handleSaveSchool}
          onClose={() => setShowForm(false)}
        />
      )}

      {/* Search & Level Filter */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama sekolah, NPSN, kota, atau provinsi..."
            className="w-full h-10 pl-10 pr-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
          />
        </div>
        <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
          {(['semua', ...SCHOOL_LEVELS] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                levelFilter === lvl
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {lvl === 'semua' ? 'Semua Jenjang' : lvl}
            </button>
          ))}
        </div>
      </div>

      {/* School Cards */}
      {filteredSchools.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
          <Building2 className="w-10 h-10 text-slate-400 mx-auto" />
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Belum ada sekolah yang terdaftar
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Jadilah yang pertama mendaftarkan sekolah Anda agar guru-guru dapat berkolaborasi menyusun bank soal dan paket ujian.
            </p>
          </div>
          {user ? (
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white"
            >
              <Plus className="w-4 h-4" />
              <span>Daftarkan Sekolah Pertama</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white"
            >
              <LogIn className="w-4 h-4" />
              <span>Masuk dengan Google</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSchools.map((sch) => {
            const qCount = teacherQuestions.filter((q) => q.schoolId === sch.id).length;
            const pkgCount = examPackages.filter((p) => p.schoolId === sch.id).length;
            const isUserAffiliated = userProfile?.schoolId === sch.id;

            return (
              <article
                key={sch.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums">
                      NPSN {sch.npsn} · {sch.level}
                    </span>
                    {isUserAffiliated && (
                      <span className="font-medium text-emerald-700 dark:text-emerald-400">
                        Sekolah Anda
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                    {sch.name}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      {sch.city}, {sch.province}
                    </span>
                  </p>
                  {sch.description && (
                    <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                      {sch.description}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {qCount} Soal · {pkgCount} Paket Ujian
                  </div>
                  <div className="flex items-center gap-2">
                    {user && sch.ownerUid === user.uid && (
                      confirmDeleteSchoolId === sch.id ? (
                        <div className="inline-flex items-center gap-2 text-xs px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900">
                          <span className="text-rose-800 dark:text-rose-200">Hapus?</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteOwnedSchool(sch.id, sch.name)}
                            className="font-semibold text-rose-700 dark:text-rose-300 hover:underline"
                          >
                            Ya
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSchoolId(null)}
                            className="text-slate-500"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSchoolId(sch.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-rose-200 dark:border-rose-900/70 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          title="Hapus sekolah ini"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      )
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedSchoolId(sch.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity"
                    >
                      <GraduationCap className="w-3.5 h-3.5" />
                      <span>Buka Ruang Sekolah</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface SchoolFormModalProps {
  editing: boolean;
  npsn: string;
  setNpsn: (v: string) => void;
  name: string;
  setName: (v: string) => void;
  level: SchoolLevel;
  setLevel: (v: SchoolLevel) => void;
  city: string;
  setCity: (v: string) => void;
  province: string;
  setProvince: (v: string) => void;
  address: string;
  setAddress: (v: string) => void;
  principalName: string;
  setPrincipalName: (v: string) => void;
  joinCode: string;
  setJoinCode: (v: string) => void;
  description: string;
  setDescription: (v: string) => void;
  formError: string;
  submitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

function SchoolFormModal({
  editing,
  npsn,
  setNpsn,
  name,
  setName,
  level,
  setLevel,
  city,
  setCity,
  province,
  setProvince,
  address,
  setAddress,
  principalName,
  setPrincipalName,
  joinCode,
  setJoinCode,
  description,
  setDescription,
  formError,
  submitting,
  onSubmit,
  onClose,
}: SchoolFormModalProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          {editing ? 'Perbarui Profil Sekolah' : 'Formulir Pendaftaran Sekolah'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
        >
          Tutup
        </button>
      </div>

      {formError && (
        <div className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-sm text-rose-800 dark:text-rose-200">
          {formError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            NPSN / Kode Sekolah *
          </label>
          <input
            type="text"
            value={npsn}
            onChange={(e) => setNpsn(e.target.value)}
            placeholder="Contoh: 20219234"
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Jenjang Pendidikan *
          </label>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value as SchoolLevel)}
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
          >
            {SCHOOL_LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1 sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Nama Resmi Sekolah *
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: SMP Negeri 1 Bandung"
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Kota / Kabupaten *
          </label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Contoh: Kota Bandung"
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Provinsi *
          </label>
          <input
            type="text"
            value={province}
            onChange={(e) => setProvince(e.target.value)}
            placeholder="Contoh: Jawa Barat"
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Nama Kepala Sekolah
          </label>
          <input
            type="text"
            value={principalName}
            onChange={(e) => setPrincipalName(e.target.value)}
            placeholder="Contoh: Drs. Ahmad Suryana, M.Pd."
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Kode Gabung Guru (untuk guru sekolah ini) *
          </label>
          <input
            type="text"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            placeholder="Contoh: SMPN1-BDG"
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono uppercase"
          />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Alamat Sekolah
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Jl. Merdeka No. 10..."
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
          />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Visi / Deskripsi Singkat Sekolah
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Profil singkat sekolah, program unggulan, atau catatan bagi guru dan siswa..."
            className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
          />
        </div>
      </div>

      <div className="flex items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white disabled:opacity-50"
        >
          {submitting
            ? 'Menyimpan...'
            : editing
            ? 'Simpan Perubahan Sekolah'
            : 'Daftarkan Sekolah'}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
        >
          Batal
        </button>
      </div>
    </form>
  );
}
