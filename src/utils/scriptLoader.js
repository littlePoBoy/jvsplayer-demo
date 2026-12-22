/**
 * 按需加载外部全局脚本（JWebPlayer.bundle.js）。
 * 用时才插入 script 标签，不预加载进 index.html 全局入口。
 */

const loadedScripts = new Map()

export function loadScript(src) {
  if (loadedScripts.has(src)) {
    return loadedScripts.get(src)
  }
  const promise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = src
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      loadedScripts.delete(src)
      reject(new Error(`脚本加载失败：${src}`))
    }
    document.head.appendChild(script)
  })
  loadedScripts.set(src, promise)
  return promise
}
