---
title: Roadmap
description: When each library of Slabs releases its minor and major versions, which versions are maintained on a given date, and the PHP and Symfony versions each one supports.
---

# Roadmap

The libraries follow PHP and Symfony: minor versions in December and June, a new major version every two years
after the Symfony LTS of November. This page is the plan as of 31 December 2026: dates are targets. It says when a
version comes out, not what it contains: the content of a version is decided while it is developed, and its release
notes list it. This page is also the reference for the maintained versions: the `SECURITY.md` of each repository
points to it.

## How releases are planned

1. **Minor versions** come in two waves a year: in December, after the Symfony release and the PHP branch of
   November, and in June, after the Symfony release of May. A new Symfony version or PHP branch is supported from
   the wave that follows its release; continuous integration tests it from its betas and release candidates, in
   October and April.
2. **Major versions** come every two years, in the December after a Symfony LTS: December 2027 after Symfony 8.4
   LTS, December 2029 after Symfony 9.4 LTS, December 2031 after Symfony 10.4 LTS, and so on, never in between. A
   major version has at most five minor versions, x.0 to x.4. As in Symfony, x.4 and (x+1).0 are released the same
   day with the same features, and the major version only removes what x.4 deprecates.
3. **One exception, in December 2026**: WebAuthn Framework and JWT Framework release their x.4 and their next
   major version from branches that are already open, and that series runs until December 2029. PKI Framework,
   CBOR PHP, COSE, OTPHP, Web Push Framework and PWA Bundle, already past x.4, end their series with the minor
   version of December 2026, which receives fixes only until their major version of December 2027.
4. **PHP**: a major version requires the PHP version of the latest Symfony major version. A minor version drops a
   PHP branch only when that branch has reached its end of life on the date of the wave; Composer keeps the
   previous minor version for applications that still run it.
5. **Symfony**: the previous LTS, the current LTS and the current major version. For the wave of December 2027,
   `^7.4 || ^8.4 || ^9.0`. The x.4 released with the next major version drops the LTS that has reached its end of
   life: the x.4 of December 2029 no longer supports Symfony 7.4.
6. **Maintained versions**: the latest version receives bug and security fixes. A version replaced by a newer minor
   or major version receives security fixes only, for six months after that release. Longer support is possible
   when it is funded, by sponsoring or by contract.
7. **Release order**: within a wave, a library is released after the libraries it depends on. PKI Framework comes
   first, then CBOR PHP, COSE, JWT Framework, OTPHP, WebAuthn Framework, Web Push Framework, PWA Bundle and Access
   Control Framework. The first version of Access Control Framework, 1.0, comes in January 2027, after the wave of
   December 2026; its next versions follow the waves.
8. **Outside the rhythm**: AES Key Wrap, CBOR Bundle and DBSC Bundle have no planned version. AES Key Wrap, which COSE and JWT
   Framework depend on, has no Symfony dependency: its latest version receives bug and security fixes, with no end
   date, and a new version comes when a fix or a specification needs it, before the libraries that depend on it.
   DBSC Bundle stays in 0.x while the DBSC specification is a draft: its latest version receives bug and security
   fixes, and a 0.x version is no longer maintained once the next one is released. A CBOR Bundle version comes with
   the version of CBOR PHP it needs, as 3.2 with CBOR PHP 3.5: its latest version receives bug and security fixes,
   with no end date, and the version it replaces receives security fixes only for six months.

## Calendar

Each library has a row with its series. Open a library, or choose it in the selector, to see each of its versions:
the period with bug and security fixes, then the period with security fixes only. The calendar shows five years
around the chosen date, and a line marks that date; the table under the calendar gives the state of each version on
that date, with the PHP and Symfony versions it supports.

The rhythm repeats every two years, so any date can be chosen: past December 2029, the versions, their months and
the PHP and Symfony versions they support follow from the rules above.

<div class="sl-roadmap-status" data-roadmap-status>
<noscript><p>The calendar needs JavaScript. The rules above say when versions come out and how long each one is
maintained.</p></noscript>
</div>
