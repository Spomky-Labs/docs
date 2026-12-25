# Signature algorithms

This framework comes with several signature algorithms. These algorithms are in the following namespace: `Jose\Component\Signature\Algorithm`.

| Algorithm | Description |
|---|---|
| HS256<br>HS384<br>HS512 | HMAC with SHA-2 Functions |
| ES256<br>ES384<br>ES512 | Elliptic Curve Digital Signature Algorithm (ECDSA) |
| ES256K | ECDSA over the secp256k1 curve with SHA-256 (RFC 8812), see below |
| RS256<br>RS384<br>RS512 | RSASSA-PKCS1 v1_5 |
| PS256<br>PS384<br>PS512 | RSASSA-PSS |
| Ed25519<br>Ed448 | Edwards-curve Digital Signature Algorithm (EdDSA), fully-specified per RFC 9864 |
| ML-DSA-44<br>ML-DSA-65<br>ML-DSA-87 | Module-Lattice-Based Digital Signature Algorithm (ML-DSA, FIPS 204), post-quantum, per RFC 9964. Needs OpenSSL 3.5 |
| EdDSA (*only with the* Ed25519 *curve*) | Verification only: deprecated by RFC 9864, sign with `Ed25519`. See below |
| none | **Not a secure algorithm. Please use with caution** |

### The `ES256K` algorithm

`ES256K` (ECDSA over the secp256k1 curve with SHA-256, [RFC 8812](https://www.rfc-editor.org/rfc/rfc8812.html)) is `Jose\Component\Signature\Algorithm\ES256K`, next to `ES256`, and the Symfony Bundle registers it under the `ES256K` alias like any other algorithm. Keys are `EC` keys with `crv: secp256k1`; an `ES256KKeyAnalyzer` checks them.

```php
<?php

use Jose\Component\Signature\Algorithm\ES256K;
```

The class is final: extend `ECDSA` or implement `SignatureAlgorithm` for an algorithm of your own.

!!! warning

    `Jose\Experimental\Signature\ES256K`, the class of the experimental package that 4.x kept as a deprecated subclass, and its service in the bundle are removed in 5.0. Change the `use` statement. See the [migration guide](../../migration/from-v4.4-to-v5.0.md#algorithms).

    Known limitation: a secp256k1 key exported to PEM cannot be loaded back through the key loader on some OpenSSL builds. Keep such keys as JWK.

### RSA keys

The `RS*` and `PS*` algorithms refuse an RSA key beyond the limits of OpenSSL, as the encryption algorithms do: see [RSA keys](../encrypted-tokens-jwe/encryption-algorithms.md#rsa-keys). When `JWSVerifier` is given such a key, the verification with that key fails and the next key of the key set is tried.

The verification of `PS256`, `PS384` and `PS512` signatures computes the RSA public operation with OpenSSL: its cost does not depend on the GMP or BCMath extension. Signing with these algorithms is computed in PHP, where GMP remains recommended.

### The `Ed25519` and `Ed448` algorithms

[RFC 9864](https://www.rfc-editor.org/rfc/rfc9864.html) registers the fully-specified `Ed25519` and `Ed448` algorithms and deprecates the polymorphic `EdDSA`: the name of the algorithm alone must say which curve is in use. The keys are the same as for `EdDSA` (an `OKP` key with `crv: Ed25519` or `crv: Ed448`): only the `alg` value differs.

```php
<?php

use Jose\Component\Core\AlgorithmManager;
use Jose\Component\Signature\Algorithm\Ed25519;
use Jose\Component\Signature\Algorithm\Ed448;

$algorithmManager = new AlgorithmManager([new Ed25519(), new Ed448()]);
```

Each algorithm accepts its own curve only: `Ed25519` refuses a key on `Ed448` and `Ed448` a key on `Ed25519`, with an `InvalidKeyException`.

* `Ed25519` runs on the `sodium` extension when it is loaded, and on OpenSSL otherwise.
* `Ed448` runs on OpenSSL only. `Ed448::isSupported()` tells whether the platform can run it; the constructor throws a `MissingDependencyException` when it cannot, and the Symfony Bundle registers the algorithm only when it can run.

!!! warning

    **`EdDSA` verifies only.** RFC 9864 deprecates the polymorphic identifier, so `EdDSA::sign()` throws a `LogicException`: `Signing with the "EdDSA" algorithm is not possible. Use the fully-specified "Ed25519" algorithm instead: the key is unchanged, only the "alg" value differs.` Verification is unchanged, so the tokens already in circulation still verify: keep `EdDSA` in the algorithm manager of the verifiers as long as such tokens must be accepted.

    When tokens signed with `EdDSA` are still issued, for instance by an issuer that runs 4.x, which signed with a deprecation notice, migrate in this order:

    1. register `Ed25519` next to `EdDSA` on the verifiers, so that both `alg` values are accepted;
    2. switch the issuer to `Ed25519`: same key, `alg: Ed25519` in the header;
    3. once no `EdDSA` token is in circulation any more, drop `EdDSA` from the verifiers.

    A key carrying `alg: EdDSA` is refused by the `Ed25519` algorithm, and a key carrying `alg: Ed25519` by `EdDSA`: update the `alg` of the keys with the issuer, or leave it out during the migration. The key analyzer reports keys still declaring `alg: EdDSA`.

### The `ML-DSA-44`, `ML-DSA-65` and `ML-DSA-87` algorithms

[RFC 9964](https://www.rfc-editor.org/rfc/rfc9964.html) registers ML-DSA ([FIPS 204](https://csrc.nist.gov/pubs/fips/204/final), the module-lattice signature scheme) for JOSE: the first post-quantum signature of the registries. The three parameter sets are the pure ML-DSA of FIPS 204 with an empty context: no HashML-DSA, which section 7.2 of the RFC excludes.

The keys are of the `AKP` type (section 3), with `pub` the encoded public key and `priv` the **32-byte seed**, the only private key representation the RFC allows (section 4), from which the whole key is derived. `alg` is **required** on every AKP key: the type says nothing about the algorithm.

```php
<?php

use Jose\Component\Core\AlgorithmManager;
use Jose\Component\KeyManagement\JWKFactory;
use Jose\Component\Signature\Algorithm\MLDSA44;
use Jose\Component\Signature\Algorithm\MLDSA65;
use Jose\Component\Signature\Algorithm\MLDSA87;

$algorithmManager = new AlgorithmManager([new MLDSA44(), new MLDSA65(), new MLDSA87()]);

$key = (new JWKFactory())->mldsa('ML-DSA-65', ['use' => 'sig']);
// {"kty":"AKP","alg":"ML-DSA-65","pub":"...","priv":"...32-byte seed...","use":"sig"}
```

Before OpenSSL sees a key, the algorithm checks it as section 7.3 requires: `alg` present and equal to the algorithm, `pub` of the size of the parameter set (1312, 1952 or 2592 bytes), `priv` of exactly 32 bytes, and (when the key carries both) that `pub` is the key the seed expands to. Signatures are 2420, 3309 or 4627 bytes; a signature of another length is `false` before any computation.

!!! warning

    **Platform requirement.** The computation is OpenSSL's, and needs an **OpenSSL 3.5** runtime. The OpenSSL check is a runtime probe (`OPENSSL_VERSION_TEXT` reports the headers PHP was built against, not the library it loaded), so `MLDSA44::isSupported()` tells whether the platform can run the algorithms; the constructors throw a `MissingDependencyException` naming the missing piece, and the Symfony Bundle registers the algorithms only when they can run.

### The `none` algorithm

`none` lives in its own package, so that enabling it is an explicit and auditable decision:

```bash
composer require web-token/jwt-unsecured
```

```php
<?php

use Jose\Unsecured\Signature\None;
```

It is deliberately **not** part of `web-token/jwt-experimental`: `none` is perfectly standard, and an application asking for `Blake2b` should not get it in the bargain.

`Jose\Unsecured\Signature\None` is a final class: implement `SignatureAlgorithm` for an algorithm of your own. In the Symfony Bundle, the configuration alias is `none`.

!!! warning

    `Jose\Component\Signature\Algorithm\None`, the deprecated subclass 4.x kept in the library, is removed in 5.0, and `web-token/jwt-library` no longer requires `web-token/jwt-unsecured`: require the package yourself. See the [migration guide](../../migration/from-v4.4-to-v5.0.md#algorithms).

!!! danger

    `none` disables signature verification altogether. Read [Security Recommendations](../../introduction/security-recommendations.md#avoid-weak-algorithms) before enabling it.

### Experimental algorithms

The following signature algorithms are experimental and must not be used in production unless you know what you are doing. **They are proposed for testing purpose only.**

They are provided through the package `web-token/jwt-experimental`.

| Algorithm | Description                                                                    |
| --------- | ------------------------------------------------------------------------------ |
| RS1       | RSASSA-PKCS1 v1\_5 with SHA-1 hashing function                                |
| HS1       | HMAC with SHA-1 hashing function                                               |
| HS256/64  | HMAC with SHA-256 truncated to 64 bits                                         |
| BP256R1   | ECDSA using the brainpoolP256r1 curve (`BP-256`) and SHA-256                   |
| BP384R1   | ECDSA using the brainpoolP384r1 curve (`BP-384`) and SHA-384                   |
| BP512R1   | ECDSA using the brainpoolP512r1 curve (`BP-512`) and SHA-512                   |
| Blake2b   | Blake2b MAC algorithm. Sodium extension required |

!!! warning

    The Brainpool algorithms and their curves are **not registered with IANA**. The identifiers `BP256R1`/`BP384R1`/`BP512R1` and `BP-256`/`BP-384`/`BP-512` follow the convention already adopted by the other implementations, so tokens using them are only interoperable with the implementations sharing that convention.

    The curves themselves are part of the core library: [creating a Brainpool key](../key-jwk-and-key-set-jwkset/key-management.md#elliptic-curve-key-pair) or using one with `ECDH-ES`/`ECDH-SS` does not require the experimental package.

## How to use

These algorithms have to be used with the [Algorithm Manager](../algorithm-management-jwa.md). They do not need any arguments.

Example:

```php
<?php

use Jose\Component\Core\AlgorithmManager;
use Jose\Component\Signature\Algorithm\PS256;
use Jose\Component\Signature\Algorithm\ES512;
use Jose\Unsecured\Signature\None; // web-token/jwt-unsecured

$algorithm_manager = new AlgorithmManager([
    new PS256(),
    new ES512(),
    new None(),
]);
```
