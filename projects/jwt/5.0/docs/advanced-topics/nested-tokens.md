# Nested tokens

JWT can be signed or encrypted and both. A nested token is a signed token enclosed in an encrypted one. This order is very important: signed then encrypted.

The `NestedTokenLoader` and `NestedTokenBuilder` classes will help you to create nested tokens with ease. They are part of `web-token/jwt-library`.

## Nested token loading

To instantiate the `NestedTokenLoader`, you need a JWE loader and a JWS loader (`JWELoaderInterface` and `JWSLoaderInterface`).

```php
use Jose\Component\NestedToken\NestedTokenLoader;

$nestedTokenLoader = new NestedTokenLoader($jweLoader, $jwsLoader);
```

Its use is very straightforward, you just have to call the method `loadAndVerify` using the token, the encryption and signature key sets.

```php
$result = $nestedTokenLoader->loadAndVerify($token, $encryptionKeySet, $signatureKeySet);

$jws       = $result->getJws();
$signature = $result->getSignatureIndex(); // Useful when multiple signatures are used
```

`load($token, $encryptionKeySet, $signatureKeySet)` returns the JWS only. The `$signature` argument that 4.x wrote by reference is removed: see [the migration guide](../migration/from-v4.4-to-v5.0.md#output-parameters).

### The `cty` header parameter

A JWE carries a nested token when its `cty` header parameter is `JWT`. The `NestedTokenBuilder` writes it in the protected header, the only header covered by the authentication tag. In the JSON serializations, `cty` can also sit in the shared unprotected header or in the header of the recipient, where it can be added to a token without any key.

The loader refuses a token whose `cty` is outside the protected header, once the JWE is decrypted and before its payload is read. It throws an `InvalidHeaderParameterException`: `The "cty" header parameter must be in the protected header.` A token whose `cty` is in the protected header, every compact token among them, is not concerned.

Have the issuer put `cty` in the protected header. To load the tokens of an issuer you cannot change, pass `true` as the third argument of the constructor:

```php
$nestedTokenLoader = new NestedTokenLoader($jweLoader, $jwsLoader, true);
```

`NestedTokenLoaderFactory::create()` takes the same value as a seventh argument, after the JWS header checkers. Both are `false` by default.

!!! info

    4.x loaded such a token by default. See [the migration guide](../migration/from-v4.4-to-v5.0.md#refused-by-default).

## Nested token building

To instantiate the `NestedTokenBuilder`, you will need the following components:

* a JWE builder (`JWEBuilderInterface`),
* a `JWESerializerManager`,
* a JWS builder (`JWSBuilderInterface`),
* a `JWSSerializerManager`

```php
use Jose\Component\NestedToken\NestedTokenBuilder;

$nestedTokenBuilder = new NestedTokenBuilder($jweBuilder, $jweSerializerManager, $jwsBuilder, $jwsSerializerManager);
```

Its use is a bit more complicated than the loading as the nested token may be designed for several recipients or may have several signatures.

```php
$token = $nestedTokenBuilder->create(
    $payload,                                     // The payload to protect
    [[                                            // A list of signatures. 'key' is mandatory and at least one of 'protected_header'/'header' has to be set.
        'key'              => $signature_key,     // The key used to sign. Mandatory.
        'protected_header' => ['alg' => 'PS256'], // The protected header. Optional.
        'header'           => ['foo' => 'bar'],   // The unprotected header. Optional.
    ]],
    'jws_json_flattened',                         // The serialization mode for the JWS
    ['alg' => 'RSA-OAEP', 'enc' => 'A128GCM'],    // The shared protected header. Optional.
    ['foo' => 'bar'],                             // The shared unprotected header. Optional.
    [[                                            // A list of recipients. 'key' is mandatory.
        'key'    => $encryption_key,              // The recipient key.
        'header' => ['bar' => 'foo'],             // The recipient unprotected header.
    ]],
    'jwe_json_flattened',                         // The serialization mode for the JWE.
    '1, 2, 3, 4'                                  // Additional Authenticated Data (AAD). Optional.
);
```

As a reminder, if one of the following parameter is set, the compact serialization mode _cannot_ be used:

* signature unprotected header,
* JWE shared unprotected header,
* recipient unprotected header,
* Additional Authenticated Data.

## Symfony bundle

### Configuration

Hereafter an example of a Symfony application configuration:

```yaml
jose:
    nested_token:
        loaders:
            loader_1:
                signature_algorithms: ['PS256']
                encryption_algorithms: ['RSA-OAEP', 'A128GCM']
                jws_serializers: ['jws_compact']
                jws_header_checkers: [...]
                jwe_serializers: ['jwe_compact']
                jwe_header_checkers: [...]
                is_public: true
        builders:
            builder_1:
                signature_algorithms: ['PS256']
                encryption_algorithms: ['RSA-OAEP', 'A128GCM']
                jws_serializers: ['jws_compact']
                jwe_serializers: ['jwe_compact']
                is_public: true
```

This configuration will create two public services:

* `jose.nested_token_loader.loader_1`
* `jose.nested_token_builder.builder_1`

These services can be called from the container (unless private) or injected in your services. They are an `EventDispatchingNestedTokenLoader` and an `EventDispatchingNestedTokenBuilder`, which dispatch the [events](../the-symfony-bundle/events.md) of the bundle, and are autowired with their interface only:

```php
use Jose\Component\NestedToken\NestedTokenBuilderInterface;
use Jose\Component\NestedToken\NestedTokenLoaderInterface;

public function __construct(
    private NestedTokenLoaderInterface $loader1NestedTokenLoader,
    private NestedTokenBuilderInterface $builder1NestedTokenBuilder,
) {}
```

The `allow_unprotected_content_type` option of a loader sets what it does with a token whose [`cty` header parameter](#the-cty-header-parameter) is outside the protected header: `true` loads it; `false`, or no value, refuses it.

```yaml
jose:
    nested_token:
        loaders:
            loader_1:
                # ...
                allow_unprotected_content_type: true
```

### Configuration helper

As any other services, you can create a nested token loader or builder from another bundle extension. The following bundle extension class will create the same configuration and services as above. The helper does not set `allow_unprotected_content_type`: its loaders refuse a token whose `cty` is outside the protected header.

```php
class AcmeExtension extends Extension implements PrependExtensionInterface
{
    ...

    public function prepend(ContainerBuilder $container)
    {
        ConfigurationHelper::addNestedTokenLoader($container, 'loader_1', ['jwe_compact'], ['RSA-OAEP', 'A128GCM'], [], ['jws_compact'], ['PS256'], [], true, []);
        ConfigurationHelper::addNestedTokenBuilder($container, 'builder_1', ['jwe_compact'], ['RSA-OAEP', 'A128GCM'], ['jws_compact'], ['PS256'], true, []);
    }
}
```
