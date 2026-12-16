# DDL — 华为端计划日历

[English](README.en.md) | 简体中文

**一个完全离线、无账号、无广告的 75 天计划日历 APK。**  
为华为 nova 10 / HarmonyOS 4.2 的竖屏使用场景设计，界面采用英文 + emoji；打开即用，所有数据只保存在手机本地。

<p align="center">
  <img src="docs/icon-preview.png" width="500" alt="DDL 启动图标">
</p>

## 为什么做 DDL

我想在 2027 年 2 月 28 日之前肝完手头的 DDL，于是给自己做了个计划日历，也叫 **DDL**。打开手机就能看到哪天有事、还剩几天，以及今天该先做什么。为了肝完 DDL，我先给自己加了一个 DDL。

## 下载

- **安装包（v1.0.1）**：[DDL-v1.0.1.apk](https://github.com/Orlando0206/ddl-study-calendar/releases/download/v1.0.1/DDL-v1.0.1.apk)
- **SHA-256**：`80626f07de6a048ffc94e3020edce26727c873442e500187c3cbd7de6c7650ed`
- **校验文件**：[dist/SHA256SUMS.txt](dist/SHA256SUMS.txt)
- **应用名 / 桌面名称**：DDL
- **包名**：`com.orlando.studycalendar`
- **适用设备**：华为 nova 10（HarmonyOS 4.2.0.199）；Android 8.0 及以上
- **版本**：1.0.1

这是本地安装包，不是应用商店版本。安装时系统可能提示“未经应用市场验证”，属于正常现象；应用没有申请联网权限，安装后不需要电脑、服务器或网络。

### 安装

1. 将 APK 通过数据线、华为分享或文件传输助手发送到手机。
2. 在手机“文件管理”里点击 APK。
3. 如系统提示“未知来源”，允许文件管理安装应用。
4. 安装完成后打开 **DDL**；桌面上会出现应用图标。

> HarmonyOS NEXT / HarmonyOS 5 及以上的部分系统版本默认不安装 Android APK；本项目针对 HarmonyOS 4.2 及 Android 8.0+。

## 功能

### 一屏日历

- 固定日期范围：**2026-12-16 — 2027-02-28**，共 75 天。
- 一周从周日开始（`SUN` 到 `SAT`），完整显示 12 行日期。
- 左上角标题 `DDL`；右上角同时显示手机当前时间（如 `09:30am`）和倒计时 `⏳ 75`。
- 当天只在日历格中高亮，不再使用单独的 “today” 标签。
- 主界面不滚动、不拖动，避免误触和卡顿；内容自适应竖屏高度。
- 点击任意日期打开编辑面板。

### 日期标记与备注

- `○ ✅`：按计划执行（On track）。
- `△ ⏸️`：搁置（Postponed）。
- `〰 📝`：重要事项与备注，可与 ○ / △ 同时存在。
- ○ 与 △ 互斥；再次点击当前选项可取消。
- 圆圈和三角形完整包住日期数字；波浪线在数字下方。
- 备注可输入最多 300 个字符；备注区域只在 `〰` 打开时可编辑。
- 界面上的标签只显示 emoji，不显示文字；标签含义只用于无障碍朗读和文档说明。
- 每个备注最多选一个标签，默认 `📌`：

| 标签 | 含义 | 波浪线 / 角标颜色 |
| :---: | --- | --- |
| 🚗 | license / 驾照相关 | 蓝色 `#2867E8` |
| 🏥 | hospital / 医院相关 | 红色 `#D7463B` |
| 💞 | companion / 陪伴相关 | 紫色 `#7A4DD8` |
| 📌 | other / 其他（默认） | 绿色 `#1C9B55` |

- 有实际备注文字时，日期右上角显示所选标签 emoji 和同色小点。
- 只打开了 `〰` 但没有写备注时，不显示右上角 emoji。
- 关闭 `〰` 会隐藏该日期的标签、备注和角标，但不会删除数据；重新打开会恢复。

### 倒计时、任务计数与 Avg

- 倒计时包含当天：
  - 2026-12-16 → 75
  - 2026-12-17 → 74
  - 2027-02-28 → 1
  - 2027-02-28 之后 → 0
- 时间按手机本地时间显示为 12 小时制（例如 `09:30am`），每分钟更新。
- 点击其他日期不会改变“今天”的高亮或倒计时。
- 底部 CS、Math、Eng. 三行：
  - 初始为 0，目标分别为 **51、44、99**。
  - 点击数字区域一次加 1；一天可以点多次；跨天累计。
  - 与日历上的日期标记互不影响。
  - 右侧 `−` 用于撤回误触；到达目标后不能再加。
- SCI 是可编辑文本（最多 80 个字符），初始占位为 `——`，不参与 Avg。
- 所有改动自动保存。

**Avg 公式**

```text
a = CS、Math、Eng. 三行当前完成数之和
b = 51 + 44 + 99 = 194
c = 右上角倒计时天数
Avg = ceil((b - a) / c)
```

- 例：初始状态 `ceil((194 - 0) / 75) ≈ 2.59 → 3`。
- `c = 0`（截止日期之后）时显示 `—`。
- 计数到上限后，Avg 仍会继续按剩余任务和剩余天数变化。

## 数据与隐私

- 全部代码和页面都打包在 APK 内，运行时只读取本地资源。
- 数据只写入手机的应用私有存储：
  - Android `SharedPreferences`（主存储）
  - WebView `localStorage`（镜像备份）
- 不需要账号、服务器、网络或浏览器插件。
- **没有申请任何 Android 权限**，包括 `INTERNET`；没有统计、广告、崩溃上报或云同步。
- `android:allowBackup="false"`，不参与 Android 自动备份。
- 数据随应用卸载或“清除应用数据”而删除。当前版本没有导出/导入功能，换手机不会自动同步。
- 时间、倒计时与 Avg 跟随手机本地日期；修改系统时间会同步影响这些显示值。

## 兼容性与验证

**目标设备**：华为 nova 10，HarmonyOS 4.2.0.199。  
**技术边界**：minSdk 26（Android 8.0），targetSdk 34；纯 Android WebView 壳，不需要任何第三方运行时依赖。

本项目当前在以下环境验证：

- 浏览器视图：360×720、360×740、360×760、360×800、390×844，主界面均无需滚动；日期编辑面板在较矮视口中可正常操作。
- Android 13（API 33）模拟器：1080×2400、480 dpi，系统 WebView 101.0.4951.61；实际 CSS 视口为 360×707，主界面完整显示 75 天和底部内容，无需滚动。
- 飞机模式下冷启动成功。
- 强制关闭应用后重新打开，CS/Math/Eng. 计数、SCI、日期标记、标签和备注均能从本机恢复。
- 浏览器逻辑测试覆盖日期边界（75 / 74 / 1 / 0）、计数上限、Avg 舍入与日期标记。
- 最终 APK 使用 APK Signature Scheme v2 签名，`apkanalyzer manifest permissions` 输出为空。
- 新启动图标已在 Android 13 桌面上确认显示；v1.0.1 可使用同一签名直接覆盖 v1.0.0。

尚未在实体 nova 10 上做像素级验证；不同系统字体、显示缩放或 WebView 版本可能造成细小布局差异，欢迎提 issue。

- 关闭网络后的 Android 界面：[docs/android-offline.png](docs/android-offline.png)

## 从源码构建

**要求**

- JDK 17
- Android SDK：Platform 34、Build-Tools 36.0.0、Platform-Tools
- 构建工具：项目自带 Gradle Wrapper 8.7；Android Gradle Plugin 8.6.0
- 首次构建需要联网下载 Gradle / AGP 依赖；生成 APK 后应用运行完全离线。

**SDK 路径**

在 `local.properties` 中设置 `sdk.dir`，或者在 shell 中设置 `ANDROID_HOME` / `ANDROID_SDK_ROOT`。可参考 [local.properties.example](local.properties.example)。

**命令**

```bash
# macOS / Linux
chmod +x gradlew
./gradlew :app:assembleDebug

# Windows PowerShell / CMD
.\gradlew.bat :app:assembleDebug
```

调试包输出：

```text
app/build/outputs/apk/debug/app-debug.apk
```

调试包 applicationId 带 `.debug` 后缀，可与正式版同时安装。也可以直接用 Android Studio 打开仓库根目录。

**Release 构建与签名**

1. 生成自己的密钥（不要提交到仓库）：

```bash
keytool -genkeypair -v -keystore signing/ddl-release.jks \
  -alias ddl -keyalg RSA -keysize 2048 -validity 10000
```

2. 复制模板并填写真实密码：

```bash
cp keystore.properties.example keystore.properties
```

3. 构建：

```bash
./gradlew :app:assembleRelease
```

正式包输出：

```text
app/build/outputs/apk/release/app-release.apk
```

若没有 `keystore.properties`，`assembleRelease` 会回退为 debug 签名，只适合本地测试，不应当作为公开版本发布。`keystore.properties.example` 中的密码只是占位符。

> 仓库内不包含任何发布签名私钥。`DDL-v1.0.1.apk` 由项目私有发布密钥签名；若使用新的密钥重新构建，将无法以“覆盖升级”方式安装到已装有该 APK 的手机上。要发布可升级的新版本，请继续使用同一把发布密钥，或提醒用户先卸载旧版。

**Windows 中文路径**

Android Gradle Plugin 默认不建议非 ASCII 项目路径。仓库已在 `gradle.properties` 中启用 `android.overridePathCheck=true`，本项目在中文目录下已验证可构建；如仍遇到工具链问题，建议把仓库克隆到纯英文路径。

## 项目结构

```text
.
├── app/
│   ├── build.gradle
│   └── src/main/
│       ├── AndroidManifest.xml
│       ├── java/com/orlando/studycalendar/MainActivity.java
│       ├── res/                         # 启动图标、主题、字符串
│       └── assets/www/
│           ├── index.html               # 界面结构
│           ├── styles.css               # 视觉与无滚动布局
│           ├── app.js                   # 日历、标记、计数、Avg、存储
│           └── icon.png
├── dist/
│   └── SHA256SUMS.txt
├── docs/                                # 截图、图标预览与实现说明
├── gradle/wrapper/                      # Gradle Wrapper
├── icon/                                # 启动图标设计源文件
├── build.gradle
├── settings.gradle
├── gradle.properties
├── gradlew / gradlew.bat
├── keystore.properties.example
├── local.properties.example
├── CHANGELOG.md
├── LICENSE
├── README.md
└── README.en.md
```

实现细节见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)（English）。

## 维护与发布

- 更新版本时同步修改 `app/build.gradle` 中的 `versionCode` / `versionName`、[CHANGELOG.md](CHANGELOG.md) 和 `dist/SHA256SUMS.txt`。
- APK 通过 GitHub Releases 分发；仓库的 `dist/` 仅保留校验文件。
- 不要提交 `keystore.properties`、`signing/`、`*.jks`、`local.properties` 或 `app/build/`；这些已在 [.gitignore](.gitignore) 中排除。
- 发布签名私钥必须另行备份。丢失后无法用同一签名发布覆盖升级版本。
- 当前仓库未包含 GitHub Actions 工作流；需要自动构建时可自行添加。

## 已知限制

- 单机本地应用，没有云同步、导出/导入和换机迁移。
- 应用会锁定竖屏，主内容为固定 12 行日历，不支持用户自定义日期范围。
- 界面语言固定为英文；没有设置页。
- 没有应用内更新机制；新版本需手动下载安装。
- 只验证过 Android 13 / WebView 101 环境；更新的 WebView 或不同厂商系统可能需要微调布局。

## 许可证

本项目使用 [MIT License](LICENSE)。

启动图标插画由项目作者提供并裁切适配；公开分发前请确认该插画的使用与再分发授权。MIT License 仅覆盖本项目的代码及原创内容，不对第三方插画作授权声明。

## 声明

本项目是个人学习/计划工具，与华为、HarmonyOS 或任何应用商店没有关联，也未获得其官方背书。
