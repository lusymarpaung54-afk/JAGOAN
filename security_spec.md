# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **User Profile Privacy (PII Isolation)**: `users/{userId}` holds user email and personal profile fields; `get/create/update/delete` are strictly restricted to `request.auth.uid == userId`, and `list` is denied.
2. **School Ownership & Directory Integrity**: `schools/{schoolId}` documents require `ownerUid == request.auth.uid` on creation and cannot transfer `ownerUid` or `createdAt` on update. Public reads are bounded by `status == 'active'`.
3. **School Teacher Membership Master Gate**: `schools/{schoolId}/teachers/{teacherId}` requires `exists(/databases/.../schools/$(schoolId))` and `teacherId == request.auth.uid` on creation; updates are restricted to the teacher owner.
4. **Teacher Question & Exam Package Integrity**: `teacherQuestions/{questionId}`, `examPackages/{packageId}`, and `teacherNotes/{noteId}` enforce `authorUid == request.auth.uid`, strict key allowlists (`hasAll` + `hasOnly`), bounded strings/arrays, and server timestamps (`request.time`).
5. **No Shadow Fields or Unverified Writes**: All write operations require `request.auth.token.email_verified == true` and reject unknown properties.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated create on `/schools/sch-1` -> **PERMISSION_DENIED**
2. User A creating `/users/user-B` -> **PERMISSION_DENIED**
3. User A listing `/users` collection -> **PERMISSION_DENIED**
4. Create school with spoofed `ownerUid: "other-uid"` -> **PERMISSION_DENIED**
5. Update school with shadow field `isVerified: true` -> **PERMISSION_DENIED**
6. Create school with oversized 2KB `id` string -> **PERMISSION_DENIED**
7. Create teacher card under non-existent school `/schools/fake-school/teachers/uid` -> **PERMISSION_DENIED**
8. Update teacher question mutating immutable `authorUid` or `createdAt` -> **PERMISSION_DENIED**
9. Create teacher question with client-forged `createdAt` timestamp instead of `request.time` -> **PERMISSION_DENIED**
10. Create exam package with `questionIds` list exceeding 50 items or invalid `durationMinutes: 9999` -> **PERMISSION_DENIED**
11. Unverified email (`email_verified: false`) attempting write on `/teacherNotes/note-1` -> **PERMISSION_DENIED**
12. User B deleting User A's `/examPackages/pkg-1` -> **PERMISSION_DENIED**
