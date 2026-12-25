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

    public function encryptKey(
        JWK $key,
        #[SensitiveParameter] string $cek,
        array $completeHeader,
        array &$additionalHeader
    ): string {
        $kek = $this->getKek($key); // We retrieve the secret
        $nonce = random_bytes(SODIUM_CRYPTO_AEAD_CHACHA20POLY1305_IETF_NPUBBYTES); // We create a nonce
        $additionalHeader['nonce'] = sodium_bin2base64($nonce, SODIUM_BASE64_VARIANT_URLSAFE_NO_PADDING); // We add the nonce to the header

        return sodium_crypto_aead_chacha20poly1305_ietf_encrypt($cek, '', $nonce, $kek); // We return the encrypted CEK
    }

    public function decryptKey(JWK $key, string $encrypted_cek, array $header): string
    {
        $kek = $this->getKek($key); // We retrieve the secret
        if (! is_string($header['nonce'] ?? null)) { // We verify the nonce is in the header
            throw new InvalidArgumentException('Parameter "nonce" is missing.');
        }
        $nonce = sodium_base642bin($header['nonce'], SODIUM_BASE64_VARIANT_URLSAFE_NO_PADDING);

        $decrypted = sodium_crypto_aead_chacha20poly1305_ietf_decrypt($encrypted_cek, '', $nonce, $kek); // We try to decrypt the CEK
        if ($decrypted === false) { // If it fails we throw an exception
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

## The expected CEK size

Since 4.2, the `JWEDecrypter` passes the size of the key expected by the content encryption algorithm as an **additional argument** of `KeyEncryption::decryptKey()` and `KeyWrapping::unwrapKey()`. The value is the one returned by `ContentEncryptionAlgorithm::getCEKSize()`, in bits.

Algorithms that need it may implement a constant-time behaviour on failure instead of leaking it through an exception. This is what `RSA1_5` does for its implicit rejection.

The argument is not declared in the interfaces yet, so that existing implementations keep working: those that do not expect it simply ignore it, the others read it with `func_num_args()`/`func_get_arg(3)`.

```php
public function decryptKey(JWK $key, string $encrypted_cek, array $header): string
{
    // The expected CEK size, in bits, or null when the caller does not provide it.
    $encryptionKeyLength = func_num_args() > 3 ? func_get_arg(3) : null;

    // ...
}
```

!!! warning

    The argument will be added to the interfaces and become **required** in 5.0. If you maintain a custom key encryption or key wrapping algorithm, start reading it now.

## Keeping key material out of stack traces

When an exception is created, PHP records the arguments of the pending calls in its trace, unless `zend.exception_ignore_args` is enabled, as `php.ini-production` does. Error pages, profilers and error trackers may then display or store them. Since 4.2.6, the parameters of the library that receive key material or decrypted data as a string carry the `#[\SensitiveParameter]` attribute, so that the trace holds a `SensitiveParameterValue` object instead of the value: the `$cek` of `decryptContent()`, the signing input (`$input`) of `verify()` and `hash()`, the shared secret of the key derivation.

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

## Preparing for 5.0

The algorithm interfaces are implemented by third-party code, so they cannot change without breaking it. 4.3 documents the signature they will have in 5.0 and **ships the objects they will return**, so an implementation can be prepared today.

Nothing changes in 4.x: the interfaces are untouched and your algorithm keeps working.

### `WrappedKey`

The key management algorithms write the header parameters they need to add to the token (`epk`, `iv`, `tag`, `p2s`…) into an array of the caller. In 5.0 they return a `WrappedKey` carrying both the key and those parameters, and lose their `array &$additionalHeader` parameter:

| Method | 5.0 signature |
| ------ | ------------- |
| `KeyEncryption::encryptKey()` | `encryptKey(JWK $key, string $cek, array $completeHeader): WrappedKey` |
| `KeyWrapping::wrapKey()` | `wrapKey(JWK $key, string $cek, array $completeHeader): WrappedKey` |
| `KeyAgreement::getAgreementKey()` | `getAgreementKey(int $encryptionKeyLength, string $algorithm, JWK $recipientKey, ?JWK $senderKey, array $completeHeader): WrappedKey` |
| `KeyAgreementWithKeyWrapping::wrapAgreementKey()` | `wrapAgreementKey(JWK $recipientKey, ?JWK $senderKey, string $cek, int $encryptionKeyLength, array $completeHeader): WrappedKey` |

Taking the example above, the `encryptKey()` of 5.0 becomes:

```php
<?php

use Jose\Component\Encryption\Algorithm\KeyEncryption\WrappedKey;

public function encryptKey(JWK $key, #[SensitiveParameter] string $cek, array $completeHeader): WrappedKey
{
    $kek = $this->getKek($key);
    $nonce = random_bytes(SODIUM_CRYPTO_AEAD_CHACHA20POLY1305_IETF_NPUBBYTES);

    return new WrappedKey(
        sodium_crypto_aead_chacha20poly1305_ietf_encrypt($cek, '', $nonce, $kek),
        ['nonce' => sodium_bin2base64($nonce, SODIUM_BASE64_VARIANT_URLSAFE_NO_PADDING)] // What used to be written into $additionalHeader
    );
}
```

### `EncryptedContent`

The content encryption algorithms do the same with their authentication tag. `ContentEncryptionAlgorithm::encryptContent()` returns an `EncryptedContent` in 5.0 and loses its `?string &$tag` parameter:

```php
<?php

use Jose\Component\Encryption\Algorithm\EncryptedContent;

$encrypted = new EncryptedContent($ciphertext, $tag);

$encrypted->getCiphertext();
$encrypted->getTag();        // null when the algorithm computes none
```

### The fourth argument of the decryption methods

`decryptKey()` and `unwrapKey()` gain [the expected CEK size](#the-expected-cek-size) as a declared, required argument in the same release.

