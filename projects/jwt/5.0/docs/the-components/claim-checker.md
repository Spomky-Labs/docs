# Claim checker

JSON Web Tokens can be used to transport any kind of data. They are mainly used to transport claims. When you receive a token that contains claims, it is important to check the values of these claims.

## Claim checker manager

In the following example, we will create a manager able to check the `aud` (Audience), `iat` (Issued At), `nbf` (Not Before) and `exp` (Expiration) claims.

!!! info

    Time-based checkers require a [PSR-20 clock](https://www.php-fig.org/psr/psr-20/).

```php
<?php

use Jose\Component\Checker\ClaimCheckerManager;
use Jose\Component\Checker;

$clock = // PSR-20

$claimCheckerManager = new ClaimCheckerManager(
    [
        new Checker\IssuedAtChecker($clock),
        new Checker\NotBeforeChecker($clock),
        new Checker\ExpirationTimeChecker($clock),
        new Checker\AudienceChecker('Audience'),
    ]
);
```

When instantiated, call the method `check` to check the claims of a JWT object. This method only accepts an associative array. You have to retrieve this array by converting the JWT payload.

```php
$claims = json_decode($jwt->getPayload(), true);
$claimCheckerManager->check($claims);
```

In some cases, it could be interesting to reject tokens that do not contain some mandatory claims. A list of mandatory claims can be set as second argument. If one of those claims is missing, an exception is thrown even if the claim has not been checked.

In the following example, an exception will be thrown if the `iss`, `sub` or `aud` claim is missing.

```php
$claimCheckerManager->check($claims, ['iss', 'sub', 'aud']);
```

!!! info

    The manager implements `ClaimCheckerManagerInterface`. Type-hint the interface rather than the concrete class, and decorate it to change its behaviour: `ClaimCheckerManager` is a final class.

### One checker per claim

A manager holds one checker per claim. If two checkers of the list covered the same claim, one of them would never run: with `new ExpirationTimeChecker($clock)` and a `CallableChecker('exp', …)` that limits the lifetime of the token, either an expired token or a token valid for ten years would be accepted. The constructor therefore refuses two different checkers of the same claim with an `InvalidArgumentException`:

```text
The claim "exp" is given two checkers, "Jose\Component\Checker\ExpirationTimeChecker" and "Jose\Component\Checker\CallableChecker", but a claim checker manager takes a single checker per claim. Combine the rules of a claim in a single checker.
```

The same checker instance listed twice is accepted.

!!! warning

    4.x kept the last checker and triggered a deprecation notice. In 5.0, such a list throws when the manager is built: an application that has one fails on first use instead of running without one of its rules. See the [migration guide](../migration/from-v4.4-to-v5.0.md#refused-by-default).

Combine the rules of a claim in a single checker. The provided checkers are final, so wrap the one you need in a [custom claim checker](#custom-claim-checker):

```php
<?php

namespace Acme\Checker;

use Jose\Component\Checker\ClaimChecker;
use Jose\Component\Checker\ExpirationTimeChecker;
use Jose\Component\Checker\InvalidClaimException;
use Psr\Clock\ClockInterface;

final readonly class ShortLivedTokenChecker implements ClaimChecker
{
    private ExpirationTimeChecker $expirationTimeChecker;

    public function __construct(
        private ClockInterface $clock,
        private int $maxLifetime // In seconds
    ) {
        $this->expirationTimeChecker = new ExpirationTimeChecker($clock);
    }

    public function checkClaim(mixed $value): void
    {
        $this->expirationTimeChecker->checkClaim($value); // The token has not expired
        if ($value - $this->clock->now()->getTimestamp() > $this->maxLifetime) {
            throw new InvalidClaimException('The token lives too long.', 'exp', $value);
        }
    }

    public function supportedClaim(): string
    {
        return 'exp';
    }
}
```

## Custom claim checker

Your application may use other claims that you will have to check, therefore custom claim checkers have to be created.

In this example, we will create a class that will check the claim `foo`. The claim accepts only a string with the value `bar` or `bat`. All claim checkers must implement the interface `Jose\Component\Checker\ClaimChecker`.

```php
<?php

declare(strict_types=1);

namespace Acme\Checker;

use Jose\Component\Checker\ClaimChecker;
use Jose\Component\Checker\InvalidClaimException;

/**
 * Class FooChecker.
 */
final class FooChecker implements ClaimChecker
{
    /**
     * {@inheritdoc}
     */
    public function checkClaim($value)
    {
        if (!is_string($value)) { // If the value is not a string, then we throw an exception
            throw new InvalidClaimException('The claim "foo" must be a string.', 'foo', $value);
        }
        if (!in_array($value, ['bar', 'bat'])) { // Check if the value is allowed
            throw new InvalidClaimException('The claim "foo" must be "bar" or "bat".', 'foo', $value);
        }
    }

    /**
     * {@inheritdoc}
     */
    public function supportedClaim(): string
    {
        return 'foo'; //The claim to check.
    }
}
```

All done! Now you can instantiate your class and add it to your Claim Checker Manager.

## Replicating claims as header parameters

The [RFC 7519 section 5.3](https://tools.ietf.org/html/rfc7519#section-5.3) allows replicating some claims in the header. This behaviour is very useful with encrypted tokens as it helps to reject invalid tokens without decryption of the payload.

The Claim Checker Manager cannot check those replicated claims, you have to create a [custom header checker](header-checker.md). However, to avoid duplicated classes, your claim checker can implement the `Jose\Component\Checker\HeaderChecker` interface.

Have a look at the `IssuedAtChecker` or the `NotBeforeChecker` classes. These checkers can be used for claim and header checks.

## Claim checker manager factory

Your application may use JSON Web Tokens in different contexts and thus the meaning of a claim may be different. You will need several Claim Checker Managers with dedicated claim checkers.

This framework provides a Claim Checker Manager Factory. This factory is able to accept as many claim checkers as you need. Each claim checker you add to this factory is associated with an alias. You will then be able to create a claim checker manager using those aliases.

```php
<?php

use Jose\Component\Checker\ClaimCheckerManagerFactory;
use Jose\Component\Checker;

$clock = // PSR-20

$claimCheckerManagerFactory = new ClaimCheckerManagerFactory();
$claimCheckerManagerFactory->add('iat', new Checker\IssuedAtChecker($clock));
$claimCheckerManagerFactory->add('nbf', new Checker\NotBeforeChecker($clock));
$claimCheckerManagerFactory->add('exp', new Checker\ExpirationTimeChecker($clock));
$claimCheckerManagerFactory->add('aud1', new Checker\AudienceChecker('Audience for service #1'));
$claimCheckerManagerFactory->add('aud2', new Checker\AudienceChecker('Audience for service #2'));

$claimCheckerManager1 = $claimCheckerManagerFactory->create(['iat', 'exp', 'aud2']);
$claimCheckerManager2 = $claimCheckerManagerFactory->create(['aud1', 'exp']);
```
