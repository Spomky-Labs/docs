# Installation

```bash
composer require spomky-labs/access-control-bundle
```

```php
// config/bundles.php
return [
    // ...
    AccessControl\Bundle\AccessControlBundle::class => ['all' => true],
];
```

There is no `enabled` flag: registering the bundle is enough.

## What registering it changes

In an application that has SecurityBundle, no answer. Security keeps every question it is asked, and the component answers its own:

| Entry point | Who answers |
|---|---|
| `#[IsGranted]` | [Security](controllers.md#isgranted-keeps-working) |
| `is_granted()` in Twig | [Security](templates.md) |
| `security.access_control` rules | [Security, in each firewall](url-rules.md#one-key-holds-them-all) |
| Workflow guards | [Security](workflow.md) |
| `#[AccessPolicy]`, `All`, `AtLeastOneOf`, `When` | [This component](controllers.md) |
| `access_control.rules` | [This component](url-rules.md) |
| `access_control_decision()` in Twig | [This component](templates.md#saying-why-not-only-whether) |
| The checker, `RequesterBoundChecker` | [This component](controllers.md#injecting-the-checker) |

The two share the current token, [the role hierarchy](configuration.md#role-hierarchy), the combining algorithm of `security.access_decision_manager`, and [the voters](../migration/from-security.md#your-voters-keep-working-unchanged), whichever side each one is written for.

Your `security.yaml` stays byte for byte what it was. See [The Two Migrations](../migration/the-two-migrations.md).

## Check who answers what

Open a page guarded by `#[AccessPolicy]` with the profiler on. The **Configuration** tab of the Access Control panel names which stack answers what, and counts the voters each side consults for the other. See [The Profiler Panel](profiler.md).

## If you have no Security at all

Then every entry point above is this component's, `#[IsGranted]` and `is_granted()` included. Two things need a word:

* `AbstractController::isGranted()` and `denyAccessUnlessGranted()` need [a trait](controllers.md#isgranted-and-denyaccessunlessgranted-without-security),
* workflow guards need `symfony/security-core` **installed** though never used, see [Workflow Guards](workflow.md).

Then tell the component who is asking, since there is no token to read: see [Requesters and Actors](../access-control-in-a-nutshell/requesters.md#telling-the-component-who-is-asking).

## Configuration

None is required. Everything has a default, and the settings live under one root key. See [Configuration](configuration.md).
