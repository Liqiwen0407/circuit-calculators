# 电路计算器 · 33 个电子计算工具

一个**纯前端、零依赖**的电子计算与单位换算工具箱。功能清单参考常见的在线换算器页面（33 个工具），界面、交互、文案和代码全部重新实现，可以直接推送到 GitHub Pages 作为静态网站使用。

![首页](docs/home-desktop.png)

![计算器页面](docs/tool-desktop.png)

| 深色模式 | 手机端 |
| --- | --- |
| ![深色模式](docs/home-dark.png) | ![手机端](docs/home-mobile.png) |

更多页面截图（色环、列表输入、结果表格、换算器、暗色工具页等）见 [`docs/`](docs/)。

## 特性

- **33 个工具**，覆盖电路计算（16）、单位换算（14）、器件识别（3）
- **实时计算**：输入参数即刻出结果，无需点击按钮
- **主结果单位可切换**：带物理单位的主结果旁有单位下拉框，可切换 mm/mil/µm/in、mA/A、kΩ/MΩ、s/min、VA/kVA、小时/天 等；输入变化后会保留所选单位
- **冲突参数高亮**：当工具在多个互相矛盾的输入中取舍时（如欧姆定律同时给出 V/I/P），参与计算的输入框以绿色标出，未参与计算的输入框以红色标出
- **极简界面**：不堆叠营销标语、输入提示、占位符和重复标签；卡片只保留图标与名称，工具页直接呈现输入和结果
- **现代界面**：卡片式导航、搜索与分类筛选、响应式布局、深色模式
- **完全静态**：无框架、无第三方依赖、无外部请求；所有计算都在浏览器本地完成
- **输入友好**：支持 `4.7k`、`2M` 之类的 SI 缩写；电阻/电容列表可动态增删
- **可访问性**：语义化表单、键盘 `/` 快速聚焦搜索、`aria-live` 结果区域、减少动效偏好
- **29 项 Node 单元测试**覆盖核心公式、边界、全部 33 个工具的默认输入与简化后的 UI 约束

参数冲突时的输入高亮：

![参数冲突高亮](docs/conflict-highlight.png)

## 工具清单

| 分类 | 数量 | 包含的计算器 |
| --- | --- | --- |
| 电路计算 | 16 | 欧姆定律、分压（含负载）、并联/串联电阻、低通/高通滤波器（RC/RL/LC）、555 定时器、衰减器（π/桥接 T/反射式/T 型）、电池续航、电容器安全放电、分流器、LED 串联电阻、PCB 走线宽度、电抗、串联/并联电容器、三相功率、RC 时间常数、走线阻抗（微带线/带状线/耦合结构） |
| 器件识别 | 3 | 电阻器色码（4/5/6 色环）、SMD 电阻代码（三位/四位/EIA-96）、SMD 电容器代码（三位/四位/EIA-198） |
| 单位换算 | 14 | 电容、电感、频率波长、dBm ↔ 瓦特、长度、重量、体积、温度、压力、力、能量、进制转换与位移、小数分数、AWG 线径 |

## 快速开始

需要 Node.js 18 或更高版本（用于运行生成脚本和测试；站点本身不需要 Node）。

```bash
# 本地预览（http://127.0.0.1:4173）
npm run serve

# 运行单元测试
npm test

# 重新打包浏览器脚本并生成 HTML 页面
npm run build
```

不需要 `npm install` —— 项目没有第三方依赖。也可以直接双击 `index.html` 打开站点：页面使用经典脚本（非 ES Module），不会触发 `file://` 的跨源限制。

## 部署到 GitHub Pages

仓库已经准备好 GitHub Pages 所需的内容：

- 生成好的 `index.html`、`calculators/*.html` 与 `assets/`
- 根目录 `CNAME`，内容为 `elec.tools.merl.net.cn`
- `.github/workflows/pages.yml`，已配置该自定义域名

**推荐：GitHub Actions**

1. 仓库 **Settings → Pages**
2. **Build and deployment → Source** 选择 **GitHub Actions**
3. 推送到 `main` 后工作流会自动运行；也可以在 **Actions** 页手动运行
4. 工作流会运行测试、重新构建并发布

如果 **Settings → Pages** 里还没有启用 Pages，先选择 **Source: GitHub Actions** 并保存，然后重新运行工作流。

**或者：从分支部署**

1. **Settings → Pages → Source** 选择 **Deploy from a branch**
2. 分支选择 `main`，目录选择 `/ (root)`
3. 根目录的 `CNAME` 会让站点使用 `elec.tools.merl.net.cn`

### DNS 设置（必须）

在 `merl.net.cn` 的 DNS 服务商处添加一条新记录：

| 类型 | 主机记录 | 值 |
| --- | --- | --- |
| CNAME | `elec.tools` | `liqiwen0407.github.io` |

- 某些 DNS 面板要求填写完整域名，此时主机记录写 `elec.tools.merl.net.cn`。
- 如果 DNS 使用 Cloudflare，建议先把这条记录的代理状态设为 **DNS only**（橙色云关闭），等 GitHub 签发 HTTPS 证书后再按需开启。
- 添加记录后，在 **Settings → Pages → Custom domain** 确认域名为 `elec.tools.merl.net.cn`，再勾选 **Enforce HTTPS**。
- 如果 GitHub 提示需要验证域名，按提示添加 TXT 记录即可（如果 `merl.net.cn` 已经验证过，通常不需要）。

### 和其他 GitHub Pages 站点共存

GitHub Pages 的每个仓库站点可以绑定自己的自定义域名：

- 只需要为本仓库添加 `CNAME` 和上述新增 DNS 记录；不要修改其他 Pages 仓库的 CNAME，也不要改动它们已有的 DNS 记录
- 如果 `elec.tools` 已存在其他记录或有通配符记录，先确认不会冲突
- 如果这个仓库是 **Private**，免费计划不能使用 Pages；需要升级到 Pro/Team 计划，或在 **Settings → General → Danger Zone** 把仓库改为 Public（公开仓库）

## 项目结构

```text
circuit-calculators/
├─ index.html                 # 首页（构建生成）
├─ calculators/*.html         # 33 个计算器页面（构建生成）
├─ CNAME                      # 自定义域名 elec.tools.merl.net.cn
├─ assets/
│  ├─ css/style.css           # 全套样式（浅色/深色主题、响应式）
│  ├─ img/favicon.svg
│  └─ js/
│     ├─ lib.js               # 数值解析、工程单位格式化、E24 等工具函数
│     ├─ registry.js          # 工具注册表、排序、分类与相关工具
│     ├─ app.js               # 通用交互层：表单渲染、实时计算、搜索
│     ├─ bundle.js            # 浏览器实际加载的经典脚本（由 bundle.mjs 生成）
│     └─ tools/
│        ├─ circuit-basic.js  # 欧姆定律、分压、滤波器、555、衰减器等 8 个
│        ├─ circuit-power.js  # 放电、分流、走线宽度/阻抗、三相、时间常数等 8 个
│        ├─ identify.js       # 色环、SMD 电阻/电容代码
│        ├─ convert.js        # 10 个单位换算器
│        └─ misc.js           # 波长、分数、进制、AWG
├─ tools/
│  ├─ bundle.mjs              # 把 ES 模块打包成经典脚本（支持 file:// 打开）
│  ├─ build.mjs               # 静态页面生成脚本
│  └─ serve.mjs               # 本地静态服务器
├─ test/                      # Node 单元测试
├─ docs/                      # 截图
├─ .github/workflows/pages.yml
├─ package.json
└─ README.md
```

## 实现说明

- **无框架**：计算器的输入表单和结果面板由 `app.js` 根据工具定义统一渲染，每个工具只需要声明字段与 `compute(values)` 函数。
- **经典脚本打包**：源码仍是便于测试的 ES Module，`tools/bundle.mjs` 在构建时把它们打包为 `assets/js/bundle.js`。HTML 只加载这个经典脚本，避免 `<script type="module">` 在 `file://` 下被 CORS 拦截——所以直接双击 HTML 也能正常计算。
- **非数值字段**：支持带单位的数字输入、分段选择、下拉选择、色环颜色选择，以及可增删的电阻/电容列表。
- **数值格式**：结果按工程记数习惯自动选择单位前缀（如 1500 Ω → 1.5 kΩ），极端数值用 `×10ⁿ` 表示。
- **公式来源**：
  - 欧姆定律、串并联、分压、RC/RL/LC 滤波器、555 定时器、电抗、三相功率等基础电路公式
  - PCB 走线宽度：IPC-2221 曲线拟合公式，并给出内层/外层、电阻、压降与功率损耗
  - PCB 走线阻抗：IPC-2141 经验公式，支持微带线、带状线及其 5 种耦合/嵌入变体，并支持按目标阻抗反算线宽
  - AWG 线径：`d(in) = 0.005 × 92^((36 − n)/39)`
  - 频率波长：真空光速 `c = 299 792 458 m/s`；频段按 ITU 射频波段分类
  - EIA-96 电阻代码、EIA-198 电容字母标记、色环与公差表均按公开标准整理
- **主题**：系统偏好初始化，右上角按钮切换，保存在 `localStorage`（键 `calc-theme`）。
- **测试**：`npm test` 会校验注册表结构、所有工具的默认输入，以及关键数值结果。

## 精度与限制

这些工具适合学习、初步设计和日常估算使用，**不适用于安全关键或最终签核设计**：

- 走线宽度（IPC-2221）与走线阻抗（IPC-2141）是经验估算，未考虑阻焊层、铜箔粗糙度、色散、过孔、邻近走线、风冷等因素；重要设计请用场求解器或板厂阻抗模型复核。
- 电池续航按“容量 ÷ 平均电流”计算，不含自放电、温度、放电倍率、DC-DC 效率与脉冲负载；页面的“电池能量”按 3.7 V 标称电压估算，仅供参考。
- 频率波长工具按真空光速计算，并按 ITU 射频频段给出名称；ITU 的正式频率划分因区域与服务类型不同，具体请查 ITU 频率划分表。
- 所有计算结果仅供参考，请结合器件数据手册与实际工况判断。

## 版权与致谢

- 功能蓝本参考 DigiKey 网站的“在线换算器”页面所列的 33 个工具；本项目与 DigiKey 无关联，也不包含其商标、图标、页面素材或数据接口。界面、文案与代码均为独立实现，采用 MIT 许可证。
- 原理公式来自公开的电气工程与 IPC 标准资料。

## License

[MIT](LICENSE)
