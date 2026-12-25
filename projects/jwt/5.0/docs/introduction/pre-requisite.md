# Prerequisites

This framework needs at least:

* PHP 8.4+
* `brick/math` 0.18+ (Composer installs it)
* Symfony 7.4 or 8.x, for the Symfony bundle
* Extensions (required):
  * openssl

* Extensions (recommended):
  * gmp or bcmath (for better performance with RSA/PSS algorithms)
  * sodium (for a faster Base64URL encoding; Ed25519 and X25519 use it when it is loaded, and OpenSSL otherwise)
  * curl (for loading keys from remote URLs)
* The ML-DSA algorithms (RFC 9964) need an OpenSSL 3.5 runtime; `MLDSA44::isSupported()` tells whether the platform has them.

!!! info

    The `json` extension is built into PHP and does not need to be installed separately.

!!! info

    When the `ext-sodium` extension is available, the framework automatically uses it for Base64URL encoding/decoding operations, providing significant performance improvements.

Please note that cryptographic operations may be really slow, especially RSA functions. It is highly recommended to enable GMP or BCMath.

See [the migration guide](../migration/from-v4.4-to-v5.0.md#requirements) when you upgrade from 4.4.
