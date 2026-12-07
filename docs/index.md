---
description: The documentation of the open-source security libraries for PHP published by Slabs.
hide:
  - navigation
  - toc
---

# Open-source security libraries for PHP

The documentation of each library: what it does, the specifications it implements, how to install it and
where to ask about it.

## The frameworks

What an application installs for what it does: who the user is, what they may do, and the tokens and
certificates that carry the answer.
{ .sl-lead }

<div class="sl-cards">
<a class="sl-card" href="/webauthn/">
<span class="sl-card__label">Authentication</span>
<span class="sl-card__title">WebAuthn Framework</span>
<span class="sl-card__excerpt">WebAuthn and passkeys for PHP and Symfony.</span>
<span class="sl-card__meta">web-auth/webauthn-lib</span>
</a>
<a class="sl-card" href="/jwt/">
<span class="sl-card__label">Tokens</span>
<span class="sl-card__title">JWT Framework</span>
<span class="sl-card__excerpt">JSON Web Tokens for PHP and Symfony: signature (JWS), encryption (JWE) and keys (JWK).</span>
<span class="sl-card__meta">web-token/jwt-framework</span>
</a>
<a class="sl-card" href="/otphp/">
<span class="sl-card__label">One-time passwords</span>
<span class="sl-card__title">OTPHP</span>
<span class="sl-card__excerpt">TOTP and HOTP one-time passwords, after RFC 6238 and RFC 4226.</span>
<span class="sl-card__meta">spomky-labs/otphp</span>
</a>
<a class="sl-card" href="/acf/">
<span class="sl-card__label">Authorization</span>
<span class="sl-card__title">Access Control Framework</span>
<span class="sl-card__excerpt">Authorization for PHP and Symfony: decides whether a requester is allowed to perform an action on a subject.</span>
<span class="sl-card__meta">spomky-labs/access-control-lib</span>
</a>
<a class="sl-card" href="/pki/">
<span class="sl-card__label">Certificates</span>
<span class="sl-card__title">PKI Framework</span>
<span class="sl-card__excerpt">X.509 certificates, ASN.1 and public key infrastructure.</span>
<span class="sl-card__meta">spomky-labs/pki-framework</span>
</a>
</div>

## For Symfony applications

Bundles that hand an application a capability of the web platform, configured rather than written.
{ .sl-lead }

<div class="sl-cards">
<a class="sl-card" href="/pwa/">
<span class="sl-card__label">Progressive web apps</span>
<span class="sl-card__title">PWA Bundle</span>
<span class="sl-card__excerpt">Progressive web apps for Symfony: manifest, service worker and offline support.</span>
<span class="sl-card__meta">spomky-labs/pwa-bundle</span>
</a>
<a class="sl-card" href="/web-push/">
<span class="sl-card__label">Notifications</span>
<span class="sl-card__title">Web Push Framework</span>
<span class="sl-card__excerpt">Web push notifications for PHP and Symfony.</span>
<span class="sl-card__meta">spomky-labs/web-push-lib</span>
</a>
<a class="sl-card" href="/dbsc/">
<span class="sl-card__label">Sessions</span>
<span class="sl-card__title">DBSC Bundle</span>
<span class="sl-card__excerpt">Device Bound Session Credentials for Symfony: a stolen session cookie stops working on another machine.</span>
<span class="sl-card__meta">spomky-labs/dbsc-bundle</span>
</a>
</div>

## The building blocks

The encoding and the cryptography the frameworks above stand on. Composer installs them for you; their
documentation is here for the day you read a stack trace or write a layer of your own.
{ .sl-lead }

<div class="sl-cards sl-cards--compact">
<a class="sl-card sl-card--compact" href="/cbor/">
<span class="sl-card__title">CBOR PHP</span>
<span class="sl-card__excerpt">CBOR encoding and decoding, after RFC 8949.</span>
<span class="sl-card__meta">spomky-labs/cbor-php</span>
</a>
<a class="sl-card sl-card--compact" href="/cose/">
<span class="sl-card__title">COSE</span>
<span class="sl-card__excerpt">COSE signing, encryption and key management, after RFC 9052 and RFC 9053.</span>
<span class="sl-card__meta">web-auth/cose-lib</span>
</a>
<a class="sl-card sl-card--compact" href="/aes-key-wrap/">
<span class="sl-card__title">AES Key Wrap</span>
<span class="sl-card__excerpt">A key encrypted with another key, after RFC 3394 and RFC 5649.</span>
<span class="sl-card__meta">spomky-labs/aes-key-wrap</span>
</a>
</div>

## Roadmap

Minor versions in December and June, and a new major version after each Symfony LTS: the [roadmap](roadmap.md)
says when each library releases them, which versions are maintained on a given date, and the PHP and Symfony
versions they support.
{ .sl-lead }

## Security

A vulnerability is reported privately, never in a public issue. The [security page](security/index.md)
says how, and lists the published advisories of each library with the versions that fix them.
{ .sl-lead }
