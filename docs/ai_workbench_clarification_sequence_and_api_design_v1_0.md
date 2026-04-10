# 智能软件交付工作台 需求澄清节点时序与接口设计文档

> 文档目标：定义“需求澄清”节点的执行时序、状态流转、前后端接口、Agent 调用关系与异常处理方式，作为需求澄清主链路的实现依据  
> 文档版本：V1.0  
> 编制日期：2026-04-10  
> 适用对象：桌面端工程师、主进程工程师、后端工程师、AI 平台工程师、测试工程师  
> 关联文档：[ai_workbench_system_architecture_design_v1_0.md](/Users/apple/Desktop/project/workbench/docs/ai_workbench_system_architecture_design_v1_0.md)  
> 关联文档：[ai_workbench_database_schema_design_v1_0.md](/Users/apple/Desktop/project/workbench/docs/ai_workbench_database_schema_design_v1_0.md)

## 1. 文档说明

### 1.1 编写目的

本文件聚焦“需求澄清”节点，解决以下实现问题：

- 用户发起任务后，需求澄清如何开始
- 业务澄清与技术澄清如何分阶段推进
- `AI SDK` 与 `Codex SDK` 分别在什么时候介入
- 每轮追问的输入输出是什么
- 哪些接口由前端调用，哪些由编排器内部触发
- 什么时候进入 PRD 草稿生成
- 中断、失败、回退、重试时如何处理

### 1.2 适用范围

本文件仅覆盖以下阶段：

- `Draft`
- `BusinessClarifying`
- `RequirementDrafting`
- `TechnicalClarifying`
- `ReadyForRequirementConfirmation`

不覆盖以下后续阶段的详细接口：

- `RequirementConfirmed`
- `ReadyForTechDesign`
- `TechDesigning`
- `ReadyForTechReview`

### 1.3 设计目标

需求澄清节点设计需要同时满足：

1. 用户能在桌面端以对话方式持续补充信息。
2. 每轮澄清都能被结构化回写，而不是只保留聊天文本。
3. 业务澄清和技术澄清分阶段进行，避免一次性问太多问题。
4. 技术相关追问必须结合已有业务结论和代码上下文分析。
5. 任意中断后都可以恢复到正确轮次和正确状态。

## 2. 节点范围与参与方

### 2.1 参与方

| 参与方 | 职责 |
| --- | --- |
| 用户 | 输入一句话需求、回答系统追问、确认或补充信息 |
| Electron Renderer | 展示对话、阶段、问题、摘要与状态 |
| Electron Main / Desktop BFF | 聚合接口、转发请求、协调本地能力 |
| Workflow Orchestrator | 决定当前阶段、下一步动作与状态推进 |
| AI SDK 执行器 | 生成业务追问、技术追问、澄清结构化结果和 PRD 草稿 |
| Codex SDK 执行器 | 在技术澄清前输出代码上下文分析与技术未知项 |
| Context Service | 组装当前轮次所需 `Context Pack` |
| Artifact Service | 在需求澄清完成后生成 PRD 草稿版本 |

### 2.2 节点边界

需求澄清主节点内部拆为三个连续子阶段：

1. `BusinessClarifying`
2. `RequirementDrafting`
3. `TechnicalClarifying`

它们的作用分别是：

- `BusinessClarifying`：补齐业务目标、场景、规则、范围、验收等信息
- `RequirementDrafting`：基于业务澄清结果生成结构化 PRD 草稿
- `TechnicalClarifying`：结合代码上下文分析补齐技术未知项，为进入后续技术设计做准备

## 3. 关键状态与判断条件

### 3.1 任务阶段

需求澄清阶段涉及以下 `task.current_stage`：

- `Draft`
- `BusinessClarifying`
- `RequirementDrafting`
- `TechnicalClarifying`
- `ReadyForRequirementConfirmation`

### 3.2 节点运行状态

`workflow_node_runs.status` 可能取值：

- `pending`
- `running`
- `waiting_input`
- `waiting_approval`
- `failed`
- `failed_recoverable`
- `completed`

### 3.3 业务澄清完成条件

满足以下条件时可结束 `BusinessClarifying`：

- 关键业务槽位达到完整度阈值
- 至少已确认目标、用户、场景、规则、范围、验收中的关键项
- 本轮推荐问题为空或降为低优先级
- `business_completeness_score` 达到配置阈值

### 3.4 技术澄清完成条件

满足以下条件时可结束 `TechnicalClarifying`：

- 代码上下文分析已完成
- 关键技术未知项已收敛到可接受范围
- 相关模块、潜在依赖、复用点和主要风险已识别
- 不再需要新增高优先级技术追问

## 4. 节点输入输出定义

### 4.1 `BusinessClarifying` 输入

- `Task.goal`
- 历史任务摘要
- 当前已确认 `clarification_slots`
- 当前轮次 `clarification_rounds`
- 最近对话消息
- 项目级规则与模板

### 4.2 `BusinessClarifying` 输出

- 本轮推荐业务追问
- 缺失槽位列表
- 已确认事实摘要
- `business_completeness_score`
- 更新后的 `clarification_slots`

### 4.3 `RequirementDrafting` 输入

- 已确认业务澄清槽位
- 业务澄清摘要
- 关键待确认项
- PRD 输出 schema

### 4.4 `RequirementDrafting` 输出

- PRD 草稿结构化结果
- PRD Markdown 草稿
- PRD 版本记录
- 当前未关闭的业务待确认项

### 4.5 `TechnicalClarifying` 输入

- PRD 草稿结构化内容
- 业务澄清结果
- `Codex SDK` 输出的代码分析结果
- 相关仓库、模块、接口、规则、证据引用
- 技术澄清输出 schema

### 4.6 `TechnicalClarifying` 输出

- 本轮技术追问
- 技术未知项列表
- 相关模块与复用点
- 风险点列表
- `technical_completeness_score`
- 更新后的技术澄清槽位

## 5. 时序设计

### 5.1 总体时序

```mermaid
sequenceDiagram
    participant U as 用户
    participant R as Renderer
    participant M as Electron Main
    participant APP as App Service
    participant WF as Workflow Orchestrator
    participant CTX as Context Service
    participant AI as AI SDK
    participant CX as Codex SDK
    participant ART as Artifact Service
    participant DB as SQLite

    U->>R: 输入一句话需求并创建任务
    R->>M: createTaskAndStart
    M->>APP: 创建任务并启动流程
    APP->>WF: runWorkflowStep(taskId)
    WF->>CTX: build business context
    CTX-->>WF: Context Pack
    WF->>AI: 生成第一轮业务追问
    AI-->>WF: 推荐问题 + 缺失槽位 + 完整度
    WF->>DB: 写入 node/message/slots/rounds
    WF-->>APP: waiting_input
    APP-->>M: 返回当前任务视图
    M-->>R: 展示追问
    U->>R: 回答问题
    R->>M: submitClarificationAnswer
    M->>APP: 提交回答
    APP->>WF: runWorkflowStep(taskId)
    WF->>AI: 再次业务澄清
    AI-->>WF: 更新结果
    WF->>DB: 写入澄清结果
    alt 业务已收敛
        WF->>AI: 生成 PRD 草稿
        AI-->>WF: PRD draft
        WF->>ART: create PRD artifact version
        ART->>DB: 写 PRD 版本
        WF->>CX: 技术分析
        CX-->>WF: 相关模块/风险/推荐问题
        WF->>AI: 生成技术追问
        AI-->>WF: 技术问题
        WF->>DB: 写入技术澄清轮次
        WF-->>APP: stage=TechnicalClarifying
    else 业务未收敛
        WF-->>APP: stage=BusinessClarifying
    end
```

### 5.2 业务澄清单轮时序

```mermaid
sequenceDiagram
    participant APP as App Service
    participant WF as Workflow Orchestrator
    participant CTX as Context Service
    participant AI as AI SDK
    participant DB as SQLite

    APP->>WF: runWorkflowStep(taskId)
    WF->>DB: 读取 task / workflow_run / latest node / slots / messages
    WF->>CTX: build context for business clarification
    CTX-->>WF: business context pack
    WF->>AI: generateObject(clarification round schema)
    AI-->>WF: known_facts + missing_slots + recommended_questions
    WF->>DB: 写 clarification_rounds
    WF->>DB: upsert clarification_slots
    WF->>DB: 写 task_messages(assistant question)
    WF->>DB: 更新 tasks.business_completeness_score
    WF-->>APP: waiting_input or move_next
```

### 5.3 技术澄清单轮时序

```mermaid
sequenceDiagram
    participant APP as App Service
    participant WF as Workflow Orchestrator
    participant CTX as Context Service
    participant CX as Codex SDK
    participant AI as AI SDK
    participant DB as SQLite

    APP->>WF: runWorkflowStep(taskId)
    WF->>CTX: build context for technical clarification
    CTX-->>WF: technical context pack
    WF->>CX: analyze related code and risks
    CX-->>WF: related_modules + risk_points + recommended_questions
    WF->>AI: generateObject(technical clarification schema)
    AI-->>WF: final technical questions + unknowns
    WF->>DB: 写 agent_executions / context_packs / clarification_rounds
    WF->>DB: upsert technical clarification_slots
    WF->>DB: 写 task_messages
    WF-->>APP: waiting_input or move_next
```

## 6. 前端交互设计

### 6.1 页面展示要求

Renderer 端至少展示以下信息：

- 当前阶段：业务澄清 / PRD 草稿 / 技术澄清
- 本轮问题列表
- 已确认信息摘要
- 当前缺失项
- 当前完整度
- 是否等待输入
- 是否等待系统分析

### 6.2 交互规则

- 每轮最多展示 1-3 个高优先级问题
- 用户提交回答后，本轮输入区进入 loading 状态
- 如果节点进入 `waiting_input`，前端恢复可输入状态
- 如果节点进入 `running`，前端显示“系统正在分析”
- 如果节点进入 `failed_recoverable`，前端展示“重试”按钮

### 6.3 输入形式

MVP 支持以下输入形式：

- 自由文本回答
- 补充背景说明
- 针对待确认项逐条回答

后续可扩展：

- 表单化补全
- 多选枚举
- 文件补充

## 7. API 设计总览

### 7.1 设计原则

- 接口按“任务视图 + 节点动作”组织
- 前端只调用应用服务聚合接口，不直接操作底层节点表
- 所有写接口都必须校验当前阶段与当前状态是否合法
- 长时执行接口采用“触发 + 拉取当前视图”模式

### 7.2 主要接口清单

| 接口 | 方法 | 作用 |
| --- | --- | --- |
| `/api/tasks` | `POST` | 创建任务 |
| `/api/tasks/{taskId}/start` | `POST` | 启动任务并进入澄清 |
| `/api/tasks/{taskId}/clarification-view` | `GET` | 获取需求澄清页面聚合视图 |
| `/api/tasks/{taskId}/clarification-answer` | `POST` | 提交本轮澄清回答 |
| `/api/tasks/{taskId}/clarification-next` | `POST` | 主动触发下一轮澄清 |
| `/api/tasks/{taskId}/clarification-history` | `GET` | 获取澄清历史 |
| `/api/tasks/{taskId}/clarification-retry` | `POST` | 重试当前失败节点 |
| `/api/tasks/{taskId}/clarification-rollback` | `POST` | 回退到上一个澄清节点 |

## 8. 接口详细设计

### 8.1 创建任务

**接口**

```http
POST /api/tasks
```

**请求体**

```json
{
  "workspaceId": "ws_001",
  "projectId": "proj_001",
  "title": "会员成长体系",
  "goal": "我们想做会员成长体系",
  "repositoryBindingIds": ["repo_001"],
  "priority": "high"
}
```

**响应体**

```json
{
  "taskId": "task_001",
  "workflowRunId": "wr_001",
  "currentStage": "Draft",
  "status": "pending"
}
```

### 8.2 启动任务并进入澄清

**接口**

```http
POST /api/tasks/{taskId}/start
```

**作用**

- 将任务从 `Draft` 推进到 `BusinessClarifying`
- 创建首个 `workflow_node_run`
- 触发第一轮业务追问生成

**响应体**

```json
{
  "taskId": "task_001",
  "currentStage": "BusinessClarifying",
  "status": "waiting_input",
  "currentNodeRunId": "wnr_001"
}
```

### 8.3 获取需求澄清聚合视图

**接口**

```http
GET /api/tasks/{taskId}/clarification-view
```

**用途**

为 Renderer 提供一份可直接渲染的需求澄清工作台视图。

**响应体**

```json
{
  "task": {
    "id": "task_001",
    "title": "会员成长体系",
    "goal": "我们想做会员成长体系",
    "currentStage": "BusinessClarifying",
    "status": "waiting_input",
    "businessCompletenessScore": 0.6,
    "technicalCompletenessScore": null
  },
  "currentNode": {
    "nodeRunId": "wnr_001",
    "nodeType": "business_clarification",
    "status": "waiting_input",
    "attemptNo": 1
  },
  "currentQuestions": [
    {
      "questionId": "q_001",
      "question": "这次会员成长体系的核心业务目标是什么？",
      "reason": "当前缺少目标定义",
      "priority": "high"
    }
  ],
  "knownFacts": [],
  "missingSlots": ["business_goal", "target_users", "core_scenarios"],
  "messages": [],
  "pendingApproval": null
}
```

### 8.4 提交澄清回答

**接口**

```http
POST /api/tasks/{taskId}/clarification-answer
```

**请求体**

```json
{
  "nodeRunId": "wnr_001",
  "answers": [
    {
      "questionId": "q_001",
      "answer": "希望提升会员复购和分层运营能力"
    }
  ],
  "freeTextNote": "我们后续还可能结合积分体系一起做"
}
```

**处理动作**

1. 写入 `task_messages`
2. 将节点状态从 `waiting_input` 更新为 `running`
3. 触发编排器继续执行当前阶段
4. 根据结果决定：
   - 再次 `waiting_input`
   - 进入 `RequirementDrafting`
   - 进入 `TechnicalClarifying`

**响应体**

```json
{
  "accepted": true,
  "taskId": "task_001",
  "nodeRunId": "wnr_001",
  "status": "running"
}
```

### 8.5 主动触发下一轮澄清

**接口**

```http
POST /api/tasks/{taskId}/clarification-next
```

**用途**

用于以下场景：

- 启动任务后的第一轮问题生成
- 用户补充信息后手动继续
- PRD 草稿生成后触发技术澄清

**请求体**

```json
{
  "trigger": "manual_continue"
}
```

### 8.6 获取澄清历史

**接口**

```http
GET /api/tasks/{taskId}/clarification-history
```

**响应体**

```json
{
  "rounds": [
    {
      "phase": "business",
      "roundNo": 1,
      "knownFacts": [],
      "missingSlots": ["business_goal"],
      "questions": ["这次需求的核心目标是什么？"],
      "userAnswerSummary": "提升会员复购"
    }
  ],
  "slots": [
    {
      "phase": "business",
      "slotKey": "business_goal",
      "status": "confirmed",
      "valueText": "提升会员复购和分层运营能力"
    }
  ]
}
```

### 8.7 重试当前失败节点

**接口**

```http
POST /api/tasks/{taskId}/clarification-retry
```

**请求体**

```json
{
  "nodeRunId": "wnr_004"
}
```

**规则**

- 仅允许 `failed_recoverable` 状态节点重试
- 重试时 `attempt_no + 1`
- 需保留原失败记录

### 8.8 回退到上一个澄清节点

**接口**

```http
POST /api/tasks/{taskId}/clarification-rollback
```

**请求体**

```json
{
  "fromNodeRunId": "wnr_010",
  "targetStage": "BusinessClarifying",
  "reason": "技术澄清发现业务规则不明确"
}
```

**规则**

- 回退动作必须写审计日志
- 可选清理后续产物和后续技术澄清轮次
- 回退后任务恢复到目标阶段的 `waiting_input`

## 9. 编排器内部接口

以下接口不一定直接暴露给前端，但建议在应用层显式存在：

### 9.1 `runWorkflowStep(taskId)`

作用：

- 执行当前节点
- 生成当前轮追问或草稿
- 决定是否切换阶段

### 9.2 `buildClarificationContext(taskId, phase)`

作用：

- 按阶段构建 `Context Pack`
- 读取 slots、rounds、messages、evidence、规则、代码分析结果

### 9.3 `runBusinessClarificationRound(taskId, nodeRunId)`

作用：

- 调用 `AI SDK`
- 输出本轮业务问题和缺失槽位

### 9.4 `runTechnicalPreAnalysis(taskId)`

作用：

- 调用 `Codex SDK`
- 输出相关模块、风险点、未知项和推荐问题

### 9.5 `runTechnicalClarificationRound(taskId, nodeRunId)`

作用：

- 基于代码分析结果和业务结果调用 `AI SDK`
- 输出技术澄清问题

## 10. 结构化输出 Schema 建议

### 10.1 业务澄清轮次输出

```json
{
  "known_facts": [],
  "missing_slots": [],
  "recommended_questions": [
    {
      "question_id": "q_001",
      "question": "这次会员成长体系的核心目标是什么？",
      "reason": "业务目标尚未确认",
      "priority": "high"
    }
  ],
  "business_completeness_score": 0.6,
  "enough_to_continue": false
}
```

### 10.2 技术分析输出

```json
{
  "related_modules": [],
  "reuse_candidates": [],
  "risk_points": [],
  "technical_unknowns": [],
  "recommended_questions": []
}
```

### 10.3 技术澄清轮次输出

```json
{
  "known_facts": [],
  "technical_unknowns": [],
  "recommended_questions": [
    {
      "question_id": "tq_001",
      "question": "是否需要复用现有积分等级体系，而不是单独建设成长等级？",
      "reason": "代码仓中已存在积分等级模块",
      "priority": "high"
    }
  ],
  "technical_completeness_score": 0.5,
  "enough_to_continue": false
}
```

## 11. 数据写入映射

### 11.1 业务澄清单轮写入

当一轮业务澄清完成时，至少写入以下表：

- `workflow_node_runs`
- `task_messages`
- `clarification_rounds`
- `clarification_slots`
- `agent_executions`
- `context_packs`
- `audit_logs`

### 11.2 PRD 草稿生成写入

当进入 `RequirementDrafting` 时，至少写入：

- `artifacts`
- `artifact_versions`
- `workflow_node_runs`
- `agent_executions`
- `audit_logs`

### 11.3 技术澄清前分析写入

当进入技术澄清前分析时，至少写入：

- `agent_executions`
- `context_packs`
- `evidence_refs`
- `workflow_node_runs`
- `audit_logs`

## 12. 异常处理设计

### 12.1 模型超时

处理方式：

- 节点置为 `failed_recoverable`
- 写入错误信息
- 前端展示“重试”

### 12.2 输出不合法

处理方式：

- 优先进行一次自动修复重试
- 仍失败则进入 `failed_recoverable`

### 12.3 用户长时间未回答

处理方式：

- 保持 `waiting_input`
- 桌面端恢复时直接回到当前轮问题

### 12.4 技术分析失败

处理方式：

- 技术澄清不直接终止
- 记录风险并允许用户补充仓库范围后重试

### 12.5 回退场景

典型回退包括：

- 技术澄清阶段发现业务规则不清，回退到 `BusinessClarifying`
- PRD 草稿被业务确认退回，回退到 `BusinessClarifying`

## 13. 测试与验收建议

### 13.1 核心验收场景

1. 用户创建任务后，系统自动生成第一轮业务追问。
2. 用户连续回答 2-3 轮后，系统生成 PRD 草稿。
3. PRD 草稿生成后，系统自动触发技术前分析。
4. 系统根据代码分析结果发起技术澄清问题。
5. 用户关闭桌面端后重新打开，能恢复到上一次 `waiting_input` 的轮次。
6. 节点失败后可通过重试恢复。

### 13.2 关键校验点

- 每轮问题数量是否被限制在合理范围
- `clarification_slots` 是否正确更新
- `workflow_node_runs` 是否正确记录状态变化
- 技术澄清是否基于代码分析结果而不是纯自由追问
- PRD 草稿是否在业务澄清收敛后才生成

## 14. 结论

需求澄清节点不是一段自由聊天，而是整个软件交付 workflow 的入口节点。  
因此它必须同时具备以下特征：

- 以任务状态和节点状态驱动
- 以结构化槽位回写为核心
- 以“业务澄清 -> PRD 草稿 -> 技术澄清”的顺序推进
- 以 `AI SDK` 负责主对话生成
- 以 `Codex SDK` 负责技术上下文推导
- 以数据库持久化保障恢复、回退和审计

这份时序与接口设计文档的目标，就是把这一关键节点从“概念上正确”推进到“可以开始实现和联调”的层级。
