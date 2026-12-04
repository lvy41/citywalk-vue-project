import request from '@/utils/request'

export function getRouteDetailAPI(routeId) {
  return request({
    url: '/route/detail',
    method: 'get',
    params: { routeId }
  })
}

export function getUserPublishRouteAPI(){
  return request({
    url:'/route/user-publish',
    method:'get'
  })
}

export function getUserLikeListAPI(){
  return request({
    url:'/route/user-like',
    method:'get'
  })
}

export function likeRouteAPI(routeId){
  return request({
    url:'/route/like',
    method:'post',
    params:{ routeId }
  })
}

export function unlikeRouteAPI(routeId){
  return request({
    url:'/route/like',
    method:'delete',
    params:{ routeId }
  })
}

export function favoriteRouteAPI(routeId) {
  return request({ url: '/route/favorite', method: 'post', params: { routeId } })
}

export function unfavoriteRouteAPI(routeId) {
  return request({ url: '/route/favorite', method: 'delete', params: { routeId } })
}

export function getUserFavoriteListAPI() {
  return request({ url: '/route/user-favorite', method: 'get' })
}

export function getRouteDetailFullAPI(routeId) {
  return request({ url: "/route/detailFull", method: "get", params: { routeId } })
}

export function getRouteListAPI(params) {
  return request({ url: "/route/list", method: "get", params })
}

export function getRouteCommentsAPI(routeId) {
  return request({ url: "/route/comment/list", method: "get", params: { routeId } })
}

export function addRouteCommentAPI(data) {
  return request({ url: "/route/comment", method: "post", data })
}

export function toggleCommentLikeAPI(commentId) {
  return request({
    url: '/route/comment/like',
    method: 'post',
    params: { commentId }
  })
}

export function deleteCommentAPI(commentId) {
  return request({
    url: `/route/comment/${commentId}`,
    method: 'delete'
  })
}

export function deleteMyRouteAPI(routeId) {
  return request({
    url: `/route/${routeId}`,
    method: 'delete'
  })
}
