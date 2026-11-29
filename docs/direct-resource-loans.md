# Direct equipment and material loans

Borrowing is recorded in the existing LMS or laboratory resource dialog after the borrower has spoken with a Level 1 supervisor. The electronic request workspace no longer creates borrowing applications. Old records remain readable; request approval, interruption and report review keep their existing workflows.

1. Open **Status Change** for equipment, or **Material Change → Status Change** for materials, then choose **Borrow**.
2. Select the borrower, the Level 1 supervisor who confirmed the loan, quantity and expected return date. Record the purpose and confirmation.
3. The borrower draws or uploads their own signature and acknowledges the displayed handover details. Saving reserves the resource immediately.
4. At return, choose **Return** and the outstanding loan. Confirm its condition and obtain the original borrower's signature again. This returns the whole quantity of that loan and releases the resource.
5. Open the existing resource details **Activity Log** to read both receipts and authorized signature images.

The new permission is derived from enabled administrator, Level 1, resource manager or laboratory execution access. It does not grant equipment editing or stock adjustment rights. Existing header buttons and the material Status/Receive/Issue controls are preserved. The supervisor is recorded as having confirmed the loan in person; this is not a new online supervisor approval or a digital certificate signature.

The database checks resource revisions, resource availability, real schedule reservations and available material stock. Borrowing changes material availability, not total stock. A signed loan does not prevent an otherwise authorized user from receiving stock or issuing unreserved stock. Returns cannot increase availability beyond the total, or be recorded twice. Legacy untracked reservations retain their stock protections.

Migration 072 adds immutable handover receipts and private operation receipts, plus narrowly scoped workflow and stock guards. No old resources, members, permissions, reports or applications are rewritten. Signatures are not included in list snapshots or browser recovery storage; image access is authorized and loaded on demand. Each operation uses prepare/execute/result receipts so an uncertain response is queried rather than automatically resubmitted.

Verification includes synthetic SQL tests for authorization, scheduling, stock, concurrency and signatures; authenticated BFF tests; LMS/laboratory browser handovers; existing resource operation regression; and English controls. Native database acceptance creates synthetic resources inside rollback-only transactions. Release scripts also compare original table fingerprints and the existing public schema before committing the additive migration. Retain the previous deployment and source revision for application rollback. Preserve receipt tables if rolling back after real loans have been recorded.
