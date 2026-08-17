# Pi DeepSeek Routing Suite

[English](README.md) | [简体中文](README.zh-CN.md)

这是一个 Pi 原生 TypeScript 扩展，目的是将 `yjh051108/dsh-routing-suite`
及其采用的 `yjh051108/dsh-mode-boost` 中可执行的 DeepSeek V4 Flash
路由与模式增强行为移植到 Pi Coding Agent。

本项目实现的是行为引导和 harness 优化，并非 DeepSeek 官方项目，也不声称存在
隐藏或经官方确认的“God Mode”。源码审计和理论修正见
[上游分析](docs/UPSTREAM_ANALYSIS.md)。

## 功能

在 `auto` 模式下，扩展仅对配置的 Flash 模型 ID 或名称生效。生效后会：

- 在本地把第一个非闲聊任务分类为 `spec`、`react` 或 `weak`，不额外请求模型；
- 追加相应的稳定 persona，不替换 Pi 的系统提示词、项目规则、skills 或上下文文件；
- 在 `weak` 路由中，于每条用户提示词之后加入一条隐藏的近场路由消息；
- 从第三轮开始使用“新任务”措辞；
- 对简单任务使用执行引导，对复杂任务使用定向深度引导；
- 将路由状态保存在 Pi 会话自定义条目中，并且只恢复当前活动分支的状态；
- 提供状态查看、检查、模式切换和调试命令。

默认情况下，扩展不会移除工具、修改工具 schema、设置思考强度、改写供应商请求、
更改端点或发起额外网络请求。

## 环境要求

- Node.js 22.19 或更高版本，与 Pi 0.84.2 当前要求一致
- Pi Coding Agent 0.84.2 或兼容版本
- 用户已经配置并选择模型/供应商

## 安装

本仓库本身不会自动执行任何安装操作。

开发时可直接加载本地克隆：

```bash
pi -e ./src/index.ts
```

从本 GitHub 仓库安装：

```bash
pi install git:github.com/delightedMaster/deepseek-routing-suite-pi
```

未来发布到 npm 后可使用：

```bash
pi install npm:pi-deepseek-routing-suite
```

开发期间检查时，该 npm 包名尚未被占用，但本项目目前未发布到 npm。公开发布 npm
包属于另一项需要明确执行的操作。

## 命令

```text
/dsh-flash on
/dsh-flash off
/dsh-flash auto
/dsh-flash status
/dsh-flash inspect
/dsh-flash debug on
/dsh-flash debug off
```

默认模式为 `auto`。`on` 可为重命名后的中转模型强制启用扩展，`off` 会使当前会话
恢复普通 Pi 行为。`inspect` 只显示扩展在最近一轮添加内容的简短摘要，不会显示
供应商凭据或完整用户上下文。

切换模式只影响当前会话的后续轮次，并会保存在该会话中。`/new` 会创建干净的新会话。
恢复会话或创建分支时，只从 Pi 当前活动分支恢复状态。每次提示词提交时都会重新判断
所选模型。

## 配置

将 `dsh-routing.example.json` 复制到可信项目的 `.pi/dsh-routing.json`，然后编辑：

```json
{
  "mode": "auto",
  "strategy": "flash-routing",
  "modelPatterns": [
    "deepseek-v4-flash",
    "deepseek-flash",
    "my-relay/deepseek-v4-*"
  ],
  "debug": false,
  "experimental": {
    "providerPayloadRewrite": false,
    "dynamicToolExposure": false,
    "aggressiveReinforcement": false
  }
}
```

只有在 Pi 信任当前项目后，扩展才会读取这个项目级配置文件。无效配置会回退到安全
默认值并显示警告。

对于经过重命名的 OpenAI 兼容中转模型，可以使用 `/dsh-flash on`，或配置：

```json
{
  "forceModelFamily": "deepseek-v4-flash"
}
```

扩展绝不会更改供应商、基础 URL、API Key、请求头或认证信息。模型匹配会检查
供应商/模型标识、模型 ID 和显示名称，并支持 `*` 通配符。

## 实验性选项

`dynamicToolExposure` 使用 Pi 的活动工具 API 复现上游的首轮工具过滤思路，并在首次
工具调用后恢复之前完整保存的工具集合。它默认关闭，因为 DSH 与 Pi 的工具列表不同，
第三方/MCP 工具可能不可缺少，而且更改 schema 会降低缓存命中率。

`providerPayloadRewrite` 和 `aggressiveReinforcement` 是预留的兼容开关。0.1.0 版本
不会执行请求改写或额外强化，因为稳定版上游 Flash 代码不支持这些行为。启用它们也
不会静默虚构功能；调试信息会指出该设置当前不执行操作。

## 缓存行为

每条路由的 persona 文本固定，并追加到 Pi 稳定的系统提示词。近场引导只有数量有限的
固定变体，位置在真实用户消息之后。时间戳、UUID、调试日志、分类分数和活动数据都不会
进入模型上下文。实验性工具过滤会改变工具 schema 前缀，因此默认关闭。

## 兼容性、权限与隐私

Pi 扩展以用户本地进程权限运行。本扩展：

- 只读取可信项目中可选的 `.pi/dsh-routing.json`；
- 只在当前 Pi 会话中保存不含临时工具列表的路由快照；
- 不上传文件、不添加遥测、不收集凭据，也不写入活动日志；
- 不发起独立网络请求；
- 在传入的系统提示词之后追加内容，不会替换 `SYSTEM.md`、`AGENTS.md`、skills 或
  其他扩展先前的变换；
- 默认保留全部工具。

其他同样追加系统文本的扩展通常可以正常串联。另一个路由扩展仍可能产生互相冲突的
行为指令，此时应停用其中一个。该移植版无法可靠识别 DSH 专用的路由工具名称。

## 开发与测试

```bash
npm install
npm run check
npm test
npm run pack:check
```

测试覆盖分类、提示词、模型匹配、配置、活动分支状态恢复、实验性工具恢复、非 Flash
模型不介入、闲聊延迟、命令和模拟的 Pi 生命周期。

可重复执行的 Flash A/B 评测工具：

```bash
npm run eval -- --repeat 2
npm run eval -- --case bug-hunting --arm control,plugin --repeat 2
```

该工具使用相同的 `deepseek/deepseek-v4-flash` 模型和 `max` 思考级别，在隔离的
fixture 副本中运行。原始结果只保存在本地 `eval/results/` 并已被 Git 和 npm 打包
排除，因为供应商事件可能含有提示词、本地路径和会话标识。解释结果前请先阅读
[评测报告](eval/REPORT.md)。

## 局限

- Pi 暴露的是单一系统提示词，而不是 DSH 的命名 persona 区段。本移植版使用追加
  persona 的方式保留 Pi 规则，而不是替换某个区段。
- 上游路由由会话的第一个任务固定。本移植版保留该行为，但遇到首次问候时会延迟分类，
  让下一条真实任务触发路由。
- Flash 的决策收束引导被有意省略；上游仅对非 Flash 复杂任务应用该引导。
- 尚未实现 Pro/Anchored Standard。
- 尚未实现 DSH 的模式隔离子代理工具，因为它会增加单独的供应商请求，且不属于核心
  自动路由功能。
- 目前尚无完整的重复 A/B 证据。0.1.0 应视为经过机制验证、以源码为依据的移植版，
  而不是已经证明可以提升模型表现的产品。

## 上游致谢

感谢 [yjh051108/dsh-routing-suite](https://github.com/yjh051108/dsh-routing-suite)
及其相关项目提供原始设计和实现依据，尤其是
[yjh051108/dsh-router-standard](https://github.com/yjh051108/dsh-router-standard) 与
[yjh051108/dsh-mode-boost](https://github.com/yjh051108/dsh-mode-boost)。

上游项目采用 MIT 许可证。本项目依照该许可证使用提示词文本和观察到的行为，并在
`NOTICE` 中保留致谢。Pi 版本围绕 Pi Extension API 独立组织实现。更多信息见
`LICENSE`、`NOTICE` 和[移植说明](docs/PORTING_NOTES.md)。
