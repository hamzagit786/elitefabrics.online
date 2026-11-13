# Elite Fabrics — Pre-Transformation Backup Manifest

- **Created:** 2026-11-11
- **Archive:** `.backup/elitefabrics-pre-transform-backup.tar.gz`
- **SHA-256:** `792e90efaa1cf9a0219952d360d8d205ac1e3aaaeaef80da612cb0ef7e7e01ba`
- **Files Packaged:** 135 entries (`src/`, `public/`, `scripts/`, `index.html`, `metadata.json`, `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `.github/`, `CNAME`, `.nojekyll`, `.env.example`)
- **Textile Knowledge Volume Preserved:** 17,397 lines across `src/data/*.ts` and `src/data/articles/*.ts` (69+ articles, 38+ fabric profiles, 20 comparisons, 12 interactive textile calculators, 100+ glossary entries, timeline, industry profiles, and policies)

## Data Protection & Restoration Guarantee

1. None of the existing `src/data/` modules, `src/components/ArticleView.tsx`, `src/components/FabricDetailView.tsx`, `src/components/ComparisonView.tsx`, `src/components/tools/*`, or public domain/ad files (`public/CNAME`, `public/ads.txt`, `public/robots.txt`, `public/404.html`, GA4 `G-T310HYWBRP`, AdSense `ca-pub-1899967479755073`) are removed during transformation.
2. The complete original informational homepage showcase (`HomeView`) is preserved verbatim and routed cleanly under `/fabric-guides` while `/` becomes the new **Fashion, Fabrics & Outfits** storefront.
3. Restore command (if ever needed):
   ```bash
   tar -xzf .backup/elitefabrics-pre-transform-backup.tar.gz
   ```
