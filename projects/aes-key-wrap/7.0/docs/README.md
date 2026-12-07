---
description: AES key wrapping for PHP, after RFC 3394 and RFC 5649
---

# AES Key Wrap

AES Key Wrap encrypts a key with another key. The key encryption key, the KEK, is an AES key; the key it
protects is any secret, usually the key that encrypts a message. The result carries an integrity check:
unwrapping it with another KEK, or after it was altered, fails instead of returning garbage.

The library implements both forms of the algorithm:

| Specification | What it wraps |
|---|---|
| [RFC 3394](https://datatracker.ietf.org/doc/html/rfc3394) | A key made of one or more 64-bit blocks |
| [RFC 5649](https://datatracker.ietf.org/doc/html/rfc5649) | A key of any length from one byte, padded |

```php
use AESKW\A128KW;

$kek = hex2bin('000102030405060708090A0B0C0D0E0F');
$key = hex2bin('00112233445566778899AABBCCDDEEFF');

$wrapped = A128KW::wrap($kek, $key);
// 1FA68B0A8112B447AEF34BD8FB5A7B829D3E862371D2CFE5, the vector of RFC 3394 section 4.1

A128KW::unwrap($kek, $wrapped) === $key; // true
```

## Where you meet it

-   **JWE**: the `A128KW`, `A192KW` and `A256KW` key management algorithms of
    [RFC 7518](https://datatracker.ietf.org/doc/html/rfc7518#section-4.4), and the PBES2 and ECDH-ES
    variants that wrap with a derived key. [JWT Framework](https://docs.spomky-labs.com/jwt/) uses this
    library for them.
-   **COSE**: the AES key wrap algorithms of
    [RFC 9053](https://datatracker.ietf.org/doc/html/rfc9053#section-6.2.1), which
    [COSE](https://docs.spomky-labs.com/cose/) implements with this library.

## Where to go next

-   [Installation](the-project/installation.md): the package and what it needs.
-   [Wrapping and unwrapping](usage.md): the three classes, the padding and the errors.
