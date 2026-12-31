# Coming from Security

The mapping, piece by piece. Nothing here is required on day one: see [The Two Migrations](the-two-migrations.md).

## Your voters keep working, unchanged

A voter written against `Symfony\Component\Security\Core\Authorization\Voter\VoterInterface` is consulted by Security as before, and by this component too. The bundle wraps every one of them in a `VoterAdapter`: without it, the voter would have no say the day `#[IsGranted]` becomes `#[AccessPolicy]`, with no error and no deprecation.

`CacheableVoterInterface` is honoured: `supportsAttribute()` and `supportsType()` are asked the same strings by both stacks.

They always get the token Security would have given them: a `NullToken` when nobody is logged in, an offline token when the component is asked about a user who is not the current one. A requester that is neither a token nor a Symfony user, a service account for instance, makes them abstain.

Their priority follows them, read where SecurityBundle reads it: the `priority` of the `security.voter` tag, then a static `getDefaultPriority()`, then `#[AsTaggedItem]` on an autoconfigured voter.

What they explain follows them too. Each reason added with `addReason()` stays apart in `$outcome->reasons`, and `Vote::$extraData` reaches `$outcome->extraData`. A combining algorithm of the application reading `$accessDecision->votes`, which Symfony hands it since 8.0, keeps reading the votes, their reasons and their data.

## A voter you move keeps its say in Security

It works the other way round. A voter written for `AccessControl\VoterInterface` is consulted by Security for `#[IsGranted]`, `is_granted()` and the rules of `security.access_control`, with its own priority, its reasons and its extra data. So you can rewrite a voter without touching the controllers that depend on it.

* Security counts each vote as one: the [weight](../access-control-in-a-nutshell/voters.md#weights) of an outcome is only read by this component.
* A rule of Security with several attributes is put to the voter one attribute at a time. A grant on one of them is its answer, as with a voter extending Security's `Voter`.
* A voter tagged both `security.voter` and `access_control.voter` is left alone, each side already asking it.

The voters each side ships stay on their side, since both answer roles, authentication states, expressions and closures.

## What your application customised in Security

A service of Security you replaced or decorated keeps answering what is asked to Security: the bundle touches none of them. Three of these choices reach the component as well:

| What you customised | What this component does |
|---|---|
| `security.role_hierarchy` | Reads yours |
| `security.access_decision_manager.strategy_service` | Combines the votes with your algorithm |
| A voter of Security, replaced or decorated | Consults yours instead of its native one |

A decision manager of your own, `access_decision_manager.service` included, decides for Security alone. Name the algorithm of the component under [`access_control.default_strategy`](../symfony-bundle/configuration.md#the-decision-settings) in that case.

The bundle looks for these services in a compiler pass of priority `100`: what a pass of a lower priority puts around a voter of Security is not seen by the component. Declare the decorator in your services instead.

## Rewriting one

```php
// Before
final class PostVoter extends Voter
{
    protected function supports(string $attribute, mixed $subject): bool
    {
        return in_array($attribute, ['EDIT', 'DELETE'], true) && $subject instanceof Post;
    }

    protected function voteOnAttribute(string $attribute, mixed $subject, TokenInterface $token): bool
    {
        return $subject->author === $token->getUser();
    }
}
```

```php
// After
final readonly class PostVoter implements VoterInterface
{
    public function supportsAttribute(mixed $attribute): bool
    {
        return in_array($attribute, ['EDIT', 'DELETE'], true);
    }

    public function supportsSubject(mixed $subject): bool
    {
        return $subject instanceof Post;
    }

    public function vote(AccessRequest $accessRequest): AccessOutcome
    {
        $requester = $accessRequest->requester;
        $user = $requester instanceof TokenInterface ? $requester->getUser() : $requester;

        if (! $user instanceof User) {
            return AccessOutcome::abstain('This voter only knows about users.');
        }

        return $accessRequest->subject->author === $user
            ? AccessOutcome::grant('The requester is the author.')
            : AccessOutcome::deny('Only the author may edit this post.');
    }
}
```

Three differences worth naming:

* **`supports()` splits in two**, so the answer on the attribute can be cached whatever the subject.
* **A boolean becomes a three-valued outcome.** Returning `false` from `voteOnAttribute()` meant "deny"; here you choose between `deny()` and `abstain()`, and the difference is real. See [Vocabulary](../access-control-in-a-nutshell/vocabulary.md#the-three-answers-and-why-there-are-three).
* **The requester is whatever is asking.** With SecurityBundle it is the token your firewall established, hence `getUser()`. In an application without Security it is what your [requester provider](../access-control-in-a-nutshell/requesters.md#telling-the-component-who-is-asking) hands over. Type-check what you need and abstain otherwise.

Give a reason. It is what the profiler, the log and the test assertions read.

## Combining algorithms

| `security.yaml` | `access_control` |
|---|---|
| `affirmative` | `permit_overrides` |
| `unanimous` | `deny_overrides` |
| `consensus` | `majority` |
| `priority` | `first_applicable` |

The names are XACML's. The behaviours are identical, with one refinement: `majority` weighs votes where `consensus` counts them, and with every weight left at its default of `1` the two agree. A rule naming several roles is another matter: [moving one to `access_control.rules`](../symfony-bundle/url-rules.md#moving-a-rule-with-several-roles) can change its answer.

`allow_if_all_abstain` moves from each strategy to the manager, so one setting is obeyed by every entry point rather than by the ones that remembered to pass it.

**One behaviour differs and it is not ours.** Security's `consensus` grants when both sides are equal; so does `majority`, `allow_if_equal_granted_denied` defaulting to `true`. That default exists because the parity test found the divergence: an earlier version denied on equality.

## Attributes on controllers

`#[IsGranted]` keeps working, and Security keeps reading it. When you want to move:

```php
#[IsGranted('EDIT', 'post')]
#[IsGranted('ROLE_EDITOR')]
```

```php
#[All([
    new AccessPolicy('EDIT', new Argument('post')),
    new AccessPolicy('ROLE_EDITOR'),
])]
```

Two `#[IsGranted]` attributes are an implicit conjunction; `All` says so. `#[IsGranted]`'s `methods` parameter becomes [`When`](../pure-php/access-policies.md#when), which generalises to the console.

Three things to look at when you move one:

* **A closure does not have the same signature.** Security calls it with an `IsGrantedContext` and the subject, this component with the `AccessRequest` and the checker.
* **An expression only knows the functions of this component.** Those your application adds with `security.expression_language_provider` raise a `SyntaxError` here.
* **`IS_AUTHENTICATED_RECENTLY` and `IS_AUTHENTICATED_VERY_RECENTLY`**, of Symfony 8.2, get the same answer here, but a refusal is a `403` and [does not send the user to authenticate again](known-divergences.md#known-and-accepted). Leave these on `#[IsGranted]` when it must.

## Configuration

```yaml
# Before
security:
    access_decision_manager:
        strategy: unanimous
        allow_if_all_abstain: false
    role_hierarchy:
        ROLE_ADMIN: [ROLE_USER]
    access_control:
        - { path: ^/admin, roles: [ROLE_ADMIN] }
```

```yaml
# After
access_control:
    default_strategy: deny_overrides
    allow_if_all_abstain: false
    role_hierarchy:
        ROLE_ADMIN: [ROLE_USER]
    rules:
        - { path: ^/admin, roles: [ROLE_ADMIN] }
```

**Move, do not copy.** Declaring the same thing on both keys raises at compile time, a URL rule left behind included. See [URL Rules](../symfony-bundle/url-rules.md#one-key-holds-them-all).

And the scopes differ: Security's rules only apply inside a firewall, these apply everywhere.

## Roles

`RoleVoter` reads roles from a Symfony token when it gets one. To stop depending on tokens, implement this component's own contract on your requester:

```php
final readonly class User implements UserWithRoleInterface
{
    /**
     * @return list<string>
     */
    public function getRoles(): array
    {
        return $this->roles;
    }
}
```

A role name and an authentication state stay two vocabularies read by two voters: `ROLE_PREVIOUS_ADMIN` is a role, `IS_IMPERSONATOR` is a state.

## Impersonation

`SwitchUserToken` is understood without any change: `Actor::of()` hands back its original token, and `IS_IMPERSONATOR` is answered from it. To express delegation without Security, implement [`DelegatedRequesterInterface`](../access-control-in-a-nutshell/requesters.md#who-is-really-asking-the-actor).

## Exceptions

`AccessControl\Exception\AccessDeniedException` carries `#[WithHttpStatus(403)]`, so a denial is a `403` even with no firewall to turn it into one. With a firewall present, an anonymous visitor is still sent to the login entry point: the bridge says the refusal a second time in the firewall's own words.

It does not carry `setAttributes()`, `setSubject()` or `setAccessDecision()`. Code of yours that reads them sees nothing after a refusal of this component, and [a re-authentication](known-divergences.md#known-and-accepted) a voter asks for is not started. A refusal of Security is untouched.
