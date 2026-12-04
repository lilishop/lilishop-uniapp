import store from '@/store/index'
import config from '@/config/config.js'
import storage from './storage';
export default class SocketService {
  /**
   * 单例
   */
  static instance = null;
  static get Instance () {
    if (!this.instance) {
      this.instance = new SocketService();
    }
    return this.instance;
  }

  // 和服务端连接的socket对象
  ws = null;

  // 存储回调函数
  callBackMapping = {};

  // 标识是否连接成功
  connected = false;

  // 记录重试的次数
  sendRetryCount = 0;

  // 重新连接尝试的次数
  connectRetryCount = 0;

  // 重连定时器句柄，主动关闭时需清理
  reconnectTimer = null;

  // 是否已主动关闭连接，避免卸载后继续重连
  closed = false;

  //  定义连接服务器的方法
  connect () {
    this.closed = false;
    // 连接服务器（非 H5 端不存在 window.WebSocket，避免抛 ReferenceError）
    if (typeof window === 'undefined' || !window.WebSocket) {
      return console.log("当前环境不支持浏览器WebSocket");
    }
    this.ws = new window.WebSocket(config.baseWsUrl + '/' + storage.getAccessToken());
    // 连接成功的事件
    this.ws.onopen = () => {
      console.log("连接服务端成功");
      this.connected = true;
      // 重置重新连接的次数
      this.connectRetryCount = 0;
    };
    //  1.连接服务端失败
    //   2.当连接成功之后, 服务器关闭的情况(连接失败重连)
    this.ws.onclose = () => {
      console.log("连接服务端失败");
      this.connected = false;
      if (this.closed) return;
      this.connectRetryCount++;
      this.reconnectTimer = setTimeout(() => {
        this.reconnectTimer = null;
        if (!this.closed) this.connect();
      }, 500 * this.connectRetryCount);
    };
    // 得到服务端发送过来的数据
    this.ws.onmessage = (msg) => {
      // console.log(msg.data)
      this.registerCallBack(msg.data);
    };
  }
  // 回调函数的注册
  registerCallBack (callBack) {
    // console.log("回调函数的注册", callBack);
    this.callBackMapping = callBack;
  }

  // 主动关闭连接并清理重连定时器
  close () {
    this.closed = true;
    this.connected = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  // 取消某一个回调函数
  unRegisterCallBack (callBack) {
    console.log("取消某一个回调函数", callBack);
    this.callBackMapping = null;
  }

  // 发送数据的方法
  send (data) {
    // 判断此时此刻有没有连接成功
    if (this.connected) {
      this.sendRetryCount = 0;
      this.ws.send(data);
    } else {
      this.sendRetryCount++;
      setTimeout(() => {
        this.send(data);
      }, this.sendRetryCount * 500);
    }
  }
}
