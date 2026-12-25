---
description: How to use Symfony events
---

# Events

With the Symfony Bundle, you will be able to listen or subscribe to events.

The services the bundle creates, from the configuration or with its factory services, dispatch an event object after each operation. The events are in the `Jose\Bundle\JoseFramework\Event` namespace, and each one is dispatched under its class name:

* **JWS:**
  * `JWSBuiltSuccessEvent`, `JWSBuiltFailureEvent`
  * `JWSVerificationSuccessEvent`, `JWSVerificationFailureEvent`
  * `JWSLoadingSuccessEvent`, `JWSLoadingFailureEvent`
* **JWE:**
  * `JWEBuiltSuccessEvent`, `JWEBuiltFailureEvent`
  * `JWEDecryptionSuccessEvent`, `JWEDecryptionFailureEvent`
  * `JWELoadingSuccessEvent`, `JWELoadingFailureEvent`
* **Nested Tokens:**
  * `NestedTokenIssuedEvent`
  * `NestedTokenLoadingSuccessEvent`, `NestedTokenLoadingFailureEvent`
* **Checked Header:**
  * `HeaderCheckedSuccessEvent`, `HeaderCheckedFailureEvent`
* **Checked Claim:**
  * `ClaimCheckedSuccessEvent`, `ClaimCheckedFailureEvent`

!!! info

    The services that dispatch these events are the `EventDispatching*` classes of the `Jose\Bundle\JoseFramework\Services` namespace: `EventDispatchingJWSBuilder`, `EventDispatchingJWSVerifier`, `EventDispatchingJWSLoader`, `EventDispatchingJWEBuilder`, `EventDispatchingJWEDecrypter`, `EventDispatchingJWELoader`, `EventDispatchingNestedTokenBuilder`, `EventDispatchingNestedTokenLoader`, `EventDispatchingClaimCheckerManager` and `EventDispatchingHeaderCheckerManager`. Each one is a **decorator**: it implements the interface of the library and wraps the service of the library. A loader of the bundle holds a decorated verifier or decrypter and a decorated header checker manager, so loading a token dispatches their events too.

    The decorators forward the callable that the loaders pass to observe the keys discarded along the way, so the reason of a failure is kept.

    The same decorators are available for the services you build yourself: wrap a service of the library and give it an event dispatcher.

`JWSBuiltFailureEvent` and `JWEBuiltFailureEvent` describe what was given to the builder: the payload, then each signature or each recipient, and for a JWE the shared headers and the AAD.

* A signature holds `signature_algorithm`, the algorithm that its `alg` header parameter names in the algorithm manager of the builder, then `signature_key`, `protected_header` and `header`.
* A recipient holds `key` and `header`, then `key_encryption_algorithm` when the `alg` parameter of its complete header names a key encryption algorithm of the builder. The complete header is the shared protected header, then the header of the recipient, then the shared unprotected header, as they are when the build fails.

## Example:

```php title="App\EventSubscriber\JwsSubscriber.php"
<?php

declare(strict_types=1);

namespace App\EventSubscriber;

use Jose\Bundle\JoseFramework\Event\JWSBuiltFailureEvent;
use Jose\Bundle\JoseFramework\Event\JWSBuiltSuccessEvent;
use Jose\Bundle\JoseFramework\Event\JWSVerificationFailureEvent;
use Jose\Bundle\JoseFramework\Event\JWSVerificationSuccessEvent;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;

final class JwsSubscriber implements EventSubscriberInterface
{
    public static function getSubscribedEvents(): array
    {
        return [
            JWSVerificationSuccessEvent::class => ['onJwsVerificationSuccess'],
            JWSVerificationFailureEvent::class => ['onJwsVerificationFailure'],
            JWSBuiltSuccessEvent::class => ['onJwsBuiltSuccess'],
            JWSBuiltFailureEvent::class => ['onJwsBuiltFailure'],
        ];
    }

    public function onJwsVerificationSuccess(JWSVerificationSuccessEvent $event): void
    {
        // Do something here
    }

    public function onJwsVerificationFailure(JWSVerificationFailureEvent $event): void
    {
        // Do something here
    }

    public function onJwsBuiltSuccess(JWSBuiltSuccessEvent $event): void
    {
        // Do something here
    }

    public function onJwsBuiltFailure(JWSBuiltFailureEvent $event): void
    {
        // Do something here
    }
}
```
