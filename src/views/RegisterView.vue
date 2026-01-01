<template>
  <div class="register-page">
    <!-- 注册卡片区域 -->
    <div class="register-container">
      <div class="register-card">
        <div class="card-header">
          <h2>用户注册</h2>
        </div>

        <!-- 注册表单 -->
        <form @submit.prevent="handleRegister" class="register-form">
          <div class="form-group">
            <label for="account">
              <span class="label-icon">👤</span>
              账号
            </label>
            <input 
              type="text" 
              id="account" 
              v-model="registerForm.account" 
              placeholder="请输入账号" 
              required
            />
          </div>
          
          <div class="form-group">
            <label for="username">
              <span class="label-icon">📋</span>
              用户名
            </label>
            <input 
              type="text" 
              id="username" 
              v-model="registerForm.username" 
              placeholder="请输入用户名" 
              required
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
              v-model="registerForm.password" 
              placeholder="请输入密码" 
              required
            />
          </div>
          
          <div class="form-group">
            <label for="confirmPassword">
              <span class="label-icon">🔒</span>
              确认密码
            </label>
            <input 
              type="password" 
              id="confirmPassword" 
              v-model="registerForm.confirmPassword" 
              placeholder="请确认密码" 
              required
            />
          </div>
          
          <div class="form-group">
            <label for="phone">
              <span class="label-icon">📞</span>
              联系电话
            </label>
            <input 
              type="tel" 
              id="phone" 
              v-model="registerForm.phone" 
              placeholder="请输入联系电话" 
              required
            />
          </div>
          
          <div class="form-group">
            <label for="email">
              <span class="label-icon">📧</span>
              邮箱
            </label>
            <input 
              type="email" 
              id="email" 
              v-model="registerForm.email" 
              placeholder="请输入邮箱" 
              required
            />
          </div>
          
          <div class="form-group">
            <label for="address">
              <span class="label-icon">📍</span>
              居住地址
            </label>
            <input 
              type="text" 
              id="address" 
              v-model="registerForm.address" 
              placeholder="请输入居住地址"
            />
          </div>
          
          <button type="submit" class="register-button" :disabled="isLoading">
            <span v-if="!isLoading">注 册</span>
            <span v-else>注册中...</span>
          </button>
          
          <div class="form-footer">
            <span>已有账号？</span>
            <router-link to="/login" class="login-link">立即登录</router-link>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { authAPI } from '../api/api.js'

const router = useRouter()
const isLoading = ref(false)
const registerForm = ref({
  account: '',
  username: '',
  password: '',
  confirmPassword: '',
  phone: '',
  email: '',
  address: ''
})

const handleRegister = async () => {
  // 验证两次密码是否一致
  if (registerForm.value.password !== registerForm.value.confirmPassword) {
    alert('两次输入的密码不一致，请重新输入')
    return
  }
  
  // 验证密码长度
  if (registerForm.value.password.length < 6) {
    alert('密码长度至少为6位')
    return
  }
  
  // 验证手机号格式
  const phoneRegex = /^1[3-9]\d{9}$/
  if (!phoneRegex.test(registerForm.value.phone)) {
    alert('请输入正确的手机号码')
    return
  }
  
  // 验证邮箱格式
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(registerForm.value.email)) {
    alert('请输入正确的邮箱地址')
    return
  }
  
  try {
    isLoading.value = true
    // 调用注册API
    const response = await authAPI.register({
      account: registerForm.value.account,
      userName: registerForm.value.username,
      password: registerForm.value.password,
      phone: registerForm.value.phone,
      email: registerForm.value.email,
      address: registerForm.value.address || ''
    })
    
    if (response.code === 200) {
      // 注册成功，跳转到登录页面
      alert('注册成功！请登录')
      router.push('/login')
    } else {
      alert(response.message || '注册失败')
    }
  } catch (error) {
    console.error('注册失败:', error)
    alert(error.message || '注册失败，请检查网络或输入信息')
  } finally {
    isLoading.value = false
  }
}
</script>

<style scoped>
/* 整体页面布局 */
.register-page {
  padding: 2rem;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: calc(100vh - 140px);
}

/* 注册容器 */
.register-container {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
}

/* 注册卡片 */
.register-card {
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

/* 表单样式 */
.register-form {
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
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.label-icon {
  font-size: 1rem;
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

/* 注册按钮 */
.register-button {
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

.register-button:hover:not(:disabled) {
  background-color: #45a049;
}

.register-button:active:not(:disabled) {
  transform: translateY(1px);
}

.register-button:disabled {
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

.login-link {
  color: #4CAF50;
  text-decoration: none;
  font-weight: 600;
  margin-left: 0.25rem;
  transition: color 0.3s ease;
}

.login-link:hover {
  color: #45a049;
  text-decoration: underline;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .register-container {
    padding: 1rem;
  }

  .register-card {
    padding: 1.5rem;
  }

  .card-header h2 {
    font-size: 1.25rem;
  }
}

@media (max-width: 480px) {
  .register-card {
    padding: 1.25rem;
  }
}
</style>