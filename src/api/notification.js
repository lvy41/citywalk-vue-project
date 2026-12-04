import request from '@/utils/request'

export function getInteractionNotificationsAPI() {
  return request({ url: '/notification/interactions', method: 'get' })
}

export function getSystemNotificationsAPI() {
  return request({ url: '/notification/system', method: 'get' })
}
