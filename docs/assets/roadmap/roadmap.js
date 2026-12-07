/*
 * The calendar of the roadmap page: a library and a date in; out, the series of every library, the versions of the
 * library that is open, a line at the date, and a table of the state of each version on that date.
 *
 * LIBRARIES is the plan: for each library, its versions in order, with the month of their release, the PHP versions
 * and the Symfony versions they support. Each library starts with the versions released before December 2026 that
 * are still maintained. The rule is the one the page states under "Maintained versions": the latest
 * version receives bug and security fixes, and a version replaced by a newer one security fixes only, for six months
 * after the release that replaces it. A month that reaches the end of a period is outside it.
 *
 * Bars are placed through the --from and --to custom properties, in percent of the calendar; roadmap.css draws them.
 * Material's instant navigation replaces the content without reloading the page, so the calendar is set up each time
 * Material publishes a new document, on the element that carries data-roadmap-status.
 */
(function () {
  'use strict';

  const PLAN_START = '2026-12-01';
  const PLAN_END = '2030-12-31';
  const MONTHS_OF_SECURITY_FIXES = 6;
  const LTS = [
    ['Symfony 8.4 LTS', '2027-11'],
    ['Symfony 9.4 LTS', '2029-11'],
  ];
  const YEARS = [2026, 2027, 2028, 2029, 2030];

  const LIBRARIES = [
    {
      name: 'PKI Framework',
      versions: [
        ['1.6', '2026-08', '≥ 8.1', '6.4, 7.x, 8.x'],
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
        ['3.4', '2026-09', '≥ 8.0', '6.4, 7.1+, 8.x'],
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
        ['4.8', '2026-09', '≥ 8.1', '6.4, 7.x, 8.x'],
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
        ['4.2', '2026-08', '≥ 8.2', '7.x, 8.x'],
        ['4.3', '2026-11', '≥ 8.2', '7.x, 8.x'],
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
        ['11.5', '2026-06', '≥ 8.1', '6.4, 7.x, 8.x'],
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
        ['5.3', '2026-05', '≥ 8.2', '6.4, 7.x, 8.x'],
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
        ['3.2', '2026-01', '≥ 8.2', '6.2+, 7.x, 8.x'],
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
        ['1.5', '2026-01', '≥ 8.2', '6.4, 7.x, 8.x'],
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

  const toPoint = (isoDate) => {
    const [year, month, day] = isoDate.split('-').map(Number);
    return year * 12 + month - 1 + (day - 1) / 31;
  };

  const CALENDAR_FROM = toMonth('2026-01-01');
  const CALENDAR_TO = toMonth('2030-10-01');

  const position = (point) =>
    ((Math.min(Math.max(point, CALENDAR_FROM), CALENDAR_TO) - CALENDAR_FROM) / (CALENDAR_TO - CALENDAR_FROM)) * 100;

  const monthName = (month) =>
    new Date(Math.floor(month / 12), month % 12, 1).toLocaleDateString('en', { month: 'long', year: 'numeric' });

  const dayName = (isoDate) =>
    new Date(`${isoDate}T12:00:00`).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' });

  const majorOf = (version) => Number(version.split('.')[0]);

  const minorOf = (version) => Number(version.split('.')[1]);

  const lifecycle = (versions) =>
    versions.map(([version, wave, php, symfony], index) => {
      const next = versions[index + 1];
      const released = toMonth(`${wave}-01`);
      if (next === undefined) {
        return { version, released, php, symfony, bugFixesUntil: null, securityFixesUntil: null };
      }
      const bugFixesUntil = toMonth(`${next[1]}-01`);
      const securityFixesUntil = bugFixesUntil + MONTHS_OF_SECURITY_FIXES;
      return { version, released, php, symfony, bugFixesUntil, securityFixesUntil };
    });

  const seriesOf = (entries) => {
    const groups = [];
    entries.forEach((entry) => {
      const group = groups[groups.length - 1];
      if (group !== undefined && majorOf(group[0].version) === majorOf(entry.version)) {
        group.push(entry);
      } else {
        groups.push([entry]);
      }
    });
    return groups
      .map((group, index) => {
        const first = group[0];
        const last = group[group.length - 1];
        const following = groups[index + 1];
        const open = last.bugFixesUntil === null;
        return {
          kind: open ? 'next' : minorOf(first.version) !== 0 ? 'previous' : 'series',
          from: first.released,
          to: open ? CALENDAR_TO : following[0].released,
          label: group.length === 1 ? first.version : `${first.version} to ${last.version}`,
        };
      })
      .filter((series) => series.to > series.from);
  };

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

  const SHORT_STATUS = {
    planned: 'Planned',
    active: 'Bug and security fixes',
    security: 'Security fixes only',
    ended: 'No longer maintained',
  };

  const support = (entry) => {
    if (entry.bugFixesUntil === null) {
      return 'bug and security fixes';
    }
    const bugFixes =
      entry.bugFixesUntil > entry.released ? `bug and security fixes until ${monthName(entry.bugFixesUntil)}, ` : '';
    return `${bugFixes}security fixes until ${monthName(entry.securityFixesUntil)}`;
  };

  const element = (name, properties = {}, children = []) => {
    const node = Object.assign(document.createElement(name), properties);
    node.append(...children);
    return node;
  };

  const placed = (node, from, to) => {
    node.style.setProperty('--from', String(position(from)));
    node.style.setProperty('--to', String(position(to)));
    return node;
  };

  const at = (node, point) => {
    node.style.setProperty('--at', String(position(point)));
    return node;
  };

  const bar = (kind, from, to, properties = {}) =>
    placed(element('span', { className: `sl-calendar__bar sl-calendar__bar--${kind}`, ...properties }), from, to);

  const versionRow = (library, entry) => {
    const title =
      `${library.name} ${entry.version}: released in ${monthName(entry.released)}, PHP ${entry.php}, ` +
      `Symfony ${entry.symfony}, ${support(entry)}.`;
    const bars = [];
    if (entry.bugFixesUntil === null) {
      bars.push(bar('active sl-calendar__bar--open', entry.released, CALENDAR_TO, { title }));
    } else {
      if (entry.bugFixesUntil > entry.released) {
        bars.push(bar('active', entry.released, entry.bugFixesUntil, { title }));
      }
      bars.push(bar('security', entry.bugFixesUntil, entry.securityFixesUntil, { title }));
    }
    const end = entry.securityFixesUntil ?? CALENDAR_TO;
    const version = element('span', { className: 'sl-calendar__version', textContent: entry.version });
    bars.push(placed(version, entry.released, end));
    const label = element('span', { className: 'sl-status' });
    const row = element('div', { className: 'sl-calendar__row sl-calendar__row--version' }, [
      element('div', { className: 'sl-calendar__label' }, [label]),
      element('div', { className: 'sl-calendar__track' }, bars),
    ]);
    return { row, label, entry };
  };

  const tick = (modifier, text) =>
    element('span', { className: `sl-calendar__tick ${modifier}`.trim(), textContent: text });

  const calendar = () => {
    const libraries = LIBRARIES.map((library, index) => {
      const entries = lifecycle(library.versions);
      const versions = entries.map((entry) => versionRow(library, entry));
      const panel = element('div', { className: 'sl-calendar__versions', id: `sl-calendar-versions-${index}` }, [
        ...versions.map(({ row }) => row),
      ]);
      panel.hidden = true;
      const toggle = element('button', { type: 'button', className: 'sl-calendar__toggle', textContent: library.name });
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-controls', panel.id);
      const bars = seriesOf(entries).map((series) =>
        bar(series.kind, series.from, series.to, { textContent: series.label }),
      );
      const row = element('div', { className: 'sl-calendar__row sl-calendar__row--library' }, [
        element('div', { className: 'sl-calendar__label' }, [toggle]),
        element('div', { className: 'sl-calendar__track' }, bars),
      ]);
      return { toggle, panel, versions, group: element('div', { className: 'sl-calendar__group' }, [row, panel]) };
    });
    const marker = element('span', { className: 'sl-calendar__line sl-calendar__line--date' });
    const overlay = element('div', { className: 'sl-calendar__overlay' }, [
      ...YEARS.slice(1).map((year) => at(element('span', { className: 'sl-calendar__line' }), year * 12)),
      ...LTS.map(([, month]) =>
        at(element('span', { className: 'sl-calendar__line sl-calendar__line--lts' }), toMonth(`${month}-01`)),
      ),
    ]);
    const markerLayer = element('div', { className: 'sl-calendar__overlay sl-calendar__overlay--date' }, [marker]);
    const head = (ticks) =>
      element('div', { className: 'sl-calendar__head' }, [
        element('div', { className: 'sl-calendar__label' }),
        element('div', { className: 'sl-calendar__track' }, ticks),
      ]);
    const markerLabel = tick('sl-calendar__tick--date', '');
    const legend = element(
      'ul',
      { className: 'sl-calendar__legend' },
      [
        ['previous', 'previous series'],
        ['series', 'series'],
        ['next', 'next generation'],
        ['active', 'bug and security fixes'],
        ['security', 'security fixes only'],
      ].map(([kind, text]) =>
        element('li', {}, [element('span', { className: `sl-calendar__swatch sl-calendar__bar--${kind}` }), text]),
      ),
    );
    const root = element('div', { className: 'sl-calendar' }, [
      element('div', { className: 'sl-calendar__inner' }, [
        head(YEARS.map((year) => at(tick('', String(year)), year * 12 + 6))),
        head(LTS.map(([name, month]) => at(tick('sl-calendar__tick--lts', name), toMonth(`${month}-01`)))),
        element('div', { className: 'sl-calendar__body' }, [
          overlay,
          ...libraries.map(({ group }) => group),
          markerLayer,
        ]),
        head([markerLabel]),
      ]),
      legend,
    ]);
    return { root, libraries, marker, markerLabel };
  };

  const expand = (library, open) => {
    library.toggle.setAttribute('aria-expanded', String(open));
    library.panel.hidden = !open;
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
      ['Version', 'Release', 'PHP', 'Symfony', 'Status'],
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
    const chart = calendar();
    const result = element('div', { className: 'sl-roadmap-status__result' });
    result.setAttribute('aria-live', 'polite');

    const showDate = () => {
      const isoDate = date.value;
      const valid = /^\d{4}-\d{2}-\d{2}$/.test(isoDate);
      chart.marker.hidden = !valid;
      chart.markerLabel.hidden = !valid;
      if (!valid) {
        result.replaceChildren(element('p', { textContent: 'Choose a date.' }));
        return;
      }
      at(chart.marker, toPoint(isoDate));
      at(chart.markerLabel, toPoint(isoDate));
      chart.markerLabel.textContent = dayName(isoDate);
      if (isoDate < PLAN_START) {
        result.replaceChildren(
          element('p', {
            textContent:
              'The plan starts in December 2026. Before that date, each repository lists its maintained versions ' +
              'in RELEASES.md, or in SECURITY.md.',
          }),
        );
        return;
      }
      const month = toMonth(isoDate);
      chart.libraries.forEach(({ versions }) =>
        versions.forEach(({ label, entry }) => {
          const { kind } = statusOn(entry, month);
          label.className = `sl-status sl-status--${kind}`;
          label.textContent = SHORT_STATUS[kind];
        }),
      );
      const heading = element('p', { className: 'sl-roadmap-status__date', textContent: `On ${dayName(isoDate)}` });
      const body = library.value === '' ? overviewTable(month) : libraryTable(LIBRARIES[Number(library.value)], month);
      const notes =
        isoDate > PLAN_END ? [element('p', { textContent: 'The plan ends with the waves of December 2029.' })] : [];
      result.replaceChildren(heading, body, ...notes);
    };

    const showLibrary = () => {
      chart.libraries.forEach((entry, index) => expand(entry, String(index) === library.value));
      showDate();
    };

    chart.libraries.forEach((entry) =>
      entry.toggle.addEventListener('click', () => expand(entry, entry.panel.hidden)),
    );
    form.addEventListener('submit', (event) => event.preventDefault());
    library.addEventListener('change', showLibrary);
    date.addEventListener('input', showDate);
    container.replaceChildren(form, chart.root, result);
    showLibrary();
  };

  if (typeof document$ !== 'undefined') {
    document$.subscribe(setUp);
  } else {
    document.addEventListener('DOMContentLoaded', setUp);
  }
})();
