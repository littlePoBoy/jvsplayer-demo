# JVS Web 播放参考 Demo

面向开发者的 Web 播放参考（Vite + Vue 3），演示如何对接 websdk：直播、回放、对讲、下载。

## 私协页能做什么

| 项目 | 说明 |
|------|------|
| 地址 | 打开 Demo 地址即可，例如 `http://localhost:5173/` |
| 取流协议 | 直播：`wss` / `https_flv` / `hls`；回放：`wss` / `https_flv`（FLV 回放不支持倍速和跳播） |
| 功能 | 直播、录像列表与回放、时间轴跳播、倍速、暂停、对讲、截图、本地录像、下载、音量、全屏 |
| 优点 | 出图快、延时低；支持 H.264/H.265、硬解；加密传输 |
| 兼容 | Chrome 85+、Firefox 82.0.3+（依赖浏览器 WebAssembly 支持）；音频 G.711 / AAC |

## 最小接入

```html
<div id="player" style="width: 640px; height: 360px"></div>
<script src="/JWebPlayer.bundle.js"></script>
<script>
  const webplayer = new JWebPlayer({
    container: document.getElementById('player'), // 必须是 div
    prefixPath: '/', // SDK 文件所在目录
  })
  webplayer.on('codec_loaded', async () => {
    await webplayer.Play({ url: 'wss://...' }) // 按 URL 自动区分直播 / 回放
    webplayer.SetVolume(1) // SetVolume 要在 Play 之后调，播放前还没有播放器
  })
  // 停止：webplayer.Stop()
</script>
```

> **注意：`public/` 下就是 SDK 文件，需要整体引入自己的项目。** `JWebPlayer.bundle.js`、`decoder.wasm` 等全部是 websdk 的 SDK 文件（闭源，不是本 Demo 的页面源码）；接入时把 `public/` 下的文件整体复制到自己的项目并随站点一起发布，只引 `JWebPlayer.bundle.js` 一个文件不够。

完整接口与事件见 [`websdk使用说明.md`](websdk使用说明.md)，页面实现见 [`src/views/PrivatePage.vue`](src/views/PrivatePage.vue)。

## 接入要点

- `public/` 下的 `JWebPlayer.bundle.js`、`decoder.wasm` 等是 websdk 的 SDK 文件，接入自己的项目时要整体复制过去（不要只拿 `JWebPlayer.bundle.js`），部署到站点根目录，并通过 `prefixPath` 指向该目录。
- 一个实例同时负责直播、回放、对讲、下载，不要多建。
- `codec_loaded` 事件触发前，直播、回放、对讲都不可用。
- `SetVolume` 要在 `Play()` 之后设置：SDK 播放前没有播放器，且不缓存音量，音频渲染器建好后增益会回到 1.0（Demo 在播放开始后短时间重复设置几次）。`SetMicVolume(0.8)` 同理，要在 `talk_started` 之后调用。
- 直播模式调用 `Stop()` 会连带关闭对讲；回放模式调用 `Stop()` 不会停止下载，需要另外调 `StopDownload()`。
- 开放平台取址不要由浏览器直连开放平台域名。页面只请求同源 `/webplayer`，由服务端转发；正式项目由自己的后端保存 AccessToken 并代为取址，只把播放地址交给页面。说明见下方「浏览器不要直连 OpenAPI」。
- 开放平台返回的播放地址 180 秒内有效，过期需重新获取。
- 点击「开始对讲」「下载」时自动调开放平台取对讲地址、当前录像的下载地址；手动输入回放地址播放时无法下载。
- 录像列表时间按浏览器本地时区解析，默认设备与浏览器在同一时区。

## 代码导读

| 文件 | 作用 |
|------|------|
| `src/views/PrivatePage.vue` | 私协页：websdk 初始化、事件订阅、直播 / 回放 / 对讲 / 下载 / 截图 / 录像 |
| `src/components/StreamSourceBar.vue` | 直播取址、对讲取址：调开放平台取实时播放地址和对讲地址 |
| `src/components/RecordSourceBar.vue` | 回放取址：查录像列表、按录像起止时间取回放地址和下载地址 |
| `src/components/RecordTimeline.vue` | 回放时间轴（封装 `src/utils/JtimeLine.js`），拖动跳播 |
| `src/utils/credentials.js` | AccessToken / 设备 SN / 通道 ID，存在浏览器 `localStorage` |

用到的开放平台接口（POST，`X-Token` 鉴权）：

- [`get_realtime_url_standard`](https://open.cloudsee.com/doc/docs/openAPI/media/get_realtime_url_standard)：直播地址。高清 = 主码流（`streamId` 0），标清 = 次码流（`streamId` 1）
- [`get_voice_url_standard`](https://open.cloudsee.com/doc/docs/openAPI/media/get_voice_url_standard)：对讲地址（`wss`）
- [`get_record_list`](https://open.cloudsee.com/doc/docs/openAPI/media/record/get_record_list)：录像列表（本 Demo 只取第一页，最多 500 条）
- [`get_playback_standard_url_bytime`](https://open.cloudsee.com/doc/docs/openAPI/media/record/get_playback_standard_url_bytime)：回放地址
- [`get_download_standard_url_bytime`](https://open.cloudsee.com/doc/docs/openAPI/media/record/get_download_standard_url_bytime)：录像下载地址（`wss`）

## 本地运行

需要 Node.js 20.19+ 或 22.12+（Vite 8 的 engines 要求）。

```bash
npm install
npm run dev
```

构建并预览（`npm run preview` 端口默认 4173）：

```bash
npm run build
npm run preview
```

播放地址可以手填。顶栏「获取地址」会带 AccessToken、设备 SN、通道 ID 请求**本站同源**的 `/webplayer/...`，结果填回输入框。页面代码里没有开放平台域名。

### 浏览器不要直连 OpenAPI

取直播地址、对讲地址、录像列表、回放地址、下载地址都要带 `X-Token`。本 Demo 能在页面上点「获取地址」，是因为请求先打到同源 `/webplayer`，再由服务端转到 openAPI：

- `npm run dev`：Vite 把 `/webplayer` 转到 `OPENAPI_PROXY_TARGET`（未配置时是 `https://apitest.cloudsee.com:6443`），并去掉这个前缀。代理目标只在开发进程里使用，不会打进前端包。
- `npm run build` 后 `npm run preview` 仍沿用这条代理（Vite 的 `preview.proxy` 默认继承 `server.proxy`）。把 `dist/` 部署到纯静态服务器 / nginx 后代理就没了，「获取地址」请求会失败；若仍要用本 Demo 演示取址，需要自己把 `/webplayer` 反代到 openAPI 并去掉前缀。

换成自己的环境：

```bash
cp .env.example .env
# 编辑 OPENAPI_PROXY_TARGET
```

正式项目不要照搬页面里的 `fetch('/webplayer/...')` 和 `X-Token`。开放平台当前对跨域预检返回 `Access-Control-Allow-Origin: *`，浏览器直接 POST 开放平台域名在技术上可以通，但 AccessToken 会出现在前端代码或 `localStorage` 里，打开页面的人都能拿去调用开放平台。应由自己的后端保存 Token、代为取址，只把播放地址交给页面。本 Demo 把 Token 存在本机浏览器 `localStorage`，只为了本地演示，不要写进代码或提交到仓库。

`/webplayer` 前缀、Vite 代理和下面的 nginx 示例只说明**本 Demo 演示时**请求是怎么走出去的：

```nginx
location /webplayer/ {
  proxy_pass https://your-openapi-host/;
  proxy_set_header Host $proxy_host;
}
```

## 只播 FLV / HLS 时

如果业务只考虑播放 FLV 或 HLS，可以参考下面这套开源方案，本仓库不再附带对应页面和库文件。

| 场景 | 方案 | 做法 |
|------|------|------|
| FLV | [mpegts.js](https://github.com/xqq/mpegts.js) | 解封装后走 MSE，交给 `<video>`。硬解优先，失败时提示换浏览器或改用 H.264，不做软解兜底。许可 Apache-2.0。 |
| HLS | [hls.js](https://github.com/video-dev/hls.js) | 解封装后走 MSE，交给 `<video>`。Safari 走原生 HLS。硬解优先，失败时同样明确提示，不做软解兜底。许可 Apache-2.0。 |
| FLV / HLS，且要提高 H.265 能播的概率 | [h265web.js](https://github.com/numberwolf/h265web.js) | 先硬解（WebCodec / MSE），不行再 WASM 软解。覆盖面通常更好，代价是包体、CPU 和发热。许可 CYL_Free-1.0：可嵌入业务商用，禁止把播放器本身单独售卖；非 OSI 标准许可，落地前做法务复核。 |

播放前建议先探测 MSE 是否支持 H.265，并把结果展示给使用者。mpegts.js 与 hls.js 许可干净，适合直接抄进自有产品。

## 许可

- websdk：闭源，随本仓库提供参考集成，使用范围以平台授权为准

本仓库页面源码未单独选择开源许可证。
