# The two migrations

There are two, and confusing them would cost you the adoption. One is free and happens on day one. The other is yours to make, at your own pace, or never.

## Day one is free

```bash
composer require spomky-labs/access-control-bundle
```

Register the bundle. That is all.

Your configuration does not move. Your code does not move. The answers do not move, because **nothing of Security is replaced**: it keeps answering everything it is asked.

* `#[IsGranted]` is read by Security.
* `is_granted()` in your templates is Security's.
* The rules of `security.access_control` are enforced by your firewalls.
* Your workflow guards, and any service holding the authorization checker, ask Security.

What the bundle adds is what you can now ask the component: [`#[AccessPolicy]`](../pure-php/access-policies.md) and its combinators, the [URL rules](../symfony-bundle/url-rules.md) of `access_control.rules`, the [checker](../symfony-bundle/controllers.md#injecting-the-checker), and [`access_control_decision()`](../symfony-bundle/templates.md#saying-why-not-only-whether) in templates.

The two share what your application declares once:

* **who is asking**: the token your firewall established,
* **the role hierarchy** of `security.role_hierarchy`,
* **the combining algorithm** of `security.access_decision_manager`,
* **the voters**: each side consults those written for the other.

So an action moved from `#[IsGranted('EDIT', 'post')]` to `#[AccessPolicy('EDIT', new Argument('post'))]` asks the same voters, and gets the same answer.

If a migration guide starts with "adapt your voters", nobody migrates. So this one does not.

## Then, at your own pace

The second migration is moving to this component's own vocabulary, and it is optional, file by file:

| From | To |
|---|---|
| `Security\...\VoterInterface` | [`AccessControl\VoterInterface`](../access-control-in-a-nutshell/voters.md) |
| `#[IsGranted]` | [`#[AccessPolicy]`](../pure-php/access-policies.md) and its combinators |
| `affirmative`, `unanimous`, `consensus`, `priority` | [The XACML names](../access-control-in-a-nutshell/combining-algorithms.md) |
| `security.access_control` | [`access_control.rules`](../symfony-bundle/url-rules.md) |
| `security.role_hierarchy` | [`access_control.role_hierarchy`](../symfony-bundle/configuration.md#role-hierarchy) |
| A token as the requester | [Anything at all](../access-control-in-a-nutshell/requesters.md) |

There is no deadline. A codebase halfway through works: the two vocabularies reach the same voters, whichever contract each voter is written for.

## The destination

An application that no longer has Symfony Security at all, and still expresses everything it used to.

That is not a thought experiment: it is a tested shape. Every piece is verified under **three** shapes, and it is the third that finds what is missing.

| Shape | What it says |
|---|---|
| SecurityBundle alone | The reference behaviour |
| Both bundles | Same configuration, one bundle more, same answers |
| This bundle alone | The destination is reachable |

The controller and the template are never written twice for the two stacks. That they do not change **is** the claim being tested.

## What to do first

1. Install the bundle and change nothing else.
2. Run your test suite. It should be green, and if it is not, the difference is a bug worth reporting.
3. Write your next requirement with `#[AccessPolicy]`, or move one `#[IsGranted]`, and look at it in the [profiler panel](../symfony-bundle/profiler.md).
4. Then, only if you want to, start [moving your voters](from-security.md).

## What will not move on its own

Declaring the same thing on both `security.*` and `access_control.*` raises at compile time: two combining algorithms, two role hierarchies, two sets of URL rules, contradictory `allow_if_all_abstain`.

A few things Security understands have no counterpart here, such as field level ACL in a template or the recent authentication of Symfony 8.2. They keep working where they are, and [Known Divergences](known-divergences.md) lists them.
