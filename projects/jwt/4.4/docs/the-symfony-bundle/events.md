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

    In 4.4, the services that dispatch these events are the classes of the `Jose\Bundle\JoseFramework\Services` namespace that extend the services of the library, such as `Jose\Bundle\JoseFramework\Services\JWSBuilder`. They are deprecated since 4.3, as the classes they extend are final in 5.0. The bundle also ships the decorators that replace them in 5.0, the `EventDispatching*` classes of the same namespace: they implement the interface of the library and wrap its service. The service ids and the events you listen to do not change.

    The event dispatching verifier and decrypter forward the callable the loaders pass to observe the keys discarded along the way, so the reason of a failure is kept when the bundle services are used.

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
