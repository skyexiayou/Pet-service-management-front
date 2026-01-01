/**
 * 宠物图片本地存储工具
 * 使用localStorage存储宠物ID与图片的映射关系
 */

const STORAGE_KEY = 'pet_images'

/**
 * 获取所有宠物图片映射
 * @returns {Object.<string|number, string>} - 格式：{petId: imageBase64}
 */
export function getAllPetImages() {
  try {
    const data = localStorage.getItem(STORAGE_KEY)
    // 校验JSON格式合法性，避免解析失败
    return data ? (JSON.parse(data) || {}) : {}
  } catch (e) {
    console.error('获取宠物图片失败:', e)
    return {}
  }
}

/**
 * 获取指定宠物的图片
 * @param {number|string} petId - 宠物ID
 * @returns {string|null} - 图片Base64字符串或null
 */
export function getPetImage(petId) {
  if (!petId) return null // 新增：空ID直接返回null，避免无效查询
  const images = getAllPetImages()
  return images[petId] || null
}

/**
 * 保存宠物图片
 * @param {number|string} petId - 宠物ID
 * @param {string} imageBase64 - 图片Base64字符串
 * @returns {boolean} - 保存是否成功
 */
export function savePetImage(petId, imageBase64) {
  // 入参校验
  if (!petId || !imageBase64) {
    console.warn('宠物ID或图片Base64不能为空')
    return false
  }

  try {
    const images = getAllPetImages()
    images[petId] = imageBase64
    localStorage.setItem(STORAGE_KEY, JSON.stringify(images))
    return true
  } catch (e) {
    console.error('保存宠物图片失败:', e)
    // 处理localStorage容量不足的情况
    if (e.name === 'QuotaExceededError') {
      console.warn('localStorage存储已满，清理旧图片后重试')
      clearOldImages() // 清理超出50条的旧图片
      // 再次尝试保存
      try {
        const images = getAllPetImages()
        images[petId] = imageBase64
        localStorage.setItem(STORAGE_KEY, JSON.stringify(images))
        return true
      } catch (e2) {
        console.error('清理旧图片后仍无法保存:', e2)
        return false
      }
    }
    return false
  }
}

/**
 * 删除指定宠物的图片
 * @param {number|string} petId - 宠物ID
 * @returns {boolean} - 删除是否成功
 */
export function deletePetImage(petId) {
  if (!petId) {
    console.warn('宠物ID不能为空')
    return false
  }

  try {
    const images = getAllPetImages()
    delete images[petId]
    localStorage.setItem(STORAGE_KEY, JSON.stringify(images))
    return true
  } catch (e) {
    console.error('删除宠物图片失败:', e)
    return false
  }
}

/**
 * 清空所有宠物图片
 * @returns {boolean} - 清空是否成功
 */
export function clearAllPetImages() {
  try {
    localStorage.removeItem(STORAGE_KEY)
    return true
  } catch (e) {
    console.error('清空宠物图片失败:', e)
    return false
  }
}

/**
 * 清理旧图片（保留最新50条）
 * 私有方法，仅内部调用
 */
function clearOldImages() {
  try {
    const images = getAllPetImages()
    const keys = Object.keys(images)
    // 仅当数量超过50时清理，保留最后50条（最新的）
    if (keys.length > 50) {
      const keysToDelete = keys.slice(0, keys.length - 50) // 截取前N条旧数据
      keysToDelete.forEach(key => delete images[key])
      localStorage.setItem(STORAGE_KEY, JSON.stringify(images))
      console.log(`清理了${keysToDelete.length}条旧宠物图片`)
    }
  } catch (e) {
    console.error('清理旧图片失败:', e)
  }
}

/**
 * 为宠物列表添加本地图片字段
 * @param {Array<Object>} pets - 宠物列表（需包含petId字段）
 * @returns {Array<Object>} - 新增localImage字段的宠物列表
 */
export function addImagesToList(pets) {
  if (!Array.isArray(pets)) {
    console.warn('传入的宠物列表不是数组类型')
    return pets
  }

  const images = getAllPetImages()
  return pets.map(pet => ({
    ...pet,
    localImage: pet.petId ? images[pet.petId] || null : null
  }))
}

/**
 * 根据品种获取默认emoji头像
 * @param {string} breed - 宠物品种
 * @returns {string} - 对应emoji
 */
export function getDefaultAvatar(breed) {
  if (!breed) return '🐾' // 默认宠物爪印

  const breedLower = breed.toLowerCase()

  // 猫咪品种
  if (breedLower.includes('布偶') || breedLower.includes('布拉多尔')) return '🐱'
  if (breedLower.includes('暹罗') || breedLower.includes('泰国') || breedLower.includes('东奇尼')) return '🐈'
  if (breedLower.includes('橘猫') || breedLower.includes('橘') || breedLower.includes('虎斑')) return '🐈‍⬛'
  if (breedLower.includes('英短') || breedLower.includes('英国短毛') || breedLower.includes('蓝猫')) return '🐱'

  // 狗狗品种
  if (breedLower.includes('金毛') || breedLower.includes('黄金') || breedLower.includes('巡回')) return '🐶'
  if (breedLower.includes('泰迪') || breedLower.includes('贵宾') || breedLower.includes('卷毛')) return '🐩'
  if (breedLower.includes('哈士奇') || breedLower.includes('二哈') || breedLower.includes('雪橇')) return '🐺'
  if (breedLower.includes('柯基') || breedLower.includes('威尔士')) return '🐶'
  if (breedLower.includes('柴犬') || breedLower.includes('秋田')) return '🦮'

  // 其他宠物
  if (breedLower.includes('兔')) return '🐰'
  if (breedLower.includes('鸟') || breedLower.includes('鹦鹉')) return '🐦'
  if (breedLower.includes('鱼')) return '🐠'
  if (breedLower.includes('仓鼠') || breedLower.includes('鼠')) return '🐹'
  if (breedLower.includes('龟') || breedLower.includes('乌龟')) return '🐢'

  return '🐾' // 兜底emoji
}