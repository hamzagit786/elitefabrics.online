# Elite Fabrics Storefront & Hybrid CMS Security Specification

## 1. Data Invariants
1. **Strict Admin-Only Writes:** Only verified administrators (`request.auth.token.email.lower() == 'hsiddique0321@gmail.com' && request.auth.token.email_verified == true` or `/admins/{uid}`) can create, update, publish, unpublish, or delete records in `products`, `categories`, `articles`, `pages`, `websiteSettings`, `navigation`, `media`, or Firebase Storage folders.
2. **Zero Draft / Hidden Leaks:** `allow list` on `/products`, `/products/{id}/images`, `/articles`, and `/pages` statically enforces `resource.data.published == true || isBootstrappedAdmin()`. `allow list` on `/navigation` enforces `resource.data.visible == true || isBootstrappedAdmin()`.
3. **Bounded Public Lists:** `/categories` (`<= 100`), `/websiteSettings` (`<= 20`), and `/media` (`<= 200`) enforce bounded `request.query.limit` checks (with verified admin bypass).
4. **Price & Discount Integrity:** `regularPrice > 0`, `salePrice > 0`, `salePrice <= regularPrice`, `0 <= discountPercent <= 99`.
5. **Safe URL & HTML Boundaries:** Affiliate/Amazon/Video URLs require `https://`. CMS article/page canonical links and navigation links block `javascript:` and `data:` protocols. All rendered rich text HTML passes through `sanitizeRichHtml()` to strip script/iframe/event-handler XSS payloads.
6. **Immutable Creator & Server Timestamps:** `createdAt` and `ownerUid` must match `request.time` and `request.auth.uid` on creation and remain immutable on update. `updatedAt` must always equal `request.time`.
7. **Firebase Storage Security (`storage.rules`):** Public `read` on `articles/`, `products/`, `banners/`, `branding/`, and `general/`; verified admin-only uploads restricted to image MIME types and `<= 5 MB`; default-deny catch-all.

## 2. Adversarial Coverage Matrix

| # | Target | Attack Vector | Rule Verdict |
|---|--------|---------------|--------------|
| 1–12 | `/products` & `/products/{id}/images` | Unauth write, non-admin write, unverified email spoof, ghost fields, fake discount, XSS affiliate URL, draft list leak, invalid ID, array explosion, forged timestamp, orphaned image | `PERMISSION_DENIED` |
| 13 | `/categories` | Unauth/non-admin write or unbounded public list | `PERMISSION_DENIED` |
| 14 | `/articles` | Unauth draft read/list, non-admin publish/edit, `javascript:` featuredImage or canonicalUrl | `PERMISSION_DENIED` |
| 15 | `/pages` | Unauth draft read/list, non-admin edit, invalid pageType or slug | `PERMISSION_DENIED` |
| 16 | `/websiteSettings` | Unauth write, arbitrary document ID outside `['general', 'homepage']`, ghost fields | `PERMISSION_DENIED` |
| 17 | `/navigation` | Unauth write, hidden link leak on public list, `javascript:` href | `PERMISSION_DENIED` |
| 18 | `/media` | Unauth write, invalid folder, >20MB sizeBytes, unbounded public list | `PERMISSION_DENIED` |
| 19 | `storage.rules` | Unauth upload/delete, non-image MIME upload, >5MB upload, path outside allowed folders | `PERMISSION_DENIED` |
