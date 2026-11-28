# PreMindQuiz Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **User Credit Bootstrapping**: Every newly signed-in verified Google user starts with `freeCredits == 3`, `paidCredits == 0`, and `totalGenerated == 0`. Users cannot grant themselves additional free or paid credits.
2. **Strict Credit Consumption**: A user may only decrement `freeCredits` by 1 (when `freeCredits > 0` and `paidCredits` stays constant) or decrement `paidCredits` by 1 (when `freeCredits == 0` and `paidCredits > 0`), while `totalGenerated` increments by 1.
3. **Pre-Paid Payment Integrity**: Users may create a `PaymentRequest` only with `status == 'pending'`, `userId == request.auth.uid`, and valid fixed pricing tiers (`mini_5500` -> `5500` MNT / `5` credits, `standard_9500` -> `9500` MNT / `12` credits, `pro_15000` -> `15000` MNT / `25` credits).
4. **Admin-Only Payment Approval & Terminal State Lock**: Only the verified admin (`amarjargalariungerel0716@gmail.com` with `email_verified == true`) can transition a `PaymentRequest` from `'pending'` to `'approved'` or `'rejected'`, and once terminal (`approved` or `rejected`), it cannot be mutated again.
5. **PII Isolation**: User emails and phone numbers are never publicly readable or listable; only the owner (`uid`) or verified admin may read them.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Self-Grant Free Credits on Create**: Creating `/users/u1` with `freeCredits: 999`.
2. **Self-Grant Paid Credits on Create**: Creating `/users/u1` with `paidCredits: 50`.
3. **Self-Increment Credits on Update**: Updating `/users/u1` from `freeCredits: 0` to `freeCredits: 3` or `paidCredits: 10`.
4. **Skip Credit Decrement**: Updating `/users/u1` to decrement `freeCredits` by 0 while changing `paidCredits`.
5. **Shadow Ghost Field on User**: Updating `/users/u1` with extra key `isAdmin: true`.
6. **Impersonate Another User**: Creating `/users/u2` while authenticated as `u1`.
7. **Blanket User List Scraping**: Calling `list` on `/users` as a regular user `u1`.
8. **Self-Approve Payment Request on Create**: Creating `/paymentRequests/pr1` with `status: 'approved'`.
9. **Self-Approve Payment Request on Update**: Updating own `/paymentRequests/pr1` from `'pending'` to `'approved'`.
10. **Tamper Pricing Tier**: Creating `/paymentRequests/pr2` with `planId: 'mini_5500'`, `amountMnt: 100`, `creditsToGrant: 9999`.
11. **Re-approve Terminal Payment Request**: Updating an already `'approved'` `/paymentRequests/pr1` again.
12. **Unverified Email Spoof**: Request with `email == 'amarjargalariungerel0716@gmail.com'` and `email_verified == false`.
