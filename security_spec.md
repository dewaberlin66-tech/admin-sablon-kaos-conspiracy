# Security Specification — Admin Sablon Kaos Conspiracy

## 1. Data Invariants
1. **Strict Admin Allowlist & Verified Email**: Only the 3 explicitly authorized admin emails (`ayuariindahyani95@gmail.com`, `dewaberlin66@gmail.com`, `iberlin01@guru.smp.belajar.id`) with `email_verified == true` (or verified `/admins/{uid}` bootstrap record) may perform admin writes or read PII collections (`orders`, `customers`, `storeSettings`).
2. **PII Isolation**: Customer phone numbers, emails, and street addresses in `/orders/{orderId}` and `/customers/{customerId}` are readable ONLY by verified Admins or the specific document `ownerUid`. Public/unauthenticated listing of PII is unconditionally denied.
3. **Strict Document IDs & Size Bounds**: Every document ID must match `^[a-zA-Z0-9_-]{1,128}$`. Every string and list field enforces explicit `.size()` boundaries to prevent payload exhaustion.
4. **Immutable Ownership & Server Timestamps**: `ownerUid` and `createdAt` cannot be modified after creation (`createdAt == request.time` on create; `updatedAt == request.time` on create & update).
5. **Anti-Update-Gap & Terminal State Guard**: Every `update` begins with `isValid[Entity](incoming())`, uses `incoming().diff(existing()).affectedKeys().hasOnly(...)`, and locks terminal order states (`Selesai`, `Dibatalkan`) unless explicitly overridden by an authorized Admin (`isAdmin()`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unverified Admin Email Spoof**: Write `/products/prod-1` with `email = "dewaberlin66@gmail.com"` and `email_verified = false`.
2. **Unauthorized User Privilege Escalation**: Non-admin user attempts to create `/admins/attackerUid` with `role: "admin"`.
3. **PII Blanket Read on Customers**: Signed-in non-admin user runs `list` on `/customers` without `ownerUid == request.auth.uid`.
4. **PII Cross-Tenant Get on Orders**: Signed-in non-admin user reads `/orders/ORD-1001` belonging to another `ownerUid`.
5. **Shadow / Ghost Field Injection on Product**: Admin creates `/products/prod-2` including an undocumented ghost key `secretDiscount: true`.
6. **ID Poisoning Attack**: Admin attempts to create `/products/invalid id with spaces & 200 chars...`.
7. **Timestamp Forgery**: Create `/orders/ORD-1002` with client-forged `createdAt` timestamp instead of `request.time`.
8. **Immutable Field Tampering**: Update `/orders/ORD-1001` changing `ownerUid` or `createdAt`.
9. **Array Element Type / Size Abuse**: Create `/products/prod-3` with `images` array containing 25 entries or a non-string object at index `0`.
10. **Oversized String Exhaustion**: Create `/products/prod-4` with a `description` string exceeding 4,000 characters.
11. **Non-Admin Update-Gap on Order Status**: Non-admin tries to update `status` to `"Selesai"` or bypass terminal lock.
12. **Unpublished Catalog Leak**: Unauthenticated user queries `/products` where `isPublished == false`.
