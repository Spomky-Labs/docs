---
title: Roadmap
description: When each library of Slabs releases its next minor and major versions, the PHP and Symfony versions each one supports, and the post-quantum steps, from December 2026 to December 2029.
---

# Roadmap

The libraries follow PHP and Symfony: minor versions in December and June, a new major version every two years
after the Symfony LTS of November. This page is the plan as of 5 December 2026: dates are targets. The versions
supported today are listed by each repository in `RELEASES.md`, or in `SECURITY.md` for JWT Framework and PKI
Framework until their release of December 2026.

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
6. **Maintained versions**: the latest minor version receives bug fixes, the one before it security fixes only. A
   version replaced by a newer minor or major version receives security fixes for at most one year after that
   release. Longer support is possible when it is funded, by sponsoring or by contract.
7. **Release order**: within a wave, a library is released after the libraries it depends on. PKI Framework comes
   first, then CBOR PHP, COSE, JWT Framework, OTPHP, WebAuthn Framework, Web Push Framework, PWA Bundle and Access
   Control Framework.

## The waves at a glance

Every library starts a new major version in December 2029, after Symfony 9.4 LTS. JWT Framework, WebAuthn
Framework and Access Control Framework start their current series in December 2026, the others in December 2027.

<div class="sl-roadmap-chart" style="overflow-x:auto;margin:1.5em 0"><svg viewBox="0 0 820 402" role="img" aria-labelledby="roadmap-waves-title roadmap-waves-desc" style="width:100%;min-width:640px;height:auto;font-size:14px">
<title id="roadmap-waves-title">Every library changes its major version in December 2029, after Symfony 9.4 LTS</title>
<desc id="roadmap-waves-desc">The series of each library from December 2026 to 2030. JWT Framework, WebAuthn Framework and Access Control Framework start theirs in December 2026; the other libraries end their previous series with fixes only and start theirs in December 2027, after Symfony 8.4 LTS. All of them start the next generation in December 2029, after Symfony 9.4 LTS.</desc>
<line x1="212.5" x2="212.5" y1="28" y2="358" style="stroke:var(--doc-rule);stroke-width:1"/>
<text x="212.5" y="20" text-anchor="middle" style="fill:var(--doc-text-secondary)">2027</text>
<line x1="359.4" x2="359.4" y1="28" y2="358" style="stroke:var(--doc-rule);stroke-width:1"/>
<text x="359.4" y="20" text-anchor="middle" style="fill:var(--doc-text-secondary)">2028</text>
<line x1="506.6" x2="506.6" y1="28" y2="358" style="stroke:var(--doc-rule);stroke-width:1"/>
<text x="506.6" y="20" text-anchor="middle" style="fill:var(--doc-text-secondary)">2029</text>
<line x1="653.5" x2="653.5" y1="28" y2="358" style="stroke:var(--doc-rule);stroke-width:1"/>
<text x="653.5" y="20" text-anchor="middle" style="fill:var(--doc-text-secondary)">2030</text>
<line x1="200" x2="800" y1="28" y2="28" style="stroke:var(--doc-rule-strong);stroke-width:1.25"/>
<line x1="340.4" x2="340.4" y1="36" y2="358" style="stroke:var(--doc-rule-strong);stroke-width:1.25;stroke-dasharray:5 4"/>
<text x="335.4" y="46" text-anchor="end" font-size="12" style="fill:var(--doc-text-secondary)">Symfony 8.4 LTS</text>
<line x1="634.6" x2="634.6" y1="36" y2="358" style="stroke:var(--doc-rule-strong);stroke-width:1.25;stroke-dasharray:5 4"/>
<text x="629.6" y="46" text-anchor="end" font-size="12" style="fill:var(--doc-text-secondary)">Symfony 9.4 LTS</text>
<text x="0" y="72.5" style="fill:var(--doc-text)">PKI Framework</text>
<rect x="207.1" y="56" width="143.9" height="24" rx="4" style="fill:var(--doc-text-secondary);fill-opacity:.12;stroke:var(--doc-text-secondary);stroke-width:1.25"/>
<text x="215.1" y="72.5" font-size="13" style="fill:var(--doc-text)">1.7, fixes only</text>
<rect x="354.0" y="56" width="291.2" height="24" rx="4" style="fill:var(--slabs-orange);fill-opacity:.22;stroke:var(--slabs-orange);stroke-width:1.5"/>
<text x="362.0" y="72.5" font-size="13" style="fill:var(--doc-text)">2.0 to 2.4</text>
<rect x="648.2" y="56" width="150.3" height="24" rx="4" style="fill:var(--doc-text);fill-opacity:.08;stroke:var(--doc-text);stroke-width:1.25;stroke-dasharray:4 3"/>
<text x="656.2" y="72.5" font-size="13" style="fill:var(--doc-text)">3.x</text>
<text x="0" y="106.5" style="fill:var(--doc-text)">CBOR PHP</text>
<rect x="207.1" y="90" width="143.9" height="24" rx="4" style="fill:var(--doc-text-secondary);fill-opacity:.12;stroke:var(--doc-text-secondary);stroke-width:1.25"/>
<text x="215.1" y="106.5" font-size="13" style="fill:var(--doc-text)">3.5, fixes only</text>
<rect x="354.0" y="90" width="291.2" height="24" rx="4" style="fill:var(--slabs-orange);fill-opacity:.22;stroke:var(--slabs-orange);stroke-width:1.5"/>
<text x="362.0" y="106.5" font-size="13" style="fill:var(--doc-text)">4.0 to 4.4</text>
<rect x="648.2" y="90" width="150.3" height="24" rx="4" style="fill:var(--doc-text);fill-opacity:.08;stroke:var(--doc-text);stroke-width:1.25;stroke-dasharray:4 3"/>
<text x="656.2" y="106.5" font-size="13" style="fill:var(--doc-text)">5.x</text>
<text x="0" y="140.5" style="fill:var(--doc-text)">COSE</text>
<rect x="207.1" y="124" width="143.9" height="24" rx="4" style="fill:var(--doc-text-secondary);fill-opacity:.12;stroke:var(--doc-text-secondary);stroke-width:1.25"/>
<text x="215.1" y="140.5" font-size="13" style="fill:var(--doc-text)">4.9, fixes only</text>
<rect x="354.0" y="124" width="291.2" height="24" rx="4" style="fill:var(--slabs-orange);fill-opacity:.22;stroke:var(--slabs-orange);stroke-width:1.5"/>
<text x="362.0" y="140.5" font-size="13" style="fill:var(--doc-text)">5.0 to 5.4</text>
<rect x="648.2" y="124" width="150.3" height="24" rx="4" style="fill:var(--doc-text);fill-opacity:.08;stroke:var(--doc-text);stroke-width:1.25;stroke-dasharray:4 3"/>
<text x="656.2" y="140.5" font-size="13" style="fill:var(--doc-text)">6.x</text>
<text x="0" y="174.5" style="fill:var(--doc-text)">JWT Framework</text>
<rect x="207.1" y="158" width="438.1" height="24" rx="4" style="fill:var(--slabs-orange);fill-opacity:.22;stroke:var(--slabs-orange);stroke-width:1.5"/>
<text x="215.1" y="174.5" font-size="13" style="fill:var(--doc-text)">5.0 to 5.4</text>
<rect x="648.2" y="158" width="150.3" height="24" rx="4" style="fill:var(--doc-text);fill-opacity:.08;stroke:var(--doc-text);stroke-width:1.25;stroke-dasharray:4 3"/>
<text x="656.2" y="174.5" font-size="13" style="fill:var(--doc-text)">6.x</text>
<text x="0" y="208.5" style="fill:var(--doc-text)">OTPHP</text>
<rect x="207.1" y="192" width="143.9" height="24" rx="4" style="fill:var(--doc-text-secondary);fill-opacity:.12;stroke:var(--doc-text-secondary);stroke-width:1.25"/>
<text x="215.1" y="208.5" font-size="13" style="fill:var(--doc-text)">11.6, fixes only</text>
<rect x="354.0" y="192" width="291.2" height="24" rx="4" style="fill:var(--slabs-orange);fill-opacity:.22;stroke:var(--slabs-orange);stroke-width:1.5"/>
<text x="362.0" y="208.5" font-size="13" style="fill:var(--doc-text)">12.0 to 12.4</text>
<rect x="648.2" y="192" width="150.3" height="24" rx="4" style="fill:var(--doc-text);fill-opacity:.08;stroke:var(--doc-text);stroke-width:1.25;stroke-dasharray:4 3"/>
<text x="656.2" y="208.5" font-size="13" style="fill:var(--doc-text)">13.x</text>
<text x="0" y="242.5" style="fill:var(--doc-text)">WebAuthn Framework</text>
<rect x="207.1" y="226" width="438.1" height="24" rx="4" style="fill:var(--slabs-orange);fill-opacity:.22;stroke:var(--slabs-orange);stroke-width:1.5"/>
<text x="215.1" y="242.5" font-size="13" style="fill:var(--doc-text)">6.0 to 6.4</text>
<rect x="648.2" y="226" width="150.3" height="24" rx="4" style="fill:var(--doc-text);fill-opacity:.08;stroke:var(--doc-text);stroke-width:1.25;stroke-dasharray:4 3"/>
<text x="656.2" y="242.5" font-size="13" style="fill:var(--doc-text)">7.x</text>
<text x="0" y="276.5" style="fill:var(--doc-text)">Web Push Framework</text>
<rect x="207.1" y="260" width="143.9" height="24" rx="4" style="fill:var(--doc-text-secondary);fill-opacity:.12;stroke:var(--doc-text-secondary);stroke-width:1.25"/>
<text x="215.1" y="276.5" font-size="13" style="fill:var(--doc-text)">3.3, fixes only</text>
<rect x="354.0" y="260" width="291.2" height="24" rx="4" style="fill:var(--slabs-orange);fill-opacity:.22;stroke:var(--slabs-orange);stroke-width:1.5"/>
<text x="362.0" y="276.5" font-size="13" style="fill:var(--doc-text)">4.0 to 4.4</text>
<rect x="648.2" y="260" width="150.3" height="24" rx="4" style="fill:var(--doc-text);fill-opacity:.08;stroke:var(--doc-text);stroke-width:1.25;stroke-dasharray:4 3"/>
<text x="656.2" y="276.5" font-size="13" style="fill:var(--doc-text)">5.x</text>
<text x="0" y="310.5" style="fill:var(--doc-text)">PWA Bundle</text>
<rect x="207.1" y="294" width="143.9" height="24" rx="4" style="fill:var(--doc-text-secondary);fill-opacity:.12;stroke:var(--doc-text-secondary);stroke-width:1.25"/>
<text x="215.1" y="310.5" font-size="13" style="fill:var(--doc-text)">1.6, fixes only</text>
<rect x="354.0" y="294" width="291.2" height="24" rx="4" style="fill:var(--slabs-orange);fill-opacity:.22;stroke:var(--slabs-orange);stroke-width:1.5"/>
<text x="362.0" y="310.5" font-size="13" style="fill:var(--doc-text)">2.0 to 2.4</text>
<rect x="648.2" y="294" width="150.3" height="24" rx="4" style="fill:var(--doc-text);fill-opacity:.08;stroke:var(--doc-text);stroke-width:1.25;stroke-dasharray:4 3"/>
<text x="656.2" y="310.5" font-size="13" style="fill:var(--doc-text)">3.x</text>
<text x="0" y="344.5" style="fill:var(--doc-text)">Access Control Framework</text>
<rect x="207.1" y="328" width="438.1" height="24" rx="4" style="fill:var(--slabs-orange);fill-opacity:.22;stroke:var(--slabs-orange);stroke-width:1.5"/>
<text x="215.1" y="344.5" font-size="13" style="fill:var(--doc-text)">1.0 to 1.4</text>
<rect x="648.2" y="328" width="150.3" height="24" rx="4" style="fill:var(--doc-text);fill-opacity:.08;stroke:var(--doc-text);stroke-width:1.25;stroke-dasharray:4 3"/>
<text x="656.2" y="344.5" font-size="13" style="fill:var(--doc-text)">2.x</text>
<rect x="200" y="380" width="18" height="12" rx="3" style="fill:var(--doc-text-secondary);fill-opacity:.12;stroke:var(--doc-text-secondary);stroke-width:1.25"/>
<text x="226" y="390" font-size="12" style="fill:var(--doc-text-secondary)">previous series, fixes only</text>
<rect x="415" y="380" width="18" height="12" rx="3" style="fill:var(--slabs-orange);fill-opacity:.22;stroke:var(--slabs-orange);stroke-width:1.5"/>
<text x="441" y="390" font-size="12" style="fill:var(--doc-text-secondary)">series until Symfony 9.4 LTS</text>
<rect x="630" y="380" width="18" height="12" rx="3" style="fill:var(--doc-text);fill-opacity:.08;stroke:var(--doc-text);stroke-width:1.25;stroke-dasharray:4 3"/>
<text x="656" y="390" font-size="12" style="fill:var(--doc-text-secondary)">next generation</text>
</svg></div>

| Library | Dec 2026 | Jun 2027 | Dec 2027 | Jun 2028 | Dec 2028 | Jun 2029 | Dec 2029 |
|---|---|---|---|---|---|---|---|
| [PKI Framework](#pki-framework) | 1.7 | — | **2.0** | 2.1 | 2.2 | 2.3 | 2.4 + **3.0** |
| [CBOR PHP](#cbor-php) | 3.5 | — | **4.0** | 4.1 | 4.2 | 4.3 | 4.4 + **5.0** |
| [COSE](#cose) | 4.9 | — | **5.0** | 5.1 | 5.2 | 5.3 | 5.4 + **6.0** |
| [JWT Framework](#jwt-framework) | 4.4 + **5.0** | 5.1 | 5.2 | — | 5.3 | — | 5.4 + **6.0** |
| [OTPHP](#otphp) | 11.6 | — | **12.0** | 12.1 | 12.2 | 12.3 | 12.4 + **13.0** |
| [WebAuthn Framework](#webauthn-framework) | 5.4 + **6.0** | 6.1 | 6.2 | — | 6.3 | — | 6.4 + **7.0** |
| [Web Push Framework](#web-push-framework) | 3.3 | — | **4.0** | 4.1 | 4.2 | 4.3 | 4.4 + **5.0** |
| [PWA Bundle](#pwa-bundle) | 1.6 | — | **2.0** | 2.1 | 2.2 | 2.3 | 2.4 + **3.0** |
| [Access Control Framework](#access-control-framework) | 1.0 | 1.1 | 1.2 | — | 1.3 | — | 1.4 + **2.0** |

Major versions are in bold. A dash is a wave without a minor version: the latest one keeps receiving fixes.

## PHP and Symfony

| PHP | Released | Active support until | Security support until |
|---|---|---|---|
| 8.6 | 2026-11-19 | 2028-12-31 | 2030-12-31 |
| 8.5 | 2025-11-20 | 2027-12-31 | 2029-12-31 |
| 8.4 | 2024-11-21 | 2026-12-31 | 2028-12-31 |
| 8.3 | 2023-11-23 | 2025-12-31 | 2027-12-31 |
| 8.2 | 2022-12-08 | 2024-12-31 | 2026-12-31 |

| Symfony | Kind | PHP | Released | Bug fixes until | Security fixes until |
|---|---|---|---|---|---|
| 9.4 | LTS | not published | Nov 2029 | Nov 2032 | Nov 2033 |
| 9.0 | standard | not published | Nov 2027 | Jul 2028 | Jul 2028 |
| 8.4 | LTS | not published | Nov 2027 | Nov 2030 | Nov 2031 |
| 8.3 | standard | 8.4 | May 2027 | Jan 2028 | Jan 2028 |
| 8.2 | standard | 8.4 | Nov 2026 | Jul 2027 | Jul 2027 |
| 8.1 | standard | 8.4 | May 2026 | Jan 2027 | Jan 2027 |
| 7.4 | LTS | 8.2 | Nov 2025 | Nov 2028 | Nov 2029 |
| 6.4 | LTS | 8.1 | Nov 2023 | Nov 2026 | Nov 2027 |

Symfony 9.0 has not published its PHP requirement: the major versions of December 2027 assume PHP 8.4, the
requirement of Symfony 8, until it does. No date is published for the PHP branch after 8.6. Sources:
[php.net, supported versions](https://www.php.net/supported-versions.php) and
[symfony.com/releases](https://symfony.com/releases).

## Post-quantum cryptography

The French cybersecurity agency (ANSSI) includes the quantum threat in its qualification requirements from 2027
for the most critical products and from 2028 for the others, and expects no product without post-quantum
cryptography to be deployed after the end of 2030. Its
[advisory of 1 December 2026](https://cyber.gouv.fr/actualites/avis-de-lanssi-sur-avancees-permises-par-lia-et-leur-impact-sur-la-cryptographie/)
asks for hybrid mechanisms, the highest parameter sets, diverse hard problems and crypto-agility. Each wave
delivers a step.

| Wave | Library | Step |
|---|---|---|
| Released | JWT Framework 4.3 | ML-DSA-44, ML-DSA-65 and ML-DSA-87 over the AKP key type (RFC 9964) |
| Dec 2026 | COSE 4.9 | ML-DSA-44, ML-DSA-65 and ML-DSA-87 over the AKP key type (RFC 9964) |
| Jun 2027 | JWT Framework 5.1 | SLH-DSA ([#842](https://github.com/web-token/jwt-framework/issues/842)) and post-quantum key management for JWE through HPKE ([#841](https://github.com/web-token/jwt-framework/issues/841)), experimental |
| Dec 2027 | PKI Framework 2.0 | Certificates and CRLs signed with ML-DSA, RFC 9881 ([#145](https://github.com/Spomky-Labs/pki-framework/issues/145)) |
| Dec 2027 | COSE 5.0 | Composite ML-DSA ([#247](https://github.com/web-auth/cose-lib/issues/247)); SLH-DSA, experimental ([#248](https://github.com/web-auth/cose-lib/issues/248)) |
| Dec 2027 | JWT Framework 5.2 | Composite ML-DSA ([#840](https://github.com/web-token/jwt-framework/issues/840)); hybrid ML-KEM key management for JWE ([#841](https://github.com/web-token/jwt-framework/issues/841)) |
| Jun 2028 to Jun 2029 | PKI Framework 2.1 to 2.3 | Composite ML-DSA and SLH-DSA in certificates |
| Jun 2028 to Jun 2029 | COSE 5.1 to 5.3 | ML-KEM, as the IETF work progresses |
| Dec 2028 | JWT Framework 5.3, WebAuthn Framework 6.3 | The post-quantum algorithms become stable once IANA registers them; WebAuthn verifies the post-quantum algorithms of authenticators once they exist |

ML-DSA requires PHP 8.4 and OpenSSL 3.5; on other platforms `isSupported()` returns `false` and the bundles do not
register the algorithms. OTPHP is not concerned: TOTP and HOTP rest on HMAC, where only the size of the secret matters.
The message encryption (RFC 8291) and VAPID of Web Push rest on ECDH and ECDSA P-256: their migration depends on
browsers and push services.

## The libraries

### PKI Framework

PKI Framework is released first in every wave, as the other libraries depend on it. 1.7 ends the 1.x series and
2.0 brings ML-DSA certificates.

| Version | Wave | PHP | Symfony | What it brings |
|---|---|---|---|---|
| 1.7 | Dec 2026 | ≥ 8.1 | 6.4, 7.x, 8.x | Last 1.x minor version; the supported versions move to `RELEASES.md` |
| 2.0 | Dec 2027 | ≥ 8.4 | 7.4, 8.4, 9.x | ML-DSA in certificates and CRLs, RFC 9881 ([#145](https://github.com/Spomky-Labs/pki-framework/issues/145)); the 1.x deprecations removed |
| 2.1 to 2.3 | Jun 2028 to Jun 2029 | ≥ 8.4 | 7.4, 8.4, 9.x | Composite ML-DSA and SLH-DSA in certificates |
| 2.4 | Dec 2029 | ≥ 8.4 | 7.4, 8.4, 9.x | Last 2.x minor version, released with 3.0 |
| 3.0 | Dec 2029 | as Symfony 10 | 8.4, 9.4, 10.x | Next generation |

### CBOR PHP

3.5 ends the 3.x series, and 4.0 aligns its PHP requirement on the other libraries: CBOR PHP still runs on PHP 8.0.

| Version | Wave | PHP | Symfony | What it brings |
|---|---|---|---|---|
| 3.5 | Dec 2026 | ≥ 8.0 | 6.4, 7.1+, 8.x | Last 3.x minor version; the COSE countersignature tag 19 (RFC 9338); diagnostic notation (RFC 8949 §8) |
| 4.0 | Dec 2027 | ≥ 8.4 | 7.4, 8.4, 9.x | The 4.0.x branch; the 3.x deprecations removed |
| 4.1 to 4.3 | Jun 2028 to Jun 2029 | ≥ 8.4 | 7.4, 8.4, 9.x | As needed |
| 4.4 | Dec 2029 | ≥ 8.4 | 7.4, 8.4, 9.x | Last 4.x minor version, released with 5.0 |
| 5.0 | Dec 2029 | as Symfony 10 | 8.4, 9.4, 10.x | Next generation |

### COSE

4.9 ends the 4.x series with content encryption, key management and ML-DSA; 5.0 removes the message classes 4.8
deprecates.

| Version | Wave | PHP | Symfony | What it brings |
|---|---|---|---|---|
| 4.9 | Dec 2026 | ≥ 8.1 | 6.4, 7.x, 8.x | Last 4.x minor version; content encryption and key management (RFC 9053); ML-DSA and AKP keys (RFC 9964); countersignatures (RFC 9338); hash envelope (RFC 9995); receipts (RFC 9942); RFC 3161 timestamps (RFC 9921); `typ` and CWT Claims (RFC 9596, RFC 9597); key thumbprints (RFC 9679) |
| 5.0 | Dec 2027 | ≥ 8.4 | 7.4, 8.4, 9.x | Composite ML-DSA ([#247](https://github.com/web-auth/cose-lib/issues/247)); SLH-DSA, experimental ([#248](https://github.com/web-auth/cose-lib/issues/248)); the 4.x deprecations removed; PKI Framework 2 |
| 5.1 to 5.3 | Jun 2028 to Jun 2029 | ≥ 8.4 | 7.4, 8.4, 9.x | ML-KEM, as the IETF work progresses; experimental algorithms become stable once IANA registers them |
| 5.4 | Dec 2029 | ≥ 8.4 | 7.4, 8.4, 9.x | Last 5.x minor version, released with 6.0 |
| 6.0 | Dec 2029 | as Symfony 10 | 8.4, 9.4, 10.x | Next generation |

### JWT Framework

4.4 and 5.0 are released together in December 2026, and the 5.x series runs until December 2029. The changes of 5.0
are listed in [#717](https://github.com/web-token/jwt-framework/issues/717).

| Version | Wave | PHP | Symfony | What it brings |
|---|---|---|---|---|
| 4.4 | Dec 2026 | ≥ 8.2 | 7.x, 8.x | Last 4.x minor version, released with 5.0: the same features, deprecations included; the supported versions move to `RELEASES.md` |
| 5.0 | Dec 2026 | ≥ 8.4 | 7.4, 8.x | What 4.3 deprecates becomes an error: a second checker of the same claim, a loader factory without header checker manager, a `dir` key whose `key_ops` lacks the operation, a `dir` JWE without protected header and without `aad`; the 4.x deprecations removed |
| 5.1 | Jun 2027 | ≥ 8.4 | 7.4, 8.x | HPKE for JWE ([#729](https://github.com/web-token/jwt-framework/issues/729)); SLH-DSA ([#842](https://github.com/web-token/jwt-framework/issues/842)) and post-quantum key management ([#841](https://github.com/web-token/jwt-framework/issues/841)), experimental |
| 5.2 | Dec 2027 | ≥ 8.4 | 7.4, 8.4, 9.x | Symfony 9; composite ML-DSA ([#840](https://github.com/web-token/jwt-framework/issues/840)); hybrid ML-KEM key management ([#841](https://github.com/web-token/jwt-framework/issues/841)) |
| 5.3 | Dec 2028 | ≥ 8.4 | 7.4, 8.4, 9.x | The post-quantum algorithms become stable once IANA registers them |
| 5.4 | Dec 2029 | ≥ 8.4 | 8.4, 9.x | Last 5.x minor version, released with 6.0 |
| 6.0 | Dec 2029 | as Symfony 10 | 8.4, 9.4, 10.x | Next generation |

### OTPHP

11.6 ends the 11.x series, and 12.0 follows in December 2027. OTPHP uses Symfony utility components only.

| Version | Wave | PHP | Symfony | What it brings |
|---|---|---|---|---|
| 11.6 | Dec 2026 | ≥ 8.1 | 6.4, 7.x, 8.x | Last 11.x minor version; faster code generation; PHP 8.6 |
| 12.0 | Dec 2027 | ≥ 8.4 | 7.4, 8.4, 9.x | The 11.x deprecations removed |
| 12.1 to 12.3 | Jun 2028 to Jun 2029 | ≥ 8.4 | 7.4, 8.4, 9.x | As needed |
| 12.4 | Dec 2029 | ≥ 8.4 | 7.4, 8.4, 9.x | Last 12.x minor version, released with 13.0 |
| 13.0 | Dec 2029 | as Symfony 10 | 8.4, 9.4, 10.x | Next generation |

### WebAuthn Framework

5.4 and 6.0 are released together in December 2026, and the 6.x series runs until December 2029. `web-auth/ux`
follows the same version numbers, in the same wave.

| Version | Wave | PHP | Symfony | What it brings |
|---|---|---|---|---|
| 5.4 | Dec 2026 | ≥ 8.2 | 6.4, 7.x, 8.x | Last 5.x minor version, released with 6.0; Secure Payment Confirmation; the credProtect, credBlob and minPinLength extensions; the signal API and the helpers of WebAuthn Level 3; enterprise attestation; the Doctrine mapping of the bundle deprecated; COSE 4.9 and its ML-DSA |
| 6.0 | Dec 2026 | ≥ 8.4 | 7.4, 8.x | The Doctrine mapping and `DoctrineCredentialSourceRepository` removed ([#1010](https://github.com/web-auth/webauthn-framework/pull/1010)); the 5.x deprecations removed |
| 6.1 | Jun 2027 | ≥ 8.4 | 7.4, 8.x | As needed |
| 6.2 | Dec 2027 | ≥ 8.4 | 7.4, 8.4, 9.x | Symfony 9; COSE 5 |
| 6.3 | Dec 2028 | ≥ 8.4 | 7.4, 8.4, 9.x | The post-quantum algorithms of authenticators once they exist, composite ML-DSA through COSE |
| 6.4 | Dec 2029 | ≥ 8.4 | 8.4, 9.x | Last 6.x minor version, released with 7.0 |
| 7.0 | Dec 2029 | as Symfony 10 | 8.4, 9.4, 10.x | Next generation |

5.4 receives security fixes until December 2027.

### Web Push Framework

3.3 ends the 3.x series, and 4.0 follows in December 2027.

| Version | Wave | PHP | Symfony | What it brings |
|---|---|---|---|---|
| 3.3 | Dec 2026 | ≥ 8.2 | 6.4, 7.x, 8.x | Last 3.x minor version; Declarative Web Push ([#88](https://github.com/Spomky-Labs/web-push/pull/88)); the `WebPush\Bundle\Service` classes deprecated; Symfony 6.2 and 6.3 dropped |
| 4.0 | Dec 2027 | ≥ 8.4 | 7.4, 8.4, 9.x | The 3.x deprecations removed; JWT Framework 5 for VAPID |
| 4.1 to 4.3 | Jun 2028 to Jun 2029 | ≥ 8.4 | 7.4, 8.4, 9.x | Changes of the Push specifications |
| 4.4 | Dec 2029 | ≥ 8.4 | 7.4, 8.4, 9.x | Last 4.x minor version, released with 5.0 |
| 5.0 | Dec 2029 | as Symfony 10 | 8.4, 9.4, 10.x | Next generation |

### PWA Bundle

1.6 ends the 1.x series, and 2.0 follows in December 2027. A minor version can follow a change of the manifest or
service worker specifications without waiting for a wave.

| Version | Wave | PHP | Symfony | What it brings |
|---|---|---|---|---|
| 1.6 | Dec 2026 | ≥ 8.2 | 6.4, 7.x, 8.x | Last 1.x minor version; localized manifest members; the `pwa:create:config` command; the Workbox version, the Workbox CDN and the bundled Stimulus controllers deprecated; PHP 8.6 and Symfony 8.2 |
| 2.0 | Dec 2027 | ≥ 8.4 | 7.4, 8.4, 9.x | The 1.x deprecations removed; Web Push Framework 4 |
| 2.1 to 2.3 | Jun 2028 to Jun 2029 | ≥ 8.4 | 7.4, 8.4, 9.x | Changes of the browser specifications |
| 2.4 | Dec 2029 | ≥ 8.4 | 7.4, 8.4, 9.x | Last 2.x minor version, released with 3.0 |
| 3.0 | Dec 2029 | as Symfony 10 | 8.4, 9.4, 10.x | Next generation |

### Access Control Framework

1.0 is the first release. Its requirements, PHP 8.4 and Symfony 8.1, already match those of December 2027, so
Access Control Framework has no major version that year: its next one is 2.0, in December 2029.

| Version | Wave | PHP | Symfony | What it brings |
|---|---|---|---|---|
| 1.0 | Dec 2026 | ≥ 8.4 | 8.1+ | First release |
| 1.1 | Jun 2027 | ≥ 8.4 | 8.1+ | Feedback from the first users; migrating from Symfony Security |
| 1.2 | Dec 2027 | ≥ 8.4 | 8.4, 9.x | Symfony 8.4 LTS and 9.0; Symfony 8.1 to 8.3 dropped |
| 1.3 | Dec 2028 | ≥ 8.4 | 8.4, 9.x | New features |
| 1.4 | Dec 2029 | ≥ 8.4 | 8.4, 9.x | Last 1.x minor version, released with 2.0 |
| 2.0 | Dec 2029 | as Symfony 10 | 9.4, 10.x | Next generation |
