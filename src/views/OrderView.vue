<template>
  <div class="order-container">
    <h2>{{ isAdmin ? '订单管理' : '我的订单' }}</h2>

    <!-- 管理员视图 -->
    <template v-if="isAdmin">
      <!-- 操作栏 -->
      <div class="action-bar">
        <button class="btn btn-primary" @click="openAddModal">添加订单</button>
        <button class="btn btn-secondary" @click="refreshList" :disabled="isLoading">
          {{ isLoading ? '刷新中...' : '刷新列表' }}
        </button>
      </div>

      <!-- 筛选区域 -->
      <div class="filter-section">
        <select v-model="statusFilter" @change="() => loadAllOrders(1)">
          <option value="">全部状态</option>
          <option value="未支付">未支付</option>
          <option value="已支付">已支付</option>
          <option value="已退款">已退款</option>
          <option value="已取消">已取消</option>
        </select>
      </div>

      <!-- 加载状态 -->
      <div v-if="isLoading" class="loading">
        <p>正在加载订单数据...</p>
      </div>

      <!-- 订单表格 -->
      <div v-else-if="allOrders.length > 0" class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>订单ID</th>
              <th>用户</th>
              <th>预约ID</th>
              <th>总金额</th>
              <th>支付状态</th>
              <th>支付方式</th>
              <th>支付时间</th>
              <th>创建时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="order in filteredOrders" :key="order.orderId">
              <td>{{ order.orderId }}</td>
              <td>{{ order.userName || order.userId || '-' }}</td>
              <td>{{ order.apptId || '-' }}</td>
              <td class="amount">¥{{ formatAmount(order.totalAmount) }}</td>
              <td>
                <span :class="['status-badge', getStatusClass(order.payStatus)]">
                  {{ order.payStatus || '未支付' }}
                </span>
              </td>
              <td>{{ order.payMethod || '-' }}</td>
              <td>{{ formatDate(order.payTime) }}</td>
              <td>{{ formatDate(order.orderCreateTime) }}</td>
              <td class="action-cell">
                <button class="btn btn-sm" @click="viewDetail(order)">查看</button>
                <button class="btn btn-sm btn-secondary" @click="openEditModal(order)">编辑</button>
                <button 
                  v-if="order.payStatus === '已支付'" 
                  class="btn btn-sm btn-warning" 
                  @click="refundOrder(order.orderId)"
                >退款</button>
                <button class="btn btn-sm btn-danger" @click="confirmDelete(order.orderId)">删除</button>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- 分页 -->
        <div class="pagination">
          <button :disabled="pageNum <= 1" @click="() => loadAllOrders(pageNum - 1)">上一页</button>
          <span>第 {{ pageNum }} 页 / 共 {{ totalPages }} 页</span>
          <button :disabled="pageNum >= totalPages" @click="() => loadAllOrders(pageNum + 1)">下一页</button>
        </div>
      </div>

      <!-- 空状态 -->
      <div v-else class="empty-state">
        <p>暂无订单记录</p>
      </div>
    </template>

    <!-- 用户视图 -->
    <template v-else>
      <!-- 筛选区域 -->
      <div class="filter-section">
        <select v-model="statusFilter">
          <option value="">全部状态</option>
          <option value="未支付">未支付</option>
          <option value="已支付">已支付</option>
          <option value="已退款">已退款</option>
          <option value="已取消">已取消</option>
        </select>
        <button class="btn btn-secondary" @click="refreshList" :disabled="isLoading">
          {{ isLoading ? '刷新中...' : '刷新列表' }}
        </button>
      </div>

      <!-- 加载状态 -->
      <div v-if="isLoading" class="loading">
        <p>正在加载订单数据...</p>
      </div>

      <!-- 订单列表 -->
      <div v-else-if="userOrders.length > 0" class="orders-list">
        <div class="order-card" v-for="order in userFilteredOrders" :key="order.orderId">
          <div class="card-header">
            <span class="order-id">订单号：{{ order.orderId }}</span>
            <span :class="['status-badge', getStatusClass(order.payStatus)]">
              {{ order.payStatus || '未支付' }}
            </span>
          </div>
          <div class="card-body">
            <div class="info-row">
              <span class="label">订单金额</span>
              <span class="value amount">¥{{ formatAmount(order.totalAmount) }}</span>
            </div>
            <div class="info-row" v-if="order.apptId">
              <span class="label">关联预约</span>
              <span class="value">{{ order.apptId }}</span>
            </div>
            <div class="info-row" v-if="order.payMethod">
              <span class="label">支付方式</span>
              <span class="value">{{ order.payMethod }}</span>
            </div>
            <div class="info-row">
              <span class="label">创建时间</span>
              <span class="value">{{ formatDate(order.orderCreateTime) }}</span>
            </div>
            <div class="info-row" v-if="order.payTime">
              <span class="label">支付时间</span>
              <span class="value">{{ formatDate(order.payTime) }}</span>
            </div>
          </div>
          <div class="card-footer">
            <button class="btn btn-primary" @click="viewDetail(order)">查看详情</button>
            <button
              v-if="order.payStatus === '未支付'"
              class="btn btn-success"
              @click="payOrder(order.orderId)"
              :disabled="isLoading"
            >
              立即支付
            </button>
          </div>
        </div>
      </div>

      <!-- 空状态 -->
      <div v-else class="empty-state">
        <p>暂无订单记录</p>
        <router-link to="/products" class="btn btn-primary">去购物</router-link>
      </div>
    </template>

    <!-- 订单详情弹窗 -->
    <div v-if="showDetailModal" class="modal-overlay" @click="closeDetailModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h3>订单详情</h3>
          <button class="close-btn" @click="closeDetailModal">×</button>
        </div>
        <div class="modal-body" v-if="selectedOrder">
          <div class="detail-section">
            <h4>基本信息</h4>
            <div class="detail-row">
              <span class="label">订单编号</span>
              <span class="value">{{ selectedOrder.orderId }}</span>
            </div>
            <div class="detail-row">
              <span class="label">订单状态</span>
              <span :class="['status-badge', getStatusClass(selectedOrder.payStatus)]">
                {{ selectedOrder.payStatus || '未支付' }}
              </span>
            </div>
            <div class="detail-row">
              <span class="label">订单金额</span>
              <span class="value amount">¥{{ formatAmount(selectedOrder.totalAmount) }}</span>
            </div>
          </div>

          <div class="detail-section" v-if="selectedOrder.apptId">
            <h4>关联预约</h4>
            <div class="detail-row">
              <span class="label">预约ID</span>
              <span class="value">{{ selectedOrder.apptId }}</span>
            </div>
          </div>

          <div class="detail-section">
            <h4>支付信息</h4>
            <div class="detail-row">
              <span class="label">支付方式</span>
              <span class="value">{{ selectedOrder.payMethod || '未支付' }}</span>
            </div>
            <div class="detail-row">
              <span class="label">支付时间</span>
              <span class="value">{{ formatDate(selectedOrder.payTime) }}</span>
            </div>
          </div>

          <div class="detail-section">
            <h4>时间信息</h4>
            <div class="detail-row">
              <span class="label">创建时间</span>
              <span class="value">{{ formatDate(selectedOrder.orderCreateTime) }}</span>
            </div>
          </div>

          <!-- 商品明细 -->
          <div class="detail-section" v-if="selectedOrder.products && selectedOrder.products.length > 0">
            <h4>商品明细</h4>
            <table class="products-table">
              <thead>
                <tr>
                  <th>商品名称</th>
                  <th>单价</th>
                  <th>数量</th>
                  <th>小计</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="product in selectedOrder.products" :key="product.orderProductId">
                  <td>{{ product.productName || '-' }}</td>
                  <td>¥{{ formatAmount(product.actualPrice) }}</td>
                  <td>{{ product.quantity }}</td>
                  <td>¥{{ formatAmount(product.subtotal) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="closeDetailModal">关闭</button>
        </div>
      </div>
    </div>

    <!-- 添加/编辑订单弹窗（管理员） -->
    <div v-if="showFormModal" class="modal-overlay" @click="closeFormModal">
      <div class="modal-content form-modal" @click.stop>
        <div class="modal-header">
          <h3>{{ isEditMode ? '编辑订单' : '添加订单' }}</h3>
          <button class="close-btn" @click="closeFormModal">×</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="handleSubmit">
            <div class="form-group">
              <label>关联预约ID</label>
              <input type="number" v-model="formData.apptId" placeholder="可选，关联预约ID" />
            </div>

            <div class="form-group">
              <label>订单金额 *</label>
              <input type="number" v-model="formData.totalAmount" step="0.01" min="0" required />
            </div>

            <div class="form-group">
              <label>支付状态</label>
              <select v-model="formData.payStatus">
                <option value="未支付">未支付</option>
                <option value="已支付">已支付</option>
                <option value="已退款">已退款</option>
                <option value="已取消">已取消</option>
              </select>
            </div>

            <div class="form-group">
              <label>支付方式</label>
              <select v-model="formData.payMethod">
                <option value="">请选择</option>
                <option value="微信支付">微信支付</option>
                <option value="支付宝">支付宝</option>
                <option value="现金">现金</option>
                <option value="银行卡">银行卡</option>
              </select>
            </div>

            <div class="form-group">
              <label>备注</label>
              <textarea v-model="formData.remarks" rows="3" placeholder="请输入备注信息"></textarea>
            </div>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="isSubmitting">
                {{ isSubmitting ? '提交中...' : (isEditMode ? '保存修改' : '创建订单') }}
              </button>
              <button type="button" class="btn btn-secondary" @click="closeFormModal">取消</button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- 支付弹窗 -->
    <div v-if="showPayModal" class="modal-overlay" @click="closePayModal">
      <div class="modal-content pay-modal" @click.stop>
        <div class="modal-header">
          <h3>订单支付</h3>
          <button class="close-btn" @click="closePayModal">×</button>
        </div>
        <div class="modal-body">
          <div class="pay-info">
            <p class="pay-amount">支付金额：<span>¥{{ formatAmount(payingOrder?.totalAmount) }}</span></p>
          </div>
          <div class="form-group">
            <label>选择支付方式 *</label>
            <div class="pay-methods">
              <label class="pay-method" :class="{ active: payMethod === '微信支付' }">
                <input type="radio" v-model="payMethod" value="微信支付" />
                <span>微信支付</span>
              </label>
              <label class="pay-method" :class="{ active: payMethod === '支付宝' }">
                <input type="radio" v-model="payMethod" value="支付宝" />
                <span>支付宝</span>
              </label>
              <label class="pay-method" :class="{ active: payMethod === '银行卡' }">
                <input type="radio" v-model="payMethod" value="银行卡" />
                <span>银行卡</span>
              </label>
            </div>
          </div>
          <div class="form-actions">
            <button class="btn btn-success" @click="confirmPay" :disabled="!payMethod || isSubmitting">
              {{ isSubmitting ? '支付中...' : '确认支付' }}
            </button>
            <button class="btn btn-secondary" @click="closePayModal">取消</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { orderAPI } from '../api/api.js'

const router = useRouter()
const route = useRoute()

// ==================== 角色判断 ====================
const isAdmin = ref(false)

const checkUserRole = () => {
  const storedUserInfo = localStorage.getItem('userInfo')
  if (!storedUserInfo) {
    isAdmin.value = false
    return
  }
  try {
    const userData = JSON.parse(storedUserInfo)
    isAdmin.value = userData?.role === 'admin'
  } catch (e) {
    console.error('解析用户信息失败:', e)
    isAdmin.value = false
  }
}

const getUserId = () => {
  const storedUserInfo = localStorage.getItem('userInfo')
  if (!storedUserInfo) return null
  try {
    const userData = JSON.parse(storedUserInfo)
    return userData?.userId || null
  } catch (e) {
    return null
  }
}

// ==================== 状态 ====================
const isLoading = ref(false)
const isSubmitting = ref(false)

// 用户订单数据
const userOrders = ref([])

// 管理员订单数据
const allOrders = ref([])
const pageNum = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 筛选条件
const statusFilter = ref('')

// 弹窗状态
const showDetailModal = ref(false)
const showFormModal = ref(false)
const showPayModal = ref(false)
const selectedOrder = ref(null)
const isEditMode = ref(false)
const payingOrder = ref(null)
const payMethod = ref('')

// 表单数据
const formData = ref({
  apptId: '',
  totalAmount: 0,
  payStatus: '未支付',
  payMethod: '',
  remarks: ''
})

// ==================== 计算属性 ====================
const totalPages = computed(() => Math.ceil(total.value / pageSize.value) || 1)

const filteredOrders = computed(() => {
  if (!statusFilter.value) return allOrders.value
  return allOrders.value.filter(order => order.payStatus === statusFilter.value)
})

const userFilteredOrders = computed(() => {
  if (!statusFilter.value) return userOrders.value
  return userOrders.value.filter(order => order.payStatus === statusFilter.value)
})

// ==================== 工具函数 ====================
const formatAmount = (amount) => {
  if (amount === null || amount === undefined) return '0.00'
  return Number(amount).toFixed(2)
}

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  try {
    const date = new Date(dateStr)
    return date.toLocaleString('zh-CN')
  } catch (e) {
    return dateStr
  }
}

const getStatusClass = (status) => {
  const classMap = {
    '未支付': 'status-unpaid',
    '已支付': 'status-paid',
    '已退款': 'status-refunded',
    '已取消': 'status-cancelled'
  }
  return classMap[status] || 'status-unpaid'
}

// ==================== 数据加载 ====================
const loadUserOrders = async () => {
  try {
    isLoading.value = true
    const userId = getUserId()
    if (!userId) {
      alert('请先登录')
      router.push('/login')
      return
    }

    const response = await orderAPI.getOrdersByUserId(userId)
    console.log('用户订单列表响应:', response)

    if (response) {
      if (response.code === 0 || response.code === 200) {
        userOrders.value = response.data || []
      } else if (Array.isArray(response)) {
        userOrders.value = response
      } else if (response.data) {
        userOrders.value = response.data.list || response.data || []
      }
    }
  } catch (error) {
    console.error('加载订单列表失败:', error)
    userOrders.value = []
  } finally {
    isLoading.value = false
  }
}

const loadAllOrders = async (page = 1) => {
  try {
    isLoading.value = true
    // 确保page是数字类型
    const pageNumber = typeof page === 'number' ? page : 1
    pageNum.value = pageNumber

    const response = await orderAPI.getAllOrders(pageNumber, pageSize.value)
    console.log('全部订单列表响应:', response)

    if (response) {
      if (response.code === 0 || response.code === 200) {
        if (response.data) {
          // MyBatis-Plus Page对象使用records字段
          allOrders.value = response.data.records || response.data.list || response.data || []
          total.value = response.data.total || allOrders.value.length
        }
      } else if (response.records) {
        // 直接返回Page对象的情况
        allOrders.value = response.records
        total.value = response.total || response.records.length
      } else if (response.list) {
        allOrders.value = response.list
        total.value = response.total || response.list.length
      } else if (Array.isArray(response)) {
        allOrders.value = response
        total.value = response.length
      }
    }
  } catch (error) {
    console.error('加载订单列表失败:', error)
    allOrders.value = []
  } finally {
    isLoading.value = false
  }
}

// ==================== 操作函数 ====================
const refreshList = () => {
  if (isAdmin.value) {
    loadAllOrders(pageNum.value)
  } else {
    loadUserOrders()
  }
}

const viewDetail = async (order) => {
  try {
    const response = await orderAPI.getOrderDetail(order.orderId)
    if (response && (response.code === 0 || response.code === 200)) {
      selectedOrder.value = response.data || order
    } else {
      selectedOrder.value = order
    }
    showDetailModal.value = true
  } catch (error) {
    console.error('获取详情失败:', error)
    selectedOrder.value = order
    showDetailModal.value = true
  }
}

const closeDetailModal = () => {
  showDetailModal.value = false
  selectedOrder.value = null
}

// 支付相关
const payOrder = (orderId) => {
  const order = userOrders.value.find(o => o.orderId === orderId)
  if (order) {
    payingOrder.value = order
    payMethod.value = ''
    showPayModal.value = true
  }
}

const closePayModal = () => {
  showPayModal.value = false
  payingOrder.value = null
  payMethod.value = ''
}

const confirmPay = async () => {
  if (!payMethod.value) {
    alert('请选择支付方式')
    return
  }

  try {
    isSubmitting.value = true
    const response = await orderAPI.payOrder(payingOrder.value.orderId, {
      payMethod: payMethod.value
    })

    if (response && (response.code === 0 || response.code === 200)) {
      alert('支付成功！')
      closePayModal()
      refreshList()
    } else {
      alert('支付失败：' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('支付失败:', error)
    alert('支付失败：' + error.message)
  } finally {
    isSubmitting.value = false
  }
}

// ==================== 管理员操作 ====================
const openAddModal = () => {
  isEditMode.value = false
  formData.value = {
    apptId: '',
    totalAmount: 0,
    payStatus: '未支付',
    payMethod: '',
    remarks: ''
  }
  showFormModal.value = true
}

const openEditModal = (order) => {
  isEditMode.value = true
  formData.value = {
    orderId: order.orderId,
    apptId: order.apptId || '',
    totalAmount: order.totalAmount || 0,
    payStatus: order.payStatus || '未支付',
    payMethod: order.payMethod || '',
    remarks: order.remarks || ''
  }
  showFormModal.value = true
}

const closeFormModal = () => {
  showFormModal.value = false
  formData.value = {
    apptId: '',
    totalAmount: 0,
    payStatus: '未支付',
    payMethod: '',
    remarks: ''
  }
}

const handleSubmit = async () => {
  if (!formData.value.totalAmount || formData.value.totalAmount <= 0) {
    alert('请输入有效的订单金额！')
    return
  }

  try {
    isSubmitting.value = true

    const submitData = {
      apptId: formData.value.apptId ? parseInt(formData.value.apptId) : null,
      totalAmount: parseFloat(formData.value.totalAmount),
      payStatus: formData.value.payStatus,
      payMethod: formData.value.payMethod || null,
      remarks: formData.value.remarks
    }

    let response
    if (isEditMode.value && formData.value.orderId) {
      response = await orderAPI.updateOrder(formData.value.orderId, submitData)
    } else {
      response = await orderAPI.createOrder(submitData)
    }

    if (response && (response.code === 0 || response.code === 200)) {
      alert(isEditMode.value ? '修改成功！' : '创建成功！')
      closeFormModal()
      refreshList()
    } else {
      alert((isEditMode.value ? '修改' : '创建') + '失败：' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('提交失败:', error)
    alert('提交失败：' + error.message)
  } finally {
    isSubmitting.value = false
  }
}

const confirmDelete = async (orderId) => {
  if (!confirm('确定要删除该订单吗？此操作不可恢复！')) return

  try {
    const response = await orderAPI.deleteOrder(orderId)
    if (response && (response.code === 0 || response.code === 200)) {
      alert('删除成功！')
      refreshList()
    } else {
      alert('删除失败：' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('删除失败:', error)
    alert('删除失败：' + error.message)
  }
}

const refundOrder = async (orderId) => {
  if (!confirm('确定要对该订单进行退款吗？')) return

  try {
    const response = await orderAPI.refundOrder(orderId, { reason: '管理员操作退款' })
    if (response && (response.code === 0 || response.code === 200)) {
      alert('退款成功！')
      refreshList()
    } else {
      alert('退款失败：' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('退款失败:', error)
    alert('退款失败：' + error.message)
  }
}

// ==================== 初始化 ====================
onMounted(() => {
  checkUserRole()
  if (isAdmin.value) {
    loadAllOrders()
  } else {
    loadUserOrders()
  }
})

watch(() => route.path, () => {
  if (route.path === '/orders') {
    refreshList()
  }
})
</script>


<style scoped>
.order-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

h2 {
  color: #4CAF50;
  margin-bottom: 20px;
}

/* 操作栏 */
.action-bar {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
}

/* 筛选区域 */
.filter-section {
  display: flex;
  gap: 15px;
  margin-bottom: 20px;
  align-items: center;
}

.filter-section select {
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 5px;
  font-size: 14px;
}

/* 按钮样式 */
.btn {
  padding: 8px 16px;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-weight: bold;
  transition: background-color 0.2s;
}

.btn-primary { background-color: #4CAF50; color: white; }
.btn-primary:hover { background-color: #45a049; }
.btn-secondary { background-color: #6c757d; color: white; }
.btn-secondary:hover { background-color: #5a6268; }
.btn-success { background-color: #28a745; color: white; }
.btn-success:hover { background-color: #218838; }
.btn-warning { background-color: #ffc107; color: #212529; }
.btn-warning:hover { background-color: #e0a800; }
.btn-danger { background-color: #dc3545; color: white; }
.btn-danger:hover { background-color: #c82333; }
.btn-sm { padding: 4px 8px; font-size: 12px; }
.btn:disabled { opacity: 0.6; cursor: not-allowed; }

/* 加载状态 */
.loading {
  text-align: center;
  padding: 50px 0;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

/* 表格样式 */
.table-container {
  overflow-x: auto;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}

.data-table th, .data-table td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid #eee;
}

.data-table th {
  background: #f8f9fa;
  font-weight: 600;
}

.data-table tr:hover { background: #f5f5f5; }

.action-cell { white-space: nowrap; }
.action-cell .btn { margin-right: 4px; margin-bottom: 4px; }

.amount { color: #e53935; font-weight: bold; }

/* 分页 */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 15px;
  padding: 15px;
  border-top: 1px solid #eee;
}

.pagination button {
  padding: 8px 16px;
  border: 1px solid #ddd;
  background: white;
  cursor: pointer;
  border-radius: 4px;
}

.pagination button:disabled { opacity: 0.5; cursor: not-allowed; }

/* 订单卡片 */
.orders-list { display: grid; gap: 20px; }

.order-card {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  background-color: #f8f9fa;
  border-bottom: 1px solid #eee;
}

.order-id { font-weight: bold; color: #333; }

.status-badge {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: bold;
}

.status-unpaid { background-color: #fff3cd; color: #856404; }
.status-paid { background-color: #d4edda; color: #155724; }
.status-refunded { background-color: #d1ecf1; color: #0c5460; }
.status-cancelled { background-color: #f8d7da; color: #721c24; }

.card-body { padding: 20px; }

.info-row {
  display: flex;
  margin-bottom: 10px;
}

.info-row .label {
  font-weight: 500;
  color: #666;
  min-width: 100px;
}

.card-footer {
  display: flex;
  gap: 10px;
  padding: 15px 20px;
  background-color: #f8f9fa;
  border-top: 1px solid #eee;
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 50px 0;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.empty-state p { font-size: 18px; margin-bottom: 20px; color: #666; }

/* 弹窗 */
.modal-overlay {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background-color: white;
  border-radius: 8px;
  width: 90%;
  max-width: 600px;
  max-height: 80vh;
  overflow-y: auto;
}

.form-modal { max-width: 450px; }
.pay-modal { max-width: 400px; }

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid #eee;
}

.modal-header h3 { margin: 0; color: #4CAF50; }

.close-btn {
  background: none;
  border: none;
  font-size: 28px;
  cursor: pointer;
  color: #999;
}

.modal-body { padding: 20px; }
.modal-footer {
  padding: 15px 20px;
  border-top: 1px solid #eee;
  display: flex;
  justify-content: flex-end;
}

/* 详情样式 */
.detail-section {
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 1px solid #eee;
}

.detail-section:last-child { border-bottom: none; }
.detail-section h4 { color: #4CAF50; margin-bottom: 10px; }

.detail-row {
  display: flex;
  margin-bottom: 8px;
}

.detail-row .label {
  font-weight: 500;
  color: #666;
  min-width: 100px;
}

.products-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.products-table th, .products-table td {
  padding: 8px;
  border: 1px solid #eee;
  text-align: left;
}

.products-table th { background: #f5f5f5; }

/* 表单样式 */
.form-group { margin-bottom: 15px; }
.form-group label {
  display: block;
  margin-bottom: 5px;
  font-weight: 500;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
}

.form-group textarea { resize: vertical; min-height: 80px; }

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
}

/* 支付方式 */
.pay-info { text-align: center; margin-bottom: 20px; }
.pay-amount { font-size: 18px; }
.pay-amount span { color: #e53935; font-size: 24px; font-weight: bold; }

.pay-methods { display: flex; gap: 10px; flex-wrap: wrap; }

.pay-method {
  flex: 1;
  min-width: 100px;
  padding: 15px;
  border: 2px solid #ddd;
  border-radius: 8px;
  text-align: center;
  cursor: pointer;
  transition: all 0.2s;
}

.pay-method input { display: none; }
.pay-method.active { border-color: #4CAF50; background: #e8f5e9; }
.pay-method:hover { border-color: #4CAF50; }
</style>
