import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ExamPackageRecord,
  Question,
  SchoolRecord,
  SchoolTeacherRecord,
  TeacherNoteRecord,
  UserProfile,
} from '../types/quiz';

function trimLimit(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

// ==================== USER PROFILE ====================
export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void
) {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(snap.data() as UserProfile);
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function createOrUpdateUserProfile(
  existing: UserProfile | null,
  input: {
    uid: string;
    displayName: string;
    email: string;
    role: UserProfile['role'];
    schoolId?: string;
    schoolName?: string;
    nip?: string;
    subjectSpecialty?: string;
    bio?: string;
  }
): Promise<void> {
  const path = `users/${input.uid}`;
  try {
    const displayName = trimLimit(input.displayName, 100);
    const payloadBase: Record<string, unknown> = {
      displayName: displayName.length >= 2 ? displayName : 'Pengguna',
      role: input.role,
      updatedAt: serverTimestamp(),
    };
    if (input.schoolId !== undefined) payloadBase.schoolId = trimLimit(input.schoolId, 128);
    if (input.schoolName !== undefined) payloadBase.schoolName = trimLimit(input.schoolName, 150);
    if (input.nip !== undefined) payloadBase.nip = trimLimit(input.nip, 40);
    if (input.subjectSpecialty !== undefined) {
      payloadBase.subjectSpecialty = trimLimit(input.subjectSpecialty, 80);
    }
    if (input.bio !== undefined) payloadBase.bio = trimLimit(input.bio, 500);

    if (!existing) {
      await setDoc(doc(db, 'users', input.uid), {
        uid: input.uid,
        email: trimLimit(input.email, 150),
        ...payloadBase,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', input.uid), payloadBase);
    }
  } catch (error) {
    handleFirestoreError(error, existing ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

// ==================== SCHOOLS ====================
export function subscribeActiveSchools(onData: (schools: SchoolRecord[]) => void) {
  const path = 'schools';
  const q = query(collection(db, 'schools'), where('status', '==', 'active'));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as SchoolRecord);
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createSchoolRecord(input: {
  npsn: string;
  name: string;
  level: SchoolRecord['level'];
  city: string;
  province: string;
  address?: string;
  principalName?: string;
  description?: string;
  joinCode: string;
  ownerUid: string;
  ownerName: string;
}): Promise<SchoolRecord> {
  const id = makeSafeId('sch');
  const path = `schools/${id}`;
  const cleanJoinCode = input.joinCode
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 20);
  const cleanNpsn = input.npsn
    .trim()
    .replace(/[^a-zA-Z0-9-]/g, '')
    .slice(0, 20);

  const payload: Record<string, unknown> = {
    id,
    npsn: cleanNpsn,
    name: trimLimit(input.name, 150),
    level: input.level,
    city: trimLimit(input.city, 80),
    province: trimLimit(input.province, 80),
    joinCode: cleanJoinCode,
    status: 'active',
    ownerUid: input.ownerUid,
    ownerName: trimLimit(input.ownerName, 100),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.address?.trim()) payload.address = trimLimit(input.address, 250);
  if (input.principalName?.trim()) payload.principalName = trimLimit(input.principalName, 100);
  if (input.description?.trim()) payload.description = trimLimit(input.description, 600);

  try {
    await setDoc(doc(db, 'schools', id), payload);
    return {
      ...(payload as Omit<SchoolRecord, 'createdAt' | 'updatedAt'>),
      id,
      status: 'active',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSchoolRecord(
  schoolId: string,
  input: {
    npsn: string;
    name: string;
    level: SchoolRecord['level'];
    city: string;
    province: string;
    address?: string;
    principalName?: string;
    description?: string;
    joinCode: string;
    ownerName: string;
  }
): Promise<void> {
  const path = `schools/${schoolId}`;
  const payload: Record<string, unknown> = {
    npsn: input.npsn.trim().replace(/[^a-zA-Z0-9-]/g, '').slice(0, 20),
    name: trimLimit(input.name, 150),
    level: input.level,
    city: trimLimit(input.city, 80),
    province: trimLimit(input.province, 80),
    address: trimLimit(input.address, 250),
    principalName: trimLimit(input.principalName, 100),
    description: trimLimit(input.description, 600),
    joinCode: input.joinCode
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '')
      .slice(0, 20),
    ownerName: trimLimit(input.ownerName, 100),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'schools', schoolId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSchoolRecord(schoolId: string): Promise<void> {
  const path = `schools/${schoolId}`;
  try {
    await deleteDoc(doc(db, 'schools', schoolId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==================== SCHOOL TEACHERS ====================
export function subscribeSchoolTeachers(
  schoolId: string,
  onData: (teachers: SchoolTeacherRecord[]) => void
) {
  const path = `schools/${schoolId}/teachers`;
  const q = query(collection(db, 'schools', schoolId, 'teachers'), where('status', '==', 'active'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as SchoolTeacherRecord));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function joinSchoolTeacher(input: {
  schoolId: string;
  uid: string;
  displayName: string;
  subjectSpecialty: string;
  levelFocus?: string;
  title?: string;
  bio?: string;
}): Promise<void> {
  const path = `schools/${input.schoolId}/teachers/${input.uid}`;
  const payload: Record<string, unknown> = {
    uid: input.uid,
    schoolId: input.schoolId,
    displayName: trimLimit(input.displayName, 100),
    subjectSpecialty: trimLimit(input.subjectSpecialty, 80),
    status: 'active',
    joinedAt: serverTimestamp(),
  };
  if (input.levelFocus?.trim()) payload.levelFocus = trimLimit(input.levelFocus, 40);
  if (input.title?.trim()) payload.title = trimLimit(input.title, 80);
  if (input.bio?.trim()) payload.bio = trimLimit(input.bio, 400);

  try {
    await setDoc(doc(db, 'schools', input.schoolId, 'teachers', input.uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeSchoolTeacher(schoolId: string, teacherUid: string): Promise<void> {
  const path = `schools/${schoolId}/teachers/${teacherUid}`;
  try {
    await deleteDoc(doc(db, 'schools', schoolId, 'teachers', teacherUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==================== TEACHER QUESTIONS ====================
export function subscribeTeacherQuestions(
  uid: string | null,
  onData: (questions: Question[]) => void
) {
  const path = 'teacherQuestions';
  let publicItems: Question[] = [];
  let ownItems: Question[] = [];

  const emitMerged = () => {
    const map = new Map<string, Question>();
    for (const q of ownItems) map.set(q.id, q);
    for (const q of publicItems) {
      if (!map.has(q.id)) map.set(q.id, q);
    }
    onData(Array.from(map.values()));
  };

  const unsubPublic = onSnapshot(
    query(collection(db, path), where('visibility', '==', 'publik')),
    (snap) => {
      publicItems = snap.docs.map((d) => ({
        ...(d.data() as Question),
        isCloud: true,
      }));
      emitMerged();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );

  let unsubOwn = () => {};
  if (uid) {
    unsubOwn = onSnapshot(
      query(collection(db, path), where('authorUid', '==', uid)),
      (snap) => {
        ownItems = snap.docs.map((d) => ({
          ...(d.data() as Question),
          isCloud: true,
        }));
        emitMerged();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, path)
    );
  }

  return () => {
    unsubPublic();
    unsubOwn();
  };
}

export async function createTeacherQuestion(input: {
  authorUid: string;
  authorName: string;
  schoolId?: string;
  schoolName?: string;
  subjectId: Question['subjectId'];
  subTopic?: string;
  level: Question['level'];
  difficulty: Question['difficulty'];
  type: Question['type'];
  topic: string;
  prompt: string;
  options?: string[];
  correctAnswer: string;
  acceptedAnswers?: string[];
  explanation: string;
  visibility: 'publik' | 'privat';
}): Promise<string> {
  const id = makeSafeId('tq');
  const path = `teacherQuestions/${id}`;
  const payload: Record<string, unknown> = {
    id,
    authorUid: input.authorUid,
    authorName: trimLimit(input.authorName, 100),
    subjectId: trimLimit(input.subjectId, 40),
    level: input.level,
    difficulty: input.difficulty,
    type: input.type,
    topic: trimLimit(input.topic, 120),
    prompt: trimLimit(input.prompt, 1500),
    correctAnswer: trimLimit(input.correctAnswer, 300),
    explanation: trimLimit(input.explanation, 1500),
    visibility: input.visibility,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.schoolId?.trim()) payload.schoolId = trimLimit(input.schoolId, 128);
  if (input.schoolName?.trim()) payload.schoolName = trimLimit(input.schoolName, 150);
  if (input.subTopic?.trim()) payload.subTopic = trimLimit(input.subTopic, 80);
  if (input.options && input.options.length > 0) {
    payload.options = input.options.slice(0, 5).map((o) => trimLimit(o, 250));
  }
  if (input.acceptedAnswers && input.acceptedAnswers.length > 0) {
    payload.acceptedAnswers = input.acceptedAnswers.slice(0, 10).map((a) => trimLimit(a, 150));
  }

  try {
    await setDoc(doc(db, 'teacherQuestions', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTeacherQuestion(questionId: string): Promise<void> {
  const path = `teacherQuestions/${questionId}`;
  try {
    await deleteDoc(doc(db, 'teacherQuestions', questionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==================== EXAM PACKAGES ====================
export function subscribeExamPackages(
  uid: string | null,
  onData: (packages: ExamPackageRecord[]) => void
) {
  const path = 'examPackages';
  let publicItems: ExamPackageRecord[] = [];
  let ownItems: ExamPackageRecord[] = [];

  const emitMerged = () => {
    const map = new Map<string, ExamPackageRecord>();
    for (const p of ownItems) map.set(p.id, p);
    for (const p of publicItems) {
      if (!map.has(p.id)) map.set(p.id, p);
    }
    onData(Array.from(map.values()));
  };

  const unsubPublic = onSnapshot(
    query(collection(db, path), where('visibility', '==', 'publik')),
    (snap) => {
      publicItems = snap.docs.map((d) => d.data() as ExamPackageRecord);
      emitMerged();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );

  let unsubOwn = () => {};
  if (uid) {
    unsubOwn = onSnapshot(
      query(collection(db, path), where('authorUid', '==', uid)),
      (snap) => {
        ownItems = snap.docs.map((d) => d.data() as ExamPackageRecord);
        emitMerged();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, path)
    );
  }

  return () => {
    unsubPublic();
    unsubOwn();
  };
}

export async function createExamPackage(input: {
  authorUid: string;
  authorName: string;
  schoolId?: string;
  schoolName?: string;
  title: string;
  description?: string;
  subjectId: ExamPackageRecord['subjectId'];
  level: ExamPackageRecord['level'];
  accessCode: string;
  durationMinutes: number;
  questionIds: string[];
  visibility: 'publik' | 'privat';
}): Promise<string> {
  const id = makeSafeId('pkg');
  const path = `examPackages/${id}`;
  const cleanCode = input.accessCode
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 20);
  const clampedDuration = Math.max(5, Math.min(240, Math.round(input.durationMinutes)));

  const payload: Record<string, unknown> = {
    id,
    authorUid: input.authorUid,
    authorName: trimLimit(input.authorName, 100),
    title: trimLimit(input.title, 150),
    subjectId: trimLimit(input.subjectId, 40),
    level: input.level,
    accessCode: cleanCode,
    durationMinutes: clampedDuration,
    questionIds: input.questionIds.slice(0, 50),
    visibility: input.visibility,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.schoolId?.trim()) payload.schoolId = trimLimit(input.schoolId, 128);
  if (input.schoolName?.trim()) payload.schoolName = trimLimit(input.schoolName, 150);
  if (input.description?.trim()) payload.description = trimLimit(input.description, 500);

  try {
    await setDoc(doc(db, 'examPackages', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteExamPackage(packageId: string): Promise<void> {
  const path = `examPackages/${packageId}`;
  try {
    await deleteDoc(doc(db, 'examPackages', packageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==================== TEACHER NOTES & ANNOUNCEMENTS ====================
export function subscribeTeacherNotes(
  uid: string | null,
  onData: (notes: TeacherNoteRecord[]) => void
) {
  const path = 'teacherNotes';
  let publicItems: TeacherNoteRecord[] = [];
  let ownItems: TeacherNoteRecord[] = [];

  const emitMerged = () => {
    const map = new Map<string, TeacherNoteRecord>();
    for (const n of ownItems) map.set(n.id, n);
    for (const n of publicItems) {
      if (!map.has(n.id)) map.set(n.id, n);
    }
    onData(Array.from(map.values()));
  };

  const unsubPublic = onSnapshot(
    query(collection(db, path), where('visibility', '==', 'publik')),
    (snap) => {
      publicItems = snap.docs.map((d) => d.data() as TeacherNoteRecord);
      emitMerged();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );

  let unsubOwn = () => {};
  if (uid) {
    unsubOwn = onSnapshot(
      query(collection(db, path), where('authorUid', '==', uid)),
      (snap) => {
        ownItems = snap.docs.map((d) => d.data() as TeacherNoteRecord);
        emitMerged();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, path)
    );
  }

  return () => {
    unsubPublic();
    unsubOwn();
  };
}

export async function createTeacherNote(input: {
  authorUid: string;
  authorName: string;
  schoolId?: string;
  schoolName?: string;
  subjectId: TeacherNoteRecord['subjectId'];
  level: TeacherNoteRecord['level'];
  category: TeacherNoteRecord['category'];
  title: string;
  content: string;
  visibility: 'publik' | 'privat';
}): Promise<string> {
  const id = makeSafeId('note');
  const path = `teacherNotes/${id}`;
  const payload: Record<string, unknown> = {
    id,
    authorUid: input.authorUid,
    authorName: trimLimit(input.authorName, 100),
    subjectId: trimLimit(input.subjectId, 40),
    level: input.level,
    category: input.category,
    title: trimLimit(input.title, 150),
    content: trimLimit(input.content, 3000),
    visibility: input.visibility,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.schoolId?.trim()) payload.schoolId = trimLimit(input.schoolId, 128);
  if (input.schoolName?.trim()) payload.schoolName = trimLimit(input.schoolName, 150);

  try {
    await setDoc(doc(db, 'teacherNotes', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTeacherNote(noteId: string): Promise<void> {
  const path = `teacherNotes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'teacherNotes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
