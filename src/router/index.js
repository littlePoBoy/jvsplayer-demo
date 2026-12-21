import { createRouter, createWebHashHistory } from 'vue-router'

// 当前只对外展示私协页；FLV / HLS / h265web.js 对照页与说明页源码保留在 src/views/ 供参考，未注册路由。
const routes = [
  { path: '/', redirect: '/private' },
  {
    path: '/private',
    name: 'private',
    component: () => import('../views/PrivatePage.vue'),
    meta: { title: '私协（websdk）' },
  },
  { path: '/:pathMatch(.*)*', redirect: '/private' },
]

const router = createRouter({
  // hash 路由：构建产物可直接静态部署（内网 nginx / 任意相对路径），无需服务端 rewrite。
  history: createWebHashHistory(),
  routes,
})

router.afterEach((to) => {
  document.title = `${to.meta.title} · JVS Web 播放参考 Demo`
})

export default router
