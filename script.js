/*
 * CIN / LLPIN format validation. No DOM code in this file.
 * Entry point: validateIdentifier(input, options)
 *
 * This checks FORMAT only. It cannot tell whether MCA ever issued a number.
 */
'use strict';

/* ---------- Code tables (snapshot: 25 December 2026) ---------- */

// State / UT codes. Source: secondary (no official CIN list found).
const STATE_CODES = {
  AN: 'Andaman and Nicobar Islands', AP: 'Andhra Pradesh', AR: 'Arunachal Pradesh',
  AS: 'Assam', BR: 'Bihar', CH: 'Chandigarh', CT: 'Chhattisgarh',
  DD: 'Daman and Diu', DL: 'Delhi', DN: 'Dadra and Nagar Haveli', GA: 'Goa',
  GJ: 'Gujarat', HP: 'Himachal Pradesh', HR: 'Haryana', JH: 'Jharkhand',
  JK: 'Jammu and Kashmir', KA: 'Karnataka', KL: 'Kerala', LD: 'Lakshadweep',
  LH: 'Ladakh', MH: 'Maharashtra', ML: 'Meghalaya', MN: 'Manipur',
  MP: 'Madhya Pradesh', MZ: 'Mizoram', NL: 'Nagaland', OD: 'Odisha', OR: 'Odisha',
  PB: 'Punjab', PY: 'Puducherry', RJ: 'Rajasthan', SK: 'Sikkim', TG: 'Telangana',
  TN: 'Tamil Nadu', TR: 'Tripura', TS: 'Telangana', UP: 'Uttar Pradesh',
  UR: 'Uttarakhand', UT: 'Uttarakhand', WB: 'West Bengal'
};

// Registrar of Companies office codes. These are NOT states.
const ROC_OFFICE_CODES = {
  DC: 'ROC Delhi-II', ME: 'ROC Nagpur', MR: 'ROC Mumbai-II', PN: 'ROC Pune',
  TZ: 'ROC Coimbatore', UW: 'ROC Uttar Pradesh-II', WR: 'ROC Kolkata-II'
};

// Ownership codes. "official" wording is from the MoSPI ASI instruction manual.
const OWNERSHIP_CODES = {
  PLC: { meaning: 'Public limited Indian non-government company', source: 'official' },
  PTC: { meaning: 'Private limited Indian non-government company', source: 'official' },
  GOI: { meaning: 'Union Government company', source: 'official' },
  SGC: { meaning: 'State Government company', source: 'official' },
  FLC: { meaning: 'Public limited foreign company incorporated in India', source: 'official' },
  FTC: { meaning: 'Private limited foreign company incorporated in India', source: 'official' },
  NPL: { meaning: 'Section 25 company (now Section 8, not-for-profit)', source: 'official' },
  GAP: { meaning: 'Guarantee and Association company, public', source: 'official' },
  GAT: { meaning: 'Guarantee and Association company, private', source: 'official' },
  ULL: { meaning: 'Unlimited liability company, public', source: 'official' },
  ULT: { meaning: 'Unlimited liability company, private', source: 'official' },
  OPC: { meaning: 'One Person Company', source: 'observed' } // not officially defined
};

/* ---------- Field layouts ---------- */

// Positions are 1-based and inclusive.
const CIN_LAYOUT = [
  { key: 'listingStatus', name: 'Listing status', start: 1, end: 1, allowed: /^[LU]$/, expected: 'L or U' },
  { key: 'industryCode', name: 'Industry code', start: 2, end: 6, allowed: /^[0-9]$/, expected: 'a digit' },
  { key: 'stateCode', name: 'State / office code', start: 7, end: 8, allowed: /^[A-Z]$/, expected: 'a letter' },
  { key: 'year', name: 'Year of incorporation', start: 9, end: 12, allowed: /^[0-9]$/, expected: 'a digit' },
  { key: 'ownership', name: 'Ownership code', start: 13, end: 15, allowed: /^[A-Z]$/, expected: 'a letter' },
  { key: 'registrationNumber', name: 'Registration number', start: 16, end: 21, allowed: /^[0-9]$/, expected: 'a digit' }
];

const CIN_LENGTH = 21;
const MAX_CHARACTER_ERRORS = 20; // keeps a pasted paragraph from creating thousands

/* ---------- Small helpers ---------- */

// Trim the ends and uppercase a-z only, so character positions never shift.
function cleanInput(input) {
  return String(input ?? '')
    .trim()
    .replace(/[a-z]/g, (ch) => ch.toUpperCase());
}

// Readable name for a character, including invisible ones.
function describeChar(ch) {
  if (/^[!-~]$/.test(ch)) return `"${ch}"`;
  if (ch === ' ') return 'a space';
  const hex = ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
  return `an unsupported or hidden character (U+${hex})`;
}

// Suggest, but never apply, a fix for common look-alikes.
function lookAlikeHint(ch, expected) {
  if (expected === 'a digit' && ch === 'O') return ' Did you mean the digit 0 (zero)?';
  if (expected === 'a digit' && ch === 'I') return ' Did you mean the digit 1 (one)?';
  if (expected === 'a letter' && ch === '0') return ' Did you mean the letter O?';
  if (expected === 'a letter' && ch === '1') return ' Did you mean the letter I?';
  return '';
}

function makeError(code, message, position = null, field = null) {
  return { code, message, position, field };
}

function characterError(ch, position, expected, field) {
  return makeError(
    'INVALID_CHARACTER',
    `Position ${position} (${field}): expected ${expected}, found ${describeChar(ch)}.` +
      lookAlikeHint(ch, expected),
    position,
    field
  );
}

// Decide which rules to apply. This does not mean the input is valid.
function detectType(value) {
  const length = [...value].length;
  if (length === CIN_LENGTH || /^[LU][0-9]/.test(value)) return 'CIN';
  // Require a digit or hyphen so an ordinary word is not treated as an LLPIN.
  const llpinLength = length === 7 || length === 8 || (length <= 10 && /^[A-Z]{3}/.test(value));
  if (llpinLength && /[0-9-]/.test(value)) return 'LLPIN';
  if (length >= 15) return 'CIN';
  return 'UNKNOWN';
}

/* ---------- CIN ---------- */

function checkCinStructure(value) {
  const chars = [...value];
  const errors = [];

  if (chars.length !== CIN_LENGTH) {
    errors.push(makeError('WRONG_LENGTH', `A CIN has ${CIN_LENGTH} characters; this has ${chars.length}.`));
    // Field positions are unreliable at the wrong length, so only flag
    // characters that are not allowed anywhere in a CIN.
    let unlisted = 0;
    chars.forEach((ch, i) => {
      if (/^[A-Z0-9]$/.test(ch)) return;
      if (errors.length <= MAX_CHARACTER_ERRORS) {
        errors.push(characterError(ch, i + 1, 'a letter or digit', 'CIN'));
      } else {
        unlisted += 1;
      }
    });
    if (unlisted > 0) {
      errors.push(makeError('MORE_ERRORS', `${unlisted} more unsupported characters are not listed.`));
    }
    return errors;
  }

  for (const field of CIN_LAYOUT) {
    for (let position = field.start; position <= field.end; position++) {
      const ch = chars[position - 1];
      if (!field.allowed.test(ch)) {
        errors.push(characterError(ch, position, field.expected, field.name));
      }
    }
  }
  return errors;
}

function decodeStateCode(code) {
  if (Object.hasOwn(STATE_CODES, code)) {
    return { kind: 'state', label: 'State / UT', meaning: STATE_CODES[code], source: 'secondary' };
  }
  if (Object.hasOwn(ROC_OFFICE_CODES, code)) {
    return { kind: 'office', label: 'Registrar office', meaning: ROC_OFFICE_CODES[code], source: 'secondary' };
  }
  return { kind: 'unrecognised', label: 'State or office code', meaning: null, source: null };
}

function decodeCin(value) {
  const fields = {};
  for (const { key, name, start, end } of CIN_LAYOUT) {
    fields[key] = { label: name, value: value.slice(start - 1, end), start, end, meaning: null, source: null };
  }

  const listing = fields.listingStatus;
  listing.meaning = listing.value === 'L' ? 'Listed (as recorded in this CIN)' : 'Unlisted (as recorded in this CIN)';
  listing.source = 'official';

  Object.assign(fields.stateCode, decodeStateCode(fields.stateCode.value));

  const ownership = fields.ownership;
  if (Object.hasOwn(OWNERSHIP_CODES, ownership.value)) {
    Object.assign(ownership, OWNERSHIP_CODES[ownership.value]);
  }
  return fields;
}

function validateCin(value, currentYear) {
  const errors = checkCinStructure(value);
  const warnings = [];
  if (errors.length > 0) return { errors, warnings, fields: null };

  const fields = decodeCin(value);

  if (Number(fields.year.value) > currentYear) {
    errors.push(makeError(
      'FUTURE_YEAR',
      `Positions 9-12: year ${fields.year.value} is later than ${currentYear}.`,
      9,
      fields.year.label
    ));
    return { errors, warnings, fields: null };
  }

  if (fields.stateCode.kind === 'unrecognised') {
    warnings.push(makeError(
      'UNKNOWN_STATE_CODE',
      `Positions 7-8: "${fields.stateCode.value}" is not a state or office code this tool recognises.`,
      7,
      fields.stateCode.label
    ));
  }
  if (fields.ownership.meaning === null) {
    warnings.push(makeError(
      'UNKNOWN_OWNERSHIP_CODE',
      `Positions 13-15: "${fields.ownership.value}" is not an ownership code this tool recognises.`,
      13,
      fields.ownership.label
    ));
  }
  return { errors, warnings, fields };
}

/* ---------- LLPIN ---------- */

function checkLlpinStructure(value) {
  const chars = [...value];
  const hasHyphen = chars[3] === '-';

  // A space, en dash, etc. where the hyphen goes: report that one problem.
  if (!hasHyphen && chars.length === 8 && !/^[A-Z0-9]$/.test(chars[3])) {
    const withoutSeparator = [...chars.slice(0, 3), '-', ...chars.slice(4)].join('');
    return [
      makeError(
        'INVALID_SEPARATOR',
        `Position 4: only a plain hyphen may separate the letters and digits, found ${describeChar(chars[3])}.`,
        4,
        'LLPIN'
      ),
      ...checkLlpinStructure(withoutSeparator)
    ];
  }

  const expectedLength = hasHyphen ? 8 : 7;
  const errors = [];

  if (chars.length !== expectedLength) {
    errors.push(makeError(
      'WRONG_LENGTH',
      `An LLPIN is 3 letters and 4 digits (7 characters, or 8 with a hyphen); this has ${chars.length}.`
    ));
  }

  // Check every character that falls inside the expected layout.
  chars.slice(0, expectedLength).forEach((ch, i) => {
    if (hasHyphen && i === 3) return;
    const isLetterSlot = i < 3;
    const allowed = isLetterSlot ? /^[A-Z]$/ : /^[0-9]$/;
    if (!allowed.test(ch)) {
      errors.push(characterError(ch, i + 1, isLetterSlot ? 'a letter' : 'a digit', 'LLPIN'));
    }
  });
  return errors;
}

function validateLlpin(value) {
  const errors = checkLlpinStructure(value);
  if (errors.length > 0) return { errors, warnings: [], fields: null };

  const compact = value.replace('-', '');
  return {
    errors,
    warnings: [],
    fields: {
      letters: { label: 'Letter group', value: compact.slice(0, 3) },
      number: { label: 'Number', value: compact.slice(3) }
    }
  };
}

/* ---------- Entry point ---------- */

const STATUS_LABELS = {
  empty: 'Nothing to check',
  valid: 'Format OK',
  warning: 'Format OK with warnings',
  invalid: 'Invalid format'
};

const FORMAT_ONLY_NOTE =
  'Format check only. This does not confirm MCA registration. Check the record on the MCA portal.';

/**
 * @param {string} input  Raw text typed or pasted by the user.
 * @param {{currentYear?: number}} [options]  currentYear can be fixed for tests.
 */
function validateIdentifier(input, options = {}) {
  const currentYear = options.currentYear ?? new Date().getFullYear();
  const value = cleanInput(input);
  const result = {
    input: String(input ?? ''),
    normalised: value,
    type: 'UNKNOWN',
    status: 'empty',
    statusLabel: STATUS_LABELS.empty,
    fields: null,
    errors: [],
    warnings: [],
    notes: []
  };
  if (value === '') return result;

  // A pasted label such as "LLPIN: AAB-1234". Report it; do not strip it.
  const label = value.match(/^(CIN|LLPIN)(?:\s*[:#]\s*|\s+)(?=\S.{6})/);
  result.type = label ? label[1] : detectType(value);

  let checked;
  if (label) {
    checked = {
      fields: null,
      warnings: [],
      errors: [makeError('LABEL_INCLUDED', `Remove the "${label[1]}" label and keep only the number.`)]
    };
  } else if (result.type === 'CIN') {
    checked = validateCin(value, currentYear);
  } else if (result.type === 'LLPIN') {
    checked = validateLlpin(value);
  } else {
    checked = {
      fields: null,
      warnings: [],
      errors: [makeError(
        'UNKNOWN_TYPE',
        'This does not look like a CIN (21 characters) or an LLPIN (3 letters and 4 digits). ' +
          'FCRN and FLLPIN are not supported.'
      )]
    };
  }
  Object.assign(result, checked);

  if (result.errors.length > 0) result.status = 'invalid';
  else if (result.warnings.length > 0) result.status = 'warning';
  else result.status = 'valid';
  result.statusLabel = STATUS_LABELS[result.status];

  if (result.type === 'LLPIN') {
    if (result.status !== 'invalid') {
      result.normalised = `${result.fields.letters.value}-${result.fields.number.value}`;
    }
    result.notes.push('An LLPIN does not encode a state or a year of incorporation.');
  }
  if (result.normalised !== result.input) {
    // Covers trimming, uppercasing and adding the LLPIN hyphen.
    result.notes.push(`Input was normalised to "${result.normalised}".`);
  }
  result.notes.push(FORMAT_ONLY_NOTE);
  return result;
}

// Lets Node load this file for testing; browsers ignore it.
if (typeof module !== 'undefined') {
  module.exports = { validateIdentifier };
}
