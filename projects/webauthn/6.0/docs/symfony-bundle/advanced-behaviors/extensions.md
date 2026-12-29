# Extensions

## Extension output checker

An Extension Output Checker will check the extension output.

It must implement the interface `Webauthn\AuthenticationExtensions\ExtensionOutputChecker` and throw an exception of type `Webauthn\AuthenticationExtensions\ExtensionOutputError` in case of error.

!!! info

    Devices may ignore the extension inputs. The extension outputs are therefore not guaranteed.

In the example below, we ask for the User Verification Method and we expect to receive it in the extension output.

```php linenums="1"
<?php

declare(strict_types=1);

namespace Acme\Extension;

use Webauthn\AuthenticationExtensions\AuthenticationExtensions;
use Webauthn\AuthenticationExtensions\ExtensionOutputChecker;
use Webauthn\AuthenticationExtensions\ExtensionOutputError;

final class UvmExtensionOutputChecker implements ExtensionOutputChecker
{
    public function check(AuthenticationExtensions $inputs, AuthenticationExtensions $outputs): void
    {
        if (!$inputs->has('uvm') || $inputs->get('uvm')->value !== true) {
            return;
        }

        if (!$outputs->has('uvm')) {
            //You may simply return but here we consider it is a mandatory extension output.
            throw new ExtensionOutputError(
                $inputs->get('uvm'),
                'The User Verification Method is missing'
            );
        }

        $uvm = $outputs->get('uvm')->value;
        //... Proceed with the output
    }
}
```

With the [options helpers](../options-helpers.md), pass the extensions to `withExtensions()`. The list replaces the extensions of the options.

```php linenums="1"
use Webauthn\AuthenticationExtensions\AuthenticationExtension;

return $this->options
    ->forRequest('example.com')
    ->withExtensions([AuthenticationExtension::create('uvm', true)])
    ->build($request);
```

The [verification helpers](../verification-helpers.md) and the authenticator of the [firewall](../firewall.md) call the checkers of your application: the bundle collects every service that implements `ExtensionOutputChecker`.
