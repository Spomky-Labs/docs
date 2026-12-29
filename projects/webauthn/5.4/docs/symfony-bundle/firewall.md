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
    {% if error is defined %}
        <div>{{ error.messageKey|trans(error.messageData, 'security') }}</div>
    {% endif %}

    <form
        action="{{ path('app_login') }}"
        method="post"
        {{ stimulus_controller('@web-auth/webauthn-stimulus',
             {
                 useBrowserAutofill: true,
                 requestOptionsUrl: path('webauthn.controller.request.request.login'),
                 requestResultField: 'input[name="_assertion"]',
             }
        ) }}
    >
        <label for="username">Username:</label>
        <input type="text" id="username" name="_username" value="{{ last_username }}" placeholder="Type your username here" autocomplete="username webauthn">
        <input type="hidden" id="assertion" name="_assertion">
        <button id="login" name="login" type="submit">login</button>
    </form>
{% endblock %}
```

## Login authenticator

Next, we need a Symfony Authenticator to handle login form submissions. With WebAuthn, we use a dedicated Passport that shall contain a specific Badge.

The WebAuthn Badge will receive the current host (i.e. the current domain) and the result from the FIDO2 Authenticator.

The WebAuthn Passport can receive any other badge you need e.g. the CSRF Token Badge or a custom badge required for your authentication flow.

```php
<?php

declare(strict_types=1);

namespace App\Security\Functional;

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
        return new WebauthnPassport( #Dedicated Passport
            new WebauthnBadge( # Dedicated badge
                $request->getHost(),
                $request->request->get('_assertion', '') // From the login form. See below
            ),
            [/** Add other badges here */]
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
            custom_authenticator: 'App\Security\WebauthnAuthenticator'
            logout:
                path: '/logout'
    access_control:
        - { path: ^/login,  roles: PUBLIC_ACCESS, requires_channel: 'https'}
        - { path: ^/logout,  roles: PUBLIC_ACCESS}
```

!!! danger

    **Changed in v5.3.13:** a custom authenticator built on `WebauthnPassport` loads the user from the user provider of its firewall, like the built-in `webauthn` authenticator. From v5.2.1 to v5.3.12, it loaded the user from the chain of all the user providers of the application. With two or more providers, a visitor who registered a username also known to a provider declared before the one of the firewall was signed in as that other account, with its roles ([GHSA-4485-9q39-m27g](https://github.com/web-auth/webauthn-framework/security/advisories/GHSA-4485-9q39-m27g)).

    If you cannot upgrade yet, give the badge the user loader of the provider of the firewall. Symfony registers each provider as the `security.user.provider.concrete.<name>` service:

    ```php
    use Symfony\Component\DependencyInjection\Attribute\Autowire;
    use Symfony\Component\Security\Core\User\UserProviderInterface;

    public function __construct(
        #[Autowire(service: 'security.user.provider.concrete.default')]
        private readonly UserProviderInterface $userProvider,
    ) {
    }

    public function authenticate(Request $request): Passport
    {
        return new WebauthnPassport(
            new WebauthnBadge(
                $request->getHost(),
                $request->request->getString('_assertion'),
                $this->userProvider->loadUserByIdentifier(...)
            )
        );
    }
    ```

    Since v5.3.13, a firewall with `login_throttling` also counts the `WebauthnPassport` attempts, per host and IP address.

Also, you need to define the credential options endpoint.

```yaml title="config/packages/webauthn.yaml" linenums="1"
webauthn:
    controllers:
        enabled: true
        request:
            login:
                options_path: '/login/webauthn/options'
```

!!! info

    **New in v5.4.0:** the `webauthn` authenticator of a firewall accepts the `provider` key that Symfony reads for every authenticator. The credentials of that firewall then sign in with the user provider it names, instead of the one of the firewall:

    ```yaml title="config/packages/security.yaml"
    security:
        firewalls:
            main:
                provider: staff
                webauthn:
                    provider: passkey_accounts
    ```

    Without it, the authenticator uses the user provider of its firewall, as before. The `user_provider` key of the same node, which was never read, is deprecated: see the [migration guide](../migration/from-v5.3-to-v5.4.md#user_provider-option-of-the-webauthn-firewall). The `webauthn` firewall itself is deprecated since v5.2.0 in favor of a custom authenticator built on `WebauthnPassport`, as shown above, and is removed in 6.0.0: see [The webauthn firewall is removed](../migration/from-v5.4-to-v6.0.md#the-webauthn-firewall-is-removed).

## User registration

TO BE WRITTEN

!!! danger

    **Changed in v5.3.18:** a registration through the firewall, or through a `WebauthnPassport` that allows registration, is refused with "The username already exists" when the user provider of the firewall (or the user loader of the badge) already returns a user for the requested username, even if the user entity repository reports it free ([GHSA-27jj-799j-9253](https://github.com/web-auth/webauthn-framework/security/advisories/GHSA-27jj-799j-9253)). From v4.2.0 to v5.3.17, only the user entity repository was asked, and the visitor was then signed in as the user that the provider returned for that username. When the provider knew an account the repository did not know (a chain provider with in-memory, LDAP or legacy accounts first), or compared usernames more loosely than the repository (letter case), a visitor who registered that username was signed in as the existing account.

    To give its first passkey to an existing account, authenticate its owner first and use a [creation controller](advanced-behaviors/register-authenticators.md). A user provider must throw `UserNotFoundException` for a username that has no account yet.

!!! danger

    **One user entity repository for every firewall.** The user entity repository and the credential repository are shared by all the firewalls that sign users in with passkeys, through the `webauthn` authenticator or through a custom authenticator that returns a `WebauthnPassport`, while each firewall loads the user of a session from its own user provider, by the name of the user entity. The usernames of your user entity repository are therefore a single namespace for the whole application: a user entity named `alice` signs in as the `alice` account of the provider of whichever of these firewalls receives the assertion.

    This applies to every firewall that accepts passkeys and to every firewall whose users can reach a [creation controller](advanced-behaviors/register-authenticators.md). If two of them use different user providers, make sure that `findOneByUsername()` knows every account of every one of these providers, with the same comparison (letter case included), and that no username can exist in two of them for different people. Do not accept passkeys on a firewall whose accounts are unknown to the user entity repository.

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
