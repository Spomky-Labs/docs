# Register additional authenticators

In some circumstances, you may need to register a new authenticator for a user e.g. when adding a new authenticator or when an administrator acts as another user to replace a lost device.

It is possible to perform this ceremony programmatically.

!!! success

    You can attach several authenticators to a user account. It is recommended in case of lost devices or if the user gets access on your application using multiple platforms (smartphone, laptop…).

With a Symfony application, write two controllers: one that builds the options with the [Options Helpers](../options-helpers.md), and one that verifies the response with the [Verification Helpers](../verification-helpers.md).

To add a new authenticator to a user, the options helper needs to know to whom it should be added. This can be:

* The current user itself e.g. from its own account
* An administrator acting for another user from a dashboard

For that purpose, a User Entity Guesser service should be created. This service shall implement the interface `Webauthn\Bundle\Security\Guesser\UserEntityGuesser` and its unique method `findUserEntity`.

You can directly use the `Webauthn\Bundle\Security\Guesser\CurrentUserEntityGuesser` as a Symfony service. It is designed to identify the user that is currently logged in.

In the following example the user is guessed using a parameter of the route. This can be used when an administrator is adding an authenticator to another user account.

```php title="src/Guesser/FromRouteParameterGuesser.php" linenums="1"
<?php

declare(strict_types=1);

namespace App\Guesser;

use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Webauthn\Bundle\Repository\PublicKeyCredentialUserEntityRepositoryInterface;
use Webauthn\Bundle\Security\Guesser\UserEntityGuesser;
use Webauthn\PublicKeyCredentialUserEntity;

final readonly class FromRouteParameterGuesser implements UserEntityGuesser
{
    public function __construct(
        private PublicKeyCredentialUserEntityRepositoryInterface $userEntityRepository
    ) {
    }

    public function findUserEntity(Request $request): PublicKeyCredentialUserEntity
    {
        return $this->userEntityRepository->findOneByUserHandle($request->attributes->getString('user_id'))
            ?? throw new NotFoundHttpException('User entity not found.');
    }
}
```

!!! danger

    Such a guesser lets the caller choose the account. Only use it on a route reserved to the administrators, such as `/admin/security/user/{user_id}/devices/add/options`.

## Options controller

```php title="src/Controller/AddDeviceOptionsController.php" linenums="1"
<?php

declare(strict_types=1);

namespace App\Controller;

use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Routing\Attribute\Route;
use Webauthn\Bundle\Security\Guesser\CurrentUserEntityGuesser;
use Webauthn\Bundle\Service\WebauthnOptionsResponse;

#[AsController]
#[Route('/profile/security/devices/add/options', name: 'app_add_device_options', methods: ['POST'])]
final readonly class AddDeviceOptionsController
{
    public function __construct(
        private WebauthnOptionsResponse $options,
        private CurrentUserEntityGuesser $guesser,
    ) {
    }

    public function __invoke(Request $request): JsonResponse
    {
        return $this->options
            ->forCreation('example.com', $this->guesser)
            ->withScope('add_device')
            ->build($request);
    }
}
```

The authenticators the user already has are listed in the options, so that the same one is not registered twice.

!!! danger

    Do not call `withHideExistingCredentials()` when adding authenticators from a secured area. Call it when this action is performed by anonymous users.

## Result controller

The verifier checks the response and saves the credential record in your repository, which must implement `CanSaveCredentialRecord`:

```php title="src/Controller/AddDeviceController.php" linenums="1"
<?php

declare(strict_types=1);

namespace App\Controller;

use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Routing\Attribute\Route;
use Webauthn\Bundle\Security\Authentication\Exception\WebauthnAuthenticationFailureException;
use Webauthn\Bundle\Service\WebauthnResponseVerifier;

#[AsController]
#[Route('/profile/security/devices/add', name: 'app_add_device', methods: ['POST'])]
final readonly class AddDeviceController
{
    public function __construct(
        private WebauthnResponseVerifier $verifier,
    ) {
    }

    public function __invoke(Request $request): JsonResponse
    {
        try {
            $this->verifier
                ->forAttestation('example.com')
                ->withScope('add_device')
                ->verify($request);
        } catch (WebauthnAuthenticationFailureException) {
            return new JsonResponse(['error' => 'The authenticator was not registered.'], 400);
        }

        return new JsonResponse(['status' => 'ok'], 201);
    }
}
```

The credential record belongs to the user entity the options were built for, not to the user of the second request. For the administrators, write the same two controllers with the guesser above, on routes and with a scope of their own.

## Security

As the user shall be authenticated to register a new authenticator, protect these routes in the `security.yaml` file.

```yaml title="config/packages/security.yaml" linenums="1"
security:
    access_control:
        - { path: ^/profile,  roles: IS_AUTHENTICATED_FULLY } # We protect all the /profile path
        - { path: ^/admin,  roles: ROLE_ADMIN }
```

!!! danger

    `RequestBodyUserEntityGuesser`, which builds the user entity from the body of the request, is meant for the creation of an account and never returns the entity of an existing one ([GHSA-3chw-82qh-p72w](https://github.com/web-auth/webauthn-framework/security/advisories/GHSA-3chw-82qh-p72w)). Do not use it here: the credential would be stored under a new user handle. Identify the account with `CurrentUserEntityGuesser`, or with a guesser of your own bound to a route behind an access control, as in the examples above. A guesser of your own must never return an existing account named by an unauthenticated request.

!!! danger

    `CurrentUserEntityGuesser` refuses a signed-in user that is not the account passkeys sign in to ([GHSA-xj53-6vp8-fg9v](https://github.com/web-auth/webauthn-framework/security/advisories/GHSA-xj53-6vp8-fg9v)). It finds the user entity from the identifier of the signed-in user, and an identifier is unique within one user provider only. The guesser therefore loads the name of the entity with the user provider of the firewall that handles the request, and answers "Unable to find the user entity" when the account it loads is not the signed-in user: an account of an unrelated class, or with other roles or another password.

    If one person exists in two providers, implement `EquatableInterface` on the signed-in user class so that it recognises its counterpart, or use a guesser of your own.

    The guesser does not ask the user providers of the other firewalls. Usernames must form [a single namespace for the whole application](../firewall.md#user-registration). If the same username can belong to different people in two user providers, restrict these routes to the users of the provider passkeys sign in with, or use a guesser of your own that checks the class of the signed-in user.

!!! info

    The [scope](../verification-helpers.md#scopes) binds the options to this pair of endpoints. The result endpoint refuses the options issued by another endpoint, so a challenge obtained where the requirements are weaker cannot be redeemed here ([GHSA-g9ff-w9h6-7ff3](https://github.com/web-auth/webauthn-framework/security/advisories/GHSA-g9ff-w9h6-7ff3)).

## Calling the endpoints

With Symfony UX, use the [registration controller](../../symfony-ux/additional-authenticators.md) of the Stimulus package. Without it, the [@simplewebauthn/browser](https://simplewebauthn.dev/docs/packages/browser/) library does the same in a few lines:

```javascript linenums="1"
import { startRegistration } from '@simplewebauthn/browser';

const headers = { 'Content-Type': 'application/json' };

// No "username" or "displayName" parameters are needed
// as the user entity is guessed by the dedicated service
const optionsResponse = await fetch('/profile/security/devices/add/options', { method: 'POST', headers, body: '{}' });
const credential = await startRegistration({ optionsJSON: await optionsResponse.json() });

const response = await fetch('/profile/security/devices/add', {
    method: 'POST',
    headers,
    body: JSON.stringify(credential),
});
console.log(response.ok ? 'Registration success' : 'Registration failure');
```

## Customizing the responses

The controllers are yours: return what your application needs. `verify()` returns the credential record, the deserialized credential and the user entity, and throws an exception when the response is refused. See [Verification Helpers](../verification-helpers.md#failure-handling).
