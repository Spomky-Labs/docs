# Encryption algorithms

This framework comes with several encryption algorithms. These algorithms are in the following namespaces:

* `Jose\Component\Encryption\Algorithm\KeyEncryption`: key encryption algorithms
* `Jose\Component\Encryption\Algorithm\ContentEncryption`: content encryption algorithms

## Main algorithms

### Key encryption

!!! info

    `spomky-labs/aes-key-wrap` is required for \*KW algorithms

| Algorithm | Additional header parameter |
|---|---|
| A128KW<br>A192KW<br>A256KW | No |
| A128GCMKW<br>A192GCMKW<br>A256GCMKW | `iv`:  (initialization vector) this value is the base64url-encoded representation of the 96-bit IV value used for the key encryption operation.<br>`tag`: (authentication tag) the value is the base64url-encoded representation of the 128-bit Authentication Tag value resulting from the key encryption operation. |
| dir | No |
| ECDH-ES<br>ECDH-ES+A128KW<br>ECDH-ES+A192KW<br>ECDH-ES+A256KW | `epk`: (ephemeral public key) value created by the originator. |
| ECDH-SS<br>ECDH-SS+A128KW<br>ECDH-SS+A192KW<br>ECDH-SS+A256KW | No |
| PBES2-HS256+A128KW<br>PBES2-HS384+A192KW<br>PBES2-HS512+A256KW | `p2s`: (PBES2 salt input) encodes a Salt Input value, which is used as part of the PBKDF2 salt value.<br>`p2c`: (PBES2 count) contains the PBKDF2 iteration count, represented as a positive JSON integer. |
| RSA1_5<br>RSA-OAEP<br>RSA-OAEP-256 |  |

!!! warning

    Please note that the additional header parameters **MUST** be present and **MUST** be understood. Depending on the algorithm you use, you may be required to check headers BEFORE the decryption operation. Please create a [custom Header Checker](../header-checker.md) for theses parameters.

### Content encryption

| Algorithm                                                    | Namespace                                                             |
| ------------------------------------------------------------ | --------------------------------------------------------------------- |
|A128GCM<br>A192GCM<br>A256GCM| `Jose\Component\Encryption\Algorithm\ContentEncryption` |
|A128CBC-HS256<br>A192CBC-HS384<br>A256CBC-HS512| `Jose\Component\Encryption\Algorithm\ContentEncryption` |

!!! info

    The AES-CBC-HMAC algorithms compute the authentication tag of a token that has an AAD as RFC 7518 requires. A token of that kind built by a version older than 4.3 is not decrypted. See [AES-CBC-HMAC tokens with an AAD](../../advanced-topics/encrypted-tokens/additional-authentication-data-aad.md#aes-cbc-hmac-tokens-with-an-aad).

!!! danger

    The algorithm `RSA1_5` is deprecated due to known [security vulnerability](https://en.wikipedia.org/wiki/Adaptive_chosen-ciphertext_attack).

    The algorithms `ECDH-ES*` are not recommended unless used with the `OKP` key type.

### The `RSA1_5` algorithm

`RSA1_5` lives in its own package, so that enabling an algorithm whose padding is vulnerable to the Bleichenbacher adaptive chosen-ciphertext attack is an explicit and auditable decision:

```bash
composer require web-token/jwt-rsa15
```

```php
<?php

use Jose\Rsa15\KeyEncryption\RSA15;
```

`Jose\Rsa15\KeyEncryption\RSA15` is a final class: implement `KeyEncryption` instead of extending it. In the Symfony Bundle, the configuration alias is `RSA1_5`, and the algorithm is available once the package is installed.

!!! warning

    4.x kept `Jose\Component\Encryption\Algorithm\KeyEncryption\RSA15` in the library, as an empty subclass of the class above, and the library required `web-token/jwt-rsa15`. 5.0 removed that class, and the library only suggests the package: require it explicitly and import `Jose\Rsa15\KeyEncryption\RSA15`. See the [migration guide](../../migration/from-v4.4-to-v5.0.md#algorithms).

### Curves supported by the key agreement algorithms

The `ECDH-ES*` and `ECDH-SS*` algorithms accept:

* `EC` keys using the `P-256`, `P-384`, `P-521`, `BP-256`, `BP-384` or `BP-512` curve,
* `OKP` keys using the `X25519` curve (OpenSSL or SODIUM extension) or the `X448` curve (OpenSSL extension).

The `BP-*` curves are the Brainpool curves. They are part of the core library and do not require the experimental package. Please read the [warning about their interoperability](../key-jwk-and-key-set-jwkset/key-management.md#elliptic-curve-key-pair) before using them.

## Key requirements

The algorithms check the keys they are given and the keys a token carries. A key that does not meet the requirements below makes `build()` throw. On decryption, it is not used and the decrypter moves on to the next key of the key set: a token that no key can decrypt is rejected as usual.

### Direct encryption (`dir`)

With `dir`, the `oct` key is the content encryption key (CEK) itself, so its size is set by the content encryption algorithm:

| Content encryption algorithm | Key size |
|---|---|
| A128GCM<br>A192GCM<br>A256GCM | 128 bits<br>192 bits<br>256 bits |
| A128CBC-HS256<br>A192CBC-HS384<br>A256CBC-HS512 | 256 bits<br>384 bits<br>512 bits |

The AES-CBC-HMAC algorithms need twice the size their name suggests, as half of the key authenticates the content and the other half encrypts it: a 128-bit key is too short for `A128CBC-HS256`. With `dir`, the `alg` member of the key, when present, names the content encryption algorithm:

```php
use Jose\Component\KeyManagement\JWKFactory;

$jwk = (new JWKFactory())->oct(512, ['alg' => 'A256CBC-HS512', 'use' => 'enc']);
```

A key of any other size is refused: `build()` throws an `InvalidArgumentException` (`Invalid CEK size`), and the decrypter does not decrypt with it.

!!! warning

    4.x used the first bytes of a longer key, as many as the CEK has, with a deprecation notice. 5.0 refuses it: replace the key with these first bytes, and the tokens already issued still decrypt. See the [migration guide](../../migration/from-v4.4-to-v5.0.md#refused-by-default).

A `dir` JWE that has neither a protected header nor an AAD is refused. Such a token only exists in the JSON serializations, with `alg` and `enc` in the per-recipient header. Its content would be encrypted with an empty AAD, as AES-GCM key wrapping encrypts a key, so under a key used for both, one could pass for the other. `build()` throws an `InvalidArgumentException`:

```text
A "dir" JWE must have a protected header or additional authenticated data: set "alg" and "enc" in the shared protected header.
```

The decrypter does not decrypt such a token with any key. Put `alg` and `enc` in the shared protected header; an `alg` member on each key also keeps it to one algorithm. Compact tokens always have a protected header.

!!! warning

    4.x built and decrypted such a token with a deprecation notice. See the [migration guide](../../migration/from-v4.4-to-v5.0.md#refused-by-default).

### Encrypted key of the direct modes

`dir`, `ECDH-ES` and `ECDH-SS` transport no key: the encrypted key of the token is empty. The decrypter refuses a token of these modes whose encrypted key is not empty. In the JSON serializations, an `encrypted_key` member set to `""` is still accepted. The tokens built by the library always leave it empty.

### AES key wrapping keys

`A128KW`, `A192KW`, `A256KW`, `A128GCMKW`, `A192GCMKW` and `A256GCMKW` need an `oct` key of exactly 128, 192 or 256 bits, as their name says. Generate it at random; never build it from a text secret or from an environment variable that may be empty:

```php
use Jose\Component\KeyManagement\JWKFactory;

$jwk = (new JWKFactory())->oct(256, ['alg' => 'A256KW', 'use' => 'enc']);
```

A key of any other size, an empty one included, is refused with an `InvalidKeyException` (`Invalid key length.`), to wrap and to unwrap.

!!! warning

    4.x used the first 16, 24 or 32 bytes of a longer key, with a deprecation notice. 5.0 refuses it: replace the key with these first bytes, and the tokens already issued still decrypt. See the [migration guide](../../migration/from-v4.4-to-v5.0.md#refused-by-default).

The same goes for the experimental `A128CTR`, `A192CTR` and `A256CTR` (128, 192 and 256 bits) and `chacha20-poly1305` (256 bits) key encryption algorithms.

The decrypter also checks the size of a wrapped key before unwrapping it, and rejects any other size with `Invalid encrypted key size`:

* AES Key Wrap (`A*KW`, `PBES2-*` and `ECDH-*+A*KW`) adds 64 bits: the encrypted key must have the CEK size plus 64 bits;
* AES-GCM key wrapping (`A*GCMKW`) adds nothing, because its tag is the `tag` header parameter: the encrypted key must have the CEK size.

### RSA keys

Every RSA algorithm, the signature ones included, refuses a key beyond the limits of OpenSSL:

* a modulus longer than 16384 bits;
* a public exponent longer than the modulus;
* a public exponent longer than 64 bits when the modulus is longer than 3072 bits.

Every key that OpenSSL accepts is still accepted. Use keys of 2048 bits at least.

`RSA-OAEP` and `RSA-OAEP-256` handle a single RSA block, as RFC 7518 requires:

* the CEK must fit in one block. With a key shorter than 2048 bits it may not: `RSA-OAEP-256` with a 1024-bit key and `A256CBC-HS512` throws `Message too long`;
* an encrypted key longer or shorter than the modulus is refused (`Unable to decrypt`). Conforming senders always produce an encrypted key as long as the modulus. 4.x decrypted a shorter one with a deprecation notice.

The RSA public key operation, which encrypts with `RSA-OAEP`, `RSA-OAEP-256` and `RSA1_5`, is computed by OpenSSL: its cost does not depend on the GMP or BCMath extension. Decryption is computed in PHP, where GMP remains recommended.

### Ephemeral public key (`epk`)

With `ECDH-ES` and its `+A*KW` variants, the token carries the ephemeral public key of the sender in its `epk` header parameter. That key must be a point of the curve of the recipient key, with coordinates no longer than the size of the curve; otherwise the token is refused with `Unable to derive the key`. These checks come before any costly computation, with or without the GMP extension.

`ECDH-SS` refuses the same way a sender key on another curve than the recipient key.

### Key operations (`key_ops`)

When a key has a `key_ops` parameter, it must allow the operation the key is used for. The operations are read according to the key management mode:

| Key management mode | To build a token | To decrypt a token |
|---|---|---|
| `dir` | `encrypt` | `decrypt` |
| `ECDH-ES`, `ECDH-SS` and their `+A*KW` variants | `deriveKey`, `deriveBits`, `encrypt` or `wrapKey` | `deriveKey`, `deriveBits`, `decrypt` or `unwrapKey` |
| The other algorithms | `encrypt`, `wrapKey` or `deriveKey` | `decrypt`, `unwrapKey` or `deriveBits` |

* With `dir`, the key encrypts the content. A key that only allows `wrapKey` or `deriveKey` to build, or `unwrapKey` or `deriveBits` to decrypt, is refused (`Key cannot be used to encrypt the content: its "key_ops" parameter does not contain "encrypt".`): add `encrypt` and `decrypt` to such keys, or remove their `key_ops` parameter. 4.x used such a key with a deprecation notice.
* The key agreement algorithms accept both `deriveKey` and `deriveBits`, to build and to decrypt, as WebCrypto exports an ECDH key with either.

Keys without `key_ops` are not concerned.

## Experimental algorithms

The following algorithms are experimental and must not be used in production unless you know what you are doing. **They are proposed for testing purpose only.**

### Key encryption

| Algorithm | Description |
|---|---|
| A128CTR<br>A192CTR<br>A256CTR | AES CTR based encryption |
| Chacha20+Poly1305 | *Please note that this algorithm requires OpenSSL 1.1* |
| RSA-OAEP-384<br>RSA-OAEP-512 | Same algorithm as RSA-OAEP-256 but with SHA-384 and SHA-512 hashing functions |

### Content encryption

| Algorithm | Description |
|---|---|
| A128CCM-16-128<br>A128CCM-16-64<br>A128CCM-64-128<br>A128CCM-64-64<br>A256CCM-16-128<br>A256CCM-16-64<br>A256CCM-64-128<br>A256CCM-64-64 | AES-CCM based algorithms |

## How to use

These algorithms have to be used with the [Algorithm Manager](../algorithm-management-jwa.md). The JWE builder and decrypter take two managers: one for the key encryption algorithms, one for the content encryption algorithms.

```php
<?php

use Jose\Component\Core\AlgorithmManager;
use Jose\Component\Encryption\Algorithm\KeyEncryption\A128KW;
use Jose\Component\Encryption\Algorithm\KeyEncryption\PBES2HS256A128KW;
use Jose\Component\Encryption\Algorithm\ContentEncryption\A128CBCHS256;

$keyEncryptionAlgorithmManager = new AlgorithmManager([
    new A128KW(),
    new PBES2HS256A128KW(),
]);
$contentEncryptionAlgorithmManager = new AlgorithmManager([
    new A128CBCHS256(),
]);
```

By default, `PBES2*` algorithms use the following parameter values:

* Salt size: 64 bytes (512 bits)
* Count: 4096&#x20;

You may need to use other values. This can be done during the instantiation of the algorithm:

Example with 16 bytes (128 bits) salt and 1024 counts:

```php
<?php

use Jose\Component\Core\AlgorithmManager;
use Jose\Component\Encryption\Algorithm\KeyEncryption\PBES2HS256A128KW;

$algorithmManager = new AlgorithmManager([
    new PBES2HS256A128KW(16, 1024),
]);
```

### The iteration count cap of PBES2

The sender of a token chooses its iteration count, the `p2c` header parameter, and the decrypter derives each password it tries with that count. The third argument of the constructor, `max_count`, is the highest count accepted when decrypting: 1,000,000 by default. A token above it is rejected before any derivation.

```php
<?php

use Jose\Component\Core\AlgorithmManager;
use Jose\Component\Encryption\Algorithm\KeyEncryption\PBES2HS256A128KW;

$algorithmManager = new AlgorithmManager([
    new PBES2HS256A128KW(64, 600_000, 1_200_000), // salt size, count, max_count
]);
```

The cap bounds what one token may cost, so it is shared:

* **between the recipients of a token**: in a token with N recipients, each one may request at most `max_count / N` iterations. See [Maximum number of recipients](jwe-loading.md#maximum-number-of-recipients).
* **between the passwords tried for a recipient**. The decrypter tries the keys of the key set one after the other, and each password costs one derivation at the count of the token: a token at the cap, decrypted with a key set holding 8 passwords, would cost 8 derivations at the cap. The passwords tried for a recipient share its part of the cap, and the keys beyond that share are not tried. Only the keys that are derived count: keys of another type are left out, and so are keys whose `alg`, `use` or `key_ops` excludes the algorithm. 4.x tried them all, with a deprecation notice beyond the share.

To size the cap, multiply the count of the tokens you receive by the number of passwords they may have to go through. With the default count (4,096) and the default cap, 244 passwords can be tried. With 600,000 iterations and two passwords in rotation, set `max_count` to 1,200,000. Otherwise, put the current password first in the key set: a token encrypted for it is decrypted by the first derivation and triggers nothing.
