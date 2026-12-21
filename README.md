# JVS Web 播放参考 Demo

面向开发者的 Web 播放参考（Vite + Vue 3），演示如何对接 websdk：直播、回放、对讲、下载。

## 私协页能做什么

| 项目 | 说明 |
|------|------|
| 地址 | `#/private`（唯一对外展示的页面） |
| 取流协议 | 直播：`wss` / `https_flv` / `hls`；回放：`wss` / `https_flv` |
| 功能 | 直播、录像列表与回放、时间轴跳播、倍速、暂停、对讲、截图、本地录像、下载、音量、全屏 |
| 优点 | 出图快、延时低；支持 H.264/H.265、硬解；加密传输 |
| 兼容 | Chrome 85+、Firefox 82.0.3+（依赖浏览器 WebAssembly 支持）；音频 G.711 / AAC |

## 最小接入

```html
<div id="player" style="width: 640px; height: 360px"></div>
<script src="/websdk/JWebPlayer.bundle.js"></script>
<script>
  const webplayer = new JWebPlayer({
    container: document.getElementById('player'), // 必须是 div
    prefixPath: '/websdk/', // SDK 文件所在目录
  })
  webplayer.on('codec_loaded', async () => {
    webplayer.SetVolume(1)
    await webplayer.Play({ url: 'wss://...' }) // 按 URL 自动区分直播 / 回放
  })
  // 停止：webplayer.Stop()
</script>
```

完整接口与事件见 [`websdk使用说明.md`](websdk使用说明.md)，页面实现见 [`src/views/PrivatePage.vue`](src/views/PrivatePage.vue)。

## 接入要点

- SDK 文件（`public/websdk/` 下全部文件）要整体部署，并通过 `prefixPath` 指向所在目录。
- 一个实例同时负责直播、回放、对讲、下载，不要多建。
- `codec_loaded` 事件触发前，直播、回放、对讲都不可用。
- 每次播放或对讲前重设 `SetVolume`（默认 1.0）和 `SetMicVolume`（默认 0.8），避免页面残留值和 SDK 默认值不一致。
- 直播模式调用 `Stop()` 会连带关闭对讲；回放模式调用 `Stop()` 不会停止下载，需要另外调 `StopDownload()`。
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

需要 Node.js 20+。

```bash
npm install
npm run dev
```

播放地址可以手填。顶栏「获取地址」会带 AccessToken、设备 SN、通道 ID 请求平台 openAPI，结果填回输入框。Token 只保存在本机浏览器 `localStorage`，不要写进代码或提交到仓库。

`/webplayer` 反代只为了在本 Demo 里演示浏览器如何请求开放平台接口（取实时地址、录像列表、回放地址）。开发服务器把页面上的 `/webplayer` 转到平台 openAPI，并去掉这个前缀；默认测试环境是 `https://apitest.cloudsee.com:6443`。换成自己的环境：

```bash
cp .env.example .env
# 编辑 OPENAPI_PROXY_TARGET
```

实际项目不要照搬这条反代。开放平台请求应按自己的网关、鉴权和路径来发，本 Demo 的 `/webplayer` 前缀、`vite` 代理和下面的 nginx 示例都只说明演示时请求是怎么走出去的。

`npm run build` 之后没有开发代理。若只是把本 Demo 静态部署出来继续演示，需要自行把 `/webplayer` 反代到 openAPI，并去掉这个前缀，例如：

```nginx
location /webplayer/ {
  proxy_pass https://your-openapi-host/;
  proxy_set_header Host $proxy_host;
}
```

## 其他参考页（未上线）

FLV（mpegts.js）、HLS（hls.js）、h265web.js 对照页和说明页的源码仍在 `src/views/` 供参考，但没有挂到路由上，需要的话自己在 `src/router/index.js` 里注册。

## 许可

- websdk：闭源，随本仓库提供参考集成，使用范围以平台授权为准
- mpegts.js、hls.js（仅参考页使用）：Apache-2.0
- h265web.js（仅参考页使用）：CYL_Free-1.0，原文在 `licenses/h265web.js/`。可嵌入业务，禁止把本项目单独当作播放器商品售卖

本仓库页面源码未单独选择开源许可证。说明页源码 `src/views/AboutPage.vue` 有更完整的对比。
