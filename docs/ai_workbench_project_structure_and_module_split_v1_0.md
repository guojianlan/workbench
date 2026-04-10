# 智能软件交付工作台 项目目录结构与模块拆分文档

> 文档目标：定义项目代码目录结构、模块边界、分层规则与依赖约束，作为 Electron 桌面端项目初始化和后续代码组织的实施依据  
> 文档版本：V1.0  
> 编制日期：2026-04-10  
> 适用对象：架构师、桌面端工程师、主进程工程师、后端工程师、AI 平台工程师  
> 关联文档：[ai_workbench_system_architecture_design_v1_0.md](/Users/apple/Desktop/project/workbench/docs/ai_workbench_system_architecture_design_v1_0.md)  
> 关联文档：[ai_workbench_database_schema_design_v1_0.md](/Users/apple/Desktop/project/workbench/docs/ai_workbench_database_schema_design_v1_0.md)  
> 关联文档：[ai_workbench_clarification_sequence_and_api_design_v1_0.md](/Users/apple/Desktop/project/workbench/docs/ai_workbench_clarification_sequence_and_api_design_v1_0.md)

## 1. 文档说明

### 1.1 编写目的

本文件用于回答以下问题：

- 项目目录应该如何组织
- Electron Main、Renderer、Preload 各自放在哪里
- 自研 `Workflow Orchestrator`、数据库、AI 执行器、检索层应该如何拆模块
- 哪些代码允许互相依赖，哪些不允许
- 当前最小原型如何逐步演进为完整工程结构

### 1.2 当前基础

当前工作区还没有正式项目骨架，只有：

- `docs/` 下的设计文档
- [schema.ts](/Users/apple/Desktop/project/workbench/src/db/schema.ts) 这份单文件 Drizzle schema 初稿

因此本文件的目标是直接给出一份建议中的“初始可落地结构”，后续可以据此开始搭建实际工程。

### 1.3 设计原则

1. 目录结构必须体现架构边界，而不是仅按技术栈堆文件。
2. Electron Renderer 与 Main 必须物理隔离，避免职责漂移。
3. 业务编排、智能执行、数据库存取必须分别成层。
4. 先支持 MVP 主链路，再为后续拆包和服务化留空间。
5. 共享类型和 schema 可以复用，但共享业务逻辑必须谨慎。

## 2. 推荐工程形态

### 2.1 推荐选择

推荐采用 **monorepo + apps/packages** 的工程组织方式。

原因如下：

- Electron 桌面端天然包含 Main、Renderer、Preload 三类代码
- 数据库 schema、共享类型、共享常量更适合沉淀到 package
- 后续 `Workflow Orchestrator`、AI 适配层、检索层可以逐步独立
- 后续需要增加 CLI、worker 或服务端桥接时更容易扩展

### 2.2 推荐顶层结构

```text
workbench/
├── apps/
│   └── desktop/
├── packages/
│   ├── db/
│   ├── domain/
│   ├── orchestrator/
│   ├── ai/
│   ├── retrieval/
│   ├── shared/
│   └── ui/
├── docs/
├── scripts/
├── tests/
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── turbo.json
```

### 2.3 为什么不是单纯 `src/` 一把梭

如果把所有代码都塞在一个 `src/` 里，MVP 初期确实可以更快，但很容易出现以下问题：

- Main 与 Renderer 代码互相引用
- 数据库逻辑直接泄漏到 UI
- AI 调用逻辑散落在页面和 service 中
- 编排器逻辑与业务 service 混在一起
- 后续拆包成本很高

因此推荐从一开始就采用轻量 monorepo 结构，即使包的数量不多，也能明显提升边界清晰度。

## 3. 顶层目录设计

### 3.1 `apps/desktop`

职责：

- Electron 应用入口
- Renderer 页面与路由
- Main 进程初始化
- Preload 安全桥
- 桌面窗口与生命周期管理

### 3.2 `packages/db`

职责：

- Drizzle schema
- migration
- database client
- repository 基础层

### 3.3 `packages/domain`

职责：

- 领域模型
- 领域常量与枚举
- 领域服务
- 核心用例的数据结构定义

### 3.4 `packages/orchestrator`

职责：

- `Workflow Orchestrator`
- 状态机推进
- 阶段切换
- 节点执行分发
- 重试、回退、恢复

### 3.5 `packages/ai`

职责：

- `AI SDK` 封装
- `Codex SDK` 封装
- Prompt builder
- 输出 schema 定义
- Agent handler

### 3.6 `packages/retrieval`

职责：

- 本地仓库检索
- 代码索引
- 文档检索
- Evidence 组装

### 3.7 `packages/shared`

职责：

- 通用工具函数
- 跨端共享类型
- API contract
- 常量
- zod schema

### 3.8 `packages/ui`

职责：

- 通用 UI 组件
- 工作台基础布局
- 设计 token
- 通用 hooks

### 3.9 `scripts`

职责：

- 初始化脚本
- migration 脚本
- 数据修复脚本
- 本地索引重建脚本

### 3.10 `tests`

职责：

- e2e
- integration
- fixture
- 测试 helper

## 4. 详细目录结构建议

### 4.1 完整建议目录树

```text
workbench/
├── apps/
│   └── desktop/
│       ├── package.json
│       ├── electron-builder.json
│       ├── src/
│       │   ├── main/
│       │   │   ├── index.ts
│       │   │   ├── windows/
│       │   │   ├── ipc/
│       │   │   ├── bootstrap/
│       │   │   └── lifecycle/
│       │   ├── preload/
│       │   │   └── index.ts
│       │   └── renderer/
│       │       ├── main.tsx
│       │       ├── app/
│       │       ├── pages/
│       │       ├── features/
│       │       ├── widgets/
│       │       ├── hooks/
│       │       ├── stores/
│       │       └── styles/
│       └── tsconfig.json
├── packages/
│   ├── db/
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── client.ts
│   │   │   ├── schema/
│   │   │   │   ├── workspace.ts
│   │   │   │   ├── project.ts
│   │   │   │   ├── workflow.ts
│   │   │   │   ├── clarification.ts
│   │   │   │   ├── artifact.ts
│   │   │   │   ├── approval.ts
│   │   │   │   ├── evidence.ts
│   │   │   │   ├── audit.ts
│   │   │   │   └── index.ts
│   │   │   ├── repos/
│   │   │   ├── migrations/
│   │   │   └── seed/
│   ├── domain/
│   │   ├── package.json
│   │   └── src/
│   │       ├── task/
│   │       ├── workflow/
│   │       ├── clarification/
│   │       ├── artifact/
│   │       ├── approval/
│   │       ├── agent/
│   │       └── index.ts
│   ├── orchestrator/
│   │   ├── package.json
│   │   └── src/
│   │       ├── engine/
│   │       ├── stage-resolver/
│   │       ├── transition-guard/
│   │       ├── execution-dispatcher/
│   │       ├── rollback-manager/
│   │       ├── checkpoint-store/
│   │       ├── handlers/
│   │       └── index.ts
│   ├── ai/
│   │   ├── package.json
│   │   └── src/
│   │       ├── ai-sdk/
│   │       ├── codex-sdk/
│   │       ├── prompts/
│   │       ├── schemas/
│   │       ├── agents/
│   │       └── index.ts
│   ├── retrieval/
│   │   ├── package.json
│   │   └── src/
│   │       ├── code/
│   │       ├── docs/
│   │       ├── rules/
│   │       ├── evidence/
│   │       └── index.ts
│   ├── shared/
│   │   ├── package.json
│   │   └── src/
│   │       ├── constants/
│   │       ├── contracts/
│   │       ├── types/
│   │       ├── utils/
│   │       ├── ids/
│   │       └── index.ts
│   └── ui/
│       ├── package.json
│       └── src/
│           ├── components/
│           ├── layout/
│           ├── hooks/
│           └── index.ts
├── docs/
├── scripts/
├── tests/
│   ├── e2e/
│   ├── integration/
│   ├── fixtures/
│   └── helpers/
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── turbo.json
```

## 5. `apps/desktop` 模块拆分

### 5.1 `src/main`

职责：

- Electron app 生命周期
- BrowserWindow 管理
- IPC 注册
- 数据库初始化
- 本地能力代理
- 启动应用服务和编排器

建议结构：

```text
apps/desktop/src/main/
├── index.ts
├── bootstrap/
│   ├── init-app.ts
│   ├── init-db.ts
│   ├── init-ipc.ts
│   └── init-services.ts
├── windows/
│   ├── main-window.ts
│   └── splash-window.ts
├── ipc/
│   ├── task.ts
│   ├── clarification.ts
│   ├── artifact.ts
│   ├── approval.ts
│   └── system.ts
└── lifecycle/
    ├── app-events.ts
    └── shutdown.ts
```

### 5.2 `src/preload`

职责：

- 暴露安全白名单 API
- 隔离 Node 能力
- 屏蔽 Electron 内部细节

建议结构：

```text
apps/desktop/src/preload/
├── index.ts
├── bridge.ts
└── types.ts
```

### 5.3 `src/renderer`

职责：

- 页面渲染
- 路由
- 组件状态
- 用户交互
- 调 Main 暴露的 API

建议结构：

```text
apps/desktop/src/renderer/
├── main.tsx
├── app/
│   ├── router.tsx
│   ├── providers.tsx
│   └── layout.tsx
├── pages/
│   ├── home/
│   ├── task-workbench/
│   ├── artifact-center/
│   ├── workflow-config/
│   └── agent-config/
├── features/
│   ├── task-creation/
│   ├── clarification/
│   ├── artifact-versioning/
│   ├── approval-gate/
│   └── evidence-panel/
├── widgets/
│   ├── task-stage-sidebar/
│   ├── clarification-chat/
│   ├── artifact-panel/
│   └── evidence-panel/
├── services/
│   ├── desktop-api.ts
│   ├── task-service.ts
│   └── clarification-service.ts
├── hooks/
├── stores/
└── styles/
```

### 5.4 Renderer 内部分层规则

`renderer` 建议继续细分为以下几层：

- `pages/`：路由级页面入口，只负责拼装页面结构、路由参数和页面级数据加载
- `features/`：围绕业务动作组织，例如创建任务、提交澄清回答、发起审批
- `widgets/`：跨页面复用的中等颗粒度组合组件，例如左侧阶段栏、澄清对话面板、证据侧栏
- `services/`：对 `window.workbench` 或 IPC Contract 的二次封装，避免页面组件直接拼请求参数
- `stores/`：仅存放 Renderer 侧视图状态和交互状态，不承担流程推进逻辑
- `hooks/`：抽离与组件树复用相关的界面逻辑，不放置跨进程访问细节

### 5.5 Renderer 禁止事项

- 页面组件不得直接访问 SQLite、文件系统、Shell、Git
- 页面组件不得直接拼接 Electron IPC channel 名称
- `features/` 不得直接依赖 `packages/db`
- 页面不负责 workflow 阶段推进，阶段推进统一走 Main 进程下的应用服务

## 6. `packages/db` 模块拆分

### 6.1 职责

- 管理数据库连接
- 管理 Drizzle schema
- 提供 repository 层
- 管理 migration 和 seed

### 6.2 推荐结构

```text
packages/db/src/
├── client.ts
├── schema/
│   ├── workspace.ts
│   ├── project.ts
│   ├── workflow.ts
│   ├── clarification.ts
│   ├── artifact.ts
│   ├── approval.ts
│   ├── evidence.ts
│   ├── audit.ts
│   └── index.ts
├── repos/
│   ├── task-repo.ts
│   ├── workflow-run-repo.ts
│   ├── workflow-node-run-repo.ts
│   ├── clarification-repo.ts
│   ├── artifact-repo.ts
│   ├── approval-repo.ts
│   └── audit-repo.ts
├── migrations/
└── seed/
```

### 6.3 当前单文件 schema 的演进建议

当前已有 [schema.ts](/Users/apple/Desktop/project/workbench/src/db/schema.ts) 单文件草稿。  
建议下一步迁移到：

- `packages/db/src/schema/index.ts`
- 按领域拆多个 schema 文件

这样可以避免单文件持续膨胀。

## 7. `packages/domain` 模块拆分

### 7.1 职责

- 保存领域概念
- 提供领域状态判断
- 提供领域内的校验函数
- 统一共享核心枚举

### 7.2 推荐结构

```text
packages/domain/src/
├── task/
│   ├── task.types.ts
│   ├── task.constants.ts
│   └── task.guards.ts
├── workflow/
│   ├── workflow.types.ts
│   ├── workflow-stage.ts
│   └── workflow.guards.ts
├── clarification/
│   ├── clarification.types.ts
│   ├── clarification-phase.ts
│   ├── slot.keys.ts
│   └── completeness.ts
├── artifact/
├── approval/
├── agent/
└── index.ts
```

### 7.3 为什么需要 `domain`

如果没有 `domain` 层，以下逻辑很容易散落：

- 某阶段能不能进入下一阶段
- 哪些 slot 是业务必填
- 哪些审批 gate 对应哪些阶段
- 哪些 artifact 对应哪些阶段

这些规则应该集中在领域层，而不是散落在页面和 service 里。

## 8. `packages/orchestrator` 模块拆分

### 8.1 职责

- 驱动 workflow 状态机
- 管理节点执行
- 协调 `AI SDK`、`Codex SDK`、检索层、Artifact 层
- 保存 checkpoint
- 处理回退与恢复

### 8.2 推荐结构

```text
packages/orchestrator/src/
├── engine/
│   ├── workflow-orchestrator.ts
│   ├── run-workflow-step.ts
│   └── orchestrator.types.ts
├── stage-resolver/
│   ├── resolve-current-stage.ts
│   └── decide-next-stage.ts
├── transition-guard/
│   ├── assert-enterable.ts
│   └── guard-rules.ts
├── execution-dispatcher/
│   ├── dispatch-node.ts
│   └── node-handler-map.ts
├── rollback-manager/
│   ├── rollback-node.ts
│   └── rollback-rules.ts
├── checkpoint-store/
│   ├── save-checkpoint.ts
│   └── restore-checkpoint.ts
├── handlers/
│   ├── business-clarification.handler.ts
│   ├── requirement-drafting.handler.ts
│   ├── technical-analysis.handler.ts
│   ├── technical-clarification.handler.ts
│   ├── approval.handler.ts
│   └── artifact-finalize.handler.ts
└── index.ts
```

### 8.3 依赖规则

- `orchestrator` 可以依赖 `domain`、`db`、`ai`、`retrieval`、`shared`
- `orchestrator` 不应依赖 `ui`
- `orchestrator` 不应直接依赖 Electron Renderer

## 9. `packages/ai` 模块拆分

### 9.1 职责

- 封装 `AI SDK`
- 封装 `Codex SDK`
- 管理 Prompt 模板
- 定义结构化输出 schema
- 暴露高层 Agent 能力

### 9.2 推荐结构

```text
packages/ai/src/
├── ai-sdk/
│   ├── client.ts
│   ├── models.ts
│   ├── generate-object.ts
│   └── stream-text.ts
├── codex-sdk/
│   ├── client.ts
│   ├── analyze-code.ts
│   └── run-command.ts
├── prompts/
│   ├── business-clarification.ts
│   ├── requirement-drafting.ts
│   ├── technical-clarification.ts
│   └── technical-analysis.ts
├── schemas/
│   ├── clarification-round.ts
│   ├── prd-draft.ts
│   ├── technical-analysis.ts
│   └── technical-clarification.ts
├── agents/
│   ├── business-clarification.agent.ts
│   ├── requirement-drafting.agent.ts
│   ├── technical-analysis.agent.ts
│   └── technical-clarification.agent.ts
└── index.ts
```

### 9.3 依赖规则

- `ai` 可以依赖 `shared`
- `ai` 可以依赖 `domain` 里的 schema 常量
- `ai` 不应直接依赖 `db`
- `ai` 不应自己推进 workflow

## 10. `packages/retrieval` 模块拆分

### 10.1 职责

- 代码检索
- 文档检索
- 规则检索
- 证据汇总

### 10.2 推荐结构

```text
packages/retrieval/src/
├── code/
│   ├── scan-repository.ts
│   ├── resolve-modules.ts
│   ├── resolve-symbols.ts
│   └── extract-code-evidence.ts
├── docs/
│   ├── search-docs.ts
│   └── extract-doc-evidence.ts
├── rules/
│   ├── load-rules.ts
│   └── normalize-rules.ts
├── evidence/
│   ├── build-evidence-ref.ts
│   └── rank-evidence.ts
└── index.ts
```

### 10.3 依赖规则

- `retrieval` 可以依赖 `shared`
- `retrieval` 不应依赖 `ui`
- `retrieval` 不应直接调用 `AI SDK`

## 11. `packages/shared` 模块拆分

### 11.1 职责

- 放置横向复用且无业务副作用的内容
- 提供 contracts、常量、类型与工具函数

### 11.2 推荐结构

```text
packages/shared/src/
├── constants/
├── contracts/
├── types/
├── utils/
├── ids/
└── index.ts
```

### 11.3 适合放进 `shared` 的内容

- API 请求响应类型
- 通用分页类型
- 时间、ID、数组工具函数
- 不含业务副作用的 zod schema

### 11.4 不适合放进 `shared` 的内容

- workflow 规则
- approval 规则
- clarification 规则
- 直接依赖数据库或 Electron 的逻辑

## 12. `packages/ui` 模块拆分

### 12.1 职责

- 承载纯 UI 组件和布局基础设施
- 为 Renderer 页面提供可复用的表现层能力

### 12.2 推荐结构

```text
packages/ui/src/
├── components/
├── layout/
├── hooks/
├── theme/
└── index.ts
```

### 12.3 依赖规则

- `ui` 可以依赖 `shared`
- `ui` 不应依赖 `db`
- `ui` 不应依赖 `orchestrator`
- `ui` 不应直接调用 Main 进程能力

## 13. 模块依赖矩阵

### 13.1 推荐依赖方向

```text
apps/desktop/renderer -> packages/ui -> packages/shared
apps/desktop/main -> packages/orchestrator
packages/orchestrator -> packages/domain
packages/orchestrator -> packages/db
packages/orchestrator -> packages/ai
packages/orchestrator -> packages/retrieval
packages/ai -> packages/shared
packages/retrieval -> packages/shared
packages/db -> packages/shared
```

### 13.2 明确禁止的依赖

- `packages/ui -> packages/db`
- `packages/ui -> packages/orchestrator`
- `packages/ai -> packages/db`
- `packages/retrieval -> packages/ui`
- `renderer -> Node.js fs/shell/sqlite`

## 14. 关键模块职责映射

### 14.1 需求澄清主链路

对应模块建议如下：

| 场景 | 归属模块 |
| --- | --- |
| 用户提交一句话需求 | `apps/desktop/src/renderer/features/task-creation` |
| Main 进程接收创建任务请求 | `apps/desktop/src/main/ipc/task.ts` |
| 创建任务与启动流程 | `packages/orchestrator` + `packages/db` |
| 业务澄清追问生成 | `packages/ai/agents/business-clarification.agent.ts` |
| 技术分析 | `packages/ai/agents/technical-analysis.agent.ts` |
| 技术澄清问题生成 | `packages/ai/agents/technical-clarification.agent.ts` |
| 澄清结果写库 | `packages/db/repos/clarification-repo.ts` |

### 14.2 产物与审批链路

| 场景 | 归属模块 |
| --- | --- |
| 生成 PRD 草稿 | `packages/ai` + `packages/orchestrator` |
| 写入 artifact version | `packages/db/repos/artifact-repo.ts` |
| 发起审批 | `packages/orchestrator/handlers/approval.handler.ts` |
| 审批结果回写 | `packages/db/repos/approval-repo.ts` |

## 15. 从当前原型到目标结构的迁移建议

### 15.1 当前状态

当前只有：

- `docs/`
- `src/db/schema.ts`

### 15.2 第一阶段迁移

建议先搭最小可运行结构：

```text
apps/desktop/
packages/db/
packages/shared/
packages/orchestrator/
packages/ai/
```

### 15.3 第二阶段迁移

当业务澄清与 PRD 生成链路可运行后，再补：

- `packages/retrieval`
- `packages/domain`
- `packages/ui`

### 15.4 `schema.ts` 的迁移

当前单文件：

- [schema.ts](/Users/apple/Desktop/project/workbench/src/db/schema.ts)

建议迁移为：

- `packages/db/src/schema/index.ts`
- `packages/db/src/schema/workflow.ts`
- `packages/db/src/schema/clarification.ts`
- `packages/db/src/schema/artifact.ts`

## 16. 初始化顺序建议

建议按以下顺序真正开始搭项目：

1. 初始化 monorepo 基础文件
2. 搭建 `apps/desktop` 的 Electron Main / Renderer / Preload 骨架
3. 搭建 `packages/db`，迁移现有 Drizzle schema
4. 搭建 `packages/shared`，沉淀 contracts 和常量
5. 搭建 `packages/orchestrator`，实现最小 workflow 运行循环
6. 搭建 `packages/ai`，封装 `AI SDK` 与 `Codex SDK`
7. 接入需求澄清主链路

## 17. MVP 最小目录集

如果第一阶段只做最小可运行版本，建议至少有以下目录：

```text
apps/desktop/src/main
apps/desktop/src/preload
apps/desktop/src/renderer
packages/db/src
packages/shared/src
packages/orchestrator/src
packages/ai/src
docs
```

## 18. 包级公开接口与导入约束

### 18.1 包级公开接口规则

每个 package 都应该通过 `src/index.ts` 暴露公开能力，不建议在其他包中使用深层导入，例如：

- 推荐：`import { createTask } from "@workbench/orchestrator"`
- 不推荐：`import { createTask } from "@workbench/orchestrator/src/engine/create-task"`

这样做的作用是：

- 稳定包的外部接口
- 避免内部实现目录调整引起大面积改动
- 便于后续拆分运行时、发布私有包或抽离服务

### 18.2 包内部分层建议

每个 package 内建议区分三种文件：

- `public`：对外暴露的入口与类型
- `internal`：仅包内使用的实现细节
- `test`：仅测试使用的 fixture 与 helper

虽然目录上不一定必须显式叫这三个名字，但边界要明确：

- 包外只能从 `index.ts` 或明确声明的子入口导入
- 包内实现细节允许重构，但不应成为跨包依赖点

### 18.3 Contract 放置原则

以下内容统一沉淀到 `packages/shared/src/contracts`：

- IPC 请求响应结构
- Renderer 到 Main 的聚合接口类型
- 列表查询、分页、排序、过滤等通用 contract
- 流式事件的事件体定义

以下内容不应放在 `shared/contracts`：

- 与具体数据库实现强耦合的 repository 输入输出
- 只在单一 package 内部使用的 handler 私有结构
- 包含业务副作用的 service 参数对象

## 19. Electron 进程边界与调用链约束

### 19.1 标准调用链

桌面端主链路应统一遵循以下调用方向：

```text
Renderer UI
  -> Preload Bridge
  -> Electron Main IPC Handler
  -> Application Service / Orchestrator
  -> DB / AI / Retrieval
```

### 19.2 `Preload` 的职责边界

`Preload` 只做三件事：

- 暴露白名单 API 到 `window.workbench`
- 做参数透传前的轻量校验与类型映射
- 屏蔽 IPC channel 和 Electron 对象细节

`Preload` 不负责：

- workflow 状态判断
- 业务规则计算
- 数据持久化
- prompt 拼装

### 19.3 `Main` 的职责边界

`Main` 是桌面端 BFF，与 Electron 生命周期紧密耦合，负责：

- 注册 IPC
- 初始化数据库与核心服务
- 承接 Renderer 请求并转交到应用服务
- 监听长任务结果并向 Renderer 推送状态事件

`Main` 不负责：

- 编写 React 页面逻辑
- 直接承载复杂 prompt 模板
- 直接在 IPC handler 中堆砌完整业务流程

### 19.4 长任务与流式结果处理建议

对于需求澄清、技术分析、产物生成等长任务，建议不要采用“一次 IPC 等到最终结果”的模型，而应使用：

- `request-response`：用于启动动作与获取当前快照
- `event push`：用于推送阶段变化、节点执行状态、流式输出片段

建议目录可预留：

```text
apps/desktop/src/main/ipc-events/
├── workflow-events.ts
├── clarification-events.ts
└── artifact-events.ts
```

## 20. 模块拆分粒度与文件命名规范

### 20.1 何时应该新增模块

出现以下情况时，应考虑把逻辑从现有文件或目录中拆出：

- 一个文件同时处理“业务决策 + IO 调用 + 数据映射”
- 同一类逻辑被两个以上阶段节点重复复用
- 同一目录内既有公共能力，又有只服务于单节点的私有实现
- 一个文件持续增长到难以维护，且修改原因不再单一

### 20.2 推荐命名方式

- 领域对象：`task.types.ts`、`workflow-stage.ts`
- 执行器：`technical-analysis.handler.ts`
- 仓储：`clarification-repo.ts`
- 聚合服务：`clarification-service.ts`
- IPC handler：`clarification.ipc.ts` 或 `clarification.ts`
- Contract：`task.contract.ts`

命名建议优先体现“职责”，而不是只体现“技术实现”。

### 20.3 不建议的命名

- `utils.ts`
- `common.ts`
- `helper.ts`
- `service.ts`
- `manager.ts`

除非文件颗粒度非常小且上下文清晰，否则这些名称难以体现职责边界，后续容易演化为杂物间。

## 21. 配置、环境变量与运行时资源目录建议

### 21.1 顶层配置文件建议

除基础 `package.json`、`pnpm-workspace.yaml`、`turbo.json` 之外，建议逐步补齐：

```text
workbench/
├── .env.example
├── .editorconfig
├── .gitignore
├── .npmrc
├── drizzle.config.ts
├── eslint.config.js
├── prettier.config.js
└── tsconfig.base.json
```

### 21.2 运行时资源目录建议

建议预留如下目录，用于承载本地运行时资源：

```text
workbench/
├── resources/
│   ├── prompts/
│   ├── templates/
│   └── seed-data/
└── var/
    ├── data/
    ├── logs/
    └── cache/
```

目录说明：

- `resources/`：可随应用发布的静态资源，如默认 prompt 模板、文档模板、初始化种子
- `var/data/`：本地 SQLite、索引文件等运行时数据
- `var/logs/`：本地调试日志、执行日志
- `var/cache/`：临时检索缓存、上下文打包缓存

## 22. 包级 owner 与协作边界建议

为了避免多角色协作时频繁交叉修改，建议按包划分责任面：

| 包 | 主责任角色 | 次责任角色 |
| --- | --- | --- |
| `apps/desktop` | 桌面端工程师 | 前端工程师 |
| `packages/db` | 后端工程师 | 平台工程师 |
| `packages/domain` | 架构师 | 后端工程师 |
| `packages/orchestrator` | 平台工程师 | 架构师 |
| `packages/ai` | AI 平台工程师 | 平台工程师 |
| `packages/retrieval` | AI 平台工程师 | 后端工程师 |
| `packages/shared` | 各模块共同维护 | 架构师把关 |
| `packages/ui` | 前端工程师 | 设计系统维护者 |

这样做的目的不是制造壁垒，而是让每个模块先有清晰 owner，再通过 contract 协作，而不是多人同时在同一层随意加逻辑。

## 23. 工程初始化落地模板

### 23.1 第一批建议创建的文件

为了让这份文档可以直接指导初始化，建议项目第一批就落以下关键文件：

```text
workbench/
├── apps/desktop/src/main/index.ts
├── apps/desktop/src/main/ipc/task.ts
├── apps/desktop/src/preload/index.ts
├── apps/desktop/src/renderer/main.tsx
├── apps/desktop/src/renderer/services/desktop-api.ts
├── packages/db/src/client.ts
├── packages/db/src/schema/index.ts
├── packages/shared/src/contracts/task.contract.ts
├── packages/orchestrator/src/engine/workflow-orchestrator.ts
├── packages/ai/src/agents/business-clarification.agent.ts
└── packages/ai/src/agents/technical-clarification.agent.ts
```

### 23.2 第一版最小联通闭环

第一版工程只要能跑通以下闭环，就说明目录设计已经落地成功：

1. Renderer 创建任务
2. Preload 暴露 `createTask`、`startClarification`、`getClarificationView`
3. Main 进程注册对应 IPC
4. Orchestrator 创建 `workflow_run` 并推进到 `BusinessClarifying`
5. `AI SDK` 生成第一轮业务澄清问题
6. 结果写入数据库并回传 Renderer 展示

### 23.3 第二版补强点

在最小闭环跑通后，再继续补：

1. `packages/domain`
2. `packages/retrieval`
3. 事件推送机制
4. `Codex SDK` 技术分析执行器
5. Artifact 与 Approval 相关页面和服务

## 24. 结论

这份目录结构设计的目标，不是把工程“拆得很多”，而是从一开始就把关键边界固定住：

- Electron Main 与 Renderer 的边界
- 数据库层与业务编排层的边界
- 自研 `Workflow Orchestrator` 与 `AI SDK` / `Codex SDK` 的边界
- 共享工具与业务规则的边界

在当前阶段，这套结构既足够支持 MVP 快速推进，又不会让代码在后续几轮开发后失控膨胀。  
补充完公开接口约束、进程调用链、运行时目录和初始化模板之后，它已经不只是“推荐目录树”，而是一份可以直接指导工程初始化、模块分工和后续扩展的项目结构设计文档。  
它也与当前已经产出的数据库设计、需求澄清时序设计和系统架构设计保持一致，可以直接作为项目初始化和模块落盘的依据。
