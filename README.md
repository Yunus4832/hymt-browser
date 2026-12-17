# hymt 浏览器扩展

简体中文 | [English](README.EN.md)

Firefox 140+ 划词翻译扩展。使用前配置 OpenAI 兼容服务，可以使用 [hymt2-podman](https://github.com/Yunus4832/hymt2-podman) 等本地后端或外部 API。无需安装 hymt CLI。

## Firefox 临时安装

1. 打开 `about:debugging#/runtime/this-firefox`。
2. 点击「临时载入附加组件」，选择项目中的 `manifest.json`。
3. 在普通网页选中文字，从扩展菜单打开 hymt，点击「读取选区」和「翻译」。

临时安装会在 Firefox 重启后移除。

划词气泡需要 Firefox 授予普通网页访问权限。如果从旧版本重新载入后，
新站点的工具栏图标仍出现绿点，打开 hymt 弹窗，点击「在所有网页启用划词」，
确认授权后刷新已打开的网页。也可以在 Firefox 的附加组件管理页面检查 hymt
的站点访问权限。Firefox 内部页面和受限站点无法加载划词脚本。

在普通网页划选文字后，选区附近会出现「英 → 中」和「中 → 英」按钮。点击后才会把选中的文字发给已配置的服务，译文显示在同一个气泡里。气泡和工具栏弹窗默认跟随系统亮暗主题。右键菜单仍可使用，其他目标语言可在工具栏弹窗中选择。重新载入扩展后，刷新已打开的网页以启用气泡。

## 签名与长期安装

在项目根目录打包：

```sh
mkdir -p dist
zip -FS dist/hymt-firefox.zip manifest.json background.js popup.css popup.html popup.js selection.js translate.js
```

在 [Mozilla 开发者中心](https://addons.mozilla.org/developers/) 选择自行分发并上传 ZIP。签名后，在 Firefox 的 `about:addons` 中选择「从文件安装附加组件」，安装下载的 XPI。提交更新时保留扩展 ID 并提高版本号。

## 服务设置

可在「服务设置」编辑翻译系统提示词。留空时省略 system 消息，翻译方向和原文仍会传入。

在工具栏弹窗的「服务设置」中填写 HTTP(S) API 基础地址、模型以及服务要求的密钥。翻译时会将选中或粘贴的原文发送到该服务。通过工具栏弹窗翻译时请保持弹窗打开。
