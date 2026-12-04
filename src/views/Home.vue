<template>
  <div class="home-container">

    <div class="top-row">
      <div class="city-picker" @click="openCityPicker">
        <span class="city-pin">📍</span>
        <span class="city-name">{{ currentCity ? currentCity.label : (locating ? '定位中…' : '选择城市') }}</span>
        <span class="city-caret">▾</span>
        <span v-if="currentCity" class="city-reset" @click.stop="clearCityFilter">×</span>
      </div>
      <div class="search-bar" @click="openSearchPanel">
        <span class="search-icon">🔍</span>
        <span class="search-placeholder">搜索路线、地点、城市、用户ID</span>
      </div>
    </div>

    <div class="mask" v-if="showSearchPanel" @click="closeSearchPanel"></div>
    <div class="search-panel" v-if="showSearchPanel">

      <div class="search-header-row">
        <el-button text @click="closeSearchPanel" class="back-icon">
          <el-icon class="back-chevron"><ArrowLeft /></el-icon>
        </el-button>
        <div class="search-input-wrap">
          <div class="input-box">
            <input
              ref="searchInputRef"
              v-model="searchText"
              type="text"
              placeholder="输入路线/地点/城市/用户ID"
              @keyup.enter="onSearch"
            />
            <span v-if="searchText" class="clear-input" @click="clearSearchInput" aria-label="清空输入">×</span>
          </div>
          <el-button type="primary" @click="onSearch" class="search-submit-btn">搜索</el-button>
        </div>
        <span class="cancel-text" @click="closeSearchPanel">取消</span>
      </div>

      <div class="tab-header">
        <span
          class="tab-item"
          :class="{active:currentTab === 'history'}"
          @click="currentTab='history'"
        >历史搜索</span>
        <span
          class="tab-item"
          :class="{active:currentTab === 'city'}"
          @click="currentTab='city'"
        >国内城市</span>
      </div>

      <div v-show="currentTab === 'history'" class="tab-content">

        <template v-if="hasSearched">
          <div class="result-section">
            <div class="result-title">用户</div>
            <div v-if="userResults.length" class="user-result-list">
              <div
                class="user-result-item"
                v-for="u in userResults"
                :key="u.id"
                @click="goUserProfile(u)"
              >
                <img class="user-avatar" :src="u.avatar || '/pictures/Myback.jpg'" alt="" @error="onCoverError($event)" />
                <div class="user-meta">
                  <div class="user-name">{{ u.nickname || u.username }}</div>
                  <div class="user-no">ID：{{ u.userNo || u.id }}</div>
                </div>
                <span class="user-arrow">›</span>
              </div>
            </div>
            <div v-else class="result-empty">未找到匹配的用户</div>
          </div>
          <div class="result-section">
            <div class="result-title">路线 / 地点</div>
            <div v-if="routeKeyword" class="route-result-btn" @click="goRouteResult">查看与「{{ routeKeyword }}」相关的路线 ›</div>
            <div v-else class="result-empty">暂无路线结果</div>
          </div>
        </template>

        <template v-else>
          <div class="history-header">
            <span class="title">历史搜索</span>
            <span class="clear-all" @click="clearAllHistory">清空全部</span>
          </div>
          <div class="history-list">
            <div class="history-item" v-for="(item, idx) in historyList" :key="idx">
              <span @click="selectHistory(item)">{{ item }}</span>
              <span class="del-icon" @click.stop="deleteOneHistory(idx)">🗑️</span>
            </div>
          </div>
        </template>
      </div>

      <div v-show="currentTab === 'city'" class="tab-content city-tab">
        <div class="city-main">

        <div class="city-breadcrumb">
          <span :class="{current: areaLevel === 0}" @click="backToLevel(0)">全部省份</span>
          <template v-if="areaLevel >= 1 && tempProvince">
            <span class="crumb-sep">›</span>
            <span :class="{current: areaLevel === 1}" @click="backToLevel(1)">{{ tempProvince.label }}</span>
          </template>
          <template v-if="areaLevel >= 2 && tempCity">
            <span class="crumb-sep">›</span>
            <span class="current">{{ tempCity.label }}</span>
          </template>
          <span class="city-see-all" v-if="areaLevel >= 1" @click="jumpCurrentCity">
            看 {{ areaLevel >= 2 ? tempCity.label : tempProvince.label }} 全部路线 ›
          </span>
        </div>

        <div class="hot-city-block" v-if="areaLevel === 0 && hotCityList.length">
          <div class="hot-city-title">热门城市</div>
          <div class="hot-city-row">
            <div
              class="hot-city-item"
              v-for="hotCity in hotCityList"
              :key="hotCity"
              @click="clickCity(hotCity)"
            >{{ hotCity }}</div>
          </div>
        </div>
        <div class="city-list-wrap" ref="cityListRef">
          <div
            class="letter-group"
            v-for="group in cityGroups"
            :key="group.letter"
            :ref="el=>{if(el) letterRefMap[group.letter]=el}"
          >
            <div class="letter-title">{{group.letter}}</div>
            <div
              class="city-item city-row"
              v-for="item in group.list"
              :key="item.id || item.label"
              @click="clickAreaRow(item)"
            >
              <span class="city-row-name">{{ item.label }}</span>
              <span class="city-row-arrow" v-if="hasCityChildren(item)">›</span>
            </div>
          </div>
          <div v-if="!currentCityList.length" class="city-empty">地区数据加载中…</div>
        </div>
        </div>
        <div
          class="letter-sidebar"
          v-if="cityLetters.length"
          @touchstart.prevent="onIndexTouch($event)"
          @touchmove.prevent="onIndexTouch($event)"
          @touchend="onIndexTouchEnd"
        >
          <span
            v-for="letter in cityLetters"
            :key="letter"
            @click.stop="scrollToCityLetter(letter)"
          >{{ letter }}</span>
        </div>
      </div>
    </div>

    <div class="banner-wrap" v-if="bannerList.length">
      <div
        class="banner-item"
        v-for="(banner,idx) in bannerList"
        :key="banner.routeId"
        v-show="currentBannerIndex === idx"
        @click="goDetail(banner.routeId)"
      >
        <img :src="banner.img" alt="" @error="onCoverError($event)" />
        <div class="banner-text">{{banner.title}}</div>
        <div class="banner-enter">查看路线 ›</div>
      </div>
      <div class="banner-dots">
        <span v-for="(item,idx) in bannerList" :key="item.routeId" :class="{active:currentBannerIndex===idx}" @click="currentBannerIndex=idx"></span>
      </div>
    </div>

    <div class="rank-title">🔥热门排行榜</div>
    <div class="rank-wrap">
      <div
        class="rank-item"
        v-for="(item, idx) in rankList"
        :key="item.id"
        @click="goDetail(item.id)"
      >
        <span class="rank-num">{{ idx + 1 }}</span>
        <span class="rank-name">{{ item.name }}</span>
        <span class="rank-city">{{ item.city }} | 热度:{{ item.hot }}</span>
      </div>
    </div>

    <div class="tag-wrap">
      <span
        class="tag-item"
        v-for="tag in tagList"
        :key="tag"
        :class="{ active: activeTag === tag }"
        @click="activeTag = tag"
      >
        {{ tag }}
      </span>
    </div>

    <div class="recommend-title">为你推荐路线</div>
    <div class="card-container">
      <div
        class="route-card"
        v-for="route in filterList"
        :key="route.id"
        @click="goDetail(route.id)"
      >
        <img class="card-img" :src="route.cover" alt="" @error="onCoverError($event)" />
        <div class="card-name">{{ route.name }}</div>
        <div class="card-info">{{ route.city }} · {{ route.duration }}</div>
        <div class="card-tags">
          <span class="tag-small" v-for="t in route.tags" :key="t">{{ t }}</span>
        </div>
        <div class="card-stat">
          <span class="like-btn-card" :class="{active:route.isLiked}" @click.stop="toggleLike(route)">
            {{ route.isLiked ? '❤️' : '🤍' }} {{ route.likeNum }}
          </span>
          <span class="collect-btn-card" :class="{active:route.isCollected}" @click.stop="toggleCollect(route)">
            {{ route.isCollected ? '⭐' : '☆' }} {{ route.starNum }}
          </span>
        </div>
      </div>
      <div class="list-tip" v-if="loading">加载中…</div>
      <div class="list-tip" v-else-if="!filterList.length">这个分类下暂时没有路线</div>
      <div class="list-tip" v-else-if="!hasMore && filterList.length">没有更多了</div>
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
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick, reactive, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { pinyin } from 'pinyin-pro'
import { getRouteListAPI, likeRouteAPI, unlikeRouteAPI, favoriteRouteAPI, unfavoriteRouteAPI } from '@/api/route'
import { getTagList } from '@/api/tag'
import { searchUserAPI } from '@/api/user'
import { getAreaTreeAPI } from '@/api/map'
import { load } from '@amap/amap-jsapi-loader'
const router = useRouter()
const route = useRoute()

const searchInputRef = ref(null)
const cityListRef = ref(null)
const letterRefMap = reactive({})

const showSearchPanel = ref(false)
const searchText = ref('')
const currentTab = ref('history')

const userResults = ref([])
const routeKeyword = ref('')
const hasSearched = ref(false)

const HIST_KEY = 'search_city_history'
const historyList = ref(JSON.parse(localStorage.getItem(HIST_KEY)) || [])
const saveHistoryStorage = ()=>{
  localStorage.setItem(HIST_KEY, JSON.stringify(historyList.value))
}

const areaTree = ref([])
const areaLevel = ref(0)
const tempProvince = ref(null)
const tempCity = ref(null)
const areaLoaded = ref(false)

const sortByPinyin = (list = []) =>
  [...list].sort((a, b) => String(a.label || '').localeCompare(String(b.label || ''), 'zh-Hans-CN'))

const currentCityList = computed(() => {
  if (areaLevel.value === 0) return sortByPinyin(areaTree.value)
  if (areaLevel.value === 1) return sortByPinyin(tempProvince.value?.children || [])
  if (areaLevel.value === 2) return sortByPinyin(tempCity.value?.children || [])
  return []
})

const getInitial = (name = '') => {
  const first = pinyin(name.trim().slice(0, 2), { pattern: 'first', toneType: 'none', type: 'array' })[0] || ''
  const letter = first.charAt(0).toUpperCase()
  return /[A-Z]/.test(letter) ? letter : '#'
}

const cityGroups = computed(() => {
  const groups = {}
  currentCityList.value.forEach(item => {
    const letter = getInitial(item.label)
    if (!groups[letter]) groups[letter] = []
    groups[letter].push(item)
  })
  return Object.keys(groups).sort().map(letter => ({ letter, list: groups[letter] }))
})

const cityLetters = computed(() => cityGroups.value.map(g => g.letter))
const hasCityChildren = (item) => !!(item && item.children && item.children.length)

const loadAreaTree = async () => {
  if (areaLoaded.value) return
  try {
    const res = await getAreaTreeAPI()
    if (res && res.code === 200 && Array.isArray(res.data)) {
      const walk = (list) => {
        list.forEach(item => {
          item.label = item.provinceName || item.cityName || item.districtName || '未知地区'
          if (item.children && item.children.length) walk(item.children)
        })
      }
      walk(res.data)
      areaTree.value = res.data
      areaLoaded.value = true
    }
  } catch (e) {
    ElMessage.warning('地区数据加载失败，请确认后端已启动')
  }
}

const clickAreaRow = (item) => {
  if (areaLevel.value === 0) {
    tempProvince.value = item
    tempCity.value = null
    if (hasCityChildren(item)) {
      areaLevel.value = 1
      resetCityScroll()
    } else {
      clickCity(item.label)
    }
    return
  }
  if (areaLevel.value === 1) {
    tempCity.value = item

    if (panelMode.value === 'pick') {
      clickCity(item.label)
      return
    }
    if (hasCityChildren(item)) {
      areaLevel.value = 2
      resetCityScroll()
    } else {
      clickCity(item.label)
    }
    return
  }

  clickCity(tempCity.value?.label || item.label)
}

const backToLevel = (level) => {
  areaLevel.value = level
  if (level === 0) {
    tempProvince.value = null
    tempCity.value = null
  }
  if (level === 1) tempCity.value = null
  resetCityScroll()
}

const jumpCurrentCity = () => {
  const name = areaLevel.value >= 2 ? tempCity.value?.label : tempProvince.value?.label
  if (name) clickCity(name)
}

const resetCityScroll = () => {
  lastLetterIdx = -1
  nextTick(() => {
    if (cityListRef.value) cityListRef.value.scrollTop = 0
  })
}

const hotCityList = computed(() => {
  const names = []
  routeRows.value.forEach(r => {
    if (r.city && !names.includes(r.city)) names.push(r.city)
  })
  return names.slice(0, 6)
})

const openSearchPanel = async ()=>{
  panelMode.value = 'search'
  showSearchPanel.value = true
  currentTab.value = 'history'
  userResults.value = []
  routeKeyword.value = ''
  hasSearched.value = false
  await nextTick()
  searchInputRef.value?.focus()

  loadAreaTree()
}

const openCityPicker = async ()=>{
  panelMode.value = 'pick'
  showSearchPanel.value = true
  currentTab.value = 'city'
  areaLevel.value = 0
  tempProvince.value = null
  tempCity.value = null
  await nextTick()
  resetCityScroll()
  loadAreaTree()
}
const closeSearchPanel = ()=>{
  showSearchPanel.value = false
}

const addHistoryItem = (kw)=>{
  const trimKw = kw.trim()
  if(!trimKw) return
  const idx = historyList.value.findIndex(item=>item === trimKw)
  if(idx !== -1) historyList.value.splice(idx,1)
  historyList.value.unshift(trimKw)
  if(historyList.value.length>8) historyList.value.pop()
  saveHistoryStorage()
}

const deleteOneHistory = (index)=>{
  historyList.value.splice(index,1)
  saveHistoryStorage()
}

const clearAllHistory = ()=>{
  historyList.value = []
  saveHistoryStorage()
}

const selectHistory = (kw)=>{
  searchText.value = kw
  onSearch()
}

const clearSearchInput = ()=>{
  searchText.value = ''
  userResults.value = []
  routeKeyword.value = ''
  hasSearched.value = false
  nextTick(() => searchInputRef.value?.focus())
}

const panelMode = ref('search')

const clickCity = async (cityName)=>{
  if (panelMode.value === 'pick') {
    await applyCityFilter(cityName)
    return
  }
  goJumpCity(cityName)
}

const findCityNode = (cityName) => {
  const target = normalizeArea(cityName)
  for (const province of areaTree.value) {
    for (const city of province.children || []) {
      if (city.label === cityName || normalizeArea(city.label) === target) {
        return { province, city }
      }
    }
  }
  return null
}

const applyCityFilter = async (cityName) => {
  await loadAreaTree()
  const found = findCityNode(cityName)
  if (!found) {

    currentCity.value = { label: cityName, cityId: null, provinceLabel: '', districtLabel: '' }
  } else {
    currentCity.value = {
      label: found.city.label,
      cityId: found.city.id,
      provinceLabel: found.province.label,
      districtLabel: ''
    }
  }
  localStorage.setItem('citywalk_current_city', JSON.stringify(currentCity.value))
  closeSearchPanel()
  await loadRoutes(true)
}

const clearCityFilter = async () => {
  currentCity.value = null
  localStorage.removeItem('citywalk_current_city')
  await loadRoutes(true)
}

const normalizeArea = (name = '') =>
  String(name).replace(/[省市自治区特别行政区]/g, '').trim()

const resolveAreaByKeyword = (kw) => {
  const target = normalizeArea(kw)
  if (!target) return null
  let containsCity = null
  let containsDistrict = null
  let containsProvince = null
  for (const province of areaTree.value) {
    if (normalizeArea(province.label) === target) return { type: 'province', item: province }
    if (!containsProvince && normalizeArea(province.label).includes(target)) containsProvince = province
    for (const city of province.children || []) {
      if (normalizeArea(city.label) === target || city.label === kw) {
        return { type: 'city', name: city.label }
      }
      if (!containsCity && normalizeArea(city.label).includes(target)) containsCity = city
      for (const district of city.children || []) {
        if (normalizeArea(district.label) === target || district.label === kw) {
          return { type: 'city', name: city.label }
        }
        if (!containsDistrict && normalizeArea(district.label).includes(target)) {
          containsDistrict = city
        }
      }
    }
  }
  if (containsCity) return { type: 'city', name: containsCity.label }
  if (containsDistrict) return { type: 'city', name: containsDistrict.label }
  if (containsProvince) return { type: 'province', item: containsProvince }
  return null
}

const loadUserResults = async (kw) => {
  try {
    const res = await searchUserAPI(kw)
    userResults.value = res && res.code === 200 && Array.isArray(res.data) ? res.data : []
  } catch (e) {
    userResults.value = []
  }
}

const goUserProfile = (u) => {
  closeSearchPanel()
  searchText.value = ''
  router.push(`/user/${u.id}`)
}

const goRouteResult = () => {
  if (routeKeyword.value) goJumpCity(routeKeyword.value)
}

const onSearch = async ()=>{
  const kw = searchText.value.trim()
  if(!kw) return
  addHistoryItem(kw)
  await loadAreaTree()
  await loadUserResults(kw)
  hasSearched.value = true
  const matched = resolveAreaByKeyword(kw)
  if (matched && matched.type === 'province') {

    currentTab.value = 'city'
    areaLevel.value = 1
    tempProvince.value = matched.item
    tempCity.value = null
    resetCityScroll()
    return
  }
  const matchedCity = matched && matched.type === 'city' ? matched.name : ''
  routeKeyword.value = matchedCity || kw

  if (!userResults.value.length && matchedCity) goRouteResult()
}

const goJumpCity = (cityName)=>{
  addHistoryItem(cityName)
  closeSearchPanel()
  searchText.value = ''
  router.push({
    name: 'CityRoute',
    params: {
      cityName: cityName
    },
    query: { fromSearch: 'true' }
  })
}

let lastLetterIdx = -1
const scrollToCityLetter = (letter) => {
  const el = letterRefMap[letter]
  const list = cityListRef.value
  if (!el || !list) return
  const offset = el.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop
  list.scrollTop = Math.max(0, offset)
}

const locateCityByPointerY = (clientY, rect) => {
  const total = cityLetters.value.length
  if (!total) return
  const step = rect.height / total
  const idx = Math.min(total - 1, Math.max(0, Math.floor((clientY - rect.top) / step)))
  if (idx !== lastLetterIdx) {
    lastLetterIdx = idx
    scrollToCityLetter(cityLetters.value[idx])
  }
}
const onIndexTouch = (e) => {
  const rect = e.currentTarget.getBoundingClientRect()
  locateCityByPointerY(e.touches[0].clientY, rect)
}
const onIndexTouchEnd = () => {
  lastLetterIdx = -1
}

const currentBannerIndex = ref(0)
let bannerTimer = null
const autoBanner = ()=>{
  bannerTimer = setInterval(()=>{
    const len = bannerList.value.length
    if (!len) return
    if (currentBannerIndex.value >= len || currentBannerIndex.value < 0) currentBannerIndex.value = 0
    currentBannerIndex.value = (currentBannerIndex.value +1) % len
  },3000)
}
onMounted(()=>autoBanner())
onUnmounted(()=>clearInterval(bannerTimer))

const goDetail = (id) => {
  if (!id) {
    ElMessage.warning('这条路线暂时没有详情数据')
    return
  }
  router.push({
    name: 'Detail',
    params: { id }
  })
}

const PAGE_SIZE = 10
const routeRows = ref([])
const page = ref(0)
const hasMore = ref(true)
const loading = ref(false)
const activeTag = ref('全部')

const tagList = ref(['全部'])

const loadTags = async () => {
  try {
    const res = await getTagList()
    const list = res.code === 200 && Array.isArray(res.data) ? res.data : []
    const names = list.map(t => t.tagName).filter(Boolean)
    tagList.value = ['全部', ...names]
  } catch (e) {

  }
}

const mapRoute = (r) => ({
  id: r.id,
  name: r.routeName,
  city: r.city,
  duration: r.duration,
  cover: r.coverImage || '/pictures/Myback.jpg',
  tags: [],
  likeNum: r.likeCount || 0,
  starNum: r.collectCount || 0,
  isLiked: !!r.isLiked,
  isCollected: !!r.isCollected
})

let pendingReset = false

const loadRoutes = async (reset = false) => {
  if (loading.value) {
    if (reset) pendingReset = true
    return
  }
  if (!reset && !hasMore.value) return
  if (reset) {

    page.value = 0
    hasMore.value = true
  }
  loading.value = true
  try {
    const res = await getRouteListAPI({
      page: page.value + 1,
      size: PAGE_SIZE,
      tag: activeTag.value === '全部' ? undefined : activeTag.value,
      cityId: currentCity.value?.cityId || undefined,
      city: currentCity.value?.label || undefined
    })
    const list = res.code === 200 && Array.isArray(res.data) ? res.data : []
    const mapped = list.map(mapRoute)
    if (reset || page.value === 0) {
      routeRows.value = mapped
    } else {
      routeRows.value = routeRows.value.concat(mapped)
    }
    page.value += 1
    hasMore.value = list.length === PAGE_SIZE
  } catch (e) {
    hasMore.value = false
    if (routeRows.value.length === 0) ElMessage.warning('路线加载失败，请确认后端已启动')
  } finally {
    loading.value = false
    if (pendingReset) {
      pendingReset = false
      loadRoutes(true)
    }
  }
}

const onCoverError = (e) => {
  const img = e.target
  if (img && img.dataset.fallback === '1') return
  if (img) { img.dataset.fallback = '1'; img.src = '/pictures/Myback.jpg' }
}

const onScrollLoad = () => {
  const gap = document.body.scrollHeight - window.scrollY - window.innerHeight
  if (gap < 200) loadRoutes()
}

const rankList = computed(() =>
  [...routeRows.value]
    .sort((a, b) => b.likeNum - a.likeNum)
    .slice(0, 5)
    .map(i => ({ id: i.id, name: i.name, city: i.city, hot: i.likeNum }))
)

const bannerList = computed(() =>
  [...routeRows.value]
    .sort((a, b) => b.likeNum - a.likeNum)
    .slice(0, 3)
    .map(r => ({ img: r.cover, title: r.name, routeId: r.id }))
)

watch(bannerList, ()=>{ currentBannerIndex.value = 0 })

const filterList = computed(() => {
  const kw = searchText.value.trim().toLowerCase()
  if (!kw) return routeRows.value
  return routeRows.value.filter(i =>
    (i.name || '').toLowerCase().includes(kw) || (i.city || '').toLowerCase().includes(kw)
  )
})

const toggleLike = async (item) => {
  try {
    const res = item.isLiked ? await unlikeRouteAPI(item.id) : await likeRouteAPI(item.id)
    if (res.code !== 200) throw new Error(res.msg)
    item.isLiked = !item.isLiked
    item.likeNum = Math.max(0, item.likeNum + (item.isLiked ? 1 : -1))
  } catch (e) {
    ElMessage.warning('请先登录再点赞')
  }
}

const toggleCollect = async (item) => {
  try {
    const res = item.isCollected ? await unfavoriteRouteAPI(item.id) : await favoriteRouteAPI(item.id)
    if (res.code !== 200) throw new Error(res.msg)
    item.isCollected = !item.isCollected
    item.starNum = Math.max(0, item.starNum + (item.isCollected ? 1 : -1))
  } catch (e) {
    ElMessage.warning('请先登录再收藏')
  }
}
const currentCity = ref(null)
const locating = ref(false)

const locateCurrentCity = async () => {
  if (locating.value) return
  locating.value = true

  const guard = setTimeout(() => {
    if (locating.value) locating.value = false
  }, 10000)
  try {
    window._AMapSecurityConfig = { securityJsCode: import.meta.env.VITE_AMAP_SECRET }
    const AMap = await load({
      key: '8720bcdd0f7029b7a9ca3f2a3498e505',
      version: '2.0',
      plugins: ['AMap.Geolocation', 'AMap.Geocoder']
    })
    const geo = new AMap.Geolocation({
      enableHighAccuracy: true, timeout: 8000,
      showButton: false, showMarker: false, panToLocation: false
    })
    const { status, result } = await new Promise(res =>
      geo.getCurrentPosition((s, r) => res({ status: s, result: r })))
    if (status !== 'complete' || !result?.position) throw new Error('定位失败')

    const lnglat = [result.position.getLng(), result.position.getLat()]
    const geocoder = new AMap.Geocoder({ city: '全国' })
    const regeo = await new Promise(res =>
      geocoder.getAddress(lnglat, (s, r) => res(s === 'complete' ? r : null)))
    const comp = regeo?.regeocode?.addressComponent
    if (!comp) throw new Error('逆地理失败')

    await loadAreaTree()
    const province = areaTree.value.find(p => normalizeArea(p.label) === normalizeArea(comp.province))
    const city = (province?.children || []).find(c => normalizeArea(c.label) === normalizeArea(comp.city))
    if (!city) throw new Error('库里没有当前城市')

    currentCity.value = {
      label: city.label, cityId: city.id,
      provinceLabel: province.label,
      districtLabel: comp.district || ''
    }
    localStorage.setItem('citywalk_current_city', JSON.stringify(currentCity.value))
    await loadRoutes(true)
  } catch (e) {

    const cached = JSON.parse(localStorage.getItem('citywalk_current_city') || 'null')
    if (cached) { currentCity.value = cached; await loadRoutes(true) }
  } finally {
    clearTimeout(guard)
    locating.value = false
  }
}

watch(activeTag, () => loadRoutes(true))
onMounted(() => {

  const cached = JSON.parse(localStorage.getItem('citywalk_current_city') || 'null')
  if (cached) currentCity.value = cached
  loadTags()
  loadRoutes(true)
  locateCurrentCity()
  window.addEventListener('scroll', onScrollLoad)
})
onUnmounted(() => window.removeEventListener('scroll', onScrollLoad))

watch(()=>route.query.fromSearch, (val)=>{
  if(val === 'true'){
    nextTick(()=>{
      openSearchPanel()
    })
  }
},{immediate:true})
</script>

<style scoped>
.home-container {
  padding: 16px;
  padding-bottom: 70px;
  background: linear-gradient(180deg, #fff7ed 0%, #ffe4c7 45%, #ffd2a8 100%);
  min-height: 100vh;
  box-sizing: border-box;
}

.top-row{
  display:flex;
  align-items:center;
  gap:8px;
  margin-bottom:12px;
}
.city-picker{
  flex:0 0 auto;
  display:flex;
  align-items:center;
  gap:3px;
  height:40px;
  padding:0 10px;
  border-radius:20px;
  background:#fff;
  font-size:13px;
  color:#333;
  box-sizing:border-box;
  cursor:pointer;
  transition:background .15s ease;
}
.city-picker:active{ background:#fff4ee; }
.city-pin{ font-size:13px; }
.city-name{
  max-width:78px;
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
  font-weight:600;
}
.city-caret{ color:#bbb; font-size:10px; }
.city-reset{
  width:16px;
  height:16px;
  line-height:15px;
  text-align:center;
  border-radius:50%;
  background:#f0f0f0;
  color:#999;
  font-size:11px;
}
.search-bar {
  flex:1;
  min-width:0;
  display:flex;
  align-items:center;
  gap:8px;
  background:#fff;
  padding:10px 14px;
  border-radius:24px;
  margin-bottom:0;
  box-sizing:border-box;
  height:40px;
}
.search-icon{
  font-size:16px;
}
.search-placeholder {
  color:#aaa;
  font-size:14px;
}
.mask{
  position:fixed;
  left:0;top:0;right:0;bottom:0;
  background:rgba(0,0,0,0.4);
  z-index:99;
}
.search-panel{
  position:fixed;
  left:0;
  top:0;
  width:100%;
  height:100%;
  background:#fff;
  z-index:100;
  box-sizing:border-box;
  display:flex;
  flex-direction:column;
}
.search-header-row{
  display:flex;
  align-items:center;
  gap:8px;
  padding:12px 16px;
}
.back-icon{
  padding:0 !important;
  width:32px;
  height:32px;
  min-width:32px;
  border-radius:50%;
  background:#fff3ec;
  display:flex;
  align-items:center;
  justify-content:center;
  transition:transform .15s ease, background .15s ease;
}
.back-icon:active{
  transform:scale(.94);
  background:#ffe4d6;
}
.back-chevron{
  color:#ff6b35;
  font-size:18px;
}
.search-input-wrap{
  flex:1;
  display:flex;
  gap:6px;
  align-items:center;
}
.input-box{
  flex:1;
  position:relative;
  display:flex;
  align-items:center;
}
.search-input-wrap input{
  flex:1;
  border:1px solid #ddd;
  border-radius:8px;
  padding:9px 34px 9px 12px;
  font-size:15px;
}
.clear-input{
  position:absolute;
  right:10px;
  width:20px;
  height:20px;
  line-height:18px;
  text-align:center;
  border-radius:50%;
  background:#e5e7eb;
  color:#fff;
  font-size:14px;
  cursor:pointer;
  user-select:none;
}
.clear-input:active{
  background:#d1d5db;
}
.search-submit-btn{
  background-color:#ff6b35;
  border-color:#ff6b35;
}
.cancel-text{
  color:#666;
  font-size:15px;
  cursor:pointer;
  white-space:nowrap;
}

.tab-header{
  display:flex;
  border-bottom:1px solid #eee;
}
.tab-header .tab-item{
  flex:1;
  text-align:center;
  padding:10px 0;
  font-size:15px;
  cursor:pointer;
  position:relative;
  color:#777;
}
.tab-header .tab-item.active{
  color:#ff6b35;
  font-weight:500;
}
.tab-header .tab-item.active::after{
  content:"";
  position:absolute;
  bottom:0;
  left:0;
  width:100%;
  height:2px;
  background:#ff6b35;
}
.tab-content{
  flex:1;
  overflow-y:auto;
  padding:16px;
}

.history-header{
  display:flex;
  justify-content:space-between;
  align-items:center;
  margin-bottom:10px;
}
.title{
  font-size:15px;
  color:#333;
  font-weight:500;
}
.clear-all{
  font-size:13px;
  color:#999;
  cursor:pointer;
}
.history-item{
  display:flex;
  justify-content:space-between;
  align-items:center;
  padding:10px 0;
  border-bottom:1px solid #f4f4f4;
  font-size:14px;
}
.del-icon{
  color:#999;
  cursor:pointer;
}

.result-section{
  margin-bottom:18px;
}
.result-title{
  font-size:13px;
  color:#999;
  margin-bottom:10px;
}
.result-empty{
  font-size:14px;
  color:#bbb;
  padding:10px 0;
}
.user-result-list{
  display:flex;
  flex-direction:column;
  gap:10px;
}
.user-result-item{
  display:flex;
  align-items:center;
  gap:12px;
  background:#fff;
  border-radius:12px;
  padding:12px;
  box-shadow:0 2px 8px rgba(0,0,0,0.04);
  cursor:pointer;
}
.user-avatar{
  width:44px;
  height:44px;
  border-radius:50%;
  object-fit:cover;
  background:#f4f5f7;
  flex-shrink:0;
}
.user-meta{
  flex:1;
  min-width:0;
}
.user-name{
  font-size:15px;
  font-weight:600;
  color:#222;
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
}
.user-no{
  font-size:12px;
  color:#999;
  margin-top:2px;
}
.user-arrow{
  color:#ccc;
  font-size:18px;
  flex-shrink:0;
}
.route-result-btn{
  background:#fff;
  border-radius:12px;
  padding:13px 12px;
  font-size:14px;
  color:#ff6b35;
  cursor:pointer;
  box-shadow:0 2px 8px rgba(0,0,0,0.04);
}

.city-tab{
  display:flex;
  padding:0;
  flex-direction: row;
}
.letter-sidebar{
  width:22px;
  margin:12px 10px 12px 0;
  border-radius:12px;
  background:#fafafa;
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:space-around;
  padding:8px 0;
  font-size:11px;
  color:#666;
  box-sizing:border-box;
}
.letter-sidebar span{
  padding:3px 0;
  cursor:pointer;
}
.city-list-wrap{
  flex:1;
  overflow-y:auto;
  padding:0;
}

.hot-city-block{
  margin-bottom:16px;
  padding-bottom:12px;
  border-bottom:1px solid #eeeeee;
}
.hot-city-title{
  font-size:14px;
  color:#666;
  margin-bottom:10px;
}
.hot-city-row{
  display:flex;
  gap:10px;
  flex-wrap:wrap;
}
.hot-city-item{
  padding:7px 14px;
  background:#f7f7f7;
  border-radius:6px;
  font-size:14px;
  color:#333;
  cursor:pointer;
}
.hot-city-item:active{
  background:#eaeaea;
}

.letter-title{
  font-size:14px;
  color:#888;
  margin:8px 0 4px;
}
.city-item{
  padding:8px 0;
  border-bottom:1px solid #f5f5f5;
  font-size:14px;
  cursor:pointer;
}

.city-breadcrumb{
  display:flex;
  align-items:center;
  gap:4px;
  padding:0 0 8px;
  font-size:13px;
  color:#888;
  flex-wrap:wrap;
}
.city-breadcrumb .current{
  color:#ff6b35;
  font-weight:bold;
}
.city-breadcrumb .crumb-sep{
  color:#bbb;
}
.city-breadcrumb .city-see-all{
  margin-left:auto;
  color:#ff6b35;
  font-size:12px;
  cursor:pointer;
}
.city-row{
  display:flex;
  align-items:center;
  justify-content:space-between;
}
.city-row-name{
  color:#333;
}
.city-row-arrow{
  color:#c8c8c8;
  font-size:14px;
}
.city-empty{
  text-align:center;
  color:#999;
  font-size:13px;
  padding:40px 0;
}

.city-main{
  flex:1;
  min-width:0;
  display:flex;
  flex-direction:column;
  overflow:hidden;
  padding:10px 12px;
  box-sizing:border-box;
}
.city-tab{
  overflow:hidden;
}

.banner-wrap {
  position: relative;
  height: 160px;
  border-radius: 12px;
  overflow: hidden;
  margin-bottom:12px;
}
.banner-item img{
  width:100%;
  height:160px;
  object-fit:cover;
}
.banner-text {
  position:absolute;
  left:12px;
  bottom:12px;
  color:white;
  font-weight:bold;
}
.banner-dots{
  position:absolute;
  bottom:8px;
  right:12px;
  display:flex;
  gap:6px;
}
.banner-dots span{
  width:8px;
  height:8px;
  border-radius:50%;
  background:rgba(255,255,255,0.5);
  cursor:pointer;
}
.banner-dots span.active{
  background:#fff;
}
.banner-enter{
  position:absolute;
  right:12px;
  bottom:12px;
  padding:3px 10px;
  border-radius:12px;
  background:rgba(0,0,0,0.35);
  color:#fff;
  font-size:12px;
}
.rank-title {
  font-size:16px;
  font-weight:bold;
  margin:10px 0 6px;
}
.rank-wrap {
  background: rgba(255,255,255,0.75);
  border-radius:12px;
  padding:10px;
  margin-bottom:14px;
}
.rank-item {
  display:flex;
  align-items:center;
  padding:6px 0;
  cursor:pointer;
}
.rank-num {
  width:22px;
  height:22px;
  border-radius:50%;
  background:#ff9b6a;
  color:white;
  display:flex;
  align-items:center;
  justify-content:center;
  margin-right:8px;
  font-size:12px;
}
.rank-name {
  flex:1;
}
.rank-city {
  color:#777;
  font-size:12px;
}
.tag-wrap {
  display:flex;
  gap:8px;
  overflow-x:auto;
  margin:12px 0;
}
.tag-item {
  padding:6px 12px;
  background:rgba(255,255,255,0.7);
  border-radius:20px;
  font-size:14px;
  cursor:pointer;
  white-space:nowrap;
}
.tag-item.active {
  background:#ff9b6a;
  color:#fff;
}
.recommend-title {
  font-size:16px;
  font-weight:bold;
  margin:12px 0 8px;
}
.card-container {
  display:grid;
  grid-template-columns: 1fr 1fr;
  gap:12px;
}
.list-tip {
  grid-column: 1 / -1;
  text-align: center;
  font-size: 13px;
  color: #999;
  padding: 10px 0 4px;
}
.route-card {
  background:#fff;
  border-radius:12px;
  overflow:hidden;
  cursor:pointer;
}
.card-img {
  width:100%;
  height:auto;
  object-fit:contain;
  background:#f4f5f7;
  display:block;
}
.card-name {
  padding:6px 8px 2px;
  font-weight:bold;
  font-size:14px;
}
.card-info {
  padding:0 8px;
  font-size:12px;
  color:#666;
}
.card-tags {
  padding:4px 8px;
}
.tag-small {
  font-size:11px;
  background:#ffe9dd;
  color:#d47544;
  padding:2px 5px;
  border-radius:4px;
  margin-right:3px;
}
.card-stat {
  padding:6px 8px 10px;
  display:flex;
  gap:16px;
  font-size:13px;
}
.like-btn-card,.collect-btn-card{
  cursor:pointer;
  color:#777;
}
.like-btn-card.active{
  color:#f56c6c;
}
.collect-btn-card.active{
  color:#e6a23c;
}

.tab-bar{
  position:fixed;
  bottom:0;
  left:0;
  width:100%;
  height:60px;
  background:#fff;
  display:flex;
  border-top:1px solid #eee;
  z-index:99;
}
.tab-bar .tab-item{
  flex:1;
  display:flex;
  flex-direction:column;
  justify-content:center;
  align-items:center;
  font-size:14px;
  color:#666;
  gap:3px;
  cursor:pointer;
}
.tab-bar .tab-item.active{
  color:#409eff;
}
.tab-bar .tab-icon{
  font-size:20px;
}
.tab-bar .tab-text{
  font-size:14px;
  line-height:1;
}
</style>
