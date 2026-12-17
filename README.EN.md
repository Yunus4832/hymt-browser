# hymt Browser Extension

[简体中文](README.md) | English

Translate selected text in Firefox 140 or later using an OpenAI-compatible service. Configure a local backend such as [hymt2-podman](https://github.com/Yunus4832/hymt2-podman) or a hosted API. The extension does not require the hymt CLI.

## Temporary Installation

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on** and select `manifest.json`.
3. Refresh a webpage, select text, and click the English-to-Chinese or Chinese-to-English icon next to the selection. Use the copy icon to copy the result.

Firefox removes temporary add-ons when it restarts. The selection bubble needs permission to run on regular webpages. If it does not appear on new sites, open the toolbar popup, grant access to all sites, and refresh the page. Firefox internal pages and restricted sites do not support the bubble.

The extension sends selected text to the configured service only when you request a translation. The toolbar popup also supports pasted text and other target languages. The bubble and popup follow the system theme by default.

## Signing and Persistent Installation

Package the extension from the project root.

```sh
mkdir -p dist
zip -FS dist/hymt-firefox.zip manifest.json background.js popup.css popup.html popup.js selection.js translate.js
```

Upload the ZIP to the [Mozilla Developer Hub](https://addons.mozilla.org/developers/) using the self-distribution option. Once signed, open `about:addons` and choose **Install Add-on From File** to install the downloaded XPI. Keep the extension ID and increase the version number for updates.

## Service Settings

The translation system prompt is editable in Service Settings. Clear it to
omit the system message. The translation direction and source text are still
included in the request.

Open Service Settings in the toolbar popup and enter your HTTP(S) API base URL and model. Add the API key if required. Translation sends the selected or pasted text to that service. Keep the toolbar popup open while translating from it.
