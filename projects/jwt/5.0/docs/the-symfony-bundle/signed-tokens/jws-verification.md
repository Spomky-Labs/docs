# JWS verification

## JWS verifier factory service

A `JWSVerifierFactory` is available as a service in your application container:

```php
<?php
use Jose\Bundle\JoseFramework\Services\JWSVerifierFactory;

$jwsVerifierFactory = $container->get(JWSVerifierFactory::class);
```

With this factory, you will be able to create the JWSVerifier you need:

```php
$jwsVerifier = $jwsVerifierFactory->create(['HS256']);
```

`create()` returns a `JWSVerifierInterface`, implemented by an `EventDispatchingJWSVerifier`. You can now use it as explained in the [JWS loading](../../the-components/signed-tokens-jws/jws-loading.md) section.

!!! info

    Reminder: it is important to check the token headers. See the checker section of this documentation.

## JWS verifier as service

There is also another way to create a JWSVerifier object: using the bundle configuration.

```yaml
jose:
    jws:
        verifiers:
            verifier1:
                signature_algorithms: ['HS256', 'RS256', 'ES256']
                is_public: true
```

With the previous configuration, the bundle will create a public JWS Verifier service named `jose.jws_verifier.verifier1` with selected signature algorithms. It is autowired as `JWSVerifierInterface $verifier1JwsVerifier`.

```php
<?php
$jwsVerifier = $container->get('jose.jws_verifier.verifier1');
```

## Custom tags

You can add custom tags and attributes to the services you create.

```yaml
jose:
    jws:
        verifiers:
            verifier1:
                signature_algorithms: ['HS256', 'RS256', 'ES256']
                tags:
                    tag_name1: ~
                    tag_name2: {attribute1: 'foo'}
```

## JWS loader service

The [`JWSLoaderFactory`](../../the-components/signed-tokens-jws/jws-loading.md) is available as a public service. You can retrieve it using the container or inject it into your services. Its `create()` method returns a `JWSLoaderInterface` on demand.

```php
<?php
use Jose\Bundle\JoseFramework\Services\JWSLoaderFactory;

$jwsLoaderFactory = $container->get(JWSLoaderFactory::class);
```

!!! warning

    The factory services of the bundle are the classes of the `Jose\Bundle\JoseFramework\Services` namespace: they always have a header checker manager factory, and the loaders they create dispatch the [events](../events.md) of the bundle. Do not register the factories of the library, such as `Jose\Component\Signature\JWSLoaderFactory`, as services of your own. They require a `Jose\Component\Checker\HeaderCheckerManagerFactory`, and the bundle registers no service of that class: with autowiring, the container fails to build them (`Cannot autowire service`).

You can also create loaders as services using the configuration of the bundle. The loader below is the `jose.jws_loader.jws_loader1` service, autowired as `JWSLoaderInterface $jwsLoader1JwsLoader`.

```yaml
jose:
    jws:
        loaders:
            jws_loader1:
                serializers: ['jws_compact']
                signature_algorithms: ['HS256']
                header_checkers: ['alg']
                is_public: true
```

### Maximum number of signatures

A loader accepts a `max_signatures` option: a token with more signatures is rejected before any of them is processed. It is 10 by default.

```yaml
jose:
    jws:
        loaders:
            jws_loader1:
                serializers: ['jws_compact', 'jws_json_general']
                signature_algorithms: ['HS256']
                header_checkers: ['alg']
                max_signatures: 10
```

Raise it when the tokens you accept carry more signatures. Only the JSON General serialization carries more than one. See [Maximum number of signatures](../../the-components/signed-tokens-jws/jws-loading.md#maximum-number-of-signatures).

### Configuration helper

A loader can also be created using the [`ConfigurationHelper`](../configuration-helper.md).

```php
<?php
use Jose\Bundle\JoseFramework\Helper\ConfigurationHelper;

...
ConfigurationHelper::addJWSLoader($container, 'jws_loader1', ['jws_compact'], ['HS256'], ['alg'], true);
```
