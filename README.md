# Improvements for Apple Notes

An independent Chrome extension by Jonah Schreiner for Apple Notes in a tab or installed web app. Free, with no ads or extra account. Not affiliated with or endorsed by Apple.

[**Install from the Chrome Web Store**](https://chromewebstore.google.com/detail/improvements-for-apple-no/eggdjfnpopfgclojnbaighhppkoghkhk) · [Open Apple Notes](https://www.icloud.com/notes/)

Already have Notes open? Refresh it after installing.

## What to expect

- Upon opening the web page or PWA, the folder and note from the previous session are re-opened
- Scroll positions of individual notes are restored upon opening them
- The previously-opened note in each folder is opened upon switching back to it
- Ctrl+Home and Ctrl+End jump to the start and end of the current note
- The blinking cursor is hidden upon the notes page / PWA losing focus

Apple’s private selectors, editor and WebGL rendering may change. Duplicate titles, reused rows, virtualized lists, renamed notes and slow loads can skip restoration. Titles shared across folders can share offsets. Multiple windows share history. Use one window for predictable results. Separate Chrome profiles for separate Apple accounts prevent history mixing. Clear history before switching accounts. See [privacy](PRIVACY.md).

## Build and verify

Use Python 3.10+ with Pillow 10+, Node 18+ and npm. From the project root:

```sh
python -m pip install "Pillow>=10"
npm ci
npx playwright-core install chromium
npm run build
npm test
```

## Support

[Report a problem](https://github.com/jonahmschreiner/Improvements-For-Apple-Notes/issues)

[Buy me a coffee ☕](https://buy.stripe.com/7sY00j7s7741aqPcGO33W00?client_reference_id=apple_notes_github)

