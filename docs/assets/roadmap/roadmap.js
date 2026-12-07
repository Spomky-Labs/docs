/*
 * The status selector of the roadmap page: a library and a date in, the state of each version of the plan out.
 *
 * LIBRARIES is the plan: for each library, its versions in order, with the month of their wave, the PHP versions
 * and the Symfony versions they support. The rule is the one the page states under "Maintained versions": the latest
 * version receives bug and security fixes; the version before it security fixes only, until the release that
 * follows the next one and for at most twelve months; the last minor version of a major version security fixes for
 * twelve months after the next major version. A month that reaches the end of a period is outside it.
 *
 * The styles are in roadmap.css. Material's instant navigation replaces the content without reloading the page, so
 * the selector is set up each time Material publishes a new document, on the element that carries
 * data-roadmap-status.
 */
(function () {
  'use strict';

  const PLAN_START = '2026-12-01';
  const PLAN_END = '2030-12-31';
  const MONTHS_OF_SECURITY_FIXES = 12;

  const LIBRARIES = [
    {
      name: 'PKI Framework',
      versions: [
        ['1.7', '2026-12', '≥ 8.1', '6.4, 7.x, 8.x'],
        ['2.0', '2027-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['2.1', '2028-06', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['2.2', '2028-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['2.3', '2029-06', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['2.4', '2029-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['3.0', '2029-12', 'as Symfony 10', '8.4, 9.4, 10.x'],
      ],
    },
    {
      name: 'CBOR PHP',
      versions: [
        ['3.5', '2026-12', '≥ 8.0', '6.4, 7.1+, 8.x'],
        ['4.0', '2027-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['4.1', '2028-06', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['4.2', '2028-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['4.3', '2029-06', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['4.4', '2029-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['5.0', '2029-12', 'as Symfony 10', '8.4, 9.4, 10.x'],
      ],
    },
    {
      name: 'COSE',
      versions: [
        ['4.9', '2026-12', '≥ 8.1', '6.4, 7.x, 8.x'],
        ['5.0', '2027-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['5.1', '2028-06', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['5.2', '2028-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['5.3', '2029-06', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['5.4', '2029-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['6.0', '2029-12', 'as Symfony 10', '8.4, 9.4, 10.x'],
      ],
    },
    {
      name: 'JWT Framework',
      versions: [
        ['4.4', '2026-12', '≥ 8.2', '7.x, 8.x'],
        ['5.0', '2026-12', '≥ 8.4', '7.4, 8.x'],
        ['5.1', '2027-06', '≥ 8.4', '7.4, 8.x'],
        ['5.2', '2027-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['5.3', '2028-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['5.4', '2029-12', '≥ 8.4', '8.4, 9.x'],
        ['6.0', '2029-12', 'as Symfony 10', '8.4, 9.4, 10.x'],
      ],
    },
    {
      name: 'OTPHP',
      versions: [
        ['11.6', '2026-12', '≥ 8.1', '6.4, 7.x, 8.x'],
        ['12.0', '2027-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['12.1', '2028-06', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['12.2', '2028-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['12.3', '2029-06', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['12.4', '2029-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['13.0', '2029-12', 'as Symfony 10', '8.4, 9.4, 10.x'],
      ],
    },
    {
      name: 'WebAuthn Framework',
      versions: [
        ['5.4', '2026-12', '≥ 8.2', '6.4, 7.x, 8.x'],
        ['6.0', '2026-12', '≥ 8.4', '7.4, 8.x'],
        ['6.1', '2027-06', '≥ 8.4', '7.4, 8.x'],
        ['6.2', '2027-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['6.3', '2028-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['6.4', '2029-12', '≥ 8.4', '8.4, 9.x'],
        ['7.0', '2029-12', 'as Symfony 10', '8.4, 9.4, 10.x'],
      ],
    },
    {
      name: 'Web Push Framework',
      versions: [
        ['3.3', '2026-12', '≥ 8.2', '6.4, 7.x, 8.x'],
        ['4.0', '2027-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['4.1', '2028-06', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['4.2', '2028-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['4.3', '2029-06', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['4.4', '2029-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['5.0', '2029-12', 'as Symfony 10', '8.4, 9.4, 10.x'],
      ],
    },
    {
      name: 'PWA Bundle',
      versions: [
        ['1.6', '2026-12', '≥ 8.2', '6.4, 7.x, 8.x'],
        ['2.0', '2027-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['2.1', '2028-06', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['2.2', '2028-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['2.3', '2029-06', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['2.4', '2029-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['3.0', '2029-12', 'as Symfony 10', '8.4, 9.4, 10.x'],
      ],
    },
    {
      name: 'Access Control Framework',
      versions: [
        ['1.0', '2026-12', '≥ 8.4', '8.1+'],
        ['1.1', '2027-06', '≥ 8.4', '8.1+'],
        ['1.2', '2027-12', '≥ 8.4', '8.4, 9.x'],
        ['1.3', '2028-12', '≥ 8.4', '8.4, 9.x'],
        ['1.4', '2029-12', '≥ 8.4', '8.4, 9.x'],
        ['2.0', '2029-12', 'as Symfony 10', '9.4, 10.x'],
      ],
    },
  ];

  const toMonth = (isoDate) => {
    const [year, month] = isoDate.split('-').map(Number);
    return year * 12 + month - 1;
  };

  const monthName = (month) =>
    new Date(Math.floor(month / 12), month % 12, 1).toLocaleDateString('en', { month: 'long', year: 'numeric' });

  const dayName = (isoDate) =>
    new Date(`${isoDate}T12:00:00`).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' });

  const majorOf = (version) => Number(version.split('.')[0]);

  const lifecycle = (versions) =>
    versions.map(([version, wave, php, symfony], index) => {
      const next = versions[index + 1];
      const afterNext = versions[index + 2];
      const released = toMonth(`${wave}-01`);
      if (next === undefined) {
        return { version, released, php, symfony, bugFixesUntil: null, securityFixesUntil: null };
      }
      const bugFixesUntil = toMonth(`${next[1]}-01`);
      const cap = bugFixesUntil + MONTHS_OF_SECURITY_FIXES;
      const lastOfMajor = majorOf(next[0]) > majorOf(version);
      const securityFixesUntil =
        lastOfMajor || afterNext === undefined ? cap : Math.min(toMonth(`${afterNext[1]}-01`), cap);
      return { version, released, php, symfony, bugFixesUntil, securityFixesUntil };
    });

  const statusOn = (entry, month) => {
    if (month < entry.released) {
      return { kind: 'planned', text: `Planned for ${monthName(entry.released)}` };
    }
    if (entry.bugFixesUntil === null) {
      return { kind: 'active', text: 'Bug and security fixes' };
    }
    if (month < entry.bugFixesUntil) {
      return { kind: 'active', text: `Bug and security fixes until ${monthName(entry.bugFixesUntil)}` };
    }
    if (month < entry.securityFixesUntil) {
      return { kind: 'security', text: `Security fixes only, until ${monthName(entry.securityFixesUntil)}` };
    }
    return { kind: 'ended', text: `No longer maintained since ${monthName(entry.securityFixesUntil)}` };
  };

  const element = (name, properties = {}, children = []) => {
    const node = Object.assign(document.createElement(name), properties);
    node.append(...children);
    return node;
  };

  const statusCell = (status) =>
    element('td', {}, [
      element('span', { className: `sl-status sl-status--${status.kind}`, textContent: status.text }),
    ]);

  const table = (headers, rows) =>
    element('table', {}, [
      element('thead', {}, [element('tr', {}, headers.map((header) => element('th', { textContent: header })))]),
      element('tbody', {}, rows),
    ]);

  const libraryTable = (library, month) =>
    table(
      ['Version', 'Wave', 'PHP', 'Symfony', 'Status'],
      lifecycle(library.versions)
        .reverse()
        .map((entry) =>
          element('tr', {}, [
            element('td', { textContent: entry.version }),
            element('td', { textContent: monthName(entry.released) }),
            element('td', { textContent: entry.php }),
            element('td', { textContent: entry.symfony }),
            statusCell(statusOn(entry, month)),
          ]),
        ),
    );

  const overviewTable = (month) =>
    table(
      ['Library', 'Bug and security fixes', 'Security fixes only', 'No longer maintained'],
      LIBRARIES.map((library) => {
        const entries = lifecycle(library.versions).map((entry) => ({ entry, status: statusOn(entry, month) }));
        const list = (kind, withEnd) =>
          entries
            .filter(({ status }) => status.kind === kind)
            .map(({ entry }) => {
              const end = kind === 'active' ? entry.bugFixesUntil : entry.securityFixesUntil;
              return withEnd && end !== null ? `${entry.version}, until ${monthName(end)}` : entry.version;
            })
            .join('; ') || '—';
        return element('tr', {}, [
          element('td', { textContent: library.name }),
          element('td', { textContent: list('active', true) }),
          element('td', { textContent: list('security', true) }),
          element('td', { textContent: list('ended', false) }),
        ]);
      }),
    );

  const render = (result, libraryIndex, isoDate) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
      result.replaceChildren(element('p', { textContent: 'Choose a date.' }));
      return;
    }
    if (isoDate < PLAN_START) {
      result.replaceChildren(
        element('p', {
          textContent:
            'The plan starts in December 2026. Before that date, each repository lists its maintained versions in ' +
            'RELEASES.md, or in SECURITY.md.',
        }),
      );
      return;
    }
    const month = toMonth(isoDate);
    const heading = element('p', { className: 'sl-roadmap-status__date', textContent: `On ${dayName(isoDate)}` });
    const body = libraryIndex === '' ? overviewTable(month) : libraryTable(LIBRARIES[Number(libraryIndex)], month);
    const notes =
      isoDate > PLAN_END ? [element('p', { textContent: 'The plan ends with the waves of December 2029.' })] : [];
    result.replaceChildren(heading, body, ...notes);
  };

  const today = () => {
    const now = new Date();
    const pad = (value) => String(value).padStart(2, '0');
    const iso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    return iso < PLAN_START ? PLAN_START : iso;
  };

  const setUp = () => {
    const container = document.querySelector('[data-roadmap-status]');
    if (container === null || container.dataset.ready === 'true') {
      return;
    }
    container.dataset.ready = 'true';
    const library = element('select', { name: 'library' }, [
      element('option', { value: '', textContent: 'All libraries' }),
      ...LIBRARIES.map((entry, index) => element('option', { value: String(index), textContent: entry.name })),
    ]);
    const date = element('input', { type: 'date', name: 'date', min: PLAN_START, max: PLAN_END, value: today() });
    const form = element('form', { className: 'sl-roadmap-status__form' }, [
      element('label', {}, [element('span', { textContent: 'Library' }), library]),
      element('label', {}, [element('span', { textContent: 'Date' }), date]),
    ]);
    const result = element('div', { className: 'sl-roadmap-status__result' });
    result.setAttribute('aria-live', 'polite');
    const update = () => render(result, library.value, date.value);
    form.addEventListener('submit', (event) => event.preventDefault());
    library.addEventListener('change', update);
    date.addEventListener('input', update);
    container.replaceChildren(form, result);
    update();
  };

  if (typeof document$ !== 'undefined') {
    document$.subscribe(setUp);
  } else {
    document.addEventListener('DOMContentLoaded', setUp);
  }
})();
