Build helpers (not needed to run the site).
- build.py: regenerates every page with the shared header, footer and icons. Run: python3 tools/build.py .
- lipstick3d.src.js: source of lipstick3d.js. Rebuild with:
  npm i three@0.170.0 esbuild && npx esbuild tools/lipstick3d.src.js --bundle --minify --format=esm --outfile=lipstick3d.js
