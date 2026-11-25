/** 独立抽奖活动、次数、积分费用与商品领奖接口。@author Bulbasaur @since 2026-11-14 */
import { http, Method } from '@/utils/request.js';
const base = '/promotion/lottery';
/** 查询有效活动和公开奖池。 */
export const listLottery = params => http.request({ url: base, method: Method.GET, needToken: true, params });
/** 查询北京时间当天的剩余次数。 */
export const lotteryChances = id => http.request({ url: `${base}/${id}/chances`, method: Method.GET, needToken: true });
/** 抽奖与结果确认共用请求号，重复请求返回原结果。 */
export const drawLottery = (id, requestId, expectedPoints) => http.request({ url: `${base}/${id}/draw`, method: Method.POST, needToken: true, params: { requestId, expectedPoints } });
/** 查询当前会员全部记录，包含未中奖。 */
export const lotteryRecords = params => http.request({ url: `${base}/records`, method: Method.GET, needToken: true, params });

/** 查询本人领奖、地址及物流状态。 */
export const lotteryClaimDetail = id => http.request({ url: base + '/claims/' + encodeURIComponent(id), method: Method.GET, needToken: true });
/** 提交本人地址并沿用普通下单的平台来源值，归属和期限由后端校验。 */
export const submitLotteryAddress = (id, addressId) => {
  let client = 'UNKNOWN';
  // #ifdef H5
  client = 'H5';
  // #endif
  // #ifdef MP-WEIXIN
  client = 'WECHAT_MP';
  // #endif
  // #ifdef APP-PLUS
  client = 'APP';
  // #endif
  return http.request({ url: base + '/claims/' + encodeURIComponent(id) + '/address', method: Method.PUT, needToken: true, params: { addressId, client } });
};
/** 本人确认已发货奖品收货，重复请求返回原结果。 */
export const receiveLotteryPrize = id => http.request({ url: base + '/claims/' + encodeURIComponent(id) + '/receive', method: Method.PUT, needToken: true });
