<template>
  <div class="grooming-container">
    <h2>{{ isAdmin ? '美容服务管理' : '美容服务' }}</h2>
    
    <!-- 管理员视图 -->
    <template v-if="isAdmin">
      <div class="tab-navigation">
        <button :class="['tab-btn', { active: activeTab === 'my' }]" @click="activeTab = 'my'">
          我的美容服务
        </button>
        <button :class="['tab-btn', { active: activeTab === 'items' }]" @click="activeTab = 'items'">
          全部美容项目
        </button>
      </div>

      <!-- 我的美容服务面板 -->
      <div v-show="activeTab === 'my'" class="panel">
        <div v-if="isLoading" class="loading">加载中...</div>
        <div v-else-if="!hasValidEmpId" class="empty-state">
          <p>当前账号未关联员工信息，无法查看个人美容服务记录</p>
        </div>
        <div v-else-if="myServices.length === 0" class="empty-state">
          <p>暂无个人美容服务记录</p>
        </div>
        <div v-else class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>预约ID</th>
                <th>宠物名称</th>
                <th>主人姓名</th>
                <th>美容项目</th>
                <th>预约时间</th>
                <th>总价</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="service in myServices" :key="service.apptId">
                <td>{{ service.apptId }}</td>
                <td>{{ service.petName }}</td>
                <td>{{ service.userName }}</td>
                <td>{{ service.beautyNames?.join(', ') || '无' }}</td>
                <td>{{ formatDate(service.apptTime) }}</td>
                <td>¥{{ service.totalPrice || 0 }}</td>
                <td><span :class="['status-badge', getStatusClass(service.apptStatus)]">{{ service.apptStatus }}</span></td>
                <td class="action-cell">
                  <button class="btn btn-sm" @click="viewServiceDetail(service.apptId)">查看</button>
                  <button class="btn btn-sm btn-danger" @click="confirmDeleteService(service.apptId)">删除</button>
                </td>
              </tr>
            </tbody>
          </table>
          <div class="pagination">
            <button :disabled="myPageNum <= 1" @click="loadMyServices(myPageNum - 1)">上一页</button>
            <span>第 {{ myPageNum }} 页 / 共 {{ myTotalPages }} 页</span>
            <button :disabled="myPageNum >= myTotalPages" @click="loadMyServices(myPageNum + 1)">下一页</button>
          </div>
        </div>
      </div>

      <!-- 全部美容项目面板 -->
      <div v-show="activeTab === 'items'" class="panel">
        <div class="action-bar">
          <button class="btn btn-primary" @click="openItemForm()">添加美容项目</button>
        </div>

        <div v-if="isLoading" class="loading">加载中...</div>
        <div v-else-if="beautyItems.length === 0" class="empty-state">
          <p>暂无美容项目</p>
        </div>
        <div v-else class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>项目ID</th>
                <th>服务名称</th>
                <th>类型</th>
                <th>价格</th>
                <th>时长(分钟)</th>
                <th>服务说明</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in beautyItems" :key="item.beautyId">
                <td>{{ item.beautyId }}</td>
                <td>{{ item.beautyName }}</td>
                <td>{{ item.beautyType }}</td>
                <td>¥{{ item.price }}</td>
                <td>{{ item.duration }}</td>
                <td class="remarks-cell">{{ truncateText(item.beautyRemarks, 30) }}</td>
                <td class="action-cell">
                  <button class="btn btn-sm btn-secondary" @click="openEditItemForm(item)">编辑</button>
                  <button class="btn btn-sm btn-danger" @click="confirmDeleteItem(item.beautyId)">删除</button>
                </td>
              </tr>
            </tbody>
          </table>
          <div class="pagination">
            <button :disabled="itemPageNum <= 1" @click="loadBeautyItems(itemPageNum - 1)">上一页</button>
            <span>第 {{ itemPageNum }} 页 / 共 {{ itemTotalPages }} 页</span>
            <button :disabled="itemPageNum >= itemTotalPages" @click="loadBeautyItems(itemPageNum + 1)">下一页</button>
          </div>
        </div>
      </div>

      <!-- 美容项目表单弹窗 -->
      <div v-if="showItemFormModal" class="modal">
        <div class="modal-content">
          <h3>{{ isEditItemMode ? '编辑美容项目' : '添加美容项目' }}</h3>
          <form @submit.prevent="handleItemSubmit">
            <div class="form-group">
              <label>服务名称 *</label>
              <input type="text" v-model="itemFormData.beautyName" required />
            </div>
            <div class="form-group">
              <label>类型 *</label>
              <select v-model="itemFormData.beautyType" required>
                <option value="">请选择类型</option>
                <option value="美容">美容</option>
                <option value="洗护">洗护</option>
                <option value="造型">造型</option>
                <option value="SPA">SPA</option>
              </select>
            </div>
            <div class="form-group">
              <label>价格 *</label>
              <input type="number" v-model="itemFormData.price" step="0.01" min="0" required />
            </div>
            <div class="form-group">
              <label>时长(分钟)</label>
              <input type="number" v-model="itemFormData.duration" min="1" />
            </div>
            <div class="form-group">
              <label>服务说明</label>
              <textarea v-model="itemFormData.beautyRemarks" rows="3"></textarea>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="isSubmitting">{{ isSubmitting ? '提交中...' : (isEditItemMode ? '保存修改' : '提交') }}</button>
              <button type="button" class="btn btn-secondary" @click="closeItemFormModal">取消</button>
            </div>
          </form>
        </div>
      </div>

      <!-- 服务详情弹窗 -->
      <div v-if="showServiceDetailModal" class="modal">
        <div class="modal-content detail-modal">
          <h3>美容服务详情</h3>
          <div v-if="selectedService" class="detail-content">
            <div class="detail-section">
              <h4>基本信息</h4>
              <p><strong>预约ID：</strong>{{ selectedService.apptId }}</p>
              <p><strong>状态：</strong><span :class="['status-badge', getStatusClass(selectedService.apptStatus)]">{{ selectedService.apptStatus }}</span></p>
            </div>
            <div class="detail-section">
              <h4>宠物信息</h4>
              <p><strong>宠物名称：</strong>{{ selectedService.petName }}</p>
              <p><strong>品种：</strong>{{ selectedService.breed || '未知' }}</p>
              <p><strong>性别：</strong>{{ formatGender(selectedService.gender) }}</p>
            </div>
            <div class="detail-section">
              <h4>主人信息</h4>
              <p><strong>主人姓名：</strong>{{ selectedService.userName }}</p>
              <p><strong>电话：</strong>{{ selectedService.userPhone }}</p>
            </div>
            <div class="detail-section">
              <h4>门店信息</h4>
              <p><strong>门店名称：</strong>{{ selectedService.storeName }}</p>
              <p><strong>地址：</strong>{{ selectedService.storeAddress }}</p>
            </div>
            <div class="detail-section">
              <h4>美容项目</h4>
              <div v-if="selectedService.beautyDetails && selectedService.beautyDetails.length > 0">
                <div v-for="detail in selectedService.beautyDetails" :key="detail.beautyId" class="beauty-item">
                  <p><strong>{{ detail.beautyName }}</strong> - ¥{{ detail.price }}</p>
                </div>
              </div>
              <p v-else>无美容项目</p>
              <p><strong>总价：</strong>¥{{ selectedService.totalPrice || 0 }}</p>
            </div>
            <div class="detail-section">
              <h4>预约信息</h4>
              <p><strong>预约时间：</strong>{{ formatDate(selectedService.apptTime) }}</p>
              <p><strong>备注：</strong>{{ selectedService.remarks || '无' }}</p>
            </div>
          </div>
          <div class="form-actions">
            <button class="btn" @click="closeServiceDetailModal">关闭</button>
          </div>
        </div>
      </div>
    </template>

    <!-- 用户视图 -->
    <template v-else>
      <div class="tab-navigation">
        <button :class="['tab-btn', { active: activeTab === 'booking' }]" @click="activeTab = 'booking'">
          美容服务预约
        </button>
        <button :class="['tab-btn', { active: activeTab === 'records' }]" @click="activeTab = 'records'">
          我的美容预约
        </button>
        <button :class="['tab-btn', { active: activeTab === 'preview' }]" @click="activeTab = 'preview'">
          美容项目预览
        </button>
      </div>

      <!-- 美容服务预约面板 -->
      <div v-show="activeTab === 'booking'" class="panel">
        <div v-if="isCheckingPets" class="loading">正在检查宠物信息...</div>
        <div v-else-if="!hasPets" class="no-pet-warning">
          <div class="warning-icon">🐾</div>
          <h3>您还没有注册宠物</h3>
          <p>请先录入您的宠物信息，才能预约美容服务</p>
          <button class="btn btn-primary" @click="goToPetProfile">去录入宠物信息</button>
        </div>
        <div v-else class="booking-form-container">
          <h3>预约美容服务</h3>
          <form @submit.prevent="handleBooking" class="booking-form">
            <div class="form-group">
              <label>选择宠物 *</label>
              <select v-model="bookingForm.petId" required>
                <option value="">请选择宠物</option>
                <option v-for="pet in pets" :key="pet.petId" :value="pet.petId">{{ pet.petName }} ({{ pet.breed || '未知品种' }})</option>
              </select>
            </div>
            <div class="form-group">
              <label>选择门店 *</label>
              <select v-model="bookingForm.storeId" @change="loadEmployees" required>
                <option value="">请选择门店</option>
                <option v-for="store in stores" :key="store.storeId" :value="store.storeId">{{ store.storeName }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>选择美容师（可选）</label>
              <select v-model="bookingForm.empId" :disabled="!bookingForm.storeId">
                <option value="">请选择美容师</option>
                <option v-for="emp in employees" :key="emp.empId" :value="emp.empId">{{ emp.empName }} - {{ emp.position }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>选择美容项目 *</label>
              <div class="beauty-items-select">
                <div v-for="item in allBeautyItems" :key="item.beautyId" class="beauty-item-checkbox">
                  <input type="checkbox" :id="'beauty-' + item.beautyId" :value="item.beautyId" v-model="bookingForm.beautyIds" />
                  <label :for="'beauty-' + item.beautyId">{{ item.beautyName }} - ¥{{ item.price }}</label>
                </div>
              </div>
            </div>
            <div class="form-group">
              <label>预约时间 *</label>
              <input type="datetime-local" v-model="bookingForm.apptTime" :min="minDateTime" required />
            </div>
            <div class="form-group">
              <label>备注</label>
              <textarea v-model="bookingForm.remarks" rows="3" placeholder="请输入特殊需求或备注"></textarea>
            </div>
            <div v-if="totalPrice > 0" class="fee-estimate">
              <p>预估费用：<strong>¥{{ totalPrice }}</strong></p>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="isSubmitting || bookingForm.beautyIds.length === 0">{{ isSubmitting ? '提交中...' : '提交预约' }}</button>
            </div>
          </form>
        </div>
      </div>

      <!-- 我的美容预约面板 -->
      <div v-show="activeTab === 'records'" class="panel">
        <div v-if="isLoadingRecords" class="loading">加载中...</div>
        <div v-else-if="userAppointments.length === 0" class="empty-state">
          <p>暂无美容预约记录</p>
        </div>
        <div v-else class="records-list">
          <div v-for="appt in userAppointments" :key="appt.apptId" class="record-card">
            <div class="record-header">
              <span class="pet-name">{{ appt.petName }}</span>
              <span :class="['status-badge', getStatusClass(appt.apptStatus)]">{{ appt.apptStatus }}</span>
            </div>
            <div class="record-body">
              <p><strong>门店：</strong>{{ appt.storeName }}</p>
              <p><strong>美容项目：</strong>{{ appt.beautyNames?.join(', ') || '无' }}</p>
              <p><strong>预约时间：</strong>{{ formatDate(appt.apptTime) }}</p>
              <p><strong>费用：</strong>¥{{ appt.totalPrice || 0 }}</p>
            </div>
            <div class="record-footer">
              <button class="btn btn-sm" @click="viewUserAppointmentDetail(appt.apptId)">查看详情</button>
              <button v-if="appt.apptStatus === '待服务'" class="btn btn-sm btn-secondary" @click="openEditAppointmentForm(appt)">编辑</button>
              <button v-if="appt.apptStatus === '待服务'" class="btn btn-sm btn-danger" @click="confirmCancelAppointment(appt.apptId)">取消</button>
            </div>
          </div>
        </div>
      </div>

      <!-- 美容项目预览面板 -->
      <div v-show="activeTab === 'preview'" class="panel">
        <div class="search-bar">
          <input type="text" v-model="searchKeyword" placeholder="搜索美容项目..." />
        </div>
        <div v-if="filteredBeautyItems.length === 0" class="empty-state">
          <p>暂无美容项目</p>
        </div>
        <div v-else class="beauty-items-grid">
          <div v-for="item in filteredBeautyItems" :key="item.beautyId" class="beauty-item-card">
            <h4>{{ item.beautyName }}</h4>
            <p class="item-type">{{ item.beautyType }}</p>
            <p class="item-price">¥{{ item.price }}</p>
            <p class="item-duration" v-if="item.duration">时长：{{ item.duration }}分钟</p>
            <p class="item-remarks">{{ item.beautyRemarks || '暂无说明' }}</p>
            <button class="btn btn-primary btn-sm" @click="quickBook(item)">立即预约</button>
          </div>
        </div>
      </div>

      <!-- 用户预约详情弹窗 -->
      <div v-if="showUserDetailModal" class="modal">
        <div class="modal-content">
          <h3>美容预约详情</h3>
          <div v-if="selectedUserAppointment" class="detail-content">
            <div class="detail-section">
              <h4>基本信息</h4>
              <p><strong>预约ID：</strong>{{ selectedUserAppointment.apptId }}</p>
              <p><strong>状态：</strong><span :class="['status-badge', getStatusClass(selectedUserAppointment.apptStatus)]">{{ selectedUserAppointment.apptStatus }}</span></p>
            </div>
            <div class="detail-section">
              <h4>宠物信息</h4>
              <p><strong>宠物名称：</strong>{{ selectedUserAppointment.petName }}</p>
            </div>
            <div class="detail-section">
              <h4>预约信息</h4>
              <p><strong>门店：</strong>{{ selectedUserAppointment.storeName }}</p>
              <p><strong>地址：</strong>{{ selectedUserAppointment.storeAddress }}</p>
              <p><strong>美容师：</strong>{{ selectedUserAppointment.empName || '未分配' }}</p>
              <p><strong>预约时间：</strong>{{ formatDate(selectedUserAppointment.apptTime) }}</p>
            </div>
            <div class="detail-section">
              <h4>美容项目</h4>
              <div v-if="selectedUserAppointment.beautyDetails && selectedUserAppointment.beautyDetails.length > 0">
                <div v-for="detail in selectedUserAppointment.beautyDetails" :key="detail.beautyId" class="beauty-item">
                  <p><strong>{{ detail.beautyName }}</strong> - ¥{{ detail.price }}</p>
                </div>
              </div>
              <p v-else>无美容项目</p>
            </div>
          </div>
          <div class="form-actions">
            <button class="btn" @click="showUserDetailModal = false">关闭</button>
          </div>
        </div>
      </div>

      <!-- 编辑预约弹窗 -->
      <div v-if="showEditAppointmentModal" class="modal">
        <div class="modal-content">
          <h3>编辑美容预约</h3>
          <form @submit.prevent="handleUpdateAppointment">
            <div class="form-group">
              <label>选择宠物 *</label>
              <select v-model="editAppointmentForm.petId" required>
                <option value="">请选择宠物</option>
                <option v-for="pet in pets" :key="pet.petId" :value="pet.petId">{{ pet.petName }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>选择门店 *</label>
              <select v-model="editAppointmentForm.storeId" @change="loadEmployeesForEdit" required>
                <option value="">请选择门店</option>
                <option v-for="store in stores" :key="store.storeId" :value="store.storeId">{{ store.storeName }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>选择美容师</label>
              <select v-model="editAppointmentForm.empId" :disabled="!editAppointmentForm.storeId">
                <option value="">请选择美容师</option>
                <option v-for="emp in editEmployees" :key="emp.empId" :value="emp.empId">{{ emp.empName }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>选择美容项目 *</label>
              <div class="beauty-items-select">
                <div v-for="item in allBeautyItems" :key="item.beautyId" class="beauty-item-checkbox">
                  <input type="checkbox" :id="'edit-beauty-' + item.beautyId" :value="item.beautyId" v-model="editAppointmentForm.beautyIds" />
                  <label :for="'edit-beauty-' + item.beautyId">{{ item.beautyName }} - ¥{{ item.price }}</label>
                </div>
              </div>
            </div>
            <div class="form-group">
              <label>预约时间 *</label>
              <input type="datetime-local" v-model="editAppointmentForm.apptTime" required />
            </div>
            <div class="form-group">
              <label>备注</label>
              <textarea v-model="editAppointmentForm.remarks" rows="3"></textarea>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="isSubmitting">{{ isSubmitting ? '提交中...' : '保存修改' }}</button>
              <button type="button" class="btn btn-secondary" @click="showEditAppointmentModal = false">取消</button>
            </div>
          </form>
        </div>
      </div>
    </template>
  </div>
</template>


<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { beautyAPI, petAPI, storeAPI, employeeAPI } from '../api/api.js'

const router = useRouter()

// 用户角色判断
const isAdmin = ref(false)
const activeTab = ref('booking')

// 通用状态
const isLoading = ref(false)
const isCheckingPets = ref(true)
const isLoadingRecords = ref(false)
const isSubmitting = ref(false)

// 用户端数据
const hasPets = ref(false)
const pets = ref([])
const stores = ref([])
const employees = ref([])
const editEmployees = ref([])
const userAppointments = ref([])
const allBeautyItems = ref([])
const searchKeyword = ref('')

// 管理员端数据
const myServices = ref([])
const beautyItems = ref([])

// 分页
const myPageNum = ref(1)
const myPageSize = ref(10)
const myTotal = ref(0)
const itemPageNum = ref(1)
const itemPageSize = ref(10)
const itemTotal = ref(0)

const myTotalPages = computed(() => Math.ceil(myTotal.value / myPageSize.value) || 1)
const itemTotalPages = computed(() => Math.ceil(itemTotal.value / itemPageSize.value) || 1)

// 弹窗状态
const showItemFormModal = ref(false)
const showServiceDetailModal = ref(false)
const showUserDetailModal = ref(false)
const showEditAppointmentModal = ref(false)
const isEditItemMode = ref(false)
const editingItemId = ref(null)
const selectedService = ref(null)
const selectedUserAppointment = ref(null)
const editingAppointmentId = ref(null)

// 美容项目表单
const itemFormData = ref({
  beautyName: '',
  beautyType: '',
  price: 0,
  duration: 0,
  beautyRemarks: ''
})

// 用户预约表单
const bookingForm = ref({
  petId: '',
  storeId: '',
  empId: '',
  beautyIds: [],
  apptTime: '',
  remarks: ''
})

// 编辑预约表单
const editAppointmentForm = ref({
  petId: '',
  storeId: '',
  empId: '',
  beautyIds: [],
  apptTime: '',
  remarks: ''
})

// 计算最小时间
const minDateTime = computed(() => {
  const now = new Date()
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
  return now.toISOString().slice(0, 16)
})

// 计算总价
const totalPrice = computed(() => {
  if (!bookingForm.value.beautyIds.length) return 0
  return allBeautyItems.value
    .filter(item => bookingForm.value.beautyIds.includes(item.beautyId))
    .reduce((sum, item) => sum + (item.price || 0), 0)
})

// 过滤美容项目
const filteredBeautyItems = computed(() => {
  if (!searchKeyword.value) return allBeautyItems.value
  const keyword = searchKeyword.value.toLowerCase()
  return allBeautyItems.value.filter(item =>
    item.beautyName?.toLowerCase().includes(keyword) ||
    item.beautyType?.toLowerCase().includes(keyword)
  )
})

// 获取用户信息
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

const getCurrentEmpId = () => {
  try {
    const userInfoStr = localStorage.getItem('userInfo')
    if (!userInfoStr) {
      console.log('userInfo不存在')
      return null
    }
    const userInfo = JSON.parse(userInfoStr)
    console.log('userInfo:', userInfo)
    const empId = Number(userInfo.empId || userInfo.empID) || null
    console.log('获取到的empId:', empId)
    return empId
  } catch (error) {
    console.error('解析userInfo失败:', error)
    return null
  }
}

const hasValidEmpId = computed(() => {
  const empId = getCurrentEmpId()
  return empId !== null && empId > 0
})

// 检查用户角色
const checkUserRole = () => {
  const storedUserInfo = localStorage.getItem('userInfo')
  if (!storedUserInfo) {
    isAdmin.value = false
    return
  }
  try {
    const userData = JSON.parse(storedUserInfo)
    // 支持多种管理员角色值
    isAdmin.value = ['admin', 'ADMIN', '管理员'].includes(userData?.role)
    // 管理员默认显示全部美容项目，更符合管理员使用预期
    activeTab.value = isAdmin.value ? 'items' : 'booking'
    console.log('isAdmin:', isAdmin.value, 'userRole:', userData?.role)
  } catch (e) {
    isAdmin.value = false
    console.error('解析用户信息失败:', e)
  }
}

// 加载门店列表
const loadStores = async () => {
  try {
    console.log('调用storeAPI.getStores')
    const response = await storeAPI.getStores()
    console.log('getStores响应:', response)
    if (response?.code === 200 && response?.data) {
      // 处理不同的数据格式
      stores.value = response.data.list || response.data
    } else if (response?.list) {
      // 旧格式兼容
      stores.value = response.list
    } else {
      console.error('getStores返回格式异常:', response)
      stores.value = []
    }
    console.log('加载到的门店数量:', stores.value.length)
  } catch (error) {
    console.error('加载门店列表失败:', error)
    stores.value = []
  }
}

// 加载员工列表
const loadEmployees = async () => {
  if (!bookingForm.value.storeId) {
    console.log('storeId不存在，无法加载员工列表')
    employees.value = []
    return
  }
  try {
    console.log('调用employeeAPI.getEmployees，storeId:', bookingForm.value.storeId)
    const response = await employeeAPI.getEmployees(bookingForm.value.storeId)
    console.log('getEmployees响应:', response)
    if (response?.code === 200 && response?.data) {
      // 处理不同的数据格式：如果是分页结果，使用list字段；否则直接使用data
      employees.value = response.data.list || response.data || []
      console.log('加载到的员工数量:', employees.value.length)
    } else {
      console.error('API返回格式异常:', response)
      employees.value = []
    }
  } catch (error) {
    console.error('加载员工列表失败:', error)
    employees.value = []
  }
}

const loadEmployeesForEdit = async () => {
  if (!editAppointmentForm.value.storeId) {
    console.log('storeId不存在，无法加载员工列表（编辑）')
    editEmployees.value = []
    return
  }
  try {
    console.log('调用employeeAPI.getEmployees，storeId:', editAppointmentForm.value.storeId)
    const response = await employeeAPI.getEmployees(editAppointmentForm.value.storeId)
    console.log('getEmployees响应:', response)
    if (response?.code === 200 && response?.data) {
      // 处理不同的数据格式：如果是分页结果，使用list字段；否则直接使用data
      editEmployees.value = response.data.list || response.data || []
      console.log('加载到的员工数量（编辑）:', editEmployees.value.length)
    } else {
      console.error('API返回格式异常:', response)
      editEmployees.value = []
    }
  } catch (error) {
    console.error('加载员工列表失败（编辑）:', error)
    editEmployees.value = []
  }
}

// 检查用户宠物
const checkUserPets = async () => {
  try {
    isCheckingPets.value = true
    const userId = getUserId()
    if (!userId) {
      hasPets.value = false
      return
    }
    await loadUserPets()
  } catch (error) {
    hasPets.value = false
  } finally {
    isCheckingPets.value = false
  }
}

// 加载用户宠物
const loadUserPets = async () => {
  try {
    const userId = getUserId()
    if (!userId) return
    const response = await petAPI.getPetsByUserId(userId)
    // 处理不同的响应格式
    if (Array.isArray(response)) {
      // 后端直接返回数组
      pets.value = response
    } else if (response?.code === 200 && response?.data) {
      // 包装格式 { code: 200, data: [...] }
      pets.value = Array.isArray(response.data) ? response.data : (response.data.list || [])
    } else if (response?.list) {
      // 分页格式 { list: [...] }
      pets.value = response.list
    } else {
      pets.value = []
    }
    hasPets.value = pets.value && pets.value.length > 0
    console.log('加载用户宠物结果:', pets.value, 'hasPets:', hasPets.value)
  } catch (error) {
    console.error('加载用户宠物失败:', error)
    pets.value = []
    hasPets.value = false
  }
}

// 加载所有美容项目（用户预览）
const loadAllBeautyItems = async () => {
  try {
    const response = await beautyAPI.getAllBeautyItems()
    console.log('getAllBeautyItems响应:', response)
    if (response?.code === 200 && response?.data) {
      // 处理不同的数据格式：如果是分页结果，使用list字段；否则直接使用data
      allBeautyItems.value = response.data.list || response.data
    }
  } catch (error) {
    console.error('加载美容项目失败:', error)
    allBeautyItems.value = []
  }
}

// 加载用户美容预约
const loadUserAppointments = async () => {
  try {
    isLoadingRecords.value = true
    const userId = getUserId()
    if (!userId) {
      console.log('userId不存在，无法加载美容预约')
      return
    }
    console.log('调用getUserBeautyServices，userId:', userId)
    const response = await beautyAPI.getUserBeautyServices(userId)
    console.log('getUserBeautyServices响应:', response)
    if (response?.code === 200 && response?.data) {
      // 处理不同的数据格式：如果是分页结果，使用list字段；否则直接使用data
      userAppointments.value = response.data.list || response.data
      console.log('加载到的美容预约:', userAppointments.value.length)
    }
  } catch (error) {
    console.error('加载美容预约失败:', error)
  } finally {
    isLoadingRecords.value = false
  }
}

// 加载我的美容服务（管理员）
const loadMyServices = async (page = 1) => {
  try {
    isLoading.value = true
    myPageNum.value = page
    const empId = getCurrentEmpId()
    if (!empId) {
      console.log('empId不存在，无法加载我的美容服务')
      myServices.value = []
      myTotal.value = 0
      return
    }
    console.log('调用getMyBeautyServices，empId:', empId, 'page:', page, 'pageSize:', myPageSize.value)
    const response = await beautyAPI.getMyBeautyServices(empId, page, myPageSize.value)
    console.log('getMyBeautyServices响应:', response)
    if (response?.code === 200 && response?.data) {
      // 处理不同的数据格式：如果是分页结果，使用list字段；否则直接使用data
      myServices.value = response.data.list || response.data || []
      myTotal.value = response.data.total || 0
      console.log('加载到的美容服务记录:', myServices.value.length, '总记录数:', myTotal.value)
    } else {
      console.error('API返回格式异常:', response)
      myServices.value = []
      myTotal.value = 0
    }
  } catch (error) {
    console.error('加载我的美容服务失败:', error)
    myServices.value = []
    myTotal.value = 0
  } finally {
    isLoading.value = false
  }
}

// 加载美容项目（管理员）
const loadBeautyItems = async (page = 1) => {
  try {
    isLoading.value = true
    itemPageNum.value = page
    console.log('调用getAdminBeautyItems，page:', page, 'pageSize:', itemPageSize.value)
    const response = await beautyAPI.getAdminBeautyItems(page, itemPageSize.value)
    console.log('getAdminBeautyItems响应:', response)
    if (response?.code === 200 && response?.data) {
      // 处理不同的数据格式：如果是分页结果，使用list字段；否则直接使用data
      beautyItems.value = response.data.list || response.data || []
      itemTotal.value = response.data.total || 0
      console.log('加载到的美容项目:', beautyItems.value.length, '总记录数:', itemTotal.value)
    } else {
      console.error('API返回格式异常:', response)
      beautyItems.value = []
      itemTotal.value = 0
    }
  } catch (error) {
    console.error('加载美容项目失败:', error)
    beautyItems.value = []
    itemTotal.value = 0
  } finally {
    isLoading.value = false
  }
}

// 查看服务详情（管理员）
const viewServiceDetail = async (apptId) => {
  try {
    const response = await beautyAPI.getAdminBeautyServiceDetail(apptId)
    if (response?.code === 200 && response?.data) {
      selectedService.value = response.data
      showServiceDetailModal.value = true
    }
  } catch (error) {
    alert('获取详情失败')
  }
}

// 查看预约详情（用户）
const viewUserAppointmentDetail = async (apptId) => {
  try {
    const response = await beautyAPI.getBeautyAppointmentDetail(apptId)
    if (response?.code === 200 && response?.data) {
      selectedUserAppointment.value = response.data
      showUserDetailModal.value = true
    }
  } catch (error) {
    alert('获取详情失败')
  }
}

// 打开美容项目表单
const openItemForm = () => {
  isEditItemMode.value = false
  editingItemId.value = null
  itemFormData.value = { beautyName: '', beautyType: '', price: 0, duration: 0, beautyRemarks: '' }
  showItemFormModal.value = true
}

const openEditItemForm = (item) => {
  isEditItemMode.value = true
  editingItemId.value = item.beautyId
  itemFormData.value = {
    beautyName: item.beautyName,
    beautyType: item.beautyType,
    price: item.price,
    duration: item.duration,
    beautyRemarks: item.beautyRemarks || ''
  }
  showItemFormModal.value = true
}

const closeItemFormModal = () => {
  showItemFormModal.value = false
  isEditItemMode.value = false
  editingItemId.value = null
}

const closeServiceDetailModal = () => {
  showServiceDetailModal.value = false
  selectedService.value = null
}

// 提交美容项目
const handleItemSubmit = async () => {
  try {
    isSubmitting.value = true
    let response
    if (isEditItemMode.value) {
      response = await beautyAPI.updateBeautyItem(editingItemId.value, itemFormData.value)
    } else {
      response = await beautyAPI.createBeautyItem(itemFormData.value)
    }
    if (response?.code === 200) {
      alert(isEditItemMode.value ? '更新成功' : '创建成功')
      closeItemFormModal()
      await loadBeautyItems(itemPageNum.value)
    } else {
      alert(response?.message || '操作失败')
    }
  } catch (error) {
    alert(error.message || '操作失败')
  } finally {
    isSubmitting.value = false
  }
}

// 删除美容项目
const confirmDeleteItem = async (beautyId) => {
  if (!confirm('确定要删除这个美容项目吗？')) return
  try {
    const response = await beautyAPI.deleteBeautyItem(beautyId)
    if (response?.code === 200) {
      alert('删除成功')
      await loadBeautyItems(itemPageNum.value)
    } else {
      alert(response?.message || '删除失败')
    }
  } catch (error) {
    alert(error.message || '删除失败')
  }
}

// 删除服务记录
const confirmDeleteService = async (apptId) => {
  if (!confirm('确定要删除这条美容服务记录吗？')) return
  try {
    const response = await beautyAPI.deleteBeautyServiceAdmin(apptId)
    if (response?.code === 200) {
      alert('删除成功')
      await loadMyServices(myPageNum.value)
    } else {
      alert(response?.message || '删除失败')
    }
  } catch (error) {
    alert(error.message || '删除失败')
  }
}

// 用户提交预约
const handleBooking = async () => {
  try {
    isSubmitting.value = true
    const userId = getUserId()
    if (!userId) {
      alert('请先登录')
      router.push('/login')
      return
    }
    
    const data = {
      userId: userId,
      petId: bookingForm.value.petId,
      storeId: bookingForm.value.storeId,
      empId: bookingForm.value.empId || null,
      beautyIds: bookingForm.value.beautyIds,
      apptTime: bookingForm.value.apptTime,
      remarks: bookingForm.value.remarks
    }
    
    const response = await beautyAPI.createBeautyAppointment(data)
    if (response?.code === 200) {
      alert('预约成功！')
      bookingForm.value = { petId: '', storeId: '', empId: '', beautyIds: [], apptTime: '', remarks: '' }
      employees.value = []
      await loadUserAppointments()
      activeTab.value = 'records'
    } else {
      alert(response?.message || '预约失败')
    }
  } catch (error) {
    alert(error.message || '预约失败')
  } finally {
    isSubmitting.value = false
  }
}

// 打开编辑预约表单
const openEditAppointmentForm = (appt) => {
  editingAppointmentId.value = appt.apptId
  editAppointmentForm.value = {
    petId: appt.petId,
    storeId: appt.storeId,
    empId: appt.empId,
    beautyIds: appt.beautyDetails?.map(d => d.beautyId) || [],
    apptTime: appt.apptTime ? new Date(appt.apptTime).toISOString().slice(0, 16) : '',
    remarks: appt.remarks || ''
  }
  if (appt.storeId) {
    loadEmployeesForEdit()
  }
  showEditAppointmentModal.value = true
}

// 更新预约
const handleUpdateAppointment = async () => {
  try {
    isSubmitting.value = true
    const userId = getUserId()
    const data = {
      userId: userId,
      petId: editAppointmentForm.value.petId,
      storeId: editAppointmentForm.value.storeId,
      empId: editAppointmentForm.value.empId || null,
      beautyIds: editAppointmentForm.value.beautyIds,
      apptTime: editAppointmentForm.value.apptTime,
      remarks: editAppointmentForm.value.remarks
    }
    
    const response = await beautyAPI.updateBeautyAppointment(editingAppointmentId.value, data)
    if (response?.code === 200) {
      alert('更新成功')
      showEditAppointmentModal.value = false
      await loadUserAppointments()
    } else {
      alert(response?.message || '更新失败')
    }
  } catch (error) {
    alert(error.message || '更新失败')
  } finally {
    isSubmitting.value = false
  }
}

// 取消预约
const confirmCancelAppointment = async (apptId) => {
  if (!confirm('确定要取消这个预约吗？')) return
  try {
    const response = await beautyAPI.cancelBeautyAppointment(apptId)
    if (response?.code === 200) {
      alert('预约已取消')
      await loadUserAppointments()
    } else {
      alert(response?.message || '取消失败')
    }
  } catch (error) {
    alert(error.message || '取消失败')
  }
}

// 快速预约
const quickBook = (item) => {
  bookingForm.value.beautyIds = [item.beautyId]
  activeTab.value = 'booking'
}

// 跳转到宠物档案
const goToPetProfile = () => {
  router.push('/pet-profile')
}

// 工具函数
const formatDate = (dateStr) => {
  if (!dateStr) return '未设置'
  return new Date(dateStr).toLocaleString('zh-CN')
}

const formatGender = (gender) => {
  const map = { 'M': '公', 'F': '母', 'U': '未知' }
  return map[gender] || '未知'
}

const getStatusClass = (status) => {
  const map = { '待服务': 'status-pending', '已完成': 'status-completed', '已取消': 'status-cancelled' }
  return map[status] || 'status-pending'
}

const truncateText = (text, maxLength) => {
  if (!text) return ''
  return text.length > maxLength ? text.substring(0, maxLength) + '...' : text
}

// 监听标签切换
watch(activeTab, async (newTab) => {
  if (isAdmin.value) {
    if (newTab === 'my') {
      await loadMyServices(1)
    } else if (newTab === 'items') {
      await loadBeautyItems(1)
    }
  } else {
    if (newTab === 'records') {
      await loadUserAppointments()
    }
  }
})

// 初始化
onMounted(async () => {
  checkUserRole()
  await loadStores()
  await loadAllBeautyItems()
  
  if (isAdmin.value) {
    await loadMyServices(1)
  } else {
    await checkUserPets()
    await loadUserAppointments()
  }
})
</script>


<style scoped>
.grooming-container {
  padding: 1.5rem;
  max-width: 1200px;
  margin: 0 auto;
}

.tab-navigation {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1.5rem;
  border-bottom: 2px solid #e0e0e0;
  padding-bottom: 0.5rem;
}

.tab-btn {
  padding: 0.75rem 1.5rem;
  border: none;
  background: transparent;
  cursor: pointer;
  font-size: 1rem;
  color: #666;
  border-radius: 4px 4px 0 0;
  transition: all 0.2s;
}

.tab-btn:hover {
  background: #f5f5f5;
}

.tab-btn.active {
  color: #1976d2;
  background: #e3f2fd;
  font-weight: 600;
}

.panel {
  background: white;
  border-radius: 8px;
  padding: 1.5rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.action-bar {
  margin-bottom: 1rem;
  display: flex;
  justify-content: flex-end;
}

.loading, .empty-state {
  text-align: center;
  padding: 2rem;
  color: #666;
}

.table-container {
  overflow-x: auto;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}

.data-table th,
.data-table td {
  padding: 0.75rem;
  text-align: left;
  border-bottom: 1px solid #e0e0e0;
}

.data-table th {
  background: #f5f5f5;
  font-weight: 600;
  color: #333;
  white-space: nowrap;
}

.data-table tr:hover {
  background: #fafafa;
}

.action-cell {
  white-space: nowrap;
}

.action-cell .btn {
  margin-right: 0.25rem;
}

.remarks-cell {
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid #e0e0e0;
}

.pagination button {
  padding: 0.5rem 1rem;
  border: 1px solid #ddd;
  background: white;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s ease;
}

.pagination button:hover:not(:disabled) {
  background: #f5f5f5;
  border-color: #ccc;
}

.pagination button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 8px;
  padding: 1.5rem;
  width: 90%;
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-content h3 {
  margin-bottom: 1rem;
  color: #333;
}

.detail-modal {
  max-width: 700px;
}

.form-group {
  margin-bottom: 1.25rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
  color: #333;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
  transition: border-color 0.2s;
}

.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  outline: none;
  border-color: #1976d2;
}

.form-group textarea {
  resize: vertical;
  min-height: 100px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 1.5rem;
}

.btn {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 1rem;
  transition: all 0.2s;
}

.btn-primary {
  background: #1976d2;
  color: white;
}

.btn-primary:hover {
  background: #1565c0;
}

.btn-secondary {
  background: #757575;
  color: white;
}

.btn-secondary:hover {
  background: #616161;
}

.btn-danger {
  background: #d32f2f;
  color: white;
}

.btn-danger:hover {
  background: #c62828;
}

.btn-sm {
  padding: 0.5rem 1rem;
  font-size: 0.9rem;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.status-badge {
  padding: 0.25rem 0.75rem;
  border-radius: 12px;
  font-size: 0.8rem;
  font-weight: 500;
}

.status-pending {
  background: #fff3e0;
  color: #e65100;
}

.status-completed {
  background: #e8f5e9;
  color: #2e7d32;
}

.status-cancelled {
  background: #ffebee;
  color: #c62828;
}

.detail-content {
  margin-bottom: 1rem;
}

.detail-section {
  margin-bottom: 1.25rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid #e0e0e0;
}

.detail-section:last-child {
  border-bottom: none;
}

.detail-section h4 {
  color: #1976d2;
  margin-bottom: 0.75rem;
  font-size: 1rem;
}

.detail-section p {
  margin: 0.4rem 0;
  color: #333;
}

.detail-section strong {
  color: #666;
  min-width: 80px;
  display: inline-block;
}

.beauty-item {
  padding: 5px 0;
  border-bottom: 1px dashed #eee;
}

.no-pet-warning {
  text-align: center;
  padding: 60px 20px;
}

.warning-icon {
  font-size: 48px;
  margin-bottom: 20px;
}

.no-pet-warning h3 {
  color: #333;
  margin-bottom: 10px;
}

.no-pet-warning p {
  color: #666;
  margin-bottom: 20px;
}

.booking-form-container {
  max-width: 600px;
  margin: 0 auto;
}

.booking-form-container h3 {
  color: #4CAF50;
  margin-bottom: 20px;
}

.beauty-items-select {
  max-height: 200px;
  overflow-y: auto;
  border: 1px solid #ddd;
  border-radius: 5px;
  padding: 10px;
}

.beauty-item-checkbox {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 0;
  border-bottom: 1px solid #eee;
}

.beauty-item-checkbox:last-child {
  border-bottom: none;
}

.beauty-item-checkbox input[type="checkbox"] {
  width: auto;
}

.beauty-item-checkbox label {
  margin-bottom: 0;
  cursor: pointer;
}

.fee-estimate {
  background-color: #e8f5e9;
  padding: 15px;
  border-radius: 5px;
  margin-bottom: 20px;
}

.fee-estimate strong {
  color: #4CAF50;
  font-size: 18px;
}

.records-list {
  display: grid;
  gap: 15px;
}

.record-card {
  background-color: #f9f9f9;
  border-radius: 8px;
  padding: 15px;
  border: 1px solid #eee;
}

.record-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.pet-name {
  font-weight: bold;
  font-size: 16px;
}

.record-body p {
  margin-bottom: 5px;
  color: #666;
}

.record-footer {
  margin-top: 10px;
  text-align: right;
}

.record-footer .btn {
  margin-left: 5px;
}

.search-bar {
  margin-bottom: 20px;
}

.search-bar input {
  width: 100%;
  max-width: 400px;
  padding: 10px 15px;
  border: 1px solid #ddd;
  border-radius: 5px;
  font-size: 14px;
}

.beauty-items-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
}

.beauty-item-card {
  background: white;
  border: 1px solid #eee;
  border-radius: 8px;
  padding: 20px;
  transition: transform 0.2s, box-shadow 0.2s;
}

.beauty-item-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
}

.beauty-item-card h4 {
  color: #333;
  margin-bottom: 10px;
}

.item-type {
  color: #666;
  font-size: 14px;
  margin-bottom: 5px;
}

.item-price {
  color: #e74c3c;
  font-size: 20px;
  font-weight: bold;
  margin-bottom: 10px;
}

.item-duration {
  color: #666;
  font-size: 14px;
  margin-bottom: 10px;
}

.item-remarks {
  color: #888;
  font-size: 13px;
  margin-bottom: 15px;
  line-height: 1.5;
}

.beauty-item-card .btn {
  width: 100%;
}
</style>
