# Service worker creation

There is no file to create and no command to run. The bundle generates the service worker from the
configuration and serves it at the `dest` URL, `/sw.js` by default. Enabling it is enough:

```yaml title="/config/packages/pwa.yaml" linenums="1"
pwa:
    serviceworker:
        enabled: true
```

The [`{{ pwa() }}` Twig function](../../installation.md) registers it. In the `dev` and `test` environments,
the bundle serves it on the fly. For production, `pwa:compile` writes it to the public folder, and so does
`asset-map:compile` while `asset_compiler` is `true`: see [Deployment](../../deployment.md).

!!! info

    The `pwa:create:sw` command, which wrote a skeleton into `assets/sw.js`, was removed in 1.1.0. The bundle
    has generated the whole service worker since then.

## Adding your own code

The `src` option is optional. It points to a script of your own:

* an Asset Mapper logical path, such as `sw.js` for the file `assets/sw.js`;
* or an absolute path to a file, starting with `/`.

```yaml title="/config/packages/pwa.yaml" linenums="1"
pwa:
    serviceworker:
        enabled: true
        src: sw.js
```

The string shorthand `serviceworker: "sw.js"` enables the service worker and sets `src` at once.

The content of that script is appended as it is after all the code the bundle generates: nothing in it is
replaced. It runs as a classic service worker script, so it registers its own listeners with
`self.addEventListener()` and loads other scripts with `importScripts()`, but cannot use `import` statements.

```javascript title="assets/sw.js" linenums="1"
self.addEventListener('push', (event) => {
    const { title, options } = event.data.json();
    event.waitUntil(self.registration.showNotification(title, options));
});
```

An Asset Mapper path whose asset does not exist adds nothing, and the generated service worker is served all
the same. An absolute path must point to an existing file.

To generate code from PHP instead, write a [service worker rule](../custom-service-worker-rule.md).

## With `pwa:create:config`

When [`pwa:create:config`](../../installation.md#creating-the-configuration-file) enables the service worker,
it writes `enabled: true` and creates no file. It writes `src` only when you give a script, with
`--serviceworker-src` or in answer to the question, which can be left empty.

!!! note

    In 1.6.0, the command wrote `src: sw.js` by default and created an empty `assets/sw.js`. An empty script adds
    nothing to the service worker: delete the file, or keep it for your own code.
