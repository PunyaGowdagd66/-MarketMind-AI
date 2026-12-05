# MarketMind AI — Firestore Security Specification (Phase 0 TDD)

## 1. Core Data Invariants
1. **Strict Ownership**: Every document in `users`, `researchProjects`, `researchSources`, `agentResults`, `competitors`, `customerFeedback`, `marketTrends`, `researchReports`, and `alerts` belongs strictly to `request.auth.uid` (`userId == request.auth.uid`). No cross-user read, list, or write is permitted.
2. **Master Gate Relational Integrity**: Every child document (`researchSources`, `agentResults`, `competitors`, `customerFeedback`, `marketTrends`, `researchReports`, `alerts`) must reference an existing `researchProjects/{projectId}` document whose `userId` equals `request.auth.uid`.
3. **Email Verification**: Standard authenticated writes require `request.auth.token.email_verified == true`.
4. **Immutable Ownership & Timestamps**: `userId`, `projectId` (on child collections), and `createdAt` cannot be modified after creation. All `createdAt` and `updatedAt` timestamps must match `request.time`.
5. **Path Variable & Payload Size Hardening**: All document IDs match `^[a-zA-Z0-9_-]+$` and `size() <= 128`. All strings and arrays have bounded lengths. No unvalidated shadow keys are accepted (`keys().hasOnly(...)` + `affectedKeys().hasOnly(...)`).
6. **Terminal State Locking**: Once a `researchProjects` document reaches `status == 'completed'`, its `status` cannot be reverted or modified except via explicit retry or title update actions that preserve schema constraints; `agentResults` with `status == 'completed'` are locked against silent tampering unless retried via valid transition.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read**: `get(/researchProjects/proj_1)` with `auth == null`.
2. **Cross-User Project Read**: `get(/researchProjects/proj_userA)` signed in as `userB`.
3. **Cross-User Query Scraping**: `list(/researchProjects)` without `where('userId', '==', uid)` or querying `userA` projects as `userB`.
4. **Identity Spoofing on Create**: `create(/researchProjects/proj_x)` with `{ userId: 'victim_uid', ... }` while signed in as `attacker_uid`.
5. **Orphan Child Creation**: `create(/researchSources/src_1)` referencing `projectId: 'non_existent_project'` or a project owned by another user.
6. **Shadow Key Injection**: `create(/users/uid_1)` including extra field `isAdmin: true` or `role: 'superadmin'`.
7. **Update-Gap Shadow Field**: `update(/researchProjects/proj_1)` injecting `userId: 'other_uid'` or `createdAt: fakeTime`.
8. **ID Poisoning**: `create(/researchProjects/../../../etc/passwd)` or a 2KB document ID string.
9. **Denial-of-Wallet Oversized String**: `create(/researchProjects/proj_1)` with a 50KB `title` string.
10. **Unbounded Array Injection**: `create(/competitors/comp_1)` with a 50-element `features` array or non-string element `[123]`.
11. **Client Timestamp Forgery**: `create(/alerts/alert_1)` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
12. **Unverified Email Spoof**: `create(/researchProjects/proj_1)` with `auth.token.email_verified == false`.
