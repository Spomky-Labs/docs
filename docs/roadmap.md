---
title: Roadmap
description: When each library of Slabs releases its next minor and major versions, and the PHP and Symfony versions each one supports, from December 2026 to December 2029.
---

# Roadmap

The libraries follow PHP and Symfony: minor versions in December and June, a new major version every two years
after the Symfony LTS of November. This page is the plan as of 7 December 2026: dates are targets. It says when a
version comes out, not what it contains: the content of a version is decided while it is developed, and its release
notes list it. The versions supported today are listed by each repository in `RELEASES.md`, or in `SECURITY.md` for
JWT Framework and PKI Framework until their release of December 2026.

## How releases are planned

1. **Minor versions** come in two waves a year: in December, after the Symfony release and the PHP branch of
   November, and in June, after the Symfony release of May. A new Symfony version or PHP branch is supported from
   the wave that follows its release; continuous integration tests it from its betas and release candidates, in
   October and April.
2. **Major versions** come in December 2027 and December 2029, after Symfony 8.4 LTS and Symfony 9.4 LTS, never
   in between. A major version has at most five minor versions, x.0 to x.4. As in Symfony, x.4 and (x+1).0 are
   released the same day with the same features, and the major version only removes what x.4 deprecates.
3. **One exception, in December 2026**: WebAuthn Framework and JWT Framework release their x.4 and their next
   major version from branches that are already open, and that series runs until December 2029. PKI Framework,
   CBOR PHP, COSE, OTPHP, Web Push Framework and PWA Bundle, already past x.4, end their series with the minor
   version of December 2026, which receives fixes only until their major version of December 2027.
4. **PHP**: a major version requires the PHP version of the latest Symfony major version. A minor version drops a
   PHP branch only when that branch has reached its end of life on the date of the wave; Composer keeps the
   previous minor version for applications that still run it.
5. **Symfony**: the previous LTS, the current LTS and the current major version. For the wave of December 2027,
   `^7.4 || ^8.4 || ^9.0`.
6. **Maintained versions**: the latest version receives bug and security fixes, the one before it security fixes
   only, until the next release and for at most one year. The last minor version of a major version receives
   security fixes for one year after the next major version. Longer support is possible when it is funded, by
   sponsoring or by contract.
7. **Release order**: within a wave, a library is released after the libraries it depends on. PKI Framework comes
   first, then CBOR PHP, COSE, JWT Framework, OTPHP, WebAuthn Framework, Web Push Framework, PWA Bundle and Access
   Control Framework.

## The waves at a glance

Every library starts a new major version in December 2029, after Symfony 9.4 LTS. JWT Framework, WebAuthn
Framework and Access Control Framework start their current series in December 2026, the others in December 2027.

<div class="sl-roadmap-chart"><svg viewBox="0 0 820 402" role="img" aria-labelledby="roadmap-waves-title roadmap-waves-desc">
<title id="roadmap-waves-title">Every library changes its major version in December 2029, after Symfony 9.4 LTS</title>
<desc id="roadmap-waves-desc">The series of each library from December 2026 to 2030. JWT Framework, WebAuthn Framework and Access Control Framework start theirs in December 2026; the other libraries end their previous series with fixes only and start theirs in December 2027, after Symfony 8.4 LTS. All of them start the next generation in December 2029, after Symfony 9.4 LTS.</desc>
<line x1="212.5" x2="212.5" y1="28" y2="358" class="sl-roadmap-chart__year"/>
<text x="212.5" y="20" text-anchor="middle" class="sl-roadmap-chart__note">2027</text>
<line x1="359.4" x2="359.4" y1="28" y2="358" class="sl-roadmap-chart__year"/>
<text x="359.4" y="20" text-anchor="middle" class="sl-roadmap-chart__note">2028</text>
<line x1="506.6" x2="506.6" y1="28" y2="358" class="sl-roadmap-chart__year"/>
<text x="506.6" y="20" text-anchor="middle" class="sl-roadmap-chart__note">2029</text>
<line x1="653.5" x2="653.5" y1="28" y2="358" class="sl-roadmap-chart__year"/>
<text x="653.5" y="20" text-anchor="middle" class="sl-roadmap-chart__note">2030</text>
<line x1="200" x2="800" y1="28" y2="28" class="sl-roadmap-chart__axis"/>
<line x1="340.4" x2="340.4" y1="36" y2="358" class="sl-roadmap-chart__lts"/>
<text x="335.4" y="46" text-anchor="end" font-size="12" class="sl-roadmap-chart__note">Symfony 8.4 LTS</text>
<line x1="634.6" x2="634.6" y1="36" y2="358" class="sl-roadmap-chart__lts"/>
<text x="629.6" y="46" text-anchor="end" font-size="12" class="sl-roadmap-chart__note">Symfony 9.4 LTS</text>
<text x="0" y="72.5" class="sl-roadmap-chart__label">PKI Framework</text>
<rect x="207.1" y="56" width="143.9" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--previous"/>
<text x="215.1" y="72.5" font-size="13" class="sl-roadmap-chart__label">1.7, fixes only</text>
<rect x="354.0" y="56" width="291.2" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--series"/>
<text x="362.0" y="72.5" font-size="13" class="sl-roadmap-chart__label">2.0 to 2.4</text>
<rect x="648.2" y="56" width="150.3" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--next"/>
<text x="656.2" y="72.5" font-size="13" class="sl-roadmap-chart__label">3.x</text>
<text x="0" y="106.5" class="sl-roadmap-chart__label">CBOR PHP</text>
<rect x="207.1" y="90" width="143.9" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--previous"/>
<text x="215.1" y="106.5" font-size="13" class="sl-roadmap-chart__label">3.5, fixes only</text>
<rect x="354.0" y="90" width="291.2" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--series"/>
<text x="362.0" y="106.5" font-size="13" class="sl-roadmap-chart__label">4.0 to 4.4</text>
<rect x="648.2" y="90" width="150.3" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--next"/>
<text x="656.2" y="106.5" font-size="13" class="sl-roadmap-chart__label">5.x</text>
<text x="0" y="140.5" class="sl-roadmap-chart__label">COSE</text>
<rect x="207.1" y="124" width="143.9" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--previous"/>
<text x="215.1" y="140.5" font-size="13" class="sl-roadmap-chart__label">4.9, fixes only</text>
<rect x="354.0" y="124" width="291.2" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--series"/>
<text x="362.0" y="140.5" font-size="13" class="sl-roadmap-chart__label">5.0 to 5.4</text>
<rect x="648.2" y="124" width="150.3" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--next"/>
<text x="656.2" y="140.5" font-size="13" class="sl-roadmap-chart__label">6.x</text>
<text x="0" y="174.5" class="sl-roadmap-chart__label">JWT Framework</text>
<rect x="207.1" y="158" width="438.1" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--series"/>
<text x="215.1" y="174.5" font-size="13" class="sl-roadmap-chart__label">5.0 to 5.4</text>
<rect x="648.2" y="158" width="150.3" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--next"/>
<text x="656.2" y="174.5" font-size="13" class="sl-roadmap-chart__label">6.x</text>
<text x="0" y="208.5" class="sl-roadmap-chart__label">OTPHP</text>
<rect x="207.1" y="192" width="143.9" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--previous"/>
<text x="215.1" y="208.5" font-size="13" class="sl-roadmap-chart__label">11.6, fixes only</text>
<rect x="354.0" y="192" width="291.2" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--series"/>
<text x="362.0" y="208.5" font-size="13" class="sl-roadmap-chart__label">12.0 to 12.4</text>
<rect x="648.2" y="192" width="150.3" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--next"/>
<text x="656.2" y="208.5" font-size="13" class="sl-roadmap-chart__label">13.x</text>
<text x="0" y="242.5" class="sl-roadmap-chart__label">WebAuthn Framework</text>
<rect x="207.1" y="226" width="438.1" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--series"/>
<text x="215.1" y="242.5" font-size="13" class="sl-roadmap-chart__label">6.0 to 6.4</text>
<rect x="648.2" y="226" width="150.3" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--next"/>
<text x="656.2" y="242.5" font-size="13" class="sl-roadmap-chart__label">7.x</text>
<text x="0" y="276.5" class="sl-roadmap-chart__label">Web Push Framework</text>
<rect x="207.1" y="260" width="143.9" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--previous"/>
<text x="215.1" y="276.5" font-size="13" class="sl-roadmap-chart__label">3.3, fixes only</text>
<rect x="354.0" y="260" width="291.2" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--series"/>
<text x="362.0" y="276.5" font-size="13" class="sl-roadmap-chart__label">4.0 to 4.4</text>
<rect x="648.2" y="260" width="150.3" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--next"/>
<text x="656.2" y="276.5" font-size="13" class="sl-roadmap-chart__label">5.x</text>
<text x="0" y="310.5" class="sl-roadmap-chart__label">PWA Bundle</text>
<rect x="207.1" y="294" width="143.9" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--previous"/>
<text x="215.1" y="310.5" font-size="13" class="sl-roadmap-chart__label">1.6, fixes only</text>
<rect x="354.0" y="294" width="291.2" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--series"/>
<text x="362.0" y="310.5" font-size="13" class="sl-roadmap-chart__label">2.0 to 2.4</text>
<rect x="648.2" y="294" width="150.3" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--next"/>
<text x="656.2" y="310.5" font-size="13" class="sl-roadmap-chart__label">3.x</text>
<text x="0" y="344.5" class="sl-roadmap-chart__label">Access Control Framework</text>
<rect x="207.1" y="328" width="438.1" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--series"/>
<text x="215.1" y="344.5" font-size="13" class="sl-roadmap-chart__label">1.0 to 1.4</text>
<rect x="648.2" y="328" width="150.3" height="24" rx="4" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--next"/>
<text x="656.2" y="344.5" font-size="13" class="sl-roadmap-chart__label">2.x</text>
<rect x="200" y="380" width="18" height="12" rx="3" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--previous"/>
<text x="226" y="390" font-size="12" class="sl-roadmap-chart__note">previous series, fixes only</text>
<rect x="415" y="380" width="18" height="12" rx="3" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--series"/>
<text x="441" y="390" font-size="12" class="sl-roadmap-chart__note">series until Symfony 9.4 LTS</text>
<rect x="630" y="380" width="18" height="12" rx="3" class="sl-roadmap-chart__bar sl-roadmap-chart__bar--next"/>
<text x="656" y="390" font-size="12" class="sl-roadmap-chart__note">next generation</text>
</svg></div>

## Status of a version

Choose a library and a date. For each version of the plan, the selector gives its wave, the PHP and Symfony versions
it supports, and whether it receives bug and security fixes, security fixes only, or no fix any more on that date,
following the rules above.

<div class="sl-roadmap-status" data-roadmap-status>
<noscript><p>The selector needs JavaScript. The chart above shows the waves, and the rules above say how long each
version is maintained.</p></noscript>
</div>
