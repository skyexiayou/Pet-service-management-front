<template>
  <div class="home-container">
    <!-- 登录前的首页内容 -->
    <template v-if="!isLoggedIn">
      <section class="hero-section">
        <h2>欢迎来到宠物管理服务系统</h2>
        <p>为您的爱宠提供全方位的专业服务</p>
        <div class="hero-buttons">
          <router-link to="/login" class="btn btn-primary">立即登录</router-link>
          <router-link to="/register" class="btn btn-secondary">免费注册</router-link>
        </div>
      </section>
      
      <section class="stats-section">
        <div class="stat-item">
          <h3>全国门店</h3>
          <p class="stat-number" ref="stat1">{{ displayStats[0] }}</p>
        </div>
        <div class="stat-item">
          <h3>专业兽医</h3>
          <p class="stat-number" ref="stat2">{{ displayStats[1] }}</p>
        </div>
        <div class="stat-item">
          <h3>服务宠物</h3>
          <p class="stat-number" ref="stat3">{{ displayStats[2] }}</p>
        </div>
        <div class="stat-item">
          <h3>客户满意度</h3>
          <p class="stat-number" ref="stat4">{{ displayStats[3] }}</p>
        </div>
      </section>
      
      <section class="map-section">
        <h3>门店分布</h3>
        <div class="map-placeholder">
          <div class="map-text">中国地图 - 128家门店分布</div>
          <div class="map-markers">
            <div class="marker">北京</div>
            <div class="marker">上海</div>
            <div class="marker">广州</div>
            <div class="marker">深圳</div>
            <div class="marker">西安</div>
            <div class="marker">杭州</div>
          </div>
        </div>
      </section>
      
      <section class="news-section">
        <h3>最新动态</h3>
        <div class="news-list">
          <div class="news-item">
            <h4>新门店开业</h4>
            <p>我们的新门店现已在市中心开业，欢迎前来体验！</p>
            <span class="news-date">2025-12-15</span>
          </div>
          <div class="news-item">
            <h4>医疗服务升级</h4>
            <p>我们的医疗服务已升级，新增了多项专业检查项目。</p>
            <span class="news-date">2025-12-10</span>
          </div>
          <div class="news-item">
            <h4>寄养服务优惠</h4>
            <p>本月寄养服务享受8折优惠，快来预约吧！</p>
            <span class="news-date">2025-12-05</span>
          </div>
        </div>
      </section>
    </template>
    
    <!-- 登录后的首页内容 -->
    <template v-else>
      <!-- 欢迎横幅 -->
      <div class="welcome-banner">
        <div class="welcome-content">
          <h2>👋 欢迎回来，{{ userName }}！</h2>
          <p>{{ userRole === 'admin' ? '管理员控制台' : '您的宠物服务中心' }}</p>
        </div>
        <div class="welcome-time">
          <span class="time-icon">🕐</span>
          <span>{{ currentTime }}</span>
        </div>
      </div>
      

      
      <!-- 快捷入口 -->
      <div class="quick-section">
        <div class="quick-grid">
          <div class="quick-card" @click="goToPetProfile">
            <div class="quick-icon">🐾</div>
            <span class="quick-label">{{ userRole === 'admin' ? '全部宠物档案' : '宠物档案' }}</span>
          </div>
          <div class="quick-card" @click="goToMedical">
            <div class="quick-icon">⚕️</div>
            <span class="quick-label">医疗服务</span>
          </div>
          <div class="quick-card" @click="goToFoster">
            <div class="quick-icon">🏠</div>
            <span class="quick-label">寄养服务</span>
          </div>
          <div class="quick-card" @click="goToGrooming">
            <div class="quick-icon">✂️</div>
            <span class="quick-label">美容服务</span>
          </div>
          <div class="quick-card" @click="goToProducts">
            <div class="quick-icon">🛒</div>
            <span class="quick-label">宠物用品</span>
          </div>
          <div v-if="userRole !== 'admin'" class="quick-card" @click="goToCart">
            <div class="quick-icon">🛍️</div>
            <span class="quick-label">购物车</span>
          </div>
          <div class="quick-card" @click="goToOrders">
            <div class="quick-icon">📦</div>
            <span class="quick-label">{{ userRole === 'admin' ? '总订单' : '我的订单' }}</span>
          </div>
          <div class="quick-card" @click="goToAppointments">
            <div class="quick-icon">📅</div>
            <span class="quick-label">预约管理</span>
          </div>
          <div class="quick-card" @click="goToUserCenter">
            <div class="quick-icon">👤</div>
            <span class="quick-label">{{ userRole === 'admin' ? '用户中心' : '个人中心' }}</span>
          </div>
          <div v-if="userRole === 'admin'" class="quick-card admin-quick" @click="goToLeaveApplications">
            <div class="quick-icon">📋</div>
            <span class="quick-label">请假管理</span>
          </div>
        </div>
      </div>
      
      <!-- 最新动态 -->
      <div class="news-section-logged">
        <div class="news-vertical-cards">
          <div class="news-vertical-card">
            <div class="news-date-badge">
              <div class="news-day">15</div>
              <div class="news-month">12-25</div>
            </div>
            <div class="news-vertical-content">
              <h4>新门店开业</h4>
              <p>我们的新门店现已在市中心开业，欢迎前来体验！</p>
            </div>
          </div>
          <div class="news-vertical-card">
            <div class="news-date-badge">
              <div class="news-day">10</div>
              <div class="news-month">12-25</div>
            </div>
            <div class="news-vertical-content">
              <h4>医疗服务升级</h4>
              <p>我们的医疗服务已升级，新增了多项专业检查项目。</p>
            </div>
          </div>
          <div class="news-vertical-card">
            <div class="news-date-badge">
              <div class="news-day">05</div>
              <div class="news-month">12-25</div>
            </div>
            <div class="news-vertical-content">
              <h4>寄养服务优惠</h4>
              <p>本月寄养服务享受8折优惠，快来预约吧！</p>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'

const router = useRouter()
const route = useRoute()
const isLoggedIn = ref(false)
const userRole = ref('user')
const userName = ref('用户')
const currentTime = ref('')

// 统计数据动态增长
const displayStats = ref(['0', '0+', '0+', '0%'])
const targetStats = [128, 500, 10000, 98]
const statRefs = ref([])

// 数字增长动画函数
const animateCounter = (index, start, end, duration, suffix = '') => {
  const startTime = performance.now()
  const increment = (end - start) / (duration / 16) // 60fps
  
  const updateCounter = (currentTime) => {
    const elapsed = currentTime - startTime
    const progress = Math.min(elapsed / duration, 1)
    
    // 使用缓动函数使动画更自然
    const easedProgress = 1 - Math.pow(1 - progress, 3)
    const current = Math.floor(start + (end - start) * easedProgress)
    
    if (index === 3) {
      // 百分比
      displayStats.value[index] = `${current}%`
    } else {
      // 普通数字，带后缀
      displayStats.value[index] = `${current}${suffix}`
    }
    
    if (progress < 1) {
      requestAnimationFrame(updateCounter)
    } else {
      // 确保最终值准确
      if (index === 3) {
        displayStats.value[index] = `${end}%`
      } else {
        displayStats.value[index] = `${end}${suffix}`
      }
    }
  }
  
  requestAnimationFrame(updateCounter)
}

// 启动所有统计数据动画
const startStatsAnimation = () => {
  if (!isLoggedIn.value) {
    // 全国门店
    animateCounter(0, 0, targetStats[0], 1500)
    // 专业兽医
    animateCounter(1, 0, targetStats[1], 1800, '+')
    // 服务宠物
    animateCounter(2, 0, targetStats[2], 2000, '+')
    // 客户满意度
    animateCounter(3, 0, targetStats[3], 1700)
  }
}



// 更新当前时间
const updateTime = () => {
  const now = new Date()
  const hours = now.getHours()
  const minutes = now.getMinutes().toString().padStart(2, '0')
  const greeting = hours < 12 ? '早上好' : hours < 18 ? '下午好' : '晚上好'
  currentTime.value = `${greeting} ${hours}:${minutes}`
}

// 检查登录状态和用户角色
const checkLoginStatus = () => {
  const token = localStorage.getItem('token')
  isLoggedIn.value = token !== null
  if (isLoggedIn.value) {
    const userInfo = localStorage.getItem('userInfo')
    if (userInfo) {
      try {
        const user = JSON.parse(userInfo)
        userRole.value = user.role || 'user'
        userName.value = user.username || user.name || '用户'
      } catch (e) {
        userRole.value = 'user'
        userName.value = '用户'
      }
    }
  }
}

// 导航方法
const goToPetProfile = () => router.push('/pet-profile')
const goToGrooming = () => router.push('/grooming')
const goToFoster = () => router.push('/foster')
const goToMedical = () => router.push('/medical')
const goToAppointments = () => router.push('/appointments')
const goToProducts = () => router.push('/products')
const goToCart = () => router.push('/cart')
const goToOrders = () => router.push('/orders')
const goToUserCenter = () => router.push('/user-center')
const goToLeaveApplications = () => router.push('/leave-applications')

let timeInterval = null

// 组件挂载时检查登录状态
onMounted(() => {
  checkLoginStatus()
  updateTime()
  timeInterval = setInterval(updateTime, 60000) // 每分钟更新一次
  
  // 启动统计数据动画
  startStatsAnimation()
})

onUnmounted(() => {
  if (timeInterval) {
    clearInterval(timeInterval)
  }
})

// 监听路由变化
watch(() => route.path, () => {
  if (route.path === '/') {
    checkLoginStatus()
    // 重置并重新启动统计数据动画
    displayStats.value = ['0', '0+', '0+', '0%']
    setTimeout(() => {
      startStatsAnimation()
    }, 100)
  }
})
</script>

<style scoped>
.home-container {
  padding: 0;
}

/* 登录前首页样式 */
.hero-section {
  background-color: #f0f9f0;
  padding: 8rem 2rem;
  text-align: center;
  background-image: url('../image/hero-bg.png');
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  color: white;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
  min-height: 500px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}

.hero-section h2 {
  font-size: 2.5rem;
  margin-bottom: 1rem;
  color: white;
}

.hero-section p {
  font-size: 1.2rem;
  margin-bottom: 2rem;
  color: white;
}

.hero-buttons {
  display: flex;
  gap: 1rem;
  justify-content: center;
  flex-wrap: wrap;
}

.btn {
  padding: 0.75rem 1.5rem;
  border-radius: 5px;
  text-decoration: none;
  font-weight: bold;
  transition: all 0.2s;
  display: inline-block;
}

.btn-primary {
  background-color: #4CAF50;
  color: white;
}

.btn-primary:hover {
  background-color: #45a049;
  transform: translateY(-2px);
}

.btn-secondary {
  background-color: white;
  color: #4CAF50;
  border: 2px solid #4CAF50;
}

.btn-secondary:hover {
  background-color: #4CAF50;
  color: white;
  transform: translateY(-2px);
}

/* 统计数据区域 */
.stats-section {
  background-color: white;
  padding: 3rem 2rem;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 2rem;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  margin: 2rem 0;
  border-radius: 8px;
}

.stat-item {
  /* 确保统计项内的元素垂直对齐 */
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 200px;
  white-space: normal;
  padding: 1.5rem;
  border-radius: 8px;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

/* 悬停效果 */
.stat-item:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 20px rgba(76, 175, 80, 0.15);
  background: linear-gradient(135deg, #f0f9f0 0%, #e8f5e8 100%);
}

/* 数字动画 */
.stat-number {
  font-size: 2.5rem;
  font-weight: bold;
  color: #4CAF50;
  margin: 0;
  /* 确保数字文本不换行 */
  white-space: nowrap;
  vertical-align: middle;
  transition: all 0.3s ease;
  position: relative;
  z-index: 2;
}

.stat-item h3 {
  color: #666;
  margin-bottom: 0.5rem;
  font-size: 1.1rem;
  /* 确保标题文本不换行 */
  white-space: nowrap;
  vertical-align: middle;
  transition: all 0.3s ease;
  position: relative;
  z-index: 2;
}

/* 数字增长时的发光效果 */
.stat-item::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  background: radial-gradient(circle, rgba(76, 175, 80, 0.2) 0%, transparent 70%);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  transition: all 0.6s ease;
  z-index: 1;
}

.stat-item:hover::before {
  width: 300px;
  height: 300px;
}

/* 响应式调整 */
@media (max-width: 768px) {
  .stats-section {
    grid-template-columns: repeat(2, 1fr);
    gap: 1.5rem;
  }
  
  .stat-item {
    min-height: 150px;
  }
  
  .stat-number {
    font-size: 2rem;
  }
  
  .stat-item h3 {
    font-size: 1rem;
  }
}

/* 地图区域 */
.map-section {
  padding: 3rem 2rem;
  background-color: #f8f9fa;
}

.map-section h3 {
  text-align: center;
  color: #333;
  margin-bottom: 2rem;
}

.map-placeholder {
  background-color: white;
  padding: 0;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  position: relative;
  overflow: hidden;
  background-image: url('../image/PetShop1.jpg');
  background-size: 100%;
  background-position: center;
  background-repeat: no-repeat;
  height: auto;
  aspect-ratio: 2.5 / 1;
}

.map-text {
  font-size: 1.2rem;
  color: white;
  font-weight: bold;
  margin-bottom: 1rem;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.8);
  /* 确保地图文本不换行 */
  white-space: nowrap;
  vertical-align: middle;
}

.map-markers {
  display: flex;
  gap: 2rem;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  /* 确保标记容器垂直对齐 */
  align-content: center;
}

.marker {
  background-color: #ff5722;
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 20px;
  font-size: 0.9rem;
  font-weight: bold;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
  animation: pulse 2s infinite;
  /* 确保标记文本不换行 */
  white-space: nowrap;
  vertical-align: middle;
  /* 确保标记垂直对齐 */
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

@keyframes pulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.1);
  }
}

/* 新闻区域 */
.news-section {
  padding: 3rem 2rem;
  background-color: white;
}

.news-section h3 {
  text-align: center;
  color: #333;
  margin-bottom: 2rem;
}

/* 登录后首页样式 */
.welcome-banner {
  background: linear-gradient(135deg, var(--color-success) 0%, #45a049 100%);
  color: white;
  padding: var(--spacing-2xl);
  margin-bottom: var(--spacing-xl);
  box-shadow: var(--shadow-md);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.welcome-content h2 {
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  margin: 0 0 var(--spacing-sm) 0;
}

.welcome-content p {
  font-size: var(--font-size-lg);
  opacity: 0.9;
  margin: 0;
}

.welcome-time {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  font-size: var(--font-size-lg);
  padding: var(--spacing-md) var(--spacing-lg);
}

.time-icon {
  font-size: var(--font-size-xl);
}



/* 快捷入口 */
.quick-section {
  margin: 1.5rem 0 3rem 0;
  padding: 0 var(--spacing-md);
}

.section-title {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
  margin: 0 0 var(--spacing-xl) 0;
}

.quick-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: var(--spacing-lg);
  width: 100%;
  max-width: 100%;
  margin: 0;
  padding: 0;
}

.quick-grid > :nth-child(n+6) {
  grid-column-end: span 1;
}

.quick-grid > :nth-child(n+6):nth-child(-n+9) {
  grid-column-end: span 1;
}

.quick-grid > :nth-child(10) {
  grid-column-end: span 1;
}

.quick-card {
  background-color: var(--color-bg-primary);
  border-radius: var(--radius-lg);
  padding: var(--spacing-2xl);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-md);
  cursor: pointer;
  transition: all var(--transition-base);
  border: 2px solid var(--color-border-light);
  text-align: center;
  min-height: 150px;
  justify-content: center;
}

.quick-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-md);
  border-color: var(--color-success);
}

.quick-icon {
  font-size: var(--font-size-5xl);
}

.quick-label {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  line-height: 1.4;
}

.admin-quick {
  border-color: var(--color-warning);
}

.admin-quick:hover {
  border-color: var(--color-warning);
  background-color: var(--color-warning-light);
}

/* 最新动态 */
.news-section-logged {
  margin: 3rem 0;
  padding: 0 var(--spacing-md);
}

/* 纵向排列的新闻卡片容器 */
.news-vertical-cards {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 100%;
}

/* 单个纵向新闻卡片 */
.news-vertical-card {
  display: flex;
  gap: 1rem;
  padding: 1rem;
  background-color: var(--color-bg-primary);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-lg);
  transition: all var(--transition-base);
  cursor: pointer;
}

/* 新闻卡片悬停效果 */
.news-vertical-card:hover {
  background-color: #f0f9f0;
  border-color: var(--color-success);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transform: translateY(-1px);
}

/* 日期徽章 */
.news-date-badge {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 60px;
  background-color: #4CAF50;
  color: white;
  border-radius: var(--radius-md);
  padding: 0.5rem;
  flex-shrink: 0;
  font-weight: bold;
}

/* 日期天数 */
.news-day {
  font-size: 1.5rem;
  line-height: 1;
}

/* 日期月份 */
.news-month {
  font-size: 0.8rem;
  margin-top: 0.25rem;
}

/* 新闻内容 */
.news-vertical-content {
  flex: 1;
}

/* 新闻标题 */
.news-vertical-content h4 {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  margin: 0 0 var(--spacing-sm) 0;
}

/* 新闻描述 */
.news-vertical-content p {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin: 0;
  line-height: var(--line-height-relaxed);
}

/* 响应式设计 */
@media (max-width: 768px) {
  .hero-section h2 {
    font-size: 2rem;
    /* 确保标题在移动端也不换行 */
    white-space: nowrap;
  }
  
  .hero-buttons {
    flex-direction: column;
    align-items: center;
  }
  
  .stats-section {
    grid-template-columns: repeat(2, 1fr);
    gap: 1.5rem;
  }
  
  /* 确保统计项在移动端的显示 */
  .stat-item {
    min-height: 150px;
  }
  
  .stat-item h3 {
    font-size: 1rem;
  }
  
  .stat-number {
    font-size: 2rem;
  }
  
  /* 确保地图文本在移动端也能正常显示 */
  .map-text {
    font-size: 1rem;
  }
  
  .map-markers {
    gap: 1rem;
  }
  
  .marker {
    font-size: 0.8rem;
    padding: 0.4rem 0.8rem;
  }
  
  /* 登录后首页响应式 */
  .welcome-banner {
    flex-direction: column;
    gap: var(--spacing-md);
    padding: var(--spacing-lg);
  }
  
  .welcome-content h2 {
    font-size: var(--font-size-2xl);
  }
  

  
  .quick-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  @media (min-width: 768px) {
    .quick-grid {
      grid-template-columns: repeat(3, 1fr);
    }
  }
  
  @media (min-width: 1024px) {
    .quick-grid {
      grid-template-columns: repeat(5, 1fr);
    }
  }
  
  .news-cards {
    grid-template-columns: 1fr;
  }
}
</style>