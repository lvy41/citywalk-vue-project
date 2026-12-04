import request from "@/utils/request"

export function getAreaTreeAPI() {
  return request({
    url: "/area/tree",
    method: "get"
  })
}

export function getCityListAPI() {
  return request({
    url: "/city/list",
    method: "get"
  })
}

export function getMapPoints(params) {
  return request({
    url: "/map/points",
    method: "get",
    params
  })
}

export function getNearRoute(params) {
  return request({
    url: "/map/nearRoute",
    method: "get",
    params
  })
}

export function getRoutePath(routeId) {
  return request({
    url: "/map/routePath",
    method: "get",
    params: { routeId }
  })
}
