/**
 * 图片上传工具函数
 */

// 支持的图片格式
const SUPPORTED_FORMATS = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']

// 最大文件大小 (5MB)
const MAX_FILE_SIZE = 5 * 1024 * 1024

/**
 * 验证图片文件
 * @param {File} file - 文件对象
 * @returns {Object} - {valid: boolean, error: string}
 */
export function validateImageFile(file) {
  if (!file) {
    return { valid: false, error: '请选择文件' }
  }

  // 验证文件格式
  if (!SUPPORTED_FORMATS.includes(file.type)) {
    return {
      valid: false,
      error: '仅支持JPG、PNG、GIF、WebP格式的图片，请上传指定格式'
    }
  }

  // 验证文件大小
  if (file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: '图片文件过大，请上传小于 5MB 的图片'
    }
  }

  return { valid: true, error: null }
}

/**
 * 将图片文件转换为Base64
 * @param {File} file - 文件对象
 * @returns {Promise<string>} - Base64字符串
 */
export function fileToBase64(file) {
  // 空值容错
  if (!file) {
    return Promise.reject(new Error('文件不能为空'))
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    // 成功回调
    reader.onload = (e) => resolve(e.target.result)
    // 失败回调（捕获具体错误）
    reader.onerror = (error) => reject(new Error(`文件转换失败：${error.message}`))
    // 读取为Base64
    reader.readAsDataURL(file)
  })
}

/**
 * 压缩图片（等比例缩放+质量压缩）
 * @param {File} file - 文件对象
 * @param {number} maxWidth - 最大宽度
 * @param {number} maxHeight - 最大高度
 * @param {number} quality - 质量 (0-1，值越高质量越好)
 * @returns {Promise<string>} - 压缩后的Base64字符串
 */
export function compressImage(file, maxWidth = 800, maxHeight = 800, quality = 0.8) {
  // 空值容错
  if (!file) {
    return Promise.reject(new Error('压缩文件不能为空'))
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      const img = new Image()
      // 跨域图片处理（避免canvas污染）
      img.crossOrigin = 'anonymous'

      // 图片加载成功
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas')
          let width = img.width
          let height = img.height

          // 等比例计算缩放尺寸（修复原逻辑只判断宽高比的问题）
          const scale = Math.min(maxWidth / width, maxHeight / height)
          // 仅当图片超过最大尺寸时缩放
          if (scale < 1) {
            width = width * scale
            height = height * scale
          }

          // 设置画布尺寸
          canvas.width = width
          canvas.height = height
          const ctx = canvas.getContext('2d')

          // 绘制图片（抗锯齿）
          ctx.imageSmoothingEnabled = true
          ctx.imageSmoothingQuality = 'high'
          ctx.drawImage(img, 0, 0, width, height)

          // 转换为Base64（兼容不同图片格式）
          const compressedBase64 = canvas.toDataURL(
              file.type || 'image/jpeg',
              Math.min(Math.max(quality, 0.1), 1) // 限制质量范围 0.1-1
          )
          resolve(compressedBase64)
        } catch (error) {
          reject(new Error(`图片压缩失败：${error.message}`))
        }
      }

      // 图片加载失败
      img.onerror = (error) => reject(new Error(`图片加载失败：${error.message}`))
      // 设置图片源
      img.src = e.target.result
    }

    // 文件读取失败
    reader.onerror = (error) => reject(new Error(`读取文件失败：${error.message}`))
    // 读取文件为Base64
    reader.readAsDataURL(file)
  })
}

/**
 * 根据宠物品种生成默认头像（emoji）
 * @param {string} breed - 品种名称
 * @returns {string} - 对应emoji字符串
 */
export function getDefaultPetAvatar(breed) {
  if (!breed) return '🐾' // 默认宠物图标

  const breedLower = breed.toLowerCase()
  // 匹配狗/犬类
  if (breedLower.includes('狗') || breedLower.includes('犬') || breedLower.includes('dog')) {
    return '🐶'
  }
  // 匹配猫/咪类
  if (breedLower.includes('猫') || breedLower.includes('咪') || breedLower.includes('cat')) {
    return '🐱'
  }
  // 匹配兔子
  if (breedLower.includes('兔') || breedLower.includes('rabbit')) {
    return '🐰'
  }
  // 匹配鸟类
  if (breedLower.includes('鸟') || breedLower.includes('bird')) {
    return '🐦'
  }
  // 匹配鱼类
  if (breedLower.includes('鱼') || breedLower.includes('fish')) {
    return '🐠'
  }
  // 匹配仓鼠
  if (breedLower.includes('仓鼠') || breedLower.includes('hamster')) {
    return '🐹'
  }
  // 其他宠物默认
  return '🐾'
}