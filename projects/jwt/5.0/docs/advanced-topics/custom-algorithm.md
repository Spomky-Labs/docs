# Custom algorithm

This framework provides dozens of signature or encryption algorithms. If your application uses a custom algorithm or if another algorithm has been recently approved in the JWT context, it may be interesting to use it with this framework.

Hopefully, this is very easy. In the following example, we will create a class to use the ChaCha20 + Poly 1305 (IETF variant) encryption algorithm as a Key Encryption Algorithm.

```php
<?php

declare(strict_types=1);

namespace Acme\Algorithm;

use Jose\Component\Core\Exception\DecryptionFailedException;
use Jose\Component\Core\Exception\InvalidArgumentException;
use Jose\Component\Core\Exception\InvalidKeyException;
use Jose\Component\Core\JWK;
use Jose\Component\Encryption\Algorithm\KeyEncryption\KeyEncryption;
use Jose\Component\Encryption\Algorithm\KeyEncryption\WrappedKey;
use SensitiveParameter;

/**
 * This algorithm is a custom algorithm that uses ChaCha20 + Poly 1305 with a 96-bit nonce (IETF variant).
 */
final class ChaCha20Poly1305IETF implements KeyEncryption // The algorithm acts as a Key Encryption algorithm
{
    public function name(): string
    {
        return 'ChaCha20+Poly1305+IETF'; // The name of our algorithm. This name will be used in our JWE headers
    }

    public function allowedKeyTypes(): array
    {
        return ['oct']; // Key types for this algorithm are octet keys
    }

    public function encryptKey(JWK $key, #[SensitiveParameter] string $cek, array $completeHeader): WrappedKey
    {
        $kek = $this->getKek($key); // We retrieve the secret
        $nonce = random_bytes(SODIUM_CRYPTO_AEAD_CHACHA20POLY1305_IETF_NPUBBYTES); // We create a nonce

        return new WrappedKey(
            sodium_crypto_aead_chacha20poly1305_ietf_encrypt($cek, '', $nonce, $kek), // The encrypted CEK
            ['nonce' => sodium_bin2base64($nonce, SODIUM_BASE64_VARIANT_URLSAFE_NO_PADDING)] // Added to the header
        );
    }

    public function decryptKey(JWK $key, string $encrypted_cek, array $header, int $encryptionKeyLength): string
    {
        $kek = $this->getKek($key); // We retrieve the secret
        if (! is_string($header['nonce'] ?? null)) { // We verify the nonce is in the header
            throw new InvalidArgumentException('Parameter "nonce" is missing.');
        }
        $nonce = sodium_base642bin($header['nonce'], SODIUM_BASE64_VARIANT_URLSAFE_NO_PADDING);

        $decrypted = sodium_crypto_aead_chacha20poly1305_ietf_decrypt($encrypted_cek, '', $nonce, $kek);
        if ($decrypted === false || strlen($decrypted) * 8 !== $encryptionKeyLength) { // We check the CEK
            throw new DecryptionFailedException('Unable to decrypt.');
        }

        return $decrypted; // Otherwise we return the decrypted CEK
    }

    public function getKeyManagementMode(): string
    {
        return self::MODE_ENCRYPT; // Key Management Mode is 'enc'.
    }

    private function getKek(JWK $key): string
    {
        if (! in_array($key->get('kty'), $this->allowedKeyTypes(), true)) {
            throw new InvalidKeyException('Wrong key type.');
        }
        $k = $key->has('k') ? $key->get('k') : null;
        if (! is_string($k)) {
            throw new InvalidKeyException('The key parameter "k" is missing.');
        }

        return sodium_base642bin($k, SODIUM_BASE64_VARIANT_URLSAFE_NO_PADDING);
    }
}
```

## The key management interfaces

A key management algorithm implements one of the interfaces below, according to its key management mode. The methods that add header parameters to the token (`epk`, `iv`, `tag`, `p2s`…) return a `WrappedKey`, which carries the key and those parameters:

| Interface | Methods |
| --------- | ------- |
| `KeyEncryption` | `encryptKey(JWK $key, string $cek, array $completeHeader): WrappedKey`<br>`decryptKey(JWK $key, string $encrypted_cek, array $header, int $encryptionKeyLength): string` |
| `KeyWrapping` | `wrapKey(JWK $key, string $cek, array $completeHeader): WrappedKey`<br>`unwrapKey(JWK $key, string $encrypted_cek, array $completeHeader, int $encryptionKeyLength): string` |
| `KeyAgreement` | `getAgreementKey(int $encryptionKeyLength, string $algorithm, JWK $recipientKey, ?JWK $senderKey, array $completeHeader = []): WrappedKey` |
| `KeyAgreementWithKeyWrapping` | `wrapAgreementKey(JWK $recipientKey, ?JWK $senderKey, string $cek, int $encryption_key_length, array $complete_header): WrappedKey`<br>`unwrapAgreementKey(JWK $recipientKey, ?JWK $senderKey, string $encrypted_cek, int $encryption_key_length, array $complete_header): string` |
| `DirectEncryption` | `getCEK(JWK $key): string` |

The interfaces live in the `Jose\Component\Encryption\Algorithm\KeyEncryption` namespace, and so does `WrappedKey`:

```php
<?php

use Jose\Component\Encryption\Algorithm\KeyEncryption\WrappedKey;

$wrappedKey = new WrappedKey($encryptedKey, ['nonce' => $encodedNonce]);

$wrappedKey->getKey();              // string: the encrypted, wrapped or agreed key
$wrappedKey->getAdditionalHeader(); // array: the header parameters to add, empty by default
```

!!! warning

    In 4.x, these methods wrote the header parameters into an `array &$additionalHeader` parameter of the caller and returned the key as a string, and `encryptContent()` wrote the tag into a `?string &$tag` parameter. 5.0 removed these parameters: an algorithm written for 4.x no longer satisfies the interfaces. See the [migration guide](../migration/from-v4.4-to-v5.0.md#changed-contracts).

## The expected CEK size

The `JWEDecrypter` passes the size of the key expected by the content encryption algorithm to `KeyEncryption::decryptKey()` and `KeyWrapping::unwrapKey()`, as their fourth argument, `int $encryptionKeyLength`. The value is the one returned by `ContentEncryptionAlgorithm::getCEKSize()`, in bits.

Algorithms that need it may implement a constant-time behaviour on failure instead of leaking it through an exception. This is what `RSA1_5` does for its implicit rejection. The others may check the size of the key they return, as the example above does.

!!! warning

    In 4.x, the argument was not declared in the interfaces, and an implementation read it with `func_num_args()`/`func_get_arg(3)`. 5.0 declares it, so a `decryptKey()` or an `unwrapKey()` without it no longer satisfies the interface. See the [migration guide](../migration/from-v4.4-to-v5.0.md#changed-contracts).

## Content encryption algorithms

A content encryption algorithm implements `ContentEncryptionAlgorithm`. Its `encryptContent()` method returns an `EncryptedContent`, which carries the ciphertext and the authentication tag:

```php
<?php

use Jose\Component\Encryption\Algorithm\EncryptedContent;

public function encryptContent(
    string $data,
    #[SensitiveParameter]
    string $cek,
    string $iv,
    ?string $aad,
    string $encoded_protected_header
): EncryptedContent {
    // ...

    return new EncryptedContent($ciphertext, $tag);
}
```

`EncryptedContent::getCiphertext()` returns the ciphertext and `EncryptedContent::getTag()` the tag, or `null` when the algorithm computes none.

## Keeping key material out of stack traces

When an exception is created, PHP records the arguments of the pending calls in its trace, unless `zend.exception_ignore_args` is enabled, as `php.ini-production` does. Error pages, profilers and error trackers may then display or store them. The parameters of the library that receive key material or decrypted data as a string carry the `#[\SensitiveParameter]` attribute, so that the trace holds a `SensitiveParameterValue` object instead of the value: the `$cek` of `decryptContent()`, the signing input (`$input`) of `verify()` and `hash()`, the shared secret of the key derivation.

The attribute is not inherited from the interfaces. If you write an algorithm, or a class that overrides one of these methods, mark the same parameters, and those of your own helpers that receive a key or a secret as a string:

```php
<?php

use SensitiveParameter;

public function decryptContent(
    string $data,
    #[SensitiveParameter]
    string $cek,
    string $iv,
    ?string $aad,
    string $encoded_protected_header,
    string $tag
): string {
    // ...
}

public function verify(JWK $key, #[SensitiveParameter] string $input, string $signature): bool
{
    // ...
}
```
