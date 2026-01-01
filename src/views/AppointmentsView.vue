<template>
  <div class="appointments-view">
    <h2>预约管理</h2>

    <!-- 筛选条件 -->
    <div class="filter-section">
      <div class="filter-row">
        <div class="filter-item">
          <label>预约类型</label>
          <select v-model="filterType">
            <option value="">全部类型</option>
            <option value="beauty">洗护服务</option>
            <option value="foster">寄养服务</option>
            <option value="medical">医疗服务</option>
          </select>
        </div>
        <div class="filter-item">
          <label>预约状态</label>
          <select v-model="filterStatus">
            <option value="">全部状态</option>
            <option value="pending">待确认</option>
            <option value="confirmed">已确认</option>
            <option value="completed">已完成</option>
            <option value="cancelled">已取消</option>
          </select>
        </div>
        <button class="filter-btn" @click="loadAppointments" :disabled="isLoading">
          <span>🔍</span> 查询
        </button>
        <button class="reset-btn" @click="resetFilters">
          <span>♻️</span> 重置
        </button>
      </div>
    </div>

    <!-- 加载状态 -->
    <div v-if="isLoading" class="loading">
      <div class="loading-spinner"></div>
      <p>正在加载预约数据...</p>
    </div>

    <!-- 预约列表 -->
    <div v-else-if="appointments.length > 0" class="appointments-list">
      <div class="table-wrapper">
        <table class="appointments-table">
          <thead>
          <tr>
            <th>预约ID</th>
            <th>类型</th>
            <th v-if="isAdmin">用户</th>
            <th>宠物名称</th>
            <th>服务项目</th>
            <th v-if="isAdmin">门店</th>
            <th>预约时间</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
          </thead>
          <tbody>
          <tr v-for="appt in appointments" :key="appt.id">
            <td>{{ appt.id }}</td>
            <td>
                <span :class="['type-tag', appt.type]">
                  {{ getTypeName(appt.type) }}
                </span>
            </td>
            <td v-if="isAdmin">{{ appt.userName || '-' }}</td>
            <td>{{ appt.petName || '-' }}</td>
            <td>{{ appt.serviceName || '-' }}</td>
            <td v-if="isAdmin">{{ appt.storeName || '-' }}</td>
            <td>{{ formatDateTime(appt.appointmentTime) }}</td>
            <td>
                <span :class="['status-tag', appt.status]">
                  {{ getStatusName(appt.status) }}
                </span>
            </td>
            <td>
              <button class="action-btn view" @click="viewDetail(appt)">
                查看
              </button>
              <button
                  v-if="appt.status === 'pending'"
                  class="action-btn cancel"
                  @click="cancelAppointment(appt)"
              >
                取消
              </button>
            </td>
          </tr>
          </tbody>
        </table>
      </div>

      <!-- 分页 -->
      <div class="pagination">
        <button
            :disabled="currentPage <= 1"
            @click="changePage(currentPage - 1)"
        >
          上一页
        </button>
        <span>第 {{ currentPage }} / {{ totalPages }} 页</span>
        <button
            :disabled="currentPage >= totalPages"
            @click="changePage(currentPage + 1)"
        >
          下一页
        </button>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else class="empty-state">
      <div class="empty-icon">📅</div>
      <p>暂无预约记录</p>
    </div>

    <!-- 详情弹窗 -->
    <div v-if="showDetailModal" class="modal-overlay" @click.self="closeDetailModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>预约详情</h3>
          <button class="close-btn" @click="closeDetailModal">×</button>
        </div>
        <div class="modal-body" v-if="selectedAppointment">
          <div class="detail-row">
            <span class="label">预约ID:</span>
            <span class="value">{{ selectedAppointment.id }}</span>
          </div>
          <div class="detail-row">
            <span class="label">预约类型:</span>
            <span class="value">{{ getTypeName(selectedAppointment.type) }}</span>
          </div>
          <div class="detail-row" v-if="isAdmin && selectedAppointment.userName">
            <span class="label">用户:</span>
            <span class="value">{{ selectedAppointment.userName }}</span>
          </div>
          <div class="detail-row">
            <span class="label">宠物名称:</span>
            <span class="value">{{ selectedAppointment.petName || '-' }}</span>
          </div>
          <div class="detail-row">
            <span class="label">服务项目:</span>
            <span class="value">{{ selectedAppointment.serviceName || '-' }}</span>
          </div>
          <div class="detail-row" v-if="isAdmin && selectedAppointment.storeName">
            <span class="label">门店:</span>
            <span class="value">{{ selectedAppointment.storeName }}</span>
          </div>
          <div class="detail-row">
            <span class="label">预约时间:</span>
            <span class="value">{{ formatDateTime(selectedAppointment.appointmentTime) }}</span>
          </div>
          <div class="detail-row">
            <span class="label">状态:</span>
            <span :class="['status-tag', selectedAppointment.status]">
              {{ getStatusName(selectedAppointment.status) }}
            </span>
          </div>
          <div class="detail-row" v-if="selectedAppointment.remark">
            <span class="label">备注:</span>
            <span class="value">{{ selectedAppointment.remark }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { beautyAPI, fosterAPI, medicalRecordAPI } from '../api/api.js'

// 数据存储
const appointments = ref([])
const isLoading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 筛选条件
const filterType = ref('')
const filterStatus = ref('')

// 弹窗
const showDetailModal = ref(false)
const selectedAppointment = ref(null)

// 计算属性 - 总页数
const totalPages = computed(() => Math.ceil(total.value / pageSize.value) || 1)

// 是否是管理员
const isAdmin = ref(false)

/**
 * 获取用户信息（从本地存储）
 * @returns {object|null} 用户信息对象
 */
const getUserInfo = () => {
  try {
    const userInfo = localStorage.getItem('userInfo')
    if (userInfo) {
      return JSON.parse(userInfo)
    }
  } catch (e) {
    console.error('获取用户信息失败:', e)
  }
  return null
}

/**
 * 获取用户ID（从本地存储）
 * @returns {string|number|null} 用户ID
 */
const getUserId = () => {
  const user = getUserInfo()
  return user ? (user.userId || user.id || null) : null
}

/**
 * 检查是否是管理员
 * @returns {boolean} 是否是管理员
 */
const checkIsAdmin = () => {
  const user = getUserInfo()
  if (user) {
    isAdmin.value = user.role === 'admin' || user.role === 'super_admin'
  }
  return isAdmin.value
}

/**
 * 加载预约数据
 */
const loadAppointments = async () => {
  // 防止重复加载
  if (isLoading.value) return

  const userId = getUserId()
  if (!userId) {
    alert('请先登录')
    return
  }

  // 检查是否是管理员
  const admin = checkIsAdmin()

  isLoading.value = true
  try {
    const allAppointments = []

    // 根据筛选类型加载对应数据
    if (!filterType.value || filterType.value === 'beauty') {
      let beautyRes
      if (admin) {
        // 管理员获取所有美容服务记录
        beautyRes = await beautyAPI.getAllBeautyServicesAdmin(1, 100)
      } else {
        // 普通用户获取自己的记录
        beautyRes = await beautyAPI.getUserBeautyServices(userId)
      }
      if (beautyRes?.code === 200 && beautyRes.data) {
        const beautyList = Array.isArray(beautyRes.data) 
          ? beautyRes.data 
          : (beautyRes.data.list || beautyRes.data.records || [])
        beautyList.forEach(item => {
          allAppointments.push({
            id: item.apptId || item.id,
            type: 'beauty',
            petName: item.petName,
            userName: item.userName || item.customerName || '-',
            serviceName: item.beautyNames?.join(', ') || item.beautyName || item.serviceName || '洗护服务',
            appointmentTime: item.apptTime || item.appointmentTime,
            status: mapStatus(item.apptStatus || item.status),
            remark: item.remark,
            storeName: item.storeName || '-'
          })
        })
      }
    }

    if (!filterType.value || filterType.value === 'foster') {
      let fosterRes
      if (admin) {
        // 管理员获取所有寄养记录
        fosterRes = await fosterAPI.getAllFosterRecords(1, 100)
      } else {
        // 普通用户获取自己的记录
        fosterRes = await fosterAPI.getUserFosterRecords(userId)
      }
      if (fosterRes?.code === 200 && fosterRes.data) {
        const fosterList = Array.isArray(fosterRes.data) 
          ? fosterRes.data 
          : (fosterRes.data.list || fosterRes.data.records || [])
        fosterList.forEach(item => {
          allAppointments.push({
            id: item.fosterId || item.id,
            type: 'foster',
            petName: item.petName,
            userName: item.userName || item.customerName || '-',
            serviceName: '寄养服务',
            appointmentTime: item.startDate || item.appointmentTime,
            status: mapStatus(item.fosterStatus || item.status),
            remark: item.remark || item.fosterRemarks,
            storeName: item.storeName || '-'
          })
        })
      }
    }

    if (!filterType.value || filterType.value === 'medical') {
      let medicalRes
      if (admin) {
        // 管理员获取所有医疗记录
        medicalRes = await medicalRecordAPI.getAllMedicalRecords(1, 100)
      } else {
        // 普通用户获取自己的记录
        medicalRes = await medicalRecordAPI.getUserMedicalRecords(userId)
      }
      if (medicalRes?.code === 200 && medicalRes.data) {
        const medicalList = Array.isArray(medicalRes.data) 
          ? medicalRes.data 
          : (medicalRes.data.list || medicalRes.data.records || [])
        medicalList.forEach(item => {
          allAppointments.push({
            id: item.medicalId || item.id,
            type: 'medical',
            petName: item.petName,
            userName: item.userName || item.customerName || '-',
            serviceName: item.diagnosis || '医疗服务',
            appointmentTime: item.medicalTime || item.visitDate || item.appointmentTime,
            status: mapStatus(item.status),
            remark: item.remark || item.followUpAdvice,
            storeName: item.storeName || '-'
          })
        })
      }
    }

    // 状态筛选
    let filtered = allAppointments
    if (filterStatus.value) {
      filtered = allAppointments.filter(a => a.status === filterStatus.value)
    }

    // 按时间倒序排序
    filtered.sort((a, b) => {
      const timeA = a.appointmentTime ? new Date(a.appointmentTime).getTime() : 0
      const timeB = b.appointmentTime ? new Date(b.appointmentTime).getTime() : 0
      return timeB - timeA
    })

    // 分页处理
    total.value = filtered.length
    const start = (currentPage.value - 1) * pageSize.value
    appointments.value = filtered.slice(start, start + pageSize.value)

  } catch (error) {
    console.error('加载预约数据失败:', error)
    alert('加载预约数据失败: ' + (error.message || '网络异常'))
  } finally {
    isLoading.value = false
  }
}

/**
 * 状态映射（兼容字符串/数字状态）
 * @param {string|number} status 原始状态
 * @returns {string} 统一状态标识
 */
const mapStatus = (status) => {
  if (!status) return 'pending'

  const statusStr = String(status).toLowerCase().trim()
  // 数字状态映射（1=待确认，2=已确认，3=已完成，4=已取消）
  const numStatusMap = {
    '1': 'pending',
    '2': 'confirmed',
    '3': 'completed',
    '4': 'cancelled'
  }

  if (numStatusMap[statusStr]) return numStatusMap[statusStr]

  // 字符串状态映射
  if (statusStr.includes('完成') || statusStr === 'completed') return 'completed'
  if (statusStr.includes('取消') || statusStr === 'cancelled') return 'cancelled'
  if (statusStr.includes('确认') || statusStr === 'confirmed') return 'confirmed'
  return 'pending'
}

/**
 * 获取类型名称
 * @param {string} type 类型标识
 * @returns {string} 类型名称
 */
const getTypeName = (type) => {
  const typeMap = {
    beauty: '洗护服务',
    foster: '寄养服务',
    medical: '医疗服务'
  }
  return typeMap[type] || '未知类型'
}

/**
 * 获取状态名称
 * @param {string} status 状态标识
 * @returns {string} 状态名称
 */
const getStatusName = (status) => {
  const statusMap = {
    pending: '待确认',
    confirmed: '已确认',
    completed: '已完成',
    cancelled: '已取消'
  }
  return statusMap[status] || '未知状态'
}

/**
 * 格式化日期时间
 * @param {string|number} dateTime 日期时间字符串/时间戳
 * @returns {string} 格式化后的时间
 */
const formatDateTime = (dateTime) => {
  if (!dateTime) return '-'

  try {
    // 处理时间戳
    const timestamp = typeof dateTime === 'number' ? dateTime : Date.parse(dateTime)
    if (isNaN(timestamp)) return dateTime

    const date = new Date(timestamp)
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch (error) {
    console.error('日期格式化失败:', error)
    return dateTime
  }
}

/**
 * 重置筛选条件
 */
const resetFilters = () => {
  filterType.value = ''
  filterStatus.value = ''
  currentPage.value = 1
  loadAppointments()
}

/**
 * 切换分页
 * @param {number} page 目标页码
 */
const changePage = (page) => {
  // 页码边界校验
  if (page < 1 || page > totalPages.value) return
  currentPage.value = page
  loadAppointments()
}

/**
 * 查看预约详情
 * @param {object} appt 预约数据
 */
const viewDetail = (appt) => {
  selectedAppointment.value = { ...appt } // 深拷贝避免原数据修改
  showDetailModal.value = true
}

/**
 * 关闭详情弹窗
 */
const closeDetailModal = () => {
  showDetailModal.value = false
  selectedAppointment.value = null
}

/**
 * 取消预约
 * @param {object} appt 预约数据
 */
const cancelAppointment = async (appt) => {
  if (!confirm('确认要取消该预约吗？')) return

  try {
    let result
    // 按类型调用对应取消接口
    switch (appt.type) {
      case 'beauty':
        result = await beautyAPI.cancelBeautyAppointment(appt.id)
        break
      case 'foster':
        result = await fosterAPI.cancelFosterAppointment(appt.id) // 补充寄养取消接口
        break
      case 'medical':
        result = await medicalRecordAPI.cancelMedicalAppointment(appt.id) // 补充医疗取消接口
        break
      default:
        alert('暂不支持该类型预约的取消操作')
        return
    }

    if (result?.code === 200) {
      alert('取消成功')
      loadAppointments() // 重新加载数据
    } else {
      alert('取消失败: ' + (result?.message || '操作失败'))
    }
  } catch (error) {
    console.error('取消预约失败:', error)
    alert('取消预约失败: ' + (error.message || '网络异常'))
  }
}

// 组件挂载初始化
onMounted(() => {
  loadAppointments()
})
</script>

<style scoped>
.appointments-view {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.appointments-view h2 {
  color: #333;
  margin-bottom: 20px;
  font-size: 22px;
  font-weight: 600;
}

/* 筛选条件区域 */
.filter-section {
  background: #f8f9fa;
  padding: 16px;
  border-radius: 8px;
  margin-bottom: 20px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.filter-row {
  display: flex;
  gap: 16px;
  align-items: flex-end;
  flex-wrap: wrap;
}

.filter-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  min-width: 140px;
}

.filter-item label {
  font-size: 14px;
  color: #666;
  font-weight: 500;
}

.filter-item select {
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 14px;
  transition: border-color 0.2s;
}

.filter-item select:focus {
  outline: none;
  border-color: #4CAF50;
}

.filter-btn, .reset-btn {
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
  transition: background-color 0.2s;
  white-space: nowrap;
}

.filter-btn {
  background: #4CAF50;
  color: white;
}

.filter-btn:hover:not(:disabled) {
  background: #43a047;
}

.filter-btn:disabled {
  background: #a5d6a7;
  cursor: not-allowed;
}

.reset-btn {
  background: #f5f5f5;
  color: #666;
}

.reset-btn:hover {
  background: #e9e9e9;
}

/* 加载状态 */
.loading {
  text-align: center;
  padding: 60px;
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

/* 表格区域 */
.table-wrapper {
  overflow-x: auto;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.appointments-table {
  width: 100%;
  border-collapse: collapse;
  background: white;
}

.appointments-table th,
.appointments-table td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid #eee;
  font-size: 14px;
}

.appointments-table th {
  background: #f8f9fa;
  font-weight: 600;
  color: #555;
}

/* 标签样式 */
.type-tag, .status-tag {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}

/* 类型标签配色 */
.type-tag.beauty { background: #e3f2fd; color: #1976d2; }
.type-tag.foster { background: #fff3e0; color: #f57c00; }
.type-tag.medical { background: #ffebee; color: #d32f2f; }

/* 状态标签配色 */
.status-tag.pending { background: #fff8e1; color: #ffa000; }
.status-tag.confirmed { background: #e8f5e9; color: #388e3c; }
.status-tag.completed { background: #e3f2fd; color: #1976d2; }
.status-tag.cancelled { background: #fafafa; color: #9e9e9e; }

/* 操作按钮 */
.action-btn {
  padding: 4px 12px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  margin-right: 8px;
  font-size: 12px;
  transition: background-color 0.2s;
}

.action-btn.view {
  background: #e3f2fd;
  color: #1976d2;
}

.action-btn.view:hover {
  background: #bbdefb;
}

.action-btn.cancel {
  background: #ffebee;
  color: #d32f2f;
}

.action-btn.cancel:hover {
  background: #ffcdd2;
}

/* 分页区域 */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  margin-top: 20px;
}

.pagination button {
  padding: 8px 16px;
  border: 1px solid #ddd;
  background: white;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
}

.pagination button:hover:not(:disabled) {
  border-color: #4CAF50;
  color: #4CAF50;
}

.pagination button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pagination span {
  font-size: 14px;
  color: #666;
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 60px;
  color: #999;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
  color: #ddd;
}

.empty-state p {
  font-size: 16px;
  margin: 0;
}

/* 弹窗样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(2px);
}

.modal-content {
  background: white;
  border-radius: 12px;
  width: 90%;
  max-width: 500px;
  max-height: 80vh;
  overflow-y: auto;
  box-shadow: 0 4px 20px rgba(0,0,0,0.15);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #eee;
}

.modal-header h3 {
  margin: 0;
  color: #333;
  font-size: 18px;
  font-weight: 600;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #999;
  line-height: 1;
  transition: color 0.2s;
}

.close-btn:hover {
  color: #333;
}

.modal-body {
  padding: 20px;
}

.detail-row {
  display: flex;
  margin-bottom: 12px;
  font-size: 14px;
}

.detail-row .label {
  width: 100px;
  color: #666;
  flex-shrink: 0;
  font-weight: 500;
}

.detail-row .value {
  color: #333;
  flex: 1;
}

/* 响应式适配 */
@media (max-width: 768px) {
  .appointments-view {
    padding: 12px;
  }

  .filter-row {
    gap: 12px;
  }

  .appointments-table th,
  .appointments-table td {
    padding: 8px 6px;
    font-size: 13px;
  }

  .action-btn {
    padding: 4px 8px;
    margin-right: 4px;
  }

  .modal-content {
    max-width: 95%;
  }
}
</style>