<div align="center">

<img src="icons/icon-128.png" width="96" height="96" alt="Gmail Dark icon">

# Gmail Dark

**Dark mode for all of Gmail, the open email included.**

Gmail's own dark theme darkens the sidebar and the inbox list, then shows the email you open on a white page. This Chrome extension turns the rest dark too: the open email, the compose window, and anything else still white.

![Chrome](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)
![Version](https://img.shields.io/badge/version-1.0.0-0b57d0)
![Permissions](https://img.shields.io/badge/permissions-storage%20only-188038)
![Dependencies](https://img.shields.io/badge/dependencies-none-5f6368)

| Gmail's dark theme | With Gmail Dark |
|---|---|
| <img src="docs/mock-before.png" width="400" alt="Dark sidebar, white email and white compose window"> | <img src="docs/mock-after.png" width="400" alt="The email and the compose window are dark as well"> |

<sub>Pictures from the test page in <code>test/mock.html</code>, not from a real inbox.</sub>

</div>

## What it does

- **Darkens the open email.** White becomes the grey of Gmail's own dark inbox list, dark text becomes light, links and colours keep their hue.
- **Dims the scrollbars**, which Gmail's dark theme leaves as light grey bars.
- **Darkens the compose window**, reply boxes, menus and any other part that is still light.
- **Leaves pictures alone.** Photos, logos, avatars and videos keep their real colours.
- **Leaves dark emails alone.** A newsletter that was designed dark stays the way it was sent.
- **Works with either Gmail theme.** With Gmail's dark theme it fills in the white parts. With the default light theme it darkens the whole page.
- **Changes only what you see.** The emails you write and send are not touched.

## Switch it on and off

| | Where | How |
|---|---|---|
| 🧩 | **Chrome's toolbar** | Click the Gmail Dark icon. It shows `OFF` while dark mode is off. |
| ⌨️ | **Keyboard** | <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>D</kbd>. Change it at `chrome://extensions/shortcuts`. |

The setting is remembered and applies to every open Gmail tab at once.

## Install

1. Clone this repo, or download it as a ZIP and unpack it.
2. Open `chrome://extensions` and switch on **Developer mode**.
3. Click **Load unpacked** and pick the folder.
4. Reload your Gmail tab.

After changing the code, click the reload arrow on the extension's card and reload the Gmail tab.

## How it works

Gmail's class names are generated and change, so nothing is found by name. The page is looked at the way a person sees it: a grid of points across the window, and for each point the surface painted there. Every surface that is still light gets the attribute `data-gmail-dark`, and `dark.css` turns it over with a CSS filter. If the whole page is light, the page itself is marked instead of its parts.

Pictures inside a turned surface get the exact reverse filter, so they come out as they were sent. Small toolbar icons are not reversed: a dark icon has to become light to be seen.

| File | Job |
|---|---|
| `manifest.json` | Manifest V3; runs on `mail.google.com` only; `storage` is the one permission |
| `content.js` | Finds the light surfaces, marks them, keeps up as Gmail changes the page |
| `dark.css` | Turns marked surfaces dark and pictures back |
| `service-worker.js` | Flips the setting when the toolbar icon or the shortcut is used |
| `make-icons.py` | Redraws the icons (`python3 make-icons.py`) |

## Limits

- **Seen working on one live inbox** (Gmail's dark theme, reading pane on the right). The automatic check below runs against `test/mock.html`; the compose window, the light theme and the scrollbar dimming have only been checked there.
- A dark logo with a see-through background, made for a white page, is hard to see on a dark one.
- Background pictures set in an email's CSS are turned over with the email.
- Chat and Meet panels run in their own frames and are not looked into.
- A newly opened email can show white for a moment (up to about a tenth of a second) before it is turned.

## Test

`test/check.sh` loads `test/mock.html` in headless Chrome, once as Gmail's dark theme and once as the light theme, checks which parts got marked, and writes before and after screenshots to `test/out/`.

```sh
./test/check.sh
```

## Privacy

Gmail Dark makes no network requests and collects nothing. It looks at background colours and sizes on the page; it does not read senders, subjects or message text. The one value it stores, locally in Chrome, is whether dark mode is on.
