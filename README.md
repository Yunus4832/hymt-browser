# hymt Browser Extension

[简体中文](README.zh-CN.md)

Translate selected text in Firefox 140 or later with a local Hy-MT2 service. Install and configure a local OpenAI-compatible backend such as [hymt2-podman](https://github.com/Yunus4832/hymt2-podman) before translating. The extension does not require the hymt CLI.

## Temporary Installation

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on** and select `manifest.json`.
3. Refresh a webpage, select text, and click the English-to-Chinese or Chinese-to-English icon next to the selection. Use the copy icon to copy the result.

Firefox removes temporary add-ons when it restarts. The selection bubble needs permission to run on regular webpages. If it does not appear on new sites, open the toolbar popup, grant access to all sites, and refresh the page. Firefox internal pages and restricted sites do not support the bubble.

The extension sends selected text to the local service only when you request a translation. The toolbar popup also supports pasted text and other target languages. The bubble and popup follow the system theme by default.

## Signing and Persistent Installation

Package the extension from the project root.

```sh
mkdir -p dist
zip -FS dist/hymt-firefox.zip manifest.json background.js popup.css popup.html popup.js selection.js translate.js
```

Upload the ZIP to the [Mozilla Developer Hub](https://addons.mozilla.org/developers/) using the self-distribution option. Once signed, open `about:addons` and choose **Install Add-on From File** to install the downloaded XPI. Keep the extension ID and increase the version number for updates.

## Service Settings

The default API address is `http://127.0.0.1:8000/v1`. Open the service settings in the toolbar popup to change the port, model name, or API key. Settings are stored in your browser profile. Translation requests go only to loopback addresses. Keep the toolbar popup open while translating from it.
