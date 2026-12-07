---
description: The package, the versions of PHP and the extensions it needs
---

# Installation

```bash
composer require spomky-labs/aes-key-wrap
```

That is all. The library has no service to register and no configuration.

## Requirements

* **PHP 8.0 or later.** The continuous integration tests every version from 8.0.
* **The `openssl` extension**, which does the AES encryption, with the AES-ECB ciphers it ships by
  default.
* **The `mbstring` extension**, which splits the keys into blocks.

The package has no other dependency.

## Checking it works

```php
use AESKW\A128KW;

$wrapped = A128KW::wrap(
    hex2bin('000102030405060708090A0B0C0D0E0F'),
    hex2bin('00112233445566778899AABBCCDDEEFF')
);

echo strtoupper(bin2hex($wrapped));
// 1FA68B0A8112B447AEF34BD8FB5A7B829D3E862371D2CFE5
```

The output is the test vector of [RFC 3394 section 4.1](https://datatracker.ietf.org/doc/html/rfc3394#section-4.1).
