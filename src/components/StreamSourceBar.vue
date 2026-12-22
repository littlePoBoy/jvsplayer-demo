<script setup>
import { computed, ref, watch } from 'vue'
import { token, deviceSn, channelId } from '../utils/credentials.js'

// 平台取流控件（各直播页顶栏共用 UI 骨架）：
// Token / 设备SN / 通道ID / 高标清 → openAPI get_realtime_url_standard 取播放地址。
// 「获取地址」把结果通过 v-model:url 交给父页面填入播放地址输入框；地址框也可手动填写，播放取当前输入值。
// 文档：https://open.cloudsee.com/doc/docs/openAPI/media/get_realtime_url_standard
// 高清=主码流 streamId 0、标清=次码流 streamId 1；返回地址 180 秒有效，过期需重新「获取地址」。
const props = defineProps({
  protocolType: { type: String, required: true }, // http_flv | https_flv | wss | hls | rtmp
  protocolOptions: { type: Array, default: () => [] }, // 非空时在「获取地址」前渲染协议下拉框
})
const emit = defineEmits(['play'])

const OPENAPI_BASE_URL = __OPENAPI_BASE_URL__.replace(/\/+$/, '')
const ENDPOINT = `${OPENAPI_BASE_URL}/v1/api/device/video/get_realtime_url_standard`
// 对讲取址：https://open.cloudsee.com/doc/docs/openAPI/media/get_voice_url_standard
const VOICE_ENDPOINT = `${OPENAPI_BASE_URL}/v1/api/device/video/get_voice_url_standard`

const quality = ref(0) // 0=高清(主码流) 1=标清(次码流)
const selectedProtocol = ref(props.protocolType)
const playUrl = defineModel('url', { default: '' })
const hasUrl = computed(() => !!playUrl.value.trim())
const fetchError = ref('')

watch(
  () => props.protocolType,
  (value) => {
    selectedProtocol.value = value
  },
)

// 请求 openAPI 取地址，成功返回 data.url，失败返回 ''（错误写入 fetchError 展示在顶栏）
async function requestUrl(endpoint, body) {
  fetchError.value = ''
  const sn = deviceSn.value.trim()
  const channel = Number(channelId.value)
  if (!token.value.trim() || !sn || channelId.value.trim() === '' || !Number.isInteger(channel) || channel < 0) {
    fetchError.value = '请填写 Token、设备 SN、通道 ID'
    return ''
  }
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Token': token.value.trim() },
      body: JSON.stringify({ deviceSn: sn, channelId: channel, ...body }),
    })
    const data = await res.json()
    if (data.code === 1000 && data.data?.url) {
      return data.data.url
    }
    fetchError.value = `取址失败：${data.code} ${data.msg}`
  } catch (err) {
    fetchError.value = `取址失败：${err.message}`
  }
  return ''
}

async function fetchUrl() {
  playUrl.value = ''
  playUrl.value = await requestUrl(ENDPOINT, { streamId: quality.value, protocolType: selectedProtocol.value })
  return playUrl.value
}

// 对讲地址：websdk 对讲走 wss
function fetchTalkUrl() {
  return requestUrl(VOICE_ENDPOINT, { protocolType: 'wss' })
}

// 播放取址：地址框有值直接用（可为手动输入或 180 秒内取到的地址），为空才兜底取一次
async function ensureUrl() {
  return playUrl.value.trim() || (await fetchUrl())
}

function emitPlay() {
  if (hasUrl.value) {
    emit('play')
  }
}

defineExpose({ ensureUrl, fetchTalkUrl })
</script>

<template>
  <!-- display:contents 包裹：子项直接参与 page-top 的 flex 排布；单根结构供 v-show 隐藏（保持挂载，切直播/回放不丢输入与取址结果） -->
  <div class="stream-source">
    <input
      v-model="token"
      class="input source-token"
      type="text"
      placeholder="平台 AccessToken"
      @keyup.enter="emitPlay"
    />
    <input
      v-model="deviceSn"
      class="input source-sn"
      type="text"
      placeholder="设备 SN"
      @keyup.enter="emitPlay"
    />
    <input
      v-model="channelId"
      class="input source-channel"
      type="text"
      inputmode="numeric"
      placeholder="通道 ID"
      @keyup.enter="emitPlay"
    />
    <div class="quality-toggle">
      <button type="button" class="btn seg-btn" :class="{ 'seg-active': quality === 0 }" @click="quality = 0">高清</button>
      <button type="button" class="btn seg-btn" :class="{ 'seg-active': quality === 1 }" @click="quality = 1">标清</button>
    </div>
    <select v-if="protocolOptions.length" v-model="selectedProtocol" class="select">
      <option v-for="opt in protocolOptions" :key="opt" :value="opt">{{ opt }}</option>
    </select>
    <button class="btn" type="button" @click="fetchUrl">获取地址</button>
    <span v-if="fetchError" class="url-error fetch-error" :title="fetchError">{{ fetchError }}</span>
  </div>
</template>

<style scoped>
.stream-source {
  display: contents;
}

.source-token {
  flex: 1 1 180px;
  min-width: 180px;
}

.source-sn {
  width: 120px;
}

.source-channel {
  width: 48px;
}

/* 高标清切换：两态分段按钮 */
.quality-toggle {
  display: inline-flex;
}

.seg-btn {
  border-radius: 0;
}

.seg-btn:first-child {
  border-radius: var(--radius) 0 0 var(--radius);
}

.seg-btn:last-child {
  margin-left: -1px;
  border-radius: 0 var(--radius) var(--radius) 0;
}

.seg-active,
.seg-active:hover:not(:disabled) {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: #fff;
}

.fetch-error {
  flex: 0 1 auto;
  max-width: 240px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
}

.url-error {
  color: var(--color-danger);
}
</style>
