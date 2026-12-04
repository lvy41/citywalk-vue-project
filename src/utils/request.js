import axios from 'axios'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/store/user'
import { isTokenExpired } from '@/utils/jwt'
import { getApiBase } from '@/utils/apiBase'

const isAdminRequest = (url = '') =>
  url.includes('/admin/')
  || url.startsWith('/tag/add') || url.startsWith('/tag/update') || url.startsWith('/tag/delete')
  || url.startsWith('/city/add') || url.startsWith('/city/update') || url.startsWith('/city/delete')

function handleAdminExpired(msg) {
  const hadToken = localStorage.getItem('adminToken')
  localStorage.removeItem('adminToken')
  if (hadToken) {
    ElMessage.error(msg || '管理员登录已过期，请重新登录')
  }
  if (!window.location.pathname.startsWith('/adminlogin')) {
    window.location.href = '/adminlogin'
  }
}

const request = axios.create({

  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
})

request.interceptors.request.use(
  (config) => {
    const userStore = useUserStore()

    config.baseURL = getApiBase()

    const url = config.url || ''
    const isAdminApi = url.startsWith('/admin/')
      || url.startsWith('/tag/add') || url.startsWith('/tag/update') || url.startsWith('/tag/delete')
      || url.startsWith('/city/add') || url.startsWith('/city/update') || url.startsWith('/city/delete')
    let token = isAdminApi
      ? (localStorage.getItem('adminToken') || userStore.token)
      : userStore.token

    if (token && isTokenExpired(token)) {
      if (isAdminApi) {
        localStorage.removeItem('adminToken')
        userStore.adminToken = ''
      } else {
        localStorage.removeItem('token')
        localStorage.removeItem('userInfo')
        userStore.token = ''
      }
      token = ''
    }

    const skipUrls = [
      '/user/login',
      '/user/register',
      '/user/forgot-password',
      '/user/email-code',
      '/admin/login',
      '/route/list',
      '/route/detail',
      '/map/points',
      '/map/nearRoute',
      '/map/routePath',
      '/tag/list',
      '/city/list',
      '/area/tree',
      '/area/provinceList',
      '/area/cityListByProvince',
      '/area/districtListByCity',
      '/user/search',
      '/user/profile/'
    ]
    const isSkipApi = skipUrls.some(path => url.split('?')[0] === path)

    if (isAdminApi) {
      if (url !== '/admin/login' && token) {
        config.headers.Authorization = `Bearer ${token}`
      }
    } else if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    console.error('请求错误:', error)
    return Promise.reject(error)
  }
)

request.interceptors.response.use(
  (response) => {
    const resBody = response.data
    const { code, data, msg, message } = resBody
    const text = msg || message

    const reqUrl = response.config.url || ''
    if (isAdminRequest(reqUrl)) {
      if (code === 200 || code === 0) {
        return resBody
      }
      if (code === 401 || code === 403) {
        handleAdminExpired(text || '管理员权限校验失败，请重新登录后台')
        return { code, msg: text, data: [] }
      }
      console.warn('后台接口报错:', text)
      return { code, msg: text, data: [] }
    }

    if (code === 200 || code === 0) {
      return resBody
    }
    ElMessage.error(text || '请求失败')
    const err = new Error(text || '请求失败')
    err.bizMsg = text
    return Promise.reject(err)
  },
  (error) => {

    const cfg0 = error.config || {}
    if (!error.response && (cfg0.method || '').toLowerCase() === 'get' && !cfg0.__retried) {
      cfg0.__retried = true
      return new Promise(r => setTimeout(r, 1200)).then(() => request(cfg0))
    }

    if (error.response) {
      const { status, data } = error.response
      const reqUrl = error.config?.url || ''

      if (isAdminRequest(reqUrl) && (status === 401 || status === 403)) {
        handleAdminExpired(status === 403 ? '当前登录没有后台管理权限，请用管理员账号重新登录' : '未登录或登录已过期')
        return { code: status, msg: '未登录或无权访问', data: [] }
      }

      switch (status) {
        case 401: {
          ElMessage.error('登录已过期，请重新登录')
          const userStore = useUserStore()
          userStore.logout()
          localStorage.removeItem('adminToken')
          window.location.href = '/login'
          break
        }
        case 403:
          ElMessage.error('没有权限访问该资源')
          break
        case 404:
          ElMessage.error('请求的资源不存在')
          break
        case 500:
          ElMessage.error('服务器错误，请稍后重试')
          break
        default:
          ElMessage.error(data?.msg || '请求失败')
      }
    } else {
      ElMessage.error(error.message || '网络连接失败')
    }
    return Promise.reject(error)
  }
)

export default request
