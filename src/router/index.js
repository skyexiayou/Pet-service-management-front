import { createRouter, createWebHistory } from 'vue-router'

// 导入视图组件
const HomeView = () => import('../views/HomeView.vue')
const PetProfileView = () => import('../views/PetProfileView.vue')
const AppointmentView = () => import('../views/AppointmentView.vue')
const FosterView = () => import('../views/FosterView.vue')
const MedicalView = () => import('../views/MedicalView.vue')
const OrderView = () => import('../views/OrderView.vue')
const UserCenterView = () => import('../views/UserCenterView.vue')
const LoginView = () => import('../views/LoginView.vue')
const RegisterView = () => import('../views/RegisterView.vue')

// 新添加的视图组件
const GroomingView = () => import('../views/GroomingView.vue')
const ProductsView = () => import('../views/ProductsView.vue')
const LeaveApplicationsView = () => import('../views/LeaveApplicationsView.vue')
const AppointmentsView = () => import('../views/AppointmentsView.vue')
const CartView = () => import('../views/CartView.vue')
const ReportView = () => import('../views/ReportView.vue')

const routes = [
  {
    path: '/',
    name: 'home',
    component: HomeView
  },
  {
    path: '/pet-profile',
    name: 'petProfile',
    component: PetProfileView,
    meta: { requiresAuth: true }
  },
  {
    path: '/appointment',
    name: 'appointment',
    component: AppointmentView,
    meta: { requiresAuth: true }
  },
  {
    path: '/foster',
    name: 'foster',
    component: FosterView,
    meta: { requiresAuth: true }
  },
  {
    path: '/medical',
    name: 'medical',
    component: MedicalView,
    meta: { requiresAuth: true }
  },
  {
    path: '/grooming',
    name: 'grooming',
    component: GroomingView,
    meta: { requiresAuth: true }
  },
  {
    path: '/products',
    name: 'products',
    component: ProductsView,
    meta: { requiresAuth: true }
  },
  {
    path: '/cart',
    name: 'cart',
    component: CartView,
    meta: { requiresAuth: true }
  },
  {
    path: '/appointments',
    name: 'appointments',
    component: AppointmentsView,
    meta: { requiresAuth: true }
  },
  {
    path: '/orders',
    name: 'orders',
    component: OrderView,
    meta: { requiresAuth: true }
  },
  {
    path: '/user-center',
    name: 'userCenter',
    component: UserCenterView,
    meta: { requiresAuth: true }
  },
  {
    path: '/leave-applications',
    name: 'leaveApplications',
    component: LeaveApplicationsView,
    meta: { requiresAuth: true, requiresAdmin: true } // 仅管理员可访问
  },
  {
    path: '/report',
    name: 'report',
    component: ReportView,
    meta: { requiresAuth: true, requiresAdmin: true } // 仅管理员可访问
  },
  {
    path: '/login',
    name: 'login',
    component: LoginView
  },
  {
    path: '/register',
    name: 'register',
    component: RegisterView
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  // 检查路由是否需要认证
  if (to.matched.some(record => record.meta.requiresAuth)) {
    // 检查是否已登录
    const token = localStorage.getItem('token')
    if (!token) {
      // 未登录，跳转到登录页面
      alert('请先登录')
      next({ name: 'login' })
      return
    }
    
    // 获取用户信息
    const userInfo = localStorage.getItem('userInfo')
    let userRole = 'user'
    if (userInfo) {
      try {
        const user = JSON.parse(userInfo)
        userRole = user.role || 'user'
      } catch (e) {
        console.error('解析用户信息失败:', e)
      }
    }
    
    // 检查是否需要管理员权限
    if (to.matched.some(record => record.meta.requiresAdmin)) {
      if (userRole !== 'admin') {
        // 不是管理员，跳转到首页
        alert('权限不足，仅管理员可访问')
        next({ name: 'home' })
        return
      }
    }
    
    // 检查购物车页面 - 管理员不能访问
    if (to.name === 'cart' && userRole === 'admin') {
      alert('管理员账号无法访问购物车')
      next({ name: 'home' })
      return
    }
    
    // 已登录且权限符合，继续访问
    next()
  } else {
    // 不需要认证的路由，直接访问
    next()
  }
})

export default router