const {
  app,
  BrowserWindow,
  globalShortcut,
  MessageChannelMain,
  ipcMain,
  screen,
  Menu,
} = require("electron");
const path = require("path");

// Menu.setApplicationMenu(false);

app.commandLine.appendSwitch("enable-features", "SharedArrayBuffer");

// 避免垃圾回收导致窗口对象被销毁
let mainWindow = null;
let screenCount = 1;
const areaSize = {
  width: 1920,
  height: 1080,
};

/**
 * 创建应用窗口
 */
const createWindow = async () => {
  try {
    const screenList = screen.getAllDisplays();
    screenCount = screenList.length;

    const fullWidth = areaSize.width;
    const fullHeight = areaSize.height;

    mainWindow = new BrowserWindow({
      fullScreen: false,
      x: 0,
      y: 0,
      width: fullWidth,
      height: fullHeight,
      minWidth: fullWidth,
      webPreferences: {
        nodeIntegration: true,
        contextIsolation: false,
        preload: path.join(__dirname, "preload.js"), // 预加载脚本路径
      },
      frame: false,
      resizable: false,
      show: false,
      title: "Electron应用", // 窗口标题
    });

    // 配置MessageChannel双向通信
    setupMessageChannel();

    // 加载页面（开发环境加载本地服务器，生产环境加载打包后的HTML）
    await mainWindow.loadFile(path.join(__dirname, "index.html"));

    // 注册窗口事件监听
    setupWindowEventListeners();


    mainWindow.show();
    return mainWindow;
  } catch (error) {
    console.error("创建窗口失败:", error);
    throw error; // 向上传递错误，便于外层捕获
  }
};

/**
 * 配置MessageChannel双向通信
 */
const setupMessageChannel = () => {
  if (!mainWindow) return;

  ipcMain.handle("request-from-renderer", (event, someArgument) => {
    console.log("screen", screen.getAllDisplays());
    const message = someArgument.message;
    if (message === "开始双屏") {
      resizeWindow(areaSize.width * screenCount);
    } else {
      resizeWindow(areaSize.width);
    }

    console.log("someArgument ==>", someArgument);
    return message === "开始双屏" ? "宽屏模式" : "窄屏模式";
  });
};

function resizeWindow(newWidth) {
  if (mainWindow) {
    // 获取当前高度（保持高度不变）
    const [currentWidth, currentHeight] = mainWindow.getSize();
    // 只修改宽度，高度沿用当前值，第三个参数为是否启用动画（可选）
    mainWindow.setSize(newWidth, currentHeight, true);
  }
}

/**
 * 注册窗口事件监听器
 */
const setupWindowEventListeners = () => {
  if (!mainWindow) return;

  // 页面加载失败时触发
  mainWindow.webContents.on(
    "did-fail-load",
    (event, errorCode, errorDescription) => {
      console.error(`页面加载失败: ${errorDescription} (错误码: ${errorCode})`);
      // 可以在这里显示错误提示窗口
    }
  );

  // 页面崩溃时触发
  mainWindow.webContents.on("crashed", (event, killed) => {
    console.error(`页面${killed ? "被杀死" : "崩溃"}了`);
    // 可以在这里尝试重新加载页面
    if (!killed) mainWindow.reload();
  });

  // 窗口关闭时清理资源
  mainWindow.on("closed", () => {
    console.log("窗口已关闭");
    mainWindow = null; // 释放窗口引用
  });
};

/**
 * 注册全局快捷键
 */
const registerGlobalShortcuts = () => {
  // 注销已存在的快捷键（防止重复注册）
  globalShortcut.unregisterAll();

  // ESC键打开/关闭开发者工具
  const escRegistered = globalShortcut.register("ESC", () => {
    if (mainWindow) {
      if (mainWindow.webContents.isDevToolsOpened()) {
        mainWindow.webContents.closeDevTools();
      } else {
        mainWindow.webContents.openDevTools();
      }
    }
  });

  // Ctrl+R刷新页面（开发环境）
  globalShortcut.register("CommandOrControl+R", () => {
    if (mainWindow) mainWindow.reload();
  });

  if (!escRegistered) console.warn("ESC快捷键注册失败");
};

/**
 * 应用初始化
 */
const initApp = async () => {
  try {
    // 等待应用就绪
    await app.whenReady();

    // 注册全局快捷键
    registerGlobalShortcuts();

    // 创建主窗口
    await createWindow();

    // 处理macOS激活事件
    app.on("activate", async () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        await createWindow();
      }
    });

    // 处理应用退出前事件
    app.on("will-quit", () => {
      globalShortcut.unregisterAll(); // 注销所有快捷键
      console.log("应用即将退出，已清理资源");
    });
  } catch (error) {
    console.error("应用初始化失败:", error);
    app.quit(); // 初始化失败时退出应用
  }
};

// 处理窗口关闭事件（跨平台兼容）
app.on("window-all-closed", () => {
  // macOS上应用通常在用户 Cmd+Q 前保持活动状态
  if (process.platform !== "darwin") {
    app.quit();
  }
});

// 启动应用
initApp();

// 示例：添加IPC主进程处理函数（可根据需求扩展）
ipcMain.handle("app-get-version", () => {
  return app.getVersion();
});

ipcMain.handle("app-get-path", (event, name) => {
  return app.getPath(name);
});
