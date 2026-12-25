# From v4.3 to v4.4

This is a minor version upgrade: **your code keeps working**. Version 4.4 is the last minor version of the 4.x series, and 5.0 only removes what 4.4 deprecates. Each deprecation below names its replacement, and the [summary table](#deprecation-summary) at the end lists them all, with the few changes of 5.0 that no notice announces: an application that runs 4.4 without a deprecation notice and has prepared those is ready for 5.0.

The requirements do not change: PHP 8.2 or later, and Symfony 7 or 8 for the bundle.

If your application requires the packages one by one (`web-token/jwt-library`, `web-token/jwt-bundle`, `web-token/jwt-experimental`...) instead of `web-token/jwt-framework`, update them together, for example with `composer update "web-token/*" --with-all-dependencies`.

Coming from an earlier version, read the previous guides first: [From v4.2 to v4.3](from-v4.2-to-v4.3.md), then [From v4.1 to v4.2](from-v4.1-to-v4.2.md).

Version 4.4 also contains every fix of the 4.3 patch releases, up to 4.3.2. Some of them refuse tokens or keys that 4.3.0 accepted: if you upgrade from a release before 4.3.2, read [Changes in the patch releases of 4.3](#changes-in-the-patch-releases-of-43) too.

## New features

### Two algorithm managers for the JWE builder and decrypter

`JWEBuilder` and `JWEDecrypter` took a single algorithm manager holding the key encryption and the content encryption algorithms together, and split it. They now accept the two managers separately, the key encryption algorithm manager first:

```php
<?php

use Jose\Component\Core\AlgorithmManager;
use Jose\Component\Encryption\Algorithm\ContentEncryption\A256GCM;
use Jose\Component\Encryption\Algorithm\KeyEncryption\A256KW;
use Jose\Component\Encryption\JWEBuilder;
use Jose\Component\Encryption\JWEDecrypter;

$keyEncryptionAlgorithmManager = new AlgorithmManager([new A256KW()]);
$contentEncryptionAlgorithmManager = new AlgorithmManager([new A256GCM()]);

$jweBuilder = new JWEBuilder($keyEncryptionAlgorithmManager, $contentEncryptionAlgorithmManager);
$jweDecrypter = new JWEDecrypter($keyEncryptionAlgorithmManager, $contentEncryptionAlgorithmManager);
```

In this form, a manager that holds an algorithm of the other kind is rejected with an `InvalidArgumentException` that names the algorithms in the wrong manager.

The single-manager form is unchanged and triggers no notice in 4.4, and neither does a second argument that is not an `AlgorithmManager`. **5.0 keeps only the two-manager form**: pass both managers now. The factories of the library and of the bundle keep building the services as before, so nothing changes for the services they create.

## Behaviour changes

### The JSON serializers reject malformed members with a library exception

The JWS and JWE JSON serializers, flattened and general, read the members of the decoded token without checking their JSON type. A member of the wrong type raised a `TypeError` or a PHP warning further down, and a missing `iv` or `tag` a warning. They now throw a `Jose\Component\Core\Exception\InvalidSerializationException` in these cases:

* a member that must be a string is not one, such as `signature`, `payload`, `protected`, `ciphertext` or `encrypted_key` (`The member "signature" must be a string.`);
* a member that must be a JSON object is a scalar, such as `header` or `unprotected` (`The member "header" must be a JSON object or array.`);
* the `iv` or the `tag` of a JWE is missing (`The member "iv" is missing.`);
* the protected header does not decode to a JSON object, a scalar included (`Bad protected header.`);
* `signatures` or `recipients` is not an array, or one of their entries is not an object.

`JWSLoader` and `JWELoader` already turned these errors into an `InvalidTokenException`: nothing changes for the code that goes through them. Code that calls a serializer or a serializer manager directly now gets an exception of the library on malformed input. A serializer throws the `InvalidSerializationException`; a serializer manager tries its next serializer, as it does for any rejection, and throws `Unsupported input.` with the rejection chained, where the `TypeError` used to escape from it. `InvalidSerializationException` extends `Jose\Component\Core\Exception\InvalidArgumentException` and implements `JoseException`.

## Deprecations

Every deprecation of 4.4 is reported at runtime, by a deprecation notice or, for the classes that become final, by Symfony's `DebugClassLoader`.

### A file URL given as a certificate or a key

`JWKFactory::fromCertificate()` and `JWKFactory::fromKey()` take the content of a certificate or of a key. OpenSSL reads a string that starts with `file://` as the path of a local file, so these methods could be made to read a file of the server. Such a string now triggers a deprecation, and is still handled as before:

```text
Passing a string that starts with "file://" to "Jose\Component\KeyManagement\JWKFactory::fromCertificate()" is deprecated and will be refused in 5.0.0: OpenSSL reads it as the path of a local file. Call "fromCertificateFile()" to load a file.
```

The static `createFromCertificate()` and `createFromKey()` delegate to these methods and raise it too. Only the lowercase prefix at the very start of the string is concerned: OpenSSL reads `FILE://`, or a string with a leading space, as content.

**What to do:** load a file with `fromCertificateFile()` or `fromKeyFile()`, and pass only the content of a certificate or of a key to `fromCertificate()` and `fromKey()`. 5.0 refuses a string that starts with `file://`.

### ML-DSA private keys whose `both` form is tagged `[2]`

Since 4.3.2, the key loader reads the `both` form of an ML-DSA private key as [RFC 9881](https://www.rfc-editor.org/rfc/rfc9881.html) defines it: an untagged sequence of the seed and the expanded key, which `openssl genpkey` writes by default. It still reads the form that 4.3.0 and 4.3.1 expected, with a context-specific tag `[2]`, which no RFC 9881 encoder writes and whose expanded key is ignored. Loading that form is now deprecated:

```text
Since web-token/jwt-library 4.4.0: Loading an ML-DSA private key whose seed and expanded key are under a context-specific tag [2] is deprecated and will not be possible in 5.0.0. Write the key again in its seed form, or as the untagged sequence "openssl genpkey" writes.
```

The key still loads as before. **What to do:** write the key again in its seed form, or in the untagged `both` form. 5.0 refuses the tagged one.

### Bundle: the autowiring aliases typed with the concrete classes

The services the bundle creates from the configuration still extend, in 4.4, the class of the library they decorate: the deprecated `Jose\Bundle\JoseFramework\Services\JWSBuilder` extends `Jose\Component\Signature\JWSBuilder`, and so on. In 5.0 the bundle creates the `EventDispatching*` decorators instead, which only implement the interface, so an argument typed with the concrete class would receive a service of another type. The autowiring aliases typed with the classes are deprecated:

| Deprecated autowiring alias | Use instead |
| --------------------------- | ----------- |
| `Jose\Component\Signature\JWSBuilder $<name>JwsBuilder` | `JWSBuilderInterface $<name>JwsBuilder` |
| `Jose\Component\Signature\JWSVerifier $<name>JwsVerifier` | `JWSVerifierInterface $<name>JwsVerifier` |
| `Jose\Component\Signature\JWSLoader $<name>JwsLoader` | `JWSLoaderInterface $<name>JwsLoader` |
| `Jose\Component\Encryption\JWEBuilder $<name>JweBuilder` | `JWEBuilderInterface $<name>JweBuilder` |
| `Jose\Component\Encryption\JWEDecrypter $<name>JweDecrypter` | `JWEDecrypterInterface $<name>JweDecrypter` |
| `Jose\Component\Encryption\JWELoader $<name>JweLoader` | `JWELoaderInterface $<name>JweLoader` |
| `Jose\Component\NestedToken\NestedTokenBuilder $<name>NestedTokenBuilder` | `NestedTokenBuilderInterface $<name>NestedTokenBuilder` |
| `Jose\Component\NestedToken\NestedTokenLoader $<name>NestedTokenLoader` | `NestedTokenLoaderInterface $<name>NestedTokenLoader` |
| `Jose\Bundle\JoseFramework\Services\ClaimCheckerManager $<name>ClaimCheckerManager` | `ClaimCheckerManagerInterface $<name>ClaimCheckerManager` |
| `Jose\Bundle\JoseFramework\Services\HeaderCheckerManager $<name>HeaderCheckerManager` | `HeaderCheckerManagerInterface $<name>HeaderCheckerManager` |

The `#[Target]` aliases Symfony adds for the same types, when the name of the service is not in camel case, are deprecated too. The container triggers the deprecation when a service receives one of them:

```text
Since web-token/jwt-framework 4.4.0: The "Jose\Component\Signature\JWSBuilder $builder1JwsBuilder" autowiring alias is deprecated and will be removed in 5.0.0, where the service is no longer a "Jose\Component\Signature\JWSBuilder". Type the argument with "Jose\Component\Signature\JWSBuilderInterface" instead. It is being referenced by the "App\Foo" service.
```

**What to do:** type the arguments with the interfaces and keep their names:

```diff
-use Jose\Component\Signature\JWSBuilder;
+use Jose\Component\Signature\JWSBuilderInterface;

 public function __construct(
-    private JWSBuilder $builder1JwsBuilder,
+    private JWSBuilderInterface $builder1JwsBuilder,
 ) {
 }
```

The same holds for the `create()` method of the ten factory services of the bundle (`JWSBuilderFactory`, `JWSVerifierFactory`, `JWSLoaderFactory`, `JWEBuilderFactory`, `JWEDecrypterFactory`, `JWELoaderFactory`, `NestedTokenBuilderFactory`, `NestedTokenLoaderFactory`, `ClaimCheckerManagerFactory` and `HeaderCheckerManagerFactory`): its signature does not change in 4.4, and it returns the interface in 5.0. Type what it returns with the interface.

### `None`, `RSA15` and `ES256K` become final

5.0 removes the three deprecated shims of 4.3 and makes the classes they extend `final`:

* `Jose\Unsecured\Signature\None`
* `Jose\Rsa15\KeyEncryption\RSA15`
* `Jose\Component\Signature\Algorithm\ES256K`

Like the other classes sealed in 5.0, they now carry a `@final` annotation. Symfony's `DebugClassLoader` reports an application class that extends them:

```text
The "Jose\Unsecured\Signature\None" class is considered final The class will be final in 5.0.0: implement SignatureAlgorithm instead of extending it. It may change without further notice as of its next major version. You should not extend it from "App\Signature\MyNone".
```

**What to do:** implement `SignatureAlgorithm` (or `KeyEncryption` for `RSA15`) in your own class. For `ES256K`, extend `ECDSA` or implement `SignatureAlgorithm`.

### The two missing payload exceptions

A builder without a payload throws a `MissingPayloadException`: since 4.3, an interface implemented by `MissingPayloadRuntimeException`, thrown by `JWSBuilder::build()`, and `MissingPayloadLogicException`, thrown by `JWEBuilder::build()`, each extending the SPL class that builder threw before. Both classes are deprecated. In 5.0, `MissingPayloadException` is a final class that extends `LogicException`, thrown by both builders.

**What to do:** catch `Jose\Component\Core\Exception\MissingPayloadException`. A `catch (\RuntimeException)` around `JWSBuilder::build()` no longer catches the missing payload in 5.0. The builders keep throwing the two classes in 4.4, so catching the interface works with both versions.

## Changes in the patch releases of 4.3

The patch releases of 4.3 change no API, but some of them refuse an input that 4.3.0 accepted. Version 4.4 contains all of them.

* **4.3.1**, [GHSA-9wrh-rc32-f9pr](https://github.com/web-token/jwt-framework/security/advisories/GHSA-9wrh-rc32-f9pr): the shared headers of a JWE in the general JSON serialization were processed again for each recipient. `JSONGeneralSerializer::unserialize()` now refuses a JWE whose number of shared header parameters multiplied by its number of recipients is greater than 4,096, with a `JsonBoundExceededException` (`The shared headers of the token hold too many parameters for its number of recipients.`). A token with 10 recipients can share up to 409 header parameters.
* **4.3.1**, [GHSA-p254-mv9f-8qjr](https://github.com/web-token/jwt-framework/security/advisories/GHSA-p254-mv9f-8qjr): `ECDH-SS` decryption used any private key of the key set as the static private key of the agreement. That key must now have a key type the algorithm accepts (`InvalidKeyException`, `Wrong key type.`) and the curve of the public key (`RuntimeException`, `Unable to derive the key`). `JWEBuilder::withSenderKey()` applies the same check.
* **4.3.2**: the key loader reads the `both` form of an ML-DSA private key as RFC 9881 defines it, which `openssl genpkey` writes by default and which was refused before. The expanded key must be the one the seed expands to. An `expandedKey` alone is still refused, with a message that says so.
* **4.3.2**: an AES key wrapping key longer than its algorithm needs, deprecated since 4.3.0, is reduced to its first 16, 24 or 32 bytes before it reaches `spomky-labs/aes-key-wrap`. OpenSSL already used only those bytes, so no token changes; this keeps such keys working with the versions of `spomky-labs/aes-key-wrap` that refuse a longer key.

## Deprecation summary

Everything below still works in 4.4 and is removed or refused in 5.0. The deprecations of 4.3 are listed in the [summary of the previous guide](from-v4.2-to-v4.3.md#deprecation-summary).

| Deprecated | Replacement |
| ---------- | ----------- |
| A string that starts with `file://` given to `JWKFactory::fromCertificate()`, `fromKey()`, `createFromCertificate()` or `createFromKey()` | `fromCertificateFile()` or `fromKeyFile()` |
| An ML-DSA private key whose `both` form is tagged `[2]` | The seed form, or the untagged `both` form that `openssl genpkey` writes |
| The autowiring aliases of the bundle typed with the concrete classes (`JWSBuilder $<name>JwsBuilder` and the nine others) | The aliases typed with the interfaces: `JWSBuilderInterface $<name>JwsBuilder`... |
| Extending `Jose\Unsecured\Signature\None`, `Jose\Rsa15\KeyEncryption\RSA15` or `Jose\Component\Signature\Algorithm\ES256K` | Implement `SignatureAlgorithm` or `KeyEncryption` |
| `MissingPayloadLogicException` and `MissingPayloadRuntimeException` | Catch `MissingPayloadException` |

Some changes of 5.0 trigger no notice in 4.4. Prepare them too:

* `JWEBuilder` and `JWEDecrypter` take the [two algorithm managers](#two-algorithm-managers-for-the-jwe-builder-and-decrypter) in 5.0, and no longer a single one;
* the `create()` methods of the factory services of the bundle return the interfaces in 5.0;
* the interfaces of the encryption algorithms and `TokenTypeSupport` change in 5.0, as [announced in 4.3](from-v4.2-to-v4.3.md#announced-for-50): only the code that implements them is concerned.
