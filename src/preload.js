const { contextBridge, ipcRenderer } = require("electron");

window.electronAPI = {
    onMainMessage: (callback) => {
      // 监听主进程发送的 'main-process-message' 事件
      ipcRenderer.on("main-process-message", (event, data) => {
        callback(data); // 将数据传递给网页
      });
    },
    // 向主进程发送请求并获取返回结果
    sendToMain: (data) => {
      // 调用主进程的 'request-from-renderer' 处理函数
      return ipcRenderer.invoke("request-from-renderer", data);
    },
};



// console.log('test')
// // 通过 contextBridge 向网页的 window 对象注入安全的通信接口
// contextBridge.exposeInMainWorld("electronAPI", {
//   // 接收主进程主动发送的信息（定义回调函数）
//   onMainMessage: (callback) => {
//     // 监听主进程发送的 'main-process-message' 事件
//     ipcRenderer.on("main-process-message", (event, data) => {
//       callback(data); // 将数据传递给网页
//     });
//   },
//   // 向主进程发送请求并获取返回结果
//   sendToMain: (data) => {
//     // 调用主进程的 'request-from-renderer' 处理函数
//     return ipcRenderer.invoke("request-from-renderer", data);
//   },
// });
