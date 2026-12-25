# JWE decryption

## JWE decrypter factory service

A `JWEDecrypterFactory` is available as a service in your application container:

```php
<?php
use Jose\Bundle\JoseFramework\Services\JWEDecrypterFactory;

$jweDecrypterFactory = $container->get(JWEDecrypterFactory::class);
```

With this factory, you will be able to create the JWEDecrypter you need:

```php
$jweDecrypter = $jweDecrypterFactory->create(['A256GCMKW', 'A256CBC-HS256']);
```

`create()` returns a `JWEDecrypterInterface`, implemented by an `EventDispatchingJWEDecrypter`. As for the builder, the list holds the algorithms of both kinds, and an alias that names neither kind is refused. You can now use the decrypter as explained in the [JWE loading](../../the-components/encrypted-tokens-jwe/jwe-loading.md) section.

!!! info

    Reminder: it is important to check the token headers. See the checker section of this documentation.

## JWE decrypter as service

There is also another way to create a JWEDecrypter object: using the bundle configuration.

```yaml
jose:
    jwe:
        decrypters:
            decrypter1:
                encryption_algorithms: ['A256GCMKW', 'A256CBC-HS256']
                is_public: true
```

With the previous configuration, the bundle will create a public JWE Decrypter service named `jose.jwe_decrypter.decrypter1` with selected encryption algorithms. It is autowired as `JWEDecrypterInterface $decrypter1JweDecrypter`.

```php
<?php
$jweDecrypter = $container->get('jose.jwe_decrypter.decrypter1');
```

## Custom tags

You can add custom tags and attributes to the services you create.

```yaml
jose:
    jwe:
        decrypters:
            decrypter1:
                encryption_algorithms: ['A256GCMKW', 'A256CBC-HS256']
                tags:
                    tag_name1: ~
                    tag_name2: {attribute1: 'foo'}
```

## JWE loader service

The [`JWELoaderFactory`](../../the-components/encrypted-tokens-jwe/jwe-loading.md) is available as a public service. You can retrieve it using the container or inject it into your services. Its `create()` method returns a `JWELoaderInterface` on demand.

```php
<?php
use Jose\Bundle\JoseFramework\Services\JWELoaderFactory;

$jweLoaderFactory = $container->get(JWELoaderFactory::class);
```

!!! warning

    The factory services of the bundle are the classes of the `Jose\Bundle\JoseFramework\Services` namespace: they always have a header checker manager factory, and the loaders they create dispatch the [events](../events.md) of the bundle. Do not register the factories of the library, such as `Jose\Component\Encryption\JWELoaderFactory`, as services of your own. They require a `Jose\Component\Checker\HeaderCheckerManagerFactory`, and the bundle registers no service of that class: with autowiring, the container fails to build them (`Cannot autowire service`).

You can also create loaders as services using the configuration of the bundle. The loader below is the `jose.jwe_loader.jwe_loader1` service, autowired as `JWELoaderInterface $jweLoader1JweLoader`.

```yaml
jose:
    jwe:
        loaders:
            jwe_loader1:
                serializers: ['jwe_compact']
                encryption_algorithms: ['A256GCMKW', 'A256CBC-HS256']
                header_checkers: ['alg', 'enc']
                is_public: true
```

### Maximum number of recipients

A loader accepts a `max_recipients` option: a token with more recipients is rejected before any of them is processed. It is 10 by default.

```yaml
jose:
    jwe:
        loaders:
            jwe_loader1:
                serializers: ['jwe_compact', 'jwe_json_general']
                encryption_algorithms: ['A256GCMKW', 'A256CBC-HS256']
                header_checkers: ['alg', 'enc']
                max_recipients: 10
```

Raise it when the tokens you accept carry more recipients. Only the JSON General serialization carries more than one. See [Maximum number of recipients](../../the-components/encrypted-tokens-jwe/jwe-loading.md#maximum-number-of-recipients).

### Configuration helper

A loader can also be created using the [`ConfigurationHelper`](../configuration-helper.md).

```php
<?php
use Jose\Bundle\JoseFramework\Helper\ConfigurationHelper;

...
ConfigurationHelper::addJWELoader($container, 'jwe_loader1', ['jwe_compact'], ['A256GCMKW', 'A256CBC-HS256'], ['alg', 'enc'], true);
```
