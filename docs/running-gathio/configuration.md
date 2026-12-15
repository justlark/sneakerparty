# Configuration

Gathio is configured through a config file located at `config/config.toml`. The config options are as follows:

## `[general]` section

| Option                               | Default Value         | Description                                                                                                                                                                                                                                           |
| ------------------------------------ | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `domain`                             | "localhost:3000"      | Your instance domain. If there is a port it should be 'domain.com:port', but otherwise just 'domain.com'.                                                                                                                                             |
| `port`                               | "3000"                | The port on which Gathio will serve the site.                                                                                                                                                                                                         |
| `email`                              | "contact@example.com" | Your contact email, from which the emails Gathio sends are addressed.                                                                                                                                                                                 |
| `site_name`                          | "Gathio"              | Your instance's name, shown in various places on the frontend.                                                                                                                                                                                        |
| `is_federated`                       | true                  | If set to `true`, ActivityPub federation features will be enabled.                                                                                                                                                                                    |
| `delete_after_days`                  | 7                     | Events will be deleted this many days after they have ended. Set to 0 to disable automatic deletion (old events will never be deleted).                                                                                                               |
| `email_logo_url`                     | ""                    | If left blank, this defaults to https://yourdomain.com/images/gathio-email-logo.gif. Set a full URL here to change it to your own logo (or just change the file itself).                                                                              |
| `show_kofi`                          | false                 | Show a Ko-Fi box to donate money to Raphael (Gathio's creator) on the front page.                                                                                                                                                                     |
| `hide_fediverse`                     | false                 | Hide the 'Fediverse address' line on event pages. This only hides it from the page: federation itself is still controlled by `is_federated`.                                                                                                          |
| `hide_openstreetmap`                 | false                 | Hide the 'Show on OpenStreetMap' button on event pages.                                                                                                                                                                                               |
| `show_public_event_list`             | false                 | Show a list of events and groups on the front page which have been marked as 'Display this event/group on the public event/group list'. This list becomes the home page, and the about page with information on Gathio remains available at `/about`. |
| `allow_comments_after_event_default` | true                  | Whether the 'Keep comments open after the event ends' option is switched on by default for new events. Hosts can change this for each event.                                                                                                          |
| `mail_service`                       | "nodemailer"          | Which mail service to use to send emails to hosts and attendees. Options are 'nodemailer' or 'sendgrid'.                                                                                                                                              |
| `creator_email_addresses`            | []                    | An array of email addresses which are permitted to create events. If this is empty, anyone can create events. For example: ["test@test.com", "admin@test.com"]                                                                                        |
| `redirect_to_instance`               | ""                    | The URL of another Gathio instance to send would-be event creators to. See below. For example: "https://gath.io"                                                                                                                                      |
| `footer_html`                        | (unset)               | HTML which replaces the 'Gathio version … · GitHub · Made with ♥ by …' line in the footer. `{{version}}` and `{{siteName}}` are replaced with the Gathio version and `site_name`. Set to "" to hide the line; leave unset to keep the default.       |

### Pointing people at another instance

If you restrict event creation with `creator_email_addresses`, anyone else who
tries to create an event here reaches a dead end: they can request a magic link,
but one will never arrive. Setting `redirect_to_instance` to the URL of an
instance which does accept public signups sends them somewhere useful instead.

When it's set:

- The home page (`/`) redirects there. If `show_public_event_list` is `true`,
  the public event list remains the home page and only the button below changes.
- The 'Create an event' button links to `<redirect_to_instance>/new`.
- `/new` still works on this instance, so permitted creators can request a magic
  link there as usual. Nothing links to it any more, so bookmark it.

The value must be an absolute `http://` or `https://` URL; anything else is
ignored with a warning on startup.

## `[database]` section

| Option        | Default Value                      | Description                                                                                                                 |
| ------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `mongodb_url` | "mongodb://localhost:27017/gathio" | Set up for a locally running MongoDB connection. Change this to 'mongodb://mongo:27017/gathio' for a Dockerised connection. |

## `[nodemailer]` section

| Option          | Default Value | Description                   |
| --------------- | ------------- | ----------------------------- |
| `smtp_server`   | ""            | The Nodemailer SMTP server.   |
| `smtp_port`     | ""            | The Nodemailer SMTP port.     |
| `smtp_username` | ""            | The Nodemailer SMTP username. |
| `smtp_password` | ""            | The Nodemailer SMTP password. |

## `[sendgrid]` section

| Option    | Default Value | Description           |
| --------- | ------------- | --------------------- |
| `api_key` | ""            | The Sendgrid API key. |

## `[[static_pages]]` sections

| Option         | Description                                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------------------- |
| `static_pages` | Links to static pages, which will be displayed in the footer. See [Customization](customization.md) for more. |

## Environment variable substitution

Any string value in `config.toml` can reference an environment variable using the `${GATHIO_VARIABLE_NAME}` syntax. Only variables prefixed with `GATHIO_` are supported, to avoid accidentally leaking unrelated environment variables into your config.

For example:

```toml
[database]
mongodb_url = "${GATHIO_MONGODB_URL}"

[mailgun]
api_key = "${GATHIO_MAILGUN_API_KEY}"
```

This can be useful when deploying Gathio, to avoid putting secrets in config files:

```bash
GATHIO_MONGODB_URL="mongodb://prod-server:27017/gathio" GATHIO_MAILGUN_API_KEY="key-abc123" npm start
```

If a referenced environment variable is not set, Gathio will log a warning at startup and leave the original `${...}` string in place.
