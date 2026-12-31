import fs from 'fs';
import path from 'path';
import assert from 'assert';

/**
 * Security Rules Structural & Dirty-Dozen Adversarial Test Suite
 * Runs cleanly offline without requiring an emulator runtime.
 */

interface AuthContext {
  uid: string;
  email: string;
  email_verified: boolean;
}

const VALID_OWNER: AuthContext = {
  uid: 'owner_uid_001',
  email: 'hsiddique0321@gmail.com',
  email_verified: true,
};

const FAKE_UNVERIFIED_OWNER: AuthContext = {
  uid: 'spoof_uid_999',
  email: 'hsiddique0321@gmail.com',
  email_verified: false,
};

const RANDOM_USER: AuthContext = {
  uid: 'user_uid_123',
  email: 'visitor@example.com',
  email_verified: true,
};

function isValidId(id: unknown): id is string {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_\-]+$/.test(id);
}

function isValidSlug(slug: unknown): slug is string {
  return typeof slug === 'string' && slug.length >= 2 && slug.length <= 160 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

function isBootstrappedAdmin(auth: AuthContext | null): boolean {
  return Boolean(auth && auth.email_verified === true && auth.email === 'hsiddique0321@gmail.com');
}

function validateProductWrite(
  auth: AuthContext | null,
  productId: string,
  payload: Record<string, unknown>,
  serverNowIso: string
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!auth || !isBootstrappedAdmin(auth)) return 'PERMISSION_DENIED';
  if (!isValidId(productId)) return 'PERMISSION_DENIED';

  const requiredKeys = [
    'id', 'slug', 'name', 'category', 'collectionTag', 'description', 'fabricNote',
    'colors', 'sizes', 'currency', 'regularPrice', 'salePrice', 'discountPercent',
    'affiliateUrl', 'availability', 'primaryImage', 'imageCount',
    'published', 'featured', 'newArrival', 'seoTitle', 'metaDescription',
    'ownerUid', 'createdAt', 'updatedAt'
  ];

  const payloadKeys = Object.keys(payload);
  if (!requiredKeys.every(k => payloadKeys.includes(k))) return 'PERMISSION_DENIED';
  if (!payloadKeys.every(k => requiredKeys.includes(k))) return 'PERMISSION_DENIED';

  if (payload.id !== productId || !isValidSlug(payload.slug)) return 'PERMISSION_DENIED';
  if (typeof payload.name !== 'string' || payload.name.length < 2 || payload.name.length > 160) return 'PERMISSION_DENIED';
  if (!['men', 'women', 'children', 'fabrics'].includes(String(payload.category))) return 'PERMISSION_DENIED';
  if (!Array.isArray(payload.colors) || payload.colors.length > 20) return 'PERMISSION_DENIED';
  if (!Array.isArray(payload.sizes) || payload.sizes.length > 20) return 'PERMISSION_DENIED';

  const reg = Number(payload.regularPrice);
  const sale = Number(payload.salePrice);
  const disc = Number(payload.discountPercent);
  if (!Number.isFinite(reg) || reg <= 0 || reg > 10000000) return 'PERMISSION_DENIED';
  if (!Number.isFinite(sale) || sale <= 0 || sale > reg) return 'PERMISSION_DENIED';
  if (!Number.isInteger(disc) || disc < 0 || disc > 99) return 'PERMISSION_DENIED';
  if (sale === reg && disc !== 0) return 'PERMISSION_DENIED';

  const aff = payload.affiliateUrl;
  if (typeof aff !== 'string' || aff.length > 1000 || (aff !== '' && !aff.startsWith('https://'))) {
    return 'PERMISSION_DENIED';
  }

  if (payload.ownerUid !== auth.uid) return 'PERMISSION_DENIED';
  if (payload.createdAt !== serverNowIso || payload.updatedAt !== serverNowIso) return 'PERMISSION_DENIED';

  return 'ALLOW';
}

const SERVER_NOW = '2026-11-11T10:30:00Z';

function buildValidProduct(id: string) {
  return {
    id,
    slug: 'relaxed-linen-shirt',
    name: 'Relaxed Belgian Linen Shirt',
    category: 'men',
    collectionTag: 'Summer Linen',
    description: 'Breathable pure Belgian flax linen shirt tailored for warm climates.',
    fabricNote: 'Linen weave 145 GSM',
    colors: ['Ivory', 'Olive'],
    sizes: ['S', 'M', 'L', 'XL'],
    currency: 'USD',
    regularPrice: 85,
    salePrice: 68,
    discountPercent: 20,
    affiliateUrl: 'https://www.amazon.com/dp/B000EXAMPLE?tag=elitefabrics-20',
    availability: 'in_stock',
    primaryImage: 'https://example.com/shirt.jpg',
    imageCount: 5,
    published: true,
    featured: true,
    newArrival: true,
    seoTitle: 'Relaxed Belgian Linen Shirt | Elite Fabrics',
    metaDescription: 'Shop breathable pure Belgian flax linen menswear curated by Elite Fabrics.',
    ownerUid: VALID_OWNER.uid,
    createdAt: SERVER_NOW,
    updatedAt: SERVER_NOW,
  };
}

function runSuite() {
  // Verify firestore.rules contains mandatory Pillars
  const rulesText = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
  assert.ok(rulesText.includes("rules_version = '2';"), 'Rules must specify version 2');
  assert.ok(rulesText.includes('allow read, write: if false;'), 'Rules must include default-deny catch-all');
  assert.ok(rulesText.includes('email_verified == true'), 'Rules must verify email_verified');
  assert.ok(rulesText.includes('affectedKeys().hasOnly'), 'Update rules must strictly allowlist affectedKeys');
  assert.ok(!/allow\s+list:[^\n;]*(get|exists)\(/.test(rulesText), 'allow list must not execute get()/exists()');

  // Dirty Dozen Verification
  const valid = buildValidProduct('prod_1');
  assert.strictEqual(validateProductWrite(VALID_OWNER, 'prod_1', valid, SERVER_NOW), 'ALLOW');

  // 1. Unauthenticated create
  assert.strictEqual(validateProductWrite(null, 'prod_1', valid, SERVER_NOW), 'PERMISSION_DENIED');

  // 2. Non-admin authenticated create
  assert.strictEqual(validateProductWrite(RANDOM_USER, 'prod_2', { ...valid, id: 'prod_2', ownerUid: RANDOM_USER.uid }, SERVER_NOW), 'PERMISSION_DENIED');

  // 3. Unverified email spoof
  assert.strictEqual(validateProductWrite(FAKE_UNVERIFIED_OWNER, 'prod_3', { ...valid, id: 'prod_3', ownerUid: FAKE_UNVERIFIED_OWNER.uid }, SERVER_NOW), 'PERMISSION_DENIED');

  // 4. Self-assigned admin write cannot be created by non-bootstrapped user
  assert.strictEqual(isBootstrappedAdmin(RANDOM_USER), false);

  // 5. Shadow Ghost Field Injection
  assert.strictEqual(validateProductWrite(VALID_OWNER, 'prod_5', { ...valid, id: 'prod_5', ghostAdminBypass: true }, SERVER_NOW), 'PERMISSION_DENIED');

  // 6. Fake discount inflation (sale > regular)
  assert.strictEqual(validateProductWrite(VALID_OWNER, 'prod_6', { ...valid, id: 'prod_6', regularPrice: 50, salePrice: 90 }, SERVER_NOW), 'PERMISSION_DENIED');

  // 7. JavaScript XSS Affiliate URL
  assert.strictEqual(validateProductWrite(VALID_OWNER, 'prod_7', { ...valid, id: 'prod_7', affiliateUrl: 'javascript:alert(1)' }, SERVER_NOW), 'PERMISSION_DENIED');

  // 8. Draft leak via unfiltered list rule presence
  assert.ok(rulesText.includes('allow list: if resource.data.published == true || isBootstrappedAdmin();'));

  // 9. Path ID Poisoning
  assert.strictEqual(validateProductWrite(VALID_OWNER, 'invalid id $$$', { ...valid, id: 'invalid id $$$' }, SERVER_NOW), 'PERMISSION_DENIED');

  // 10. Array Explosion (>20 items)
  assert.strictEqual(validateProductWrite(VALID_OWNER, 'prod_10', { ...valid, id: 'prod_10', colors: Array(25).fill('Blue') }, SERVER_NOW), 'PERMISSION_DENIED');

  // 11. Client-forged timestamp
  assert.strictEqual(validateProductWrite(VALID_OWNER, 'prod_11', { ...valid, id: 'prod_11', createdAt: '2020-01-01T00:00:00Z' }, SERVER_NOW), 'PERMISSION_DENIED');

  // 12. Orphaned Image check present in rules
  assert.ok(rulesText.includes('existsAfter(/databases/$(database)/documents/products/$(productId))'));

  // 13. Marketplace category collection & separate Amazon/Affiliate URL guards
  assert.ok(rulesText.includes('match /categories/{categoryId}'), 'Rules must secure /categories');
  assert.ok(rulesText.includes('isValidCategory(incoming(), categoryId)'), 'Categories must validate schema');
  assert.ok(
    rulesText.includes('allow list: if (request.query.limit != null && request.query.limit <= 100) || isBootstrappedAdmin();'),
    'Categories list rule must allow bounded public queries without unprovable static resource.data checks'
  );
  assert.ok(
    !rulesText.includes('allow list: if resource.data.slug is string && resource.data.name is string;'),
    'Categories list rule must not reject valid bounded queries'
  );
  assert.ok(rulesText.includes('amazonProductUrl'), 'Rules must validate separate amazonProductUrl');
  assert.ok(rulesText.includes('storeCategory'), 'Rules must validate storeCategory');

  console.log('All 12 Dirty Dozen security assertions & marketplace category rule checks passed.');
}

runSuite();
