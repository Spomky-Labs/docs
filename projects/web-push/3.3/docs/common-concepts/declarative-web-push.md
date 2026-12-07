---
status: new
---

# Declarative Web Push

A [JSON message](the-notification.md#json-messages) is handed to the `push` event of a service worker, and
the notification only appears if that service worker displays it. A Declarative Web Push message carries
the notification in a [structure defined by the Push API](https://w3c.github.io/push-api/#declarative-push-message)
that the user agent understands on its own: it displays the notification itself, with no JavaScript
involved, even when no service worker is registered or when it has been evicted.

Nothing changes on the server side: the payload is a string, encrypted and sent like any other, to the same
subscriptions, with the same VAPID keys.

## Support

Safari implements it, as announced in
[Meet Declarative Web Push](https://webkit.org/blog/16535/meet-declarative-web-push/). A user agent that does
not support it handles the message like any other push message: the payload goes to the `push` event of the
service worker, which can read the JSON and display the notification itself.

```javascript
self.addEventListener('push', function(event) {
    const {notification} = event.data.json();
    const {title, ...options} = notification;

    event.waitUntil(
        self.registration.showNotification(title, options)
    );
});
```

`showNotification()` ignores the `navigate` members: opening them on a click is then the job of a
`notificationclick` handler.

## Building the payload

`WebPush\DeclarativeMessage` and `WebPush\DeclarativeAction` build that structure. Their fluent API mirrors
the one of `WebPush\Message` and `WebPush\Action`.

```php
<?php
use WebPush\DeclarativeAction;
use WebPush\DeclarativeMessage;
use WebPush\Notification;

$message = DeclarativeMessage::create('Ada emailed "London"', 'https://email.example/message/12')
    ->withBody('Did you hear about the tube strikes?')
    ->withLang('en-GB')
    ->withIcon('https://email.example/icon.png')
    ->withTag('message-12')
    ->withTimestamp(new DateTimeImmutable('2026-12-05 09:30:00.250 UTC'))
    ->addAction(DeclarativeAction::create('reply', 'Reply', 'https://email.example/message/12/reply'))
    ->addAction(DeclarativeAction::create('archive', 'Archive', 'https://email.example/message/12/archive'))
;

$notification = Notification::create()
    ->withPayload($message->toString())
;
```

The resulting payload:

```json
{
    "web_push": 8030,
    "notification": {
        "title": "Ada emailed \"London\"",
        "navigate": "https://email.example/message/12",
        "body": "Did you hear about the tube strikes?",
        "lang": "en-GB",
        "tag": "message-12",
        "icon": "https://email.example/icon.png",
        "timestamp": 1796463000250,
        "actions": [
            {
                "action": "reply",
                "title": "Reply",
                "navigate": "https://email.example/message/12/reply"
            },
            {
                "action": "archive",
                "title": "Archive",
                "navigate": "https://email.example/message/12/archive"
            }
        ]
    }
}
```

The differences with `WebPush\Message`:

* the navigation URL is required, next to the title: it is where the user agent goes when the notification
  is clicked, as no service worker may be there to decide;
* every action requires a navigation URL as well, for the same reason;
* an empty or blank title, navigation URL or action raises a `WebPush\Exception\ValidationException`, as the
  user agent would silently drop such a payload;
* the timestamp is a number of milliseconds since the Unix epoch. `withTimestamp()` accepts that integer or
  any `DateTimeInterface`, converted with its milliseconds.

The other methods (`withBadge()`, `withImage()`, `withData()`, `vibrate()`, `ltr()`, `rtl()`, `renotify()`,
`interactionRequired()`, `mute()`…) are the ones of `WebPush\Message`.

## Letting a service worker change the notification

By default, the user agent displays the notification as it is. With `mutable()`, the message is also
dispatched to the `push` event of the service worker, if any, which may change the notification before it is
displayed. Should the service worker fail, the notification of the payload is displayed.

```php
<?php
use WebPush\DeclarativeMessage;

$message = DeclarativeMessage::create('Ada emailed "London"', 'https://email.example/message/12')
    ->mutable()
;
```

## The application badge

!!! warning "Not standard"

    `app_badge` is not part of the Push API specification. Safari reads it to update the badge of a web
    application running as an app, where the Badging API is available; other user agents may ignore it.

`withAppBadge()` sets the number displayed on the badge of the application; `0` clears it. A negative number
raises a `WebPush\Exception\ValidationException`.

```php
<?php
use WebPush\DeclarativeMessage;

$message = DeclarativeMessage::create('Ada emailed "London"', 'https://email.example/message/12')
    ->withAppBadge(3)
;
```

The member is written at the root of the payload, as a string of digits:

```json
{"web_push":8030,"notification":{"title":"Ada emailed \"London\"","navigate":"https://email.example/message/12"},"app_badge":"3"}
```

WebKit has read it there since May 2025. Earlier releases read it inside the `notification` object, which
is where the example of the WebKit announcement puts it.
