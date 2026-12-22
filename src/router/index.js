import { createRouter, createWebHashHistory } from 'vue-router'

const routes = [
  { path: '/', redirect: '/private' },
  {
    path: '/private',
    name: 'private',
    component: () => import('../views/PrivatePage.vue'),
    meta: { title: 'websdk' },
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
