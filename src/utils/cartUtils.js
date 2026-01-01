/**
 * 购物车工具函数
 * 使用localStorage存储购物车数据，按用户ID隔离
 */

const CART_KEY_PREFIX = 'cart_'

/**
 * 获取购物车存储键
 * @param {number|string} userId - 用户ID（支持数字/字符串类型）
 * @returns {string} 存储键
 */
const getCartKey = (userId) => {
  // 兼容userId为字符串的情况，过滤非法字符
  const validUserId = String(userId).replace(/\D/g, '')
  return `${CART_KEY_PREFIX}${validUserId}`
}

/**
 * 获取购物车商品列表
 * @param {number|string} userId - 用户ID
 * @returns {Array} 购物车商品列表（空数组表示无数据/异常）
 */
export const getCartItems = (userId) => {
  // 校验用户ID有效性
  if (!userId || String(userId).replace(/\D/g, '') === '') return []

  try {
    const cartKey = getCartKey(userId)
    const cartData = localStorage.getItem(cartKey)
    // 校验JSON格式有效性
    const parsedData = cartData ? JSON.parse(cartData) : []
    // 确保返回数组类型
    return Array.isArray(parsedData) ? parsedData : []
  } catch (error) {
    console.error('获取购物车数据失败:', error)
    return []
  }
}

/**
 * 保存购物车商品列表到localStorage
 * @param {number|string} userId - 用户ID
 * @param {Array} items - 购物车商品列表
 */
const saveCartItems = (userId, items) => {
  // 校验用户ID和数据类型
  if (!userId || !Array.isArray(items)) return

  try {
    const cartKey = getCartKey(userId)
    // 过滤无效商品项（避免存储空数据）
    const validItems = items.filter(item =>
        item && item.itemId && item.itemType && item.refId
    )
    localStorage.setItem(cartKey, JSON.stringify(validItems))
  } catch (error) {
    console.error('保存购物车数据失败:', error)
  }
}

/**
 * 添加商品到购物车
 * @param {number|string} userId - 用户ID
 * @param {Object} item - 购物车商品项
 * @param {string} item.itemType - 类型: product(商品)/service(服务)
 * @param {number|string} item.refId - 关联ID(商品ID/预约ID)
 * @param {string} item.itemName - 商品名称
 * @param {number} item.unitPrice - 单价（>=0）
 * @param {number} [item.quantity=1] - 数量（默认1，>=1）
 * @param {number|string} item.storeId - 门店ID
 * @returns {boolean} 是否添加成功
 */
export const addToCart = (userId, item) => {
  // 基础参数校验
  if (!userId || !item) return false

  // 校验商品项必填字段
  const requiredFields = ['itemType', 'refId', 'itemName', 'unitPrice', 'storeId']
  const hasRequiredField = requiredFields.every(field =>
      item[field] !== undefined && item[field] !== ''
  )
  if (!hasRequiredField) {
    console.error('添加购物车失败：商品缺少必填字段')
    return false
  }

  // 校验单价和数量有效性
  const unitPrice = Number(item.unitPrice) || 0
  const quantity = Math.max(Number(item.quantity) || 1, 1) // 数量至少为1
  if (unitPrice < 0) {
    console.error('添加购物车失败：单价不能为负数')
    return false
  }

  try {
    const items = getCartItems(userId)
    // 生成唯一商品ID（类型+关联ID）
    const itemId = `${item.itemType}_${item.refId}`

    // 检查商品是否已存在
    const existingIndex = items.findIndex(i => i.itemId === itemId)

    if (existingIndex >= 0) {
      // 已存在，累加数量
      items[existingIndex].quantity = Math.max(
          items[existingIndex].quantity + quantity,
          1
      )
    } else {
      // 不存在，新增商品项
      items.push({
        itemId,
        itemType: item.itemType,
        refId: item.refId,
        itemName: item.itemName.trim(),
        unitPrice: unitPrice,
        quantity: quantity,
        storeId: item.storeId,
        addTime: new Date().toISOString() // 添加时间（ISO格式）
      })
    }

    saveCartItems(userId, items)
    return true
  } catch (error) {
    console.error('添加到购物车失败:', error)
    return false
  }
}

/**
 * 更新购物车商品数量
 * @param {number|string} userId - 用户ID
 * @param {string} itemId - 商品ID（格式：itemType_refId）
 * @param {number} quantity - 目标数量（<=0 则删除该商品）
 * @returns {boolean} 是否更新成功
 */
export const updateCartItem = (userId, itemId, quantity) => {
  // 基础参数校验
  if (!userId || !itemId) return false

  try {
    const items = getCartItems(userId)
    const targetIndex = items.findIndex(i => i.itemId === itemId)

    if (targetIndex >= 0) {
      const targetQuantity = Number(quantity) || 0
      if (targetQuantity <= 0) {
        // 数量为0，删除商品
        items.splice(targetIndex, 1)
      } else {
        // 更新数量（确保为正整数）
        items[targetIndex].quantity = Math.floor(targetQuantity)
      }
      saveCartItems(userId, items)
      return true
    }
    console.warn('更新购物车失败：未找到指定商品', itemId)
    return false
  } catch (error) {
    console.error('更新购物车商品失败:', error)
    return false
  }
}

/**
 * 从购物车移除商品
 * @param {number|string} userId - 用户ID
 * @param {string} itemId - 商品ID
 * @returns {boolean} 是否移除成功
 */
export const removeFromCart = (userId, itemId) => {
  // 基础参数校验
  if (!userId || !itemId) return false

  try {
    const items = getCartItems(userId)
    const targetIndex = items.findIndex(i => i.itemId === itemId)

    if (targetIndex >= 0) {
      items.splice(targetIndex, 1)
      saveCartItems(userId, items)
      return true
    }
    console.warn('移除购物车失败：未找到指定商品', itemId)
    return false
  } catch (error) {
    console.error('移除购物车商品失败:', error)
    return false
  }
}

/**
 * 清空购物车
 * @param {number|string} userId - 用户ID
 * @returns {boolean} 是否清空成功
 */
export const clearCart = (userId) => {
  // 校验用户ID有效性
  if (!userId || String(userId).replace(/\D/g, '') === '') return false

  try {
    const cartKey = getCartKey(userId)
    localStorage.removeItem(cartKey)
    return true
  } catch (error) {
    console.error('清空购物车失败:', error)
    return false
  }
}

/**
 * 获取购物车总金额
 * @param {number|string} userId - 用户ID
 * @returns {number} 总金额（保留2位小数，0表示无数据）
 */
export const getCartTotal = (userId) => {
  const items = getCartItems(userId)
  const total = items.reduce((sum, item) => {
    // 校验单价和数量有效性，避免NaN
    const price = Number(item.unitPrice) || 0
    const qty = Number(item.quantity) || 0
    return sum + (price * qty)
  }, 0)
  // 保留2位小数（金额规范）
  return Math.round(total * 100) / 100
}

/**
 * 获取购物车商品总数（按数量累加）
 * @param {number|string} userId - 用户ID
 * @returns {number} 商品总数（0表示无数据）
 */
export const getCartCount = (userId) => {
  const items = getCartItems(userId)
  return items.reduce((count, item) => {
    // 确保数量为正整数
    const qty = Math.max(Number(item.quantity) || 0, 0)
    return count + qty
  }, 0)
}

/**
 * 按类型筛选获取购物车商品
 * @param {number|string} userId - 用户ID
 * @param {string} itemType - 类型: product(商品)/service(服务)
 * @returns {Array} 对应类型的商品列表
 */
export const getCartItemsByType = (userId, itemType) => {
  // 校验类型参数
  if (!itemType) return []

  const items = getCartItems(userId)
  return items.filter(item => item.itemType === itemType)
}

/**
 * 清空指定类型的购物车商品
 * @param {number|string} userId - 用户ID
 * @param {string} itemType - 类型: product(商品)/service(服务)
 * @returns {boolean} 是否清空成功
 */
export const clearCartByType = (userId, itemType) => {
  // 基础参数校验
  if (!userId || !itemType) return false

  try {
    const items = getCartItems(userId)
    // 过滤掉指定类型的商品
    const filteredItems = items.filter(item => item.itemType !== itemType)
    saveCartItems(userId, filteredItems)
    return true
  } catch (error) {
    console.error('清空指定类型购物车失败:', error)
    return false
  }
}

// 导出默认对象（兼容按需导入和整体导入）
export default {
  getCartItems,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
  getCartTotal,
  getCartCount,
  getCartItemsByType,
  clearCartByType
}