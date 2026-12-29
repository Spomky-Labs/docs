# Authenticator counter

The authenticators may have an internal counter. This feature is very helpful to detect cloned devices.

The default behavior is to reject the assertions. This might cause some troubles as it could reject the real device whilst the fake one can continue to be used. You may also want to log the error, warn administrators or lock the associated user account.

To do so, you have to create a custom Counter Checker and declare it in the configuration of the bundle. The checker must implement the interface `Webauthn\Counter\CounterChecker`.

```yaml title="config/packages/webauthn.yaml" linenums="1"
webauthn:
    counter_checker: App\Service\CustomCounterChecker
```

A [verification helper](../verification-helpers.md#assertion-only) can use another checker for one endpoint with `withCounterChecker()`.

The following example is fictitious and shows how to lock a user and throw an exception.

```php linenums="1"
<?php

declare(strict_types=1);

namespace App\Service;

use Webauthn\Counter\CounterChecker;
use Webauthn\CredentialRecord;

final class CustomCounterChecker implements CounterChecker
{
    public function __construct(private UserRepository $userRepository)
    {
    }

    public function check(CredentialRecord $credentialRecord, int $currentCounter): void
    {
        if ($currentCounter > $credentialRecord->counter) {
            return;
        }

        $userId = $credentialRecord->userHandle;
        $this->userRepository->lockUserWithId($userId);
        throw new CustomSecurityException('Invalid counter. User is now locked.');
    }
}
```
