/*
 * Page behaviour. All validation is done by validateIdentifier() in script.js.
 * User input only reaches the page through textContent, never innerHTML.
 */
'use strict';

(function () {
  const MAX_ENTRIES = 10000;
  const PAGE_SIZE = 100;
  const MAX_MESSAGES = 10; // per row, on screen
  const MAX_SHOWN_CHARS = 60; // very long input is shortened on screen

  const EXAMPLE = [
    'U72900MH2016PTC281055',
    '  l17110mh1973plc019786  ',
    'U72900UW2026PTC000001',
    'U72900ZZ2016XYZ281055',
    'U729O0MH2016PTC281055',
    'U72900MH2099PTC281055',
    'U72900MH2016PTC28105',
    'aab1234',
    'AAB-1234',
    'AAC-12O4',
    'U72900MH2016PTC281055'
  ].join('\n');

  /* ---------- Data (no DOM) ---------- */

  // Split the text, validate each entry and mark repeats.
  function parseEntries(text) {
    const parts = text.replace(/(\r\n|\r|\n)$/, '').split(/\r\n|[\r\n\u2028\u2029,\t]/);
    const filled = parts.filter((part) => part.trim() !== '');
    const blanks = text === '' ? 0 : parts.length - filled.length;

    if (filled.length > MAX_ENTRIES) {
      return { entries: [], blanks, tooMany: filled.length };
    }

    const firstSeen = new Map();
    const entries = filled.map((raw, index) => {
      const result = validateIdentifier(raw);
      const number = index + 1;
      const duplicateOf = firstSeen.get(result.normalised) ?? null;
      if (duplicateOf === null) firstSeen.set(result.normalised, number);
      return { number, duplicateOf, result };
    });
    return { entries, blanks, tooMany: 0 };
  }

  function countEntries(entries) {
    const counts = { total: entries.length, valid: 0, warning: 0, invalid: 0, duplicate: 0, CIN: 0, LLPIN: 0, UNKNOWN: 0 };
    for (const { duplicateOf, result } of entries) {
      counts[result.status] += 1;
      counts[result.type] += 1;
      if (duplicateOf !== null) counts.duplicate += 1;
    }
    return counts;
  }

  // Plain-language labels for display. script.js decides which codes are recognised.
  const COMPANY_TYPES = {
    PLC: 'Public company',
    PTC: 'Private company',
    OPC: 'One Person Company',
    GOI: 'Government company (Union)',
    SGC: 'Government company (State)',
    FLC: 'Public company (foreign)',
    FTC: 'Private company (foreign)',
    NPL: 'Not-for-profit company',
    GAP: 'Public guarantee and association company',
    GAT: 'Private guarantee and association company',
    ULL: 'Public unlimited company',
    ULT: 'Private unlimited company'
  };
  const ENTITY = { CIN: 'Company', LLPIN: 'LLP', UNKNOWN: 'Unknown' };

  // What the identifier means, as [label, value] pairs.
  function meanings(result) {
    if (!result.fields) return [];
    if (result.type === 'LLPIN') {
      return [['State', 'Not encoded in an LLPIN'], ['Year', 'Not encoded in an LLPIN']];
    }
    const { listingStatus, stateCode, year, ownership } = result.fields;
    let state = `Not recognised (${stateCode.value})`;
    if (stateCode.kind === 'state') state = stateCode.meaning;
    if (stateCode.kind === 'office') state = `Not given (code is for ${stateCode.meaning})`;
    return [
      ['Listing', listingStatus.value === 'L' ? 'Listed' : 'Unlisted'],
      ['State', state],
      ['Incorporated', year.value],
      ['Company type', COMPANY_TYPES[ownership.value] ?? `Not recognised (${ownership.value})`]
    ];
  }

  // Quote every cell and stop spreadsheets treating input as a formula.
  function csvCell(value) {
    let text = String(value ?? '');
    if (/^\s*[=+\-@]/.test(text) || /^[\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  }

  function toCsv(entries) {
    const fieldColumns = [
      ['Listing status', 'listingStatus'], ['Industry code', 'industryCode'],
      ['State or office code', 'stateCode'], ['Year', 'year'], ['Ownership code', 'ownership'],
      ['Registration number', 'registrationNumber'], ['LLPIN letters', 'letters'], ['LLPIN number', 'number']
    ];
    const header = [
      'Entry', 'Input', 'Normalised value', 'Type', 'Status', 'Duplicate of',
      'Entity', 'Listing', 'State', 'Incorporated', 'Company type',
      ...fieldColumns.map(([title]) => title),
      'State or office meaning', 'State or office kind', 'State or office source',
      'Ownership meaning', 'Ownership source', 'Messages'
    ];
    const lines = entries.map(({ number, duplicateOf, result }) => {
      const fields = result.fields ?? {};
      const plain = new Map(meanings(result));
      return [
        number, result.input, result.normalised, result.type, result.statusLabel, duplicateOf,
        ENTITY[result.type], plain.get('Listing'), plain.get('State'),
        plain.get('Incorporated') ?? plain.get('Year'), plain.get('Company type'),
        ...fieldColumns.map(([, key]) => fields[key]?.value),
        fields.stateCode?.meaning, fields.stateCode?.kind, fields.stateCode?.source,
        fields.ownership?.meaning, fields.ownership?.source,
        [...result.errors, ...result.warnings].map((item) => item.message).concat(result.notes).join(' | ')
      ];
    });
    return [header, ...lines].map((line) => line.map(csvCell).join(',')).join('\r\n');
  }

  // Exposed so tests.html can check the list handling.
  window.CheckerUI = { parseEntries, countEntries, toCsv, MAX_ENTRIES };

  const form = document.getElementById('check-form');
  if (!form) return; // loaded by the test page

  /* ---------- Page ---------- */

  const byId = (id) => document.getElementById(id);
  const input = byId('input');
  const message = byId('message');
  const rows = byId('rows');
  const statusButtons = [...document.querySelectorAll('[data-status]')];

  const state = { entries: [], status: 'all', page: 0 };

  // Create an element. Text is always inserted as text, never as HTML.
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Show control and direction-changing characters as a mark, so pasted text
  // cannot reorder or hide what is on screen.
  function visible(text) {
    return text.replace(/[\p{Cc}\p{Cf}]/gu, '␣');
  }

  function shorten(raw) {
    const text = visible(raw);
    const chars = [...text];
    return chars.length > MAX_SHOWN_CHARS ? `${chars.slice(0, MAX_SHOWN_CHARS).join('')}…` : text;
  }

  function showMessage(text, kind) {
    message.textContent = text;
    message.className = `notice notice-${kind}`;
    message.hidden = text === '';
  }

  const BADGES = {
    valid: ['✓', 'Format OK'],
    warning: ['!', 'Warning'],
    invalid: ['✕', 'Invalid']
  };

  function badge(status) {
    const [symbol, label] = BADGES[status];
    const node = el('span', `badge badge-${status}`);
    const icon = el('span', '', symbol);
    icon.setAttribute('aria-hidden', 'true');
    node.append(icon, ` ${label}`);
    return node;
  }

  // The row's answer: the meaning if the format is usable, and what is wrong.
  function summaryContent(result) {
    const box = el('div', 'summary-cell');
    const facts = meanings(result);
    if (facts.length) {
      const list = el('dl', 'facts');
      facts.forEach(([label, value]) => {
        const item = el('div');
        item.append(el('dt', '', label), el('dd', '', value));
        list.append(item);
      });
      box.append(list);
    }
    const problems = result.errors.concat(result.warnings);
    problems.slice(0, 3).forEach((item) => box.append(el('p', `problem problem-${result.status}`, item.message)));
    if (problems.length > 3) box.append(el('p', 'help', `${problems.length - 3} more under Details.`));
    return box;
  }

  // The identifier with each faulty character highlighted.
  function markedValue(result) {
    const bad = new Set(result.errors.concat(result.warnings).flatMap((item) => {
      if (item.position === null) return [];
      if (item.code === 'FUTURE_YEAR') return [9, 10, 11, 12];
      if (item.code === 'UNKNOWN_STATE_CODE') return [7, 8];
      if (item.code === 'UNKNOWN_OWNERSHIP_CODE') return [13, 14, 15];
      return [item.position];
    }));
    const node = el('p', 'marked');
    [...result.normalised].slice(0, MAX_SHOWN_CHARS).forEach((ch, i) => {
      const visible = /^[!-~]$/.test(ch) ? ch : '␣';
      const cell = el('span', bad.has(i + 1) ? 'char bad' : 'char');
      cell.append(el('b', '', visible), el('small', '', String(i + 1)));
      node.append(cell);
    });
    return node;
  }

  function messageList(title, items, className) {
    const box = el('div', className);
    const list = el('ul');
    items.slice(0, MAX_MESSAGES).forEach((text) => list.append(el('li', '', text)));
    if (items.length > MAX_MESSAGES) list.append(el('li', '', `${items.length - MAX_MESSAGES} more not shown.`));
    box.append(el('h3', '', title), list);
    return box;
  }

  function fieldList(result) {
    const grid = el('dl', 'fields');
    for (const [key, field] of Object.entries(result.fields)) {
      const item = el('div');
      const position = field.start ? ` · ${field.start === field.end ? field.start : `${field.start}–${field.end}`}` : '';
      const value = el('dd');
      value.append(el('code', '', field.value));
      if (field.meaning) value.append(el('span', '', field.meaning));
      else if (key === 'stateCode') value.append(el('span', '', 'Not recognised'));
      else if (key === 'ownership') value.append(el('span', '', 'Not recognised'));
      if (field.source) value.append(el('small', '', `Source: ${field.source}`));
      item.append(el('dt', '', `${field.label}${position}`), value);
      grid.append(item);
    }
    return grid;
  }

  function detailContent({ result }) {
    const box = el('div', 'detail');
    box.append(markedValue(result));
    if (result.errors.length) box.append(messageList('Errors', result.errors.map((e) => e.message), 'messages errors'));
    if (result.warnings.length) box.append(messageList('Warnings', result.warnings.map((w) => w.message), 'messages warnings'));
    if (result.fields) box.append(fieldList(result));
    // Only a note that repeats very long input needs shortening.
    const notes = result.notes.map((note) => (note.length > 200 ? shorten(note) : visible(note)));
    box.append(messageList('Notes', notes, 'messages'));
    return box;
  }

  function cell(label, ...children) {
    const td = el('td');
    td.dataset.label = label;
    td.append(...children);
    return td;
  }

  function appendRows(entry, open) {
    const { number, duplicateOf, result } = entry;
    const row = el('tr', `row row-${result.status}`);
    const detailRow = el('tr', 'detail-row');
    const detailCell = el('td');
    detailCell.colSpan = 6;
    detailRow.id = `detail-${number}`;
    detailRow.append(detailCell);

    const identifier = [el('code', 'identifier', shorten(result.normalised))];
    if (duplicateOf !== null) identifier.push(el('span', 'tag', `Duplicate of entry ${duplicateOf}`));

    const toggle = el('button', 'button small');
    toggle.type = 'button';
    toggle.setAttribute('aria-controls', detailRow.id);
    const setOpen = (value) => {
      if (value && !detailCell.firstChild) detailCell.append(detailContent(entry));
      detailRow.hidden = !value;
      toggle.textContent = value ? 'Hide' : 'Details';
      toggle.setAttribute('aria-expanded', String(value));
      toggle.setAttribute('aria-label', `${value ? 'Hide' : 'Show'} details for entry ${number}`);
    };
    toggle.addEventListener('click', () => setOpen(detailRow.hidden));
    setOpen(open);

    row.append(
      cell('Entry', String(number)),
      cell('Identifier', ...identifier),
      cell('Entity', ENTITY[result.type]),
      cell('Status', badge(result.status)),
      cell('Meaning', summaryContent(result)),
      cell('', toggle)
    );
    rows.append(row, detailRow);
  }

  function filteredEntries() {
    const query = byId('search').value.trim().toLowerCase();
    const type = byId('type-filter').value;
    const duplicatesOnly = byId('duplicates-only').checked;
    return state.entries.filter(({ duplicateOf, result }) => {
      if (state.status !== 'all' && result.status !== state.status) return false;
      if (type !== 'all' && result.type !== type) return false;
      if (duplicatesOnly && duplicateOf === null) return false;
      if (!query) return true;
      const searchable = [
        result.input, result.normalised,
        result.type === 'LLPIN' ? result.normalised.replace('-', '') : '',
        ...Object.values(result.fields ?? {}).map((field) => field.meaning),
        ENTITY[result.type],
        ...meanings(result).map(([, value]) => value),
        ...result.errors.concat(result.warnings).map((item) => item.message)
      ].join(' ').toLowerCase();
      return searchable.includes(query);
    });
  }

  function renderTable() {
    const matches = filteredEntries();
    const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
    state.page = Math.min(state.page, pages - 1);
    const visible = matches.slice(state.page * PAGE_SIZE, (state.page + 1) * PAGE_SIZE);

    rows.replaceChildren();
    visible.forEach((entry) => appendRows(entry, state.entries.length === 1));

    byId('showing').textContent = `${matches.length} of ${state.entries.length} entries match.`;
    byId('no-match').hidden = matches.length > 0;
    document.querySelector('.table-box').hidden = matches.length === 0;
    byId('export').disabled = matches.length === 0;
    byId('pager').hidden = pages === 1;
    byId('page-label').textContent = `Page ${state.page + 1} of ${pages}`;
    byId('previous').disabled = state.page === 0;
    byId('next').disabled = state.page === pages - 1;
  }

  function resetFilters() {
    state.status = 'all';
    state.page = 0;
    byId('search').value = '';
    byId('type-filter').value = 'all';
    byId('duplicates-only').checked = false;
    statusButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.status === 'all')));
  }

  function clearResults() {
    state.entries = [];
    resetFilters();
    rows.replaceChildren();
    byId('results').hidden = true;
    byId('empty-state').hidden = false;
  }

  function validate() {
    const { entries, blanks, tooMany } = parseEntries(input.value);
    clearResults();
    showMessage('', 'info');

    if (tooMany) {
      showMessage(`${tooMany.toLocaleString('en-IN')} entries is above the limit of 10,000. Nothing was processed. Split the list and try again.`, 'error');
      return;
    }
    if (entries.length === 0) {
      showMessage('Enter at least one CIN or LLPIN.', 'error');
      input.focus();
      return;
    }

    state.entries = entries;
    const counts = countEntries(entries);
    for (const key of ['total', 'valid', 'warning', 'invalid', 'duplicate']) {
      byId(`count-${key}`).textContent = counts[key].toLocaleString('en-IN');
    }
    byId('breakdown').textContent =
      `CIN ${counts.CIN} · LLPIN ${counts.LLPIN} · Unknown type ${counts.UNKNOWN} · Blank entries skipped ${blanks}`;
    byId('results').hidden = false;
    byId('empty-state').hidden = true;
    renderTable();
    byId('results').scrollIntoView({ block: 'nearest' });
  }

  function exportCsv() {
    // The BOM helps Excel read UTF-8.
    const blob = new Blob(['\uFEFF', toCsv(filteredEntries())], { type: 'text/csv;charset=utf-8' });
    const link = el('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'cin-llpin-results.csv';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  /* ---------- Events ---------- */

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    validate();
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      validate();
    }
  });

  input.addEventListener('input', () => {
    if (state.entries.length) showMessage('The list has changed. Select Validate to update the results.', 'info');
    else showMessage('', 'info');
  });

  byId('clear').addEventListener('click', () => {
    input.value = '';
    showMessage('', 'info');
    clearResults();
    input.focus();
  });

  byId('example').addEventListener('click', () => {
    const hasOwnList = input.value.trim() !== '' && input.value !== EXAMPLE;
    if (hasOwnList && !window.confirm('Replace your list with the example?')) return;
    input.value = EXAMPLE;
    validate();
  });

  statusButtons.forEach((button) => {
    button.addEventListener('click', () => {
      state.status = button.dataset.status;
      state.page = 0;
      statusButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      renderTable();
    });
  });

  for (const id of ['search', 'type-filter', 'duplicates-only']) {
    byId(id).addEventListener('input', () => {
      state.page = 0;
      renderTable();
    });
  }

  function changePage(step) {
    state.page += step;
    renderTable();
    byId('showing').scrollIntoView(); // start the new page at its top
  }
  byId('previous').addEventListener('click', () => changePage(-1));
  byId('next').addEventListener('click', () => changePage(1));
  byId('export').addEventListener('click', exportCsv);
})();
