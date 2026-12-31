# URL rules

Rules that guard parts of the site by path, host, port, IP, route, method or expression. They are matched in declaration order, the first match winning.

```yaml
access_control:
    rules:
        - { path: ^/admin, roles: [ROLE_ADMIN] }
        - { path: ^/profile, roles: [IS_AUTHENTICATED_FULLY] }
        - { path: ^/api, requires_channel: https }
```

## The options

They are those of `security.access_control`, with the same normalisations, so a rule moves across without being rewritten.

| Option | |
|---|---|
| `path` | A regular expression, in the urldecoded format: `^/path to resource/` |
| `host`, `port`, `ips`, `methods`, `route` | The obvious matchers |
| `attributes` | Request attributes to match, `_route` among them |
| `request_matcher` | A service id, which rules out every other matching option above |
| `roles` | The attributes to require. Any one granting is enough |
| `allow_if` | An expression. Requires `symfony/expression-language` |
| `requires_channel` | `http` or `https` |

Several `roles`, or `roles` and `allow_if` given together, are combined as `AtLeastOneOf`: any one granting lets the request through, whatever the combining algorithm. Symfony 8.2 deprecates both shapes in `security.access_control`, several `roles` in one rule and `roles` given with `allow_if`; they stay legal here, on purpose, as [Known divergences](../migration/known-divergences.md#kept-on-purpose) explains. [Moving one from `security.access_control`](#moving-a-rule-with-several-roles) may take a rewrite. Naming `request_matcher` alongside `path`, `host`, `port`, `ips`, `methods`, `attributes` or `route` raises, rather than quietly ignoring one of them. A rule with nothing in it raises too, which catches the stray `-` in YAML.

## They are not a duplicate of Security's

The two sections are identical option for option, but their **scopes differ**, and this is the part worth knowing:

| | `security.access_control` | `access_control.rules` |
|---|---|---|
| Where it applies | Inside a firewall only | Everywhere |

Security's rules feed `security.access_map`, consumed by a listener that is a link in each firewall's chain. **A path outside every firewall can only be guarded here.**

## One key holds them all

Declaring rules on both keys raises at compile time, even when they cover different paths. Move the whole block at once: a rule moved while others stay behind stops the build, rather than leaving a path guarded twice.

The key says who enforces them, `requires_channel` included. The rules of `security.access_control` stay with your firewalls, and Security answers them. Those of `access_control.rules` are enforced by this component.

## Moving a rule with several roles

A rule naming several attributes can change its answer when it moves. In `security.access_control` the combining algorithm sees them all; in `access_control.rules` one grant is enough.

```yaml
security:
    access_decision_manager:
        strategy: unanimous
    access_control:
        - { path: ^/reports, roles: [ROLE_REPORTS, IS_AUTHENTICATED_FULLY] }
```

Under `unanimous`, this rule requires both. Moved as it is, it would let through whoever holds either. Say it in an expression instead:

```yaml
access_control:
    rules:
        - { path: ^/reports, allow_if: "is_granted('ROLE_REPORTS') and is_granted('IS_AUTHENTICATED_FULLY')" }
```

Under `affirmative`, the default, a rule with several roles means the same on both keys, unless `allow_if_all_abstain` is on.

**`PUBLIC_ACCESS` stands alone in a rule.** Security only reads it when it is alone: next to a role or to `allow_if`, nobody answers it, and the other requirement decides. Here everybody holds it, so it would open the rule to everybody. Such a rule raises at compile time:

```yaml
access_control:
    rules:
        # Raises. Security would have required ROLE_ADMIN.
        - { path: ^/preview, roles: [PUBLIC_ACCESS, ROLE_ADMIN] }
```

Drop `PUBLIC_ACCESS` to keep the answer Security gave.

## Roles, and the attributes you can put there

Despite the name, `roles` takes attributes, not only roles. Anything a voter understands works: a role, an authentication state such as `IS_AUTHENTICATED_FULLY`, or an attribute of your own that a voter answers.

```yaml
access_control:
    rules:
        - { path: ^/admin, roles: [ROLE_ADMIN] }
        - { path: ^/beta, roles: [FEATURE_BETA] }
        - { path: ^/reports, allow_if: "is_granted('VIEW_REPORTS') and request.getClientIp() matches '/^10\\./'" }
```

The name is Security's, kept so a `security.yaml` moves across unchanged.
