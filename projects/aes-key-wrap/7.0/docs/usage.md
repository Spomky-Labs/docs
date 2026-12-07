---
description: The three classes, wrapping with and without padding, and the errors
---

# Wrapping and unwrapping

The library has one class per size of KEK, each a `AESKW\Wrapper` with two static methods, `wrap()` and
`unwrap()`:

| Class | KEK | Algorithm |
|---|---|---|
| `AESKW\A128KW` | 16 bytes | AES-128 key wrap |
| `AESKW\A192KW` | 24 bytes | AES-192 key wrap |
| `AESKW\A256KW` | 32 bytes | AES-256 key wrap |

The KEK must be exactly the size of its class: pass a key of 16, 24 or 32 bytes to the matching class, and
nothing else. All the values are binary strings; `hex2bin()` and `bin2hex()` go between them and the
hexadecimal of the examples.

## A key of 64-bit blocks (RFC 3394)

Without padding, the key to wrap is one or more blocks of 8 bytes: 16, 24 or 32 bytes for an AES key. The
wrapped key is 8 bytes longer than the key.

```php
use AESKW\A128KW;

$kek = hex2bin('000102030405060708090A0B0C0D0E0F');
$key = hex2bin('00112233445566778899AABBCCDDEEFF');

$wrapped = A128KW::wrap($kek, $key);
// 1FA68B0A8112B447AEF34BD8FB5A7B829D3E862371D2CFE5

$unwrapped = A128KW::unwrap($kek, $wrapped);
// 00112233445566778899AABBCCDDEEFF
```

## A key of any length (RFC 5649)

With `true` as the third argument, the key is padded to a whole number of blocks and its length is written
into the integrity check, so a key of any length from one byte can be wrapped. Unwrap it with `true` as
well: the padding is checked and removed.

```php
use AESKW\A128KW;

$kek = hex2bin('000102030405060708090A0B0C0D0E0F');
$key = hex2bin('0011223344');

$wrapped = A128KW::wrap($kek, $key, true);
// 9E53E571ED4669A51A4B8724788F8C80

$unwrapped = A128KW::unwrap($kek, $wrapped, true);
// 0011223344
```

`unwrap()` with padding enabled also accepts a key wrapped without it, since RFC 5649 keeps the integrity
check of RFC 3394 apart from its own. The reverse is refused: without padding, only the RFC 3394 check is
accepted.

## Errors

Every failure is an `InvalidArgumentException`, and `unwrap()` never returns a key it could not verify.

| Message | When |
|---|---|
| `Bad key size` | `wrap()` was given an empty key, or, without padding, a key that is not a whole number of 8-byte blocks |
| `Bad data` | `unwrap()` was given less than two blocks |
| `Integrity check failed!` | The wrapped key was altered, the KEK is not the one it was wrapped with, or the padding does not match |

An application that unwraps keys it receives should treat all three the same way: the key is not usable,
and the reason is not worth telling the sender.
