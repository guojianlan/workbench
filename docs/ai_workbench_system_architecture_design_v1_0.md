# 智能软件交付工作台 系统架构设计文档

> 文档目标：基于现有项目文档，给出一份可用于架构评审、研发分工、实施设计和后续演进的系统架构设计方案  
> 文档版本：V1.0  
> 编制日期：2026-04-09  
> 适用对象：架构师、技术负责人、后端工程师、前端工程师、AI 平台工程师、测试工程师、运维与安全工程师

## 1. 文档边界

### 1.1 输入文档范围

本工作区中的 Markdown 文档已完成清点。与本项目业务直接相关的文档仅包括：

- `docs/ai_workbench_prd_v1_1_structured.md`
- `docs/ai_workbench_technical_requirements_v1_0.md`

工作区下 `.codex/superpowers/**` 中的 Markdown 文档为工具链、插件、测试和平台说明，不属于“智能软件交付工作台”项目本身的业务或技术输入，因此不作为本架构文档的业务依据。

### 1.2 文档目的

本文件在 PRD 和技术需求文档基础上，进一步明确：

- 系统总体架构与模块边界
- 核心服务职责与调用关系
- 核心数据模型与存储方案
- 关键业务流程的执行方式
- AI Agent 与 Workflow 的运行机制
- 权限、安全、审计、可观测性设计
- MVP 到后续服务化演进路径

### 1.3 设计原则

本架构遵循以下原则：

1. 以任务和产物为中心，而不是以聊天记录为中心。
2. 以状态机和审批门控制流程，而不是完全依赖模型自由生成。
3. 以证据和结构化 Schema 提升结果可解释性和可追溯性。
4. 以最小权限和显式审计控制高风险能力。
5. MVP 阶段优先保证主链路闭环，再逐步提升自动化程度。
6. 逻辑边界先清晰，物理拆分后置，优先采用可演进架构。

## 2. 背景与目标

### 2.1 业务背景

当前软件研发流程中，需求澄清、PRD 产出、代码理解、技术设计、任务拆解与开发准备通常分散在多个系统中，导致：

- 需求输入模糊，难以直接进入研发
- 业务上下文和代码上下文割裂
- 技术设计依赖人工在多系统中搜集信息
- 结构化产物沉淀不足，审批和回溯成本高

本系统目标是以统一工作台承接从一句话需求到开发准备的主链路。

### 2.2 架构目标

系统架构需要支撑以下目标：

1. 支持多角色围绕同一 `Task` 协作。
2. 支持以 `Workflow` 为骨架驱动长流程状态流转。
3. 支持多个 `Agent` 在后台协作，并统一汇总为单工作台视角。
4. 支持 `Artifact` 的版本化、审批化、可追溯沉淀。
5. 支持对代码、文档、规则、会话进行结构化上下文组装。
6. 支持高风险节点的人机协同与人工 Gate 控制。
7. 支持流程恢复、失败补偿、审计留痕和后续扩展。

### 2.3 范围界定

本架构优先覆盖以下 MVP 主链路：

`需求发起 -> 需求澄清 -> PRD 生成 -> 需求确认 -> Tech Design Brief -> 技术设计 -> 技术评审 -> 任务拆解与排期 -> 开发准备`

本架构暂不覆盖：

- 自动提交代码到仓库
- 自动发布生产环境
- 无约束前台多 Agent 群聊
- 完整替代 Jira / 飞书 / 项目管理系统

## 3. 架构总览

### 3.1 总体思路

从逻辑架构上，系统拆分为“工作台应用层 + 流程编排层 + Agent 运行层 + 上下文与检索层 + 数据与审计层 + 集成层”。

从物理部署上，MVP 建议采用：

- Electron 桌面客户端
- Electron Main 进程 + Renderer 进程 + Preload 安全桥
- 桌面端 BFF / IPC 聚合层
- 模块化单体业务服务
- 异步任务 Worker
- 自研 Workflow Orchestrator
- `AI SDK` 模型接入层
- `Codex SDK` 编码型 Agent 接入层
- 检索与上下文服务
- 关系型数据库 + 对象存储 + 缓存

这种方案能在 MVP 阶段减少分布式复杂度，同时保留后续独立拆分服务的边界。

### 3.2 逻辑架构图

```mermaid
flowchart TB
    U[产品经理 / 技术负责人 / 开发 / 管理员]
    RENDERER[Electron Renderer<br/>Workbench UI]
    PRELOAD[Preload Secure Bridge]
    MAIN[Electron Main / Desktop BFF]

    APP[Workbench Application]
    WF[Workflow Orchestrator]
    AG[Agent Runtime]
    AISDK[AI SDK Gateway]
    CODEX[Codex SDK Adapter]
    CTX[Context Assembly Service]
    RET[Retrieval Service]
    ART[Artifact Service]
    APR[Approval Service]
    POL[Auth / Policy Service]
    AUD[Audit & Observability]
    INT[Integration Service]

    DB[(Relational DB)]
    OBJ[(Object Storage)]
    REDIS[(Redis / Queue)]
    IDX[(Search / Index)]
    LLM[LLM Provider]
    CODE[Code Repository]
    DOC[Document Sources]
    EXT[Jira / Feishu / Git]
    LOCAL[Local File System / Git / Shell]

    U --> RENDERER
    RENDERER --> PRELOAD
    PRELOAD --> MAIN
    MAIN --> APP
    APP --> WF
    APP --> ART
    APP --> APR
    APP --> POL
    WF --> AG
    AG --> AISDK
    AG --> CODEX
    AG --> CTX
    CTX --> RET
    RET --> CODE
    RET --> DOC
    AISDK --> LLM
    CODEX --> LLM
    MAIN --> LOCAL
    CODEX --> LOCAL
    AG --> ART
    AG --> AUD
    APP --> AUD
    APR --> AUD
    POL --> AUD
    APP --> DB
    WF --> DB
    ART --> DB
    ART --> OBJ
    CTX --> IDX
    RET --> IDX
    AG --> REDIS
    WF --> REDIS
    INT --> EXT
    APP --> INT
```

### 3.3 分层说明

| 分层 | 核心职责 | 设计要求 |
| --- | --- | --- |
| 桌面表现层 | Electron Renderer、任务工作台、管理页面 | 聚焦任务视角、状态可视化和人机协作 |
| 桌面接入层 | Electron Main、Preload、IPC、桌面 BFF | 统一聚合接口、桌面能力桥接和安全隔离 |
| 应用层 | Task、Artifact、Approval、Config 业务编排 | 承接前端操作并协调底层能力 |
| 编排层 | 自研 Workflow Orchestrator 与状态机执行 | 流程驱动、审批门、回退恢复、重试补偿 |
| 智能执行层 | Agent Runtime、`AI SDK`、`Codex SDK` | 多 Agent 协作、Schema 校验、工具权限控制 |
| 上下文层 | Context Pack 组装、代码检索、文档检索 | 强相关、可解释、最小必要上下文 |
| 数据层 | 业务数据、版本数据、索引、日志、审计 | 持久化、可恢复、可审计、可检索 |
| 集成层 | 外部系统同步与通知 | 异步为主、边界清晰、可插拔 |

## 4. 架构决策

### 4.1 MVP 架构形态

MVP 阶段推荐使用“Electron 桌面客户端 + 模块化单体服务 + 异步 Worker”的架构形态，而不是一开始就拆成大量微服务。

原因如下：

- 桌面端更适合承载本地仓库、文件系统、终端和开发环境能力
- 当前业务链路仍在快速定义中，频繁变更服务边界成本高
- 流程、Agent、Artifact、Context 强耦合，过早拆分会增加协调复杂度
- 审批、状态机、版本、审计的核心能力需要优先跑通
- 模块化单体更适合快速闭环并降低部署与测试成本

### 4.2 演进策略

逻辑上先按领域模块清晰分层，后续根据规模和瓶颈再拆分为独立服务。建议演进顺序如下：

1. `Workflow Orchestrator` 与 `Agent Runtime` 首先支持独立伸缩。
2. 检索能力从业务服务中抽离为 `Retrieval Service`。
3. 外部同步能力从应用层抽离为 `Integration Service`。
4. 审计与观测能力下沉到独立基础设施组件。

### 4.3 编排方案选择

当前版本采用“自研编排器 + `AI SDK` 执行层”的方案，而不是引入独立 workflow runtime。

自研编排器由应用层负责实现，核心职责包括：

- 状态持久化
- 节点中断和恢复
- 分支控制
- 节点级重试
- 人工审批 Gate 介入
- 结构化上下文输入和结构化输出驱动
- 阶段切换与准入条件校验

该方案的核心前提是：本产品 workflow 边界清晰、节点固定、由业务系统控制，不需要让通用图引擎主导流程。

### 4.4 模型接入层选择

`AI SDK` 作为统一模型接入层，负责：

- 屏蔽底层模型供应商差异
- 承接流式输出、结构化输出和工具调用抽象
- 支持后续多模型切换与路由
- 统一模型调用日志、错误处理和调用配置

在本架构中，`AI SDK` 不直接承担业务状态机，但会作为编排器内部最主要的智能执行接口，负责需求澄清、结构化输出、普通 function calling 和聊天流式交互。

### 4.5 Codex SDK 接入策略

`Codex SDK` 作为编码型 Agent 能力适配层，建议接入以下场景：

- 代码理解与仓库扫描
- 代码影响分析辅助
- Patch 建议或研发辅助能力预留
- 本地开发环境相关的命令执行编排

在本架构中，`Codex SDK` 不直接承接整条 workflow，而是作为 `Agent Runtime` 下的一类执行能力提供者。其实际权限范围必须受 `Policy Module`、节点模板和当前任务上下文共同约束。

### 4.6 `LangGraph` 的定位

当前版本不将 `LangGraph` 作为必选依赖。  
若后续出现以下需求，可将其作为增强型 runtime 引入：

- 更复杂的图状分支
- 引擎级 durable execution
- 长时间 interrupt / resume
- 更重的 checkpoint 恢复语义
- 可视化图编排或跨天复杂工作流

## 5. 领域模型设计

### 5.1 核心领域对象

系统核心领域对象包括：

- `Workspace`
- `Project`
- `RepositoryBinding`
- `Task`
- `WorkflowDefinition`
- `WorkflowRun`
- `WorkflowNodeRun`
- `AgentDefinition`
- `AgentExecution`
- `ContextPack`
- `Artifact`
- `ArtifactVersion`
- `ApprovalGate`
- `ApprovalRecord`
- `EvidenceRef`
- `AuditLog`

### 5.2 领域关系图

```mermaid
erDiagram
    WORKSPACE ||--o{ PROJECT : contains
    PROJECT ||--o{ REPOSITORY_BINDING : binds
    PROJECT ||--o{ TASK : owns
    TASK ||--|| WORKFLOW_RUN : has
    WORKFLOW_DEFINITION ||--o{ WORKFLOW_RUN : instantiates
    WORKFLOW_RUN ||--o{ WORKFLOW_NODE_RUN : contains
    WORKFLOW_NODE_RUN ||--o{ AGENT_EXECUTION : triggers
    TASK ||--o{ ARTIFACT : produces
    ARTIFACT ||--o{ ARTIFACT_VERSION : versions
    WORKFLOW_NODE_RUN ||--o{ APPROVAL_GATE : waits
    APPROVAL_GATE ||--o{ APPROVAL_RECORD : records
    TASK ||--o{ EVIDENCE_REF : references
```

### 5.3 聚合根建议

为降低事务复杂度，建议以下聚合根：

- `Task`：任务级业务聚合根
- `WorkflowRun`：流程运行态聚合根
- `Artifact`：产物与版本聚合根
- `ApprovalGate`：审批行为聚合根
- `AgentDefinition`：Agent 配置聚合根

### 5.4 核心对象职责

| 对象 | 职责 |
| --- | --- |
| `Task` | 承载业务目标、所属项目、当前阶段和主链路入口 |
| `WorkflowRun` | 承载流程状态、节点进度和恢复点 |
| `WorkflowNodeRun` | 承载单节点输入、输出、状态和重试信息 |
| `Artifact` | 承载某类正式产物，如 PRD 或技术设计 |
| `ArtifactVersion` | 承载每次产物变更的内容与差异 |
| `AgentExecution` | 承载单次 Agent 调用的输入摘要、输出摘要与耗时 |
| `ContextPack` | 承载特定节点和 Agent 所需的最小必要上下文 |
| `EvidenceRef` | 承载关键结论关联的代码或文档证据 |
| `ApprovalGate` | 承载等待审批的节点定义和条件 |
| `ApprovalRecord` | 承载审批结果、意见与审计信息 |

## 6. 模块与服务设计

### 6.1 模块划分

MVP 阶段建议在一个业务应用中划分以下模块：

1. `workspace-module`
2. `task-module`
3. `workflow-module`
4. `artifact-module`
5. `approval-module`
6. `agent-module`
7. `context-module`
8. `retrieval-module`
9. `policy-module`
10. `audit-module`
11. `integration-module`

### 6.2 模块职责说明

#### 6.2.1 Workspace Module

负责：

- Workspace 管理
- Project 管理
- RepositoryBinding 管理
- 成员与角色关系

#### 6.2.2 Task Module

负责：

- 创建任务
- 更新任务基础信息
- 查询任务详情和任务列表
- 驱动任务进入流程

#### 6.2.3 Workflow Module

负责：

- 流程模板定义
- 节点执行编排
- 状态机推进
- 节点重试、回退、暂停、恢复
- 事件发布

#### 6.2.4 Artifact Module

负责：

- PRD、技术设计、任务拆解、开发准备包等产物管理
- 版本生成
- 版本差异比对
- 导出与同步前置数据组装

#### 6.2.5 Approval Module

负责：

- 需求确认 Gate
- 技术评审 Gate
- 开发准备 Gate
- 审批状态回写

#### 6.2.6 Agent Module

负责：

- Agent 配置管理
- Agent 执行入口
- 模型调用适配
- 工具权限限制
- 输出 Schema 校验

#### 6.2.7 Context Module

负责：

- 按节点目标组装 `Context Pack`
- 聚合任务历史、规则、证据、代码引用、文档引用
- 上下文裁剪和摘要

#### 6.2.8 Retrieval Module

负责：

- 代码检索
- 文档检索
- 相似实现检索
- 引用来源定位

#### 6.2.9 Policy Module

负责：

- 用户鉴权
- 工具级权限
- 高风险动作策略控制
- 租户级和项目级边界控制

#### 6.2.10 Audit Module

负责：

- 操作日志
- 审批日志
- Agent 执行日志
- 流程日志
- 指标和埋点接入

#### 6.2.11 Integration Module

负责：

- 对接 Jira / 飞书 / Git 平台
- 导出与同步
- 外部通知和回执处理

### 6.3 模块交互原则

- 前端 Renderer 不直接调用底层 Agent 或检索组件，统一经 Electron Main / 应用层聚合
- 业务状态改变以 `Workflow Module` 为准，不允许前端直接篡改阶段状态
- 关键产物变更必须通过 `Artifact Module`
- 审批必须通过 `Approval Module`
- 所有高风险操作在执行前必须经过 `Policy Module`

## 7. 前端架构设计

### 7.1 页面架构

桌面端采用 `Electron` 架构，UI 运行在 Renderer 进程中。MVP 至少包含以下页面：

- 工作台首页
- 新建任务页
- 任务工作台页
- 产物中心页
- Workflow 配置页
- Agent 配置页

### 7.2 Electron 分层设计

桌面端建议拆为以下三层：

- `Renderer`：承载界面渲染、交互状态和页面路由
- `Preload`：暴露最小必要 IPC 接口，隔离 Node 能力
- `Main`：负责窗口生命周期、本地能力桥接、桌面级权限控制和请求聚合

其中：

- `Renderer` 不直接访问文件系统、Shell、Git 和敏感本地能力
- `Preload` 只暴露白名单 API
- `Main` 统一代理本地执行与远程业务服务调用

### 7.3 任务工作台主布局

任务工作台是核心页面，分为四个区域：

- 左侧流程导航区
- 中间 Chat 主区
- 右侧证据区
- 底部或右下产物区

### 7.4 前端状态模型

前端应维护任务级和节点级双层状态：

- 任务级：当前阶段、审批状态、阻塞状态、最近更新时间
- 节点级：执行中、待用户输入、待审批、失败可重试、已完成

### 7.5 桌面 BFF 设计

建议由 `Electron Main` 承担桌面侧 BFF 能力，而不是由 Renderer 直接拼装多服务数据。桌面 BFF 负责：

- 聚合任务详情、当前节点、证据、产物摘要
- 屏蔽底层服务结构变化
- 统一前端权限控制与错误码处理
- 输出前端可直接渲染的 ViewModel
- 代理本地文件系统、仓库、终端等能力
- 统一 IPC 安全校验

### 7.6 前端关键设计约束

- 不直接展示多 Agent 后台自由对话
- 明确展示当前阶段、下一步、阻塞原因
- 审批、回退、重试需要显式交互反馈
- 产物版本切换和差异对比需一屏可见
- 禁止 Renderer 直接获得 Node 全能力或不受控系统调用能力

## 8. 后端架构设计

### 8.1 应用服务组织方式

MVP 阶段后端推荐采用分层清晰的模块化单体，并通过“自研 Workflow Orchestrator + `AI SDK` + `Codex SDK`”完成流程与智能能力接入：

- `api`：面向前端和管理端的接口层
- `application`：用例编排层
- `domain`：领域模型和领域服务
- `infrastructure`：数据库、对象存储、队列、模型调用、检索实现、Electron 适配与本地执行接入

### 8.2 业务用例层

关键用例包括：

- CreateTask
- StartWorkflow
- SubmitClarificationAnswer
- GeneratePRD
- SubmitRequirementApproval
- BuildTechDesignBrief
- GenerateTechDesign
- SubmitTechReview
- GenerateTaskPlan
- BuildDevReadyPackage
- RetryNodeExecution
- RollbackWorkflowNode

### 8.3 异步执行模型

为避免前端请求阻塞，以下处理建议走异步任务：

- 需求澄清 Agent 执行
- PRD 生成
- 代码检索与影响分析
- Tech Design Brief 组装
- 技术设计生成
- 任务拆解与排期生成
- 外部系统同步

同步接口只负责接收请求、校验权限、创建执行任务和返回状态查询句柄。

### 8.4 领域事件驱动

后端内部建议采用轻量领域事件机制，典型事件包括：

- `task.created`
- `workflow.started`
- `clarification.updated`
- `artifact.generated`
- `approval.requested`
- `approval.completed`
- `context_pack.built`
- `tech_design.generated`
- `workflow.rolled_back`

事件总线在 MVP 可基于数据库事件表或队列实现，无需一开始引入复杂流式平台。

## 9. Workflow 与状态机设计

### 9.1 主流程状态

系统主状态机如下：

- `Draft`
- `BusinessClarifying`
- `RequirementDrafting`
- `TechnicalClarifying`
- `ReadyForRequirementConfirmation`
- `RequirementConfirmed`
- `ReadyForTechDesign`
- `TechDesigning`
- `ReadyForTechReview`
- `TechDesignConfirmed`
- `Planning`
- `ReadyForDevelopment`

### 9.2 状态机设计要求

- 状态推进只能由 `Workflow Orchestrator` 完成
- 每次状态推进都必须校验准入条件
- 每次状态变化必须留下审计记录
- 节点失败不得直接跳过，必须进入失败、重试或回退分支

### 9.3 双阶段澄清设计

需求澄清拆分为两个连续阶段，而不是一个大而全的长对话节点：

1. `BusinessClarifying`
2. `TechnicalClarifying`

两者关系如下：

- `BusinessClarifying` 负责补齐业务目标、用户场景、规则、范围、验收标准
- `RequirementDrafting` 基于业务澄清结果生成 PRD 初稿
- `TechnicalClarifying` 在业务信息基本稳定后，引入代码、文档和系统上下文，补齐技术相关未知项

这种拆分的目标是避免业务问题与技术问题混在同一轮追问中，提升追问效率和可解释性。

### 9.4 节点类型

系统节点建议分为以下类型：

- 用户输入节点
- Agent 执行节点
- 检索节点
- 产物生成节点
- 审批节点
- 汇总输出节点
- 同步节点

### 9.5 节点执行生命周期

每个节点应有统一生命周期：

`pending -> running -> waiting_input / waiting_approval / failed / completed`

对于可重试节点，还应支持：

`failed -> retrying -> running`

### 9.6 回退机制

回退需要支持两类语义：

- 业务回退：审批不通过，返回上游节点补充信息
- 技术回退：节点失败后回到最近稳定检查点

每次回退都必须记录：

- 发起人
- 原因
- 来源节点
- 目标节点
- 回退后是否清空下游数据

### 9.7 自研 Workflow Orchestrator 详细设计

#### 9.7.1 设计目标

`Workflow Orchestrator` 是本系统在应用层实现的轻量编排核心，用于在不引入独立 workflow runtime 的前提下，完成以下职责：

- 驱动任务在固定主链路中流转
- 管理节点执行、暂停、恢复、回退与重试
- 将业务状态与智能执行解耦
- 决定何时调用 `AI SDK`
- 决定何时调用 `Codex SDK`
- 保证所有阶段切换都可追溯、可恢复、可审计

#### 9.7.2 职责边界

`Workflow Orchestrator` 负责：

- 根据 `Task.current_stage` 与节点状态决定下一步动作
- 校验阶段准入条件
- 组装节点级执行上下文
- 调用 Agent Runtime 执行当前节点
- 将节点结果写回数据库
- 根据结果推进、暂停、回退或等待人工输入

`Workflow Orchestrator` 不负责：

- 直接生成自然语言内容
- 直接执行模型调用细节
- 直接管理代码检索实现
- 直接渲染前端页面

换句话说，`Workflow Orchestrator` 决定“现在应该做什么”，而具体“怎么做”交给 `AI SDK`、`Codex SDK`、检索层和 Artifact 层完成。

#### 9.7.3 内部组件建议

建议将自研编排器拆成以下内部组件：

| 组件 | 职责 |
| --- | --- |
| `StageResolver` | 根据任务状态、节点状态、审批状态判断当前应进入哪个节点 |
| `TransitionGuard` | 校验状态切换是否合法，是否满足准入条件 |
| `ExecutionDispatcher` | 根据节点类型分发到 AI、Codex、检索、审批或汇总处理器 |
| `CheckpointStore` | 持久化节点输入、输出、错误、重试次数与恢复点 |
| `RollbackManager` | 处理业务回退与技术回退 |
| `WorkflowPolicyEvaluator` | 判断是否允许调用高风险工具、是否允许进入下阶段 |

#### 9.7.4 最小运行循环

编排器的最小运行循环建议如下：

1. 读取 `Task`、`WorkflowRun`、最近的 `WorkflowNodeRun`
2. 通过 `StageResolver` 判定当前有效节点
3. 通过 `TransitionGuard` 校验进入条件
4. 构建当前节点输入，包括 `Context Pack`
5. 交给 `ExecutionDispatcher` 执行节点
6. 保存节点结果、产物版本、审计日志
7. 根据节点结果决定：
   - 进入下一节点
   - 等待用户输入
   - 等待审批
   - 进入失败重试
   - 进入回退流程

可以抽象成如下伪代码：

```ts
async function runWorkflowStep(taskId: string) {
  const task = await taskRepo.get(taskId);
  const workflowRun = await workflowRepo.getByTaskId(taskId);
  const currentNode = await stageResolver.resolve(task, workflowRun);

  transitionGuard.assertEnterable(task, workflowRun, currentNode);

  const contextPack = await contextService.buildForNode({
    task,
    workflowRun,
    node: currentNode,
  });

  const result = await executionDispatcher.execute({
    task,
    workflowRun,
    node: currentNode,
    contextPack,
  });

  await checkpointStore.saveNodeResult({
    task,
    workflowRun,
    node: currentNode,
    result,
  });

  return stageResolver.decideNext(task, workflowRun, result);
}
```

#### 9.7.5 节点执行分发表

建议在 `ExecutionDispatcher` 中使用显式节点分发表，而不是散落的 if/else 逻辑。

| 节点类型 | 处理器 | 典型实现 |
| --- | --- | --- |
| `business_clarification` | `AiClarificationHandler` | 调用 `AI SDK` 生成本轮业务追问或缺失项 |
| `requirement_drafting` | `RequirementDraftHandler` | 调用 `AI SDK` 输出结构化 PRD 草稿 |
| `technical_analysis` | `CodexAnalysisHandler` | 调用 `Codex SDK` 分析代码上下文、模块、风险 |
| `technical_clarification` | `AiTechnicalClarificationHandler` | 基于业务结论与代码分析结果生成技术追问 |
| `approval` | `ApprovalGateHandler` | 创建审批记录并将节点置为 `waiting_approval` |
| `artifact_finalize` | `ArtifactFinalizeHandler` | 生成正式产物版本并更新当前版本指针 |

#### 9.7.6 与 `AI SDK` 的集成方式

编排器与 `AI SDK` 的关系是“调用者”和“执行者”的关系。

推荐调用模式：

- 业务澄清：`generateObject`
- 技术澄清问题生成：`generateObject`
- 面向用户的流式回复：`streamText`
- PRD、技术设计、任务拆解等正式产物：先结构化输出，再转 Markdown

推荐原则：

- 编排器只传入本轮需要的 `Context Pack`
- 每轮只生成少量高优先级问题
- 追问结果必须回写为结构化字段，而不是只留在消息历史中

#### 9.7.7 与 `Codex SDK` 的集成方式

编排器调用 `Codex SDK` 时，不应把它当成完整 workflow 主控，而应把它当成某些节点的“分析执行器”。

推荐触发点：

- 进入 `TechnicalClarifying` 前
- 业务澄清完成且 PRD 草稿初步稳定后
- 系统需要判断相关模块、复用点、依赖和技术风险时

推荐输出格式：

```json
{
  "related_modules": [],
  "reuse_candidates": [],
  "risk_points": [],
  "technical_unknowns": [],
  "recommended_questions": []
}
```

编排器拿到这些结果后，再决定是否进入下一轮技术追问。

#### 9.7.8 状态持久化要求

自研编排器的关键不是“会调模型”，而是“状态必须落地”。

每次节点执行至少需要持久化以下信息：

- `task_id`
- `workflow_run_id`
- `node_run_id`
- `node_type`
- `input_snapshot`
- `context_pack_snapshot`
- `execution_backend`
- `result_status`
- `output_snapshot`
- `error_message`
- `retry_count`
- `started_at`
- `finished_at`

这样才能支持：

- 中断恢复
- 节点重试
- 人工回溯
- 问题定位
- 成本统计

#### 9.7.9 恢复策略

当系统重启、桌面端关闭后重开、或用户中途离开时，编排器应能根据数据库状态恢复当前节点。

恢复规则建议如下：

- `waiting_input`：直接恢复到待用户补充状态
- `waiting_approval`：恢复到待审批状态
- `running` 且长时间未完成：标记为 `failed_recoverable`
- `failed_recoverable`：允许用户手动重试
- `completed`：继续解析是否进入下一节点

#### 9.7.10 为什么不是“把流程写死在调用里”

如果不做编排器，而只是把流程写在某个调用链中，例如“先问业务 -> 再生成 PRD -> 再问技术 -> 再生成方案”，短期看实现快，但很快会遇到问题：

- 某一步失败后难以重试
- 难以插入审批 Gate
- 中断恢复困难
- 很难支持用户补充信息后局部重跑
- 流程逻辑会散落在多个服务函数中

因此，本项目虽然不引入独立 workflow runtime，但仍然必须有一个显式的应用层编排器。

## 10. Agent 运行时架构

### 10.1 Agent 运行模型

一个 `AgentExecution` 包括以下阶段：

1. 加载 Agent 定义
2. 校验执行权限
3. 构建 `Context Pack`
4. 选择执行后端：`AI SDK` 或 `Codex SDK`
5. 组装 Prompt / Schema / 工具清单
6. 发起模型调用或编码型 Agent 执行
7. 校验结构化输出
8. 产出 Artifact 或中间结果
9. 写入日志和指标

### 10.2 执行后端分工

建议按以下方式划分：

- `Workflow Orchestrator`：负责节点调度、状态推进、恢复、回退和准入校验
- `AI SDK`：负责通用大模型访问、流式输出、结构化输出与工具调用抽象
- `Codex SDK`：负责编码型 Agent、代码仓相关操作和开发环境辅助能力

选择原则如下：

- 需求澄清、PRD 生成、总结类节点优先走 `AI SDK`
- 技术澄清前的代码上下文推导、仓库扫描、代码变更建议类节点优先考虑 `Codex SDK`
- 所有节点的执行顺序与状态推进统一由 `Workflow Orchestrator` 驱动

### 10.3 需求澄清节点的混合式编排

需求澄清节点采用“应用层编排 + `AI SDK` 主对话 + `Codex SDK` 定向辅助”的混合模式。

推荐执行方式如下：

1. 进入 `BusinessClarifying`
2. 由 `AI SDK` 生成本轮最关键的 1-3 个业务追问
3. 将用户回答写回结构化状态
4. 达到业务完整度阈值后生成 PRD 初稿
5. 进入 `TechnicalClarifying`
6. 由检索层与 `Codex SDK` 辅助分析相关代码、模块、复用点与风险
7. 再由 `AI SDK` 基于当前 `Context Pack` 向用户发起技术相关追问

这种方式下：

- `Codex SDK` 不是长对话主控
- `AI SDK` 也不是一次性生成整段追问脚本
- 系统每一轮只生成“下一轮最该问的问题”
- 所有轮次状态都落在数据库中，由编排器显式控制

### 10.4 Agent 分类

MVP 至少包含：

- 需求澄清 Agent
- 需求结构化 Agent
- 代码理解 Agent
- 技术方案 Agent
- 任务拆解 Agent
- 排期评估 Agent
- QA / 验收 Agent

### 10.5 Agent 执行隔离

每次 Agent 执行必须绑定：

- `task_id`
- `workflow_run_id`
- `node_run_id`
- `agent_definition_id`
- `workspace_id`
- `project_id`

这样可以保证：

- 数据隔离
- 权限判断
- 成本统计
- 失败定位
- 审计追溯

### 10.6 工具权限模型

Agent 工具权限分为三层：

1. 系统层：平台是否允许此类工具存在
2. 模板层：当前 Workflow 节点是否允许使用
3. 执行层：当前任务和当前用户上下文是否允许调用

任一层不通过，工具调用都必须被拒绝并记录。

对于本地能力，还需追加第四层限制：

4. 桌面执行层：Electron Main 是否允许访问本地文件系统、Shell、Git 或其他系统能力

### 10.7 输出校验策略

所有 Agent 输出必须先进入结构化 Schema，再转换为页面文案或 Markdown 文档。  
关键流程不得直接基于自由文本结果推进。

### 10.8 失败补偿策略

按失败类型采用不同补偿方式：

| 失败类型 | 处理方式 |
| --- | --- |
| 模型超时 | 自动重试，达到上限后转人工 |
| 输出不合法 | 触发二次修复或重新生成 |
| 上下文不足 | 输出缺失项并等待补充 |
| 检索失败 | 标记证据缺失，允许补充来源后重试 |
| 权限拒绝 | 阻断执行并提示审批或配置修复 |

## 11. Context Pack 与检索架构

### 11.1 Context Pack 目标

`Context Pack` 是 Agent 执行的标准输入载体，用于避免两类问题：

- 上下文过多，导致模型成本高、噪音大
- 上下文不足，导致结果偏离或不可落地

### 11.2 Context Pack 标准结构

建议结构如下：

```json
{
  "objective": "当前节点目标",
  "current_stage": "当前流程阶段",
  "task_summary": "任务摘要",
  "chat_summary": "历史对话摘要",
  "pending_questions": [],
  "related_code_refs": [],
  "related_docs": [],
  "constraints": {
    "business": [],
    "technical": [],
    "security": [],
    "time": []
  },
  "output_schema": {},
  "evidence_summary": []
}
```

### 11.3 检索架构

检索层建议拆为三部分：

- `Code Retrieval`：代码仓、目录、文件、类、函数、接口、Schema
- `Doc Retrieval`：历史 PRD、技术设计、API 文档、规范文档
- `Rule Retrieval`：组织规则、命名规范、评审规范、权限规则

### 11.4 检索实现建议

MVP 可采用“结构化索引 + 关键字检索 + 规则化摘要”的组合策略，不要求一开始就引入复杂的多模态或大规模向量检索系统。

建议能力包括：

- 仓库元信息索引
- 文件路径和符号级索引
- 文档标题和章节级索引
- 结果摘要化
- 证据引用回链

### 11.5 证据模型

每个关键结论都应至少附带一条 `EvidenceRef`，包括：

- 来源类型
- 来源定位
- 摘要
- 引用原因
- 置信度

### 11.6 裁剪策略

上下文裁剪建议按以下优先级进行：

1. 当前阶段直接相关的结论
2. 最近确认过的业务约束
3. 与当前模块最相关的代码证据
4. 技术负责人最新补充的约束
5. 历史相似实现

## 12. 数据存储设计

### 12.1 存储分层

建议采用以下存储组合：

- 关系型数据库：业务主数据、状态、审批、执行记录
- 对象存储：Markdown 文档、JSON 原文、导出文件
- Redis / Queue：异步任务、短期缓存、分布式锁
- 搜索索引：代码和文档检索索引

### 12.2 数据分布建议

| 数据类型 | 存储建议 |
| --- | --- |
| Task / Workflow / Approval / Audit 元数据 | 关系型数据库 |
| Artifact Markdown 正文 | 对象存储 |
| Artifact 结构化 JSON | 关系型数据库或对象存储 |
| 检索索引 | 搜索引擎或符号索引库 |
| 短期会话缓存 | Redis |

### 12.3 事务边界

建议在以下范围内保证强一致：

- 任务创建和 WorkflowRun 初始化
- 审批记录写入和状态回写
- ArtifactVersion 创建和 Artifact 当前版本更新

以下场景可采用最终一致：

- 检索索引更新
- 外部系统同步
- 指标上报
- 通知发送

### 12.4 版本管理策略

`Artifact` 与 `ArtifactVersion` 采用一主多版本结构。

原则如下：

- 任一正式产物都必须有版本号
- 每次生成或人工改写都形成新版本
- 审批应作用于具体版本
- 历史版本不可覆盖，只能新增

## 13. 核心流程设计

### 13.1 需求发起到 PRD 生成

```mermaid
sequenceDiagram
    participant U as 用户
    participant FE as Workbench UI
    participant APP as App Service
    participant WF as Workflow Engine
    participant AG as Clarification Agent
    participant ART as Artifact Service

    U->>FE: 创建任务并启动
    FE->>APP: createTask / startWorkflow
    APP->>WF: 初始化 WorkflowRun
    WF->>AG: 执行需求澄清
    AG-->>WF: 返回缺失项 / 摘要 / 完整度
    WF-->>FE: 等待用户补充或达标
    U->>FE: 补充信息
    FE->>APP: submitClarificationAnswer
    APP->>WF: 继续节点执行
    WF->>AG: 生成 PRD 输入
    WF->>ART: 创建 PRD ArtifactVersion
    ART-->>FE: 返回 PRD V1
```

### 13.2 PRD 确认到技术设计

```mermaid
sequenceDiagram
    participant PM as 产品负责人
    participant APP as App Service
    participant APR as Approval Service
    participant WF as Workflow Engine
    participant CTX as Context Service
    participant RET as Retrieval Service
    participant AG as Tech Design Agent
    participant ART as Artifact Service

    PM->>APP: 提交 PRD 审批
    APP->>APR: 记录审批结果
    APR->>WF: 推进到 RequirementConfirmed
    WF->>CTX: 构建 Tech Design Brief
    CTX->>RET: 检索代码 / 文档 / 规则
    RET-->>CTX: 返回证据与上下文
    CTX-->>WF: 输出 Context Pack / Brief
    WF->>AG: 生成技术设计
    AG->>ART: 创建技术设计版本
    ART-->>APP: 返回技术设计文档
```

### 13.3 技术评审到开发准备

```mermaid
sequenceDiagram
    participant TL as 技术负责人
    participant APP as App Service
    participant APR as Approval Service
    participant WF as Workflow Engine
    participant AG1 as Task Planning Agent
    participant AG2 as QA Agent
    participant ART as Artifact Service

    TL->>APP: 提交技术评审
    APP->>APR: 写入评审结论
    APR->>WF: 推进到 Planning
    WF->>AG1: 生成任务拆解与排期
    WF->>AG2: 生成测试重点
    AG1->>ART: 写入任务清单
    AG2->>ART: 写入测试关注项
    WF->>ART: 汇总开发准备包
    ART-->>APP: 开发准备完成
```

## 14. 接口设计原则

### 14.1 接口风格

MVP 建议采用 REST API，对长时任务配合状态查询或服务端推送能力。

### 14.2 接口分类

接口建议按以下域划分：

- Task API
- Workflow API
- Artifact API
- Approval API
- Config API
- Audit API

### 14.3 关键接口示例

| 接口 | 说明 |
| --- | --- |
| `POST /api/tasks` | 创建任务 |
| `POST /api/tasks/{id}/start` | 启动任务 |
| `POST /api/tasks/{id}/clarifications` | 提交澄清回答 |
| `GET /api/tasks/{id}` | 获取任务详情 |
| `GET /api/tasks/{id}/workspace-view` | 获取任务工作台聚合视图 |
| `GET /api/tasks/{id}/artifacts` | 获取产物列表 |
| `POST /api/approvals/requirement` | 提交需求确认 |
| `POST /api/approvals/tech-review` | 提交技术评审 |
| `POST /api/workflows/node-retry` | 重试节点 |
| `POST /api/workflows/node-rollback` | 回退节点 |

### 14.4 接口设计约束

- 聚合读接口由 BFF 提供，减少前端多次请求
- 写接口必须显式校验权限和状态机合法性
- 长时任务接口应返回 `execution_id` 或状态查询句柄
- 关键写操作应具备幂等保护

## 15. 安全与权限架构

### 15.1 安全目标

系统需要同时控制三类风险：

- 数据泄漏风险
- 越权操作风险
- 高风险工具误调用风险

### 15.2 权限模型

权限建议拆为四层：

1. Workspace 级访问权限
2. Project 级资源权限
3. Task / Artifact 级操作权限
4. Tool / Action 级执行权限

### 15.3 审批与高风险控制

以下动作必须受审批或策略管控：

- 高风险代码写入
- 外部系统批量写入
- 变更 Workflow 定义
- 变更 Agent 权限
- 导出敏感上下文

### 15.4 数据隔离

- 不同 Workspace 的数据必须物理或逻辑隔离
- 检索层必须带租户和项目过滤条件
- 审计日志需要保留访问主体和访问范围

### 15.5 敏感信息处理

- 日志和证据摘要应支持脱敏
- 模型输入应避免直接传递无关敏感数据
- 对外同步前应执行字段级过滤

## 16. 审计与可观测性设计

### 16.1 审计范围

必须审计以下行为：

- 创建与编辑任务
- 状态流转
- 审批动作
- Agent 执行
- Artifact 生成和版本切换
- Workflow / Agent 配置变更
- 高风险工具调用

### 16.2 指标设计

需提供以下核心指标：

- 从需求发起到 PRD 初稿时长
- 从 PRD 确认到技术设计初稿时长
- Agent 执行成功率
- 节点重试率
- 技术设计评审通过率
- 退回修改率
- 审批平均等待时长

### 16.3 日志设计

日志按三类区分：

- 业务日志：任务、状态、审批、产物
- 技术日志：接口、错误、耗时、队列消费
- 审计日志：主体、动作、对象、结果、时间

### 16.4 追踪设计

建议全链路以如下字段串联：

- `request_id`
- `task_id`
- `workflow_run_id`
- `node_run_id`
- `agent_execution_id`
- `artifact_id`

## 17. 部署与基础设施设计

### 17.1 MVP 部署形态

建议部署拓扑如下：

- `desktop-app`：Electron 桌面客户端，包含 Renderer / Preload / Main
- `api-app`：应用服务与管理接口
- `worker-app`：异步任务和 Agent 执行
- `workflow-orchestrator`：自研流程编排组件，可内嵌于 `api-app` 或 `worker-app`
- `model-gateway`：`AI SDK` 接入层，可内嵌于 `worker-app` 或单独抽象
- `codex-adapter`：`Codex SDK` 适配层，可先与 `worker-app` 同部署
- `db`：关系型数据库
- `redis`：缓存、队列、锁
- `object-storage`：产物正文和导出文件
- `search-index`：文档与代码索引

### 17.2 部署原则

- 桌面端与服务端解耦发布
- Electron Main 与 Renderer 通过安全 IPC 通信
- Worker 可独立扩容
- 状态机和异步执行需支持水平扩展
- 存储和索引采用托管或成熟中间件优先

### 17.3 容灾与恢复

MVP 阶段至少满足：

- 流程状态可恢复
- 异步任务可重试
- 产物正文不丢失
- 审计日志可追溯

## 18. 非功能设计

### 18.1 性能

建议目标：

- 创建任务接口 P95 小于 1 秒
- 聚合详情接口 P95 小于 1.5 秒
- 审批写接口 P95 小于 800 毫秒
- Agent 长任务通过异步执行，不阻塞用户请求

### 18.2 可扩展性

架构需支持未来扩展：

- 更多 Agent 类型
- 更多 Workflow 模板
- 多模型接入
- 更多外部连接器
- 代码建议和 PR 草稿

### 18.3 可维护性

- 领域边界清晰
- 配置与代码解耦
- Schema 显式化
- 事件命名规范统一

### 18.4 可测试性

应支持以下测试层次：

- 领域逻辑单元测试
- 状态机流转测试
- Agent 输出 Schema 测试
- 集成测试
- 端到端验收测试

## 19. 实施路线建议

### 19.1 Phase 1：主链路底座

优先完成：

- Electron 桌面壳与 Main / Renderer / Preload 基础骨架
- Task / Workflow / Artifact / Approval 核心模型
- 工作台基础页面
- 需求澄清和 PRD 生成
- PRD 审批
- 基础审计和版本管理

### 19.2 Phase 2：技术设计闭环

优先完成：

- 自研 `Workflow Orchestrator` 落地
- `AI SDK` 统一模型接入
- `Codex SDK` 代码理解能力接入
- Context Pack
- Retrieval Service
- 代码影响分析
- Tech Design Brief
- 技术设计生成与技术评审

### 19.3 Phase 3：开发准备闭环

优先完成：

- 任务拆解与排期
- QA / 验收建议
- 开发准备包
- 基础导出和同步

### 19.4 Phase 4：增强与拆分

按需要推进：

- 独立检索服务
- 独立 Agent 运行时
- 外部系统双向同步
- 代码建议和 PR 草稿

## 20. 架构风险与待定事项

### 20.1 架构风险

- 若检索质量不足，技术设计结果会缺少可信证据
- 若上下文裁剪策略不稳，模型输出可能过长或偏离
- 若状态机与审批逻辑设计过弱，系统会退化为聊天工具
- 若审计和权限收敛不足，高风险动作会带来安全隐患

### 20.2 待定事项

以下问题仍需后续架构评审确认：

1. `Electron Main` 中本地能力开放到什么粒度，尤其是文件系统、Git、Shell 与终端能力。
2. `Workflow Orchestrator` 放在 `api-app` 还是 `worker-app` 更合适，以及跨进程状态同步方式。
3. `AI SDK` 是否仅作为 SDK 内嵌，还是额外抽象为统一模型网关。
4. `Codex SDK` 的能力边界在 MVP 阶段开放到什么程度，是否仅限只读代码理解，还是允许受控执行命令。
5. 技术澄清阶段何时触发 `Codex SDK` 辅助分析，以及触发阈值如何定义。
6. 检索层是否需要在 MVP 就引入独立搜索引擎。
7. Artifact 正文和结构化 JSON 的最终落库存储策略。
8. 与组织账号体系和权限系统的集成方式。
9. Jira / 飞书 / Git 同步的触发时机和写入边界。

## 21. 结论

“智能软件交付工作台”本质上不是一个聊天应用，而是一个围绕 `Task`、`Workflow`、`Agent`、`Context Pack` 和 `Artifact` 构建的软件交付操作系统。

本架构的核心取舍是：

- 用 Electron 承载桌面端工作台和本地开发环境能力桥接
- 用状态机和审批门保证确定性
- 用自研 `Workflow Orchestrator` 驱动流程和状态机
- 用 `AI SDK` 与 `Codex SDK` 分别承接通用模型能力和编码型 Agent 能力
- 用 Agent 提升需求澄清、代码理解和方案生成效率
- 用“业务澄清 -> 技术澄清”的双阶段设计控制追问节奏
- 用 Context Pack 和 EvidenceRef 保证结果可信度
- 用版本、审计和权限体系保证可追溯和可控
- 用模块化单体 + Worker 方案平衡 MVP 速度与后续演进空间

在现有资料约束下，这是一条风险可控、实现成本可接受、且足够支持后续扩展的架构路径。
