<template>
  <div class="report-view">
    <h2>运营报表</h2>

    <!-- 查询条件 -->
    <div class="query-section">
      <div class="query-row">
        <div class="query-item">
          <label>开始月份</label>
          <input type="month" v-model="startMonth" :max="endMonth">
        </div>
        <div class="query-item">
          <label>结束月份</label>
          <input type="month" v-model="endMonth" :min="startMonth">
        </div>
        <div class="query-item">
          <label>门店筛选</label>
          <select v-model="selectedStoreId">
            <option :value="null">全部门店</option>
            <option v-for="store in stores" :key="store.storeId" :value="store.storeId">
              {{ store.storeName }}
            </option>
          </select>
        </div>
        <button class="query-btn" @click="queryReport" :disabled="isLoading">
          {{ isLoading ? '查询中...' : '查询报表' }}
        </button>
      </div>
    </div>

    <!-- 加载状态 -->
    <div v-if="isLoading" class="loading">
      <div class="loading-spinner"></div>
      <p>正在加载报表数据...</p>
    </div>

    <!-- 报表数据 -->
    <div v-else-if="reportData" class="report-content">
      <!-- 汇总卡片 -->
      <div class="summary-section">
        <h3>汇总数据 ({{ reportData.startMonth }} ~ {{ reportData.endMonth }})</h3>
        <div class="summary-cards">
          <div class="summary-card">
            <div class="card-icon">👥</div>
            <div class="card-content">
              <div class="card-value">{{ reportData.totalNewUserCount || 0 }}</div>
              <div class="card-label">新增用户</div>
            </div>
          </div>
          <div class="summary-card">
            <div class="card-icon">📝</div>
            <div class="card-content">
              <div class="card-value">{{ reportData.totalOrderCount || 0 }}</div>
              <div class="card-label">总订单数</div>
            </div>
          </div>
          <div class="summary-card highlight">
            <div class="card-icon">💰</div>
            <div class="card-content">
              <div class="card-value">¥{{ formatMoney(reportData.totalRevenue) }}</div>
              <div class="card-label">总营收</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 各服务类型统计 -->
      <div class="service-section">
        <h3>各服务类型统计</h3>
        <div class="service-cards">
          <div class="service-card beauty">
            <div class="service-header">
              <span class="service-icon">🧴</span>
              <span class="service-name">洗护服务</span>
            </div>
            <div class="service-stats">
              <div class="stat-item">
                <span class="stat-label">订单数</span>
                <span class="stat-value">{{ reportData.totalBeautyOrderCount || 0 }}</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">营收</span>
                <span class="stat-value">¥{{ formatMoney(reportData.totalBeautyRevenue) }}</span>
              </div>
            </div>
          </div>
          <div class="service-card foster">
            <div class="service-header">
              <span class="service-icon">🏠</span>
              <span class="service-name">寄养服务</span>
            </div>
            <div class="service-stats">
              <div class="stat-item">
                <span class="stat-label">订单数</span>
                <span class="stat-value">{{ reportData.totalFosterOrderCount || 0 }}</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">营收</span>
                <span class="stat-value">¥{{ formatMoney(reportData.totalFosterRevenue) }}</span>
              </div>
            </div>
          </div>
          <div class="service-card medical">
            <div class="service-header">
              <span class="service-icon">🏥</span>
              <span class="service-name">医疗服务</span>
            </div>
            <div class="service-stats">
              <div class="stat-item">
                <span class="stat-label">订单数</span>
                <span class="stat-value">{{ reportData.totalMedicalOrderCount || 0 }}</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">营收</span>
                <span class="stat-value">¥{{ formatMoney(reportData.totalMedicalRevenue) }}</span>
              </div>
            </div>
          </div>
          <div class="service-card product">
            <div class="service-header">
              <span class="service-icon">🛒</span>
              <span class="service-name">商品销售</span>
            </div>
            <div class="service-stats">
              <div class="stat-item">
                <span class="stat-label">销售额</span>
                <span class="stat-value">¥{{ formatMoney(reportData.totalProductSales) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 月度明细数据 -->
      <div class="detail-section" v-if="reportData.monthlyDetails && reportData.monthlyDetails.length > 0">
        <h3>月度明细</h3>
        <div class="table-wrapper">
          <table class="detail-table">
            <thead>
            <tr>
              <th>月份</th>
              <th>门店</th>
              <th>新增用户</th>
              <th>总订单</th>
              <th>洗护订单</th>
              <th>寄养订单</th>
              <th>医疗订单</th>
              <th>洗护营收</th>
              <th>寄养营收</th>
              <th>医疗营收</th>
              <th>商品销售</th>
              <th>总营收</th>
            </tr>
            </thead>
            <tbody>
            <tr v-for="(detail, index) in reportData.monthlyDetails" :key="index">
              <td>{{ detail.statMonth }}</td>
              <td>{{ detail.storeName || '全部' }}</td>
              <td>{{ detail.newUserCount || 0 }}</td>
              <td>{{ detail.totalOrderCount || 0 }}</td>
              <td>{{ detail.beautyOrderCount || 0 }}</td>
              <td>{{ detail.fosterOrderCount || 0 }}</td>
              <td>{{ detail.medicalOrderCount || 0 }}</td>
              <td>¥{{ formatMoney(detail.beautyRevenue) }}</td>
              <td>¥{{ formatMoney(detail.fosterRevenue) }}</td>
              <td>¥{{ formatMoney(detail.medicalRevenue) }}</td>
              <td>¥{{ formatMoney(detail.productSales) }}</td>
              <td class="total-cell">¥{{ formatMoney(detail.totalRevenue) }}</td>
            </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div v-else class="no-detail">
        <p>暂无月度明细数据</p>
      </div>
    </div>

    <!-- 无数据状态 -->
    <div v-else class="no-data">
      <div class="no-data-icon">📊</div>
      <p>请选择月份后点击"查询报表"</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { reportAPI, storeAPI } from '../api/api.js'

const router = useRouter()

// 数据存储
const reportData = ref(null)
const stores = ref([])
const isLoading = ref(false)

// 查询条件
const startMonth = ref('')
const endMonth = ref('')
const selectedStoreId = ref(null)

/**
 * 初始化默认月份（当前月份）
 */
const initDefaultMonth = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const currentMonth = `${year}-${month}`
  startMonth.value = currentMonth
  endMonth.value = currentMonth
}

/**
 * 权限校验（仅管理员可访问）
 * @returns {boolean} 是否有权限
 */
const checkPermission = () => {
  try {
    const userInfoStr = localStorage.getItem('userInfo')
    if (!userInfoStr) {
      alert('请先登录系统')
      router.push('/login')
      return false
    }

    const userInfo = JSON.parse(userInfoStr)
    // 校验用户角色
    if (userInfo.role !== 'admin' && userInfo.role !== 'super_admin') {
      alert('您没有权限访问报表页面，请联系管理员')
      router.push('/')
      return false
    }
    return true
  } catch (error) {
    console.error('用户信息解析失败:', error)
    alert('用户信息异常，请重新登录')
    router.push('/login')
    return false
  }
}

/**
 * 加载门店列表
 */
const loadStores = async () => {
  try {
    const response = await storeAPI.getStores(1, 100)
    // 兼容不同返回格式
    if (response.code === 200 && response.data) {
      stores.value = Array.isArray(response.data.list)
          ? response.data.list
          : Array.isArray(response.data)
              ? response.data
              : []
    }
  } catch (error) {
    console.error('加载门店列表失败:', error)
    alert('加载门店列表失败，将使用默认筛选条件')
  }
}

/**
 * 查询报表数据
 */
const queryReport = async () => {
  // 基础校验
  if (!startMonth.value || !endMonth.value) {
    alert('请选择开始月份和结束月份')
    return
  }

  if (startMonth.value > endMonth.value) {
    alert('开始月份不能晚于结束月份')
    return
  }

  try {
    isLoading.value = true
    // 调用报表接口
    const response = await reportAPI.getMonthlyReportSummary(
        startMonth.value,
        endMonth.value,
        selectedStoreId.value
    )

    if (response.code === 200 && response.data) {
      reportData.value = response.data
    } else {
      reportData.value = null
      alert(`查询失败：${response.message || '未知错误'}`)
    }
  } catch (error) {
    console.error('查询报表失败:', error)
    alert(`查询报表失败：${error.message || '网络异常'}`)
    reportData.value = null
  } finally {
    isLoading.value = false
  }
}

/**
 * 格式化金额（保留2位小数，千分位分隔）
 * @param {number|string} value - 金额值
 * @returns {string} 格式化后的金额
 */
const formatMoney = (value) => {
  if (value === null || value === undefined || isNaN(Number(value))) {
    return '0.00'
  }
  // 保留2位小数 + 千分位分隔
  return Number(value).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

// 组件挂载初始化
onMounted(() => {
  if (checkPermission()) {
    initDefaultMonth()
    loadStores()
  }
})
</script>

<style scoped>
/* 基础样式 */
.report-view {
  max-width: 1400px;
  margin: 0 auto;
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.report-view h2 {
  color: #333;
  font-size: 24px;
  margin: 0 0 24px 0;
  font-weight: 600;
}

/* 查询条件区域 */
.query-section {
  background-color: #f8f9fa;
  padding: 20px;
  border-radius: 12px;
  margin-bottom: 24px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.query-row {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.query-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
  min-width: 180px;
}

.query-item label {
  font-size: 14px;
  color: #555;
  font-weight: 500;
}

.query-item input,
.query-item select {
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 14px;
  transition: border-color 0.2s;
}

.query-item input:focus,
.query-item select:focus {
  outline: none;
  border-color: #4CAF50;
}

.query-btn {
  padding: 10px 24px;
  background-color: #4CAF50;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s;
  white-space: nowrap;
}

.query-btn:hover:not(:disabled) {
  background-color: #43a047;
}

.query-btn:disabled {
  background-color: #a5d6a7;
  cursor: not-allowed;
}

/* 加载状态 */
.loading {
  text-align: center;
  padding: 60px 0;
  color: #666;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #4CAF50;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 16px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 汇总数据区域 */
.summary-section {
  margin-bottom: 32px;
}

.summary-section h3 {
  color: #333;
  font-size: 18px;
  margin: 0 0 16px 0;
  font-weight: 600;
}

.summary-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
}

.summary-card {
  background-color: white;
  padding: 20px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
  display: flex;
  align-items: center;
  gap: 16px;
  transition: transform 0.2s;
}

.summary-card:hover {
  transform: translateY(-4px);
}

.summary-card.highlight {
  background: linear-gradient(135deg, #f9fff9 0%, #e8f5e9 100%);
  border: 1px solid #4CAF50;
}

.card-icon {
  font-size: 36px;
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f5f5f5;
  border-radius: 10px;
}

.summary-card.highlight .card-icon {
  background-color: #4CAF50;
  color: white;
}

.card-content {
  flex: 1;
}

.card-value {
  font-size: 28px;
  font-weight: 700;
  color: #333;
  margin-bottom: 4px;
}

.summary-card.highlight .card-value {
  color: #4CAF50;
}

.card-label {
  font-size: 14px;
  color: #777;
}

/* 服务类型统计 */
.service-section {
  margin-bottom: 32px;
}

.service-section h3 {
  color: #333;
  font-size: 18px;
  margin: 0 0 16px 0;
  font-weight: 600;
}

.service-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

.service-card {
  background-color: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
  overflow: hidden;
  transition: transform 0.2s;
}

.service-card:hover {
  transform: translateY(-4px);
}

/* 不同服务类型的主题色 */
.service-card.beauty {
  border-top: 4px solid #2196F3;
}

.service-card.foster {
  border-top: 4px solid #FF9800;
}

.service-card.medical {
  border-top: 4px solid #F44336;
}

.service-card.product {
  border-top: 4px solid #9C27B0;
}

.service-header {
  padding: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid #f5f5f5;
}

.service-icon {
  font-size: 24px;
}

.service-name {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.service-stats {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stat-label {
  font-size: 14px;
  color: #777;
}

.stat-value {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

/* 月度明细区域 */
.detail-section {
  margin-bottom: 24px;
}

.detail-section h3 {
  color: #333;
  font-size: 18px;
  margin: 0 0 16px 0;
  font-weight: 600;
}

.table-wrapper {
  overflow-x: auto;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
}

.detail-table {
  width: 100%;
  border-collapse: collapse;
  background-color: white;
}

.detail-table th {
  background-color: #f8f9fa;
  padding: 12px 8px;
  text-align: left;
  font-size: 13px;
  font-weight: 600;
  color: #555;
  white-space: nowrap;
  border-bottom: 2px solid #eee;
}

.detail-table td {
  padding: 12px 8px;
  font-size: 13px;
  color: #333;
  border-bottom: 1px solid #eee;
  white-space: nowrap;
}

.detail-table .total-cell {
  font-weight: 700;
  color: #4CAF50;
}

/* 空状态样式 */
.no-detail, .no-data {
  text-align: center;
  padding: 60px 0;
  color: #999;
}

.no-data-icon {
  font-size: 60px;
  margin-bottom: 16px;
  color: #ddd;
}

.no-detail p, .no-data p {
  font-size: 16px;
  margin: 0;
}

/* 响应式适配 */
@media (max-width: 768px) {
  .report-view {
    padding: 12px;
  }

  .query-row {
    gap: 12px;
  }

  .summary-card {
    padding: 16px;
  }

  .card-value {
    font-size: 24px;
  }

  .detail-table th, .detail-table td {
    padding: 8px 4px;
    font-size: 12px;
  }
}

</style>
