<template>
  <div class="map-page">

    <div id="amap-container" class="amap-container"></div>

    <div class="map-filter-panel" v-if="!detailMode">

      <div class="area-btn" @click="openAreaDrawer">
        {{ selectedAreaLabel || currentAreaLabel || '选择地区' }}
        <el-icon><ArrowDown /></el-icon>
      </div>
      <el-select
        v-model="selectedTag"
        placeholder="标签"
        @change="fetchNearRoute"
        clearable
        size="default"
      >
        <el-option v-for="tag in tagList" :key="tag.id" :label="tag.tagName" :value="tag.tagName" />
      </el-select>
      <el-select
        v-model="radius"
        size="default"
        :disabled="!!selectedCityId"
        @change="fetchNearRoute"
      >
        <el-option label="1km" :value="1000"></el-option>
        <el-option label="3km" :value="3000"></el-option>
        <el-option label="5km" :value="5000"></el-option>
      </el-select>
    </div>

	<div v-if="fromDetail" class="map-back" @click="goBackToDetail">
	  <el-icon><ArrowLeft /></el-icon>
	  <span>返回路线</span>
	</div>

    <el-drawer
      v-model="areaDrawerVisible"
      direction="btt"
      size="85%"
      :close-on-click-modal="true"
      destroy-on-close
    >
      <template #header>
        <div class="drawer-header">
          <span @click="cancelArea">取消</span>
          <span class="title">选择地区</span>
          <span @click="confirmArea">确定</span>
        </div>
      </template>

      <div class="area-picker">
        <div class="area-breadcrumb">
          <span :class="{ current: areaLevel === 0 }" @click="backToLevel(0)">省份</span>
          <template v-if="tempProvince">
            <span class="sep">›</span>
            <span :class="{ current: areaLevel === 1 }" @click="backToLevel(1)">{{ tempProvince.label }}</span>
          </template>
          <template v-if="tempCity">
            <span class="sep">›</span>
            <span :class="{ current: areaLevel === 2 }" @click="backToLevel(2)">{{ tempCity.label }}</span>
          </template>
        </div>

        <div class="area-body">
          <div class="area-list" ref="areaListRef">
            <div
              v-for="group in groupedLevelList"
              :key="group.letter"
              class="area-group"
              :ref="el => { if (el) letterRefMap[group.letter] = el }"
            >
              <div class="area-group-letter">{{ group.letter }}</div>
              <div
                v-for="item in group.list"
                :key="item.id"
                class="area-row"
                :class="{ active: isLevelActive(item) }"
                @click="pickAreaItem(item)"
              >
                <span class="area-row-name">{{ item.label }}</span>
                <el-icon v-if="hasChildren(item)" class="area-row-arrow"><ArrowRight /></el-icon>
                <el-icon v-else-if="isLevelActive(item)" class="area-row-check"><Check /></el-icon>
              </div>
            </div>
            <div v-if="currentLevelList.length === 0" class="area-empty">
              {{ areaLevel === 0 ? '暂无省份数据' : '该地区暂无下级区县，可直接点“确定”' }}
            </div>
          </div>

          <div
            class="area-index"
            @touchstart.stop.prevent="onIndexTouch"
            @touchmove.stop.prevent="onIndexTouch"
            @touchend.stop="onIndexTouchEnd"
            @touchcancel.stop="onIndexTouchEnd"
          >
            <span
              v-for="letter in levelLetters"
              :key="letter"
              @click.stop="scrollToLetter(letter)"
            >{{ letter }}</span>
          </div>
        </div>

      </div>
    </el-drawer>

    <div class="detail-route-bar" v-if="detailMode">
      <div class="drb-name">{{ detailRouteName || '路线点位' }}</div>
      <div class="drb-meta">共 {{ detailPoints.length }} 个点位 · 当前第 {{ detailPointIndex + 1 }} 个</div>
    </div>

    <div
      class="route-list-panel"
      :class="{ collapsed: panelCollapsed }"
      v-if="!detailMode && nearRouteList.length > 0"
    >
      <div class="panel-title" @click="togglePanel">
        <span class="panel-title-text">{{ panelTitle }}</span>
        <span class="panel-title-right">
          <span class="panel-count">{{ nearRouteList.length }} 条</span>
          <el-icon class="panel-toggle"><ArrowDown /></el-icon>
        </span>
      </div>
      <div class="panel-body" v-show="!panelCollapsed">
        <div class="panel-hint" v-if="panelHint">{{ panelHint }}</div>
        <div class="panel-hint" v-if="listTruncated">
          共 {{ nearRouteList.length }} 条，仅展示前 {{ visibleRoutes.length }} 条；选择地区可精确查看
        </div>
        <div
          class="route-item"
          :class="{ active: selectedRouteId === item.id }"
          v-for="item in visibleRoutes"
          :key="item.id"
          @click="selectRoute(item)"
        >
          <div class="route-head">
            <div class="route-name">{{ item.routeName }}</div>
            <span class="route-link" @click.stop="goRouteDetail(item.id)">详情 ›</span>
          </div>
          <div class="route-meta">
            {{ item.city }} · {{ item.duration }} · {{ item.distance }}
          </div>
        </div>
        <div class="panel-foot" v-if="selectedRouteId">
          已在地图展开该路线，点击地图上的数字地标可进入详情
        </div>
      </div>
    </div>
    <div class="route-list-panel empty-panel" v-else-if="!detailMode">
      <div class="empty-tip">{{ locating ? '正在定位…' : (loadingRoute ? '正在加载路线…' : emptyTip) }}</div>
    </div>

    <div class="location-btn" :class="{ locating }" @click="getCurrentLocation" v-if="!detailMode">
      <el-icon><Location /></el-icon>
    </div>
    <div class="refresh-btn" @click="refreshNearRoute" v-if="!detailMode">
      <el-icon><Refresh /></el-icon>
    </div>

    <div class="tab-bar">
      <div class="tab-item" :class="{active: $route.path === '/home'}" @click="$router.push('/home')">
        <div class="tab-icon">🏠</div>
        <div class="tab-text">首页</div>
      </div>
      <div class="tab-item" :class="{active: $route.path === '/map'}" @click="$router.push('/map')">
        <div class="tab-icon">🗺</div>
        <div class="tab-text">探索地图</div>
      </div>
      <div class="tab-item" :class="{active: $route.path === '/publish'}" @click="$router.push('/publish')">
        <div class="tab-icon">✏️</div>
        <div class="tab-text">发布路线</div>
      </div>
      <div class="tab-item" :class="{active: $route.path === '/record'}" @click="$router.push('/record')">
        <div class="tab-icon">📝</div>
        <div class="tab-text">打卡记录</div>
      </div>
      <div class="tab-item" :class="{active: $route.path === '/my'}" @click="$router.push('/my')">
        <div class="tab-icon">👤</div>
        <div class="tab-text">我的</div>
      </div>
    </div>
    <div class="blank-bottom"></div>
  </div>
</template>

<script setup>
import { pinyin } from 'pinyin-pro'
import { ref, onMounted, onUnmounted, nextTick, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Location, Refresh, ArrowDown, ArrowRight, Check } from '@element-plus/icons-vue'
import { load } from '@amap/amap-jsapi-loader'
import request from '@/utils/request'

const route = useRoute()
const router = useRouter()
let map = null
let geocoder = null
let AMap = null
let routeOverlays = []
let myLocationMarker = null

const routePointsCache = {}

const detailRouteName = ref('')
const detailPoints = ref([])
const detailPointIndex = ref(0)

const areaDrawerVisible = ref(false)

const areaLevel = ref(0)
const tempProvince = ref(null)
const tempCity = ref(null)
const tempDistrict = ref(null)

const selectedArea = ref(null)
const areaOptions = ref([])
const selectedTag = ref(null)
const tagList = ref([])
const nearRouteList = ref([])
const radius = ref(3000)
const currentLng = ref(null)
const currentLat = ref(null)

const selectedRouteId = ref(null)

const located = ref(false)
const locating = ref(false)

const locateFailed = ref(false)

const districtFallback = ref(false)

const currentAreaLabel = ref('')
const nearbyAreaIds = ref(null)
const cityFallback = ref(false)

const panelCollapsed = ref(false)
const togglePanel = () => {
  panelCollapsed.value = !panelCollapsed.value
}

const loadingRoute = ref(false)

const sortByPinyin = (list = []) =>
  [...list].sort((a, b) => String(a.label || '').localeCompare(String(b.label || ''), 'zh-Hans-CN'))

const hasChildren = (item) => !!(item && item.children && item.children.length)

const currentLevelList = computed(() => {
  if (areaLevel.value === 0) return sortByPinyin(areaOptions.value)
  if (areaLevel.value === 1) return sortByPinyin(tempProvince.value?.children || [])
  if (areaLevel.value === 2) return sortByPinyin(tempCity.value?.children || [])
  return []
})

const getInitial = (name = '') => {
  const first = pinyin(name.trim().slice(0, 2), { pattern: 'first', toneType: 'none', type: 'array' })[0] || ''
  const letter = first.charAt(0).toUpperCase()
  return /[A-Z]/.test(letter) ? letter : '#'
}

const groupedLevelList = computed(() => {
  const groups = {}
  currentLevelList.value.forEach(item => {
    const letter = getInitial(item.label)
    if (!groups[letter]) groups[letter] = []
    groups[letter].push(item)
  })
  return Object.keys(groups).sort().map(letter => ({ letter, list: groups[letter] }))
})

const levelLetters = computed(() => groupedLevelList.value.map(g => g.letter))

const letterRefMap = {}
const areaListRef = ref(null)
const scrollToLetter = (letter) => {
  const el = letterRefMap[letter]
  const list = areaListRef.value
  if (!el || !list) return
  const offset = el.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop
  list.scrollTop = Math.max(0, offset)
}

let lastLetterIdx = -1
const locateByPointerY = (clientY, rect) => {
  const total = levelLetters.value.length
  if (!total) return
  const step = rect.height / total
  const idx = Math.min(total - 1, Math.max(0, Math.floor((clientY - rect.top) / step)))
  if (idx !== lastLetterIdx) {
    lastLetterIdx = idx
    scrollToLetter(levelLetters.value[idx])
  }
}
const onIndexTouch = (e) => {
  const rect = e.currentTarget.getBoundingClientRect()
  locateByPointerY(e.touches[0].clientY, rect)
}
const onIndexTouchEnd = () => {
  lastLetterIdx = -1
}

watch([areaLevel, areaDrawerVisible], () => {
  lastLetterIdx = -1
  nextTick(() => {
    if (areaListRef.value) areaListRef.value.scrollTop = 0
  })
})

const isLevelActive = (item) => {
  if (areaLevel.value === 0) return tempProvince.value?.id === item.id
  if (areaLevel.value === 1) return tempCity.value?.id === item.id
  if (areaLevel.value === 2) return tempDistrict.value?.id === item.id
  return false
}

const tempSelectedArea = computed(() => {
  const ids = []
  if (tempProvince.value) ids.push(tempProvince.value.id)
  if (tempCity.value) ids.push(tempCity.value.id)
  if (tempDistrict.value) ids.push(tempDistrict.value.id)
  return ids.length ? ids : null
})

const resetTempArea = () => {
  tempProvince.value = null
  tempCity.value = null
  tempDistrict.value = null
  areaLevel.value = 0
}

const pickAreaItem = (item) => {
  if (areaLevel.value === 0) {
    tempProvince.value = item
    tempCity.value = null
    tempDistrict.value = null
    areaLevel.value = hasChildren(item) ? 1 : 0
    return
  }
  if (areaLevel.value === 1) {
    tempCity.value = item
    tempDistrict.value = null
    if (hasChildren(item)) {
      areaLevel.value = 2
    }
    return
  }
  if (areaLevel.value === 2) {
    tempDistrict.value = item
  }
}

const backToLevel = (level) => {
  if (level === 0) {
    tempProvince.value = null
    tempCity.value = null
    tempDistrict.value = null
    areaLevel.value = 0
    return
  }
  if (level === 1 && tempProvince.value) {
    tempCity.value = null
    tempDistrict.value = null
    areaLevel.value = 1
    return
  }
  if (level === 2 && tempCity.value) {
    tempDistrict.value = null
    areaLevel.value = 2
  }
}

const selectedAreaLabel = computed(() => {
  if (!selectedArea.value?.length || !areaOptions.value.length) return ''
  const ids = selectedArea.value
  const nameArr = []
  const findName = (list, targetIds, depth = 0) => {
    for (const item of list) {
      if (item.id === targetIds[depth]) {
        nameArr.push(item.label)
        if (targetIds[depth + 1] && item.children) {
          findName(item.children, targetIds, depth + 1)
        }
        break
      }
    }
  }
  findName(areaOptions.value, ids)
  return nameArr.join(' / ')
})

const selectedCityId = computed(() => {
  const ids = selectedArea.value
  return ids && ids.length >= 2 ? Number(ids[1]) : null
})
const selectedDistrictId = computed(() => {
  const ids = selectedArea.value
  return ids && ids.length >= 3 ? Number(ids[2]) : null
})
const areaNameParts = computed(() => selectedAreaLabel.value.split(' / '))
const selectedCityLabel = computed(() => {
  const parts = areaNameParts.value
  return parts.length >= 2 ? parts[1] : (parts[0] || '')
})
const selectedDistrictLabel = computed(() => {
  const parts = areaNameParts.value
  return parts.length >= 3 ? parts[2] : ''
})

const isCityMode = computed(() => !!selectedCityId.value)

const LIST_LIMIT = 20
const DRAW_LIMIT = 12
const visibleRoutes = computed(() => nearRouteList.value.slice(0, LIST_LIMIT))
const listTruncated = computed(() => nearRouteList.value.length > LIST_LIMIT)

const panelTitle = computed(() => {
  if (selectedDistrictId.value) return `${selectedDistrictLabel.value || '该区县'} · 路线推荐`
  if (selectedCityId.value) return `${selectedCityLabel.value || '该城市'} · 路线推荐`
  if (located.value) {
    if (cityFallback.value) return `${currentAreaLabel.value || '当前所在地'} · 路线推荐`
    return `我附近 ${radius.value / 1000}km 路线`
  }
  return '全部路线'
})

const panelHint = computed(() => {
  if (districtFallback.value) {
    return `${selectedDistrictLabel.value}暂无专属路线，已展示${selectedCityLabel.value}全部路线`
  }
  if (isCityMode.value) {
    return '点任意路线可在地图上展开轨迹与地标'
  }
  if (cityFallback.value) {
    return `附近 ${radius.value / 1000}km 内暂无路线，已展示你所在城市的路线`
  }
  if (located.value) {
    return '已定位到你的位置，也可点“选择地区”切换城市'
  }
  return '未获取到定位，当前展示全部路线，可点右下角定位或选择地区'
})

const emptyTip = computed(() => {
  if (selectedDistrictId.value) return `${selectedDistrictLabel.value}暂无路线数据`
  if (selectedCityId.value) return `${selectedCityLabel.value}暂无路线数据，换个城市或叠加标签试试`
  if (located.value && cityFallback.value) return `${currentAreaLabel.value || '当前城市'}暂无路线数据，试试选择其他地区`
  if (located.value) return `附近 ${radius.value / 1000}km 内暂无路线，试试放大半径`
  if (locateFailed.value) return '定位未成功，可点右下角重新定位或选择地区'
  return '暂无路线数据'
})

const openAreaDrawer = () => {
  tempProvince.value = null
  tempCity.value = null
  tempDistrict.value = null
  areaLevel.value = 0

  const ids = selectedArea.value
  if (ids && ids.length) {
    const province = areaOptions.value.find(item => item.id === ids[0])
    if (province) {
      tempProvince.value = province
      areaLevel.value = hasChildren(province) ? 1 : 0
      const city = ids[1] ? (province.children || []).find(item => item.id === ids[1]) : null
      if (city) {
        tempCity.value = city
        const district = ids[2] ? (city.children || []).find(item => item.id === ids[2]) : null
        if (district) {
          tempDistrict.value = district
          areaLevel.value = 2
        } else if (hasChildren(city)) {
          areaLevel.value = 2
        }
      }
    }
  }
  areaDrawerVisible.value = true
}

const cancelArea = () => {
  areaDrawerVisible.value = false
}

const confirmArea = () => {
  if (!tempSelectedArea.value) {
    ElMessage.warning('请先选择一个地区')
    return
  }
  selectedArea.value = [...tempSelectedArea.value]
  areaDrawerVisible.value = false
  currentLng.value = null
  currentLat.value = null
  fetchNearRoute()
}

const goRouteDetail = (routeId) => {
  router.push(`/detail/${routeId}`)
}

const loadAreaTree = async () => {
  try {
    const res = await request.get('/area/tree')
    if (res && res.code === 200) {
      const handlerTree = (list) => {
        if (!list || list.length === 0) return
        list.forEach(item => {
          if (item.provinceName) item.label = item.provinceName
          else if (item.cityName) item.label = item.cityName
          else if (item.districtName) item.label = item.districtName
          else item.label = '未知地区'
          if (item.children && item.children.length > 0) {
            handlerTree(item.children)
          }
        })
      }
      handlerTree(res.data)
      areaOptions.value = res.data
    }
  } catch (err) {
    console.error('地区树形加载异常', err)
    ElMessage.error('地区数据加载失败')
  }
}

const loadTagList = async () => {
  try {
    const res = await request.get('/tag/list')
    if (res && res.code === 200) {
      tagList.value = res.data
    }
  } catch (err) {
    console.error('标签加载异常', err)
  }
}

const fetchNearRoute = async () => {
  loadingRoute.value = true
  const params = {}
  if (selectedCityId.value) {
    params.cityId = selectedCityId.value
  } else {
    params.radius = radius.value
    if (currentLng.value != null && currentLat.value != null) {
      params.lng = currentLng.value
      params.lat = currentLat.value
    }
  }
  if (selectedTag.value) {
    params.tag = selectedTag.value
  }

  let list = []
  try {
    const res = await request.get('/map/nearRoute', { params })
    if (res.code === 200) {
      list = res.data || []
    }
  } catch (err) {
    console.error('附近路线接口异常', err)
    list = []
  }

  cityFallback.value = false
  if (!list.length && !selectedCityId.value && located.value
      && nearbyAreaIds.value && nearbyAreaIds.value.length >= 2) {
    try {
      const fbParams = { cityId: nearbyAreaIds.value[1] }
      if (selectedTag.value) fbParams.tag = selectedTag.value
      const fbRes = await request.get('/map/nearRoute', { params: fbParams })
      if (fbRes && fbRes.code === 200 && (fbRes.data || []).length) {
        list = fbRes.data
        cityFallback.value = true
      }
    } catch (err) {
      console.warn('当前城市路线兜底失败', err)
    }
  }

  if (selectedDistrictId.value) {
    const matched = list.filter(r => Number(r.districtId) === selectedDistrictId.value)
    if (matched.length) {
      nearRouteList.value = matched
      districtFallback.value = false
    } else {
      nearRouteList.value = list
      districtFallback.value = list.length > 0
    }
  } else {
    nearRouteList.value = list
    districtFallback.value = false
  }

  panelCollapsed.value = nearRouteList.value.length > 3

  if (!nearRouteList.value.some(r => r.id === selectedRouteId.value)) {
    selectedRouteId.value = null
  }
  if (nearRouteList.value.length === 1) {
    selectedRouteId.value = nearRouteList.value[0].id
  }

  await renderRoutesOnMap()
  loadingRoute.value = false
}

const renderDetailRoute = (points, activeIndex) => {
  if (!map || !AMap) return
  clearMapOverlays()
  const valid = (points || []).filter(p => p.longitude != null && p.latitude != null)
  if (!valid.length) return

  detailPoints.value = valid
  const path = toPath(valid)
  const overlays = []

  if (path.length >= 2) {
    const line = new AMap.Polyline({
      path,
      strokeColor: '#1677ff',
      strokeWeight: 6,
      strokeOpacity: 0.92,
      lineJoin: 'round',
      map,
      zIndex: 70
    })
    routeOverlays.push(line)
    overlays.push(line)
  }

  valid.forEach((p, idx) => {
    const isActive = idx === activeIndex
    const pos = [Number(p.longitude), Number(p.latitude)]
    const marker = new AMap.Marker({
      position: pos,
      map,
      zIndex: isActive ? 130 : 100,
      offset: new AMap.Pixel(isActive ? -16 : -13, isActive ? -16 : -13),
      title: p.pointName,
      content: `<div style="width:${isActive ? 32 : 26}px;height:${isActive ? 32 : 26}px;line-height:${isActive ? 28 : 22}px;text-align:center;border-radius:50%;background:${isActive ? '#ff6b35' : '#1677ff'};color:#fff;font-size:${isActive ? 14 : 12}px;font-weight:600;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3)">${idx + 1}</div>`
    })
    marker.on('click', () => {
      const bubble = new AMap.Text({
        text: `${idx + 1}. ${p.pointName}`,
        position: pos,
        map,
        zIndex: 150,
        offset: new AMap.Pixel(0, -40),
        style: {
          padding: '4px 10px',
          'background-color': '#ffffff',
          border: '1px solid #ffd2bd',
          'border-radius': '12px',
          'font-size': '12px',
          color: '#ff6b35',
          'font-weight': 'bold',
          'box-shadow': '0 2px 6px rgba(0,0,0,0.18)'
        }
      })
      routeOverlays.push(bubble)
    })
    routeOverlays.push(marker)
    overlays.push(marker)
  })

  const active = valid[activeIndex]
  if (active && active.pointName) {
    const label = new AMap.Text({
      text: active.pointName,
      position: [Number(active.longitude), Number(active.latitude)],
      map,
      zIndex: 140,
      offset: new AMap.Pixel(0, -42),
      style: {
        padding: '4px 12px',
        'background-color': '#ff6b35',
        border: 'none',
        'border-radius': '14px',
        'font-size': '12px',
        color: '#ffffff',
        'font-weight': 'bold',
        'box-shadow': '0 2px 8px rgba(255,107,53,.45)'
      }
    })
    routeOverlays.push(label)
    overlays.push(label)
  }

  map.setFitView(overlays, false, [80, 40, 240, 70], 15)
}

const enterDetailRoute = async () => {
  const id = route.query.detailId
  const idx = Number(route.query.pointIndex || 0)
  detailRouteName.value = route.query.routeName || ''
  detailPointIndex.value = idx
  if (!id) return
  try {
    let points = routePointsCache[id]
    if (!points || !points.length) {
      const res = await request.get('/map/routePath', { params: { routeId: id } })
      points = (res && res.code === 200 && Array.isArray(res.data)) ? res.data : []
      routePointsCache[id] = points
    }
    renderDetailRoute(points, idx)
  } catch (e) {
    console.error('路线点位加载失败', e)
    ElMessage.warning('该路线点位加载失败')
  }
}

const detailMode = computed(() => route.query.from === 'detail' && !!route.query.detailId)

const clearMapOverlays = () => {
  routeOverlays.forEach(o => {
    try {
      if (o.remove) o.remove()
      else if (o.setMap) o.setMap(null)
    } catch (e) {

    }
  })
  routeOverlays = []
}

const focusCityOnMap = () => {
  if (!map || !AMap) return
  const name = selectedCityLabel.value
  if (!name) return
  try {
    if (!geocoder) geocoder = new AMap.Geocoder({ city: '全国' })
    geocoder.getLocation(name, (status, result) => {
      if (status === 'complete' && result.geocodes && result.geocodes.length) {
        const lnglat = result.geocodes[0].location
        map.setZoomAndCenter(11, [lnglat.lng, lnglat.lat])
      }
    })
  } catch (e) {
    console.warn('城市定位失败', e)
  }
}

const loadPointsForRoutes = async (routes) => {
  const missing = routes.filter(r => !routePointsCache[r.id])
  if (!missing.length) return
  await Promise.all(missing.map(async r => {
    try {
      const res = await request.get('/map/routePath', { params: { routeId: r.id } })
      routePointsCache[r.id] = (res && res.code === 200 && Array.isArray(res.data)) ? res.data : []
    } catch (e) {
      routePointsCache[r.id] = []
    }
  }))
}

const toPath = (points) => points
  .filter(p => p.longitude != null && p.latitude != null)
  .map(p => [Number(p.longitude), Number(p.latitude)])

const renderRoutesOnMap = async ({ fit = true } = {}) => {
  if (!map || !AMap) return
  clearMapOverlays()

  const list = nearRouteList.value
  if (!list.length) {
    focusCityOnMap()
    return
  }
  const selId = selectedRouteId.value

  const drawList = list.length <= DRAW_LIMIT ? list : list.filter(r => r.id === selId)
  await loadPointsForRoutes(drawList)

  const selectedOverlays = []

  drawList.forEach(r => {
    const points = routePointsCache[r.id] || []
    const path = toPath(points)
    const isSel = r.id === selId

    if (path.length >= 2) {
      const line = new AMap.Polyline({
        path,
        strokeColor: isSel ? '#1677ff' : '#aebccd',
        strokeWeight: isSel ? 6 : 3,
        strokeOpacity: isSel ? 0.95 : 0.55,
        lineJoin: 'round',
        map,
        zIndex: isSel ? 70 : 55,
        cursor: 'pointer'
      })
      line.on('click', () => selectRoute(r))
      routeOverlays.push(line)
      if (isSel) selectedOverlays.push(line)
    } else if (r.startLongitude != null && r.startLatitude != null) {
      const dot = new AMap.Marker({
        position: [Number(r.startLongitude), Number(r.startLatitude)],
        map,
        zIndex: isSel ? 90 : 60,
        offset: new AMap.Pixel(-6, -6),
        content: `<div style="width:12px;height:12px;border-radius:50%;background:${isSel ? '#1677ff' : '#aebccd'};border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.25)"></div>`
      })
      dot.on('click', () => selectRoute(r))
      routeOverlays.push(dot)
      if (isSel) selectedOverlays.push(dot)
    }
  })

  const sel = list.find(r => r.id === selId)
  if (sel) {
    const points = routePointsCache[sel.id] || []
    points.forEach((p, idx) => {
      if (p.longitude == null || p.latitude == null) return
      const marker = new AMap.Marker({
        position: [Number(p.longitude), Number(p.latitude)],
        map,
        zIndex: 95,
        offset: new AMap.Pixel(-13, -13),
        title: p.pointName,
        cursor: 'pointer',
        content: `<div style="width:26px;height:26px;line-height:22px;text-align:center;border-radius:50%;background:#1677ff;color:#fff;font-size:12px;border:2px solid #fff;box-shadow:0 2px 8px rgba(22,119,255,.45)">${idx + 1}</div>`
      })
      marker.on('click', () => goRouteDetail(sel.id))
      routeOverlays.push(marker)
      selectedOverlays.push(marker)
    })

    const path = toPath(points)
    const anchor = path[0] || (sel.startLongitude != null ? [Number(sel.startLongitude), Number(sel.startLatitude)] : null)
    if (anchor) {
      const bubble = new AMap.Text({
        text: sel.routeName,
        position: anchor,
        map,
        zIndex: 120,
        offset: new AMap.Pixel(0, -36),
        style: {
          'padding': '3px 10px',
          'background-color': '#ffffff',
          'border': '1px solid #bcd9ff',
          'border-radius': '12px',
          'font-size': '12px',
          'color': '#1677ff',
          'font-weight': 'bold',
          'box-shadow': '0 2px 6px rgba(0,0,0,0.18)'
        }
      })
      bubble.on('click', () => goRouteDetail(sel.id))
      routeOverlays.push(bubble)
      selectedOverlays.push(bubble)
    }
  }

  if (!fit) return
  if (selectedOverlays.length) {
    map.setFitView(selectedOverlays, false, [80, 40, 300, 40])
  } else if (routeOverlays.length) {
    map.setFitView(routeOverlays, false, [80, 40, 300, 40])
  }
}

const selectRoute = (item) => {
  selectedRouteId.value = item.id
  renderRoutesOnMap({ fit: true })
}

const onTagChange = () => {
  fetchNearRoute()
}

const refreshNearRoute = () => {
  fetchNearRoute()
}

const drawMyLocation = (pos) => {
  if (!map || !AMap || !pos) return false
  try {
    if (myLocationMarker) {
      myLocationMarker.setPosition(pos)
      return true
    }
    myLocationMarker = new AMap.Marker({
      position: pos,
      map,
      zIndex: 200,
      offset: new AMap.Pixel(-10, -10),
      title: '我的位置',
      content: '<div style="width:14px;height:14px;border-radius:50%;background:#1677ff;border:3px solid #fff;box-shadow:0 0 0 4px rgba(22,119,255,.22)"></div>'
    })
    return true
  } catch (err) {
    console.warn('定位点绘制失败（不影响定位结果）', err)
    return false
  }
}

const stripAreaSuffix = (name) =>
  String(name || '').replace(/(特别行政区|自治区|自治州|自治县|自治旗|省|市|区|县|旗)$/, '')

const sameAreaName = (a, b) => !!stripAreaSuffix(a) && stripAreaSuffix(a) === stripAreaSuffix(b)

const matchAreaIds = (provinceName, cityName, districtName) => {
  const list = areaOptions.value || []
  if (!list.length) return null
  const province = list.find(i => sameAreaName(i.label, provinceName))
  if (!province) return null
  const ids = [province.id]

  let city = (province.children || []).find(i => sameAreaName(i.label, cityName))
  if (!city && sameAreaName(province.label, cityName)) {
    city = { id: province.id, label: province.label, children: province.children || [] }
  }
  if (!city) return ids
  ids.push(city.id)
  const district = (city.children || []).find(i => sameAreaName(i.label, districtName))
  if (district) ids.push(district.id)
  return ids
}

const resolveCurrentArea = (pos) => new Promise((resolve) => {
  let settled = false
  const done = (val) => {
    if (settled) return
    settled = true
    resolve(val)
  }
  try {
    if (!geocoder) geocoder = new AMap.Geocoder({ city: '全国', radius: 1000 })
    geocoder.getAddress(pos, (status, result) => {
      if (status !== 'complete' || !result || !result.regeocode) return done(null)
      const comp = result.regeocode.addressComponent || {}
      let cityName = comp.city
      if (Array.isArray(cityName)) cityName = cityName[0] || ''
      if (!cityName) cityName = comp.province || ''
      const provinceName = comp.province || ''
      const districtName = comp.district || ''
      const label = [cityName, districtName].filter(Boolean).join(' · ') || provinceName
      done({ label, ids: matchAreaIds(provinceName, cityName, districtName) })
    })

    setTimeout(() => done(null), 2000)
  } catch (e) {
    console.warn('地址反解失败', e)
    done(null)
  }
})

const applyCurrentArea = async (pos) => {
  const area = await resolveCurrentArea(pos)
  if (!area) {
    currentAreaLabel.value = ''
    nearbyAreaIds.value = null
    return
  }
  currentAreaLabel.value = area.label || ''
  nearbyAreaIds.value = area.ids
  if (located.value && !selectedCityId.value && nearRouteList.value.length === 0) {
    await fetchNearRoute()
  }
}

const lookupIpCity = () => new Promise((resolve) => {
  let settled = false
  const done = (val) => {
    if (settled) return
    settled = true
    resolve(val)
  }
  try {
    const citySearch = new AMap.CitySearch()
    citySearch.getLocalCity((status, result) => {
      if (status === 'complete' && result && result.city) return done(result.city)
      done(null)
    })
    setTimeout(() => done(null), 3000)
  } catch (e) {
    console.warn('IP 城市定位失败', e)
    done(null)
  }
})

const centerOnCity = (cityName) => {
  try {
    if (!geocoder) geocoder = new AMap.Geocoder({ city: '全国' })
    geocoder.getLocation(cityName, (status, result) => {
      if (status === 'complete' && result && result.geocodes && result.geocodes.length) {
        const loc = result.geocodes[0].location
        map.setZoomAndCenter(11, [loc.getLng(), loc.getLat()])
      }
    })
  } catch (e) {
    console.warn('城市中心定位失败', e)
  }
}

const applyCityMode = (cityName) => {
  if (!cityName || !areaOptions.value.length) return false
  const province = areaOptions.value.find(p =>
    (p.children || []).some(c => sameAreaName(c.label, cityName))
  )
  if (!province) return false
  const city = (province.children || []).find(c => sameAreaName(c.label, cityName))
  if (!city) return false

  selectedArea.value = [province.id, city.id]
  currentAreaLabel.value = ''
  cityFallback.value = false
  located.value = false
  currentLng.value = null
  currentLat.value = null
  selectedRouteId.value = null
  centerOnCity(cityName)
  fetchNearRoute()
  return true
}

const fallbackToIpCity = async (auto) => {
  const ipCity = await lookupIpCity()
  if (ipCity && applyCityMode(ipCity)) return true
  if (!auto) ElMessage.warning('定位失败，请手动选择地区')
  return false
}

const locateUser = async (auto = false) => {
  if (!map || !AMap) return false
  locating.value = true
  locateFailed.value = false

  const guard = setTimeout(() => {
    if (locating.value) {
      locating.value = false
      if (!located.value) locateFailed.value = true
    }
  }, 12000)
  try {
    const geolocation = new AMap.Geolocation({
      enableHighAccuracy: true,
      timeout: 6000,
      GeoLocationFirst: true,
      showButton: false,
      showMarker: false,
      showCircle: false,
      panToLocation: false,
      zoomToAccuracy: false
    })
    const { status, result } = await new Promise(resolve => {
      geolocation.getCurrentPosition((s, r) => resolve({ status: s, result: r }))
    })
    if (status !== 'complete' || !result || !result.position) {
      return await fallbackToIpCity(auto)
    }
    const pos = [result.position.getLng(), result.position.getLat()]
    currentLng.value = pos[0]
    currentLat.value = pos[1]
    located.value = true

    selectedArea.value = null
    resetTempArea()
    selectedRouteId.value = null

    drawMyLocation(pos)
    try {
      map.setZoomAndCenter(14, pos)
    } catch (err) {
      console.warn('地图视野调整失败（不影响定位结果）', err)
    }
    await fetchNearRoute()
    applyCurrentArea(pos)
    return true
  } catch (e) {
    console.error('精确定位失败，尝试 IP 城市定位', e)
    return await fallbackToIpCity(auto)
  } finally {
    clearTimeout(guard)
    locating.value = false
  }
}

const getCurrentLocation = () => {
  if (route.query.targetLng && route.query.targetLat) {
    currentLng.value = Number(route.query.targetLng)
    currentLat.value = Number(route.query.targetLat)
    located.value = true
    selectedArea.value = null
    resetTempArea()
    drawMyLocation([currentLng.value, currentLat.value])
    map.setZoomAndCenter(14, [currentLng.value, currentLat.value])
    fetchNearRoute()
    return
  }
  locateUser(false)
}

const initMap = async () => {
  try {
    window._AMapSecurityConfig = {
      securityJsCode: import.meta.env.VITE_AMAP_SECRET
    }
    AMap = await load({
      key: import.meta.env.VITE_AMAP_KEY,
      version: '2.0',
      plugins: ['AMap.Geolocation', 'AMap.Geocoder', 'AMap.CitySearch']
    })
    map = new AMap.Map('amap-container', {
      zoom: 12,
      center: [113.24, 23.13]
    })
  } catch (e) {
    console.error('高德地图初始化失败：', e)
    ElMessage.error('地图加载失败，请检查高德key、安全密钥')
  }
}

const fromDetail = computed(() => route.query.from === 'detail')

const goBackToDetail = () => {
  const id = route.query.detailId

  if (window.history.length > 1) {
    router.back()
  } else if (id) {
    router.push({ name: 'Detail', params: { id } })
  } else {
    router.push('/home')
  }
}

onMounted(async () => {
  await nextTick()
  await initMap()

  if (detailMode.value) {
    await enterDetailRoute()
    return
  }

  loadAreaTree()
  loadTagList()

  const ok = route.query.locateMode === 'ip'
    ? await fallbackToIpCity(true)
    : await locateUser(true)
  if (!ok) {
    await fetchNearRoute()
  }
})

onUnmounted(() => {
  clearMapOverlays()
  if (myLocationMarker) {
    try { myLocationMarker.setMap(null) } catch (e) {  }
  }
  if (map) map.destroy()
})
</script>

<style scoped>
.map-page {
  width: 100%;
  height: 100vh;
  position: relative;
  overflow: hidden;
}
.amap-container {
  width: 100%;
  height: 100%;
}

.amap-container :deep(.amap-logo) {
  bottom: 66px !important;
  z-index: 5 !important;
}
.amap-container :deep(.amap-copyright) {
  bottom: 66px !important;
  z-index: 5 !important;
}
.map-filter-panel {
  position: absolute;
  top: 12px;
  left: 12px;
  right: 12px;
  z-index: 10;
  display: flex;
  gap: 8px;
  background: #fff;
  padding: 10px;
  border-radius: 8px;
  flex-wrap: nowrap;
  align-items: center;
  box-sizing: border-box;
}
.area-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0 10px;
  height: 40px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  font-size: 14px;
  color: #333;
  white-space: nowrap;
  max-width: 46%;
  overflow: hidden;
  text-overflow: ellipsis;
}
.map-filter-panel :deep(.el-select) {
  flex: 1;
  min-width: 90px;
}
.map-filter-panel :deep(.el-input__inner) {
  height: 40px !important;
  font-size: 14px;
}

.drawer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 16px;
  padding:12px 16px;
}
.drawer-header span:first-child,
.drawer-header span:last-child {
  color: #409eff;
}
.drawer-header .title {
  color: #333;
  font-weight: bold;
}

:deep(.el-drawer__body) {
  padding: 0;
  overflow-x: hidden;
}
.area-picker {
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  height: 100%;
}
.area-breadcrumb {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  font-size: 14px;
  color: #909399;
  border-bottom: 1px solid #f2f2f2;
  overflow-x: auto;
  white-space: nowrap;
  scrollbar-width: none;
}
.area-breadcrumb::-webkit-scrollbar { display: none; }
.area-breadcrumb .current { color: #409eff; font-weight: bold; }
.area-breadcrumb .sep { color: #c0c4cc; }
.area-body {
  flex: 1;
  display: flex;
  overflow: hidden;
  min-height: 0;
}
.area-list {
  flex: 1;
  position: relative;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 6px 0 16px;
  padding-right: 24px;
  -webkit-overflow-scrolling: touch;
}
.area-group-letter {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: 4px 16px;
  font-size: 12px;
  color: #909399;
  background: #f7f8fa;
}
.area-index {
  width: 24px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  font-size: 11px;
  color: #409eff;
  background: transparent;
  user-select: none;
  touch-action: none;
  padding: 8px 0;
}
.area-index span {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  cursor: pointer;
}

.area-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 52px;
  padding: 0 16px;
  font-size: 16px;
  color: #303133;
  border-bottom: 1px solid #f7f7f7;
  cursor: pointer;
}
.area-row:active { background: #f5f7fa; }
.area-row.active { color: #409eff; font-weight: 600; }
.area-row-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.area-row-arrow { color: #c0c4cc; font-size: 16px; }
.area-row-check { color: #409eff; font-size: 18px; }
.area-empty {
  padding: 40px 16px;
  text-align: center;
  color: #909399;
  font-size: 14px;
}
.route-list-panel {
  position: absolute;
  top: 75px;
  left: 12px;
  right: 12px;
  background: #fff;
  border-radius: 10px;
  padding: 10px 12px;
  z-index: 10;
  box-shadow: 0 4px 16px rgba(0, 0, 0, .1);
  transition: max-height .2s ease;
}

.route-list-panel.collapsed {
  padding-bottom: 10px;
}
.panel-body {
  max-height: 30vh;
  overflow-y: auto;
}
.empty-panel {
  max-height:120px;
  display:flex;
  align-items:center;
  justify-content:center;
}
.empty-tip{
  color:#999;
  font-size:13px;
}
.panel-title {
  font-weight: bold;
  font-size: 15px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.panel-title-text {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.panel-title-right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.panel-toggle {
  color: #909399;
  font-size: 14px;
  transition: transform .2s ease;
}
.route-list-panel.collapsed .panel-toggle {
  transform: rotate(-90deg);
}
.panel-count {
  font-size: 12px;
  color: #909399;
  font-weight: normal;
}
.panel-hint {
  font-size: 12px;
  color: #909399;
  margin-bottom: 6px;
  line-height: 1.5;
}
.panel-foot {
  font-size: 12px;
  color: #1677ff;
  padding-top: 8px;
  border-top: 1px dashed #e4e7ed;
  margin-top: 4px;
}
.route-item {
  padding: 8px 8px;
  border-bottom: 1px solid #eee;
  cursor: pointer;
  border-radius: 6px;
  transition: background .15s;
}
.route-item:last-child {
  border-bottom: none;
}
.route-item.active {
  background: #f0f7ff;
}
.route-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.route-name {
  font-size: 15px;
}
.route-item.active .route-name {
  color: #1677ff;
  font-weight: bold;
}
.route-link {
  font-size: 12px;
  color: #909399;
  white-space: nowrap;
}
.route-link:hover {
  color: #1677ff;
}
.route-meta {
  font-size: 12px;
  color: #666;
  margin-top: 2px;
}

.detail-route-bar {
  position: absolute;
  top: 54px;
  left: 12px;
  right: 12px;
  z-index: 30;
  padding: 10px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.12);
  backdrop-filter: blur(6px);
}
.drb-name {
  font-size: 15px;
  font-weight: 600;
  color: #222;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.drb-meta {
  margin-top: 3px;
  font-size: 12px;
  color: #888;
}
.location-btn,
.refresh-btn {
  position: absolute;
  right: 16px;
  width: 44px;
  height: 44px;
  background: #fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 8px #00000022;
  z-index: 10;
  cursor: pointer;
}
.location-btn {
  bottom: 120px;
}
.refresh-btn {
  bottom: 170px;
}
.location-btn.locating {
  color: #1677ff;
  animation: locating-pulse 1.2s ease-in-out infinite;
}
@keyframes locating-pulse {
  0%, 100% { box-shadow: 0 2px 8px #00000022; }
  50% { box-shadow: 0 0 0 6px rgba(22,119,255,.18); }
}
.tab-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 60px;
  background: #fff;
  display: flex;
  border-top: 1px solid #eee;
  z-index: 99;
}
.tab-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  font-size: 14px;
  color: #666;
  gap: 3px;
  cursor: pointer;
}
.tab-item.active {
  color: #409eff;
}
.tab-icon {
  font-size: 20px;
}
.blank-bottom {
  height: 70px;
}
.map-back {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 30;
  display: flex;
  align-items: center;
  gap: 4px;
  height: 34px;
  padding: 0 12px 0 8px;
  border-radius: 17px;
  background: rgba(255,255,255,.94);
  box-shadow: 0 2px 10px rgba(0,0,0,.12);
  backdrop-filter: blur(6px);
  color: #ff6b35;
  font-size: 13px;
  cursor: pointer;
  transition: transform .15s ease;
}
.map-back:active { transform: scale(.96); }
.map-back .el-icon { font-size: 16px; }

</style>
