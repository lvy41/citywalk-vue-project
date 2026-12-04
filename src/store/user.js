import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { getUserInfoAPI } from '@/api/user'
import { isTokenExpired } from '@/utils/jwt'

export const useUserStore = defineStore('user', () => {

const token = ref('')
const adminToken = ref('')
const userInfo = ref({
  bgImage: ''
})

const isLoggedIn = computed(() => !!token.value)
const isAdminLogin = computed(() => !!adminToken.value)

const setToken = (value) => {
token.value = value
localStorage.setItem('token', value)
}

const setUserInfo = (info) => {
userInfo.value = { ...userInfo.value, ...info }
localStorage.setItem('userInfo', JSON.stringify(userInfo.value))
}

const getToken = () => token.value
const getUserInfo = () => userInfo.value

const setAdminToken = (value) => {
adminToken.value = value
localStorage.setItem('adminToken', value)
}

const getAdminToken = () => adminToken.value

const clearUser = () => {
token.value = ''
adminToken.value = ''
userInfo.value = {
  bgImage: ''
}
localStorage.removeItem('token')
localStorage.removeItem('adminToken')
localStorage.removeItem('userInfo')
}

const logout = () => {
clearUser()
}

const fetchUserInfo = async () => {
try {
const response = await getUserInfoAPI()
setUserInfo(response.data)
return response.data
} catch (error) {
console.error('获取用户信息失败:', error)

throw error
}
}

const init = () => {
let savedToken = localStorage.getItem('token') || ''
let savedAdmin = localStorage.getItem('adminToken') || ''

if (savedToken && isTokenExpired(savedToken)) savedToken = ''
if (savedAdmin && isTokenExpired(savedAdmin)) savedAdmin = ''
token.value = savedToken
adminToken.value = savedAdmin
if (!savedToken) localStorage.removeItem('token')
if (!savedAdmin) localStorage.removeItem('adminToken')
if (!savedToken) localStorage.removeItem('userInfo')
const savedInfo = localStorage.getItem('userInfo')
if (savedInfo) {
userInfo.value = JSON.parse(savedInfo)
}
}

return {
token,
adminToken,
userInfo,
isLoggedIn,
isAdminLogin,
setToken,
setAdminToken,
getToken,
getAdminToken,
setUserInfo,
getUserInfo,
clearUser,
logout,
fetchUserInfo,
init
}
})
