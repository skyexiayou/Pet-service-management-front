<template>
  <div class="foster-container">
    <h2>{{ isAdmin ? '寄养服务管理' : '寄养服务' }}</h2>
    
    <!-- 管理员视图 -->
    <template v-if="isAdmin">
      <!-- 标签导航 -->
      <div class="tab-navigation">
        <button :class="['tab-btn', { active: activeTab === 'my' }]" @click="activeTab = 'my'">
          我的寄养记录
        </button>
        <button :class="['tab-btn', { active: activeTab === 'all' }]" @click="activeTab = 'all'">
          全部寄养记录
        </button>
      </div>

      <!-- 我的寄养记录面板 -->
      <div v-show="activeTab === 'my'" class="panel">
        <div class="action-bar">
          <button class="btn btn-primary" @click="openAddForm('my')">添加寄养记录</button>
        </div>

        <div v-if="isLoading" class="loading">加载中...</div>
        <div v-else-if="!hasValidEmpId" class="empty-state">
          <p>当前账号未关联员工信息，无法查看个人寄养记录</p>
        </div>
        <div v-else-if="myRecords.length === 0" class="empty-state">
          <p>暂无个人寄养记录</p>
        </div>
        <div v-else class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>寄养ID</th>
                <th>宠物名称</th>
                <th>主人姓名</th>
                <th>开始日期</th>
                <th>结束日期</th>
                <th>费用</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in myRecords" :key="record.fosterId">
                <td>{{ record.fosterId }}</td>
                <td>{{ record.petName }}</td>
                <td>{{ record.userName }}</td>
                <td>{{ formatDate(record.startDate, true) }}</td>
                <td>{{ formatDate(record.endDate, true) }}</td>
                <td>¥{{ record.fosterFee }}</td>
                <td><span :class="['status-badge', getStatusClass(record.fosterStatus)]">{{ record.fosterStatus }}</span></td>
                <td class="action-cell">
                  <button class="btn btn-sm" @click="viewDetail(record.fosterId)">查看</button>
                  <button class="btn btn-sm btn-secondary" @click="openEditForm(record)">编辑</button>
                  <button class="btn btn-sm btn-danger" @click="confirmDelete(record.fosterId)">删除</button>
                </td>
              </tr>
            </tbody>
          </table>
          <div class="pagination">
            <button :disabled="myPageNum <= 1" @click="loadMyRecords(myPageNum - 1)">上一页</button>
            <span>第 {{ myPageNum }} 页 / 共 {{ myTotalPages }} 页</span>
            <button :disabled="myPageNum >= myTotalPages" @click="loadMyRecords(myPageNum + 1)">下一页</button>
          </div>
        </div>
      </div>

      <!-- 全部寄养记录面板 -->
      <div v-show="activeTab === 'all'" class="panel">
        <div class="action-bar">
          <button class="btn btn-primary" @click="openAddForm('all')">添加寄养记录</button>
        </div>

        <div v-if="isLoading" class="loading">加载中...</div>
        <div v-else-if="allRecords.length === 0" class="empty-state">
          <p>暂无寄养记录</p>
        </div>
        <div v-else class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>寄养ID</th>
                <th>宠物名称</th>
                <th>主人姓名</th>
                <th>负责人</th>
                <th>开始日期</th>
                <th>结束日期</th>
                <th>费用</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in allRecords" :key="record.fosterId">
                <td>{{ record.fosterId }}</td>
                <td>{{ record.petName }}</td>
                <td>{{ record.userName }}</td>
                <td>{{ record.empName || '未分配' }}</td>
                <td>{{ formatDate(record.startDate, true) }}</td>
                <td>{{ formatDate(record.endDate, true) }}</td>
                <td>¥{{ record.fosterFee }}</td>
                <td><span :class="['status-badge', getStatusClass(record.fosterStatus)]">{{ record.fosterStatus }}</span></td>
                <td class="action-cell">
                  <button class="btn btn-sm" @click="viewDetail(record.fosterId)">查看</button>
                  <button class="btn btn-sm btn-secondary" @click="openEditForm(record)">编辑</button>
                  <button class="btn btn-sm btn-danger" @click="confirmDelete(record.fosterId)">删除</button>
                </td>
              </tr>
            </tbody>
          </table>
          <div class="pagination">
            <button :disabled="allPageNum <= 1" @click="loadAllRecords(allPageNum - 1)">上一页</button>
            <span>第 {{ allPageNum }} 页 / 共 {{ allTotalPages }} 页</span>
            <button :disabled="allPageNum >= allTotalPages" @click="loadAllRecords(allPageNum + 1)">下一页</button>
          </div>
        </div>
      </div>

      <!-- 管理员表单弹窗 -->
      <div v-if="showFormModal" class="modal">
        <div class="modal-content">
          <h3>{{ isEditMode ? '编辑寄养记录' : '添加寄养记录' }}</h3>
          <form @submit.prevent="handleAdminSubmit">
            <div class="form-group">
              <label>选择宠物 *</label>
              <select v-model="adminFormData.petId" required>
                <option value="">请选择宠物</option>
                <option v-for="pet in allPets" :key="pet.petId" :value="pet.petId">{{ pet.petName }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>选择门店 *</label>
              <select v-model="adminFormData.storeId" @change="loadEmployeesForAdmin" required>
                <option value="">请选择门店</option>
                <option v-for="store in stores" :key="store.storeId" :value="store.storeId">{{ store.storeName }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>选择负责员工</label>
              <select v-model="adminFormData.empId" :disabled="!adminFormData.storeId || formSource === 'my'">
                <option value="">请选择员工</option>
                <option v-for="emp in adminEmployees" :key="emp.empId" :value="emp.empId">{{ emp.empName }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>开始日期 *</label>
              <input type="date" v-model="adminFormData.startDate" required />
            </div>
            <div class="form-group">
              <label>结束日期 *</label>
              <input type="date" v-model="adminFormData.endDate" required />
            </div>
            <div class="form-group">
              <label>寄养费用</label>
              <input type="number" v-model="adminFormData.fosterFee" step="0.01" min="0" />
            </div>
            <div class="form-group">
              <label>寄养状态</label>
              <select v-model="adminFormData.fosterStatus">
                <option value="进行中">进行中</option>
                <option value="已结束">已结束</option>
                <option value="已取消">已取消</option>
              </select>
            </div>
            <div class="form-group">
              <label>寄养备注</label>
              <textarea v-model="adminFormData.fosterRemarks" rows="2"></textarea>
            </div>
            <div class="form-group">
              <label>日常状态</label>
              <textarea v-model="adminFormData.dailyStatus" rows="3"></textarea>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="isSubmitting">{{ isSubmitting ? '提交中...' : (isEditMode ? '保存修改' : '提交') }}</button>
              <button type="button" class="btn btn-secondary" @click="closeFormModal">取消</button>
            </div>
          </form>
        </div>
      </div>

      <!-- 管理员详情弹窗 -->
      <div v-if="showDetailModal" class="modal">
        <div class="modal-content detail-modal">
          <h3>寄养记录详情</h3>
          <div v-if="selectedRecord" class="detail-content">
            <div class="detail-section">
              <h4>基本信息</h4>
              <p><strong>寄养ID：</strong>{{ selectedRecord.fosterId }}</p>
              <p><strong>状态：</strong><span :class="['status-badge', getStatusClass(selectedRecord.fosterStatus)]">{{ selectedRecord.fosterStatus }}</span></p>
            </div>
            <div class="detail-section">
              <h4>宠物信息</h4>
              <p><strong>宠物名称：</strong>{{ selectedRecord.petName }}</p>
              <p><strong>品种：</strong>{{ selectedRecord.breed || '未知' }}</p>
              <p><strong>性别：</strong>{{ formatGender(selectedRecord.gender) }}</p>
            </div>
            <div class="detail-section">
              <h4>主人信息</h4>
              <p><strong>主人姓名：</strong>{{ selectedRecord.userName }}</p>
              <p><strong>电话：</strong>{{ selectedRecord.userPhone }}</p>
            </div>
            <div class="detail-section">
              <h4>门店信息</h4>
              <p><strong>门店名称：</strong>{{ selectedRecord.storeName }}</p>
              <p><strong>地址：</strong>{{ selectedRecord.storeAddress }}</p>
              <p><strong>电话：</strong>{{ selectedRecord.storePhone }}</p>
            </div>
            <div class="detail-section">
              <h4>负责员工</h4>
              <p><strong>员工姓名：</strong>{{ selectedRecord.empName || '未分配' }}</p>
              <p><strong>职位：</strong>{{ selectedRecord.empPosition }}</p>
              <p><strong>电话：</strong>{{ selectedRecord.empPhone }}</p>
            </div>
            <div class="detail-section">
              <h4>寄养信息</h4>
              <p><strong>开始日期：</strong>{{ formatDate(selectedRecord.startDate, true) }}</p>
              <p><strong>结束日期：</strong>{{ formatDate(selectedRecord.endDate, true) }}</p>
              <p><strong>寄养费用：</strong>¥{{ selectedRecord.fosterFee }}</p>
              <p><strong>寄养备注：</strong>{{ selectedRecord.fosterRemarks || '无' }}</p>
              <p><strong>日常状态：</strong></p>
              <div v-if="selectedRecord.dailyStatus" class="daily-status">{{ selectedRecord.dailyStatus }}</div>
              <p v-else>暂无记录</p>
            </div>
          </div>
          <div class="form-actions">
            <button class="btn" @click="closeDetailModal">关闭</button>
          </div>
        </div>
      </div>
    </template>

    <!-- 用户视图 -->
    <template v-else>
      <!-- 标签导航 -->
      <div class="tab-navigation">
        <button :class="['tab-btn', { active: activeTab === 'booking' }]" @click="activeTab = 'booking'">
          预约宠物寄养
        </button>
        <button :class="['tab-btn', { active: activeTab === 'records' }]" @click="activeTab = 'records'">
          我的寄养记录
        </button>
      </div>

      <!-- 预约宠物寄养面板 -->
      <div v-show="activeTab === 'booking'" class="panel">
        <div v-if="isCheckingPets" class="loading">正在检查宠物信息...</div>
        <div v-else-if="!hasPets" class="no-pet-warning">
          <div class="warning-icon">🐾</div>
          <h3>您还没有注册宠物</h3>
          <p>请先录入您的宠物信息，才能预约寄养服务</p>
          <button class="btn btn-primary" @click="goToPetProfile">去录入宠物信息</button>
        </div>
        <div v-else class="booking-form-container">
          <h3>预约寄养服务</h3>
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
              <label>选择负责员工（可选）</label>
              <select v-model="bookingForm.empId" :disabled="!bookingForm.storeId">
                <option value="">请选择员工</option>
                <option v-for="emp in employees" :key="emp.empId" :value="emp.empId">{{ emp.empName }} - {{ emp.position }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>开始日期 *</label>
              <input type="date" v-model="bookingForm.startDate" :min="minDate" required />
            </div>
            <div class="form-group">
              <label>结束日期 *</label>
              <input type="date" v-model="bookingForm.endDate" :min="bookingForm.startDate || minDate" required />
            </div>
            <div class="form-group">
              <label>备注</label>
              <textarea v-model="bookingForm.remarks" rows="3" placeholder="请输入寄养备注（如喂食要求、特殊习惯等）"></textarea>
            </div>
            <div v-if="estimatedFee > 0" class="fee-estimate">
              <p>预估费用：<strong>¥{{ estimatedFee }}</strong>（按每天100元计算）</p>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="isSubmitting">{{ isSubmitting ? '提交中...' : '提交预约' }}</button>
            </div>
          </form>
        </div>
      </div>

      <!-- 我的寄养记录面板 -->
      <div v-show="activeTab === 'records'" class="panel">
        <div v-if="isLoadingRecords" class="loading">加载中...</div>
        <div v-else-if="fosterRecords.length === 0" class="empty-state">
          <p>暂无寄养记录</p>
        </div>
        <div v-else class="records-list">
          <div v-for="record in fosterRecords" :key="record.fosterId" class="record-card">
            <div class="record-header">
              <span class="pet-name">{{ record.petName }}</span>
              <span :class="['status-badge', getStatusClass(record.fosterStatus)]">{{ record.fosterStatus }}</span>
            </div>
            <div class="record-body">
              <p><strong>门店：</strong>{{ record.storeName }}</p>
              <p><strong>开始日期：</strong>{{ formatDate(record.startDate, true) }}</p>
              <p><strong>结束日期：</strong>{{ formatDate(record.endDate, true) }}</p>
              <p><strong>费用：</strong>¥{{ record.fosterFee || '0.00' }}</p>
            </div>
            <div class="record-footer">
              <button class="btn btn-sm" @click="viewUserDetail(record.fosterId)">查看详情</button>
            </div>
          </div>
        </div>
      </div>

      <!-- 用户详情弹窗（只读） -->
      <div v-if="showUserDetailModal" class="modal">
        <div class="modal-content">
          <h3>寄养记录详情</h3>
          <div v-if="selectedUserRecord" class="detail-content">
            <div class="detail-section">
              <h4>基本信息</h4>
              <p><strong>寄养ID：</strong>{{ selectedUserRecord.fosterId }}</p>
              <p><strong>状态：</strong><span :class="['status-badge', getStatusClass(selectedUserRecord.fosterStatus)]">{{ selectedUserRecord.fosterStatus }}</span></p>
            </div>
            <div class="detail-section">
              <h4>宠物信息</h4>
              <p><strong>宠物名称：</strong>{{ selectedUserRecord.petName }}</p>
            </div>
            <div class="detail-section">
              <h4>寄养信息</h4>
              <p><strong>门店：</strong>{{ selectedUserRecord.storeName }}</p>
              <p><strong>地址：</strong>{{ selectedUserRecord.storeAddress }}</p>
              <p><strong>负责员工：</strong>{{ selectedUserRecord.empName || '未分配' }}</p>
              <p><strong>开始日期：</strong>{{ formatDate(selectedUserRecord.startDate, true) }}</p>
              <p><strong>结束日期：</strong>{{ formatDate(selectedUserRecord.endDate, true) }}</p>
              <p><strong>寄养费用：</strong>¥{{ selectedUserRecord.fosterFee }}</p>
              <p><strong>寄养备注：</strong>{{ selectedUserRecord.fosterRemarks || '无' }}</p>
              <p><strong>日常状态：</strong></p>
              <div v-if="selectedUserRecord.dailyStatus" class="daily-status">{{ selectedUserRecord.dailyStatus }}</div>
              <p v-else>暂无记录</p>
            </div>
          </div>
          <div class="form-actions">
            <button class="btn" @click="showUserDetailModal = false">关闭</button>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>


<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { fosterAPI, petAPI, storeAPI, employeeAPI } from '../api/api.js'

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
const fosterRecords = ref([])

// 管理员端数据
const myRecords = ref([])
const allRecords = ref([])
const allPets = ref([])
const adminEmployees = ref([])

// 分页
const myPageNum = ref(1)
const myPageSize = ref(10)
const myTotal = ref(0)
const allPageNum = ref(1)
const allPageSize = ref(10)
const allTotal = ref(0)

const myTotalPages = computed(() => Math.ceil(myTotal.value / myPageSize.value) || 1)
const allTotalPages = computed(() => Math.ceil(allTotal.value / allPageSize.value) || 1)

// 弹窗状态
const showFormModal = ref(false)
const showDetailModal = ref(false)
const showUserDetailModal = ref(false)
const isEditMode = ref(false)
const formSource = ref('my')
const editingRecordId = ref(null)
const selectedRecord = ref(null)
const selectedUserRecord = ref(null)

// 管理员表单数据
const adminFormData = ref({
  petId: '',
  storeId: '',
  empId: '',
  startDate: '',
  endDate: '',
  fosterFee: 0,
  fosterStatus: '进行中',
  fosterRemarks: '',
  dailyStatus: ''
})

// 用户预约表单
const bookingForm = ref({
  petId: '',
  storeId: '',
  empId: '',
  startDate: '',
  endDate: '',
  remarks: ''
})

// 计算最小日期
const minDate = computed(() => {
  const today = new Date()
  return today.toISOString().split('T')[0]
})

// 计算预估费用
const estimatedFee = computed(() => {
  if (!bookingForm.value.startDate || !bookingForm.value.endDate) return 0
  const start = new Date(bookingForm.value.startDate)
  const end = new Date(bookingForm.value.endDate)
  const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24))
  return days > 0 ? days * 100 : 0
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
    if (!userInfoStr) return null
    const userInfo = JSON.parse(userInfoStr)
    return Number(userInfo.empId) || null
  } catch (error) {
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
    isAdmin.value = userData?.role === 'admin'
    activeTab.value = isAdmin.value ? 'my' : 'booking'
  } catch (e) {
    isAdmin.value = false
  }
}

// 加载门店列表
const loadStores = async () => {
  try {
    const response = await storeAPI.getStores()
    if (response?.list) {
      stores.value = response.list
    } else if (response?.code === 200 && response?.data) {
      stores.value = response.data.list || response.data
    }
  } catch (error) {
    console.error('加载门店列表失败:', error)
  }
}

// 加载员工列表（用户端）
const loadEmployees = async () => {
  if (!bookingForm.value.storeId) {
    employees.value = []
    return
  }
  try {
    const response = await employeeAPI.getEmployees(bookingForm.value.storeId)
    if (response?.code === 200 && response?.data) {
      employees.value = response.data.list || response.data || []
    }
  } catch (error) {
    employees.value = []
  }
}

// 加载员工列表（管理员端）
const loadEmployeesForAdmin = async () => {
  if (!adminFormData.value.storeId) {
    adminEmployees.value = []
    return
  }
  try {
    const response = await employeeAPI.getEmployees(adminFormData.value.storeId)
    if (response?.code === 200 && response?.data) {
      adminEmployees.value = response.data.list || response.data || []
    }
  } catch (error) {
    adminEmployees.value = []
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

// 加载所有宠物（管理员）
const loadAllPets = async () => {
  try {
    const response = await petAPI.getAllPets()
    if (response?.code === 200 && response?.data) {
      allPets.value = response.data.list || response.data
    } else if (response?.list) {
      allPets.value = response.list
    } else if (Array.isArray(response)) {
      allPets.value = response
    }
  } catch (error) {
    allPets.value = []
  }
}

// 加载用户寄养记录
const loadUserFosterRecords = async () => {
  try {
    isLoadingRecords.value = true
    const userId = getUserId()
    if (!userId) return
    const response = await fosterAPI.getUserFosterRecords(userId)
    if (response?.code === 200 && response?.data) {
      fosterRecords.value = response.data
    }
  } catch (error) {
    console.error('加载寄养记录失败:', error)
  } finally {
    isLoadingRecords.value = false
  }
}

// 加载我的寄养记录（管理员）
const loadMyRecords = async (page = 1) => {
  try {
    isLoading.value = true
    myPageNum.value = page
    const empId = getCurrentEmpId()
    if (!empId) {
      myRecords.value = []
      return
    }
    const response = await fosterAPI.getMyFosterRecords(empId, page, myPageSize.value)
    if (response?.code === 200 && response?.data) {
      myRecords.value = response.data.list || []
      myTotal.value = response.data.total || 0
    }
  } catch (error) {
    console.error('加载我的寄养记录失败:', error)
  } finally {
    isLoading.value = false
  }
}

// 加载所有寄养记录（管理员）
const loadAllRecords = async (page = 1) => {
  try {
    isLoading.value = true
    allPageNum.value = page
    const response = await fosterAPI.getAllFosterRecords(page, allPageSize.value)
    if (response?.code === 200 && response?.data) {
      allRecords.value = response.data.list || []
      allTotal.value = response.data.total || 0
    }
  } catch (error) {
    console.error('加载所有寄养记录失败:', error)
  } finally {
    isLoading.value = false
  }
}

// 查看详情（管理员）
const viewDetail = async (fosterId) => {
  try {
    const response = await fosterAPI.getAdminFosterRecordDetail(fosterId)
    if (response?.code === 200 && response?.data) {
      selectedRecord.value = response.data
      showDetailModal.value = true
    }
  } catch (error) {
    alert('获取详情失败')
  }
}

// 查看详情（用户）
const viewUserDetail = async (fosterId) => {
  try {
    const response = await fosterAPI.getFosterRecordDetail(fosterId)
    if (response?.code === 200 && response?.data) {
      selectedUserRecord.value = response.data
      showUserDetailModal.value = true
    }
  } catch (error) {
    alert('获取详情失败')
  }
}

// 打开添加表单
const openAddForm = (source) => {
  formSource.value = source
  isEditMode.value = false
  editingRecordId.value = null
  adminFormData.value = {
    petId: '',
    storeId: '',
    empId: source === 'my' ? getCurrentEmpId() : '',
    startDate: '',
    endDate: '',
    fosterFee: 0,
    fosterStatus: '进行中',
    fosterRemarks: '',
    dailyStatus: ''
  }
  showFormModal.value = true
}

// 打开编辑表单
const openEditForm = (record) => {
  formSource.value = 'all'
  isEditMode.value = true
  editingRecordId.value = record.fosterId
  adminFormData.value = {
    petId: record.petId,
    storeId: record.storeId,
    empId: record.empId,
    startDate: record.startDate ? new Date(record.startDate).toISOString().split('T')[0] : '',
    endDate: record.endDate ? new Date(record.endDate).toISOString().split('T')[0] : '',
    fosterFee: record.fosterFee,
    fosterStatus: record.fosterStatus,
    fosterRemarks: record.fosterRemarks || '',
    dailyStatus: record.dailyStatus || ''
  }
  if (record.storeId) {
    loadEmployeesForAdmin()
  }
  showFormModal.value = true
}

// 关闭表单弹窗
const closeFormModal = () => {
  showFormModal.value = false
  isEditMode.value = false
  editingRecordId.value = null
}

// 关闭详情弹窗
const closeDetailModal = () => {
  showDetailModal.value = false
  selectedRecord.value = null
}

// 管理员提交表单
const handleAdminSubmit = async () => {
  try {
    isSubmitting.value = true
    const data = {
      petId: adminFormData.value.petId,
      storeId: adminFormData.value.storeId,
      empId: adminFormData.value.empId || null,
      startDate: adminFormData.value.startDate,
      endDate: adminFormData.value.endDate,
      fosterFee: adminFormData.value.fosterFee,
      fosterStatus: adminFormData.value.fosterStatus,
      fosterRemarks: adminFormData.value.fosterRemarks,
      dailyStatus: adminFormData.value.dailyStatus
    }
    
    let response
    if (isEditMode.value) {
      response = await fosterAPI.updateFosterRecord(editingRecordId.value, data)
    } else {
      const empId = formSource.value === 'my' ? getCurrentEmpId() : null
      response = await fosterAPI.createFosterRecord(data, empId)
    }
    
    if (response?.code === 200) {
      alert(isEditMode.value ? '更新成功' : '创建成功')
      closeFormModal()
      if (activeTab.value === 'my') {
        await loadMyRecords(myPageNum.value)
      } else {
        await loadAllRecords(allPageNum.value)
      }
    } else {
      alert(response?.message || '操作失败')
    }
  } catch (error) {
    alert(error.message || '操作失败')
  } finally {
    isSubmitting.value = false
  }
}

// 确认删除
const confirmDelete = async (fosterId) => {
  if (!confirm('确定要删除这条寄养记录吗？')) return
  try {
    const response = await fosterAPI.deleteFosterRecord(fosterId)
    if (response?.code === 200) {
      alert('删除成功')
      if (activeTab.value === 'my') {
        await loadMyRecords(myPageNum.value)
      } else {
        await loadAllRecords(allPageNum.value)
      }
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
      startDate: bookingForm.value.startDate,
      endDate: bookingForm.value.endDate,
      remarks: bookingForm.value.remarks
    }
    
    const response = await fosterAPI.createFosterAppointment(data)
    if (response?.code === 200) {
      alert('预约成功！')
      bookingForm.value = { petId: '', storeId: '', empId: '', startDate: '', endDate: '', remarks: '' }
      employees.value = []
      await loadUserFosterRecords()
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

// 跳转到宠物档案
const goToPetProfile = () => {
  router.push('/pet-profile')
}

// 工具函数
const formatDate = (dateStr, dateOnly = false) => {
  if (!dateStr) return '未设置'
  const date = new Date(dateStr)
  return dateOnly ? date.toLocaleDateString('zh-CN') : date.toLocaleString('zh-CN')
}

const formatGender = (gender) => {
  const map = { 'M': '公', 'F': '母', 'U': '未知' }
  return map[gender] || '未知'
}

const getStatusClass = (status) => {
  const map = { '进行中': 'status-pending', '已结束': 'status-completed', '已取消': 'status-cancelled' }
  return map[status] || 'status-pending'
}

// 监听标签切换
watch(activeTab, async (newTab) => {
  if (isAdmin.value) {
    if (newTab === 'my') {
      await loadMyRecords(1)
    } else if (newTab === 'all') {
      await loadAllRecords(1)
    }
  } else {
    if (newTab === 'records') {
      await loadUserFosterRecords()
    }
  }
})

// 初始化
onMounted(async () => {
  checkUserRole()
  await loadStores()
  
  if (isAdmin.value) {
    await loadAllPets()
    await loadMyRecords(1)
  } else {
    await checkUserPets()
    await loadUserFosterRecords()
  }
})
</script>


<style scoped>
.foster-container {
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

.daily-status {
  background: #f5f5f5;
  padding: 1rem;
  border-radius: 4px;
  white-space: pre-wrap;
  margin-top: 0.5rem;
}

/* 无宠物提示 */
.no-pet-warning {
  text-align: center;
  padding: 3rem 2rem;
}

.warning-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
}

.no-pet-warning h3 {
  color: #333;
  margin-bottom: 0.5rem;
}

.no-pet-warning p {
  color: #666;
  margin-bottom: 1.5rem;
}

/* 预约表单 */
.booking-form-container {
  max-width: 600px;
  margin: 0 auto;
}

.booking-form-container h3 {
  margin-bottom: 1.5rem;
  color: #333;
}

/* 费用预估 */
.fee-estimate {
  background: #e8f5e9;
  padding: 1rem;
  border-radius: 4px;
  margin-bottom: 1.5rem;
}

.fee-estimate strong {
  color: #2e7d32;
  font-size: 1.1rem;
}

/* 记录列表 */
.records-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1rem;
}

.record-card {
  background: #fafafa;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 1rem;
  transition: box-shadow 0.2s;
}

.record-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.record-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid #e0e0e0;
}

.pet-name {
  font-weight: 600;
  font-size: 1.1rem;
  color: #333;
}

.record-body {
  margin-bottom: 0.75rem;
}

.record-body p {
  margin: 0.4rem 0;
  color: #555;
  font-size: 0.9rem;
}

.record-body strong {
  color: #333;
}

.record-footer {
  display: flex;
  justify-content: flex-end;
}
</style>
