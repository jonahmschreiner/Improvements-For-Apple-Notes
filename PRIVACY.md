# Privacy for Improvements for Apple Notes

The extension works locally in the Apple Notes application frame. It reads folder selection and IDs, visible note titles, selection state and editor scroll measurements. It clicks existing navigation controls and adjusts the editor scroll. It does not edit notes, read account credentials, log content or transmit history. Apple’s own service continues to operate normally.

## Local records

Chrome extension storage holds switch choices and a random reset marker until removed or the extension is uninstalled. The iCloud origin’s localStorage holds plaintext data accessible to scripts on that origin, including the original userscripts.

|Key|Contents|
|-|-|
|appleNotesLastOpenedFolderId|Last selected folder ID|
|appleNotesLastOpenedNote|Last title|
|appleNotesLastOpenedNoteByFolder|JSON map of folder IDs to selected note titles|
|appleNotesScrollPositions|JSON pairs of titles and vertical offsets|
|ifanCursor|Early WebGL preference|
|ifanReset|Last applied reset marker|

These records have no automatic expiry set by the extension. They can outlast sign-out and uninstall. Switches stop their respective features and retain prior data. The extension cannot reliably identify account changes. Use separate profiles or clear records before changing accounts.

Click **Clear saved selections and positions** to remove folder and note selections, per-folder note memory and scroll positions when a matching frame is running or next opens. Keep the extension installed and site storage available until that happens. Refresh Notes to resume. Clearing iCloud site data in Chrome removes all records and may affect sign-in. Neither action deletes notes.

## Temporary pixels and external sites

The cursor feature requests preserved WebGL 1 drawing buffers and briefly compares frames of the visible editor when focus leaves. Those pixels can include sensitive text. Up to 13 samples per scan are processed in memory. Only a narrow background-colored mask remains while needed. No frames are saved or sent.

No analytics, advertising, remote code or background payment requests. The optional coffee link opens Stripe only when clicked. Its fixed source label identifies the click's location (the extension's settings or the GitHub readme). No note or account data is added. Stripe receives ordinary browser request information and handles any payment details under its own policies. Do not include private content in public support requests.

