import request from '@/utils/request'

export function loginAPI(data) {
  return request({
    url: '/user/login',
    method: 'post',
    data
  })
}

export function sendEmailCodeAPI(data) {
  return request({
    url: '/user/email-code',
    method: 'post',
    data
  })
}

export function registerAPI(data) {
  return request({
    url: '/user/register',
    method: 'post',
    data
  })
}

export function forgotPasswordAPI(data) {
  return request({
    url: '/user/forgot-password',
    method: 'post',
    data
  })
}

export function getUserInfoAPI() {
  return request({
    url: '/user/info',
    method: 'get'
  })
}

export function updateUserInfoAPI(data) {
  return request({
    url: '/user/update',
    method: 'put',
    data
  })
}

export function changePasswordAPI(data) {
  return request({
    url: '/user/password',
    method: 'put',
    data
  })
}

export function cancelAccountAPI(data) {
  return request({
    url: '/user/cancel',
    method: 'post',
    data
  })
}

export function getUserProfileAPI(userId) {
  return request({ url: `/user/profile/${userId}`, method: 'get' })
}

export function searchUserAPI(keyword) {
  return request({ url: '/user/search', method: 'get', params: { keyword } })
}

export function getUserRoutesAPI(userId) {
  return request({ url: `/user/${userId}/routes`, method: 'get' })
}
