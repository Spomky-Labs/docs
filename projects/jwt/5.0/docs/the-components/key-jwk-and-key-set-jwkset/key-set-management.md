# Key set (JWKSet)

You can create a JWKSet object with its constructor or two static methods:

* `new JWKSet(array $keys)`: creates a JWKSet using a list of JWK objects.
* `JWKSet::createFromJson(string $json, bool $unbounded = false)`: creates a JWKSet using a JSON object.
* `JWKSet::createFromKeyData(array $values)`: creates a JWKSet using a decoded JSON object.

`createFromJson()` refuses a document of more than 4,096 JSON values with a `JsonBoundExceededException`, as [`JWK::createFromJson()`](key-management.md) does. Pass `true` as the second argument to decode a larger document you trust.

Below are all methods available for a JWKSet object. The variable `$jwkset` is a valid JWKSet object.

!!! warning

    A JWKSet object is immutable: `JWKSet` is a `final readonly` class, and when you add or remove keys, you get a new JWKSet object.

```php
<?php
// Returns all keys
$jwkset->all();

// Check if the key set has the key with the key ID 'KEY ID'.
$jwkset->has('KEY ID');

// Retrieve the key with the key ID 'KEY ID'.
$jwkset->get('KEY ID');

// Counts the keys in the key set.
$jwkset->count(); // The method count($jwkset) has the same behaviour.

// Adds a key to the key set.
// /!\ As the JWKSet object is immutable, this method will create a new key set. The previous key set is unchanged.
$newJwkset = $jwkset->with($jwk);

// Removes a key from the key set.
// /!\ As the JWKSet object is immutable, this method will create a new key set. The previous key set is unchanged.
$newJwkset = $jwkset->without('KEY ID');

// Selects a key according to the requirements.
// The first argument is the key usage ("sig" or "enc")
// The second argument is the algorithm to be used (optional)
// The third argument is an associative array of constraints (optional)
$key = $jwkset->selectKey('sig', $algorithm, ['kid' => 'KEY ID']);

// You can iterate on a key set
foreach($jwkset as $kid => $jwk) {
    // Action with the key done here
}

// The JWKSet object can be serialized into JSON
json_encode($jwkset);
```

## Lookup by thumbprint URI

A key set can be searched with a [JWK Thumbprint URI](key-management.md#thumbprint-uri) (RFC 9278). The thumbprint of every key is recomputed with the hash function named by the URI, so the lookup does not depend on the `kid` of the keys. Given the `sub` of a DPoP proof or of a SIOP `id_token`, it finds the key the token is bound to; `null` is returned when no key matches.

```php
<?php
$key = $jwkset->selectKeyByThumbprintUri('urn:ietf:params:oauth:jwk-thumbprint:sha-256:NzbLsXh8uDCcd-6MNwXF4W_7noWXFZAfHkxZsRGC9Xs');
```

A malformed URI or an unsupported hash function throws; a key whose thumbprint cannot be computed is skipped, as `selectKey()` does with malformed keys.

## Duplicate key IDs

[RFC 7517 section 4.5](https://datatracker.ietf.org/doc/html/rfc7517#section-4.5) explicitly allows a key set to hold several keys sharing the same `kid`, typically an RSA key and an EC key that the application considers as equivalent alternatives.

Such keys are all kept:

```php
<?php

use Jose\Component\Core\JWKSet;

// Both keys carry "kid" => "key-1"
$jwkset = new JWKSet([$rsaKey, $ecKey]);

count($jwkset);        // 2
$jwkset->get('key-1'); // The first key registered with that ID
```

* `get()` and `has()` look the key ID up and return the first key carrying it.
* `without('key-1')` removes the first key carrying that ID, and leaves the others in the key set.

!!! info

    When several keys share a `kid`, prefer `selectKey()` over `get()`: it also takes the key usage and the algorithm into account, which is precisely what tells those keys apart.

The keys keep their position when other keys are added or removed: `get()` and `has()` also accept that position as an integer.

## Distant key sets

`JKUFactory` and `X5UFactory` fetch a key set from a URL with a [Symfony HTTP client](https://symfony.com/doc/current/http_client.html). `JKUFactory` reads a JWKSet document, `X5UFactory` a JSON object of X.509 certificates. The second argument of `loadFromUrl()` holds the headers of the request.

```php
<?php

use Jose\Component\KeyManagement\JKUFactory;
use Jose\Component\KeyManagement\X5UFactory;
use Symfony\Component\HttpClient\HttpClient;

$httpClient = HttpClient::create();

$jkuFactory = new JKUFactory($httpClient); // Redirects are refused, see below
$jwkset = $jkuFactory->loadFromUrl('https://auth.example.com/keys');

$x5uFactory = new X5UFactory($httpClient);
$jwkset = $x5uFactory->loadFromUrl(
    'https://auth.example.com/certs',
    ['X-Api-Key' => $apiKey] // Optional headers of the request
);
```

!!! danger

    Only fetch URLs your application trusts, such as one written in its configuration. The `jku` and `x5u` header parameters of a token are chosen by its sender: never fetch them unless they are in an exact list of trusted URLs, and fetch them with redirects refused.

### Redirects

Symfony's HTTP clients follow up to 20 redirects by default, to any host, and the body of the last response becomes the key set. The second argument of the constructor of `JKUFactory` and `X5UFactory`, `bool $followRedirects = false`, sets their redirect policy:

| Second argument | Redirects |
|---|---|
| `false`, the default | Refused. The request carries `max_redirects: 0`, so the request a redirect points to is never sent. A redirect answer, or a response the client reached through a redirect anyway, makes `loadFromUrl()` throw `Unable to get the key set: redirects are refused.`, with the status code as the code of the exception. |
| `true` | Followed by the HTTP client. |

With the bundle, set the [`follow_redirects`](../../the-symfony-bundle/key-and-key-set-management/key-set-management-jwkset.md#redirects) option.

!!! warning

    4.x followed the redirects when no policy was given, with a deprecation notice for a key set fetched through a redirect. 5.0 refuses them by default: use the URL the redirect leads to, or pass `true` to keep following them. See the [migration guide](../../migration/from-v4.4-to-v5.0.md#refused-by-default).

### Large key sets

A key set fetched from a URL is bounded like a token: a document of more than 4,096 JSON values is refused with a `JsonBoundExceededException`. The third argument of the constructor, `bool $allowLargeKeySets = false`, loads such a key set when it is `true`:

```php
<?php

$jkuFactory = new JKUFactory($httpClient, false, true); // Redirects refused, large key sets loaded
```

With the bundle, set the `allow_large_key_sets` option of `jose.jku_factory`.

### Certificates of a `x5u` document

Each entry of a `x5u` document is a certificate, PEM encoded or as the base64 body of its PEM form. An entry that starts with `file://` is wrapped between PEM markers like any other base64 entry: OpenSSL never receives it as a path, so the document cannot make the application read a local file, and such an entry fails to load.

### Cache

The factories cache nothing: each call to `loadFromUrl()` sends its request, with its own headers. To cache the key sets, give the factory an HTTP client that caches the responses, such as Symfony's `CachingHttpClient`, which honours the cache directives of the endpoint. `enabledCache()`, which stored the documents in a PSR-6 cache pool for a fixed lifetime, was removed in 5.0.

!!! info

    A caching HTTP client must tell apart the requests sent to one URL with other headers, for instance for another tenant or with other credentials. Symfony's `CachingHttpClient` separates the responses of one URL by the request headers that their `Vary` header names: an endpoint that picks the key set from a custom header must list that header in `Vary`.

!!! info

    `JKUFactory` and `X5UFactory` extend no class: type-hint them, or your own implementation, where a key set has to be fetched. `UrlKeySetFactory`, their base class in 4.x, was removed in 5.0.

## A sealed value object

`JWKSet` is a `final readonly` class. Like the [key](key-management.md#typed-accessors), it is a value object with no interface to decorate: build the key set with its constructor and keep your own state in the object that uses it.

The order in which `selectKey()` ranks the candidate keys is an implementation detail: `JWKSet::sortKeys()`, which exposed it, was removed in 5.0. Iterating over a key set is supported, as the example above shows.
