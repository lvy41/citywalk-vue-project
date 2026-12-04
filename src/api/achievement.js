import request from '@/utils/request'

export const getMyAchievementAPI = () => request.get('/achievement/my')

export const wearTitleAPI = (data) => request.post('/achievement/wear', data)
