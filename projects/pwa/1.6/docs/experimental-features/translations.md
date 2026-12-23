# Translations

The bundle can leverage the Symfony Translation component. The text you provide for almost all names, abbreviations, descriptions, labels, etc., can be used as translation keys.

These translations are looked up in the `pwa` domain by default (e.g. `pwa.en.yaml` or `pwa.fr.yaml`). Another domain can be chosen, see [The translation domain](#the-translation-domain).

```yaml title="/config/packages/pwa.yaml" linenums="1"
pwa:
    manifest:
        enabled: true
        name: "app.name"
        short_name: "app.short_name"
        start_url: "/index.html"
        display: "standalone"
        background_color: "#ffffff"
        theme_color: "#4285f4"
        shortcuts:
            - name: "app.feature1.shorcut.name"
              short_name: "app.feature1.shorcut.short_name"
              description: "app.feature1.shorcut.description"
              url: "/start-chat"
              icons:
                - src: "icons/feature1-96x96.png"
                  sizes: [96]
```

```yaml title="/translations/pwa.en.yaml" linenums="1"
app:
    name: "My App"
    short_name: "My App"
    feature1:
        shortcut:
            name: "Start chat"
            short_name: "Start chat"
            description: "Start a chat with your friends"
```

!!! warning

    This feature is in early development stage and may not work as expected. Use with caution

## The translation domain

The bundle looks the keys up in the `pwa` domain unless told otherwise. Since 1.6.0, `translation_domain` points it at another one, for instance the `messages` domain your application already translates:

```yaml title="/config/packages/pwa.yaml" linenums="1"
pwa:
    translation_domain: 'messages'
    manifest:
        enabled: true
        name: "app.name"
        short_name: "app.short_name"
```

```yaml title="/translations/messages.en.yaml" linenums="1"
app:
    name: "My App"
    short_name: "My App"
```

The option is read wherever the bundle translates a value:

* the members of the manifest: `name`, `short_name`, `description` and `categories`, the names and descriptions of the shortcuts and widgets, and the labels of the screenshots;
* the `*_localized` members described below;
* the success and failure messages of [background fetch](../the-service-worker/configuration.md#background-fetch);
* the manifest tab of the Symfony profiler.

The `title`, `text` and `url` parameters of the [share target](../the-manifest/share-target.md) are never translated: they name the query parameters the shared data is sent in, which the receiving endpoint reads. Up to 1.5.15 the bundle translated `title` and `text`; since 1.5.16 they are written as configured.

[Startup image templates](../favicons/startup-images.md#the-variables-handed-to-the-template) receive it as the `translation_domain` variable.

A shortcut, a screenshot or any other member added by a [`PreManifestCompileEvent`](../events.md) listener gets the domain as well: it is applied to the whole manifest when it is compiled, right after the event.

## Extracting the strings

`debug:translation` and `translation:extract` read the PHP code and the Twig templates, not the bundle configuration. Up to 1.5, they reported the translations of the configured keys as unused, and never added these keys to the catalogues. Since 1.6.0, the bundle hands its configured strings over to both commands, in the [translation domain](#the-translation-domain), `pwa` by default:

* the `name`, `short_name`, `description` and `categories` of the manifest, which the `*_localized` members are built from as well;
* the `name`, `short_name` and `description` of the shortcuts and of the widgets;
* the `label` of the screenshots, those of the widgets included;
* the `success_message` and `failure_message` of [background fetch](../the-service-worker/configuration.md#background-fetch), or `{title} ✅` and `{title} ❌` when they are not set, as long as the rule runs: the service worker, Workbox and background fetch all enabled.

A plain text is listed just like a key. The bundle passes `A sausage application` to the translator as it passes `app.description`, so both are extracted, and `debug:translation` reports either of them as missing in a locale that does not translate it.

Left out:

* the strings of the manifest, when it is disabled;
* the background fetch messages, when the rule does not run;
* the members that are not set or are empty;
* the labels of the [`#[Screenshot]`](../image-management/screenshots.md#using-php-attributes) attributes and anything a [`PreManifestCompileEvent`](../events.md) listener adds: they are not part of the configuration. They are translated all the same, so add them to the catalogue yourself;
* the `title`, `text` and `url` parameters of the share target, which are not translated (see [above](#the-translation-domain)).

The commands need `symfony/translation` and the translator enabled (`framework.translator`): without the component, the bundle registers nothing, and without the translator, Symfony does not register the commands. With another translation domain, replace `pwa` with it in the commands below.

```bash title="terminal"
# what is missing, or unused, in French
php bin/console debug:translation fr --domain=pwa
php bin/console debug:translation fr --domain=pwa --only-missing

# what would be written, then write it
php bin/console translation:extract fr --dump-messages --domain=pwa
php bin/console translation:extract fr --force --domain=pwa
php bin/console translation:extract fr --force --domain=pwa --no-fill
php bin/console translation:extract en --force --domain=pwa --prefix=
```

`--prefix` replaces the `__` the new messages are filled with. An empty one fills each of them with itself, which suits the locale the plain texts are written in. `--no-fill` comes with Symfony 7.2: on Symfony 6.4, `translation:extract` does not know it.

!!! warning

    Without `--no-fill`, `translation:extract --force` writes each missing message as its translation, prefixed:
    `__app.name`, `__A sausage application`. These placeholders are translations like any other, so they show
    in the compiled manifest, and in the service worker for the background fetch messages, until you replace
    them. `--no-fill` writes an empty value instead, which the translator returns as an empty string: translate
    the new messages before the next `pwa:compile` either way.

## Localization strategies

The locales the bundle translates the manifest into are the ones you enabled in the framework configuration.

```yaml title="/config/packages/framework.yaml" linenums="1"
framework:
    enabled_locales: ['en', 'fr', 'de', 'ar']
```

There are two ways to deliver these translations to the browsers, driven by the `localization_strategy` option.

| Strategy | Compiled files | `*_localized` members |
| --- | --- | --- |
| `files` (default) | one per enabled locale | no |
| `inline` | a single, locale agnostic one | yes |
| `both` | one per enabled locale | yes |

### `files`: one manifest per locale

This is the historical behaviour, and the default. The bundle compiles one manifest file per enabled locale, and the `{locale}` placeholder of the public URL is replaced by the locale of each of them.

```yaml title="/config/packages/pwa.yaml" linenums="1"
pwa:
    manifest:
        enabled: true
        public_url: '/site.{locale}.webmanifest'
        name: "app.name"
```

```
public/site.en.webmanifest
public/site.fr.webmanifest
public/site.de.webmanifest
public/site.ar.webmanifest
```

Your template then has to render the URL matching the current request:

```twig
{{ pwa(locale: app.request.locale) }}
```

This is the fragile part of the approach: the `<link rel="manifest">` tag must carry the right locale, and the manifest is usually cached by the service worker.

### `inline`: a single manifest carrying every translation

The Web App Manifest specification supports [localized members](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/*_localized): `name_localized`, `short_name_localized`, `description_localized` and `icons_localized` hold the translations of their plain counterpart, and the browser picks the variant matching the user language settings. They are supported at the top level of the manifest and inside each shortcut.

```yaml title="/config/packages/pwa.yaml" linenums="1"
pwa:
    manifest:
        enabled: true
        localization_strategy: 'inline'
        name: "app.name"
        short_name: "app.short_name"
        description: "app.description"
```

A single, locale agnostic file is compiled, so there is no locale to pass to the Twig function anymore:

```twig
{{ pwa() }}
```

```json title="/public/site.webmanifest" linenums="1"
{
    "name": "The SuperSausage app",
    "name_localized": {
        "fr": "L'application SuperSausage",
        "de": "Die SuperWurst-App",
        "ar": {
            "value": "تطبيق سوبر سوسيج",
            "dir": "rtl"
        }
    },
    "short_name": "SuperSausage",
    "short_name_localized": {
        "fr": "SuperSaucisse",
        "de": "SuperWurst"
    }
}
```

!!! warning

    The `{locale}` placeholder cannot be used in `public_url` with this strategy, as a single file is compiled. The bundle rejects the combination at configuration time.

### `both`: belt and braces

Localized members are still experimental and are not supported by every browser. With `both`, the bundle compiles one manifest per locale **and** adds the localized members to each of them. Browsers that do not understand them simply ignore them, and fall back on the file they were served.

```yaml title="/config/packages/pwa.yaml" linenums="1"
pwa:
    manifest:
        enabled: true
        localization_strategy: 'both'
        public_url: '/site.{locale}.webmanifest'
        name: "app.name"
```

## What ends up in the localized members

The textual members need no additional configuration: their values already are translation keys of the translation domain, `pwa` by default, so the localized map is derived from the enabled locales.

A locale is left out of the map when its translation resolves to the value already carried by the plain member, or to the key itself because nothing translates it. An application that translates nothing therefore gets no `*_localized` member at all, and with the `both` strategy the locale of a file never repeats itself inside its own map.

### Writing direction

A locale whose writing direction differs from the one of the manifest is declined with the object form and an explicit `dir`, as `ar` is in the example above.

* the direction of the manifest is its `dir` member, or `ltr` when it declares none;
* the direction of a locale is detected from its script subtag (`uz-Arab` is right to left while `uz-Latn` is not), then from its primary language.

Should the detection be wrong for one of your locales, override it. The most granular tag wins, so `ar-DZ` can differ from `ar`.

```yaml title="/config/packages/pwa.yaml" linenums="1"
pwa:
    manifest:
        enabled: true
        localization_strategy: 'inline'
        locale_directions:
            ku: 'rtl'
            ar-DZ: 'ltr'
```

### Icons

Icons cannot be derived from a translation catalogue, so they have their own option. It is available on the manifest and on each shortcut, and accepts the same shorthands as `icons`.

```yaml title="/config/packages/pwa.yaml" linenums="1"
pwa:
    manifest:
        enabled: true
        localization_strategy: 'inline'
        icons:
            - src: 'icons/logo.svg'
              sizes: [48, 96, 128, 256]
        icons_localized:
            de:
                - src: 'icons/logo.de.svg'
                  sizes: [48, 96, 128, 256]
            ar:
                - src: 'icons/logo.ar.svg'
                  sizes: [48, 96, 128, 256]
        shortcuts:
            - name: "app.feature1.shorcut.name"
              url: "/start-chat"
              icons:
                - src: "icons/feature1-96x96.png"
                  sizes: [96]
              icons_localized:
                de:
                  - src: "icons/feature1-96x96.de.png"
                    sizes: [96]
```

The images they point at are compiled like any other application icon.

!!! info

    `icons_localized` is only written to the manifest with the `inline` and `both` strategies. With `files`, each locale already gets a file of its own.
