/**
 * 全局 loading 配对守卫工具
 * 用于跟踪当前活跃的 uni.showLoading 次数，避免响应拦截器或页面兜底逻辑在未展示 loading 时重复调用 uni.hideLoading，
 * 消除微信小程序控制台「showLoading 与 hideLoading 必须配对使用」告警，同时兼容依赖请求层自动关闭 loading 的历史页面。
 *
 * @author Bulbasaur
 * @since 2026-12-10
 */

let activeLoadingCount = 0
let guardInstalled = false

/**
 * 安装 uni.showLoading / uni.hideLoading / uni.showToast 拦截器以维护活跃 loading 计数
 * 拦截器仅做状态同步，不拦截原始 API 执行，避免产生未处理的 Promise 拒绝
 */
export function installLoadingGuard() {
  if (guardInstalled || typeof uni === 'undefined' || typeof uni.addInterceptor !== 'function') {
    return
  }
  guardInstalled = true

  uni.addInterceptor('showLoading', {
    invoke() {
      // 微信小程序原生 showLoading 为单例弹窗，多次调用只需配对一次 hideLoading
      activeLoadingCount = 1
    },
  })

  uni.addInterceptor('hideLoading', {
    invoke() {
      activeLoadingCount = 0
    },
  })

  // 微信小程序中 showToast 与 showLoading 共用原生浮层，触发 showToast 会自动关闭已打开的 loading
  uni.addInterceptor('showToast', {
    invoke() {
      activeLoadingCount = 0
    },
  })
}

/**
 * 仅在当前存在未关闭的 loading 时调用 uni.hideLoading，保证与 showLoading 严格配对
 */
export function safeHideLoading() {
  if (activeLoadingCount <= 0) {
    return
  }
  try {
    uni.hideLoading()
  } catch (e) {
    activeLoadingCount = 0
  }
}

/**
 * 读取当前活跃的 loading 计数（供测试及排查使用）
 * @returns {number} 活跃 loading 数量
 */
export function getActiveLoadingCount() {
  return activeLoadingCount
}
