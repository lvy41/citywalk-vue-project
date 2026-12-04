import request from '@/utils/request'

export const submitCheckinAPI = (data) => request.post('/checkin/submit', data)

export const getCheckinStatusAPI = (routeId) => request.get('/checkin/status', { params: { routeId } })

export const getMyCheckinAPI = () => request.get('/checkin/my')

export const getTrophyAPI = () => request.get('/checkin/trophy')

export const deleteMyCheckinRouteAPI = (routeId) => request.delete('/checkin/route', { params: { routeId } })

export const createMyCheckinRouteAPI = (sourceRouteId) => request.post('/checkin/route/create', { sourceRouteId })

export const getMyCheckinRoutesAPI = () => request.get('/checkin/route/my')

export const checkinRoutePointAPI = (id, index, image, lng, lat, demo) => request.post(`/checkin/route/${id}/point`, { index, image: image || null, lng: lng ?? null, lat: lat ?? null, demo: !!demo })

export const getTrashRoutesAPI = () => request.get('/checkin/route/trash')

export const restoreRouteAPI = (id) => request.put(`/checkin/route/${id}/restore`)

export const destroyRouteAPI = (id) => request.delete(`/checkin/route/${id}/destroy`)
