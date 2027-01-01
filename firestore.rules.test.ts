import fs from 'fs';
import path from 'path';
import assert from 'assert';

/**
 * Security Rules Structural & Dirty-Dozen Adversarial Test Suite
 * Covers all 7 CMS collections (articles, pages, products, categories, websiteSettings, navigation, media) + admins + storage.rules.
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
  return typeof id === 'string' && id.length >= 1 && id.length <= 160 && /^[a-zA-Z0-9_\-]+$/.test(id);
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

function validateArticleWrite(
  auth: AuthContext | null,
  articleId: string,
  payload: Record<string, unknown>,
  serverNowIso: string
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!auth || !isBootstrappedAdmin(auth)) return 'PERMISSION_DENIED';
  if (!isValidId(articleId)) return 'PERMISSION_DENIED';
  if (payload.id !== articleId || !isValidSlug(payload.slug)) return 'PERMISSION_DENIED';
  if (typeof payload.title !== 'string' || payload.title.length < 2 || payload.title.length > 200) return 'PERMISSION_DENIED';
  if (typeof payload.contentHtml !== 'string' || payload.contentHtml.length > 250000) return 'PERMISSION_DENIED';
  const img = String(payload.featuredImage || '');
  if (img && !(img.startsWith('https://') || img.startsWith('/') || img.startsWith('data:image/'))) {
    return 'PERMISSION_DENIED';
  }
  const canon = String(payload.canonicalUrl || '');
  if (canon && !(canon.startsWith('https://') || canon.startsWith('/') || canon.startsWith('#'))) {
    return 'PERMISSION_DENIED';
  }
  if (payload.ownerUid !== auth.uid) return 'PERMISSION_DENIED';
  if (payload.createdAt !== serverNowIso || payload.updatedAt !== serverNowIso) return 'PERMISSION_DENIED';
  return 'ALLOW';
}

const SERVER_NOW = '2027-01-01T08:00:00Z';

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
  const rulesText = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
  const storageRulesText = fs.readFileSync(path.resolve(process.cwd(), 'storage.rules'), 'utf8');

  // Mandatory Pillars
  assert.ok(rulesText.includes("rules_version = '2';"), 'Rules must specify version 2');
  assert.ok(rulesText.includes('allow read, write: if false;'), 'Rules must include default-deny catch-all');
  assert.ok(rulesText.includes('email_verified == true'), 'Rules must verify email_verified');
  assert.ok(rulesText.includes('affectedKeys().hasOnly'), 'Update rules must strictly allowlist affectedKeys');
  assert.ok(!/allow\s+list:[^\n;]*(get|exists)\(/.test(rulesText), 'allow list must not execute get()/exists()');

  // Dirty Dozen Verification for Products
  const valid = buildValidProduct('prod_1');
  assert.strictEqual(validateProductWrite(VALID_OWNER, 'prod_1', valid, SERVER_NOW), 'ALLOW');
  assert.strictEqual(validateProductWrite(null, 'prod_1', valid, SERVER_NOW), 'PERMISSION_DENIED');
  assert.strictEqual(validateProductWrite(RANDOM_USER, 'prod_2', { ...valid, id: 'prod_2', ownerUid: RANDOM_USER.uid }, SERVER_NOW), 'PERMISSION_DENIED');
  assert.strictEqual(validateProductWrite(FAKE_UNVERIFIED_OWNER, 'prod_3', { ...valid, id: 'prod_3', ownerUid: FAKE_UNVERIFIED_OWNER.uid }, SERVER_NOW), 'PERMISSION_DENIED');
  assert.strictEqual(isBootstrappedAdmin(RANDOM_USER), false);
  assert.strictEqual(validateProductWrite(VALID_OWNER, 'prod_5', { ...valid, id: 'prod_5', ghostAdminBypass: true }, SERVER_NOW), 'PERMISSION_DENIED');
  assert.strictEqual(validateProductWrite(VALID_OWNER, 'prod_6', { ...valid, id: 'prod_6', regularPrice: 50, salePrice: 90 }, SERVER_NOW), 'PERMISSION_DENIED');
  assert.strictEqual(validateProductWrite(VALID_OWNER, 'prod_7', { ...valid, id: 'prod_7', affiliateUrl: 'javascript:alert(1)' }, SERVER_NOW), 'PERMISSION_DENIED');
  assert.ok(rulesText.includes('allow list: if resource.data.published == true || isBootstrappedAdmin();'));
  assert.strictEqual(validateProductWrite(VALID_OWNER, 'invalid id $$$', { ...valid, id: 'invalid id $$$' }, SERVER_NOW), 'PERMISSION_DENIED');
  assert.strictEqual(validateProductWrite(VALID_OWNER, 'prod_10', { ...valid, id: 'prod_10', colors: Array(25).fill('Blue') }, SERVER_NOW), 'PERMISSION_DENIED');
  assert.strictEqual(validateProductWrite(VALID_OWNER, 'prod_11', { ...valid, id: 'prod_11', createdAt: '2020-01-01T00:00:00Z' }, SERVER_NOW), 'PERMISSION_DENIED');
  assert.ok(rulesText.includes('existsAfter(/databases/$(database)/documents/products/$(productId))'));

  // Categories bounded public list check
  assert.ok(rulesText.includes('match /categories/{categoryId}'), 'Rules must secure /categories');
  assert.ok(rulesText.includes('isValidCategory(incoming(), categoryId)'), 'Categories must validate schema');
  assert.ok(
    rulesText.includes('allow list: if (request.query.limit != null && request.query.limit <= 100) || isBootstrappedAdmin();'),
    'Categories list rule must allow bounded public queries'
  );
  assert.ok(
    !rulesText.includes('allow list: if resource.data.slug is string && resource.data.name is string;'),
    'Categories list rule must not reject valid bounded queries'
  );

  // All new CMS collections present & hardened
  const requiredCollections = [
    'match /articles/{articleId}',
    'match /pages/{pageId}',
    'match /websiteSettings/{settingId}',
    'match /navigation/{itemId}',
    'match /media/{mediaId}',
  ];
  for (const col of requiredCollections) {
    assert.ok(rulesText.includes(col), `Missing rule block: ${col}`);
  }
  assert.ok(rulesText.includes('isValidArticle(incoming(), articleId)'));
  assert.ok(rulesText.includes('isValidPage(incoming(), pageId)'));
  assert.ok(rulesText.includes('isValidWebsiteSetting(incoming(), settingId)'));
  assert.ok(rulesText.includes('isValidNavigation(incoming(), itemId)'));
  assert.ok(rulesText.includes('isValidMedia(incoming(), mediaId)'));
  assert.ok(rulesText.includes('allow list: if resource.data.visible == true || isBootstrappedAdmin();'));

  // CMS Article adversarial checks
  const validArticle = {
    id: 'art_1',
    slug: 'linen-guide-2027',
    title: 'Linen Guide 2027',
    contentHtml: '<h2>Overview</h2><p>Pure flax linen guide.</p>',
    featuredImage: 'https://firebasestorage.googleapis.com/v0/b/test/o/linen.jpg',
    canonicalUrl: 'https://elitefabrics.online/articles/linen-guide-2027',
    ownerUid: VALID_OWNER.uid,
    createdAt: SERVER_NOW,
    updatedAt: SERVER_NOW,
  };
  assert.strictEqual(validateArticleWrite(VALID_OWNER, 'art_1', validArticle, SERVER_NOW), 'ALLOW');
  assert.strictEqual(validateArticleWrite(null, 'art_1', validArticle, SERVER_NOW), 'PERMISSION_DENIED');
  assert.strictEqual(validateArticleWrite(RANDOM_USER, 'art_1', validArticle, SERVER_NOW), 'PERMISSION_DENIED');
  assert.strictEqual(validateArticleWrite(FAKE_UNVERIFIED_OWNER, 'art_1', validArticle, SERVER_NOW), 'PERMISSION_DENIED');
  assert.strictEqual(validateArticleWrite(VALID_OWNER, 'art_1', { ...validArticle, featuredImage: 'javascript:alert(1)' }, SERVER_NOW), 'PERMISSION_DENIED');
  assert.strictEqual(validateArticleWrite(VALID_OWNER, 'art_1', { ...validArticle, canonicalUrl: 'javascript:alert(1)' }, SERVER_NOW), 'PERMISSION_DENIED');

  // Inline compressed Firestore image rule checks (limits + sourceTypes + bounded pagination)
  assert.ok(rulesText.includes('isValidImageString(data.featuredImage, 180000)'), 'Article featuredImage cap must be 180000');
  assert.ok(rulesText.includes('isValidImageString(data.authorAvatar, 120000)'), 'Article authorAvatar cap must be 120000');
  assert.ok(rulesText.includes('isValidImageString(data.heroImage, 180000)'), 'Page heroImage cap must be 180000');
  assert.ok(rulesText.includes('isValidImageString(data.logoUrl, 120000)'), 'Site logoUrl cap must be 120000');
  assert.ok(rulesText.includes('isValidImageString(data.heroImageUrl, 130000)'), 'Homepage heroImageUrl cap must be 130000');
  assert.ok(rulesText.includes('isValidImageString(data.summerImageUrl, 130000)'), 'Homepage summerImageUrl cap must be 130000');
  assert.ok(rulesText.includes('isValidImageString(data.winterImageUrl, 130000)'), 'Homepage winterImageUrl cap must be 130000');
  assert.ok(rulesText.includes('isValidImageString(data.fabricsImageUrl, 130000)'), 'Homepage fabricsImageUrl cap must be 130000');
  assert.ok(rulesText.includes('isValidImageString(data.guidesImageUrl, 130000)'), 'Homepage guidesImageUrl cap must be 130000');
  assert.ok(rulesText.includes('isValidImageString(data.url, 340000)'), 'Media url cap must be 340000');
  assert.ok(rulesText.includes("data.sourceType in ['inline', 'storage', 'url']"), 'Media must allow inline, storage, and url sourceTypes');
  assert.ok(rulesText.includes('allow list: if (request.query.limit != null && request.query.limit <= 50) || isBootstrappedAdmin();'), 'Media list must stay bounded <= 50');

  // Behavioral media write check
  const validateMediaWrite = (auth: AuthContext | null, url: string, sourceType: string) => {
    if (!auth || !isBootstrappedAdmin(auth)) return 'PERMISSION_DENIED';
    if (!['inline', 'storage', 'url'].includes(sourceType)) return 'PERMISSION_DENIED';
    if (!url || url.length > 340000) return 'PERMISSION_DENIED';
    const valid =
      url.startsWith('https://') ||
      (url.startsWith('/') && !url.startsWith('//')) ||
      /^data:image\/(jpeg|jpg|png|webp|avif);base64,.+/.test(url);
    return valid ? 'ALLOW' : 'PERMISSION_DENIED';
  };
  const sampleDataUri = 'data:image/webp;base64,' + 'A'.repeat(200);
  assert.strictEqual(validateMediaWrite(VALID_OWNER, sampleDataUri, 'inline'), 'ALLOW');
  assert.strictEqual(validateMediaWrite(VALID_OWNER, 'https://cdn.example.com/photo.jpg', 'url'), 'ALLOW');
  assert.strictEqual(validateMediaWrite(VALID_OWNER, 'https://firebasestorage.googleapis.com/v0/b/x/o/y.jpg', 'storage'), 'ALLOW');
  assert.strictEqual(validateMediaWrite(null, sampleDataUri, 'inline'), 'PERMISSION_DENIED');
  assert.strictEqual(validateMediaWrite(RANDOM_USER, sampleDataUri, 'inline'), 'PERMISSION_DENIED');
  assert.strictEqual(validateMediaWrite(FAKE_UNVERIFIED_OWNER, sampleDataUri, 'inline'), 'PERMISSION_DENIED');
  assert.strictEqual(validateMediaWrite(VALID_OWNER, 'data:image/svg+xml;base64,PHN2Zz4=', 'inline'), 'PERMISSION_DENIED');
  assert.strictEqual(validateMediaWrite(VALID_OWNER, 'data:image/webp;base64,' + 'A'.repeat(350000), 'inline'), 'PERMISSION_DENIED');
  assert.strictEqual(validateMediaWrite(VALID_OWNER, 'javascript:alert(1)', 'url'), 'PERMISSION_DENIED');

  // Firebase Storage Rules checks (kept for legacy compatibility)
  assert.ok(storageRulesText.includes("rules_version = '2';"), 'Storage rules must specify version 2');
  assert.ok(storageRulesText.includes('email_verified == true'), 'Storage rules must verify admin email');
  assert.ok(storageRulesText.includes('5 * 1024 * 1024'), 'Storage rules must enforce 5MB upload limit');
  assert.ok(storageRulesText.includes("allow read, write: if false;"), 'Storage rules must include default-deny');

  console.log('All Firestore CMS (7 collections + admins + inline compressed media) security checks passed.');
}

runSuite();
