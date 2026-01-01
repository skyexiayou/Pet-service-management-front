<template>
  <div class="login-page">
    <!-- 登录卡片区域 -->
    <div class="login-container">
      <div class="login-card">
        <div class="card-header">
          <h2>用户登录</h2>
        </div>

        <!-- 登录类型选择 -->
        <div class="login-type-tabs">
          <label 
            :class="['tab-label', { active: loginForm.userType === 'client' }]"
          >
            <input 
              type="radio" 
              name="userType" 
              value="client" 
              v-model="loginForm.userType"
              checked
            >
            <span>客户端登录</span>
          </label>
        </div>

        <!-- 登录表单 -->
        <form @submit.prevent="handleLogin" class="login-form">
          <div class="form-group">
            <label for="username">
              <span class="label-icon">👤</span>
              账号
            </label>
            <input 
              type="text" 
              id="username" 
              v-model="loginForm.username" 
              placeholder="请输入用户名"
              required
              autocomplete="username"
            />
          </div>

          <div class="form-group">
            <label for="password">
              <span class="label-icon">🔒</span>
              密码
            </label>
            <input 
              type="password" 
              id="password" 
              v-model="loginForm.password" 
              placeholder="请输入密码" 
              required
              autocomplete="current-password"
            />
          </div>

          <div class="form-group">
            <label for="captcha">
              <span class="label-icon">🔐</span>
              验证码
            </label>
            <div class="captcha-row">
              <input 
                type="text" 
                id="captcha" 
                v-model="loginForm.captchaCode" 
                placeholder="请输入验证码" 
                required
                maxlength="4"
                class="captcha-input"
              />
              <div 
                class="captcha-box" 
                @click="refreshCaptcha" 
                title="点击刷新验证码"
              >
                <img 
                  v-if="captchaImage" 
                  :src="captchaImage" 
                  alt="验证码" 
                  class="captcha-img"
                />
                <div v-else class="captcha-placeholder">
                  <span>加载中...</span>
                </div>
              </div>
            </div>
            <p v-if="captchaError" class="error-tip">{{ captchaError }}</p>
          </div>

          <button type="submit" class="login-button" :disabled="isLoading">
            <span v-if="!isLoading">登 录</span>
            <span v-else>登录中...</span>
          </button>

          <div class="form-footer">
            <span>还没有账号？</span>
            <router-link to="/register" class="register-link">立即注册</router-link>
          </div>
        </form>
      </div>
    </div>

    <!-- 页面底部 -->
   
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { authAPI } from '../api/api.js'

const router = useRouter()
const loginForm = ref({
  username: '',
  password: '',
  captchaCode: '',
  captchaToken: ''
})

const captchaImage = ref('')
const captchaError = ref('')
const isLoading = ref(false)

// 获取验证码
const getCaptcha = async () => {
  try {
    captchaError.value = ''
    console.log('开始获取验证码...')
    
    const response = await authAPI.getCaptcha()
    console.log('验证码API响应:', response)
    
    if (response && response.code === 200 && response.data) {
      // 保存验证码token
      loginForm.value.captchaToken = response.data.captchaToken
      // 设置验证码图片（后端已包含data:image/png;base64,前缀）
      captchaImage.value = response.data.captchaImage
      console.log('✓ 验证码获取成功')
      console.log('  Token:', response.data.captchaToken)
      console.log('  图片前缀:', response.data.captchaImage.substring(0, 30) + '...')
    } else {
      throw new Error(response?.message || '验证码加载失败')
    }
  } catch (error) {
    captchaError.value = '验证码加载失败，请点击刷新'
    console.error('✗ 获取验证码失败:', error)
    console.error('  错误详情:', error.message)
  }
}

// 刷新验证码
const refreshCaptcha = async () => {
  loginForm.value.captchaCode = ''
  captchaImage.value = '' // 清空当前图片，显示加载状态
  await getCaptcha()
}

// 处理登录
const handleLogin = async () => {
  try {
    isLoading.value = true
    
    // 验证验证码是否已获取
    if (!loginForm.value.captchaToken) {
      captchaError.value = '请先获取验证码'
      await getCaptcha()
      return
    }
    
    // 验证验证码是否已输入
    if (!loginForm.value.captchaCode || loginForm.value.captchaCode.trim() === '') {
      captchaError.value = '请输入验证码'
      return
    }
    
    console.log('提交登录请求:', {
      account: loginForm.value.username,
      captchaToken: loginForm.value.captchaToken,
      captchaCode: loginForm.value.captchaCode
    })
    
    // 调用登录API
    const response = await authAPI.login({
      account: loginForm.value.username,
      password: loginForm.value.password,
      captchaToken: loginForm.value.captchaToken,
      captchaCode: loginForm.value.captchaCode
    })
    
    if (response.code === 200 && response.data) {
      // 登录成功，保存token和用户信息
      const token = response.data.token
      localStorage.setItem('token', token)
      
      // 获取用户信息并保存
      const userInfo = {
        username: response.data.userName || loginForm.value.username,
        role: response.data.isAdmin === 1 ? 'admin' : 'user',
        userId: response.data.userId || null,
        isAdmin: response.data.isAdmin === 1,
        empId: response.data.empId || null
      }
      localStorage.setItem('userInfo', JSON.stringify(userInfo))
      
      console.log('登录成功，跳转到首页')
      // 跳转到首页
      alert('登录成功！')
      router.push('/')
    } else {
      // 登录失败
      const errorMsg = response.message || '登录失败'
      alert(errorMsg)
      console.error('登录失败:', response)
      
      // 如果是验证码错误，自动刷新验证码
      if (response.code === 5) {
        captchaError.value = '验证码错误'
        await refreshCaptcha()
      }
    }
  } catch (error) {
    console.error('登录失败:', error)
    const errorMsg = error.message || '登录失败，请检查网络或账号密码'
    alert(errorMsg)
    
    // 如果错误消息包含验证码相关信息，刷新验证码
    if (errorMsg.includes('验证码')) {
      captchaError.value = errorMsg
      await refreshCaptcha()
    }
  } finally {
    isLoading.value = false
  }
}

// 页面加载时获取验证码
onMounted(() => {
  getCaptcha()
})
</script>

<style scoped>
/* 整体页面布局 */
.login-page {
  padding: 2rem;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: calc(100vh - 140px);
}

/* 登录容器 */
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
}

/* 登录卡片 */
.login-card {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  padding: 2rem;
  width: 100%;
  max-width: 420px;
}

/* 卡片头部 */
.card-header {
  text-align: center;
  margin-bottom: 1.5rem;
}

.card-header h2 {
  color: #4CAF50;
  font-size: 1.5rem;
  font-weight: 700;
  margin: 0;
}

/* 登录类型标签页 */
.login-type-tabs {
  display: flex;
  gap: 1.5rem;
  margin-bottom: 1.5rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid #e0e0e0;
}

.tab-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #666;
  font-size: 0.95rem;
  font-weight: 500;
  cursor: pointer;
  padding: 0.5rem 0;
  transition: all 0.3s ease;
}

.tab-label.active {
  color: #4CAF50;
  font-weight: 600;
}

.tab-label input[type="radio"] {
  accent-color: #4CAF50;
}

/* 表单样式 */
.login-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.form-group label {
  color: #333;
  font-size: 0.9rem;
  font-weight: 500;
  text-align: left;
}

.form-group input {
  width: 100%;
  padding: 0.875rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 0.95rem;
  transition: all 0.3s ease;
  box-sizing: border-box;
}

.form-group input:focus {
  outline: none;
  border-color: #4CAF50;
  box-shadow: 0 0 0 2px rgba(76, 175, 80, 0.1);
}

.form-group input::placeholder {
  color: #999;
}

/* 验证码行 */
.captcha-row {
  display: flex;
  gap: 1rem;
  align-items: stretch;
}

.captcha-input {
  flex: 1;
}

.captcha-box {
  width: 120px;
  height: 42px;
  border: 1px solid #ddd;
  border-radius: 4px;
  cursor: pointer;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f9f9f9;
  transition: all 0.3s ease;
}

.captcha-box:hover {
  border-color: #4CAF50;
  background: #f0f9f0;
}

.captcha-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.captcha-placeholder {
  color: #95a5a6;
  font-size: 0.85rem;
  text-align: center;
}

.error-tip {
  color: #e74c3c;
  font-size: 0.85rem;
  margin: 0;
  padding-left: 0.25rem;
}

/* 登录按钮 */
.login-button {
  width: 100%;
  padding: 0.875rem;
  background-color: #4CAF50;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  margin-top: 0.5rem;
}

.login-button:hover:not(:disabled) {
  background-color: #45a049;
}

.login-button:active:not(:disabled) {
  transform: translateY(1px);
}

.login-button:disabled {
  background-color: #bdc3c7;
  cursor: not-allowed;
}

/* 表单底部 */
.form-footer {
  text-align: center;
  margin-top: 1rem;
  color: #666;
  font-size: 0.9rem;
}

.register-link {
  color: #4CAF50;
  text-decoration: none;
  font-weight: 600;
  margin-left: 0.25rem;
  transition: color 0.3s ease;
}

.register-link:hover {
  color: #45a049;
  text-decoration: underline;
}

/* 页面底部 */
.login-footer {
  padding: 1rem;
  text-align: center;
  color: #666;
  font-size: 0.85rem;
  background-color: #f0f0f0;
  border-top: 1px solid #e0e0e0;
}

.login-footer p {
  margin: 0;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .login-header {
    padding: 1rem;
  }

  .system-title {
    font-size: 1.25rem;
  }

  .nav-links {
    gap: 1rem;
  }

  .nav-link {
    font-size: 0.9rem;
  }

  .login-container {
    padding: 1rem;
  }

  .login-card {
    padding: 1.5rem;
  }

  .card-header h2 {
    font-size: 1.25rem;
  }
}

@media (max-width: 480px) {
  .login-header {
    padding: 0.75rem;
  }

  .system-title {
    font-size: 1.1rem;
  }

  .nav-links {
    gap: 0.75rem;
  }

  .nav-link {
    font-size: 0.85rem;
  }

  .login-card {
    padding: 1.25rem;
  }

  .login-type-tabs {
    gap: 1rem;
  }

  .captcha-row {
    flex-direction: column;
  }

  .captcha-box {
    width: 100%;
    height: 50px;
  }
}
</style>