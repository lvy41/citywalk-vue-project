import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './APP.vue'
import router from './router'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'

import * as ElementPlusIconsVue from '@element-plus/icons-vue'

import { useUserStore } from '@/store/user'

window._AMapSecurityConfig = {
  securityJsCode: import.meta.env.VITE_AMAP_SECRET
}

const app = createApp(App)
const pinia = createPinia()
app.use(pinia)
app.use(router)
app.use(ElementPlus)

for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

const userStore = useUserStore()
userStore.init()

app.mount('#app')
