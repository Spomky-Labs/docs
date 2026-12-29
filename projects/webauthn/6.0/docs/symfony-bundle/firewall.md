---
description: How to register and authenticate my users?
---

# Firewall

## Security bundle

To authenticate or register your users with Symfony, the best and easiest way is to use the Security Bundle. First, install that bundle and follow the instructions given by [the official documentation](https://symfony.com/doc/current/security.html).

At the end of the installation and configuration, you should have a `config/packages/security.yaml` file that looks like the following:

```yaml title="config/packages/security.yaml" linenums="1"
security:
    providers:
        default:
            id: App\Security\UserProvider
    firewalls:
        main:
            logout:
                path: 'logout'
            ...
```

## Controller

If you are familiar with the Username/Password authentication with Symfony, it is not very different with WebAuthn.  You first need a controller to display the login form

```php
namespace App\Controller;

use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Authentication\AuthenticationUtils;

class LoginController extends AbstractController
{
    #[Route('/login', name: 'app_login')]
    public function index(AuthenticationUtils $authenticationUtils): Response
      {
         // get the login error if there is one
         $error = $authenticationUtils->getLastAuthenticationError();

         // last username entered by the user
         $lastUsername = $authenticationUtils->getLastUsername();

        return $this->render('login/index.html.twig', [
             'last_username' => $lastUsername,
             'error'         => $error,
          ]);
    }
}
```

## Template

Below is an example of a login form using the [Stimulus Controller](../symfony-ux/user-authentication.md). Also, please note that:

* The username field is not required
* The username field should have the attribute `autocomplete="username webauthn"`&#x20;

```twig
{% extends 'base.html.twig' %}

{% block body %}
    {% if error %}
        <div>{{ error.messageKey|trans(error.messageData, 'security') }}</div>
    {% endif %}

    <form
        action="{{ path('app_login') }}"
        method="post"
        {{ stimulus_controller('@web-auth/webauthn-stimulus/authentication', {
            optionsUrl: path('app_login_options'),
            submitViaForm: true,
            conditionalUi: true
        }) }}
        {{ stimulus_action('@web-auth/webauthn-stimulus/authentication', 'authenticate', 'submit') }}
    >
        <label for="username">Username:</label>
        <input
            type="text"
            id="username"
            name="username"
            value="{{ last_username }}"
            placeholder="Type your username here"
            autocomplete="username webauthn"
            {{ stimulus_target('@web-auth/webauthn-stimulus/authentication', 'username') }}
        >
        <input
            type="hidden"
            name="_assertion"
            {{ stimulus_target('@web-auth/webauthn-stimulus/authentication', 'result') }}
        >
        <button id="login" name="login" type="submit">login</button>
    </form>
{% endblock %}
```

With `submitViaForm`, the controller writes the response of the authenticator into the `result` target, then submits the form to the login page, where the authenticator below reads it.

## Options endpoint

The form fetches the options from an endpoint of your application, built with the [Options Helpers](options-helpers.md):

```php title="src/Controller/LoginOptionsController.php" linenums="1"
<?php

declare(strict_types=1);

namespace App\Controller;

use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Routing\Attribute\Route;
use Webauthn\Bundle\Repository\PublicKeyCredentialUserEntityRepositoryInterface;
use Webauthn\Bundle\Service\WebauthnOptionsResponse;

#[AsController]
#[Route('/login/webauthn/options', name: 'app_login_options', methods: ['POST'])]
final readonly class LoginOptionsController
{
    public function __construct(
        private WebauthnOptionsResponse $options,
        private PublicKeyCredentialUserEntityRepositoryInterface $userEntityRepository,
    ) {
    }

    public function __invoke(Request $request): JsonResponse
    {
        $builder = $this->options->forRequest('example.com');
        $username = $request->getPayload()->getString('username');
        $user = $username === '' ? null : $this->userEntityRepository->findOneByUsername($username);
        if ($user !== null) {
            $builder = $builder->withUser($user);
        }

        return $builder->build($request);
    }
}
```

An unknown username gets [fake credentials](advanced-behaviors/fake-credentials.md), so the answer does not reveal whether the account exists.

## Login authenticator

Next, we need a Symfony Authenticator to handle login form submissions. With WebAuthn, we use a dedicated Passport that shall contain a specific Badge.

The WebAuthn Badge will receive the current host (i.e. the current domain) and the result from the FIDO2 Authenticator.

The WebAuthn Passport can receive any other badge you need e.g. the CSRF Token Badge or a custom badge required for your authentication flow.

```php
<?php

declare(strict_types=1);

namespace App\Security;

use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Http\Authenticator\Passport\Passport;
use Webauthn\Bundle\Security\Authentication\WebauthnAuthenticator;
use Webauthn\Bundle\Security\Authentication\WebauthnBadge;
use Webauthn\Bundle\Security\Authentication\WebauthnPassport;

final class LoginAuthenticator extends WebauthnAuthenticator 
{
    public function __construct(
        private readonly UrlGeneratorInterface $urlGenerator,
    ) {
    }

    public function authenticate(Request $request): Passport
    {
        return new WebauthnPassport( // Dedicated passport
            new WebauthnBadge( // Dedicated badge
                $request->getHost(),
                $request->request->getString('_assertion') // From the login form above
            ),
            [] // Add other badges here
        );
    }

    public function onAuthenticationSuccess(Request $request, TokenInterface $token, string $firewallName): ?Response
    {
        return new JsonResponse([
            'success' => true,
        ]);
    }

    protected function getLoginUrl(Request $request): string
    {
        return $this->urlGenerator->generate('app_login'); //Redirect to the login controller
    }
}
```

## Security configuration

To enable the user authentication, you just have to declare the Symfony Authenticator in the appropriate firewall (here `main`).

```yaml title="config/packages/security.yaml" linenums="1"
security:
    providers:
        default:
            id: App\Security\UserProvider
    firewalls:
        main:
            custom_authenticator: 'App\Security\LoginAuthenticator'
            logout:
                path: '/logout'
    access_control:
        - { path: ^/login,  roles: PUBLIC_ACCESS, requires_channel: 'https'}
        - { path: ^/logout,  roles: PUBLIC_ACCESS}
```

The user is loaded from the user provider of the firewall ([GHSA-4485-9q39-m27g](https://github.com/web-auth/webauthn-framework/security/advisories/GHSA-4485-9q39-m27g)), by the name of the user entity. To load it another way, give your own user loader to the badge as third argument.

A firewall with `login_throttling` also counts the `WebauthnPassport` attempts, per host and IP address.

!!! warning

    The listener that verifies the passport applies the default rules: an HTTPS origin on the host of the request, when this host is the Relying Party ID or one of its subdomains, and no [ceremony origin pinning](advanced-behaviors/cross-origin-authentication.md#ceremony-origin-pinning). Configure [`framework.trusted_hosts`](advanced-behaviors/cross-origin-authentication.md#default-behavior) when you list no origins. To accept other origins on the firewall, see [Origins of the firewall](advanced-behaviors/cross-origin-authentication.md#origins-of-the-firewall).

### Scope of the options

The options are stored with a [scope](verification-helpers.md#scopes), `helpers` unless `withScope()` names another one. By default, the badge accepts the options of every scope. When your application has several options endpoints with different requirements, give the login endpoint a scope of its own, and the same one to the badge as sixth argument:

```php
// Options endpoint
return $builder
    ->withScope('login')
    ->build($request);

// Authenticator
new WebauthnBadge(
    $request->getHost(),
    $request->request->getString('_assertion'),
    null,  // User loader: the user provider of the firewall
    null,  // Attributes given to the user loader
    false, // Do not allow the registration
    'login' // Scope of the options
)
```

The options issued under another scope are then refused. Options stored without a scope, by code of your own, are accepted. An empty scope throws a `LogicException`.

## User registration

A visitor can create an account with a passkey and be signed in at once. The user entity repository must implement `CanGenerateUserEntity` and `CanRegisterUserEntity` (see [User entity repository](user-entity-repository.md#registration-capability)), and the credential record repository `CanSaveCredentialRecord`.

The options endpoint generates the new user entity from the JSON body, with the `RequestBodyUserEntityGuesser`:

```php title="src/Controller/RegistrationOptionsController.php" linenums="1"
<?php

declare(strict_types=1);

namespace App\Controller;

use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Routing\Attribute\Route;
use Webauthn\Bundle\Security\Guesser\RequestBodyUserEntityGuesser;
use Webauthn\Bundle\Service\WebauthnOptionsResponse;

#[AsController]
#[Route('/register/webauthn/options', name: 'app_register_options', methods: ['POST'])]
final readonly class RegistrationOptionsController
{
    public function __construct(
        private WebauthnOptionsResponse $options,
        private RequestBodyUserEntityGuesser $guesser,
    ) {
    }

    public function __invoke(Request $request): JsonResponse
    {
        return $this->options
            ->forCreation('example.com', $this->guesser)
            ->withHideExistingCredentials()
            ->build($request);
    }
}
```

The authenticator of the registration page allows the registration with the fifth argument of the badge:

```php title="src/Security/RegistrationAuthenticator.php" linenums="1"
<?php

declare(strict_types=1);

namespace App\Security;

use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Http\Authenticator\Passport\Passport;
use Webauthn\Bundle\Security\Authentication\WebauthnAuthenticator;
use Webauthn\Bundle\Security\Authentication\WebauthnBadge;
use Webauthn\Bundle\Security\Authentication\WebauthnPassport;

final class RegistrationAuthenticator extends WebauthnAuthenticator
{
    public function __construct(
        private readonly UrlGeneratorInterface $urlGenerator,
    ) {
    }

    public function authenticate(Request $request): Passport
    {
        return new WebauthnPassport(
            new WebauthnBadge(
                $request->getHost(),
                $request->request->getString('_attestation'),
                null, // User loader: the user provider of the firewall
                null, // Attributes given to the user loader
                true  // Allow the registration
            )
        );
    }

    public function onAuthenticationSuccess(Request $request, TokenInterface $token, string $firewallName): ?Response
    {
        return new RedirectResponse($this->urlGenerator->generate('app_home'));
    }

    protected function getLoginUrl(Request $request): string
    {
        return $this->urlGenerator->generate('app_register');
    }
}
```

Declare it next to the first one. With two authenticators, Symfony needs to know which one starts the authentication:

```yaml title="config/packages/security.yaml" linenums="1"
security:
    firewalls:
        main:
            custom_authenticators:
                - 'App\Security\LoginAuthenticator'
                - 'App\Security\RegistrationAuthenticator'
            entry_point: 'App\Security\LoginAuthenticator'
```

The registration form is described in [User registration](../symfony-ux/user-registration.md).

When the response is valid, the listener saves the user entity with `saveUserEntity()` and the credential with `saveCredentialRecord()`, then asks the user provider of the firewall for the new user. `saveUserEntity()` must therefore create the account that the provider loads.

!!! danger

    A registration through a `WebauthnPassport` is refused with "The username already exists" when the user entity repository knows the requested username, or when the user provider of the firewall (or the user loader of the badge) already returns a user for it ([GHSA-27jj-799j-9253](https://github.com/web-auth/webauthn-framework/security/advisories/GHSA-27jj-799j-9253)). Otherwise the visitor would be signed in as the existing account, for instance when the provider knows an account the repository does not know (a chain provider with in-memory, LDAP or legacy accounts first), or compares usernames more loosely than the repository (letter case).

    To give its first passkey to an existing account, authenticate its owner first and [register the authenticator](advanced-behaviors/register-authenticators.md) from the account. A user provider must throw `UserNotFoundException` for a username that has no account yet.

!!! danger

    **One user entity repository for every firewall.** The user entity repository and the credential repository are shared by all the firewalls that sign users in with passkeys, while each firewall loads the user of a session from its own user provider, by the name of the user entity. The usernames of your user entity repository are therefore a single namespace for the whole application: a user entity named `alice` signs in as the `alice` account of the provider of whichever of these firewalls receives the assertion.

    This applies to every firewall that accepts passkeys and to every firewall whose users can [register authenticators](advanced-behaviors/register-authenticators.md). If two of them use different user providers, make sure that `findOneByUsername()` knows every account of every one of these providers, with the same comparison (letter case included), and that no username can exist in two of them for different people. Do not accept passkeys on a firewall whose accounts are unknown to the user entity repository.

## Authentication attributes

The security token returned by the firewall sets some attributes depending on the assertion and the capabilities of the authenticator. The attributes are:

* `IS_USER_PRESENT`: the user was present during the authentication ceremony. This attribute is usually set to `true` by authenticators,
* `IS_USER_VERIFIED`: the user was verified by the authenticator. Verification may be performed by several means including biometrics ones (fingerprint, iris, facial recognition…).

You can then set constraints to the access controls. In the example below, the /admin path can be reached by users with the role `ROLE_ADMIN` and that **have been verified** during the ceremony.

```yaml title="config/packages/security.yaml" linenums="1"
security:
    access_control:
        - { path: ^/admin,  roles: [ROLE_ADMIN, IS_USER_VERIFIED]}
```
