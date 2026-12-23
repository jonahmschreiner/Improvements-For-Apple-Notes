# Privacy Policy for Improvements for Apple Notes

Improvements for Apple Notes is an independent, free, open-source
Chrome extension developed by Jonah Schreiner. It is not affiliated
with or endorsed by Apple.

## Overview

The extension operates locally within the Apple Notes web application
on iCloud.com. Its purpose is to improve navigation, session restoration,
reading position, text selection, and cursor behavior.

The extension does not send your notes, note identifiers, browsing
history, saved positions, or text selections to the developer or
any third party.

No additional account is required.

## Information accessed

To provide its functionality, the extension accesses:

- Folder identifiers and selection state.
- Note identifiers and visible note list elements.
- Editor scroll positions and dimensions.
- Text selection positions, direction, and related editor metadata.
- Document length, to help prevent restoring selections at invalid positions.
- Editor rendering information for hiding the inactive cursor.
- Extension preferences.

The extension interacts with existing Apple Notes navigation controls
and editor functionality to restore your workspace.

It does not intentionally modify note content, read account credentials,
or store the contents of your notes or selected text.

Apple's own services continue to operate independently under Apple's
privacy policies.

## Information stored locally

The extension uses two forms of local storage.

### Chrome extension storage

Chrome extension storage holds your feature preferences and a random
reset marker used to coordinate clearing saved history.

These settings remain until removed or the extension is uninstalled.

### iCloud site storage

The extension uses localStorage on the iCloud application origin to
remember your workspace between sessions.

| Storage key | Contents |
| --- | --- |
| `appleNotesLastOpenedFolderId` | Identifier of the last selected folder |
| `ifanLastNoteId` | Identifier of the last selected note |
| `ifanNoteIdByFolder` | Folder identifiers and their last selected note identifiers |
| `ifanScrollById` | Note identifiers and vertical scroll positions |
| `ifanSelectionsV1` | Note identifiers, selection offsets, selection metadata, and document lengths for up to 100 notes |
| `ifanCursor` | Cursor visibility preference |
| `ifanReset` | Last applied history reset marker |

Note identifiers may contain Apple-generated record identifiers
and account-specific information.

Text selection restoration stores numerical positions and related
selection metadata. It does not store the selected text itself.

These records are stored locally in plaintext and may be accessible
to other scripts running on the same origin.

The extension does not independently synchronize these records
between devices.

## Data from previous versions

Versions before 1.2.0 used note titles to identify notes.

The following legacy storage entries may remain after upgrading:

| Storage key | Contents |
| --- | --- |
| `appleNotesLastOpenedNote` | Last selected note title |
| `appleNotesLastOpenedNoteByFolder` | Folder identifiers and previously selected note titles |
| `appleNotesScrollPositions` | Note titles and vertical scroll positions |

Version 1.2.0 uses note record identifiers instead of note titles
for restoration.

Legacy records can be removed using the extension's clear history
functionality.

## Data retention and deletion

Saved restoration data has no automatic expiration period.
Saved text selections are limited to the 100 most recently saved
entries.

Disabling a feature stops its functionality but may retain previously
saved records.

To remove saved folder selections, note selections, scroll positions,
text selections, and legacy restoration records:

1. Open Apple Notes on iCloud.com.
2. Open the extension's settings.
3. Click **Clear saved selections and positions**.
4. Confirm the reset.
5. Refresh Apple Notes to resume saving.

If Apple Notes is closed, the reset will be applied when a compatible
Apple Notes application frame next opens. Keep the extension installed
and site storage available until the reset has been applied.

Local site storage may persist after signing out of iCloud or
uninstalling the extension.

Clearing iCloud site data through Chrome also removes these local
site records and may affect your sign-in status.

Neither clearing extension history nor removing saved restoration
records deletes your Apple Notes.

The extension cannot reliably detect Apple account changes. Use
separate browser profiles for separate Apple accounts or clear
saved history before switching accounts.

## Temporary rendering data

The inactive cursor feature requests preserved WebGL drawing buffers
and briefly compares frames of the visible editor when the page or
window loses focus.

These frames may contain sensitive note content.

Up to 13 samples per scan are processed temporarily in memory.
Only a narrow background-colored mask remains while needed to hide
the blinking cursor.

No frames or screenshots are saved to persistent storage or
transmitted by the extension.

## Data sharing and analytics

The extension does not:

- Sell or share personal information.
- Transmit note contents or saved restoration data to the developer.
- Include analytics or tracking services.
- Display advertisements.
- Execute remotely hosted extension code.
- Make background payment requests.
- Use user information for advertising or profiling.

All information accessed by the extension is used solely to provide
its disclosed functionality.

## Optional donations

The optional donation link opens Stripe only when clicked.

The link includes a fixed source label identifying whether it was
opened from the extension settings or the GitHub README.

No note contents, note identifiers, Apple account information,
or saved restoration data are added to the link.

Stripe receives ordinary browser request information and handles
payment information under its own privacy policy.

See [Stripe's Privacy Policy](https://stripe.com/privacy).

## Source code and support

The extension's source code is publicly available for inspection.

- [Source code](https://github.com/jonahmschreiner/Improvements-For-Apple-Notes)
- [Report a problem or ask a privacy question](https://github.com/jonahmschreiner/Improvements-For-Apple-Notes/issues)

Please do not include private note content, account information,
or sensitive identifiers in public support requests.

## Changes to this policy

This policy may be updated to reflect changes in the extension's
functionality or data handling practices.

The latest version will remain available in the extension's
GitHub repository.