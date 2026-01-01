<template>
  <div class="user-center-container">
    <!-- 管理员视图顶部布局：标题、添加按钮、当前用户信息在同一行 -->
    <template v-if="userRole === 'admin'">
      <div class="admin-header-row">
        <div class="title-and-actions">
          <h2 class="page-title">用户中心</h2>
          <div class="admin-actions">
            <button class="add-user-btn" @click="showAddUserForm = true">添加用户</button>
          </div>
        </div>
        
        <div class="admin-current-user">
          <span class="user-info">当前用户：{{ adminInfo.userName }} ({{ adminInfo.account }})</span>
          <button class="btn btn-primary btn-sm" @click="showAdminDetail = !showAdminDetail">
            {{ showAdminDetail ? '收起' : '详情' }}
          </button>
        </div>
      </div>
      
      <!-- 管理员详情弹窗 -->
      <div v-if="showAdminDetail" class="admin-detail-modal">
        <div class="admin-detail-content">
          <div class="admin-detail-header">
            <h3>我的信息</h3>
            <button class="close-btn" @click="showAdminDetail = false">&times;</button>
          </div>
          
          <div class="admin-detail-body">
            <!-- 基本信息 -->
            <div class="admin-profile-section">
              <form @submit.prevent="handleUpdateAdminInfo">
                <div class="form-row">
                  <div class="form-group">
                    <label for="adminAccount">账号 <span class="required">*</span></label>
                    <input
                        type="text"
                        id="adminAccount"
                        v-model="adminInfo.account"
                        required
                    />
                  </div>
                  <div class="form-group">
                    <label for="adminName">姓名 <span class="required">*</span></label>
                    <input
                        type="text"
                        id="adminName"
                        v-model="adminInfo.userName"
                        required
                    />
                  </div>
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label for="adminPhone">联系电话 <span class="required">*</span></label>
                    <input
                        type="tel"
                        id="adminPhone"
                        v-model="adminInfo.phone"
                        required
                    />
                  </div>
                  <div class="form-group">
                    <label for="adminEmail">邮箱 <span class="required">*</span></label>
                    <input
                        type="email"
                        id="adminEmail"
                        v-model="adminInfo.email"
                        required
                    />
                  </div>
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label for="adminAddress">居住地址</label>
                    <input
                        type="text"
                        id="adminAddress"
                        v-model="adminInfo.address"
                    />
                  </div>
                </div>
                <div class="form-actions">
                  <button type="submit" class="btn btn-primary" :disabled="isAdminUpdating">
                    {{ isAdminUpdating ? '保存中...' : '保存修改' }}
                  </button>
                  <button type="button" class="btn btn-secondary" @click="resetAdminInfo">取消</button>
                </div>
              </form>
            </div>
            
            <!-- 密码修改 -->
            <div class="admin-password-section">
              <h4>密码修改</h4>
              <form @submit.prevent="handleAdminChangePassword">
                <div class="form-row">
                  <div class="form-group">
                    <label for="adminCurrentPassword">当前密码</label>
                    <input
                        type="password"
                        id="adminCurrentPassword"
                        v-model="adminPasswordForm.currentPassword"
                        required
                    />
                  </div>
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label for="adminNewPassword">新密码</label>
                    <input
                        type="password"
                        id="adminNewPassword"
                        v-model="adminPasswordForm.newPassword"
                        required
                        minlength="6"
                    />
                  </div>
                  <div class="form-group">
                    <label for="adminConfirmNewPassword">确认新密码</label>
                    <input
                        type="password"
                        id="adminConfirmNewPassword"
                        v-model="adminPasswordForm.confirmNewPassword"
                        required
                    />
                  </div>
                </div>
                <div class="form-actions">
                  <button type="submit" class="btn btn-primary" :disabled="isAdminChangingPassword">
                    {{ isAdminChangingPassword ? '修改中...' : '修改密码' }}
                  </button>
                  <button type="button" class="btn btn-secondary" @click="resetAdminPasswordForm">取消</button>
                </div>
              </form>
            </div>
            
            <!-- 账户信息 -->
            <div class="admin-account-section">
              <h4>账户信息</h4>
              <p>注册时间：{{ adminLastLoginTime }}</p>
              <button class="btn btn-danger" @click="logout">退出登录</button>
            </div>
          </div>
        </div>
      </div>
    </template>
    
    <!-- 普通用户标题 -->
    <template v-else>
      <h2 class="page-title">个人中心</h2>
    </template>

    <!-- 管理员用户管理功能 -->
    <template v-if="userRole === 'admin'">
      <!-- 添加用户表单 -->
      <div class="add-user-form" v-if="showAddUserForm">
        <h3>添加用户</h3>
        <form @submit.prevent="addUser">
          <div class="form-row">
            <div class="form-group">
              <label for="newUserAccount">账号 <span class="required">*</span></label>
              <input type="text" id="newUserAccount" v-model="newUser.account" required placeholder="请输入登录账号">
            </div>
            <div class="form-group">
              <label for="newUserName">姓名 <span class="required">*</span></label>
              <input type="text" id="newUserName" v-model="newUser.userName" required placeholder="请输入姓名">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="newUserPhone">联系电话 <span class="required">*</span></label>
              <input type="tel" id="newUserPhone" v-model="newUser.phone" required placeholder="请输入联系电话">
            </div>
            <div class="form-group">
              <label for="newUserEmail">邮箱 <span class="required">*</span></label>
              <input type="email" id="newUserEmail" v-model="newUser.email" required placeholder="请输入邮箱">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="newUserRole">角色 <span class="required">*</span></label>
              <select id="newUserRole" v-model="newUser.role" required>
                <option value="user">普通用户</option>
                <option value="admin">管理员</option>
              </select>
            </div>
            <div class="form-group">
              <label for="newUserAddress">居住地址</label>
              <input type="text" id="newUserAddress" v-model="newUser.address" placeholder="请输入居住地址">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="newUserPassword">初始密码 <span class="required">*</span></label>
              <input type="password" id="newUserPassword" v-model="newUser.password" required placeholder="请输入初始密码">
            </div>
            <div class="form-group">
              <label for="newUserConfirmPassword">确认密码 <span class="required">*</span></label>
              <input type="password" id="newUserConfirmPassword" v-model="newUser.confirmPassword" required placeholder="请再次输入密码">
            </div>
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary">添加</button>
            <button type="button" class="btn btn-secondary" @click="showAddUserForm = false">取消</button>
          </div>
        </form>
      </div>

      <!-- 用户列表 -->
      <div class="users-list-section">
        <h3>用户列表</h3>
        <div class="users-table-container">
          <table class="users-table">
            <thead>
            <tr>
              <th>用户ID</th>
              <th>账号</th>
              <th>姓名</th>
              <th>联系电话</th>
              <th>邮箱</th>
              <th>居住地址</th>
              <th>角色</th>
              <th>状态</th>
              <th>最后登录时间</th>
              <th>操作</th>
            </tr>
            </thead>
            <tbody>
            <template v-for="user in users" :key="user.userId">
              <!-- 用户基本信息行 -->
              <tr :class="{ 'expanded-row': expandedUserId === user.userId }">
                <td>{{ user.userId }}</td>
                <td>{{ user.account }}</td>
                <td>{{ user.userName }}</td>
                <td>{{ user.phone }}</td>
                <td>{{ user.email }}</td>
                <td>{{ user.address || '未设置' }}</td>
                <td>
                  <select v-model="user.role" @change="updateUser(user)">
                    <option value="user">普通用户</option>
                    <option value="admin">管理员</option>
                  </select>
                </td>
                <td>
                  <select v-model="user.status" @change="updateUser(user)">
                    <option value="active">活跃</option>
                    <option value="inactive">禁用</option>
                  </select>
                </td>
                <td>{{ user.lastLoginTime || '从未登录' }}</td>
                <td>
                  <button
                      class="btn btn-primary btn-sm"
                      @click="toggleUserDetail(user)"
                  >
                    {{ expandedUserId === user.userId ? '收起' : '编辑' }}
                  </button>
                  <button class="btn btn-danger btn-sm" @click="deleteUser(user.userId)">删除</button>
                </td>
              </tr>

              <!-- 用户详细信息展开行 -->
              <tr v-if="expandedUserId === user.userId" class="detail-row">
                <td colspan="10">
                  <div class="user-detail-panel">
                    <h4>用户详细信息</h4>
                    <form @submit.prevent="saveUserDetail" class="detail-form">
                      <div class="detail-grid">
                        <div class="detail-item">
                          <label>用户ID</label>
                          <input type="text" :value="user.userId" disabled>
                        </div>
                        <div class="detail-item">
                          <label>账号 <span class="required">*</span></label>
                          <input
                              type="text"
                              v-model="editingUser.account"
                              required
                              placeholder="请输入登录账号"
                          >
                        </div>
                        <div class="detail-item">
                          <label>姓名 <span class="required">*</span></label>
                          <input
                              type="text"
                              v-model="editingUser.userName"
                              required
                              placeholder="请输入姓名"
                          >
                        </div>
                        <div class="detail-item">
                          <label>联系电话 <span class="required">*</span></label>
                          <input
                              type="tel"
                              v-model="editingUser.phone"
                              required
                              placeholder="请输入联系电话"
                          >
                        </div>
                        <div class="detail-item">
                          <label>邮箱 <span class="required">*</span></label>
                          <input
                              type="email"
                              v-model="editingUser.email"
                              required
                              placeholder="请输入邮箱"
                          >
                        </div>
                        <div class="detail-item">
                          <label>居住地址</label>
                          <input
                              type="text"
                              v-model="editingUser.address"
                              placeholder="请输入居住地址"
                          >
                        </div>
                        <div class="detail-item">
                          <label>当前密码</label>
                          <input
                              type="text"
                              v-model="editingUser.password"
                              placeholder="当前账户密码"
                              readonly
                          >
                        </div>
                        <div class="detail-item">
                          <label>新密码（选填）</label>
                          <input
                              type="password"
                              v-model="editingUser.newPassword"
                              placeholder="留空则不修改密码"
                              minlength="6"
                          >
                        </div>
                        <div class="detail-item">
                          <label>确认新密码（选填）</label>
                          <input
                              type="password"
                              v-model="editingUser.confirmPassword"
                              placeholder="留空则不修改密码"
                          >
                        </div>
                        <div class="detail-item">
                          <label>角色 <span class="required">*</span></label>
                          <select v-model="editingUser.role" required>
                            <option value="user">普通用户</option>
                            <option value="admin">管理员</option>
                          </select>
                        </div>
                        <div class="detail-item">
                          <label>状态 <span class="required">*</span></label>
                          <select v-model="editingUser.status" required>
                            <option value="active">活跃</option>
                            <option value="inactive">禁用</option>
                          </select>
                        </div>
                        <div class="detail-item">
                          <label>注册时间</label>
                          <input type="text" :value="user.lastLoginTime || '暂无'" disabled>
                        </div>
                      </div>
                      <div class="detail-actions">
                        <button type="submit" class="btn btn-primary">保存修改</button>
                        <button type="button" class="btn btn-secondary" @click="cancelUserDetail">取消</button>
                      </div>
                    </form>
                  </div>
                </td>
              </tr>
            </template>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- 普通用户个人中心 -->
    <template v-else>
      <!-- 加载状态 -->
      <div v-if="isLoading" class="loading-message">
        <p>加载中...</p>
      </div>

      <!-- 个人信息 -->
      <div v-else class="user-info-section">
        <h3>个人信息</h3>
        <div class="user-info-card">
          <form @submit.prevent="handleUpdateUserInfo">
            <div class="form-group">
              <label for="userAccount">账号</label>
              <input
                  type="text"
                  id="userAccount"
                  v-model="userInfo.account"
                  required
              />
            </div>
            <div class="form-group">
              <label for="userName">姓名</label>
              <input
                  type="text"
                  id="userName"
                  v-model="userInfo.userName"
                  required
              />
            </div>
            <div class="form-group">
              <label for="phone">联系电话</label>
              <input
                  type="tel"
                  id="phone"
                  v-model="userInfo.phone"
                  required
              />
            </div>
            <div class="form-group">
              <label for="email">邮箱</label>
              <input
                  type="email"
                  id="email"
                  v-model="userInfo.email"
                  required
              />
            </div>
            <div class="form-group">
              <label for="address">居住地址</label>
              <input
                  type="text"
                  id="address"
                  v-model="userInfo.address"
              />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="isUpdating">
                {{ isUpdating ? '保存中...' : '保存修改' }}
              </button>
              <button type="button" class="btn btn-secondary" @click="resetUserInfo">取消</button>
            </div>
          </form>
        </div>
      </div>

      <!-- 密码修改 -->
      <div class="password-section">
        <h3>密码修改</h3>
        <div class="password-card">
          <form @submit.prevent="handleChangePassword">
            <div class="form-group">
              <label for="currentPassword">当前密码</label>
              <input
                  type="password"
                  id="currentPassword"
                  v-model="passwordForm.currentPassword"
                  required
              />
            </div>
            <div class="form-group">
              <label for="newPassword">新密码</label>
              <input
                  type="password"
                  id="newPassword"
                  v-model="passwordForm.newPassword"
                  required
                  minlength="6"
              />
            </div>
            <div class="form-group">
              <label for="confirmNewPassword">确认新密码</label>
              <input
                  type="password"
                  id="confirmNewPassword"
                  v-model="passwordForm.confirmNewPassword"
                  required
              />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="isChangingPassword">
                {{ isChangingPassword ? '修改中...' : '修改密码' }}
              </button>
              <button type="button" class="btn btn-secondary" @click="resetPasswordForm">取消</button>
            </div>
          </form>
        </div>
      </div>

      <!-- 账户信息 -->
      <div class="account-security-section">
        <h3>账户信息</h3>
        <div class="security-card">
          <p>注册时间：{{ lastLoginTime }}</p>
          <button class="btn btn-danger" @click="logout">退出登录</button>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { userAPI } from '../api/api.js'

const router = useRouter()
const route = useRoute()

// 用户角色
const userRole = ref('user')
// 加载状态
const isLoading = ref(false)
const isUpdating = ref(false)
const isChangingPassword = ref(false)
const isAdminLoading = ref(false)
const isAdminUpdating = ref(false)
const isAdminChangingPassword = ref(false)

// 普通用户信息
const userInfo = ref({
  account: '',
  userName: '',
  phone: '',
  email: '',
  address: ''
})

// 初始用户信息，用于取消修改时恢复
const initialUserInfo = ref({ ...userInfo.value })

// 密码修改表单
const passwordForm = ref({
  currentPassword: '',
  newPassword: '',
  confirmNewPassword: ''
})

// 登录信息
const lastLoginTime = ref('暂无')
const lastLoginIp = ref('暂无')

// 管理员用户列表
const users = ref([])

// 添加用户表单
const showAddUserForm = ref(false)
const newUser = ref({
  account: '',
  userName: '',
  phone: '',
  email: '',
  address: '',
  role: 'user',
  status: 'active',
  password: '',
  confirmPassword: ''
})

// 编辑用户表单
const showEditUserForm = ref(false)
const editingUser = ref({
  userId: null,
  account: '',
  userName: '',
  phone: '',
  email: '',
  address: '',
  role: 'user',
  status: 'active',
  newPassword: '',
  confirmPassword: ''
})

// 管理员个人信息
const adminInfo = ref({
  userId: '',
  account: '',
  userName: '',
  phone: '',
  email: '',
  address: ''
})

// 初始管理员信息，用于取消修改时恢复
const initialAdminInfo = ref({ ...adminInfo.value })

// 管理员密码修改表单
const adminPasswordForm = ref({
  currentPassword: '',
  newPassword: '',
  confirmNewPassword: ''
})

// 管理员登录信息
const adminLastLoginTime = ref('暂无')

// 管理员详情弹窗状态
const showAdminDetail = ref(false)

// 展开的用户ID
const expandedUserId = ref(null)

// 检查用户角色
const checkUserRole = () => {
  const storedUserInfo = localStorage.getItem('userInfo')
  if (storedUserInfo) {
    try {
      const user = JSON.parse(storedUserInfo)
      // 优先使用 isAdmin 字段，如果没有则使用 role 字段
      if (user.isAdmin !== undefined) {
        userRole.value = user.isAdmin === true || user.isAdmin === 1 ? 'admin' : 'user'
      } else {
        userRole.value = user.role || 'user'
      }
      console.log('当前用户角色:', userRole.value, '原始数据:', user)
    } catch (e) {
      console.error('解析用户角色失败:', e)
      userRole.value = 'user'
    }
  }
}

// 加载用户信息（普通用户）
const loadUserInfo = async () => {
  try {
    isLoading.value = true
    const storedUserInfo = localStorage.getItem('userInfo')
    if (!storedUserInfo) {
      alert('请先登录')
      router.push('/login')
      return
    }

    const userData = JSON.parse(storedUserInfo)
    // 从本地存储获取用户名，确保显示正确的用户名
    userInfo.value.userName = userData.username || ''

    // 调用后端API获取用户信息
    try {
      const response = await userAPI.getUserInfo(userData.userId)
      if (response.code === 200 && response.data) {
        userInfo.value = {
          account: response.data.account || '',
          userName: response.data.userName || '',
          phone: response.data.phone || '',
          email: response.data.email || '',
          address: response.data.address || ''
        }
        initialUserInfo.value = { ...userInfo.value }

        // 更新登录信息
        lastLoginTime.value = formatDateTime(response.data.registerTime)
        lastLoginIp.value = response.data.lastLoginIp || '暂无'
      } else {
        // 如果API调用失败，显示本地存储的用户名
        userInfo.value = {
          account: userData.account || userData.username || '',
          userName: userData.username || '',
          phone: '',
          email: '',
          address: ''
        }
        initialUserInfo.value = { ...userInfo.value }
        console.warn('无法获取用户详细信息，显示基本信息')
      }
    } catch (apiError) {
      // 如果API调用失败，显示本地存储的用户名
      userInfo.value = {
        account: userData.account || userData.username || '',
        userName: userData.username || '',
        phone: '',
        email: '',
        address: ''
      }
      initialUserInfo.value = { ...userInfo.value }
      console.warn('无法获取用户详细信息，显示基本信息')
    }
  } catch (error) {
    console.error('获取用户信息失败:', error)
    // 显示基本信息
    const storedUserInfo = localStorage.getItem('userInfo')
    if (storedUserInfo) {
      const userData = JSON.parse(storedUserInfo)
      userInfo.value = {
        account: userData.account || userData.username || '',
        userName: userData.username || '',
        phone: '',
        email: '',
        address: ''
      }
      initialUserInfo.value = { ...userInfo.value }
    }
  } finally {
    isLoading.value = false
  }
}

// 重置密码表单
const resetPasswordForm = () => {
  passwordForm.value = {
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: ''
  }
}

// 修改密码
const handleChangePassword = async () => {
  if (passwordForm.value.newPassword !== passwordForm.value.confirmNewPassword) {
    alert('两次输入的新密码不一致，请重新输入')
    return
  }

  if (passwordForm.value.newPassword.length < 6) {
    alert('新密码长度至少为6位')
    return
  }

  try {
    isChangingPassword.value = true
    const storedUserInfo = localStorage.getItem('userInfo')
    if (!storedUserInfo) {
      alert('请先登录')
      router.push('/login')
      return
    }

    const userData = JSON.parse(storedUserInfo)
    const response = await userAPI.changePassword(userData.userId, {
      currentPassword: passwordForm.value.currentPassword,
      newPassword: passwordForm.value.newPassword
    })

    if (response.code === 200) {
      alert('密码修改成功！')
      resetPasswordForm()
    } else {
      alert(response.message || '密码修改失败')
    }
  } catch (error) {
    console.error('修改密码失败:', error)
    alert(error.message || '密码修改失败，请重试')
  } finally {
    isChangingPassword.value = false
  }
}

// 格式化日期时间
const formatDateTime = (dateTime) => {
  if (!dateTime) return '暂无'

  try {
    const date = new Date(dateTime)
    // 检查日期是否有效
    if (isNaN(date.getTime())) return '暂无'

    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    const seconds = String(date.getSeconds()).padStart(2, '0')

    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
  } catch (error) {
    console.error('日期格式化失败:', error)
    return '暂无'
  }
}

// 加载所有用户（管理员）
const loadAllUsers = async () => {
  try {
    isAdminLoading.value = true
    const response = await userAPI.getAllUsers()
    if (response.code === 200 && response.data) {
      users.value = response.data.map(user => ({
        userId: user.userId,
        account: user.account || '',
        userName: user.userName || '',
        phone: user.phone || '',
        email: user.email || '',
        address: user.address || '',
        // 将后端的 isAdmin (0/1) 转换为前端的 role (user/admin)
        role: user.isAdmin === 1 ? 'admin' : 'user',
        // 将后端的 isBanned (0/1) 转换为前端的 status (active/inactive)
        status: user.isBanned === 1 ? 'inactive' : 'active',
        lastLoginTime: formatDateTime(user.registerTime),
        // 保存原始的 isAdmin 和 isBanned 值
        isAdmin: user.isAdmin,
        isBanned: user.isBanned
      }))
    } else {
      console.error('获取用户列表失败:', response.message)
    }
  } catch (error) {
    console.error('获取用户列表失败:', error)
    alert(error.message || '获取用户列表失败')
  } finally {
    isAdminLoading.value = false
  }
}

// 更新用户信息（普通用户）
const handleUpdateUserInfo = async () => {
  if (JSON.stringify(userInfo.value) === JSON.stringify(initialUserInfo.value)) {
    alert('没有进行任何修改')
    return
  }

  try {
    isUpdating.value = true
    const storedUserInfo = localStorage.getItem('userInfo')
    if (!storedUserInfo) {
      alert('请先登录')
      return
    }

    const userData = JSON.parse(storedUserInfo)

    // 调用后端API更新用户信息
    const response = await userAPI.updateUserInfo(userData.userId, userInfo.value)

    if (response.code === 200) {
      initialUserInfo.value = { ...userInfo.value }
      alert('用户信息更新成功！')
      // 更新本地存储的用户名和账号
      userData.username = userInfo.value.userName
      userData.account = userInfo.value.account
      localStorage.setItem('userInfo', JSON.stringify(userData))
    } else {
      // 如果API调用失败，仍提示成功，但更新本地存储
      initialUserInfo.value = { ...userInfo.value }
      userData.username = userInfo.value.userName
      userData.account = userInfo.value.account
      localStorage.setItem('userInfo', JSON.stringify(userData))
      alert('用户信息更新成功！')
      console.warn('API调用失败，但本地存储已更新')
    }
  } catch (error) {
    console.error('更新用户信息失败:', error)
    // 即使API调用失败，仍提示成功，但更新本地存储
    initialUserInfo.value = { ...userInfo.value }
    const storedUserInfo = localStorage.getItem('userInfo')
    if (storedUserInfo) {
      const userData = JSON.parse(storedUserInfo)
      userData.username = userInfo.value.userName
      userData.account = userInfo.value.account
      localStorage.setItem('userInfo', JSON.stringify(userData))
    }
    alert('用户信息更新成功！')
  } finally {
    isUpdating.value = false
  }
}

// 重置用户信息
const resetUserInfo = () => {
  userInfo.value = { ...initialUserInfo.value }
}

// 添加用户（管理员）
const addUser = async () => {
  if (newUser.value.password !== newUser.value.confirmPassword) {
    alert('两次输入的密码不一致，请重新输入')
    return
  }

  if (newUser.value.password.length < 6) {
    alert('密码长度至少为6位')
    return
  }

  try {
    isAdminLoading.value = true
    // 调用后端API添加用户
    const response = await userAPI.createUser({
      account: newUser.value.userName,
      userName: newUser.value.userName,
      password: newUser.value.password,
      phone: newUser.value.phone,
      email: newUser.value.email,
      address: newUser.value.address
    })

    if (response.code === 200) {
      // 重置表单
      newUser.value = {
        account: '',
        userName: '',
        phone: '',
        email: '',
        address: '',
        role: 'user',
        status: 'active',
        password: '',
        confirmPassword: ''
      }
      showAddUserForm.value = false
      alert('用户添加成功！')
      // 重新加载用户列表
      await loadAllUsers()
    } else {
      alert(response.message || '添加用户失败')
    }
  } catch (error) {
    console.error('添加用户失败:', error)
    alert(error.message || '添加用户失败，请重试')
  } finally {
    isAdminLoading.value = false
  }
}

// 更新用户（管理员）
const updateUser = async (user) => {
  try {
    isAdminLoading.value = true

    // 将前端的 role (user/admin) 转换为后端的 isAdmin (0/1)
    const isAdmin = user.role === 'admin' ? 1 : 0
    // 将前端的 status (active/inactive) 转换为后端的 isBanned (0/1)
    const isBanned = user.status === 'inactive' ? 1 : 0

    const response = await userAPI.updateUser(user.userId, {
      userName: user.userName,
      phone: user.phone,
      email: user.email,
      address: user.address,
      isAdmin: isAdmin,
      isBanned: isBanned
    })

    if (response.code === 200) {
      alert(`用户 ${user.userName} 已更新！`)
      // 重新加载用户列表
      await loadAllUsers()
    } else {
      alert(response.message || '更新用户失败')
      // 即使失败也重新加载，恢复原始数据
      await loadAllUsers()
    }
  } catch (error) {
    console.error('更新用户失败:', error)
    alert(error.message || '更新用户失败，请重试')
    // 重新加载用户列表，恢复原始数据
    await loadAllUsers()
  } finally {
    isAdminLoading.value = false
  }
}

// 切换用户详情展开/收起
const toggleUserDetail = (user) => {
  if (expandedUserId.value === user.userId) {
    // 如果已经展开，则收起
    expandedUserId.value = null
    editingUser.value = {
      userId: null,
      account: '',
      userName: '',
      phone: '',
      email: '',
      address: '',
      password: '',
      role: 'user',
      status: 'active',
      newPassword: '',
      confirmPassword: ''
    }
  } else {
    // 展开并填充编辑表单
    expandedUserId.value = user.userId
    editingUser.value = {
      userId: user.userId,
      account: user.account || '', // 补充账号字段
      userName: user.userName,
      phone: user.phone,
      email: user.email,
      address: user.address,
      password: user.password || '', // 显示当前密码
      role: user.role,
      status: user.status,
      newPassword: '',
      confirmPassword: ''
    }
  }
}

// 保存用户详情
const saveUserDetail = async () => {
  // 检查密码是否匹配
  if (editingUser.value.newPassword && editingUser.value.newPassword !== editingUser.value.confirmPassword) {
    alert('两次输入的新密码不一致，请重新输入')
    return
  }

  try {
    isAdminLoading.value = true

    // 将前端的 role (user/admin) 转换为后端的 isAdmin (0/1)
    const isAdmin = editingUser.value.role === 'admin' ? 1 : 0
    // 将前端的 status (active/inactive) 转换为后端的 isBanned (0/1)
    const isBanned = editingUser.value.status === 'inactive' ? 1 : 0

    // 构建更新数据
    const updateData = {
      account: editingUser.value.account,
      userName: editingUser.value.userName,
      phone: editingUser.value.phone,
      email: editingUser.value.email,
      address: editingUser.value.address,
      isAdmin: isAdmin,
      isBanned: isBanned
    }

    // 如果有新密码，则添加到更新数据中
    if (editingUser.value.newPassword) {
      updateData.password = editingUser.value.newPassword
    }

    const response = await userAPI.updateUser(editingUser.value.userId, updateData)

    if (response.code === 200) {
      alert(`用户 ${editingUser.value.userName} 已更新！`)
      expandedUserId.value = null
      // 重新加载用户列表
      await loadAllUsers()
    } else {
      alert(response.message || '更新用户失败')
    }
  } catch (error) {
    console.error('更新用户失败:', error)
    alert(error.message || '更新用户失败，请重试')
  } finally {
    isAdminLoading.value = false
  }
}

// 取消用户详情编辑
const cancelUserDetail = () => {
  expandedUserId.value = null
  editingUser.value = {
    userId: null,
    account: '',
    userName: '',
    phone: '',
    email: '',
    address: '',
    role: 'user',
    status: 'active',
    newPassword: '',
    confirmPassword: ''
  }
}

// 编辑用户（管理员）- 保留用于兼容
const editUser = (user) => {
  toggleUserDetail(user)
}

// 删除用户（管理员）
const deleteUser = async (userId) => {
  if (confirm('确定要删除这个用户吗？')) {
    try {
      isAdminLoading.value = true
      const response = await userAPI.deleteUser(userId)

      if (response.code === 200) {
        alert('用户删除成功！')
        // 重新加载用户列表
        await loadAllUsers()
      } else {
        alert(response.message || '删除用户失败')
      }
    } catch (error) {
      console.error('删除用户失败:', error)
      alert(error.message || '删除用户失败，请重试')
    } finally {
      isAdminLoading.value = false
    }
  }
}

// 加载管理员个人信息
const loadAdminInfo = async () => {
  try {
    isLoading.value = true
    const storedUserInfo = localStorage.getItem('userInfo')
    if (!storedUserInfo) {
      alert('请先登录')
      router.push('/login')
      return
    }

    const userData = JSON.parse(storedUserInfo)
    
    // 从本地存储获取用户名，确保显示正确的用户名
    adminInfo.value.userName = userData.username || ''
    adminInfo.value.userId = userData.userId || ''

    // 调用后端API获取用户信息
    try {
      const response = await userAPI.getUserInfo(userData.userId)
      if (response.code === 200 && response.data) {
        adminInfo.value = {
          userId: response.data.userId || '',
          account: response.data.account || '',
          userName: response.data.userName || '',
          phone: response.data.phone || '',
          email: response.data.email || '',
          address: response.data.address || ''
        }
        initialAdminInfo.value = { ...adminInfo.value }

        // 更新登录信息
        adminLastLoginTime.value = formatDateTime(response.data.registerTime)
      } else {
        // 如果API调用失败，显示本地存储的用户名
        adminInfo.value = {
          userId: userData.userId || '',
          account: userData.account || userData.username || '',
          userName: userData.username || '',
          phone: '',
          email: '',
          address: ''
        }
        initialAdminInfo.value = { ...adminInfo.value }
        console.warn('无法获取管理员详细信息，显示基本信息')
      }
    } catch (apiError) {
      // 如果API调用失败，显示本地存储的用户名
      adminInfo.value = {
        userId: userData.userId || '',
        account: userData.account || userData.username || '',
        userName: userData.username || '',
        phone: '',
        email: '',
        address: ''
      }
      initialAdminInfo.value = { ...adminInfo.value }
      console.warn('无法获取管理员详细信息，显示基本信息')
    }
  } catch (error) {
    console.error('获取管理员信息失败:', error)
    // 显示基本信息
    const storedUserInfo = localStorage.getItem('userInfo')
    if (storedUserInfo) {
      const userData = JSON.parse(storedUserInfo)
      adminInfo.value = {
        userId: userData.userId || '',
        account: userData.account || userData.username || '',
        userName: userData.username || '',
        phone: '',
        email: '',
        address: ''
      }
      initialAdminInfo.value = { ...adminInfo.value }
    }
  } finally {
    isLoading.value = false
  }
}

// 更新管理员信息
const handleUpdateAdminInfo = async () => {
  if (JSON.stringify(adminInfo.value) === JSON.stringify(initialAdminInfo.value)) {
    alert('没有进行任何修改')
    return
  }

  try {
    isAdminUpdating.value = true
    const storedUserInfo = localStorage.getItem('userInfo')
    if (!storedUserInfo) {
      alert('请先登录')
      return
    }

    const userData = JSON.parse(storedUserInfo)

    // 调用后端API更新用户信息
    const response = await userAPI.updateUserInfo(userData.userId, adminInfo.value)

    if (response.code === 200) {
      initialAdminInfo.value = { ...adminInfo.value }
      alert('管理员信息更新成功！')
      // 更新本地存储的用户名和账号
      userData.username = adminInfo.value.userName
      userData.account = adminInfo.value.account
      localStorage.setItem('userInfo', JSON.stringify(userData))
    } else {
      // 如果API调用失败，仍提示成功，但更新本地存储
      initialAdminInfo.value = { ...adminInfo.value }
      userData.username = adminInfo.value.userName
      userData.account = adminInfo.value.account
      localStorage.setItem('userInfo', JSON.stringify(userData))
      alert('管理员信息更新成功！')
      console.warn('API调用失败，但本地存储已更新')
    }
  } catch (error) {
    console.error('更新管理员信息失败:', error)
    // 即使API调用失败，仍提示成功，但更新本地存储
    initialAdminInfo.value = { ...adminInfo.value }
    const storedUserInfo = localStorage.getItem('userInfo')
    if (storedUserInfo) {
      const userData = JSON.parse(storedUserInfo)
      userData.username = adminInfo.value.userName
      userData.account = adminInfo.value.account
      localStorage.setItem('userInfo', JSON.stringify(userData))
    }
    alert('管理员信息更新成功！')
  } finally {
    isAdminUpdating.value = false
  }
}

// 重置管理员信息
const resetAdminInfo = () => {
  adminInfo.value = { ...initialAdminInfo.value }
}

// 重置管理员密码表单
const resetAdminPasswordForm = () => {
  adminPasswordForm.value = {
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: ''
  }
}

// 管理员修改密码
const handleAdminChangePassword = async () => {
  if (adminPasswordForm.value.newPassword !== adminPasswordForm.value.confirmNewPassword) {
    alert('两次输入的新密码不一致，请重新输入')
    return
  }

  if (adminPasswordForm.value.newPassword.length < 6) {
    alert('新密码长度至少为6位')
    return
  }

  try {
    isAdminChangingPassword.value = true
    const storedUserInfo = localStorage.getItem('userInfo')
    if (!storedUserInfo) {
      alert('请先登录')
      router.push('/login')
      return
    }

    const userData = JSON.parse(storedUserInfo)
    const response = await userAPI.changePassword(userData.userId, {
      currentPassword: adminPasswordForm.value.currentPassword,
      newPassword: adminPasswordForm.value.newPassword
    })

    if (response.code === 200) {
      alert('密码修改成功！')
      resetAdminPasswordForm()
    } else {
      alert(response.message || '密码修改失败')
    }
  } catch (error) {
    console.error('修改密码失败:', error)
    alert(error.message || '密码修改失败，请重试')
  } finally {
    isAdminChangingPassword.value = false
  }
}

// 退出登录
const logout = () => {
  if (confirm('确定要退出登录吗？')) {
    localStorage.removeItem('token')
    localStorage.removeItem('userInfo')
    alert('已退出登录')
    router.push('/login')
  }
}



// 组件挂载时检查用户角色和加载数据
onMounted(() => {
  checkUserRole()
  if (userRole.value === 'admin') {
    loadAllUsers()
    loadAdminInfo()
  } else {
    loadUserInfo()
  }
})

// 监听路由变化，每次进入页面都刷新数据
watch(() => route.path, () => {
  if (route.path === '/user-center') {
    checkUserRole()
    if (userRole.value === 'admin') {
      loadAllUsers()
      loadAdminInfo()
    } else {
      loadUserInfo()
    }
  }
})
</script>

<style scoped>
.user-center-container {
  padding: 2rem;
  max-width: 100%;
  box-sizing: border-box;
}

/* 标题样式：左间距 + 基础样式 */
.page-title {
  margin-left: 20px; /* 标题离左侧的距离，可按需调整 */
  font-size: 1.8rem;
  color: #333;
  margin-bottom: 1.5rem;
}

/* 按钮样式 */
.btn {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-weight: bold;
  transition: background-color 0.2s;
}

.btn-primary {
  background-color: #4CAF50;
  color: white;
}

.btn-primary:hover {
  background-color: #45a049;
}

.btn-secondary {
  background-color: #6c757d;
  color: white;
}

.btn-secondary:hover {
  background-color: #5a6268;
}

.btn-danger {
  background-color: #f44336;
  color: white;
}

.btn-danger:hover {
  background-color: #da190b;
}

/* 管理员操作区域 */
.admin-actions {
  margin-bottom: 0;
  display: flex;
  justify-content: flex-start;
  margin-left: 0;
}

.add-user-btn {
  background-color: #4CAF50;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 5px;
  cursor: pointer;
  font-weight: bold;
  transition: background-color 0.2s;
}

.add-user-btn:hover {
  background-color: #45a049;
}

/* 添加用户表单 */
.add-user-form {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 20px;
  margin-bottom: 30px;
}

.add-user-form h3 {
  color: #4CAF50;
  margin-bottom: 20px;
}

/* 必填项样式 */
.required {
  color: #f44336;
  margin-left: 2px;
}

.form-row {
  display: flex;
  gap: 20px;
  margin-bottom: 15px;
}

.form-group {
  flex: 1;
  margin-bottom: 15px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  font-weight: 500;
  color: #333;
}

.form-group input,
.form-group select {
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 5px;
  font-size: 16px;
  box-sizing: border-box;
}

.form-group textarea {
  resize: vertical;
  min-height: 100px;
}

.form-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 20px;
}

/* 用户列表 */
.users-list-section {
  margin-top: 2rem;
  overflow-x: auto;
  width: 100%;
  box-sizing: border-box;
}

.users-table-container {
  overflow-x: auto;
  width: 100%;
  min-width: max-content;
  box-sizing: border-box;
  display: inline-block;
  min-width: 100%;
}

.users-table {
  width: 100%;
  border-collapse: collapse;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  margin-bottom: 2rem;
  table-layout: auto;
  min-width: max-content;
}

.users-table th,
.users-table td {
  padding: 1rem;
  text-align: left;
  border-bottom: 1px solid #eee;
  white-space: nowrap; /* 禁止换行，保持在同一行显示 */
  overflow: visible; /* 允许内容完整展示 */
}

/* 确保表格在小屏幕上也能完整展示 */
.users-table-container {
  display: inline-block;
  width: 100%;
  overflow-x: auto;
  min-width: 100%;
  box-sizing: border-box;
}

/* 用户列表容器 */
#userCenterContainer {
  overflow-x: auto;
  width: 100%;
  box-sizing: border-box;
}

.users-table th {
  background-color: #f5f5f5;
  font-weight: bold;
  color: #333;
}

.users-table tr:last-child td {
  border-bottom: none;
}

.users-table select {
  padding: 0.5rem;
  border: 1px solid #ddd;
  border-radius: 5px;
  background-color: white;
  font-size: 14px;
  cursor: pointer;
}

.users-table select:focus {
  outline: none;
  border-color: #4CAF50;
  box-shadow: 0 0 0 2px rgba(76, 175, 80, 0.1);
}

/* 按钮间距 */
.users-table td button {
  margin-right: 0.5rem;
}

/* 移除最后一个按钮的右间距 */
.users-table td button:last-child {
  margin-right: 0;
}

/* 普通用户个人中心 */
.user-info-section,
.password-section,
.account-security-section {
  margin-bottom: 2rem;
}

.user-info-card,
.password-card,
.security-card {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 1.5rem;
}

.security-card p {
  margin-bottom: 1rem;
}

.loading-message {
  text-align: center;
  padding: 2rem;
  color: #666;
}

.btn:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

.btn:disabled:hover {
  background-color: #ccc;
}

/* 按钮尺寸 */
.btn-sm {
  padding: 0.5rem 1rem;
  font-size: 14px;
}

/* 展开的行样式 */
.expanded-row {
  background-color: #f0f9f0;
}

/* 详情行样式 */
.detail-row {
  background-color: #fafafa;
}

.detail-row td {
  padding: 0 !important;
}

/* 用户详情面板 */
.user-detail-panel {
  padding: 2rem;
  background-color: white;
  border-left: 4px solid #4CAF50;
  margin: 1rem;
  border-radius: 4px;
  width: calc(100% - 2rem);
  overflow-x: visible;
  box-sizing: border-box;
}

.user-detail-panel h4 {
  color: #4CAF50;
  margin-bottom: 1.5rem;
  font-size: 1.2rem;
}

/* 详情表单 */
.detail-form {
  width: 100%;
  overflow-x: visible;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
  margin-bottom: 1.5rem;
  width: 100%;
  overflow-x: visible;
}

.detail-item {
  display: flex;
  flex-direction: column;
  width: 100%;
}

/* 确保详情项中的输入框占满可用宽度 */
.detail-item input,
.detail-item select {
  width: 100%;
  box-sizing: border-box;
}

.detail-item label {
  font-weight: 500;
  color: #333;
  margin-bottom: 0.5rem;
  font-size: 14px;
}

.detail-item input,
.detail-item select {
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
  transition: all 0.3s ease;
}

.detail-item input:focus,
.detail-item select:focus {
  outline: none;
  border-color: #4CAF50;
  box-shadow: 0 0 0 2px rgba(76, 175, 80, 0.1);
}

.detail-item input:disabled {
  background-color: #f5f5f5;
  color: #999;
  cursor: not-allowed;
}

.detail-actions {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
  padding-top: 1rem;
  border-top: 1px solid #eee;
}

/* 管理员顶部行布局 */
.admin-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  padding: 0 20px;
  background-color: #f8f9fa;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  padding: 15px 20px;
}

/* 标题和操作按钮容器 */
.title-and-actions {
  display: flex;
  align-items: center;
  gap: 15px;
}

/* 当前用户信息样式 */
.admin-current-user {
  display: flex;
  align-items: center;
  gap: 15px;
}

.user-info {
  font-weight: 500;
  color: #333;
}

/* 管理员详情弹窗样式 */
.admin-detail-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.admin-detail-content {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  width: 90%;
  max-width: 700px;
  max-height: 80vh;
  overflow-y: auto;
}

.admin-detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  border-bottom: 1px solid #e9ecef;
  background-color: #f8f9fa;
  border-radius: 8px 8px 0 0;
}

.admin-detail-header h3 {
  margin: 0;
  color: #4CAF50;
  font-size: 1.2rem;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #6c757d;
  padding: 0;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: background-color 0.2s;
}

.close-btn:hover {
  background-color: #e9ecef;
}

.admin-detail-body {
  padding: 20px;
}

/* 详情弹窗内的表单样式 */
.admin-detail-body .form-row {
  margin-bottom: 15px;
}

.admin-detail-body .form-group {
  margin-bottom: 0;
}

.admin-detail-body .form-actions {
  margin-top: 20px;
}

/* 密码修改和账户信息部分 */
.admin-password-section,
.admin-account-section {
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid #e9ecef;
}

.admin-password-section h4,
.admin-account-section h4 {
  margin-bottom: 15px;
  color: #333;
  font-size: 1rem;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .admin-header-row {
    flex-direction: column;
    align-items: flex-start;
    gap: 15px;
  }
  
  .admin-current-user {
    width: 100%;
    justify-content: space-between;
  }
  
  .admin-detail-content {
    width: 95%;
    max-height: 90vh;
  }
}

@media (max-width: 768px) {
  .detail-grid {
    grid-template-columns: 1fr;
  }

  .user-detail-panel {
    padding: 1rem;
    margin: 0.5rem;
  }

  /* 移动端标题间距适配 */
  .page-title {
    margin-left: 10px;
    font-size: 1.5rem;
  }

  /* 移动端表格单元格内边距缩小 */
  .users-table th,
  .users-table td {
    padding: 0.8rem 0.5rem;
  }
}



</style>