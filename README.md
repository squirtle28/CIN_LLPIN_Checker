# CIN & LLPIN Checker

A browser tool that checks the format of Indian Corporate Identity Numbers (CIN) and LLP Identification Numbers (LLPIN), and explains in plain words what each one encodes. It is built for CAs, lawyers and business owners.

This is a take-home assignment project. It is not an official FileSure or MCA service.

## Features

- Check one identifier or a list of up to 10,000 entries.
- Separate entries with new lines, commas or tabs.
- See company or LLP, listed or unlisted, state, year of incorporation and company type where the identifier encodes them.
- See exact errors, with character positions and highlighting.
- Summary counts for total, valid, warnings, invalid and duplicates.
- Search, filter by status or type, and show duplicates only.
- Results in pages of 100.
- CSV export of all entries matching the current filters.
- Responsive layout for phones and laptops.
- Input is processed in the browser. The app makes no network requests with it and does not store it.

## Supported inputs

| Type | Format | Example |
|---|---|---|
| CIN | 21 characters | `L17110MH1973PLC019786` |
| LLPIN | 3 letters and 4 digits, hyphen optional | `AAB-1234` or `aab1234` |

Lowercase and surrounding spaces are accepted. FCRN and FLLPIN are not supported.

## Technology

Plain HTML, CSS and vanilla JavaScript. No framework, backend, database, external API, package installation or build step.

## How validation works

A CIN is read as six fields:

| Positions | Field | Rule |
|---|---|---|
| 1 | Listing status | `L` (listed) or `U` (unlisted) |
| 2–6 | Industry code | 5 digits |
| 7–8 | State or registrar office | 2 letters |
| 9–12 | Year of incorporation | 4 digits, not in the future |
| 13–15 | Ownership code | 3 letters |
| 16–21 | Registration number | 6 digits |

Processing flow:

1. `ui.js` splits the text into entries and skips blank ones.
2. `validateIdentifier()` in `script.js` trims each entry and uppercases the letters a–z.
3. It decides whether the entry looks like a CIN, an LLPIN or neither.
4. It checks length and each character position, then decodes the fields.
5. `ui.js` marks duplicates (by normalised value) and displays the results.

Characters are never silently corrected. For example, a letter `O` in a digit position is reported, with a suggestion to check for zero. A pasted label such as `LLPIN:` is reported, not removed.

## Result meanings

| Result | Meaning |
|---|---|
| **Format OK** (valid) | The structure is correct. For a CIN, the state or office code and ownership code are recognised. |
| **Warning** | A CIN's structure is correct, but its state/office code or ownership code is not in this tool's list. |
| **Invalid** | Wrong length, wrong character, future year, pasted label or unrecognised type. |

No result means the identifier is registered with MCA.

## Assumptions and limitations

- **Format only.** The app does not verify live MCA registration, company status or name. A correctly formatted number may never have been issued.
- **Source confidence varies.**
  - The CIN layout and most ownership code meanings follow the MoSPI Annual Survey of Industries instruction manual.
  - State codes, registrar office codes and the LLPIN pattern rest on secondary sources.
  - `OPC` as One Person Company is based on observed usage, not an official definition.
  - Sources disagree on the meaning of some codes, such as `FLC`, `GAP` and `GAT`; the manual's meaning is used.
- **Registrar office codes** (such as `PN` or `UW`) are not shown as states.
- **LLPIN** does not encode a state or year of incorporation.
- **Industry codes** are checked as 5 digits only, not against the complete NIC database.
- **Registration numbers** are checked as 6 digits only.
- **Years** have no lower limit, so `0000` passes. The future-year check uses the device clock.
- **Type detection** for badly formed entries is a heuristic.
- A CIN may not reflect a company's current listing status or registered state.

## Run locally

1. Download this repository (**Code → Download ZIP**) and unzip it.
2. Open `index.html` in a web browser.

No server or installation is needed.

## Run the tests

Open `tests.html` in a web browser. It runs 35 checks on validation, list handling and CSV output, and shows the pass count. The year is fixed at 2026 for the validation cases in its table.

Development testing used Chromium, including phone-sized viewports. Safari, Firefox and physical devices have not been verified as part of this repository.

## Project structure

```
.
├── index.html      Page structure
├── style.css       Layout and styling
├── script.js       Validation logic (no page code)
├── ui.js           List handling, results, filters, CSV export
├── tests.html      Browser test page
├── README.md
├── ai-chats/       AI conversation exports and share links
└── evidence/       Screenshots
```

## Deployment

The project is a static site intended for Vercel, with the Framework Preset set to **Other** and no build command. The files are served from the repository root.

Live URL: _to be added after deployment_

## AI assistance

This project was built with AI assistance. See [`ai-chats/`](ai-chats/) for the conversations.
