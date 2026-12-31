# Little Ayah TV — standalone web app

Version 1.7.0; export revision afd2e78826cb357c.

## Letter audio

Open Help me read with Blue or 4. Select a tile and press OK to hear it. Press 7 for the sound, 8 for the name and 9 to hear the name, mark and sound together. Use 5 for the completed word and 6 to toggle automatic reading. Short vowels are heard alone with their consonant. Sukūn and shadda use a preceding sound, and a long vowel extends the syllable. The speaker button shows the example being played.

When hosting a copy, keep `phonics-190.js`, `sounds-190/` and `words-190/` next to the `270/` folder. Connect to the internet to load recordings.

## Languages

The cards and reading guide open in Arabic on a first visit. Choose **English** or **العربية** in the header to switch the interface. The browser remembers the choice independently of reading stars. Revealing the picture shows the English and French meanings together. Hiding the Arabic word also hides both meanings until the answer is revealed.

The translations are in `languages.js`, keyed by the unique English meanings in the bundled card data. The app tests check that every card has a French label and Arabic reading notes.

## What this package is

This ZIP contains the complete TV web app: all 270 cards, their pictures, coloured Arabic outlines, letter-building data, fonts, remote controls and a bundled reading guide. The app code has no account system, authentication redirect, API key or dependency on a ChatGPT website.

It is a **web-app distribution**, not an Android APK or a VIDAA native/USB installer. Copying this ZIP to a USB stick does not install an app on a Hisense TV. A browser manifest is included for browsers that support installation; it is not a VIDAA installer manifest.

## Launch on the TV

1. Extract all the files together. Serve the contents of this folder from an ordinary static HTTPS web host that permits the intended TV to access it without sign-in, or from a computer/web server on your home network. Hosting access is a separate choice from the app code. A home server must stay running while the TV loads the app.
2. On your Hisense 55U6KQTUK, open Home → More Apps → Browser (or Browser in the main app row). Visit the address where these files are being served.
3. Use the coloured remote buttons or number keys 1–4 as shown on screen. Arrows move the gold highlight, OK selects, and Back returns from a learning screen.
4. Save the address to Bookmarks. If your firmware offers it, choose the browser option to add the website to Shortcuts on the Home screen.

VIDAA's older developer guide documents a developer installation form at hisense://debug. This is a model- and firmware-dependent testing method; if that form exists on your TV, it asks for the served app URL. It still needs the web app's hosting address. Current VIDAA DevKit keys are reserved for approved partners. Do not treat this ZIP as a replacement for developer approval or a key. VIDAA App Store distribution follows VIDAA's onboarding and evaluation process.

The app and the TV firmware's installation method still need testing on the physical television. This package has not been installed on the user's TV from this workspace.

## Coloured remote controls

The public 270-card app is at https://kelhaloui.github.io/ayah/270/.

| Screen | Red / 1 | Green / 2 | Yellow / 3 | Blue / 4 |
| --- | --- | --- | --- | --- |
| Word card | Previous word | Next word | Show/hide picture | Help me read |
| Letter builder | Back to card | Add a letter | Watch/pause | Restart |
| My words | Back to card | Choose highlighted | Previous page | Next page |
| Grown-ups | Back | Letter colours | Sound hints | Reading guide |
| Reading guide | Back to cards | Choose highlighted | Page up | Page down |

Cards and collection pages wrap from the end to the start and back. Each new card still starts with its word visible and picture hidden. When the word is hidden, yellow restores it before toggling the picture. Help me read is available while the word is visible. The app uses one action per press, so holding a colour key does not skip several words or toggle a picture repeatedly.

The app recognises standard colour key codes 403–406, colour key names, and numbers 1–4. TV firmware may keep some buttons for its own menus; use the number fallback or arrows and OK if a colour press does not reach the app. Physical remote behaviour still needs checking on the television.

## Checking physical colour buttons

Version 1.6.1 adds **Grown-ups → Check remote buttons** on the flashcard page. Press the physical red, green, yellow and blue buttons; their indicators confirm recognised colour signals. Number shortcuts are identified separately. The panel shows the latest keyboard event types and codes so an unrecognised remote can be diagnosed without guessing a mapping. The test runs only while this screen is open, keeps no saved log and sends nothing online.

The colour-code handler matches the previous 70-card edition. This diagnostic release does not claim that the reported physical-button issue has been resolved: the next step is to inspect the signals actually delivered by the television.

## Local preview

For a computer with Python 3, run this inside the extracted folder:

    python -m http.server 8080 --bind 127.0.0.1

Then visit http://127.0.0.1:8080/ on that computer. This command intentionally binds to the computer only. A home-network installation requires an explicitly configured LAN web server/address and any applicable firewall permission; the ZIP does not alter firewall or router settings.

Opening index.html directly as a file may run in desktop browsers, but file URLs are not a verified VIDAA installation route and do not support this optional service-worker cache.

## Saved progress and offline use

The word starts visible and its picture hidden. Reading stars/preferences are stored locally under little-ayah-v1. They do not sync between devices or hosts. Moving the app to a new address can create a fresh browser storage area; this export does not import private reading history.

On browsers that support service workers and allow storage, a successful online visit can cache the bundled app for later offline use. Older TV browsers and ordinary LAN HTTP addresses may not support that feature. Treat TV offline use as unverified until checked on the device. Reference links and optional device voices may need Internet access. The app remains usable online when service workers are unavailable.

## Content and license notes

The collection has 265 illustrated Qur'anic vocabulary cards and 5 personal names. Nouns, verbs, adjectives, number words and short words use vowelled teaching forms, not literal verse quotations. The bundled reading guide preserves the source notes, the نَهْرٌ / nahrun correction and the five name cards. Name illustrations are invented characters. Noto Sans and Noto Naskh Arabic use the SIL Open Font License in fonts/OFL-Noto.txt.

## Official platform references

- VIDAA Browser: https://vidaasupport.freshdesk.com/support/solutions/articles/80001230425-how-to-access-browser
- VIDAA U6 system manual (browser and Home shortcuts, printed page 36): https://partners.gorenje.com/fts/GetDigitDoc.aspx?docName=55a56fevs+e-manual_en.pdf&jezik=en&sifra=20009530&tipVsebine=1
- Legacy web-app development guide (June 2020): https://www.vidaa.com/wp-content/uploads/2020/12/WebApp_Development_Guide_for_VIDAA.pdf
- Current developer-key requirements: https://vidaasupport.freshdesk.com/support/solutions/articles/80001216027-securecode-requests
- Current app-provider onboarding: https://vidaasupport.freshdesk.com/support/solutions/articles/80001216175-new-app-partner-onboarding

This directory began as an export from the Little Ayah source. The GitHub 270-card edition now keeps its editable TV runtime here, with regression tests in `../tests/`. After changing the runtime, run `node --test tests/*.test.mjs` and `node scripts/refresh-270-release.mjs` from the repository root to update the offline cache revision, build information and checksums. The separate 70-card root edition has its own build process.
