# From v4.4 to v5.0

This is a major version upgrade. Version 5.0 is 4.4 minus its deprecations: it adds no feature, removes every API that 4.4 deprecates, makes final the classes that 4.3 and 4.4 announced as final, changes the contracts that 4.3 and 4.4 announced, and refuses by default what 4.x accepted with a deprecation notice.

The way through is 4.4:

1. upgrade to 4.4 and read [From v4.3 to v4.4](from-v4.3-to-v4.4.md) (and the earlier guides if you come from an older version);
2. run your application and your tests with the deprecation notices displayed (the profiler of the Symfony bundle, `debug:container --deprecations`, or the deprecation report of PHPUnit), and fix every notice that comes from the library: each one names its replacement;
3. prepare the few changes that no notice announces, listed in [Changes without a notice in 4.4](#changes-without-a-notice-in-44);
4. upgrade to 5.0.

Update the packages together: `composer require "web-token/jwt-library:^5.0"` (or `web-token/jwt-bundle`, or `web-token/jwt-framework`), then `composer update "web-token/*" --with-all-dependencies`. The packages of 5.0 require each other in 5.0.

The sections below follow the inventory of the major version: [requirements](#requirements), [removed API](#removed-api), [sealed classes](#sealed-classes), [changed contracts](#changed-contracts) and [behaviours refused by default](#refused-by-default). The [summary](#summary) at the end lists every item with its replacement.

## Requirements

| | 4.4 | 5.0 |
| --- | --- | --- |
| PHP | 8.2 or later | **8.4 or later** |
| Symfony components (bundle, console commands) | `^7.0 \|\| ^8.0` | **`^7.4 \|\| ^8.0`** |
| `brick/math` | 0.12 or later | **0.18 or later** |
| `web-token/jwt-unsecured`, `web-token/jwt-rsa15` | required by `web-token/jwt-library` | **suggested** by `web-token/jwt-library` |

* PHP 8.4 is the version required by the latest Symfony major version. The `Ed448` and `X448` curves and the OpenSSL fallback of `Ed25519` and `X25519`, which needed PHP 8.4 in 4.x, no longer depend on the PHP version. The ML-DSA algorithms still need an OpenSSL 3.5 runtime.
* Symfony 7.4 is the current LTS. The bundle no longer installs with Symfony 7.0 to 7.3.
* `brick/math` 0.18 is the first version whose `gcd()` and `modInverse()` do not exhaust the memory without GMP. Composer upgrades it, unless another package of your application caps it below 0.18.
* `web-token/jwt-library` no longer requires the two packages of the dangerous algorithms. If your application uses `none` or `RSA1_5` and requires the packages one by one, require them yourself: `composer require web-token/jwt-unsecured` or `composer require web-token/jwt-rsa15`. `web-token/jwt-framework` still replaces both, so installing the whole framework still brings them. With the split packages, the bundle registers the `none` and `RSA1_5` aliases only when their package is installed.

## Removed API

Everything in this section is deprecated in 4.4. Most items raise a deprecation notice that names the replacement; the few that 4.4 announces without a notice say so below, and are listed again in [Changes without a notice in 4.4](#changes-without-a-notice-in-44).

### Output parameters

The methods and arguments that wrote their results into variables of the caller are removed. The methods that return a result object, available since 4.3, replace them:

| Removed | Replacement |
| ------- | ----------- |
| `JWSVerifier::verifyWithKeySet()` | `verify()`, which returns a `VerificationResult` |
| `JWSLoader::loadAndVerifyWithKey()`, `loadAndVerifyWithKeySet()` | `loadAndVerify()`, which returns a `LoadingResult` |
| `JWEDecrypter::decryptUsingKey()`, `decryptUsingKeySet()` | `decrypt()`, which returns a `DecryptionResult` |
| `JWELoader::loadAndDecryptWithKey()`, `loadAndDecryptWithKeySet()` | `loadAndDecrypt()`, which returns a `LoadingResult` |
| The same seven methods on `EventDispatchingJWSVerifier`, `EventDispatchingJWSLoader`, `EventDispatchingJWEDecrypter` and `EventDispatchingJWELoader` | The same replacements |
| The `$signature` argument of `NestedTokenLoader::load()`, `NestedTokenLoaderInterface::load()` and `EventDispatchingNestedTokenLoader::load()` | `loadAndVerify()`, whose result carries the index of the signature |
| The `$name` argument of `JWSSerializerManager::unserialize()` and `JWESerializerManager::unserialize()` | `unserializeToken()`, whose result carries the name of the serializer |

**Before:**

```php
$jws = $jwsLoader->loadAndVerifyWithKeySet($token, $jwkset, $signature);

$isDecrypted = $jweDecrypter->decryptUsingKeySet($jwe, $jwkset, 0, $usedKey);
$payload = $jwe->getPayload();
```

**After:**

```php
$result = $jwsLoader->loadAndVerify($token, $jwkset);
$jws = $result->getJws();
$signature = $result->getSignatureIndex();

$result = $jweDecrypter->decrypt($jwe, $jwkset, 0);
if ($result->isDecrypted()) {
    $usedKey = $result->getKey();
    $payload = $result->getJwe()->getPayload(); // $jwe itself is not modified
}
```

* `verify()`, `loadAndVerify()`, `decrypt()` and `loadAndDecrypt()` accept a `JWK` or a `JWKSet`.
* `decrypt()` does not replace the JWE it is given: read the decrypted token from `getJwe()`. A failure is `isDecrypted() === false`, as `decryptUsingKey()` returned `false`.
* `loadAndVerify()` and `loadAndDecrypt()` throw on failure, as the removed methods did.
* `JWSVerifier::verifyWithKey()` stays: it takes a single key and returns a boolean.
* `NestedTokenLoader::load()` keeps its three other arguments and still returns the JWS. `unserialize($token)` without the second argument stays too.
* A call left over that still passes `$signature` to `load()` or `$name` to `unserialize()` does not fail: PHP ignores an argument that a method does not declare. The variable is no longer written: it keeps the value it had before the call, and a variable not defined before the call raises an `Undefined variable` warning. 4.4 reports these calls with a deprecation notice: fix them before the upgrade.

### Builders and managers

| Removed | Replacement |
| ------- | ----------- |
| `JWSBuilder::create()`, `JWEBuilder::create()` | Nothing: the builders are immutable, so there is no state to reset. Remove the call |
| `AlgorithmManager::add()` | `with()`, which returns a new manager and leaves the current one untouched |
| `JWSSerializerManagerFactory::names()`, `JWESerializerManagerFactory::names()` | `aliases()`, which returns the same list |

```diff
-$jws = $jwsBuilder->create()->withPayload($payload)->addSignature($jwk, ['alg' => 'ES256'])->build();
+$jws = $jwsBuilder->withPayload($payload)->addSignature($jwk, ['alg' => 'ES256'])->build();

-$algorithmManager->add(new ES384());
+$algorithmManager = $algorithmManager->with(new ES384());
```

Code that kept a builder and called `create()` to start a new token starts from the builder again: nothing modifies it. A manager shared by several services is no longer widened for all of them. `JWSSerializerManager::names()` and `JWESerializerManager::names()` are not concerned and stay.

### Key management

| Removed | Replacement |
| ------- | ----------- |
| The sixteen static methods of `JWKFactory` | The instance methods of `JWKFactoryInterface`, on an injected factory, or on `new JWKFactory()` outside a container |
| `Jose\Component\KeyManagement\UrlKeySetFactory` | `JKUFactory` and `X5UFactory`, which no longer extend it: type against them |
| `JKUFactory::enabledCache()`, `X5UFactory::enabledCache()` | An HTTP client that caches the responses, given to the constructor, such as Symfony's `CachingHttpClient` |
| `JWKSet::sortKeys()` | `selectKey()`: the sort was an implementation detail of it |

The static methods lose their `create` prefix:

| Removed static method | Instance method |
| --------------------- | --------------- |
| `JWKFactory::createRSAKey()` | `rsa()` |
| `JWKFactory::createECKey()` | `ec()` |
| `JWKFactory::createOctKey()` | `oct()` |
| `JWKFactory::createOKPKey()` | `okp()` |
| `JWKFactory::createNoneKey()` | `none()` |
| `JWKFactory::createFromJsonObject()` | `fromJsonObject()` |
| `JWKFactory::createFromValues()` | `fromValues()` |
| `JWKFactory::createFromSecret()` | `fromSecret()` |
| `JWKFactory::createFromCertificateFile()` | `fromCertificateFile()` |
| `JWKFactory::createFromCertificate()` | `fromCertificate()` |
| `JWKFactory::createFromX509Resource()` | `fromX509Resource()` |
| `JWKFactory::createFromX5C()` | `fromX5C()` |
| `JWKFactory::createFromKeyFile()` | `fromKeyFile()` |
| `JWKFactory::createFromKey()` | `fromKey()` |
| `JWKFactory::createFromPKCS12CertificateFile()` | `fromPKCS12CertificateFile()` |
| `JWKFactory::createFromKeySet()` | `fromKeySet()` |

```diff
-$key = JWKFactory::createECKey('P-256', ['use' => 'sig']);
+$key = $this->jwkFactory->ec('P-256', ['use' => 'sig']); // JWKFactoryInterface, autowired by the bundle
```

`JKUFactory` and `X5UFactory` no longer cache anything themselves: every call sends its request through the HTTP client.

### Algorithms

| Removed | Replacement |
| ------- | ----------- |
| `Jose\Component\Signature\Algorithm\None` | `Jose\Unsecured\Signature\None`, in `web-token/jwt-unsecured` |
| `Jose\Component\Encryption\Algorithm\KeyEncryption\RSA15` | `Jose\Rsa15\KeyEncryption\RSA15`, in `web-token/jwt-rsa15` |
| `Jose\Experimental\Signature\ES256K` | `Jose\Component\Signature\Algorithm\ES256K` |
| Signing with `EdDSA` | `Ed25519` or `Ed448`, with the same key |

```diff
-use Jose\Component\Signature\Algorithm\None;
+use Jose\Unsecured\Signature\None;

-use Jose\Component\Encryption\Algorithm\KeyEncryption\RSA15;
+use Jose\Rsa15\KeyEncryption\RSA15;

-use Jose\Experimental\Signature\ES256K;
+use Jose\Component\Signature\Algorithm\ES256K;
```

Remember to require `web-token/jwt-unsecured` or `web-token/jwt-rsa15` if you use the split packages: see [Requirements](#requirements).

**`EdDSA` verifies only.** [RFC 9864](https://www.rfc-editor.org/rfc/rfc9864.html) deprecates the polymorphic `EdDSA` identifier. The class stays, so that the tokens in circulation still verify, but `EdDSA::sign()` throws a `LogicException`:

```text
Signing with the "EdDSA" algorithm is not possible. Use the fully-specified "Ed25519" algorithm instead: the key is unchanged, only the "alg" value differs.
```

Sign with `Ed25519` (or `Ed448`), and keep `EdDSA` in the algorithm manager of the verifiers as long as tokens signed with it must be accepted. The class no longer carries `@deprecated`, so registering it to verify raises nothing. The key analyzer still reports a key whose `alg` is `EdDSA`. See [the Ed25519 and Ed448 algorithms](../the-components/signed-tokens-jws/signature-algorithms.md#the-ed25519-and-ed448-algorithms).

### Exceptions

`MissingPayloadRuntimeException` and `MissingPayloadLogicException` are removed. `MissingPayloadException`, an interface they implemented since 4.3, is now a final class that extends `Jose\Component\Core\Exception\LogicException`, hence `\LogicException` and `JoseException`. Both builders throw it, with their messages unchanged.

A `catch (MissingPayloadException)` keeps working. A `catch (\RuntimeException)` around `JWSBuilder::build()` no longer catches a missing payload: catch `MissingPayloadException` or `\LogicException`.

4.4 marks the two removed classes `@deprecated` without a deprecation notice: catching them raises nothing, so search your code for their names.

### Symfony bundle

**The services of the configuration are the event dispatching decorators.** The ten deprecated classes of the `Jose\Bundle\JoseFramework\Services` namespace that extended a service of the library are removed: `JWSBuilder`, `JWSVerifier`, `JWSLoader`, `JWEBuilder`, `JWEDecrypter`, `JWELoader`, `NestedTokenBuilder`, `NestedTokenLoader`, `ClaimCheckerManager` and `HeaderCheckerManager`. The bundle creates the matching `EventDispatching*` decorator under the same service id, wrapping the service of the library, with no configuration change. The events are the same, with the same data. `$container->get('jose.jws_builder.foo')` is an `EventDispatchingJWSBuilder`, not a `Jose\Component\Signature\JWSBuilder`.

4.4 marks the ten classes `@deprecated`, but raises a deprecation notice only for a service autowired by its class. A service fetched by its id, wired explicitly, or checked with `instanceof` raises none. Look for these cases in your code: an `instanceof Jose\Component\Signature\JWSBuilder` on a service of the bundle is `false` in 5.0, test the interface instead.

**The autowiring aliases typed with the classes are removed**, as announced by 4.4. Type the arguments with the interfaces and keep their names:

```diff
-use Jose\Component\Signature\JWSBuilder;
+use Jose\Component\Signature\JWSBuilderInterface;

 public function __construct(
-    private JWSBuilder $fooJwsBuilder,
+    private JWSBuilderInterface $fooJwsBuilder,
 ) {
 }
```

The same holds for `JWSVerifierInterface $<name>JwsVerifier`, `JWSLoaderInterface $<name>JwsLoader`, `JWEBuilderInterface $<name>JweBuilder`, `JWEDecrypterInterface $<name>JweDecrypter`, `JWELoaderInterface $<name>JweLoader`, `NestedTokenBuilderInterface $<name>NestedTokenBuilder`, `NestedTokenLoaderInterface $<name>NestedTokenLoader`, `ClaimCheckerManagerInterface $<name>ClaimCheckerManager` and `HeaderCheckerManagerInterface $<name>HeaderCheckerManager`.

**The factory services return the interfaces.** The `create()` method of the ten factories of the bundle declares the interface the decorator implements. 4.4 announces it in the docblock of each `create()` method, without a deprecation notice:

| Factory service | `create()` returns |
| --------------- | ------------------ |
| `JWSBuilderFactory` | `JWSBuilderInterface` |
| `JWSVerifierFactory` | `JWSVerifierInterface` |
| `JWSLoaderFactory` | `JWSLoaderInterface` |
| `JWEBuilderFactory` | `JWEBuilderInterface` |
| `JWEDecrypterFactory` | `JWEDecrypterInterface` |
| `JWELoaderFactory` | `JWELoaderInterface` |
| `NestedTokenBuilderFactory` | `NestedTokenBuilderInterface` |
| `NestedTokenLoaderFactory` | `NestedTokenLoaderInterface` |
| `ClaimCheckerManagerFactory` | `ClaimCheckerManagerInterface` |
| `HeaderCheckerManagerFactory` | `HeaderCheckerManagerInterface` |

**The services of the removed algorithm classes are removed.** The services whose ids were `Jose\Component\Signature\Algorithm\None`, `Jose\Component\Encryption\Algorithm\KeyEncryption\RSA15` and `Jose\Experimental\Signature\ES256K` are gone. The `none`, `RSA1_5` and `ES256K` aliases are unchanged: use them through the algorithm manager factory, or reference the service of the new class.

## Sealed classes

A class that extends one of the classes below no longer loads. 4.3 or 4.4 announces each change:

* the services, `JWKFactory` and the value objects carry a `@final` annotation, and raise a deprecation notice when a subclass of theirs is instantiated;
* `None`, `ES256K` and `RSA15` carry the `@final` annotation only, which only a debug class loader reports, such as the `DebugClassLoader` of Symfony;
* `MissingPayloadException` is an interface in 4.4, whose docblock announces the class of 5.0.

| Class | In 5.0 | What to do |
| ----- | ------ | ---------- |
| `JWSBuilder`, `JWSVerifier`, `JWSLoader`, `JWEBuilder`, `JWEDecrypter`, `JWELoader`, `NestedTokenBuilder`, `NestedTokenLoader`, `ClaimCheckerManager`, `HeaderCheckerManager` | `final`, and `readonly` for those without a mutable state | Implement the interface (`JWSBuilderInterface`... `HeaderCheckerManagerInterface`) and decorate the service, as the `EventDispatching*` services of the bundle do |
| `JWKFactory` | `final readonly` | Decorate `JWKFactoryInterface` |
| `JWK`, `JWKSet`, `JWS`, `JWE`, `Signature` | `final readonly` | Build the object with its constructor, and keep the state your subclass added in an object of yours that holds it |
| `Jose\Unsecured\Signature\None`, `Jose\Component\Signature\Algorithm\ES256K` | `final` | Implement `SignatureAlgorithm` (for `ES256K`, you may also extend `ECDSA`) |
| `Jose\Rsa15\KeyEncryption\RSA15` | `final` | Implement `KeyEncryption` |
| `MissingPayloadException` | `final` class, an interface in 4.4 | Catch it, see [Exceptions](#exceptions) |

```php
// Instead of extending JWK to carry your own metadata:
final readonly class ManagedKey
{
    public function __construct(
        public JWK $key,
        public DateTimeImmutable $rotatedAt,
    ) {
    }
}
```

`JWKSet::with()` and `without()` build a new set instead of changing a clone; the other keys keep their index, as before.

## Changed contracts

These interfaces and constructors change their signature. Most applications only call them through the services of the library and have nothing to do; a class of yours that implements one of these interfaces must be updated.

### Key management algorithms return a `WrappedKey`

The four key management methods return a `WrappedKey` instead of writing the header parameters they add (`iv` and `tag`, `p2s` and `p2c`, `epk`...) into an array of the caller:

| Method | 4.4 | 5.0 |
| ------ | --- | --- |
| `KeyEncryption::encryptKey()` | `(JWK $key, string $cek, array $completeHeader, array &$additionalHeader): string` | `(JWK $key, string $cek, array $completeHeader): WrappedKey` |
| `KeyWrapping::wrapKey()` | `(JWK $key, string $cek, array $completeHeader, array &$additionalHeader): string` | `(JWK $key, string $cek, array $completeHeader): WrappedKey` |
| `KeyAgreement::getAgreementKey()` | `(int $encryptionKeyLength, string $algorithm, JWK $recipientKey, ?JWK $senderKey, array $completeHeader = [], array &$additionalHeaderValues = []): string` | `(int $encryptionKeyLength, string $algorithm, JWK $recipientKey, ?JWK $senderKey, array $completeHeader = []): WrappedKey` |
| `KeyAgreementWithKeyWrapping::wrapAgreementKey()` | `(JWK $recipientKey, ?JWK $senderKey, string $cek, int $encryption_key_length, array $complete_header, array &$additional_header_values): string` | `(JWK $recipientKey, ?JWK $senderKey, string $cek, int $encryption_key_length, array $complete_header): WrappedKey` |

```php
use Jose\Component\Encryption\Algorithm\KeyEncryption\WrappedKey;

return new WrappedKey($encryptedKey, ['iv' => $iv, 'tag' => $tag]);
```

`WrappedKey::getKey()` is the encrypted, wrapped or agreed key, `getAdditionalHeader()` the parameters to add to the header of the recipient. A caller of `getAgreementKey()` reads the key with `getKey()`. The protected `AbstractECDH::getKeysFromPublicKey()` loses its output parameter too.

### The expected CEK size is declared

`KeyEncryption::decryptKey()` and `KeyWrapping::unwrapKey()` declare a fourth argument, the size in bits of the key expected by the content encryption algorithm, as returned by `ContentEncryptionAlgorithm::getCEKSize()`. `JWEDecrypter` has passed it since 4.2:

```php
public function decryptKey(JWK $key, string $encrypted_cek, array $header, int $encryptionKeyLength): string;
public function unwrapKey(JWK $key, string $encrypted_cek, array $completeHeader, int $encryptionKeyLength): string;
```

An implementation that does not need the size ignores it; code that calls these methods directly passes it. `Jose\Rsa15\KeyEncryption\RSA15` no longer has its table of CEK sizes: it reads the argument, and always answers an invalid padding with a random key of the expected size. See [The expected CEK size](../advanced-topics/custom-algorithm.md#the-expected-cek-size).

### Content encryption algorithms return an `EncryptedContent`

`ContentEncryptionAlgorithm::encryptContent()` returns the ciphertext and the authentication tag instead of writing the tag into an argument of the caller:

| 4.4 | 5.0 |
| --- | --- |
| `encryptContent(string $data, string $cek, string $iv, ?string $aad, string $encoded_protected_header, ?string &$tag = null): string` | `encryptContent(string $data, string $cek, string $iv, ?string $aad, string $encoded_protected_header): EncryptedContent` |

```php
use Jose\Component\Encryption\Algorithm\EncryptedContent;

return new EncryptedContent($ciphertext, $tag);
```

Callers read `getCiphertext()` and `getTag()`. `decryptContent()` does not change.

### Token type supports return a `TokenHeaders`

| 4.4 | 5.0 |
| --- | --- |
| `retrieveTokenHeaders(JWT $jwt, int $index, array &$protectedHeader, array &$unprotectedHeader): void` | `retrieveTokenHeaders(JWT $jwt, int $index): TokenHeaders` |

```php
use Jose\Component\Checker\TokenHeaders;

return new TokenHeaders($protectedHeader, $unprotectedHeader);
```

A support given a token it does not handle returns `new TokenHeaders()`, two empty headers. Callers read `getProtectedHeader()` and `getUnprotectedHeader()`.

### The JWE builder and decrypter take two algorithm managers

| 4.4 | 5.0 |
| --- | --- |
| `new JWEBuilder(AlgorithmManager $algorithmManager)` | `new JWEBuilder(AlgorithmManager $keyEncryptionAlgorithmManager, AlgorithmManager $contentEncryptionAlgorithmManager)` |
| `new JWEDecrypter(AlgorithmManager $algorithmManager)` | `new JWEDecrypter(AlgorithmManager $keyEncryptionAlgorithmManager, AlgorithmManager $contentEncryptionAlgorithmManager)` |

```diff
-$jweBuilder = new JWEBuilder(new AlgorithmManager([new A256KW(), new A256GCM()]));
+$jweBuilder = new JWEBuilder(new AlgorithmManager([new A256KW()]), new AlgorithmManager([new A256GCM()]));
```

An algorithm of the other kind in either manager is rejected with an `InvalidArgumentException`:

```text
The content encryption algorithm manager given to "Jose\Component\Encryption\JWEBuilder" contains algorithms that are not content encryption algorithms: A256KW.
```

4.4 accepts the same two-manager call, so the change can be made before the upgrade. `JWEBuilderFactory`, `JWEDecrypterFactory` and the bundle still take one list of algorithm names: they split it, and reject a name that is neither a key encryption nor a content encryption algorithm.

### Tokens are built with all their parts

`JWS`, `JWE` and `Signature` are built by their constructor, in one go:

* `JWS::addSignature()` is removed. The signatures are the fourth argument of the constructor: `new JWS($payload, $encodedPayload, $isPayloadDetached, $signatures)`. A list holding anything but `Signature` objects is refused with an `InvalidArgumentException`.
* `JWE::withPayload()` is removed. The decrypted payload is the ninth argument of the constructor, `?string $payload = null`. A decrypted token comes from `JWEDecrypter`.
* `new Signature()` throws an `InvalidArgumentException` when a protected header comes without its encoded form, where 4.x discarded that header with a deprecation notice: `A protected header cannot be given without its encoded form: a signature that does not cover an encoded protected header has no protected header.`
* `JWE::getIV()` and `JWE::getTag()` return `string`, as the constructor already required.

Code that goes through `JWSBuilder`, `JWEDecrypter` or a serializer is not concerned. A custom JWS serializer builds the `JWS` with its signatures.

### Arguments that are declared

Several arguments were read with `func_get_arg()` in 4.x, so that they could be added in a minor version. They are declared in 5.0, with the default that 4.x announced. Passing `null` or a value of another type, which 4.x reported with a notice or an `InvalidArgumentException`, is now a `TypeError`:

| Method | Declared argument |
| ------ | ----------------- |
| `JWSLoader::__construct()`, `JWSLoaderFactory::create()` (library and bundle) | `int $maxSignatures = 10` |
| `JWELoader::__construct()`, `JWELoaderFactory::create()` (library and bundle) | `int $maxRecipients = 10` |
| `JWSLoaderFactory::__construct()`, `JWELoaderFactory::__construct()` (library and bundle) | `HeaderCheckerManagerFactory $headerCheckerManagerFactory`, no longer nullable |
| `NestedTokenLoader::__construct()` | `bool $allowUnprotectedContentType = false` |
| `NestedTokenLoaderFactory::create()` (library and bundle) | `bool $allowUnprotectedContentType = false` |
| `JKUFactory::__construct()`, `X5UFactory::__construct()` | `bool $followRedirects = false`, `bool $allowLargeKeySets = false` |
| `JWK::createFromJson()`, `JWKSet::createFromJson()` | `bool $unbounded = false` |
| `JWKFactory::fromJsonObject()` | `bool $unbounded = false`. `JWKFactoryInterface::fromJsonObject()` keeps the signature of 4.4, so an implementation of the interface written for 4.4 still loads |
| `JsonConverter::decode()` | `bool $unbounded = false` |
| `ConfigurationHelper::addHeaderChecker()` | `array $types = []` |

The defaults are the behaviours described below.

## Refused by default

Each of these inputs triggers a deprecation notice in 4.4 and is refused in 5.0. When the behaviour of 4.x can be kept, the option that keeps it is given.

### Tokens

| Refused | Since 5.0 | To accept it |
| ------- | --------- | ------------ |
| A token with more than 10 signatures or recipients | The loader rejects it before any signature or recipient is processed (`The token has too many signatures. The maximum allowed number is 10.`, chained by the loader) | A higher maximum: argument of the loader or of the factory, `max_signatures` or `max_recipients` with the bundle. See [JWS loading](../the-components/signed-tokens-jws/jws-loading.md#maximum-number-of-signatures) |
| A nested token whose `cty` is outside the protected header | `InvalidHeaderParameterException`: `The "cty" header parameter must be in the protected header.` | `true` as the third argument of `NestedTokenLoader` or the last argument of `NestedTokenLoaderFactory::create()`, `allow_unprotected_content_type: true` with the bundle. See [The cty header parameter](../advanced-topics/nested-tokens.md#the-cty-header-parameter) |
| A `dir` JWE with neither a protected header nor an `aad` member | The builder throws an `InvalidArgumentException`; the decrypter skips every key and passes the refusal to the error callback | None: put `alg` and `enc` in the shared protected header |
| An AES-CBC-HMAC token with an `aad` member whose tag was computed by a version before 4.3 | `DecryptionFailedException`: `Unable to decrypt or to verify the tag.` | None: encrypt the token again with 4.3 or later. See [AES-CBC-HMAC tokens with an AAD](../advanced-topics/encrypted-tokens/additional-authentication-data-aad.md#aes-cbc-hmac-tokens-with-an-aad) |
| An `RSA-OAEP` or `RSA-OAEP-256` encrypted key shorter than the modulus | The recipient is not decrypted | None: conforming senders produce an encrypted key as long as the modulus |
| A `PBES2-*` recipient whose passwords, tried one after the other, go beyond its share of `max_count` | The next keys of the key set are not tried, and the error callback receives `The maximum iteration count of "PBES2-HS256+A128KW" for one recipient (1000000) is reached: the next keys of the key set are not tried.` | A higher `max_count` (third argument of the PBES2 algorithms), or the expected password first in the key set. See [The iteration count cap of PBES2](../the-components/encrypted-tokens-jwe/encryption-algorithms.md#the-iteration-count-cap-of-pbes2) |
| Signing with `EdDSA` | `LogicException`, see [Algorithms](#algorithms) | None: sign with `Ed25519` or `Ed448` |
| A `Signature` with a protected header and no encoded form | `InvalidArgumentException`, see [Tokens are built with all their parts](#tokens-are-built-with-all-their-parts) | None: pass the encoded protected header |

### Keys

| Refused | Since 5.0 | To accept it |
| ------- | --------- | ------------ |
| A `dir` key longer than the content encryption key | `InvalidArgumentException`: `Invalid CEK size` | None: a key of exactly that size, whose bytes are the first bytes of the former key, decrypts the tokens already issued. See [Direct encryption](../the-components/encrypted-tokens-jwe/encryption-algorithms.md#direct-encryption-dir) |
| An AES key wrapping key (`A*KW`, `A*GCMKW`) longer than its algorithm key size | `InvalidKeyException`: `Invalid key length.` | None: a key of exactly 128, 192 or 256 bits, the first bytes of the former key. See [AES key wrapping keys](../the-components/encrypted-tokens-jwe/encryption-algorithms.md#aes-key-wrapping-keys) |
| A `dir` key whose `key_ops` lacks `encrypt` (to build) or `decrypt` (to decrypt) | `InvalidKeyException`: `Key cannot be used to encrypt the content: its "key_ops" parameter does not contain "encrypt".` The decrypter skips such a key | None: add both operations, or remove `key_ops`. See [Key operations](../the-components/encrypted-tokens-jwe/encryption-algorithms.md#key-operations-key_ops) |
| A string that starts with `file://` given to `JWKFactory::fromCertificate()` or `fromKey()` | `InvalidArgumentException`: `A string that starts with "file://" cannot be given to "Jose\Component\KeyManagement\JWKFactory::fromCertificate()": OpenSSL reads it as the path of a local file. Call "fromCertificateFile()" to load a file.` | None: call `fromCertificateFile()` or `fromKeyFile()` |
| An ML-DSA private key whose `both` form is tagged `[2]` | `InvalidKeyException`: `The ML-DSA private key holds its seed and its expanded key under a context-specific tag [2], which is not a valid encoding. Write the key again in its seed form, or as the untagged sequence "openssl genpkey" writes.` | None: write the key again |
| An experimental `A128CTR`, `A192CTR`, `A256CTR` or `chacha20-poly1305` key longer than its algorithm key size | `InvalidKeyException`: `Invalid key length.` | None: a key of exactly 128, 192 or 256 bits (256 bits for `chacha20-poly1305`). See [AES key wrapping keys](../the-components/encrypted-tokens-jwe/encryption-algorithms.md#aes-key-wrapping-keys) |
| A JSON key or key set of more than 4,096 JSON values given to `JWK::createFromJson()`, `JWKSet::createFromJson()` or `JWKFactory::fromJsonObject()`, or a document given to `JsonConverter::decode()` | `JsonBoundExceededException` | `true` as the second argument, for a document you trust |
| A `jku` or `x5u` key set fetched through a redirect | `RuntimeException`: `Unable to get the key set: redirects are refused.` | `true` as the second argument of `JKUFactory` or `X5UFactory`, `jose.jku_factory.follow_redirects: true` with the bundle. Better: the URL the redirect leads to. See [Redirects](../the-components/key-jwk-and-key-set-jwkset/key-set-management.md#redirects) |
| A `jku` or `x5u` key set of more than 4,096 JSON values | `JsonBoundExceededException` | `true` as the third argument of `JKUFactory` or `X5UFactory`, `jose.jku_factory.allow_large_key_sets: true` with the bundle |

### Configuration

| Refused | Since 5.0 | To accept it |
| ------- | --------- | ------------ |
| Two different checkers of the same claim or header parameter in one `ClaimCheckerManager` or `HeaderCheckerManager` | `InvalidArgumentException` when the manager is built: `The claim "exp" is given two checkers, "Jose\Component\Checker\ExpirationTimeChecker" and "Jose\Component\Checker\CallableChecker", but a claim checker manager takes a single checker per claim. Combine the rules of a claim in a single checker.` | None: one checker per [claim](../the-components/claim-checker.md#one-checker-per-claim) or [header parameter](../the-components/header-checker.md#one-checker-per-header-parameter). The same instance listed twice is still accepted |
| Bundle: two services tagged `jose.algorithm`, `jose.checker.header` or `jose.checker.claim` with the same alias | The container no longer compiles: `The services "..." and "..." are both tagged "jose.checker.header" with the alias "exp", but an alias names a single service. Give each service an alias of its own.` | None: give your service an alias of its own, or redefine or decorate the service of the bundle. See [One service per alias](../the-symfony-bundle/header-and-claim-checker-management.md#one-service-per-alias) |
| `JWSLoaderFactory` or `JWELoaderFactory` without a header checker manager factory | A `TypeError`. In a Symfony application, the library factories registered with autowiring no longer compile | A `HeaderCheckerManagerFactory` with the `JWSTokenSupport` or `JWETokenSupport` token type support; with the bundle, its factory services. The loaders these factories create always check the header parameters, `crit` included |
| An algorithm that is neither a key encryption nor a content encryption algorithm given to `JWEBuilder`, `JWEDecrypter` or their factories | `InvalidArgumentException`, see [two algorithm managers](#the-jwe-builder-and-decrypter-take-two-algorithm-managers) | None: remove it from the manager or from the configuration of the bundle |

## Changes without a notice in 4.4

4.4 announces most of 5.0 with a deprecation notice. These changes cannot be announced that way; prepare them before the upgrade:

* `JWEBuilder` and `JWEDecrypter` take [two algorithm managers](#the-jwe-builder-and-decrypter-take-two-algorithm-managers): 4.4 already accepts them;
* `web-token/jwt-library` no longer requires `web-token/jwt-unsecured` and `web-token/jwt-rsa15`: require them if you use `none` or `RSA1_5` with the split packages, see [Requirements](#requirements);
* the [services of the bundle](#symfony-bundle) are the `EventDispatching*` decorators, and the `create()` methods of its factory services return the interfaces: type what they return with the interfaces, and test the interfaces with `instanceof`;
* the `Services\*` subclasses of the bundle, `MissingPayloadRuntimeException` and `MissingPayloadLogicException` are removed: 4.4 marks them `@deprecated`, and raises a notice only for a service of the bundle autowired by its class;
* the [contracts of the encryption algorithms and of `TokenTypeSupport`](#changed-contracts) change: only the code that implements them is concerned, and `WrappedKey`, `EncryptedContent` and `TokenHeaders` exist since 4.3. The protected `AbstractECDH::getKeysFromPublicKey()` loses its output parameter too: only a subclass that overrides it is concerned;
* `None`, `ES256K` and `RSA15` become [final](#sealed-classes): 4.4 announces it with a `@final` annotation only;
* `MissingPayloadException` extends `LogicException`: a `catch (\RuntimeException)` around `JWSBuilder::build()` no longer catches it.

## Summary

| Removed or changed in 5.0 | Replacement |
| ------------------------- | ----------- |
| PHP 8.2 and 8.3, Symfony 7.0 to 7.3, `brick/math` before 0.18 | PHP 8.4, Symfony 7.4 or 8, `brick/math` 0.18 |
| `web-token/jwt-unsecured` and `web-token/jwt-rsa15` required by the library | Require them yourself if you use `none` or `RSA1_5` |
| `JWSVerifier::verifyWithKeySet()` | `verify()` |
| `JWSLoader::loadAndVerifyWithKey()`, `loadAndVerifyWithKeySet()` | `loadAndVerify()` |
| `JWEDecrypter::decryptUsingKey()`, `decryptUsingKeySet()` | `decrypt()` |
| `JWELoader::loadAndDecryptWithKey()`, `loadAndDecryptWithKeySet()` | `loadAndDecrypt()` |
| The `$signature` argument of `NestedTokenLoader::load()` | `loadAndVerify()` |
| The `$name` argument of `JWSSerializerManager::unserialize()` and `JWESerializerManager::unserialize()` | `unserializeToken()` |
| `JWSBuilder::create()`, `JWEBuilder::create()` | Remove the call |
| `AlgorithmManager::add()` | `with()` |
| `JWSSerializerManagerFactory::names()`, `JWESerializerManagerFactory::names()` | `aliases()` |
| The sixteen static methods of `JWKFactory` | The instance methods of `JWKFactoryInterface` |
| `UrlKeySetFactory` | `JKUFactory`, `X5UFactory` |
| `enabledCache()` | A caching HTTP client |
| `JWKSet::sortKeys()` | `selectKey()` |
| `Jose\Component\Signature\Algorithm\None` | `Jose\Unsecured\Signature\None` |
| `Jose\Component\Encryption\Algorithm\KeyEncryption\RSA15` | `Jose\Rsa15\KeyEncryption\RSA15` |
| `Jose\Experimental\Signature\ES256K` | `Jose\Component\Signature\Algorithm\ES256K` |
| `EdDSA::sign()` | `Ed25519`, `Ed448` |
| `MissingPayloadRuntimeException`, `MissingPayloadLogicException` | `MissingPayloadException` |
| The `Services\*` subclasses of the bundle | The `EventDispatching*` decorators, created by the bundle |
| The autowiring aliases typed with the classes | The aliases typed with the interfaces |
| The services of the removed algorithm classes | The `none`, `RSA1_5` and `ES256K` aliases |
| `create()` of the factory services returning classes | `create()` returning the interfaces |
| Extending the services, the value objects, `JWKFactory`, `None`, `RSA15`, `ES256K` | Decorate the interfaces, build the value objects with their constructor |
| `array &$additionalHeader` of the key management algorithms | `WrappedKey` |
| The undeclared CEK size of `decryptKey()` and `unwrapKey()`, the CEK size table of `RSA15` | `int $encryptionKeyLength` |
| `?string &$tag` of `encryptContent()` | `EncryptedContent` |
| The two `array &$header` of `retrieveTokenHeaders()` | `TokenHeaders` |
| One algorithm manager for `JWEBuilder` and `JWEDecrypter` | Two algorithm managers |
| `JWS::addSignature()`, `JWE::withPayload()` | The constructors |
| A `Signature` without the encoded protected header | Pass it |
| The arguments read with `func_get_arg()` | [Declared arguments](#arguments-that-are-declared) |
| What 4.4 accepts with a deprecation notice | [Refused by default](#refused-by-default) |
| The internal `JWSBuilder::getSignaturesAsArray()`, `JWEBuilder::getRecipientsAsArray()`, `InheritanceChecker` and `InternalCallChecker` | None |
