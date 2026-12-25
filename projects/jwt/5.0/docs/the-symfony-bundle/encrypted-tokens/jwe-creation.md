# JWE creation

## JWE builder factory service

A `JWEBuilderFactory` is available as a service in your application container:

```php
<?php
use Jose\Bundle\JoseFramework\Services\JWEBuilderFactory;

$jweBuilderFactory = $container->get(JWEBuilderFactory::class);
```

With this factory, you will be able to create the JWEBuilder you need:

```php
$jweBuilder = $jweBuilderFactory->create(['A256GCMKW', 'A256CBC-HS256']);
```

`create()` returns a `JWEBuilderInterface`, implemented by an `EventDispatchingJWEBuilder`. The list holds the key encryption and the content encryption algorithms together: the factory gives each kind to its own algorithm manager, and refuses an alias that names neither kind. You can now use the builder as explained in the [JWE creation](../../the-components/encrypted-tokens-jwe/jwe-creation.md) section.

## JWE builder as service

There is also another way to create a JWEBuilder object: using the bundle configuration.

```yaml
jose:
    jwe:
        builders:
            builder1:
                encryption_algorithms: ['A256GCMKW', 'A256CBC-HS256']
                is_public: true
```

With the previous configuration, the bundle will create a public JWE Builder service named `jose.jwe_builder.builder1` with selected encryption algorithms. It is autowired as `JWEBuilderInterface $builder1JweBuilder`.

```php
<?php
$jweBuilder = $container->get('jose.jwe_builder.builder1');
```

## Custom tags

You can add custom tags and attributes to the services you create.

```yaml
jose:
    jwe:
        builders:
            builder1:
                encryption_algorithms: ['A256GCMKW', 'A256CBC-HS256']
                tags:
                    tag_name1: ~
                    tag_name2: {attribute1: 'foo'}
```
