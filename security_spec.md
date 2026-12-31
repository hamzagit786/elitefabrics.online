# Elite Fabrics Storefront Security Specification

## 1. Data Invariants
1. **Strict Storefront Separation:** Only verified administrators (`request.auth.token.email == 'hsiddique0321@gmail.com' && request.auth.token.email_verified == true` or `/admins/{uid}`) can create, update, delete, publish, or view unpublished draft products.
2. **No Draft Leaks on Public Queries:** `allow list` on `/products` and `/products/{productId}/images` statically enforces `resource.data.published == true || isBootstrappedAdmin()`, eliminating client-side filter reliance and preventing O(n) `get()` charges.
3. **Price & Discount Mathematical Integrity:** `regularPrice > 0`, `salePrice > 0`, `salePrice <= regularPrice`, and `0 <= discountPercent <= 99` must hold on every write; if `salePrice == regularPrice`, `discountPercent` must equal `0`. Fake markups (`salePrice > regularPrice`) are rejected at the rule level.
4. **Affiliate Link Safety:** `affiliateUrl` may only be `""` (unavailable) or an `https://` URL up to 1000 characters (`javascript:`, `data:`, `http:` are rejected).
5. **Immutable Creator & Temporal Integrity:** `createdAt` and `ownerUid` must equal `request.time` and `request.auth.uid` on creation and remain immutable on update. `updatedAt` must always equal `request.time`.
6. **Master Gate & Relational Sync:** Subcollection `/products/{productId}/images/{imageId}` requires the parent `/products/{productId}` document to exist (or be created atomically in the same batch via `existsAfter`), validates `incoming().productId == productId`, and bounds arrays/strings to prevent denial-of-wallet payload poisoning.
7. **Marketplace Categories & Optional URLs:** `/categories/{categoryId}` allows public `get` and bounded public `list` (`request.query.limit != null && request.query.limit <= 100 || isBootstrappedAdmin()`) of non-sensitive storefront category labels and restricts `create`/`update`/`delete` strictly to verified admins (`isAdmin()`). Optional product fields (`storeCategory`, `amazonProductUrl`, `videoUrl`, `priceVerifiedDate`) enforce slug/HTTPS/length validation; no client-side secrets or unauthorized scraping are permitted.

## 2. Adversarial "Dirty Dozen" Payloads

| # | Attack Category | Payload / Action Description | Expected Rule Verdict |
|---|----------------|------------------------------|-----------------------|
| 1 | Unauthenticated Product Create | Anonymous user attempts `create` on `/products/prod_1` | `PERMISSION_DENIED` |
| 2 | Non-Admin Authenticated Create | Signed-in user `attacker@gmail.com` attempts `create` on `/products/prod_2` | `PERMISSION_DENIED` |
| 3 | Unverified Email Spoof | User token claims `email: "hsiddique0321@gmail.com"` with `email_verified: false` | `PERMISSION_DENIED` |
| 4 | Self-Assigned Admin Escalation | Non-owner user tries to write `/admins/{attackerUid}` with `role: "owner"` | `PERMISSION_DENIED` |
| 5 | Shadow Ghost Field Injection | Admin or actor writes `/products/prod_3` containing extra undocumented key `isSponsoredFake: true` | `PERMISSION_DENIED` |
| 6 | Fake Discount Inflation | Write `/products/prod_4` with `regularPrice: 50`, `salePrice: 90`, `discountPercent: 45` | `PERMISSION_DENIED` |
| 7 | Javascript XSS Affiliate URL | Write `/products/prod_5` with `affiliateUrl: "javascript:alert(1)"` | `PERMISSION_DENIED` |
| 8 | Draft Leak via Unfiltered List | Public anonymous client queries `/products` without `where('published', '==', true)` | `PERMISSION_DENIED` |
| 9 | Path ID Poisoning | Write to `/products/invalid id with spaces and $$$` (>128 chars or invalid regex) | `PERMISSION_DENIED` |
| 10 | Array Explosion Poisoning | Write `/products/prod_6` with `colors` array containing 25 items (> max 20) | `PERMISSION_DENIED` |
| 11 | Client-Forged Timestamp | Write `/products/prod_7` with `createdAt: Timestamp.fromDate(new Date('2020-01-01'))` | `PERMISSION_DENIED` |
| 12 | Orphaned Image Write | Create `/products/missing_parent/images/img_1` when parent `/products/missing_parent` does not exist | `PERMISSION_DENIED` |
| 13 | Unauthorized Category Write | Anonymous or non-admin user attempts to create/update/delete `/categories/summer-outfits` | `PERMISSION_DENIED` |
| 14 | Unsafe Video/Amazon URL | Write `/products/prod_8` with `videoUrl: "javascript:alert(1)"` or `amazonProductUrl: "http://evil.test"` | `PERMISSION_DENIED` |

