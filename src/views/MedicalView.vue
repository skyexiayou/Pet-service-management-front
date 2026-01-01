<template>
  <div class="medical-container">
    <h2>{{ isAdmin ? '医疗服务管理' : '医疗服务' }}</h2>
    
    <!-- 管理员视图 -->
    <template v-if="isAdmin">
      <!-- 标签导航 -->
      <div class="tab-navigation">
        <button 
          :class="['tab-btn', { active: activeTab === 'my' }]"
          @click="activeTab = 'my'"
        >
          我的接诊记录
        </button>
        <button 
          :class="['tab-btn', { active: activeTab === 'all' }]"
          @click="activeTab = 'all'"
        >
          全部医疗记录
        </button>
      </div>

      <!-- 我的接诊记录面板 -->
      <div v-show="activeTab === 'my'" class="panel">
        <div class="action-bar">
          <button class="btn btn-primary" @click="openAddForm('my')">添加医疗记录</button>
        </div>

        <div v-if="isLoading" class="loading">加载中...</div>
        <div v-else-if="!hasValidEmpId" class="empty-state">
          <p>当前账号未关联员工信息，无法查看个人接诊记录</p>
          <p class="hint-text">请切换到"全部医疗记录"标签查看所有记录</p>
        </div>
        <div v-else-if="myRecords.length === 0" class="empty-state">
          <p>暂无个人接诊记录</p>
        </div>
        <div v-else class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>记录ID</th>
                <th>宠物名称</th>
                <th>用户姓名</th>
                <th>就诊时间</th>
                <th>诊断结果</th>
                <th>费用</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in myRecords" :key="record.medicalId">
                <td>{{ record.medicalId }}</td>
                <td>{{ record.petName }}</td>
                <td>{{ record.userName }}</td>
                <td>{{ formatDate(record.medicalTime) }}</td>
                <td class="diagnosis-cell">{{ truncateText(record.diagnosis, 20) }}</td>
                <td>¥{{ record.medicalFee }}</td>
                <td>
                  <span :class="['status-badge', getStatusClass(record.status)]">
                    {{ record.status }}
                  </span>
                </td>
                <td class="action-cell">
                  <button class="btn btn-sm" @click="viewDetail(record.medicalId)">查看</button>
                  <button class="btn btn-sm btn-secondary" @click="openEditForm(record)">编辑</button>
                  <button class="btn btn-sm btn-danger" @click="confirmDelete(record.medicalId)">删除</button>
                </td>
              </tr>
            </tbody>
          </table>

          <!-- 分页 -->
          <div class="pagination">
            <button :disabled="myPageNum <= 1" @click="loadMyRecords(myPageNum - 1)">上一页</button>
            <span>第 {{ myPageNum }} 页 / 共 {{ myTotalPages }} 页</span>
            <button :disabled="myPageNum >= myTotalPages" @click="loadMyRecords(myPageNum + 1)">下一页</button>
          </div>
        </div>
      </div>

      <!-- 全部医疗记录面板 -->
      <div v-show="activeTab === 'all'" class="panel">
        <div class="action-bar">
          <button class="btn btn-primary" @click="openAddForm('all')">添加医疗记录</button>
        </div>

        <div v-if="isLoading" class="loading">加载中...</div>
        <div v-else-if="allRecords.length === 0" class="empty-state">
          <p>暂无医疗记录</p>
        </div>
        <div v-else class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>记录ID</th>
                <th>宠物名称</th>
                <th>用户姓名</th>
                <th>接诊医生</th>
                <th>就诊时间</th>
                <th>诊断结果</th>
                <th>费用</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in allRecords" :key="record.medicalId">
                <td>{{ record.medicalId }}</td>
                <td>{{ record.petName }}</td>
                <td>{{ record.userName }}</td>
                <td>{{ record.empName }}</td>
                <td>{{ formatDate(record.medicalTime) }}</td>
                <td class="diagnosis-cell">{{ truncateText(record.diagnosis, 20) }}</td>
                <td>¥{{ record.medicalFee }}</td>
                <td>
                  <span :class="['status-badge', getStatusClass(record.status)]">
                    {{ record.status }}
                  </span>
                </td>
                <td class="action-cell">
                  <button class="btn btn-sm" @click="viewDetail(record.medicalId)">查看</button>
                  <button class="btn btn-sm btn-secondary" @click="openEditForm(record)">编辑</button>
                  <button class="btn btn-sm btn-danger" @click="confirmDelete(record.medicalId)">删除</button>
                </td>
              </tr>
            </tbody>
          </table>

          <!-- 分页 -->
          <div class="pagination">
            <button :disabled="allPageNum <= 1" @click="loadAllRecords(allPageNum - 1)">上一页</button>
            <span>第 {{ allPageNum }} 页 / 共 {{ allTotalPages }} 页</span>
            <button :disabled="allPageNum >= allTotalPages" @click="loadAllRecords(allPageNum + 1)">下一页</button>
          </div>
        </div>
      </div>

      <!-- 医疗记录表单弹窗（管理员） -->
      <div v-if="showFormModal" class="modal">
        <div class="modal-content">
          <h3>{{ isEditMode ? '编辑医疗记录' : '添加医疗记录' }}</h3>
          <form @submit.prevent="handleAdminSubmit">
            <div class="form-group">
              <label>选择门店 *</label>
              <select v-model="adminFormData.storeId" @change="loadDoctorsForAdmin" required>
                <option value="">请选择门店</option>
                <option v-for="store in stores" :key="store.storeId" :value="store.storeId">
                  {{ store.storeName }}
                </option>
              </select>
            </div>

            <div class="form-group">
              <label>选择医生 *</label>
              <select v-model="adminFormData.empId" :disabled="!adminFormData.storeId || formSource === 'my'" required>
                <option value="">请选择医生</option>
                <option v-for="doc in adminDoctors" :key="doc.empId" :value="doc.empId">
                  {{ doc.empName }} - {{ doc.position }}
                </option>
              </select>
            </div>

            <div class="form-group">
              <label>选择宠物 *</label>
              <select v-model="adminFormData.petId" required>
                <option value="">请选择宠物</option>
                <option v-for="pet in allPets" :key="pet.petId" :value="pet.petId">
                  {{ pet.petName }} ({{ pet.breed || '未知品种' }})
                </option>
              </select>
            </div>

            <div class="form-group">
              <label>就诊时间 *</label>
              <input type="datetime-local" v-model="adminFormData.medicalTime" required />
            </div>

            <div class="form-group">
              <label>诊断结果 *</label>
              <textarea v-model="adminFormData.diagnosis" rows="3" required placeholder="请输入诊断结果"></textarea>
            </div>

            <div class="form-group">
              <label>用药说明</label>
              <textarea v-model="adminFormData.medication" rows="2" placeholder="请输入用药说明"></textarea>
            </div>

            <div class="form-group">
              <label>医疗费用 *</label>
              <input type="number" v-model="adminFormData.medicalFee" step="0.01" min="0" required />
            </div>

            <div class="form-group">
              <label>随访建议</label>
              <textarea v-model="adminFormData.followUpAdvice" rows="2" placeholder="请输入随访建议"></textarea>
            </div>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="isSubmitting">
                {{ isSubmitting ? '提交中...' : (isEditMode ? '保存修改' : '提交记录') }}
              </button>
              <button type="button" class="btn btn-secondary" @click="closeFormModal">取消</button>
            </div>
          </form>
        </div>
      </div>

      <!-- 管理员详情弹窗 -->
      <div v-if="showAdminDetailModal" class="modal">
        <div class="modal-content detail-modal">
          <h3>医疗记录详情</h3>
          <div v-if="selectedRecord" class="detail-content">
            <div class="detail-section">
              <h4>基本信息</h4>
              <p><strong>记录ID：</strong>{{ selectedRecord.medicalId }}</p>
              <p><strong>状态：</strong>
                <span :class="['status-badge', getStatusClass(selectedRecord.status)]">
                  {{ selectedRecord.status }}
                </span>
              </p>
            </div>

            <div class="detail-section">
              <h4>宠物信息</h4>
              <p><strong>宠物名称：</strong>{{ selectedRecord.petName }}</p>
              <p><strong>品种：</strong>{{ selectedRecord.breed || '未知' }}</p>
              <p><strong>性别：</strong>{{ formatGender(selectedRecord.gender) }}</p>
              <p><strong>出生日期：</strong>{{ formatDate(selectedRecord.birthDate, true) }}</p>
            </div>

            <div class="detail-section">
              <h4>主人信息</h4>
              <p><strong>主人姓名：</strong>{{ selectedRecord.userName }}</p>
              <p><strong>电话：</strong>{{ selectedRecord.userPhone }}</p>
            </div>

            <div class="detail-section">
              <h4>医生信息</h4>
              <p><strong>医生姓名：</strong>{{ selectedRecord.empName }}</p>
              <p><strong>职位：</strong>{{ selectedRecord.empPosition }}</p>
              <p><strong>电话：</strong>{{ selectedRecord.empPhone }}</p>
            </div>

            <div class="detail-section">
              <h4>门店信息</h4>
              <p><strong>门店名称：</strong>{{ selectedRecord.storeName }}</p>
              <p><strong>地址：</strong>{{ selectedRecord.storeAddress }}</p>
              <p><strong>电话：</strong>{{ selectedRecord.storePhone }}</p>
            </div>

            <div class="detail-section">
              <h4>就诊信息</h4>
              <p><strong>就诊时间：</strong>{{ formatDate(selectedRecord.medicalTime) }}</p>
              <p><strong>诊断结果：</strong>{{ selectedRecord.diagnosis }}</p>
              <p><strong>用药说明：</strong>{{ selectedRecord.medication || '无' }}</p>
              <p><strong>医疗费用：</strong>¥{{ selectedRecord.medicalFee }}</p>
              <p><strong>随访建议：</strong>{{ selectedRecord.followUpAdvice || '无' }}</p>
            </div>
          </div>
          <div class="form-actions">
            <button class="btn" @click="closeAdminDetailModal">关闭</button>
          </div>
        </div>
      </div>
    </template>

    <!-- 用户视图 -->
    <template v-else>
      <!-- 标签导航 -->
      <div class="tab-navigation">
        <button 
          :class="['tab-btn', { active: activeTab === 'booking' }]"
          @click="activeTab = 'booking'"
        >
          预约医疗
        </button>
        <button 
          :class="['tab-btn', { active: activeTab === 'records' }]"
          @click="activeTab = 'records'"
        >
          我的医疗记录
        </button>
      </div>

      <!-- 预约医疗面板 -->
      <div v-show="activeTab === 'booking'" class="panel">
      <!-- 无宠物提示 -->
      <div v-if="!hasPets && !isCheckingPets" class="no-pet-warning">
        <div class="warning-icon">🐾</div>
        <h3>您还没有注册宠物</h3>
        <p>请先录入您的宠物信息，才能预约医疗服务</p>
        <button class="btn btn-primary" @click="goToPetProfile">
          去录入宠物信息
        </button>
      </div>
      
      <!-- 检查中状态 -->
      <div v-else-if="isCheckingPets" class="loading">
        正在检查宠物信息...
      </div>
      
      <!-- 预约表单 -->
      <div v-else class="booking-form-container">
        <h3>预约医疗服务</h3>
        <form @submit.prevent="handleBooking" class="booking-form">
          <div class="form-group">
            <label>选择宠物 *</label>
            <select v-model="bookingForm.petId" required>
              <option value="">请选择宠物</option>
              <option v-for="pet in pets" :key="pet.petId" :value="pet.petId">
                {{ pet.petName }} ({{ pet.breed || '未知品种' }})
              </option>
            </select>
          </div>
          
          <div class="form-group">
            <label>选择门店 *</label>
            <select v-model="bookingForm.storeId" @change="loadDoctors" required>
              <option value="">请选择门店</option>
              <option v-for="store in stores" :key="store.storeId" :value="store.storeId">
                {{ store.storeName }}
              </option>
            </select>
          </div>
          
          <div class="form-group">
            <label>选择医生 *</label>
            <select v-model="bookingForm.empId" :disabled="!bookingForm.storeId" required>
              <option value="">{{ bookingForm.storeId ? '请选择医生' : '请先选择门店' }}</option>
              <option v-for="doc in doctors" :key="doc.empId" :value="doc.empId">
                {{ doc.empName }} - {{ doc.position }}
              </option>
            </select>
            <p v-if="bookingForm.storeId && doctors.length === 0" class="hint-text">
              该门店暂无可用医生
            </p>
          </div>
          
          <div class="form-group">
            <label>预约时间 *</label>
            <input 
              type="datetime-local" 
              v-model="bookingForm.appointmentTime" 
              :min="minDateTime"
              required 
            />
          </div>
          
          <div class="form-group">
            <label>症状描述</label>
            <textarea 
              v-model="bookingForm.symptoms" 
              rows="4" 
              placeholder="请描述您宠物的症状，以便医生提前了解情况"
            ></textarea>
          </div>
          
          <div class="form-actions">
            <button type="submit" class="btn btn-primary" :disabled="isSubmitting">
              {{ isSubmitting ? '提交中...' : '提交预约' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- 我的医疗记录面板 -->
    <div v-show="activeTab === 'records'" class="panel">
      <div v-if="isLoadingRecords" class="loading">加载中...</div>
      <div v-else-if="medicalRecords.length === 0" class="empty-state">
        <p>暂无医疗记录</p>
      </div>
      <div v-else class="records-list">
        <div 
          v-for="record in medicalRecords" 
          :key="record.medicalId" 
          class="record-card"
        >
          <div class="record-header">
            <span class="pet-name">{{ record.petName }}</span>
            <span :class="['status-badge', getStatusClass(record.status)]">
              {{ record.status || '待就诊' }}
            </span>
          </div>
          <div class="record-body">
            <p><strong>门店：</strong>{{ record.storeName }}</p>
            <p><strong>医生：</strong>{{ record.empName }}</p>
            <p><strong>就诊时间：</strong>{{ formatDate(record.medicalTime) }}</p>
            <p><strong>费用：</strong>¥{{ record.medicalFee || '0.00' }}</p>
          </div>
          <div class="record-footer">
            <button class="btn btn-sm" @click="viewRecordDetail(record.medicalId)">
              查看详情
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 医疗记录详情弹窗（只读） -->
    <div v-if="showDetailModal" class="modal">
      <div class="modal-content">
        <h3>医疗记录详情</h3>
        <div v-if="selectedRecord" class="detail-content">
          <div class="detail-section">
            <h4>基本信息</h4>
            <p><strong>记录ID：</strong>{{ selectedRecord.medicalId }}</p>
            <p><strong>状态：</strong>
              <span :class="['status-badge', getStatusClass(selectedRecord.status)]">
                {{ selectedRecord.status || '待就诊' }}
              </span>
            </p>
          </div>
          
          <div class="detail-section">
            <h4>宠物信息</h4>
            <p><strong>宠物名称：</strong>{{ selectedRecord.petName }}</p>
            <p><strong>品种：</strong>{{ selectedRecord.breed || '未知' }}</p>
            <p><strong>性别：</strong>{{ formatGender(selectedRecord.gender) }}</p>
            <p v-if="selectedRecord.birthDate"><strong>出生日期：</strong>{{ formatDate(selectedRecord.birthDate, true) }}</p>
          </div>
          
          <div class="detail-section">
            <h4>就诊信息</h4>
            <p><strong>门店：</strong>{{ selectedRecord.storeName }}</p>
            <p v-if="selectedRecord.storeAddress"><strong>地址：</strong>{{ selectedRecord.storeAddress }}</p>
            <p><strong>医生：</strong>{{ selectedRecord.empName }}</p>
            <p v-if="selectedRecord.empPhone"><strong>医生电话：</strong>{{ selectedRecord.empPhone }}</p>
            <p><strong>就诊时间：</strong>{{ formatDate(selectedRecord.medicalTime) }}</p>
          </div>
          
          <div class="detail-section">
            <h4>诊疗信息</h4>
            <p><strong>诊断结果：</strong>{{ selectedRecord.diagnosis || '待诊断' }}</p>
            <p><strong>用药情况：</strong>{{ selectedRecord.medication || '无' }}</p>
            <p><strong>医疗费用：</strong>¥{{ selectedRecord.medicalFee || '0.00' }}</p>
            <p><strong>复诊建议：</strong>{{ selectedRecord.followUpAdvice || '无' }}</p>
          </div>
        </div>
        <div class="form-actions">
          <button class="btn" @click="closeDetailModal">关闭</button>
        </div>
      </div>
    </div>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { medicalRecordAPI, petAPI, storeAPI, employeeAPI } from '../api/api.js'

const router = useRouter()

// ==================== 用户角色判断 ====================
const isAdmin = ref(false)

// 获取用户角色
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

// 标签状态
const activeTab = ref('booking')

// ==================== 通用状态 ====================
const isLoading = ref(false)
const isCheckingPets = ref(true)
const isLoadingRecords = ref(false)
const isSubmitting = ref(false)

// ==================== 用户端数据 ====================
const hasPets = ref(false)
const pets = ref([])
const stores = ref([])
const doctors = ref([])
const medicalRecords = ref([])

// 弹窗状态
const showDetailModal = ref(false)
const selectedRecord = ref(null)

// 预约表单
const bookingForm = ref({
  petId: '',
  storeId: '',
  empId: '',
  appointmentTime: '',
  symptoms: ''
})

// ==================== 管理员端数据 ====================
const myRecords = ref([])
const allRecords = ref([])
const allPets = ref([])
const adminDoctors = ref([])

// 分页配置
const myPageNum = ref(1)
const myPageSize = ref(10)
const myTotal = ref(0)
const allPageNum = ref(1)
const allPageSize = ref(10)
const allTotal = ref(0)

// 计算总页数
const myTotalPages = computed(() => Math.ceil(myTotal.value / myPageSize.value) || 1)
const allTotalPages = computed(() => Math.ceil(allTotal.value / allPageSize.value) || 1)

// 管理员弹窗状态
const showFormModal = ref(false)
const showAdminDetailModal = ref(false)
const isEditMode = ref(false)
const formSource = ref('my')
const editingRecordId = ref(null)

// 管理员表单数据
const adminFormData = ref({
  petId: '',
  empId: '',
  storeId: '',
  medicalTime: '',
  diagnosis: '',
  medication: '',
  medicalFee: 0,
  followUpAdvice: ''
})

// 计算最小可选时间（当前时间）
const minDateTime = computed(() => {
  const now = new Date()
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
  return now.toISOString().slice(0, 16)
})

// 获取当前用户ID
const getUserId = () => {
  const storedUserInfo = localStorage.getItem('userInfo')
  if (!storedUserInfo) return null
  try {
    const userData = JSON.parse(storedUserInfo)
    return userData?.userId || null
  } catch (e) {
    console.error('解析用户信息失败:', e)
    return null
  }
}

// 获取当前员工ID（管理员）
const getCurrentEmpId = () => {
  try {
    const userInfoStr = localStorage.getItem('userInfo')
    if (!userInfoStr) return null
    const userInfo = JSON.parse(userInfoStr)
    return Number(userInfo.empId) || null
  } catch (error) {
    console.error('解析用户信息失败:', error)
    return null
  }
}

// 检查是否有有效的员工ID
const hasValidEmpId = computed(() => {
  const empId = getCurrentEmpId()
  return empId !== null && empId > 0
})

// 检查用户是否有宠物
const checkUserPets = async () => {
  try {
    isCheckingPets.value = true
    const userId = getUserId()
    if (!userId) {
      hasPets.value = false
      return
    }
    
    // 直接尝试加载宠物列表，这样更可靠
    await loadUserPets()
    
    // 如果loadUserPets没有成功加载，再尝试checkUserHasPets接口
    if (!pets.value || pets.value.length === 0) {
      try {
        const response = await medicalRecordAPI.checkUserHasPets(userId)
        if (response.code === 200) {
          hasPets.value = response.data === true
          if (hasPets.value) {
            await loadUserPets()
          }
        }
      } catch (e) {
        console.log('checkUserHasPets接口调用失败，使用宠物列表判断')
      }
    }
  } catch (error) {
    console.error('检查宠物失败:', error)
    hasPets.value = false
  } finally {
    isCheckingPets.value = false
  }
}

// 加载用户宠物列表
const loadUserPets = async () => {
  try {
    const userId = getUserId()
    if (!userId) return
    
    const response = await petAPI.getPetsByUserId(userId)
    console.log('用户宠物列表响应:', response)
    
    // 处理不同的响应格式
    if (response) {
      if (response.code === 200 && response.data) {
        pets.value = response.data.list || response.data
      } else if (response.list) {
        pets.value = response.list
      } else if (Array.isArray(response)) {
        pets.value = response
      } else if (response.data) {
        pets.value = response.data.list || response.data
      }
    }
    
    // 更新hasPets状态
    hasPets.value = pets.value && pets.value.length > 0
    console.log('加载的宠物列表:', pets.value, '是否有宠物:', hasPets.value)
  } catch (error) {
    console.error('加载宠物列表失败:', error)
    pets.value = []
    hasPets.value = false
  }
}

// 加载门店列表
const loadStores = async () => {
  try {
    const response = await storeAPI.getStores()
    console.log('门店列表响应:', response)
    // 处理分页返回格式（PageResultVO直接返回，不包装在ResponseVO中）
    if (response) {
      if (response.list) {
        // 分页格式直接返回 PageResultVO
        stores.value = response.list
      } else if (response.code === 200 && response.data) {
        // 标准ResponseVO包装格式
        stores.value = response.data.list || response.data
      } else if (Array.isArray(response)) {
        // 直接数组格式
        stores.value = response
      } else if (response.data) {
        stores.value = response.data.list || response.data
      }
    }
    console.log('加载的门店列表:', stores.value)
  } catch (error) {
    console.error('加载门店列表失败:', error)
    stores.value = []
  }
}

// 加载医生列表
const loadDoctors = async () => {
  if (!bookingForm.value.storeId) {
    doctors.value = []
    bookingForm.value.empId = ''
    return
  }
  
  try {
    console.log('开始加载医生列表，门店ID:', bookingForm.value.storeId)
    const response = await employeeAPI.getEmployees(bookingForm.value.storeId)
    console.log('员工列表响应:', JSON.stringify(response, null, 2))
    
    let employeeList = []
    // 处理不同的响应格式
    if (response) {
      console.log('完整响应:', JSON.stringify(response, null, 2))
      if (response.code === 200) {
        // ResponseVO包装格式
        console.log('ResponseVO包装格式，code:', response.code)
        
        // 直接从response.data获取数据，不管它是什么格式
        const data = response.data || {}
        console.log('ResponseVO data:', JSON.stringify(data, null, 2))
        
        // 优先检查是否有list属性（PageResultVO格式）
        if (data.list !== undefined) {
          // PageResultVO格式，包含list、pageNum、pageSize和total
          console.log('PageResultVO格式，list:', JSON.stringify(data.list, null, 2))
          employeeList = Array.isArray(data.list) ? data.list : []
        } else if (Array.isArray(data)) {
          // 直接数组格式
          console.log('直接数组格式')
          employeeList = data
        } else {
          // 其他格式，视为空列表
          console.log('其他格式，将视为空列表')
          employeeList = []
        }
      } else {
        console.log('响应code不是200:', response.code)
        employeeList = []
      }
    }
    console.log('最终提取的员工列表:', JSON.stringify(employeeList, null, 2))
    
    console.log('提取出的员工列表:', JSON.stringify(employeeList, null, 2))
    
    // 过滤出医生/兽医/美容师，优化过滤逻辑
    // 确保employeeList是数组，避免filter不是函数的错误
    const validEmployeeList = Array.isArray(employeeList) ? employeeList : []
    console.log('开始过滤员工列表，原始列表长度:', validEmployeeList.length)
    
    // 先打印完整的员工列表，便于调试
    console.log('完整员工列表:', JSON.stringify(validEmployeeList, null, 2))
    
    // 暂时禁用过滤，直接返回所有员工，测试是否能显示
    doctors.value = validEmployeeList
    console.log('过滤后的医生列表:', JSON.stringify(doctors.value, null, 2))
    console.log('过滤后医生列表长度:', doctors.value.length)
    
    // 注释掉原来的过滤逻辑，先直接返回所有员工
    /*
doctors.value = validEmployeeList.filter(emp => {
      console.log('检查员工:', JSON.stringify(emp, null, 2))
      console.log('员工position:', emp?.position, '| 员工姓名:', emp?.empName)
      // 更宽松的过滤条件，确保能匹配到医生和美容师
      const position = emp?.position || ''
      const name = emp?.empName || ''
      console.log('检查职位:', position, '是否包含目标职位')
      
      // 检查职位是否包含目标关键词
      const isMatch = ['医生', '兽医', '医师', '主治医师', '美容师', '美容'].some(title => {
        const match = position.includes(title)
        console.log('  - 检查', title, ':', match)
        return match
      })
      
      console.log('员工', name, '匹配结果:', isMatch)
      return isMatch
    })
    */
    console.log('过滤后的医生列表:', JSON.stringify(doctors.value, null, 2))
  } catch (error) {
    console.error('加载医生列表失败:', error)
    doctors.value = []
  }
  
  // 重置医生选择
  bookingForm.value.empId = ''
}

// 加载用户医疗记录
const loadMedicalRecords = async () => {
  try {
    isLoadingRecords.value = true
    const userId = getUserId()
    if (!userId) return
    
    const response = await medicalRecordAPI.getUserMedicalRecords(userId)
    if (response.code === 200 && response.data) {
      medicalRecords.value = response.data
    }
  } catch (error) {
    console.error('加载医疗记录失败:', error)
  } finally {
    isLoadingRecords.value = false
  }
}

// 跳转到宠物档案页面
const goToPetProfile = () => {
  router.push('/pet-profile')
}

// 提交预约
const handleBooking = async () => {
  try {
    isSubmitting.value = true
    const userId = getUserId()
    if (!userId) {
      alert('请先登录')
      router.push('/login')
      return
    }
    
    const appointmentData = {
      userId: userId,
      petId: parseInt(bookingForm.value.petId),
      storeId: parseInt(bookingForm.value.storeId),
      empId: parseInt(bookingForm.value.empId),
      appointmentTime: new Date(bookingForm.value.appointmentTime).toISOString(),
      symptoms: bookingForm.value.symptoms
    }
    
    const response = await medicalRecordAPI.createMedicalAppointment(appointmentData)
    if (response.code === 200) {
      alert('预约成功！')
      // 重置表单
      bookingForm.value = {
        petId: '',
        storeId: '',
        empId: '',
        appointmentTime: '',
        symptoms: ''
      }
      doctors.value = []
      // 刷新记录列表并切换到记录标签
      await loadMedicalRecords()
      activeTab.value = 'records'
    } else {
      alert(response.message || '预约失败')
    }
  } catch (error) {
    console.error('预约失败:', error)
    alert(error.message || '预约失败，请重试')
  } finally {
    isSubmitting.value = false
  }
}

// 查看记录详情
const viewRecordDetail = async (medicalId) => {
  try {
    const response = await medicalRecordAPI.getUserMedicalRecordDetail(medicalId)
    if (response.code === 200 && response.data) {
      selectedRecord.value = response.data
      showDetailModal.value = true
    }
  } catch (error) {
    console.error('获取详情失败:', error)
    alert(error.message || '获取详情失败')
  }
}

// 关闭详情弹窗
const closeDetailModal = () => {
  showDetailModal.value = false
  selectedRecord.value = null
}

// 工具函数
const formatDate = (dateStr, dateOnly = false) => {
  if (!dateStr) return '未设置'
  const date = new Date(dateStr)
  if (dateOnly) {
    return date.toLocaleDateString('zh-CN')
  }
  return date.toLocaleString('zh-CN')
}

const formatGender = (gender) => {
  const map = { 'M': '公', 'F': '母', 'U': '未知' }
  return map[gender] || '未知'
}

const getStatusClass = (status) => {
  const map = {
    '待服务': 'status-pending',
    '待就诊': 'status-pending',
    '已完成': 'status-completed',
    '已取消': 'status-cancelled'
  }
  return map[status] || 'status-pending'
}

// ==================== 管理员功能 ====================

// 加载我的接诊记录
const loadMyRecords = async (page = 1) => {
  try {
    isLoading.value = true
    myPageNum.value = page
    const empId = getCurrentEmpId()
    console.log('加载我的接诊记录, empId:', empId)
    
    // 如果没有有效的empId，跳过加载
    if (!empId) {
      console.log('没有有效的empId，跳过加载我的接诊记录')
      myRecords.value = []
      myTotal.value = 0
      isLoading.value = false
      return
    }
    
    const response = await medicalRecordAPI.getMyMedicalRecords(empId, page, myPageSize.value)
    console.log('我的接诊记录响应:', response)

    if (response?.code === 200 && response.data) {
      myRecords.value = response.data.list || []
      myTotal.value = response.data.total || 0
    }
  } catch (error) {
    console.error('加载我的接诊记录失败:', error)
  } finally {
    isLoading.value = false
  }
}

// 加载全部医疗记录
const loadAllRecords = async (page = 1) => {
  try {
    isLoading.value = true
    allPageNum.value = page
    const response = await medicalRecordAPI.getAllMedicalRecords(page, allPageSize.value)
    console.log('全部医疗记录响应:', response)

    if (response?.code === 200 && response.data) {
      allRecords.value = response.data.list || []
      allTotal.value = response.data.total || 0
    }
  } catch (error) {
    console.error('加载全部医疗记录失败:', error)
  } finally {
    isLoading.value = false
  }
}

// 加载所有宠物列表（管理员用）
const loadAllPets = async () => {
  try {
    const response = await petAPI.getAllPets()
    if (response?.code === 200 && response.data) {
      allPets.value = response.data
    }
  } catch (error) {
    console.error('加载宠物列表失败:', error)
  }
}

// 加载医生列表（管理员表单用）
const loadDoctorsForAdmin = async () => {
  if (!adminFormData.value.storeId) {
    adminDoctors.value = []
    return
  }

  try {
    const response = await employeeAPI.getEmployees(adminFormData.value.storeId)
    console.log('管理员医生列表响应:', JSON.stringify(response, null, 2))
    
    let employeeList = []
    // 处理不同的响应格式
    if (response) {
      console.log('管理员完整响应:', JSON.stringify(response, null, 2))
      if (response.code === 200) {
        // ResponseVO包装格式
        console.log('管理员ResponseVO包装格式，code:', response.code)
        
        // 直接从response.data获取数据，不管它是什么格式
        const data = response.data || {}
        console.log('管理员ResponseVO data:', JSON.stringify(data, null, 2))
        
        // 优先检查是否有list属性（PageResultVO格式）
        if (data.list !== undefined) {
          // PageResultVO格式，包含list、pageNum、pageSize和total
          console.log('管理员PageResultVO格式，list:', JSON.stringify(data.list, null, 2))
          employeeList = Array.isArray(data.list) ? data.list : []
        } else if (Array.isArray(data)) {
          // 直接数组格式
          console.log('管理员直接数组格式')
          employeeList = data
        } else {
          // 其他格式，视为空列表
          console.log('管理员其他格式，将视为空列表')
          employeeList = []
        }
      } else {
        console.log('管理员响应code不是200:', response.code)
        employeeList = []
      }
    }
    
    console.log('管理员提取出的员工列表:', JSON.stringify(employeeList, null, 2))
    
    // 过滤出医生/兽医/美容师，使用更宽松的过滤条件
    // 确保employeeList是数组，避免filter不是函数的错误
    const validEmployeeList = Array.isArray(employeeList) ? employeeList : []
    adminDoctors.value = validEmployeeList.filter(emp => {
      const position = emp?.position || ''
      return ['医生', '兽医', '医师', '主治医师', '美容师', '美容'].some(title => 
        position.includes(title)
      )
    })
    console.log('管理员过滤后的医生列表:', JSON.stringify(adminDoctors.value, null, 2))
  } catch (error) {
    console.error('加载医生列表失败:', error)
    adminDoctors.value = []
  }
}

// 打开添加表单
const openAddForm = (source) => {
  isEditMode.value = false
  formSource.value = source
  editingRecordId.value = null

  adminFormData.value = {
    petId: '',
    empId: source === 'my' ? getCurrentEmpId() : '',
    storeId: '',
    medicalTime: '',
    diagnosis: '',
    medication: '',
    medicalFee: 0,
    followUpAdvice: ''
  }

  showFormModal.value = true
}

// 打开编辑表单
const openEditForm = async (record) => {
  if (!record) return

  isEditMode.value = true
  editingRecordId.value = record.medicalId
  formSource.value = activeTab.value

  adminFormData.value = {
    petId: record.petId || '',
    empId: record.empId || '',
    storeId: record.storeId || '',
    medicalTime: formatDateForInput(record.medicalTime),
    diagnosis: record.diagnosis || '',
    medication: record.medication || '',
    medicalFee: Number(record.medicalFee) || 0,
    followUpAdvice: record.followUpAdvice || ''
  }

  await loadDoctorsForAdmin()
  showFormModal.value = true
}

// 关闭表单弹窗
const closeFormModal = () => {
  showFormModal.value = false
  adminFormData.value = {
    petId: '',
    empId: '',
    storeId: '',
    medicalTime: '',
    diagnosis: '',
    medication: '',
    medicalFee: 0,
    followUpAdvice: ''
  }
}

// 管理员提交表单
const handleAdminSubmit = async () => {
  if (!adminFormData.value.petId || !adminFormData.value.storeId || !adminFormData.value.diagnosis) {
    alert('请填写必填项！')
    return
  }

  try {
    isSubmitting.value = true

    const submitData = {
      ...adminFormData.value,
      medicalTime: adminFormData.value.medicalTime
        ? new Date(adminFormData.value.medicalTime).toISOString()
        : new Date().toISOString()
    }

    if (isEditMode.value && editingRecordId.value) {
      await medicalRecordAPI.updateMedicalRecord(editingRecordId.value, submitData)
      alert('修改成功！')
    } else {
      await medicalRecordAPI.createMedicalRecord(submitData)
      alert('添加成功！')
    }

    closeFormModal()

    if (activeTab.value === 'my') {
      await loadMyRecords(myPageNum.value)
    } else {
      await loadAllRecords(allPageNum.value)
    }
  } catch (error) {
    console.error('提交失败:', error)
    alert(`提交失败：${error.message || '服务器异常，请重试'}`)
  } finally {
    isSubmitting.value = false
  }
}

// 查看详情（管理员）
const viewDetail = async (medicalId) => {
  if (!medicalId) return

  try {
    const response = await medicalRecordAPI.getAdminMedicalRecordDetail(medicalId)
    if (response?.code === 200 && response.data) {
      selectedRecord.value = response.data
      showAdminDetailModal.value = true
    }
  } catch (error) {
    console.error('获取详情失败:', error)
    alert(`获取详情失败：${error.message || '网络异常，请重试'}`)
  }
}

// 关闭管理员详情弹窗
const closeAdminDetailModal = () => {
  showAdminDetailModal.value = false
  selectedRecord.value = null
}

// 确认删除
const confirmDelete = async (medicalId) => {
  if (!medicalId || !confirm('确定要删除该医疗记录吗？')) return

  try {
    await medicalRecordAPI.deleteMedicalRecord(medicalId)
    alert('删除成功！')

    if (activeTab.value === 'my') {
      await loadMyRecords(myPageNum.value)
    } else {
      await loadAllRecords(allPageNum.value)
    }
  } catch (error) {
    console.error('删除失败:', error)
    alert(`删除失败：${error.message || '服务器异常，请重试'}`)
  }
}

// 格式化日期适配input
const formatDateForInput = (dateStr) => {
  if (!dateStr) return ''
  try {
    const date = new Date(dateStr)
    if (isNaN(date.getTime())) return ''
    return date.toISOString().slice(0, 16)
  } catch (error) {
    return ''
  }
}

// 文本截断
const truncateText = (text, maxLen) => {
  if (!text) return ''
  return text.length > maxLen ? `${text.slice(0, maxLen)}...` : text
}

// 初始化
onMounted(async () => {
  checkUserRole()
  
  if (isAdmin.value) {
    // 管理员初始化
    activeTab.value = 'my'
    await Promise.all([
      loadMyRecords(),
      loadAllRecords(),
      loadStores(),
      loadAllPets()
    ])
  } else {
    // 用户初始化
    activeTab.value = 'booking'
    await Promise.all([
      checkUserPets(),
      loadStores(),
      loadMedicalRecords()
    ])
  }
})
</script>


<style scoped>
.medical-container {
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

.hint-text {
  color: #f57c00;
  font-size: 0.85rem;
  margin-top: 0.5rem;
}

/* 按钮样式 */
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

.btn-sm {
  padding: 0.5rem 1rem;
  font-size: 0.9rem;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 1.5rem;
}

/* 加载和空状态 */
.loading, .empty-state {
  text-align: center;
  padding: 2rem;
  color: #666;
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

/* 弹窗样式 */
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

/* 详情样式 */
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

/* ==================== 管理员表格样式 ==================== */
.action-bar {
  margin-bottom: 1rem;
  display: flex;
  justify-content: flex-end;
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

.diagnosis-cell {
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.action-cell {
  white-space: nowrap;
}

.action-cell .btn {
  margin-right: 0.25rem;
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

/* 分页样式 */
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

/* 详情弹窗样式 */
.detail-modal {
  max-width: 700px;
}

/* 响应式 */
@media (max-width: 768px) {
  .medical-container {
    padding: 1rem;
  }
  
  .tab-btn {
    padding: 0.5rem 1rem;
    font-size: 0.9rem;
  }
  
  .records-list {
    grid-template-columns: 1fr;
  }
  
  .action-bar {
    justify-content: center;
  }
  
  .form-actions {
    flex-direction: column;
  }
  
  .form-actions .btn {
    width: 100%;
    margin-bottom: 0.5rem;
  }
}
</style>
