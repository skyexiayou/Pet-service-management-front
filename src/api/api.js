// API服务配置
const API_BASE_URL = 'http://localhost:8081/api'

// 错误码到中文消息的映射
const ERROR_MESSAGES = {
  4: '请先获取验证码',
  5: '验证码错误',
  7: '账号或密码错误',
  8: '用户账户已被封禁',
  11: '账号已存在',
  12: '手机号已被注册',
  13: '邮箱已被注册',
  401: '未授权，请先登录',
  403: '权限不足',
  404: '请求的资源不存在',
  500: '服务器内部错误'
}

// 统一错误处理函数
const handleError = (error, response = null) => {
  console.error('API Error:', error)
  
  // 如果有响应数据，尝试解析业务错误
  if (response && response.code !== undefined && response.code !== 200) {
    const message = ERROR_MESSAGES[response.code] || response.message || '操作失败'
    throw new Error(message)
  }
  
  // 网络错误或其他错误
  if (error.message === 'Failed to fetch') {
    throw new Error('网络连接失败，请检查网络设置')
  }
  
  throw error
}

// 检查token是否过期
const checkTokenExpired = (response) => {
  if (response.code === 401 || response.message?.includes('token') || response.message?.includes('未授权')) {
    // Token过期，清除本地存储
    localStorage.removeItem('token')
    localStorage.removeItem('userInfo')
    // 跳转到登录页
    if (window.location.pathname !== '/login') {
      window.location.href = '/login'
    }
    throw new Error('登录已过期，请重新登录')
  }
}

// 通用请求方法（带拦截器）
const request = async (url, method = 'GET', data = null) => {
  // 请求拦截器：添加认证头
  const token = localStorage.getItem('token')
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json'
    }
  }
  
  // 如果有token，添加到请求头
  if (token) {
    options.headers['Authorization'] = `Bearer ${token}`
  }
  
  // 如果有数据，添加到请求体
  if (data) {
    options.body = JSON.stringify(data)
  }
  
  try {
    const response = await fetch(`${API_BASE_URL}${url}`, options)
    
    // 响应拦截器：处理响应
    let result
    try {
      result = await response.json()
    } catch (e) {
      // 如果响应不是JSON格式
      throw new Error('服务器响应格式错误')
    }
    
    console.log(`API ${method} ${url} 响应:`, result)
    
    // 检查token是否过期
    if (result && typeof result === 'object' && result.code !== undefined) {
      checkTokenExpired(result)
    }
    
    // 返回响应数据，让调用方自己处理code判断
    return result
  } catch (error) {
    handleError(error)
  }
}

// 认证相关API
export const authAPI = {
  // 用户登录
  login: (credentials) => {
    return request('/login', 'POST', credentials)
  },
  
  // 用户注册
  register: (userData) => {
    return request('/register', 'POST', userData)
  },
  
  // 获取验证码
  getCaptcha: () => {
    return request('/captcha', 'GET')
  }
}

// 用户相关API
export const userAPI = {
  // 获取所有用户（管理员）
  getAllUsers: () => {
    return request('/users', 'GET')
  },
  
  // 获取用户信息
  getUserInfo: (userId) => {
    return request(`/users/info?userId=${userId}`, 'GET')
  },
  
  // 更新用户信息
  updateUserInfo: (userId, userData) => {
    return request(`/users/info?userId=${userId}`, 'PUT', userData)
  },
  
  // 修改密码
  changePassword: (userId, passwordData) => {
    return request(`/users/${userId}/password`, 'PUT', passwordData)
  },
  
  // 根据ID获取用户
  getUserById: (userId) => {
    return request(`/users/${userId}`, 'GET')
  },
  
  // 创建用户
  createUser: (userData) => {
    return request('/users', 'POST', userData)
  },
  
  // 更新用户
  updateUser: (userId, userData) => {
    return request(`/users/${userId}`, 'PUT', userData)
  },
  
  // 删除用户
  deleteUser: (userId) => {
    return request(`/users/${userId}`, 'DELETE')
  }
}

// 宠物相关API
export const petAPI = {
  // 获取所有宠物
  getAllPets: () => {
    return request('/pets', 'GET')
  },
  
  // 分页获取所有宠物
  getAllPetsPage: (pageNum = 1, pageSize = 10) => {
    return request(`/pets/page?pageNum=${pageNum}&pageSize=${pageSize}`, 'GET')
  },
  
  // 根据用户ID获取宠物列表
  getPetsByUserId: (userId) => {
    return request(`/pets/user/${userId}`, 'GET')
  },
  
  // 根据用户ID分页获取宠物列表
  getPetsByUserIdPage: (userId, pageNum = 1, pageSize = 10) => {
    return request(`/pets/user/${userId}/page?pageNum=${pageNum}&pageSize=${pageSize}`, 'GET')
  },
  
  // 根据ID获取宠物信息
  getPetById: (petId) => {
    return request(`/pets/${petId}`, 'GET')
  },
  
  // 获取宠物详情（含服务记录）
  getPetDetail: (petId) => {
    return request(`/pets/${petId}/detail`, 'GET')
  },
  
  // 添加宠物
  createPet: (petData) => {
    return request('/pets', 'POST', petData)
  },
  
  // 更新宠物信息
  updatePet: (petId, petData) => {
    return request(`/pets/${petId}`, 'PUT', petData)
  },
  
  // 搜索宠物
  searchPets: (filters) => {
    // 构建查询参数
    const params = new URLSearchParams()
    if (filters.petName) params.append('petName', filters.petName)
    if (filters.petId) params.append('petId', filters.petId)
    if (filters.breed) params.append('breed', filters.breed)
    if (filters.gender) params.append('gender', filters.gender)
    if (filters.birthDateStart) params.append('birthDateStart', filters.birthDateStart)
    if (filters.birthDateEnd) params.append('birthDateEnd', filters.birthDateEnd)
    
    return request(`/pets/search?${params.toString()}`, 'GET')
  },
  
  // 删除宠物
  deletePet: (petId) => {
    return request(`/pets/${petId}`, 'DELETE')
  }
}

// 预约相关API
export const appointmentAPI = {
  // 创建预约
  createAppointment: (apptData) => {
    return request('/appointments', 'POST', apptData)
  },
  
  // 根据用户ID获取预约列表
  getAppointmentsByUserId: (userId) => {
    return request(`/appointments/user/${userId}`, 'GET')
  },
  
  // 获取预约详情（含服务明细）
  getAppointmentDetail: (apptId) => {
    return request(`/appointments/${apptId}`, 'GET')
  },
  
  // 取消预约
  cancelAppointment: (apptId) => {
    return request(`/appointments/${apptId}/cancel`, 'PUT')
  },
  
  // ==================== 管理员接口 ====================
  
  // 获取所有预约列表（管理员）
  getAllAppointments: (pageNum = 1, pageSize = 10) => {
    return request(`/admin/appointments?pageNum=${pageNum}&pageSize=${pageSize}`, 'GET')
  },
  
  // 更新预约（管理员）
  updateAppointment: (apptId, apptData) => {
    return request(`/admin/appointments/${apptId}`, 'PUT', apptData)
  },
  
  // 删除预约（管理员）
  deleteAppointment: (apptId) => {
    return request(`/admin/appointments/${apptId}`, 'DELETE')
  },
  
  // 审核预约（管理员）
  reviewAppointment: (apptId, reviewData) => {
    return request(`/admin/appointments/${apptId}/review`, 'PUT', reviewData)
  },
  
  // 获取待审核预约列表（管理员）
  getPendingAppointments: () => {
    return request('/admin/appointments/pending', 'GET')
  }
}

// 寄养服务相关API
export const fosterAPI = {
  // 获取寄养服务列表
  getFosterServices: () => {
    return request('/foster', 'GET')
  },
  
  // 获取寄养服务详情
  getFosterServiceDetail: (serviceId) => {
    return request(`/foster/${serviceId}`, 'GET')
  },

  // ==================== 用户接口 ====================
  
  // 获取用户的寄养记录列表
  getUserFosterRecords: (userId) => {
    return request(`/foster-services/user/${userId}`, 'GET')
  },
  
  // 获取寄养记录详情
  getFosterRecordDetail: (fosterId) => {
    return request(`/foster-services/${fosterId}`, 'GET')
  },
  
  // 检查用户是否有注册宠物
  checkUserHasPets: (userId) => {
    return request(`/foster-services/check-pets/${userId}`, 'GET')
  },
  
  // 创建寄养预约
  createFosterAppointment: (data) => {
    return request('/foster-services/appointment', 'POST', data)
  },
  
  // 接领确认
  confirmPickup: (fosterId) => {
    return request(`/foster-services/${fosterId}/pickup`, 'PUT')
  },

  // ==================== 管理员接口 ====================
  
  // 获取当前管理员负责的寄养记录
  getMyFosterRecords: (empId, pageNum = 1, pageSize = 10) => {
    return request(`/admin/foster-records/my?empId=${empId}&pageNum=${pageNum}&pageSize=${pageSize}`, 'GET')
  },
  
  // 获取所有寄养记录
  getAllFosterRecords: (pageNum = 1, pageSize = 10) => {
    return request(`/admin/foster-records?pageNum=${pageNum}&pageSize=${pageSize}`, 'GET')
  },
  
  // 获取寄养记录详情（管理员）
  getAdminFosterRecordDetail: (fosterId) => {
    return request(`/admin/foster-records/${fosterId}`, 'GET')
  },
  
  // 创建寄养记录（管理员）
  createFosterRecord: (data, empId) => {
    const url = empId ? `/admin/foster-records?empId=${empId}` : '/admin/foster-records'
    return request(url, 'POST', data)
  },
  
  // 更新寄养记录（管理员）
  updateFosterRecord: (fosterId, data) => {
    return request(`/admin/foster-records/${fosterId}`, 'PUT', data)
  },
  
  // 删除寄养记录（管理员）
  deleteFosterRecord: (fosterId) => {
    return request(`/admin/foster-records/${fosterId}`, 'DELETE')
  }
}

// 医疗服务相关API
export const medicalAPI = {
  // 获取医疗服务列表
  getMedicalServices: () => {
    return request('/medical', 'GET')
  },
  
  // 获取医疗服务详情
  getMedicalServiceDetail: (serviceId) => {
    return request(`/medical/${serviceId}`, 'GET')
  }
}

// 医疗记录相关API
export const medicalRecordAPI = {
  // ==================== 管理员接口 ====================
  
  // 获取当前管理员负责的医疗记录（分页）
  getMyMedicalRecords: (empId, pageNum = 1, pageSize = 10) => {
    return request(`/admin/medical-records/my?empId=${empId}&pageNum=${pageNum}&pageSize=${pageSize}`, 'GET')
  },
  
  // 获取所有医疗记录（分页）
  getAllMedicalRecords: (pageNum = 1, pageSize = 10) => {
    return request(`/admin/medical-records?pageNum=${pageNum}&pageSize=${pageSize}`, 'GET')
  },
  
  // 获取医疗记录详情（管理员）
  getAdminMedicalRecordDetail: (medicalId) => {
    return request(`/admin/medical-records/${medicalId}`, 'GET')
  },
  
  // 创建医疗记录（管理员）
  createMedicalRecord: (data) => {
    return request('/admin/medical-records', 'POST', data)
  },
  
  // 更新医疗记录（管理员）
  updateMedicalRecord: (medicalId, data) => {
    return request(`/admin/medical-records/${medicalId}`, 'PUT', data)
  },
  
  // 删除医疗记录（管理员）
  deleteMedicalRecord: (medicalId) => {
    return request(`/admin/medical-records/${medicalId}`, 'DELETE')
  },
  
  // ==================== 用户接口 ====================
  
  // 获取用户的医疗记录列表
  getUserMedicalRecords: (userId) => {
    return request(`/medical-records/user/${userId}`, 'GET')
  },
  
  // 获取医疗记录详情（用户）
  getUserMedicalRecordDetail: (medicalId) => {
    return request(`/medical-records/${medicalId}`, 'GET')
  },
  
  // 用户预约医疗服务
  createMedicalAppointment: (data) => {
    return request('/medical-records/appointment', 'POST', data)
  },
  
  // 检查用户是否有注册宠物
  checkUserHasPets: (userId) => {
    return request(`/medical-records/check-pets/${userId}`, 'GET')
  }
}

// 订单相关API
export const orderAPI = {
  // 生成关联预约的订单
  createOrderFromAppointment: (orderData) => {
    return request('/orders/appointment', 'POST', orderData)
  },
  
  // 生成纯用品购买订单
  createOrderFromProducts: (orderData) => {
    return request('/orders/products', 'POST', orderData)
  },
  
  // 根据用户ID获取订单列表
  getOrdersByUserId: (userId) => {
    return request(`/orders/user/${userId}`, 'GET')
  },
  
  // 获取订单详情
  getOrderDetail: (orderId) => {
    return request(`/orders/${orderId}`, 'GET')
  },
  
  // 在线支付
  payOrder: (orderId, payData) => {
    return request(`/orders/${orderId}/pay`, 'PUT', payData)
  },
  
  // ==================== 管理员接口 ====================
  
  // 获取所有订单列表（管理员）
  getAllOrders: (pageNum = 1, pageSize = 10) => {
    return request(`/admin/orders?pageNum=${pageNum}&pageSize=${pageSize}`, 'GET')
  },
  
  // 创建订单（管理员）
  createOrder: (orderData) => {
    return request('/admin/orders', 'POST', orderData)
  },
  
  // 更新订单（管理员）
  updateOrder: (orderId, orderData) => {
    return request(`/admin/orders/${orderId}`, 'PUT', orderData)
  },
  
  // 删除订单（管理员）
  deleteOrder: (orderId) => {
    return request(`/admin/orders/${orderId}`, 'DELETE')
  },
  
  // 退款（管理员）
  refundOrder: (orderId, refundData) => {
    return request(`/admin/orders/${orderId}/refund`, 'PUT', refundData)
  }
}

// 门店相关API
export const storeAPI = {
  // 获取门店列表（分页，默认获取所有）
  getStores: (pageNum = 1, pageSize = 100) => {
    return request(`/stores?pageNum=${pageNum}&pageSize=${pageSize}`)
  },
  
  // 根据城市ID获取门店
  getStoresByCity: (cityId, pageNum = 1, pageSize = 100) => {
    return request(`/stores/city/${cityId}?pageNum=${pageNum}&pageSize=${pageSize}`)
  },
  
  // 根据门店ID获取门店详情
  getStoreById: (storeId) => {
    return request(`/stores/${storeId}`)
  }
}

// 员工相关API
export const employeeAPI = {
  // 根据门店ID获取员工列表
  getEmployees: (storeId, pageNum = 1, pageSize = 100) => {
    return request(`/employees?storeId=${storeId}&pageNum=${pageNum}&pageSize=${pageSize}`)
  },
  
  // 根据员工ID获取员工详情
  getEmployeeById: (empId) => {
    return request(`/employees/${empId}`)
  },
  
  // 获取所有员工（管理员）
  getAllEmployees: (pageNum = 1, pageSize = 100) => {
    return request(`/admin/employees?pageNum=${pageNum}&pageSize=${pageSize}`)
  }
}

// 美容服务相关API
export const beautyAPI = {
  // 获取美容服务列表
  getBeautyServices: () => {
    return request('/beauty', 'GET')
  },
  
  // 获取美容服务详情
  getBeautyServiceDetail: (serviceId) => {
    return request(`/beauty/${serviceId}`, 'GET')
  },

  // ==================== 用户接口 ====================
  
  // 获取用户的美容预约列表
  getUserBeautyServices: (userId) => {
    return request(`/beauty-services/user/${userId}`, 'GET')
  },
  
  // 获取美容预约详情
  getBeautyAppointmentDetail: (apptId) => {
    return request(`/beauty-services/${apptId}`, 'GET')
  },
  
  // 检查用户是否有注册宠物
  checkUserHasPets: (userId) => {
    return request(`/beauty-services/check-pets/${userId}`, 'GET')
  },
  
  // 创建美容预约
  createBeautyAppointment: (data) => {
    return request('/beauty-services/appointment', 'POST', data)
  },
  
  // 更新美容预约
  updateBeautyAppointment: (apptId, data) => {
    return request(`/beauty-services/${apptId}`, 'PUT', data)
  },
  
  // 取消美容预约
  cancelBeautyAppointment: (apptId) => {
    return request(`/beauty-services/${apptId}`, 'DELETE')
  },
  
  // 获取所有美容项目（用户预览）
  getAllBeautyItems: () => {
    return request('/beauty-services/items', 'GET')
  },

  // ==================== 管理员接口 ====================
  
  // 获取当前管理员负责的美容服务记录
  getMyBeautyServices: (empId, pageNum = 1, pageSize = 10) => {
    return request(`/admin/beauty-services/my?empId=${empId}&pageNum=${pageNum}&pageSize=${pageSize}`, 'GET')
  },
  
  // 获取所有美容服务记录
  getAllBeautyServicesAdmin: (pageNum = 1, pageSize = 10) => {
    return request(`/admin/beauty-services?pageNum=${pageNum}&pageSize=${pageSize}`, 'GET')
  },
  
  // 获取美容服务记录详情（管理员）
  getAdminBeautyServiceDetail: (apptId) => {
    return request(`/admin/beauty-services/${apptId}`, 'GET')
  },
  
  // 删除美容服务记录（管理员）
  deleteBeautyServiceAdmin: (apptId) => {
    return request(`/admin/beauty-services/${apptId}`, 'DELETE')
  },
  
  // 获取所有美容项目（管理员）
  getAdminBeautyItems: (pageNum = 1, pageSize = 10) => {
    return request(`/admin/beauty-services/items?pageNum=${pageNum}&pageSize=${pageSize}`, 'GET')
  },
  
  // 创建美容项目（管理员）
  createBeautyItem: (data) => {
    return request('/admin/beauty-services/items', 'POST', data)
  },
  
  // 更新美容项目（管理员）
  updateBeautyItem: (beautyId, data) => {
    return request(`/admin/beauty-services/items/${beautyId}`, 'PUT', data)
  },
  
  // 删除美容项目（管理员）
  deleteBeautyItem: (beautyId) => {
    return request(`/admin/beauty-services/items/${beautyId}`, 'DELETE')
  }
}

// 城市相关API
export const cityAPI = {
  // 获取城市列表
  getCities: () => {
    return request('/cities')
  }
}

// 宠物用品相关API
export const productAPI = {
  // 获取所有宠物用品
  getAllProducts: () => {
    return request('/products', 'GET')
  },
  
  // 获取所有商品（带门店信息）- 用于商城展示
  getProductsWithStore: () => {
    return request('/products/with-store', 'GET')
  },
  
  // 根据类型获取商品（带门店信息）
  getProductsWithStoreByType: (productType) => {
    return request(`/products/with-store/type/${productType}`, 'GET')
  },
  
  // 搜索商品（带门店信息）
  searchProductsWithStore: (keyword) => {
    return request(`/products/with-store/search?keyword=${encodeURIComponent(keyword)}`, 'GET')
  },
  
  // 分页获取所有宠物用品
  getProductsPage: (pageNum = 1, pageSize = 10) => {
    return request(`/products/page?pageNum=${pageNum}&pageSize=${pageSize}`, 'GET')
  },
  
  // 根据ID获取宠物用品
  getProductById: (productId) => {
    return request(`/products/${productId}`, 'GET')
  },
  
  // 根据类型获取宠物用品
  getProductsByType: (productType) => {
    return request(`/products/type/${productType}`, 'GET')
  },
  
  // 按类型分页获取宠物用品
  getProductsByTypePage: (productType, pageNum = 1, pageSize = 10) => {
    return request(`/products/type/${productType}/page?pageNum=${pageNum}&pageSize=${pageSize}`, 'GET')
  },
  
  // 按门店ID分页获取宠物用品
  getProductsByStoreIdPage: (storeId, pageNum = 1, pageSize = 10) => {
    return request(`/products/store/${storeId}/page?pageNum=${pageNum}&pageSize=${pageSize}`, 'GET')
  },
  
  // 创建宠物用品（管理员）
  createProduct: (productData) => {
    return request('/products', 'POST', productData)
  },
  
  // 创建商品（带门店信息，管理员）
  createProductWithStore: (productData) => {
    return request('/admin/products/with-store', 'POST', productData)
  },
  
  // 更新宠物用品（管理员）
  updateProduct: (productId, productData) => {
    return request(`/products/${productId}`, 'PUT', productData)
  },
  
  // 更新商品（带门店信息，管理员）
  updateProductWithStore: (productId, productData) => {
    return request(`/admin/products/${productId}/with-store`, 'PUT', productData)
  },
  
  // 删除宠物用品（管理员）
  deleteProduct: (productId) => {
    return request(`/admin/products/${productId}`, 'DELETE')
  },
  
  // 获取所有商品（管理员，带门店信息）
  getAdminProductsWithStore: () => {
    return request('/admin/products/with-store', 'GET')
  }
}

// 购物车相关API（注意：后端可能没有实现购物车功能，这里保留接口定义）
export const cartAPI = {
  // 获取用户购物车列表
  getCartItems: (userId) => {
    return request(`/cart?userId=${userId}`, 'GET')
  },
  
  // 添加商品到购物车
  addToCart: (cartData) => {
    return request('/cart', 'POST', cartData)
  },
  
  // 更新购物车商品数量
  updateCartItem: (itemId, updateData) => {
    return request(`/cart/${itemId}`, 'PUT', updateData)
  },
  
  // 删除购物车商品
  deleteCartItem: (itemId) => {
    return request(`/cart/${itemId}`, 'DELETE')
  },
  
  // 清空购物车
  clearCart: (userId) => {
    return request(`/cart/clear?userId=${userId}`, 'DELETE')
  },
  
  // 获取购物车商品总数
  getCartCount: (userId) => {
    return request(`/cart/count?userId=${userId}`, 'GET')
  }
}

// 员工请假相关API（管理员功能）
export const leaveAPI = {
  // 获取所有请假记录（分页）
  getAllLeaveRecords: (pageNum = 1, pageSize = 10, approveStatus = '', leaveType = '', empName = '') => {
    let url = `/admin/leave-records?pageNum=${pageNum}&pageSize=${pageSize}`
    if (approveStatus) url += `&approveStatus=${encodeURIComponent(approveStatus)}`
    if (leaveType) url += `&leaveType=${encodeURIComponent(leaveType)}`
    if (empName) url += `&empName=${encodeURIComponent(empName)}`
    return request(url, 'GET')
  },
  
  // 获取请假记录详情
  getLeaveRecordById: (leaveId) => {
    return request(`/admin/leave-records/${leaveId}`, 'GET')
  },
  
  // 创建请假记录
  createLeaveRecord: (data) => {
    return request('/admin/leave-records', 'POST', data)
  },
  
  // 更新请假记录
  updateLeaveRecord: (leaveId, data) => {
    return request(`/admin/leave-records/${leaveId}`, 'PUT', data)
  },
  
  // 删除请假记录
  deleteLeaveRecord: (leaveId) => {
    return request(`/admin/leave-records/${leaveId}`, 'DELETE')
  },
  
  // 审批请假记录
  approveLeaveRecord: (leaveId, approveStatus, approverId) => {
    let url = `/admin/leave-records/${leaveId}/approve?approveStatus=${encodeURIComponent(approveStatus)}`
    if (approverId) url += `&approverId=${approverId}`
    return request(url, 'PUT')
  },
  
  // 兼容旧接口
  getAllLeaveApplications: () => {
    return leaveAPI.getAllLeaveRecords(1, 100)
  },
  
  getLeaveApplicationsByStatus: (status) => {
    const statusMap = { 'pending': '待审批', 'approved': '已通过', 'rejected': '已驳回' }
    return leaveAPI.getAllLeaveRecords(1, 100, statusMap[status] || status)
  },
  
  approveLeaveApplication: (leaveId, approvalData) => {
    return leaveAPI.approveLeaveRecord(leaveId, '已通过', null)
  },
  
  rejectLeaveApplication: (leaveId, rejectData) => {
    return leaveAPI.approveLeaveRecord(leaveId, '已驳回', null)
  }
}

// 报表相关API（管理员功能）
export const reportAPI = {
  // 获取月度报表汇总（按月份区间累加）
  getMonthlyReportSummary: (startMonth, endMonth, storeId = null) => {
    let url = `/admin/leave-records/monthly-report?startMonth=${startMonth}&endMonth=${endMonth}`
    if (storeId) url += `&storeId=${storeId}`
    return request(url, 'GET')
  }
}

// 导出工具函数
export const apiUtils = {
  // 获取错误消息
  getErrorMessage: (code) => {
    return ERROR_MESSAGES[code] || '操作失败'
  },
  
  // 检查是否已登录
  isAuthenticated: () => {
    return !!localStorage.getItem('token')
  },
  
  // 获取当前用户信息
  getCurrentUserInfo: () => {
    const userInfo = localStorage.getItem('userInfo')
    return userInfo ? JSON.parse(userInfo) : null
  },
  
  // 保存用户信息
  saveUserInfo: (userInfo) => {
    localStorage.setItem('userInfo', JSON.stringify(userInfo))
  },
  
  // 清除认证信息
  clearAuth: () => {
    localStorage.removeItem('token')
    localStorage.removeItem('userInfo')
  },
  
  // 获取API基础URL
  getBaseUrl: () => {
    return API_BASE_URL
  }
}
