# Key set management (JWKSet)

## Key sets as services

All these methods have the following common option:

* `is_public`: set the service public or private.

The key set configuration will look like as follow:

```yaml
jose: # Configuration of the JWT Framework
    key_sets: # Configuration of the keys
        keyset_name: # Unique key name
            method_name: # Name of the method
                ...
                is_public: true
```

The key set will be available as a container service with the ID `jose.key_set.keyset_name` where `keyset_name` is the unique name of your key set. Each key set service will be an instance of the `Jose\Component\Core\JWKSet` class.

As any other configuration values, you can use environment variables.

### From a JWKSet object

This method will directly get a JWKSet object.

```yaml
jose:
    key_sets:
        key_name:
            jwkset: # Method
                value: '{"keys":[{"kty":"oct","k":"dzI6nbW4OcNF-AtfxGAmuyz7IpHRudBI0WgGjZWgaRJt6prBn3DARXgUR8NVwKhfL43QBIU2Un3AvCGCHRgY4TbEqhOi8-i98xxmCggNjde4oaW6wkJ2NgM3Ss9SOX9zS3lcVzdCMdum-RwVJ301kbin4UtGztuzJBeg5oVN00MGxjC2xWwyI0tgXVs-zJs5WlafCuGfX1HrVkIf5bvpE0MQCSjdJpSeVao6-RSTYDajZf7T88a2eVjeW31mMAg-jzAWfUrii61T_bYPJFOXW8kkRWoa1InLRdG6bKB9wQs9-VdXZP60Q4Yuj_WZ-lO7qV9AEFrUkkjpaDgZT86w2g"},{"kty":"oct","k":"bwIAv5Nn-fo8p4LCEvM4IR9eLXgzJRs8jXCLb3xR0tDJGiZ46KheO4ip6htFKyN2aqJqlNi9-7hB6I1aLLy1IRT9-vcBoCSGu977cNAUuRLkRp7vo8s6MsxhB8WvQBDRZghV7jIYaune-3vbE7iDU2AESr8BUtorckLoO9uW__fIabaa3hJMMQIHCzYQbJKZvlCRCKWMk2H_zuS4JeDFTvyZH1skJYF_TET1DrCZHMPicw-Yk3_m2P-ilC-yidPPoVzeU8Jj3tQ6gtX3975qiQW7pt2qbgjKAuq2wsz_9hxLBtMB5rQPafFoxop7O4BklvZ9-ECcK6dfI2CAx9_tjQ"}]}'
```

### Distant key sets

You can load key sets shared by a distant service, such as the identity provider of your users. You must install and enable the [Symfony Http Client](https://symfony.com/doc/current/http_client.html).

When done, you have to create a client and enable the JKU Factory service by indicating the request factory service to use:

```yaml
jose:
    jku_factory:
        enabled: true
        client: 'http_client' # The Symfony Http Client
```

**Important recommendations:**

* It is **highly recommended** to use a caching layer for your HTTP client and thus avoid unnecessary calls to the key set endpoint (e.g. Symfony's `CachingHttpClient`).
* The **connection must be secured** and certificate verification should not be disabled.
* When the endpoint picks the key set from a request header (see the `headers` option below), the caching layer must tell those requests apart: Symfony's `CachingHttpClient` separates the responses of one URL by the request headers that their `Vary` header names, so the endpoint must list that header in `Vary`.

!!! info

    The key set factories cache nothing themselves: the cache is the one of the HTTP client. The `enabledCache()` method of 4.x, which stored the key sets in a cache pool, is removed in 5.0. See the [migration guide](../../migration/from-v4.4-to-v5.0.md#key-management).

#### From a JKU (JWK URL)

The following example will allow you to load a key set from a distant URI. The key set must be a JWKSet object.

```yaml
jose:
    key_sets:
        key_name:
            jku: # Method
                url: 'https://auth.example.com/keys'
```

The `jku` and `x5u` methods accept a `headers` option: the headers added to the request, for instance `headers: { X-Api-Key: '%env(KEY_SET_API_KEY)%' }`.

#### From a X5U (X509 certificates URL)

The following example will allow you to load a key set from a distant URI. The key set must be a list of X509 certificates.

```yaml
jose:
    key_sets:
        key_name:
            x5u: # Method
                url: 'https://auth.example.com/certs'
```

Each entry of the document is a certificate, PEM encoded or as the base64 body of its PEM form. An entry that starts with `file://` is never read as the path of a local file: it fails to load like any other invalid certificate.

#### Redirects

The `follow_redirects` option sets how the key set factories handle a redirect of the key set URL. It applies to the `jku` and the `x5u` methods.

```yaml
jose:
    jku_factory:
        enabled: true
        client: 'http_client'
        follow_redirects: false
```

* `false`, the default: redirects are refused. The request a redirect points to is never sent, and the loading of the key set fails with `Unable to get the key set: redirects are refused.`
* `true`: redirects are followed by the HTTP client.

Keep the default, and write in the configuration the URL the redirect leads to. See [Redirects](../../the-components/key-jwk-and-key-set-jwkset/key-set-management.md#redirects) for the behaviour of the factories.

#### Large key sets

A key set of more than 4,096 JSON values is refused with a `JsonBoundExceededException`, the bound the serializers apply to a token. The `allow_large_key_sets` option, `false` by default, loads such a key set. It applies to the `jku` and the `x5u` methods.

```yaml
jose:
    jku_factory:
        enabled: true
        client: 'http_client'
        allow_large_key_sets: true
```

Set it only for an endpoint you trust to publish that many keys.

## Shared key sets

It can be interesting to share your key sets through an Url. This can easily achieved by adding a dedicated controller. This controller is automatically created by the bundle.

You can enable these routes by adding the following configuration to your routing file.

```yaml
# config/routes.yaml
jwkset_endpoints:
    resource: "@JoseFrameworkBundle/Resources/config/routing/jwkset_controller.php"
```

Then you can share your key set.

```yaml
jose:
    key_sets:
        public_keyset: # The key set we want to share
            jwkset:
                value: '{"keys":[{"kty":"OKP","crv":"X25519","x":"ovuZiVcMXBN4r0VgCvJy_ChAsBv4YPJGC5w56PzndXY"},{"kty":"OKP","crv":"X25519","x":"4qyOJ4T9RkdciIn6LDxb2LdM1Ov-dtBSuj0jh6nCuyc"}]}'
    jwk_uris:
        shared_keyset:
            id: 'jose.key_set.public_keyset' # The key set service to share
            path: '/certs' # Path of the key set. Final path is hostname/route_prefix/path: https://www.foo.com/keys/certs
```

Now when you go to the URL `http://128.0.0.1:8000/certs`, you will get your key set.

## Custom tags

You can add custom tags and attributes to the services you create.

```yaml
jose:
    key_sets:
        key_name:
            jku: # Method
                url: 'https://auth.example.com/keys'
                tags:
                    tag_name1: ~
                    tag_name2: {attribute1: 'foo'}
```
