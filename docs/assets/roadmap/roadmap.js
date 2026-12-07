/*
 * The calendar of the roadmap page: a library and a date in; out, the series of every library, the versions of the
 * library that is open, a line at the date, and a table of the state of each version on that date.
 *
 * LIBRARIES gives, for each library, its versions until December 2029 in order, with the month of their release, the
 * PHP versions and the Symfony versions they support. Each library starts with the versions released before
 * December 2026 that are still maintained. The later versions follow the rhythm the page describes, two years at a
 * time from the major version of December 2029: x.1 in June, x.2 in December, x.3 in June, then x.4 and (x+1).0 in
 * December. They support the PHP and Symfony versions of the major version of December 2029, one Symfony major
 * version higher every two years; x.1 to x.3 support the same versions as x.0, and x.4 drops the Symfony LTS that
 * reaches its end of life in the November before it, four years after its release.
 *
 * The maintenance rule is the one the page states under "Maintained versions": the latest version receives bug and
 * security fixes, and a version replaced by a newer one security fixes only, for six months after the release that
 * replaces it. A month that reaches the end of a period is outside it.
 *
 * A library with rhythm: false is outside the rhythm: it has no version beyond the ones LIBRARIES gives, and its
 * latest version is maintained with no end date planned. monthsOfSecurityFixes replaces the six months for a library
 * whose replaced versions get fewer, none for a 0.x version.
 *
 * The calendar shows five years, from two years before the chosen date, and never starts before 2026. Bars are placed
 * through the --from and --to custom properties, in percent of those five years; roadmap.css draws them. Material's
 * instant navigation replaces the content without reloading the page, so the calendar is set up each time Material
 * publishes a new document, on the element that carries data-roadmap-status.
 */
(function () {
  'use strict';

  const PLAN_START = '2026-12-01';
  const LAST_DATE = '9999-12-31';
  const FIRST_YEAR = 2026;
  const YEARS_SHOWN = 5;
  const YEARS_SHOWN_BEFORE = 2;
  const MONTHS_OF_SECURITY_FIXES = 6;
  const FIRST_LTS = { year: 2027, symfony: 8 };
  const YEARS_OF_LTS_SUPPORT = 4;
  const NOVEMBER = 10;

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
        ['2.4', '2029-12', '≥ 8.4', '8.4, 9.x'],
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
        ['4.4', '2029-12', '≥ 8.4', '8.4, 9.x'],
        ['5.0', '2029-12', 'as Symfony 10', '8.4, 9.4, 10.x'],
      ],
    },
    {
      name: 'CBOR Bundle',
      rhythm: false,
      versions: [
        ['3.1', '2026-08', '≥ 8.0', '5.3+, 6.x, 7.x'],
        ['3.2', '2026-12', '≥ 8.3', '6.4, 7.x, 8.x'],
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
        ['5.4', '2029-12', '≥ 8.4', '8.4, 9.x'],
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
        ['12.4', '2029-12', '≥ 8.4', '8.4, 9.x'],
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
        ['3.3', '2026-12', '≥ 8.2', '6.2+, 7.x, 8.x'],
        ['4.0', '2027-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['4.1', '2028-06', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['4.2', '2028-12', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['4.3', '2029-06', '≥ 8.4', '7.4, 8.4, 9.x'],
        ['4.4', '2029-12', '≥ 8.4', '8.4, 9.x'],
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
        ['2.4', '2029-12', '≥ 8.4', '8.4, 9.x'],
        ['3.0', '2029-12', 'as Symfony 10', '8.4, 9.4, 10.x'],
      ],
    },
    {
      name: 'AES Key Wrap',
      rhythm: false,
      versions: [['7.0', '2021-12', '≥ 8.0', '—']],
    },
    {
      name: 'DBSC Bundle',
      rhythm: false,
      monthsOfSecurityFixes: 0,
      versions: [
        ['0.3', '2026-06', '≥ 8.2', '7.4, 8.x'],
        ['0.4', '2026-12', '≥ 8.2', '7.4, 8.x'],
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

  const monthName = (month) =>
    new Date(Math.floor(month / 12), month % 12, 1).toLocaleDateString('en', { month: 'long', year: 'numeric' });

  const dayName = (isoDate) =>
    new Date(`${isoDate}T12:00:00`).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' });

  const majorOf = (version) => Number(version.split('.')[0]);

  const minorOf = (version) => Number(version.split('.')[1]);

  const laterPhp = (php, cycles) =>
    php.replace(/Symfony (\d+)/, (text, major) => `Symfony ${Number(major) + cycles}`);

  const laterSymfony = (symfony, cycles) => symfony.replace(/\d+(?=\.)/g, (major) => String(Number(major) + cycles));

  const withoutLtsEndingIn = (symfony, year) => {
    const ended = `${FIRST_LTS.symfony + (year - YEARS_OF_LTS_SUPPORT - FIRST_LTS.year) / 2}.4`;
    return symfony
      .split(', ')
      .filter((version) => version !== ended)
      .join(', ');
  };

  /*
   * The planned versions of the library, then the versions its rhythm gives, until one is released after the month
   * until: every version released before that month then has a successor.
   */
  const versionsOf = (library, until) => {
    const versions = [...library.versions];
    if (library.rhythm === false) {
      return versions;
    }
    const [lastPlanned, lastWave, php, symfony] = versions[versions.length - 1];
    const firstMajor = majorOf(lastPlanned);
    const firstYear = Number(lastWave.slice(0, 4));
    for (let cycle = 0; toMonth(versions[versions.length - 1][1]) <= until; cycle += 1) {
      const major = firstMajor + cycle;
      const year = firstYear + 2 * cycle;
      const supported = [laterPhp(php, cycle), laterSymfony(symfony, cycle)];
      versions.push(
        [`${major}.1`, `${year + 1}-06`, ...supported],
        [`${major}.2`, `${year + 1}-12`, ...supported],
        [`${major}.3`, `${year + 2}-06`, ...supported],
        [`${major}.4`, `${year + 2}-12`, supported[0], withoutLtsEndingIn(supported[1], year + 2)],
        [`${major + 1}.0`, `${year + 2}-12`, laterPhp(php, cycle + 1), laterSymfony(symfony, cycle + 1)],
      );
    }
    return versions;
  };

  const lifecycle = (library, versions) =>
    versions.map(([version, wave, php, symfony], index) => {
      const next = versions[index + 1];
      const released = toMonth(wave);
      if (next === undefined) {
        const end = library.rhythm === false ? Infinity : null;
        return { version, released, php, symfony, bugFixesUntil: end, securityFixesUntil: end };
      }
      const bugFixesUntil = toMonth(next[1]);
      const securityFixesUntil = bugFixesUntil + (library.monthsOfSecurityFixes ?? MONTHS_OF_SECURITY_FIXES);
      return { version, released, php, symfony, bugFixesUntil, securityFixesUntil };
    });

  /*
   * One bar per major version, from its first release to the first release of the next major version. The last group
   * has no next major version; versionsOf() places it after the calendar, so it is left out, unless the library is
   * outside the rhythm: its last group then runs with no end.
   */
  const seriesOf = (library, entries) => {
    const groups = [];
    entries.forEach((entry) => {
      const group = groups[groups.length - 1];
      if (group !== undefined && majorOf(group[0].version) === majorOf(entry.version)) {
        group.push(entry);
      } else {
        groups.push([entry]);
      }
    });
    return (library.rhythm === false ? groups : groups.slice(0, -1)).map((group, index) => {
      const first = group[0];
      const last = group[group.length - 1];
      return {
        kind: minorOf(first.version) === 0 ? 'series' : 'previous',
        from: first.released,
        to: groups[index + 1]?.[0].released ?? Infinity,
        label: group.length === 1 ? first.version : `${first.version} to ${last.version}`,
      };
    });
  };

  const rangeOf = (isoDate) => {
    const first = Math.max(FIRST_YEAR, Number(isoDate.slice(0, 4)) - YEARS_SHOWN_BEFORE);
    const years = Array.from({ length: YEARS_SHOWN }, (unused, index) => first + index);
    return { years, from: first * 12, to: (first + YEARS_SHOWN) * 12 };
  };

  const ltsOf = (range) =>
    range.years
      .filter((year) => year >= FIRST_LTS.year && (year - FIRST_LTS.year) % 2 === 0)
      .map((year) => [`Symfony ${FIRST_LTS.symfony + (year - FIRST_LTS.year) / 2}.4 LTS`, year * 12 + NOVEMBER]);

  const shown = (from, to, range) => to > from && to > range.from && from < range.to;

  /*
   * The series and the versions of the library that the calendar shows: those that are released or maintained
   * during its five years.
   */
  const timelineOf = (library, range) => {
    const entries = lifecycle(library, versionsOf(library, range.to));
    return {
      series: seriesOf(library, entries).filter((series) => shown(series.from, series.to, range)),
      entries: entries.filter((entry) => shown(entry.released, entry.securityFixesUntil, range)),
    };
  };

  const statusOn = (entry, month) => {
    if (month < entry.released) {
      return { kind: 'planned', text: `Planned for ${monthName(entry.released)}` };
    }
    if (entry.bugFixesUntil === Infinity) {
      return { kind: 'active', text: 'Bug and security fixes, no end date planned' };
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
    if (entry.bugFixesUntil === Infinity) {
      return 'bug and security fixes, no end date planned';
    }
    if (entry.securityFixesUntil === entry.bugFixesUntil) {
      return `bug and security fixes until ${monthName(entry.bugFixesUntil)}`;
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

  const position = (point, range) =>
    ((Math.min(Math.max(point, range.from), range.to) - range.from) / (range.to - range.from)) * 100;

  const placed = (node, from, to, range) => {
    node.style.setProperty('--from', String(position(from, range)));
    node.style.setProperty('--to', String(position(to, range)));
    return node;
  };

  const at = (node, point, range) => {
    node.style.setProperty('--at', String(position(point, range)));
    return node;
  };

  const bar = (kind, from, to, range, properties = {}) =>
    placed(element('span', { className: `sl-calendar__bar sl-calendar__bar--${kind}`, ...properties }), from, to, range);

  const versionRow = (library, entry, range) => {
    const symfony = entry.symfony === '—' ? '' : `Symfony ${entry.symfony}, `;
    const title =
      `${library.name} ${entry.version}: released in ${monthName(entry.released)}, PHP ${entry.php}, ` +
      `${symfony}${support(entry)}.`;
    const bars = [];
    if (shown(entry.released, entry.bugFixesUntil, range)) {
      bars.push(bar('active', entry.released, entry.bugFixesUntil, range, { title }));
    }
    if (shown(entry.bugFixesUntil, entry.securityFixesUntil, range)) {
      bars.push(bar('security', entry.bugFixesUntil, entry.securityFixesUntil, range, { title }));
    }
    const version = element('span', { className: 'sl-calendar__version', textContent: entry.version });
    bars.push(placed(version, entry.released, entry.securityFixesUntil, range));
    const label = element('span', { className: 'sl-status' });
    const row = element('div', { className: 'sl-calendar__row sl-calendar__row--version' }, [
      element('div', { className: 'sl-calendar__label' }, [label]),
      element('div', { className: 'sl-calendar__track' }, bars),
    ]);
    return { row, label, entry };
  };

  const tick = (modifier, text) =>
    element('span', { className: `sl-calendar__tick ${modifier}`.trim(), textContent: text });

  const calendar = (range) => {
    const lts = ltsOf(range);
    const libraries = LIBRARIES.map((library, index) => {
      const timeline = timelineOf(library, range);
      const versions = timeline.entries.map((entry) => versionRow(library, entry, range));
      const panel = element('div', { className: 'sl-calendar__versions', id: `sl-calendar-versions-${index}` }, [
        ...versions.map(({ row }) => row),
      ]);
      panel.hidden = true;
      const toggle = element('button', { type: 'button', className: 'sl-calendar__toggle', textContent: library.name });
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-controls', panel.id);
      const bars = timeline.series.map((series) =>
        bar(series.kind, series.from, series.to, range, { textContent: series.label }),
      );
      const row = element('div', { className: 'sl-calendar__row sl-calendar__row--library' }, [
        element('div', { className: 'sl-calendar__label' }, [toggle]),
        element('div', { className: 'sl-calendar__track' }, bars),
      ]);
      return {
        library,
        entries: timeline.entries,
        toggle,
        panel,
        versions,
        group: element('div', { className: 'sl-calendar__group' }, [row, panel]),
      };
    });
    const marker = element('span', { className: 'sl-calendar__line sl-calendar__line--date' });
    const overlay = element('div', { className: 'sl-calendar__overlay' }, [
      ...range.years.slice(1).map((year) => at(element('span', { className: 'sl-calendar__line' }), year * 12, range)),
      ...lts.map(([, month]) =>
        at(element('span', { className: 'sl-calendar__line sl-calendar__line--lts' }), month, range),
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
        ['active', 'bug and security fixes'],
        ['security', 'security fixes only'],
      ].map(([kind, text]) =>
        element('li', {}, [element('span', { className: `sl-calendar__swatch sl-calendar__bar--${kind}` }), text]),
      ),
    );
    const root = element('div', { className: 'sl-calendar' }, [
      element('div', { className: 'sl-calendar__inner' }, [
        head(range.years.map((year) => at(tick('', String(year)), year * 12 + 6, range))),
        head(lts.map(([name, month]) => at(tick('sl-calendar__tick--lts', name), month, range))),
        element('div', { className: 'sl-calendar__body' }, [
          overlay,
          ...libraries.map(({ group }) => group),
          markerLayer,
        ]),
        head([markerLabel]),
      ]),
      legend,
    ]);
    return { range, root, libraries, marker, markerLabel };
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
      [...library.entries]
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

  const overviewTable = (libraries, month) =>
    table(
      ['Library', 'Bug and security fixes', 'Security fixes only', 'No longer maintained'],
      libraries.map(({ library, entries }) => {
        const states = entries.map((entry) => ({ entry, status: statusOn(entry, month) }));
        const list = (kind, withEnd) =>
          states
            .filter(({ status }) => status.kind === kind)
            .map(({ entry }) => {
              const end = kind === 'active' ? entry.bugFixesUntil : entry.securityFixesUntil;
              if (withEnd && end === Infinity) {
                return `${entry.version}, no end date planned`;
              }
              return withEnd ? `${entry.version}, until ${monthName(end)}` : entry.version;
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
    const date = element('input', { type: 'date', name: 'date', min: PLAN_START, max: LAST_DATE, value: today() });
    const form = element('form', { className: 'sl-roadmap-status__form' }, [
      element('label', {}, [element('span', { textContent: 'Library' }), library]),
      element('label', {}, [element('span', { textContent: 'Date' }), date]),
    ]);
    const expanded = new Set();
    const result = element('div', { className: 'sl-roadmap-status__result' });
    result.setAttribute('aria-live', 'polite');

    const build = (range) => {
      const built = calendar(range);
      built.libraries.forEach((entry, index) => {
        expand(entry, expanded.has(index));
        entry.toggle.addEventListener('click', () => {
          if (expanded.has(index)) {
            expanded.delete(index);
          } else {
            expanded.add(index);
          }
          expand(entry, expanded.has(index));
        });
      });
      return built;
    };

    let chart = build(rangeOf(date.value));

    const showDate = () => {
      const isoDate = date.value;
      const valid = /^\d{4}-\d{2}-\d{2}$/.test(isoDate) && isoDate >= PLAN_START;
      if (valid && rangeOf(isoDate).from !== chart.range.from) {
        const next = build(rangeOf(isoDate));
        chart.root.replaceWith(next.root);
        chart = next;
      }
      chart.marker.hidden = !valid;
      chart.markerLabel.hidden = !valid;
      if (!valid) {
        result.replaceChildren(element('p', { textContent: `Choose a date from ${dayName(PLAN_START)}.` }));
        return;
      }
      at(chart.marker, toPoint(isoDate), chart.range);
      at(chart.markerLabel, toPoint(isoDate), chart.range);
      chart.markerLabel.textContent = dayName(isoDate);
      const month = toMonth(isoDate);
      chart.libraries.forEach(({ versions }) =>
        versions.forEach(({ label, entry }) => {
          const { kind } = statusOn(entry, month);
          label.className = `sl-status sl-status--${kind}`;
          label.textContent = SHORT_STATUS[kind];
        }),
      );
      const heading = element('p', { className: 'sl-roadmap-status__date', textContent: `On ${dayName(isoDate)}` });
      const body =
        library.value === ''
          ? overviewTable(chart.libraries, month)
          : libraryTable(chart.libraries[Number(library.value)], month);
      result.replaceChildren(heading, body);
    };

    const showLibrary = () => {
      expanded.clear();
      if (library.value !== '') {
        expanded.add(Number(library.value));
      }
      chart.libraries.forEach((entry, index) => expand(entry, expanded.has(index)));
      showDate();
    };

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
