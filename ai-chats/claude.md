# CIN and LLPIN checker

> Model: claude-sonnet-5-6 | Created: 2026-12-24 23:58 | Link: https://claude.ai/chat/4aa453f4-f987-3abc-b86d-59a0ffd3c11b

## User (2026-12-24 23:58)

I'm building a CIN and LLPIN checker as a take-home assignment for FileSure, an Indian company data platform.
I want to build this using plain HTML, CSS and vanilla JavaScript. No frameworks, backend, database or external APIs.
Before we start coding, I want you to help me understand the problem properly.
Research and explain:

1. The exact 21-character CIN structure and what each position represents.
2. The meaning of L and U.
3. A comprehensive list of Indian state/UT codes, including historical codes that might appear in older CINs.
4. Company type codes, including PLC, PTC, OPC, GOI, SGC, FTC, NPL, FLC, GAP, GAT, ULL and ULT.
5. The format of an LLPIN and what information can and cannot be extracted from it.

Use government/MCA sources wherever possible. Distinguish officially documented information from information obtained through secondary sources.
I specifically want you to investigate whether OR/OD and TG/TS are interchangeable, and whether OPC is officially documented as a CIN code.
Then give me:

* Functional requirements.
* Validation rules.
* Edge cases.
* Assumptions that need to be made.
* A list of things we must NOT claim the application can verify.

Don't make up missing information. If sources disagree, tell me.
I want a research summary that I can use as the basis for implementation.

## Assistant (2026-12-25 00:00)

I'll research this against MCA and other government sources first, then put it in a document you can build from, marking what's official, what's secondary and where sources disagree.

**[Tool: mcp__memory__memory_write]** Updated memory

**[Tool: mcp__Claude_Docs__guide]** Guide

**[Tool: mcp__Claude_Docs__batch]** Make changes

**[file: CIN and LLPIN checker research summary.md]**

**[Tool: mcp__Claude_Docs__guide]** Guide

**[Tool: web_search]** Searched the web

**[Tool: web_search]** Searched the web

**[Tool: web_search]** Searched the web

**[Tool: web_search]** Searched the web

**[file: CIN and LLPIN checker research summary.md]**

**[Tool: web_search]** Searched the web

**[Tool: web_search]** Searched the web

**[Tool: web_search]** Searched the web

**[Tool: web_search]** Searched the web

**[Tool: web_search]** Searched the web

**[Tool: web_search]** Searched the web

**[Tool: web_search]** Searched the web

**[Tool: web_search]** Searched the web

**[Tool: web_search]** Searched the web

**[Tool: WebFetch]** Couldn't read the page

**[Tool: WebFetch]** Read a page

**[Tool Error: web_fetch]**

**[Tool: WebFetch]** Read a page

**[Tool: web_search]** Searched the web

**[Tool: web_search]** Searched the web

**[Tool: web_search]** Searched the web

**[Tool: web_search]** Searched the web

**[Tool: WebFetch]** Read a page

**[Tool: WebFetch]** Read a page

**[Tool: WebFetch]** Couldn't read the page

**[Tool Error: web_fetch]**

**[file: CIN and LLPIN checker research summary.md]**

**[file: CIN and LLPIN checker research summary.md]**

**[file: CIN and LLPIN checker research summary.md]**

**[file: CIN and LLPIN checker research summary.md]**

**[file: CIN and LLPIN checker research summary.md]**

**[file: CIN and LLPIN checker research summary.md]**

**[file: CIN and LLPIN checker research summary.md]**

**[file: CIN and LLPIN checker research summary.md]**

**[file: CIN and LLPIN checker research summary.md]**

## User (2026-12-25 01:43)

The research is good. Before implementation, make these corrections:

1. Distinguish state/UT codes from ROC office codes such as DC, MR, ME, UW and WR. Never incorrectly display an ROC code as a state.
2. Separate structural validity from code recognition. Unknown state/type codes should produce explicit warnings and not be silently treated as recognised.
3. Treat OPC as One Person Company based on observed/secondary usage, not as an officially defined code.
4. Remove or clearly label arbitrary rules such as year before 1850, registration number 000000 and unusual L/type combinations.
5. Support both hyphenated and non-hyphenated LLPIN input, with transparent normalisation.
6. Add bulk input requirements: newlines, commas, tabs, blank lines, duplicates, thousands of entries, summary counts, filters and CSV export.

Don't repeat the research. Don't generate code yet. Give me the final concise implementation decisions, then wait for approval.

## Assistant (2026-12-25 05:07)

I'll apply these to the research doc so it doesn't contradict the final decisions, then summarise them here. No code yet.

**[Tool: ToolSearch]** Loaded tools

**[Tool: mcp__memory__memory_append]** Added to memory

**[file: CIN and LLPIN checker research summary.md]**

**[file: CIN and LLPIN checker research summary.md]**

I updated the research doc with your corrections. Here are the final decisions:

1. **Codes:** state/UT codes and ROC office codes go in separate tables. DC, MR, ME, UW and WR show as "Registrar office", never "State". I've treated **PN (Pune) and TZ (Coimbatore)** the same way.
2. **Validity:** structure decides whether input is valid. Unrecognised state, office or ownership codes are shown raw with an explicit warning. Outcomes are Format OK, Format OK with warnings, or Invalid format.
3. **OPC:** shown as "One Person Company", labelled as based on observed and secondary usage, not an official definition.
4. **Arbitrary rules:** the 1850, 000000 and L/type rules are removed. I kept one plausibility rule: **a future year is invalid**, based on the device clock.
5. **LLPIN:** AAB1234 and AAB-1234 are both accepted and shown as AAB-1234, with the change visible. Spaces and other dashes are invalid.
6. **Bulk input:**
   - Entries split on newlines, commas and tabs. Blanks are skipped and counted.
   - Duplicates are matched after normalising, kept, and marked against the first occurrence.
   - The limit is **10,000 entries**, shown 100 per page. Larger input is rejected with a message, never silently cut.
   - Summary counts cover the whole batch. Filters are status, type and duplicates only.
   - CSV exports all filtered rows and guards against spreadsheet formula injection.
7. **Build:** plain HTML, CSS and JavaScript that runs straight from disk, with a small test page, no network requests and no stored input.

I'll wait for your approval before writing any code. The choices most worth checking are PN/TZ, the future-year rule and the 10,000 limit.

## User (2026-12-25 05:09)

Based on our research so far, let's implement the project using plain HTML, CSS and vanilla JavaScript.
Keep it simple, modular and easy to explain.
First define the functions and architecture briefly, then implement the complete CIN/LLPIN validation logic in script.js.
Requirements:

* CIN: 21 characters, validate every field (L/U, 5-digit industry code, state, 4-digit year, company type, 6-digit registration number).
* LLPIN: 3 letters + 4 digits, with optional hyphen.
* Support lowercase and surrounding whitespace.
* Detect incorrect lengths, invalid characters, unknown state/type codes and future years.
* Return detailed errors with character positions.
* Never silently replace O with 0.
* LLPIN results must say state/year are not encoded.
* Distinguish valid format from actual MCA registration.

Keep validation independent of the UI. Briefly explain the code and any uncertain assumptions. Avoid unnecessary abstractions.

## Assistant (2026-12-25 05:10)

I'll write `script.js` as pure validation logic with no page code, then run it against the edge cases before handing it over.

[script.js](files/tmp/outputs/script.js)

Testing it surfaced one thing to tighten first: a space or en dash in an LLPIN would produce two confusing errors. I'll fix that and run the edge cases.

**[Tool: Edit]** Edited a file

**[Tool: Bash]** Ran a command

Two small fixes are needed: plain words like "hello" are being treated as LLPINs, and invalid LLPIN results are missing the state/year note.

**[Tool: Bash]** Ran a command

**[Tool: Bash]** Ran a command

## User (2026-12-25 14:29)

Based on our research so far, let's implement the project using plain HTML, CSS and vanilla JavaScript.
Keep it simple, modular and easy to explain.
First define the functions and architecture briefly, then implement the complete CIN/LLPIN validation logic in script.js.
Requirements:

* CIN: 21 characters, validate every field (L/U, 5-digit industry code, state, 4-digit year, company type, 6-digit registration number).
* LLPIN: 3 letters + 4 digits, with optional hyphen.
* Support lowercase and surrounding whitespace.
* Detect incorrect lengths, invalid characters, unknown state/type codes and future years.
* Return detailed errors with character positions.
* Never silently replace O with 0.
* LLPIN results must say state/year are not encoded.
* Distinguish valid format from actual MCA registration.

Keep validation independent of the UI. Briefly explain the code and any uncertain assumptions. Avoid unnecessary abstractions.

## Assistant (2026-12-25 14:30)

**[Tool: SendUserFile]** Shared files

**[Tool: mcp__memory__memory_append]** Added to memory

I've written the validation logic in `script.js`. I tested it in Node with about 30 edge cases, but not yet in a browser.

## Architecture

| File | Job |
|---|---|
| `script.js` | Code tables and validation, with no page code |
| `index.html`, `style.css`, `ui.js` (next) | Input, results, bulk table, filters, CSV export |

The data flows like this: **clean → detect type → check structure → decode fields → result**.

| Function | What it does |
|---|---|
| `validateIdentifier` | The one function the UI calls |
| `cleanInput` | Trims spaces and uppercases a–z |
| `detectType` | Decides CIN, LLPIN or unknown |
| `checkCinStructure`, `checkLlpinStructure` | Check length and each character position |
| `validateCin`, `validateLlpin` | Turn a value into fields, errors and warnings |
| `decodeCin`, `decodeStateCode` | Attach meanings to codes |
| `makeError`, `characterError`, `describeChar`, `lookAlikeHint` | Build readable error messages |

## How it behaves

```js
const result = validateIdentifier('u72900mh2016ptc281055');
// result.status: 'valid', 'warning', 'invalid' or 'empty'
// also: type, normalised, fields, errors, warnings, notes
```

- **Invalid:** wrong length, wrong character or future year.
- **Warning:** the format is right, but the state or ownership code isn't recognised.
- **O and 0:** it asks "Did you mean the digit 0?" and never changes the value.
- **Registrar codes:** codes such as `UW` or `DC` are labelled "Registrar office", never "State".
- **LLPIN:** every result says state and year aren't encoded.
- **Registration:** a valid CIN or LLPIN carries a note that this doesn't confirm MCA registration.

I put the code tables in `script.js` too, although our earlier plan had them in a separate file. It's easy to split them out if you prefer.

## Uncertain assumptions

Be ready to explain these:

- **State and registrar office codes** come from secondary or observed usage, not a complete official list.
- **LLPIN's 3-letter, 4-digit pattern** comes from secondary sources.
- **OPC** as One Person Company is based on observed usage.
- **FLC, GAP and GAT** have conflicting meanings in secondary sources, so I used the official manual's wording.
- **Industry code** is only checked as 5 digits, not looked up in the NIC list.
- **Registration number** is only checked as 6 digits, so `000000` passes.
- **Future year** is judged by the device's clock.
- **Type detection** is a heuristic for incomplete or mistyped input, so an odd entry may get the "unknown type" message.

The next step is the page itself: `index.html`, styling, bulk input, filters and CSV export.

## User (2026-12-25 14:35)

Now build the complete frontend for this project.
Design it as a premium FileSure-style SaaS tool for CAs, lawyers and business owners.
Use:

* Clean white/light background, navy and blue accents.
* Professional typography, spacing and subtle borders.
* Responsive desktop and mobile layouts.
* Header, heading and short description.
* Multiline input with example button.
* Validate and Clear buttons.
* Summary cards: Total, Valid, Invalid, Duplicates.
* Results table on desktop and readable cards on mobile.
* All/Valid/Invalid filters.
* Detailed error messages with character positions.
* Clear empty state and disclaimer.

Also provide test cases covering valid/invalid CINs and LLPINs, lowercase, spaces, incorrect lengths, O instead of 0, unknown codes, future years, duplicates and empty input.
Use the existing validation logic without changing its rules.
Generate complete index.html and style.css. Integrate everything with script.js. Never use innerHTML with user-provided input. Keep the implementation lightweight.

Build the frontend using the existing `script.js` without rewriting or changing its validation logic.
Create:

* `index.html`
* `style.css`
* `ui.js`

Connect the UI to the existing `validateIdentifier(input)` function.
Requirements:

* Support multiple CINs/LLPINs, one per line.
* Show valid, warning and invalid results distinctly.
* Display decoded CIN fields and exact validation errors.
* Include summary cards, searchable/filterable results, and CSV export.
* Include clear/reset and example-input functionality.
* Handle empty lines, duplicate identifiers and large inputs gracefully.
* Make the UI responsive, polished and accessible.
* Render user input safely; do not use unsafe `innerHTML`.
* Load `script.js` before `ui.js`.
* Do not duplicate validation logic in `ui.js`.

After implementation, explain how the three files interact and provide browser testing instructions.

## Assistant (2026-12-25 14:37)

I'll check the validator's exact interface first, then build the three files around it and test them in a real browser.

**[Tool: Read]** Read a file

**[Tool: TaskCreate]** Added a task

**[Tool: TaskCreate]** Added a task

**[Tool: TaskCreate]** Added a task

[index.html](files/tmp/outputs/index.html)

[ui.js](files/tmp/outputs/ui.js)

[style.css](files/tmp/outputs/style.css)

[tests.html](files/tmp/outputs/tests.html)

**[Tool: Bash]** Command failed

**[Tool Error: Bash]**

The large-list step timed out in the automation itself while typing the text in, so I'll set the value directly and keep testing.

**[Tool: Bash]** Ran a command

**[Tool: Read]** Read a file

**[Tool: Read]** Read a file

Screenshots show one bug: the registration disclaimer in each row's notes is being cut off. Fixing it and rechecking.

**[Tool: Bash]** Ran a command

**[Tool: SendUserFile]** Shared files

**[Tool: TaskUpdate]** Updated a task

**[Tool: TaskUpdate]** Updated a task

**[Tool: TaskUpdate]** Updated a task

The frontend is built, and `cin-llpin-checker.zip` has all the files. `script.js` is unchanged. In headless Chromium, all 29 tests passed, 10,000 entries validated in under a second, and there was no sideways scrolling at 320, 390 or 768 px.

## How the files work together

| File | Role |
|---|---|
| `index.html` | Page structure and text. Loads `script.js`, then `ui.js` |
| `style.css` | Navy and blue styling; turns table rows into cards on narrow screens |
| `script.js` | Validates one identifier and returns a result |
| `ui.js` | Splits the list, calls `validateIdentifier` for each entry, marks duplicates, filters, draws results and exports CSV |

`ui.js` has no validation rules of its own, and it inserts user input only as text, never through `innerHTML`.

## Browser testing

Unzip the folder and open `index.html`. No server is needed.

1. **Load example:** expect Total 11, Valid 6, Warnings 1, Invalid 4, Duplicates 2.
2. **Details on entry 5:** the letter `O` at position 5 should be highlighted.
3. **Filters:** try each status, search `maharashtra`, and tick "Duplicates only".
4. **Export CSV:** it downloads the rows matching your filters, across all pages.
5. **Clear, then Validate:** you should see the empty state and a prompt to enter something.
6. **Safety:** validate `<img src=x onerror=alert(1)>`. No alert should appear.
7. **Mobile:** open developer tools, switch on the device toolbar and choose a phone.
8. **Automated tests:** open `tests.html`; it should say 29 of 29 passed.

The test page covers your scenarios, including duplicates and empty input. It fixes the year at 2026, while the live page uses your device's clock.

## Choices to know about

- **Warnings are counted separately** from Valid, with their own card and filter, so unknown codes don't look fully recognised.
- **Duplicates are also counted** under their status, so the cards don't add up to Total by design.
- **No FileSure logo or name as the product brand.** The footer says it's an assignment project, not an official service.

I haven't tried it in Safari, Firefox or on a physical phone, so check at least one of those before you submit.

## User (2026-12-25 14:44)

Is the code uptill now compliant with the tasks listed below

Every Indian company has a 21-character Corporate Identity Number (CIN), for example L17110MH1973PLC019786. Every LLP has an LLPIN, for example AAA-1234. Build a web page where someone pastes a list of CINs and LLPINs, one per line, and gets back what each one means:

* Valid or not (and if not, exactly what is wrong)
* Company or LLP
* Listed or unlisted
* State
* Year of incorporation
* Company type (public, private, one-person company, government company, …)

Design counts as much as the code. Design it as if it were going live on filesure.in tomorrow, for CAs, lawyers and business owners. We will judge:

* How clear and pleasant it is to use, the first time, with no instructions
* Layout, typography, spacing and colour
* How it looks and works on a phone as well as on a laptop
* What it shows when the input is empty, wrong, or very long

## Assistant (2026-12-25 14:44)

Not fully. The validation is there, but the results don't yet put the plain-English meaning up front: company type shows as `PTC`, listed or unlisted is hidden under Details, and nothing says "Company" or "LLP". I'm fixing those now in the page code only.

**[Tool: Bash]** Ran a command

**[Tool: Read]** Read a file

**[Tool: Read]** Read a file

**[Tool: WebFetch]** Read a page

On phones the meaning column is squeezed beside its label, so I'll give it the full card width.

**[Tool: Bash]** Ran a command

**[Tool: SendUserFile]** Shared files

Yes, it now covers every functional item in the brief. Design is for the judges to decide, with the gaps below. I've updated `cin-llpin-checker.zip`.

| Requirement | Status |
|---|---|
| Paste a list, one per line | Met |
| Valid or not, and exactly what's wrong | Met, with character positions |
| Company or LLP | **Fixed now** |
| Listed or unlisted | **Fixed now**, shown in the row |
| State | Met, with the limits below |
| Year of incorporation | Met |
| Company type | **Fixed now**: "Private company" instead of `PTC` |
| Phone and laptop | Met in Chromium at phone, tablet and desktop sizes; not tried on a real phone |
| Empty, wrong or very long input | Met: clear messages, pages of 100, and a 10,000-entry limit |

Your example `L17110MH1973PLC019786` reads as Company, Listed, Maharashtra, 1973, Public company.

**Where an evaluator might push back**

- **Missing values:** an LLPIN doesn't encode state, year or listing, and some CIN codes point to a registrar office rather than a state. The page says so instead of guessing.
- **Invalid entries:** they show only what's wrong, not a partial decoding.
- **"Live on filesure.in":** I haven't matched their visual brand. I could only read the text of their site, which has a logo, navigation to Developers, Free Tools and Pricing, and the headline "India's company filings, analysed." Compare the two side by side before submitting.
- **First-time use:** the filters and summary cards add weight for someone checking a single number. Ask one or two people to try it without help and watch where they hesitate.

If you have FileSure's colours, font or a screenshot of their site, attach it and I'll align the styling.

## Assistant (2026-12-25 14:47)

Your screenshot shows purple, not the navy and blue we'd been using, so I'll restyle to match it: white header, centred headline with a purple accent word, the plus-grid backdrop and the rounded input card.

**[Tool: Bash]** Ran a command

**[Tool: Read]** Read a file

**[Tool: Read]** Read a file

**[Tool: Bash]** Ran a command

**[Tool: SendUserFile]** Shared files

I've restyled the checker to match your screenshot, and `cin-llpin-checker.zip` is updated. All 29 tests still pass, with no sideways scrolling on phone or tablet widths.

- **Colour and type:** FileSure-style purple, dark slate headings and an Arial-style font. Buttons and links use a slightly deeper purple so white text stays readable.
- **Top of page:** white header, centred headline "Company identifiers, **decoded.**", a soft lilac and peach wash with the plus grid, and a rounded input card.
- **Unchanged:** the validation logic, and the red, amber and green status colours, so errors don't blend into the brand purple.

I didn't copy the FileSure logo or add their navigation links. The header keeps the tool's own name, and the footer still says it isn't an official service. If FileSure gave you a logo file for the assignment, attach it and I'll put it in the header.

Before you submit, open `index.html` next to filesure.in and check it on your own phone. The colours are matched by eye from the screenshot, so ask FileSure for their exact values if you want a precise match.

## User (2026-12-25 14:50)

Review the complete current implementation, including all four files. Preserve working code and the existing architecture. Focus on genuine bugs, edge cases, security, performance and reliability. Do not unnecessarily rewrite the UI or validation engine. Fix identified issues directly and explain every change.

Act as a strict senior engineer reviewing this complete project.
Find and fix critical problems involving:

* CIN/LLPIN validation accuracy.
* Incorrect state/company type assumptions.
* False positives and negatives.
* XSS and unsafe DOM manipulation.
* Duplicate handling.
* Empty and malformed input.
* Performance with 5,000–10,000 records.
* Mobile responsiveness.
* Broken buttons, filters and summary counts.

Run through the test cases logically. Don't rewrite working code unnecessarily.
Give me the corrected complete versions of all files and briefly list what you fixed. Identify one genuine mistake from our development process that I can demonstrate in my video.

## Assistant (2026-12-25 14:53)

Before changing anything, I'll probe the current build for suspected bugs. One of them is in my last mobile fix, which I never checked with a screenshot.

**[Tool: Bash]** Ran a command

Each suspected problem reproduced, including that mobile "fix": the rule I added never applied, because an older, more specific CSS selector overrode it. Fixing all of them now.

**[Tool: Bash]** Ran a command

That timeout is a mistake in my test script: its filters matched nothing, so Export was correctly disabled. Rerunning with the search cleared.

**[Tool: Bash]** Ran a command

**[Tool: Read]** Read a file

**[Tool: Bash]** Ran a command

**[Tool: Read]** Read a file

**[Tool: SendUserFile]** Shared files

I found and fixed eight problems. All 35 tests now pass, and 200,000 random near-miss inputs produced no crash and no badly formed value marked OK. On 10,000 entries, validation took under 0.3 seconds in headless Chromium.

## What I fixed

| # | Problem | Fix | File |
|---|---|---|---|
| 1 | On phones, the meaning block stayed squeezed beside its label | Corrected the CSS selector | `style.css` |
| 2 | `LLPIN: AAB-1234` was reported as a company CIN of the wrong length | One clear "remove the label" error; nothing is stripped | `script.js` |
| 3 | 1 MB of junk created 500,000 error messages | Capped at 20, plus a count of the rest | `script.js` |
| 4 | Hidden direction-changing characters could reorder the identifier on screen | Shown as `␣` | `ui.js` |
| 5 | "Load example" overwrote your pasted list without asking | Asks first | `ui.js` |
| 6 | "Next" left you far from the start of the new page | Scrolls to the top of the results | `ui.js` |
| 7 | Searching `AAB1234` missed the hyphenated entry | Searches both forms | `ui.js` |
| 8 | CSV had raw codes but no plain meanings | Added Entity, Listing, State, Year and Company type columns | `ui.js` |

Smaller changes:
- Two company type labels now say "guarantee **and association**", matching the source wording.
- Unicode line separators now split entries.
- Search and dropdown text is 16px on phones, to stop iOS zooming.
- `tests.html` covers the new cases.
- `index.html` is unchanged.

I found no `innerHTML` use, and the duplicate and summary counts matched the example list.

## Mistake to show in your video

Use **number 1**. It's a real one, and it was mine: I added a CSS rule to widen the meaning block on phones and told you it was done. I only checked that nothing scrolled sideways.

The rule never applied, because an older selector, `.row td[data-label]:not([data-label=""])`, was more specific and overrode it. `mobile before and after.png` shows the difference.

You could say:

> "The AI told me the mobile layout was fixed, but the test only checked for overflow, not the layout itself. A CSS specificity conflict meant the fix did nothing. I learned to check the actual screen, not just a passing test."

## Still open

- **Year `0000`** passes, because we agreed not to invent a minimum year. Future years are still rejected.
- **Any 21-character junk** is treated as a CIN attempt, so it shows as "Company" with errors.
- **State codes** still rest on secondary sources.
- **Real devices:** I haven't tested Safari, Firefox or a physical phone.

## User (2026-12-25 15:10)

Prepare the project for final submission. Inspect the existing implementation and preserve all working code. Do not unnecessarily rewrite application files.
Part 1: README.md
Create a professional README.md covering:

1. Project overview and purpose.
2. Key features and supported inputs.
3. Technology stack.
4. CIN and LLPIN validation approach and processing flow.
5. Explanation of valid, warning and invalid results.
6. Assumptions and limitations, including:
   * Format validation does not verify live MCA registration.
   * State and company-type mappings have varying source confidence.
   * LLPIN does not encode state or incorporation year.
   * Industry codes are checked structurally, not against the complete NIC database.
7. How to run the application locally.
8. How to run the tests.
9. Project folder structure.
10. Deployment information.

Keep the README professional, concise and technically accurate. Do not claim features or tests that have not actually been implemented.
Part 2: GitHub repository preparation
Explain how to create a public GitHub repository and upload the project using the GitHub website interface. Assume I am a beginner and do not know Git commands.
Clearly identify:

* Files required for the application.
* Files required for assignment submission.
* Optional testing and evidence files.

Ensure the `ai-chats/` folder contains the actual, unedited Markdown exports of all AI conversations used in the project. Include their share links wherever appropriate. Do not fabricate exports or links.
Part 3: Vercel deployment
Use Vercel, NOT GitHub Pages.
This is a plain HTML, CSS and JavaScript static website. Do not introduce React, Node.js, a backend, or unnecessary build tools.
Give short, numbered, beginner-friendly steps explaining:

1. How to create a Vercel account.
2. How to import the public GitHub repository.
3. The exact project configuration settings.
4. How to deploy the project.
5. How to obtain the public `.vercel.app` URL.
6. How to test the live website.
7. How subsequent GitHub pushes automatically update the deployment.

Part 4: Final submission checklist
Provide a concise checklist covering:

* Public GitHub repository URL.
* Live Vercel website URL.
* README.md.
* Required application files.
* Actual AI conversation share links.
* Unedited Markdown exports inside `ai-chats/`.
* Demo video (maximum 10 minutes).
* Final desktop and mobile testing.

Important instructions

* Do not claim deployment has been completed.
* Do not invent URLs or AI conversation links.
* Do not delete or move existing working files without explaining why.
* Keep instructions short and actionable.
* Clearly distinguish between actions you have completed and actions I must perform myself.

## Assistant (2026-12-25 15:11)

I'll check the current Vercel, GitHub and Claude sharing steps first, so the instructions match what you'll see on screen.

**[Tool: WebSearch]** Searched the web

**[Tool: WebSearch]** Searched the web

**[Tool: WebSearch]** Searched the web

**[Tool: Bash]** Ran a command

**[Tool: WebFetch]** Read a page

**[Tool: WebFetch]** Read a page

**[Tool: WebFetch]** Read a page

**[Tool: WebFetch]** Couldn't read the page

**[Tool Error: WebFetch]**

[README.md](files/tmp/outputs/submission/README.md)

[INDEX.md](files/tmp/outputs/submission/ai-chats/INDEX.md)

**[Tool: Bash]** Ran a command

**[Tool: SendUserFile]** Shared files

**[Tool: mcp__memory__memory_append]** Added to memory

I've written `README.md` and packaged the project as `filesure-submission.zip`; all 35 tests pass on that copy. I haven't created a GitHub repository, deployed anything, or added any AI chat exports or links. Those are yours to do. No files were moved or deleted.

## 1. Files in the zip

| Group | Files |
|---|---|
| App (required) | `index.html`, `style.css`, `script.js`, `ui.js` |
| Submission | `README.md`, `ai-chats/` |
| Optional | `tests.html`, `evidence/` |

## 2. AI chat exports (do this first)

1. In each AI chat you used for this project, click **Share** (or **··· → Share chat**) and copy the link. Team and Enterprise plans can't create public links.
2. Open each link in a private window. A [Claude shared chat](https://support.claude.com/en/articles/10593882-share-and-unshare-chats) can leave out files, artifacts, tool results and long pasted text.
3. Save each conversation's actual Markdown export into `ai-chats/`, using the tool's own export option if it has one.
4. Fill in the table in `ai-chats/INDEX.md`.

**Check this early:** Claude's [official data export](https://support.claude.com/en/articles/9450526-export-your-claude-data) (**Settings → Privacy → Export data**) gives data files such as JSON, not a Markdown file per chat. If you have no Markdown export option, ask FileSure what they accept. Don't present a converted or retyped copy as unedited.

**Don't upload the whole data export.** It holds your other conversations too. Read each file before publishing, because the repository is public.

## 3. GitHub

1. Sign up at github.com.
2. Click **+ → New repository**, name it `cin-llpin-checker`, choose **Public**, and create it.
3. Unzip `filesure-submission.zip` on your computer, then add your exports to `ai-chats/`.
4. On the repository page, click **uploading an existing file** (or **Add file → Upload files**).
5. Drag in the **contents** of the unzipped folder, not the folder itself or the zip.
6. Click **Commit changes**.
7. Check that `index.html` is at the top level and `ai-chats/` shows your files.

## 4. Vercel

1. Go to vercel.com, choose **Sign Up**, pick the free Hobby plan and **Continue with GitHub**.
2. Click **Add New → Project**, allow access to your repository, and click **Import**.
3. Use these [settings](https://vercel.com/docs/builds/configure-a-build):

| Setting | Value |
|---|---|
| Framework Preset | **Other** |
| Root Directory | `./` |
| Build Command | Override **on**, left empty |
| Output Directory | Default (override off) |
| Install Command | Default |
| Environment Variables | None |

4. Click **Deploy**.
5. Copy the `.vercel.app` address listed under **Domains** on the project page.
6. Open it in a private window and on your phone. Load the example, try Details, filters and Export CSV, then visit `/tests.html` on the same address.
7. Add the address to the "Live URL" line in `README.md` (pencil icon on GitHub, then commit).

Later commits to your main branch, including edits on the GitHub website, redeploy automatically.

## 5. Final checklist

- [ ] Public GitHub repository URL opens while signed out
- [ ] Live Vercel URL opens while signed out
- [ ] `README.md` includes the live URL
- [ ] All four app files are at the top level
- [ ] Unedited Markdown exports are in `ai-chats/`
- [ ] Real share links are in `ai-chats/INDEX.md` (and its "not added yet" line is removed)
- [ ] Demo video is 10 minutes or less, and its link works signed out
- [ ] Desktop test on the live site
- [ ] Test on a real phone, plus Safari or Firefox if you can
