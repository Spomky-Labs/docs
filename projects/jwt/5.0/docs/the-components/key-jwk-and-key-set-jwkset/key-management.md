# Key (JWK)

You can create a JWK object using two methods:

* `new JWK(array $values)`: creates a JWK using direct values.
* `JWK::createFromJson(string $json, bool $unbounded = false)`: creates a JWK from a JSON string.

`createFromJson()` refuses a document of more than 4,096 JSON values with a `JsonBoundExceededException` (`The JSON document holds more JSON values than the 4096 that are decoded.`), the bound the serializers apply to a token. Pass `true` as the second argument to decode a larger document you trust, such as one from your own configuration.

Below are all methods available for a JWK object. The variable `$jwk` is a valid JWK object.

!!! warning

    A JWK object is immutable: `JWK` is a `final readonly` class, and the methods that derive a key, such as `toPublic()`, return a new object.

```php
<?php
// Check if the key has a parameter.
$jwk->has('kty');

// Retrieve the key parameter.
$jwk->get('kty');

// Retrieve all key parameters.
$jwk->all();

// Calculate the thumbprint of the key. Acceptable hash algorithms are those returned by the PHP function "hash_algos".
// The members hashed are those of RFC 7638 for "oct", "RSA", "EC" and "OKP" keys,
// and "alg", "kty" and "pub" for "AKP" keys (RFC 9964 section 6).
$jwk->thumbprint('sha256');

// If the key is a private key (RSA, EC, OKP, AKP), it can be converted into public:
$public_key = $jwk->toPublic();

// The JWK object can be serialized into JSON
json_encode($jwk);
```

## Thumbprint URI

[RFC 9278](https://www.rfc-editor.org/rfc/rfc9278.html) wraps the RFC 7638 thumbprint into a URI, `urn:ietf:params:oauth:jwk-thumbprint:<hash-alg>:<thumbprint>`, that identifies a key by its public material. It is the key-based `sub` of an OAuth DPoP proof or of a SIOP v2 `id_token`, the `kid` of OpenID for Verifiable Credentials, OpenID Federation… wherever a key has to be named without a key ID assigned by anyone.

```php
<?php
use Jose\Component\Core\JwkThumbprintUri;

// The URI. The hash function is designated by its IANA name; "sha-256" by default.
$jwk->thumbprintUri();          // urn:ietf:params:oauth:jwk-thumbprint:sha-256:NzbLsXh8uDCcd-6MNwXF4W_7noWXFZAfHkxZsRGC9Xs
$jwk->thumbprintUri('sha-512'); // urn:ietf:params:oauth:jwk-thumbprint:sha-512:...

// A URI received from a peer (e.g. the "sub" of a DPoP proof) can be parsed and matched against a key.
$uri = JwkThumbprintUri::parse($sub);
$uri->hashAlgorithm(); // "sha-256"
$uri->thumbprint();    // "NzbLsXh8uDCcd-6MNwXF4W_7noWXFZAfHkxZsRGC9Xs"
$uri->matches($jwk);   // true when $jwk is the key the URI identifies

// Or built from a key.
$uri = JwkThumbprintUri::fromKey($jwk, 'sha-256');
(string) $uri;         // The URI
```

The `<hash-alg>` component is a name from the IANA [Named Information Hash Algorithm](https://www.iana.org/assignments/named-information/named-information.xhtml) registry, not the name PHP gives to the function: `sha-256` and not `sha256`. The supported names are `sha-256`, `sha-384`, `sha-512`, `sha3-224`, `sha3-256`, `sha3-384` and `sha3-512`; any other name (`md5`, the truncated `sha-256-128`, a PHP name) is refused with an `UnsupportedAlgorithmException`.

On the verifier side, a key set [can be searched by thumbprint URI](key-set-management.md#lookup-by-thumbprint-uri).

## Typed accessors

`get()` returns an undeclared `mixed` and throws when the parameter is absent, so reading a parameter meant writing the same three steps every time: `has()`, `get()`, then a type assertion. The typed accessors do it for you:

```php
<?php
// The key type. Always present.
$jwk->kty();            // string

// The algorithm and the usage this key is restricted to.
// Both return null when the key carries no such restriction.
$jwk->alg();            // ?string
$jwk->use();            // ?string

// Read any parameter and assert it is a string.
$jwk->getString('kid'); // string, throws if absent or not a string

// Read any parameter without throwing when it is absent.
$jwk->find('kid');      // mixed|null
```

!!! warning

    `JWK` is a `final readonly` class: it cannot be extended. A key is a value object, built by its constructor and carrying no behaviour to change. Keep your own state in the object that uses the key:

    ```php
    final readonly class ManagedKey
    {
        public function __construct(
            public JWK $key,
            public DateTimeImmutable $rotatedAt,
        ) {
        }
    }
    ```

## Generate a new key

This framework is able to create private and public keys on the fly using the key factory. 5 types of keys are supported:

* Symmetric Key:
  * `oct`: octet string
* Asymmetric Key:
  * `RSA`: RSA key pair
  * `EC` : Elliptic Curve key pair
  * `OKP`: Octet key pair
  * `AKP`: Algorithm key pair (ML-DSA)

!!! info

    The `none` algorithm needs a key of type `none`. This is a specific key type that must only be used with this algorithm.

The factory is a service implementing `JWKFactoryInterface`. Inject it where you need to build keys. The Symfony Bundle autowires it, and a decorator can be put in its place to audit, cache or delegate the generation to a hardware backed implementation. `JWKFactory` itself is a `final readonly` class: decorate the interface rather than extending it.

```php
<?php

use Jose\Component\KeyManagement\JWKFactory;
use Jose\Component\KeyManagement\JWKFactoryInterface;

// Outside a container:
$jwkFactory = new JWKFactory();

// In a Symfony application, type-hint the interface and let it be autowired:
public function __construct(private JWKFactoryInterface $jwkFactory) {}
```

!!! warning

    The static methods of 4.x, `JWKFactory::createRSAKey()`, `JWKFactory::createFromKeyFile()`…, are removed in 5.0. Each one is an instance method without the `create` prefix: `rsa()`, `fromKeyFile()`… See the [migration guide](../../migration/from-v4.4-to-v5.0.md#key-management) for the full correspondence table.

### Octet string

The following example will show you how to create an `oct` key.

Additional parameters will be set to limit the scope of this key (e.g. signature/verification only with the `HS256` algorithm).

```php
<?php

$key = $jwkFactory->oct(
    1024, // Size in bits of the key. Should be at least of the same size as the hashing algorithm.
    [
        'alg' => 'HS256', // This key must only be used with the HS256 algorithm
        'use' => 'sig'    // This key is used for signature/verification operations only
    ]
);
```

If you already have a shared secret, you can use it to create an `oct` key:

```php
<?php

$jwk = $jwkFactory->fromSecret(
    'My Secret Key',       // The shared secret
    [                      // Optional additional members
        'alg' => 'HS256',
        'use' => 'sig'
    ]
);
```

### RSA key pair

The following example will show you how to create a `RSA` key.

The key size must be of 384 bits at least, but nowadays the recommended size is 2048 bits.

```php
<?php

$private_key = $jwkFactory->rsa(
    4096, // Size in bits of the key. We recommend at least 2048 bits.
    [
        'alg' => 'RSA-OAEP-256', // This key must only be used with the RSA-OAEP-256 algorithm
        'use' => 'enc'    // This key is used for encryption/decryption operations only
    ]);
```

### Elliptic curve key pair

The following example will show you how to create a `EC` key.

```php
<?php

$key = $jwkFactory->ec('P-256');
```

The supported curves are:

* `P-256`
* `P-384`
* `P-521` (note that this is **521** and not 512)
* `BP-256`, `BP-384` and `BP-512` (the `brainpoolP256r1`, `brainpoolP384r1` and `brainpoolP512r1` curves)

The Brainpool curves can be used for ECDSA signatures (through the `BP256R1`, `BP384R1` and `BP512R1` [experimental algorithms](../signed-tokens-jws/signature-algorithms.md#experimental-algorithms)), for `ECDH-ES`/`ECDH-SS` key agreement, and for the PEM/JWK conversions in both directions.

!!! warning

    The Brainpool curves are **not registered with IANA**. The identifiers `BP-256`, `BP-384` and `BP-512` follow the convention already adopted by the other implementations, so keys and tokens using them are only interoperable with the implementations sharing that convention.

#### Octet key pair

The following example will show you how to create a `OKP` key.

```php
<?php

$key = $jwkFactory->okp('X25519');
```

The supported curves are:

* `Ed25519` and `Ed448` for signature/verification only (`Ed25519` and `Ed448` algorithms; `EdDSA`, which only verifies, for `Ed25519`),
* `X25519` and `X448` for encryption/decryption only (`ECDH-ES*` and `ECDH-SS*` algorithms).

`Ed25519` and `X25519` keys are generated with the `sodium` extension when it is loaded and with OpenSSL otherwise; `Ed448` and `X448` with OpenSSL only.

#### Algorithm key pair (ML-DSA)

The `AKP` key type of [RFC 9964](https://www.rfc-editor.org/rfc/rfc9964.html) holds the post-quantum ML-DSA keys. `alg` names the parameter set and is required; `pub` is the encoded public key; `priv` is the 32-byte seed of FIPS 204, the only private key representation the RFC allows.

```php
<?php

// A fresh key: a random seed, and the public key it expands to.
$key = $jwkFactory->mldsa('ML-DSA-44');

// A key rebuilt from a stored seed: "pub" is derived from it.
$key = $jwkFactory->mldsa('ML-DSA-44', ['priv' => $storedSeed, 'kid' => 'pq-1']);
```

The seed is all that has to be stored. See the [ML-DSA algorithms](../signed-tokens-jws/signature-algorithms.md#the-ml-dsa-44-ml-dsa-65-and-ml-dsa-87-algorithms) for the platform requirement (PHP 8.4 and an OpenSSL 3.5 runtime).

The key loader reads the PEM forms of [RFC 9881](https://www.rfc-editor.org/rfc/rfc9881.html): a `SubjectPublicKeyInfo`, loaded on every platform, and a `PrivateKeyInfo` holding the seed (the `seed` or `both` choice of the `ML-DSA-PrivateKey`; the `expandedKey` alone is refused, as RFC 9964 does), which needs the platform requirement to derive `pub`. A certificate holding an ML-DSA key is loaded on every platform too. A certificate *signed* with ML-DSA is not: `spomky-labs/pki-framework` does not know the ML-DSA signature algorithm identifiers yet.

!!! warning

    The `both` choice is the untagged sequence of the seed and the expanded key that `openssl genpkey` writes by default. The same sequence under a context-specific tag `[2]`, which no RFC 9881 encoder writes but which 4.3 and 4.4 read, is refused with an `InvalidKeyException`: `The ML-DSA private key holds its seed and its expanded key under a context-specific tag [2], which is not a valid encoding. Write the key again in its seed form, or as the untagged sequence "openssl genpkey" writes.`

### None key

The `none` key type is a special type used only for the `none` algorithm.

```php
<?php

$key = $jwkFactory->none();
```

## Create key from external sources

### From values

In case you already have key values, you can create a key by passing those values as an argument:

```php
<?php

$key = $jwkFactory->fromValues([
    'kid' => '71ee230371d19630bc17fb90ccf20ae632ad8cf8',
    'kty' => 'RSA',
    'alg' => 'RS256',
    'use' => 'sig',
    'n' => 'vnMTRCMvsS04M1yaKR112aB8RxOkWHFixZO68wCRlVLxK4ugckXVD_Ebcq-kms1T2XpoWntVfBuX40r2GvcD9UsTFt_MZlgd1xyGwGV6U_tfQUll5mKxCPjr60h83LXKJ_zmLXIqkV8tAoIg78a5VRWoms_0Bn09DKT3-RBWFjk=',
    'e' => 'AQAB',
]);
```

A value holding a `keys` member gives a `JWKSet` instead. `fromJsonObject()` does the same from a JSON document. Like `JWK::createFromJson()`, it refuses a document of more than 4,096 JSON values unless its second argument, `$unbounded`, is `true`. That argument belongs to `JWKFactory`: `JWKFactoryInterface::fromJsonObject()` keeps the single argument it has in 4.4.

```php
<?php

$key = $jwkFactory->fromJsonObject($json);       // A JWK, or a JWKSet for a document with "keys"
$key = $jwkFactory->fromJsonObject($json, true); // A trusted document of any size
```

### From a key file

You can convert a PKCS#1 or PKCS#8 key file into a JWK. The following method supports PEM and DER formats. Encrypted keys are also supported.

```php
<?php

$key = $jwkFactory->fromKeyFile(
    '/path/to/my/key/file.pem', // The filename
    'Secret',                   // Secret if the key is encrypted, otherwise null
    [
        'use' => 'sig',         // Additional parameters
    ]
);
```

### From a PKCS#12 certificate

You can convert a PKCS#12 Certificate into a JWK. Encrypted certificates are also supported.

```php
<?php

$key = $jwkFactory->fromPKCS12CertificateFile(
    '/path/to/my/key/file.p12', // The filename
    'Secret',                   // Secret if the key is encrypted
    [
        'use' => 'sig',         // Additional parameters
    ]
);
```

### From a X.509 certificate

You can convert a X.509 Certificate into a JWK.

```php
<?php

$key = $jwkFactory->fromCertificateFile(
    '/path/to/my/key/file.crt', // The filename
    [
        'use' => 'sig',         // Additional parameters
    ]
);
```

!!! info

    Please note that X.509 certificates only contain public keys.

### From the content of a key or a certificate

When the key or the certificate is already in memory, `fromKey()` and `fromCertificate()` take its content, PEM or DER encoded, instead of a filename:

```php
<?php

$key = $jwkFactory->fromKey($pem, null, ['use' => 'sig']);         // The password is null for a key that is not encrypted
$key = $jwkFactory->fromCertificate($certificate, ['use' => 'sig']);
```

!!! warning

    OpenSSL reads a string that starts with `file://` as the path of a local file. `fromKey()` and `fromCertificate()` refuse such a string with an `InvalidArgumentException`, `A string that starts with "file://" cannot be given to "Jose\Component\KeyManagement\JWKFactory::fromCertificate()": OpenSSL reads it as the path of a local file. Call "fromCertificateFile()" to load a file.`, and `fromKey()` points to `fromKeyFile()`. Only the lowercase prefix at the start of the string is refused: OpenSSL reads the other spellings as content, which then fails to load. Load a file with `fromKeyFile()` or `fromCertificateFile()`, and never pass a value received from outside the application to these methods without checking it.
