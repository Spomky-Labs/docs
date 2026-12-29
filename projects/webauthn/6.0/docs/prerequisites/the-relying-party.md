---
description: aka the application you are interacting with
---

# The relying party

The Relying Party (or `rp`) corresponds to the application that will ask for the user to interact with the authenticator.

The library provides a simple class to handle the rp information: `Webauthn\PublicKeyCredentialRpEntity`.

```php linenums="1"
<?php

use Webauthn\PublicKeyCredentialRpEntity;

$rpEntity = PublicKeyCredentialRpEntity::create('acme.com');
```

This `$rpEntity` object will be useful for the next steps.

## Relying party ID

The only argument is the ID of the relying party, that corresponds to the domain applicable for that `rp`. By default, the relying party ID is `null` i.e. the current domain will be used.

It may be useful to specify the `rp` ID, especially if your application has several sub-domains. An empty string is refused: pass `null`, or nothing, when you do not want to set it.

!!! info

    Even if it is optional, we highly recommend setting the application ID

The `rp` ID shall be the domain of the application without the scheme, userinfo, port, path, user…. IP addresses are not allowed either.

!!! success

    Allowed: `www.sub.domain.com`, `sub.domain.com`, `domain.com`

!!! warning

    Not allowed:

    * `www.sub.domain.com:1337`, `https://domain.com:443`, `sub.domain.com/index`, `https://user:password@www.domain.com`.
    * `12.65.76.43` or `[2001:db8:85a3:8d3:1319:8a2e:370:7348]`

!!! info

    The domain `localhost` can be used if the browser considers the context is safe (especially the IP address corresponds to a local address)

### How to determine the relying party ID?

The Relying Party ID should be determined depending on the common URLs for your web application.

If you have a web application that can be reached at [https://m.my-app.com](https://m.my-app.com) (for mobiles) and [https://my-app.com](https://my-app.com) or [https://www.my-app.com](https://www.my-app.com) (for other devices), your Relying Party ID should be `my-app.com`.

If the domain is shared between sub-projects, the rp ID should be limited to that sub-project.

For example, a web site is located at `https://(www.)site1.host.com` and another at `https://(www.)site2.host.com`, then the Relying Party IDs should be `site1.host.com` and `site2.host.com` respectively. If you set `host.com`, there is a risk that users from `site1.host.com` can log in at `site2.host.com`.

!!! info

    Discussion is ongoing for associating authenticators to multiple RP IDs such as `my-company.com`, `meine-firma.de` and `ma-compagnie.fr`

## Relying party name

The relying party has no name of its own. The W3C IDL still requires a `name` member in the serialized options, so the serializer fills it with the Relying Party ID. The entity created above reaches the browser as:

```json linenums="1"
{"id": "acme.com", "name": "acme.com"}
```

An entity without an ID serializes to nothing.
