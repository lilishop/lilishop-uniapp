/** SKU到货登记接口；作者 Bulbasaur；创建日期 2026-11-22。 */
import { http, Method } from '@/utils/request.js';

/** 查询当前会员登记。 */
export function getArrivalState(skuId) {
  return http.request({ url: `/members/arrival-notice/${encodeURIComponent(skuId)}`, method: Method.GET, needToken: true });
}
/** 提交站内信到货登记，不请求微信订阅授权。 */
export function registerArrival(skuId) {
  return http.request({ url: `/members/arrival-notice/${encodeURIComponent(skuId)}`, method: Method.POST, needToken: true, data: {} });
}
/** 幂等取消本人登记。 */
export function cancelArrival(skuId) {
  return http.request({ url: `/members/arrival-notice/${encodeURIComponent(skuId)}`, method: Method.DELETE, needToken: true });
}
