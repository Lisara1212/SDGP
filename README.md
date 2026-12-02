# AuraBlend front end (2026 redesign)

Open it through a web server (for example the VS Code "Live Server" extension, or Vercel). Camera access and the 3D viewer need http(s), not file://.

## What is where
- **Styles:** one file, `aura.css`. Light theme by default; the dark theme ("velvet") follows the device setting until someone presses the sun/moon button (`theme.js`).
- **Fonts:** Cormorant Garamond (headings) and Manrope (text), stored in `fonts/`. No request goes to Google Fonts.
- **Photos:** `images/` holds photos from Unsplash (free Unsplash License), resized to WebP. Each one shows a photographer credit on the page.
- **3D lipstick:** `lipstick3d.js` is Three.js plus the AuraBlend lipstick model in one file. It turns on for any element with `data-lip3d` (home hero, studio, machine, 404). Drag or use the arrow keys to turn it. If a browser has no WebGL, a flat drawing shows instead. Change its colour with `el.dispatchEvent(new CustomEvent('lip:set', { detail: { hex: '#A72E40', finish: 'gloss', extend: 1 } }))`.
- **Scroll animations:** `motion.js` (headings rise word by word, photos open like a curtain, the step line draws itself, numbers count up, light parallax on photos, and a progress bar at the top). It is skipped for people whose device asks for reduced motion.
- **Shared interface:** `ui.js` (mobile menu, back-to-top, toast with Undo, copy helper). Page logic stays in `app.js`; sign in and sign up logic moved into `login.js` and `signup.js`.
- **Old addresses:** `home.html`, `studio.html`, `myshades.html` and `signin.html` now forward to `index.html`, `create.html`, `saved.html` and `login.html`.
- Team photos: put JPGs in `team/` named lisara-aponsu.jpg, kawmini-dissanayaka.jpg, dhananjaya-adeepa.jpg, kabilan-jeyakrishnan.jpg, mineli-kahanda.jpg. Until then the About page shows initials.
- `404.html`, `sitemap.xml`, `robots.txt`, `site.webmanifest` and Open Graph tags are included (domain https://www.aurablend.lk).
- Saved shades, cartridge levels and jobs live in localStorage for now. Search `BACKEND:` in app.js for the Spring Boot / MQTT hooks.

## Features
- Studio: scan (camera, upload or drag a photo), signature quick picks, Surprise me, finish selector, live lips plus 3D lipstick, copy colour code, share a link to the shade, save (duplicates are caught).
- My Shades: search, sort (newest, oldest, name, lightest, deepest), rename, share, delete with Undo, export and import a JSON file.
- Shade ideas: three-question shade finder (undertone, occasion, how bold) plus ideas by occasion.
- Machine: 3D lipstick twists up when the bullet is moulded, progress for screen readers, "Again" on recent jobs, Refill from the warning.
- Home: hero with the 3D lipstick and signature shades, early-list form (`#waitlist`, uses `waitlist.js`) and contact block (`#contact`).
- Sign in returns you to the page you came from (`login.html?next=saved.html`).

## Accounts (demo, in this browser)
- `auth.js` is shared by all pages: logged-in people see their first name + avatar (menu: profile, collection, log out) instead of "Get the machine".
- Each account has its own saved shades, machine jobs and cartridge levels. `profile.html` shows their details, lets them edit their name, request the machine, download their data and delete their account.
- Passwords are stored as salted PBKDF2 hashes. Photos are never stored.
- This is a front-end demo: data lives in the visitor's own browser. For real accounts, build the Spring Boot + MySQL back end (bcrypt/Argon2 passwords, HTTPS, httpOnly-cookie sessions, one row per user) and replace the functions marked `BACKEND:` in auth.js.

## Continue with Google (social.js)
The Microsoft button was removed from the sign-in and sign-up pages. The Microsoft code in `social.js` is unused; add the button back to `tools/build.py` if you ever need it.

Both buttons are on `login.html` and `signup.html`. They stay "not switched on" until you paste the IDs at the top of `social.js`.
- **Google:** console.cloud.google.com → create a project → APIs & Services → OAuth consent screen (External) → Credentials → Create OAuth client ID → *Web application*. Under *Authorized JavaScript origins* add `https://www.aurablend.lk` (and `http://localhost:5500` for testing). Paste the client ID into `googleClientId`.
- **Microsoft:** entra.microsoft.com → App registrations → New registration → account type *Any Entra directory + personal Microsoft accounts* → Redirect URI (platform *Single-page application*): `https://www.aurablend.lk/login.html` and `https://www.aurablend.lk/signup.html`. Paste the Application (client) ID into `microsoftClientId`.
- Demo mode creates a local account from the provider's name + email. For production, verify the token in Spring Boot (BACKEND: notes in social.js).

## Waitlist (real storage)
1. Create a Firebase project, enable Cloud Firestore, copy `projectId` and the web `apiKey` into `site-config.js`.
2. Publish these Firestore rules (anyone can add one entry, nobody can read or change the list from the website):
```
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /waitlist/{id} {
      allow create: if request.resource.data.keys().hasOnly(['email','name','consent','consentText','createdAt','source'])
                    && request.resource.data.consent == true
                    && request.resource.data.email is string && request.resource.data.email.size() < 255;
      allow read, update, delete: if false;
    }
  }
}
```
3. Set `contactEmail` (and the social links) in `site-config.js`. Read the entries in the Firebase console.
