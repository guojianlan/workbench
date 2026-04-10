# 智能软件交付工作台 数据库表结构设计文档

> 文档目标：基于现有 PRD、技术需求文档与系统架构设计文档，输出可直接指导建表、ORM Schema、查询设计与状态恢复实现的数据库表结构设计  
> 文档版本：V1.0  
> 编制日期：2026-04-10  
> 适用对象：后端工程师、桌面端主进程工程师、架构师、测试工程师  
> 关联文档：[ai_workbench_system_architecture_design_v1_0.md](/Users/apple/Desktop/project/workbench/docs/ai_workbench_system_architecture_design_v1_0.md)

## 1. 文档说明

### 1.1 编写目的

本文件用于将系统架构中的领域对象、流程状态、审批机制、Agent 执行记录和产物版本管理落到实际数据库结构中，重点解决以下问题：

- 核心业务对象如何建表
- 流程状态、节点状态和恢复点如何持久化
- 需求澄清与技术澄清的消息和结构化结果如何存储
- PRD、技术设计、任务拆解等产物如何做版本化
- 审批、证据、审计、Agent 执行如何关联

### 1.2 当前技术前提

基于当前架构决策，MVP 阶段采用：

- 桌面端：`Electron`
- 数据库：`SQLite`
- ORM：`Drizzle ORM`
- 智能执行：`AI SDK` + `Codex SDK`
- 编排方式：自研 `Workflow Orchestrator`

因此本文档默认以 **SQLite 兼容设计** 为主，同时保留适度的跨数据库迁移空间。

### 1.3 设计原则

1. 状态必须显式存储，不能仅依赖消息历史或内存。
2. 主流程对象优先结构化，避免关键业务信息只存在 Markdown 中。
3. 关键产物支持版本化，历史版本不可覆盖。
4. 节点执行必须可恢复、可回退、可重试。
5. 审批、证据、Agent 执行、审计必须可追溯。
6. MVP 优先保证主链路闭环，不做过度抽象。

## 2. 存储策略总览

### 2.1 存储分层

MVP 建议采用以下分层：

- `SQLite`：存储主数据、状态数据、审批数据、执行记录、结构化结果
- 本地文件存储：存储较大的 Markdown 正文、导出文件、附件与截图

### 2.2 数据放置原则

| 数据类型 | 存储位置 | 说明 |
| --- | --- | --- |
| 任务、流程、审批、审计元数据 | SQLite | 强查询、强关联、强一致 |
| Agent 执行输入输出摘要 | SQLite | 用于追踪与调试 |
| Context Pack 快照 | SQLite | 用于恢复与回溯 |
| 产物结构化 JSON | SQLite | 用于状态判断与结构化读取 |
| 大体积 Markdown 正文 | SQLite 或本地文件 | MVP 可先放 SQLite，后续可迁出 |
| 导出文件、附件、截图 | 本地文件存储 | 数据库保存引用 URI |

### 2.3 主键策略

MVP 推荐所有主表使用字符串主键，格式可采用：

- `ksuid`
- `ulid`
- `cuid2`

这样便于：

- 本地生成 ID
- 跨进程创建对象
- 后续同步到远端服务

本文档统一以 `TEXT` 作为 SQLite 主键字段类型说明。

## 3. 命名规范

### 3.1 表命名

- 表名使用复数下划线风格，如 `workflow_runs`
- 关联表使用语义明确名称，不使用过于抽象的中间表命名

### 3.2 字段命名

- 主键统一使用 `id`
- 外键统一使用 `<entity>_id`
- 时间字段统一使用 `created_at`、`updated_at`
- 删除标记如需要，使用 `deleted_at`
- JSON 字段统一加 `_json` 后缀或 `_snapshot`

### 3.3 枚举字段

SQLite 不强制 enum，因此使用 `TEXT + CHECK` 或应用层枚举约束实现。

## 4. 核心枚举定义

### 4.1 `task_stage`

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

### 4.2 `run_status`

- `pending`
- `running`
- `waiting_input`
- `waiting_approval`
- `failed`
- `failed_recoverable`
- `completed`
- `cancelled`

### 4.3 `artifact_type`

- `PRD`
- `TECH_DESIGN`
- `TASK_PLAN`
- `DEV_PREP`
- `TEST_CHECKLIST`

### 4.4 `approval_decision`

- `approved`
- `conditional`
- `returned`
- `rejected`

### 4.5 `execution_backend`

- `ai_sdk`
- `codex_sdk`
- `system`
- `manual`

### 4.6 `message_role`

- `user`
- `assistant`
- `system`
- `approval`
- `tool`

## 5. 逻辑实体关系

核心关系如下：

- 一个 `workspace` 包含多个 `projects`
- 一个 `project` 可绑定多个 `repository_bindings`
- 一个 `task` 归属一个 `workspace` 和一个 `project`
- 一个 `task` 对应一个 `workflow_run`
- 一个 `workflow_run` 包含多个 `workflow_node_runs`
- 一个 `workflow_node_run` 可关联多个 `agent_executions`
- 一个 `task` 关联多个 `artifacts`
- 一个 `artifact` 包含多个 `artifact_versions`
- 一个 `workflow_node_run` 可挂一个或多个 `approval_gates`
- 一个 `approval_gate` 关联多个 `approval_records`
- 一个 `task` 可关联多个 `evidence_refs`

## 6. 核心表设计

### 6.1 `users`

用于存储本地用户或同步过来的组织用户信息。

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | 用户 ID |
| `external_user_id` | TEXT | NULL | 外部账号系统 ID |
| `name` | TEXT | NOT NULL | 用户名 |
| `email` | TEXT | NULL | 邮箱 |
| `avatar_url` | TEXT | NULL | 头像地址 |
| `status` | TEXT | NOT NULL | `active` / `disabled` |
| `created_at` | INTEGER | NOT NULL | Unix ms |
| `updated_at` | INTEGER | NOT NULL | Unix ms |

索引建议：

- `idx_users_external_user_id`
- `idx_users_email`

### 6.2 `workspaces`

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | 工作空间 ID |
| `name` | TEXT | NOT NULL | 工作空间名称 |
| `slug` | TEXT | NOT NULL UNIQUE | 唯一标识 |
| `owner_user_id` | TEXT | FK `users.id` | 工作空间拥有者 |
| `description` | TEXT | NULL | 描述 |
| `settings_json` | TEXT | NULL | 工作空间配置 JSON |
| `created_at` | INTEGER | NOT NULL | 创建时间 |
| `updated_at` | INTEGER | NOT NULL | 更新时间 |

### 6.3 `workspace_members`

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | 记录 ID |
| `workspace_id` | TEXT | FK `workspaces.id` | 工作空间 |
| `user_id` | TEXT | FK `users.id` | 用户 |
| `role` | TEXT | NOT NULL | `admin` / `pm` / `tech_lead` / `developer` |
| `joined_at` | INTEGER | NOT NULL | 加入时间 |

唯一约束建议：

- `(workspace_id, user_id)`

### 6.4 `projects`

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | 项目 ID |
| `workspace_id` | TEXT | FK `workspaces.id` | 所属工作空间 |
| `name` | TEXT | NOT NULL | 项目名称 |
| `slug` | TEXT | NOT NULL | 项目标识 |
| `description` | TEXT | NULL | 描述 |
| `default_workflow_key` | TEXT | NULL | 默认流程模板 key |
| `settings_json` | TEXT | NULL | 项目级配置 |
| `created_at` | INTEGER | NOT NULL | 创建时间 |
| `updated_at` | INTEGER | NOT NULL | 更新时间 |

唯一约束建议：

- `(workspace_id, slug)`

### 6.5 `repository_bindings`

用于记录项目与代码仓、本地目录或远端仓的绑定关系。

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | 绑定 ID |
| `project_id` | TEXT | FK `projects.id` | 所属项目 |
| `provider` | TEXT | NOT NULL | `local` / `github` / `gitlab` |
| `repo_name` | TEXT | NOT NULL | 仓库名 |
| `repo_url` | TEXT | NULL | 远端地址 |
| `local_path` | TEXT | NULL | 本地仓库路径 |
| `default_branch` | TEXT | NULL | 默认分支 |
| `is_primary` | INTEGER | NOT NULL DEFAULT 0 | 是否主仓库 |
| `metadata_json` | TEXT | NULL | 仓库额外信息 |
| `created_at` | INTEGER | NOT NULL | 创建时间 |
| `updated_at` | INTEGER | NOT NULL | 更新时间 |

索引建议：

- `idx_repository_bindings_project_id`
- `idx_repository_bindings_local_path`

### 6.6 `workflow_definitions`

用于存储流程模板定义。虽然当前是固定主链路，仍建议保留模板表，以支持项目级差异配置。

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | 模板 ID |
| `workspace_id` | TEXT | NULL | 工作空间级模板，可为空表示系统模板 |
| `key` | TEXT | NOT NULL | 模板标识 |
| `name` | TEXT | NOT NULL | 模板名称 |
| `version` | INTEGER | NOT NULL | 模板版本 |
| `definition_json` | TEXT | NOT NULL | 节点、流转、策略定义 |
| `status` | TEXT | NOT NULL | `draft` / `active` / `archived` |
| `created_by` | TEXT | FK `users.id` | 创建人 |
| `created_at` | INTEGER | NOT NULL | 创建时间 |
| `updated_at` | INTEGER | NOT NULL | 更新时间 |

唯一约束建议：

- `(workspace_id, key, version)`

## 7. 任务与流程执行表

### 7.1 `tasks`

这是主链路的核心表，代表一次完整的软件交付任务。

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | 任务 ID |
| `workspace_id` | TEXT | FK `workspaces.id` | 工作空间 |
| `project_id` | TEXT | FK `projects.id` | 项目 |
| `title` | TEXT | NOT NULL | 标题 |
| `goal` | TEXT | NOT NULL | 一句话需求或任务目标 |
| `description` | TEXT | NULL | 可选详细描述 |
| `creator_user_id` | TEXT | FK `users.id` | 创建人 |
| `owner_user_id` | TEXT | NULL FK `users.id` | 当前责任人 |
| `current_stage` | TEXT | NOT NULL | `task_stage` |
| `status` | TEXT | NOT NULL | `run_status` |
| `priority` | TEXT | NOT NULL DEFAULT 'medium' | 优先级 |
| `workflow_definition_id` | TEXT | FK `workflow_definitions.id` | 关联模板 |
| `active_workflow_run_id` | TEXT | NULL FK `workflow_runs.id` | 当前运行实例 |
| `latest_summary` | TEXT | NULL | 当前阶段摘要 |
| `business_completeness_score` | REAL | NULL | 业务澄清完整度 |
| `technical_completeness_score` | REAL | NULL | 技术澄清完整度 |
| `blocked_reason` | TEXT | NULL | 当前阻塞原因 |
| `created_at` | INTEGER | NOT NULL | 创建时间 |
| `updated_at` | INTEGER | NOT NULL | 更新时间 |
| `archived_at` | INTEGER | NULL | 归档时间 |

索引建议：

- `idx_tasks_workspace_project`
- `idx_tasks_current_stage`
- `idx_tasks_creator_user_id`
- `idx_tasks_active_workflow_run_id`

### 7.2 `task_repository_bindings`

用于记录某个任务实际使用了哪些仓库绑定，避免项目下全部仓库默认参与分析。

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | 记录 ID |
| `task_id` | TEXT | FK `tasks.id` | 任务 |
| `repository_binding_id` | TEXT | FK `repository_bindings.id` | 仓库绑定 |
| `scope_json` | TEXT | NULL | 目录、模块或分支限制 |
| `created_at` | INTEGER | NOT NULL | 创建时间 |

唯一约束建议：

- `(task_id, repository_binding_id)`

### 7.3 `workflow_runs`

保存任务级流程运行实例。

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | 运行实例 ID |
| `task_id` | TEXT | FK `tasks.id` | 所属任务 |
| `workflow_definition_id` | TEXT | FK `workflow_definitions.id` | 使用模板 |
| `current_stage` | TEXT | NOT NULL | 当前阶段 |
| `current_node_key` | TEXT | NULL | 当前节点 key |
| `status` | TEXT | NOT NULL | `run_status` |
| `checkpoint_version` | INTEGER | NOT NULL DEFAULT 0 | 检查点版本 |
| `checkpoint_snapshot` | TEXT | NULL | 流程恢复快照 |
| `last_error_message` | TEXT | NULL | 最近错误 |
| `started_at` | INTEGER | NOT NULL | 启动时间 |
| `ended_at` | INTEGER | NULL | 结束时间 |
| `created_at` | INTEGER | NOT NULL | 创建时间 |
| `updated_at` | INTEGER | NOT NULL | 更新时间 |

索引建议：

- `idx_workflow_runs_task_id`
- `idx_workflow_runs_status`
- `idx_workflow_runs_current_stage`

### 7.4 `workflow_node_runs`

记录每个节点的执行过程，是恢复、回退和重试的关键表。

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | 节点运行 ID |
| `workflow_run_id` | TEXT | FK `workflow_runs.id` | 所属流程运行 |
| `task_id` | TEXT | FK `tasks.id` | 所属任务 |
| `stage` | TEXT | NOT NULL | 阶段 |
| `node_key` | TEXT | NOT NULL | 节点标识 |
| `node_type` | TEXT | NOT NULL | 如 `business_clarification` |
| `status` | TEXT | NOT NULL | `run_status` |
| `attempt_no` | INTEGER | NOT NULL DEFAULT 1 | 第几次执行 |
| `execution_backend` | TEXT | NULL | `ai_sdk` / `codex_sdk` / `system` / `manual` |
| `input_snapshot` | TEXT | NULL | 节点输入快照 |
| `output_snapshot` | TEXT | NULL | 节点输出快照 |
| `context_pack_snapshot` | TEXT | NULL | Context Pack 快照 |
| `waiting_reason` | TEXT | NULL | 等待原因 |
| `error_message` | TEXT | NULL | 错误信息 |
| `retry_count` | INTEGER | NOT NULL DEFAULT 0 | 已重试次数 |
| `started_at` | INTEGER | NULL | 开始时间 |
| `finished_at` | INTEGER | NULL | 结束时间 |
| `created_at` | INTEGER | NOT NULL | 创建时间 |
| `updated_at` | INTEGER | NOT NULL | 更新时间 |

索引建议：

- `idx_workflow_node_runs_workflow_run_id`
- `idx_workflow_node_runs_task_id_stage`
- `idx_workflow_node_runs_node_key`
- `idx_workflow_node_runs_status`

## 8. 需求澄清与对话相关表

### 8.1 `task_messages`

用于统一存储任务级消息历史，包括用户提问、系统追问、审批插入消息和阶段总结。

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | 消息 ID |
| `task_id` | TEXT | FK `tasks.id` | 所属任务 |
| `workflow_run_id` | TEXT | NULL FK `workflow_runs.id` | 所属流程 |
| `node_run_id` | TEXT | NULL FK `workflow_node_runs.id` | 所属节点 |
| `role` | TEXT | NOT NULL | `message_role` |
| `sender_user_id` | TEXT | NULL FK `users.id` | 发送用户 |
| `agent_execution_id` | TEXT | NULL FK `agent_executions.id` | 对应 Agent 执行 |
| `message_type` | TEXT | NOT NULL | `chat` / `question` / `answer` / `summary` / `system_notice` |
| `content_markdown` | TEXT | NOT NULL | 消息正文 |
| `content_json` | TEXT | NULL | 结构化消息内容 |
| `sequence_no` | INTEGER | NOT NULL | 同任务下顺序号 |
| `created_at` | INTEGER | NOT NULL | 创建时间 |

索引建议：

- `idx_task_messages_task_id_sequence_no`
- `idx_task_messages_node_run_id`

### 8.2 `clarification_slots`

用于存储需求澄清中抽取出的结构化字段，支持业务澄清和技术澄清的阶段化推进。

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | 记录 ID |
| `task_id` | TEXT | FK `tasks.id` | 任务 |
| `phase` | TEXT | NOT NULL | `business` / `technical` |
| `slot_key` | TEXT | NOT NULL | 如 `business_goal` |
| `slot_label` | TEXT | NOT NULL | 中文显示名 |
| `value_text` | TEXT | NULL | 文本值 |
| `value_json` | TEXT | NULL | 结构化值 |
| `status` | TEXT | NOT NULL | `missing` / `partial` / `confirmed` / `obsolete` |
| `confidence` | REAL | NULL | 置信度 |
| `source_message_id` | TEXT | NULL FK `task_messages.id` | 来源消息 |
| `source_node_run_id` | TEXT | NULL FK `workflow_node_runs.id` | 来源节点 |
| `updated_by` | TEXT | NULL FK `users.id` | 更新人，可为空表示系统 |
| `created_at` | INTEGER | NOT NULL | 创建时间 |
| `updated_at` | INTEGER | NOT NULL | 更新时间 |

唯一约束建议：

- `(task_id, phase, slot_key)`

### 8.3 `clarification_rounds`

用于记录每轮澄清的结构化决策，便于恢复和回放。

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | 轮次 ID |
| `task_id` | TEXT | FK `tasks.id` | 任务 |
| `node_run_id` | TEXT | FK `workflow_node_runs.id` | 所属节点 |
| `phase` | TEXT | NOT NULL | `business` / `technical` |
| `round_no` | INTEGER | NOT NULL | 第几轮 |
| `known_facts_json` | TEXT | NULL | 已知事实 |
| `missing_slots_json` | TEXT | NULL | 缺失字段 |
| `recommended_questions_json` | TEXT | NULL | 推荐问题 |
| `user_answer_summary` | TEXT | NULL | 用户回答摘要 |
| `enough_to_continue` | INTEGER | NOT NULL DEFAULT 0 | 是否可进入下一步 |
| `created_at` | INTEGER | NOT NULL | 创建时间 |

唯一约束建议：

- `(task_id, phase, round_no)`

## 9. Agent 与上下文相关表

### 9.1 `agent_definitions`

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | Agent 定义 ID |
| `workspace_id` | TEXT | NULL FK `workspaces.id` | 可为空，表示系统默认 |
| `key` | TEXT | NOT NULL | Agent key |
| `name` | TEXT | NOT NULL | Agent 名称 |
| `role` | TEXT | NOT NULL | 角色类型 |
| `backend` | TEXT | NOT NULL | `ai_sdk` / `codex_sdk` |
| `prompt_template` | TEXT | NULL | Prompt 模板 |
| `tool_policy_json` | TEXT | NULL | 工具权限规则 |
| `output_schema_json` | TEXT | NULL | 输出结构定义 |
| `status` | TEXT | NOT NULL | `active` / `disabled` |
| `version` | INTEGER | NOT NULL | 版本号 |
| `created_at` | INTEGER | NOT NULL | 创建时间 |
| `updated_at` | INTEGER | NOT NULL | 更新时间 |

唯一约束建议：

- `(workspace_id, key, version)`

### 9.2 `agent_executions`

记录每次 Agent 实际执行。

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | 执行 ID |
| `task_id` | TEXT | FK `tasks.id` | 任务 |
| `workflow_run_id` | TEXT | FK `workflow_runs.id` | 流程 |
| `node_run_id` | TEXT | FK `workflow_node_runs.id` | 节点 |
| `agent_definition_id` | TEXT | FK `agent_definitions.id` | Agent 定义 |
| `execution_backend` | TEXT | NOT NULL | `execution_backend` |
| `model_name` | TEXT | NULL | 模型名称 |
| `input_summary` | TEXT | NULL | 输入摘要 |
| `input_snapshot` | TEXT | NULL | 输入快照 |
| `output_summary` | TEXT | NULL | 输出摘要 |
| `output_snapshot` | TEXT | NULL | 输出快照 |
| `tool_calls_json` | TEXT | NULL | 工具调用信息 |
| `status` | TEXT | NOT NULL | `run_status` |
| `error_message` | TEXT | NULL | 错误信息 |
| `cost_json` | TEXT | NULL | token / cost 统计 |
| `started_at` | INTEGER | NULL | 开始时间 |
| `finished_at` | INTEGER | NULL | 结束时间 |
| `created_at` | INTEGER | NOT NULL | 创建时间 |

索引建议：

- `idx_agent_executions_task_id`
- `idx_agent_executions_node_run_id`
- `idx_agent_executions_agent_definition_id`

### 9.3 `context_packs`

用于保存每次节点执行时构建出的上下文快照。

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | Context Pack ID |
| `task_id` | TEXT | FK `tasks.id` | 任务 |
| `workflow_run_id` | TEXT | FK `workflow_runs.id` | 流程 |
| `node_run_id` | TEXT | FK `workflow_node_runs.id` | 节点 |
| `objective` | TEXT | NOT NULL | 当前节点目标 |
| `current_stage` | TEXT | NOT NULL | 当前阶段 |
| `task_summary` | TEXT | NULL | 任务摘要 |
| `chat_summary` | TEXT | NULL | 对话摘要 |
| `pending_questions_json` | TEXT | NULL | 待确认问题 |
| `related_code_refs_json` | TEXT | NULL | 代码引用 |
| `related_docs_json` | TEXT | NULL | 文档引用 |
| `constraints_json` | TEXT | NULL | 约束 |
| `output_schema_json` | TEXT | NULL | 目标输出 schema |
| `evidence_summary_json` | TEXT | NULL | 证据摘要 |
| `created_by_execution_id` | TEXT | NULL FK `agent_executions.id` | 来源执行 |
| `created_at` | INTEGER | NOT NULL | 创建时间 |

索引建议：

- `idx_context_packs_node_run_id`
- `idx_context_packs_task_id_created_at`

## 10. 产物与版本表

### 10.1 `artifacts`

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | 产物 ID |
| `task_id` | TEXT | FK `tasks.id` | 所属任务 |
| `artifact_type` | TEXT | NOT NULL | `artifact_type` |
| `title` | TEXT | NOT NULL | 标题 |
| `owner_user_id` | TEXT | NULL FK `users.id` | 当前负责人 |
| `approval_status` | TEXT | NOT NULL | 当前审批状态 |
| `current_version_no` | INTEGER | NOT NULL DEFAULT 0 | 当前版本号 |
| `current_version_id` | TEXT | NULL FK `artifact_versions.id` | 当前版本 |
| `latest_summary` | TEXT | NULL | 最新摘要 |
| `created_at` | INTEGER | NOT NULL | 创建时间 |
| `updated_at` | INTEGER | NOT NULL | 更新时间 |

唯一约束建议：

- `(task_id, artifact_type)`

### 10.2 `artifact_versions`

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | 版本 ID |
| `artifact_id` | TEXT | FK `artifacts.id` | 所属产物 |
| `version_no` | INTEGER | NOT NULL | 版本号 |
| `source_type` | TEXT | NOT NULL | `agent` / `user` / `system` |
| `source_user_id` | TEXT | NULL FK `users.id` | 来源用户 |
| `source_execution_id` | TEXT | NULL FK `agent_executions.id` | 来源执行 |
| `storage_type` | TEXT | NOT NULL DEFAULT 'inline' | `inline` / `file` |
| `content_markdown` | TEXT | NULL | Markdown 正文 |
| `content_json` | TEXT | NULL | 结构化 JSON |
| `content_uri` | TEXT | NULL | 文件引用 URI |
| `diff_from_prev_json` | TEXT | NULL | 与上一版本差异 |
| `change_summary` | TEXT | NULL | 版本变更摘要 |
| `created_at` | INTEGER | NOT NULL | 创建时间 |

唯一约束建议：

- `(artifact_id, version_no)`

索引建议：

- `idx_artifact_versions_artifact_id`
- `idx_artifact_versions_source_execution_id`

## 11. 审批与证据表

### 11.1 `approval_gates`

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | Gate ID |
| `task_id` | TEXT | FK `tasks.id` | 任务 |
| `workflow_run_id` | TEXT | FK `workflow_runs.id` | 流程 |
| `node_run_id` | TEXT | FK `workflow_node_runs.id` | 触发节点 |
| `gate_type` | TEXT | NOT NULL | `requirement_confirm` / `tech_review` / `dev_ready` |
| `status` | TEXT | NOT NULL | `pending` / `waiting_approval` / `completed` / `cancelled` |
| `pass_condition_json` | TEXT | NULL | 通过条件 |
| `fallback_action_json` | TEXT | NULL | 失败后的回退策略 |
| `created_at` | INTEGER | NOT NULL | 创建时间 |
| `updated_at` | INTEGER | NOT NULL | 更新时间 |

索引建议：

- `idx_approval_gates_task_id`
- `idx_approval_gates_node_run_id`
- `idx_approval_gates_status`

### 11.2 `approval_records`

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | 审批记录 ID |
| `gate_id` | TEXT | FK `approval_gates.id` | 审批门 |
| `task_id` | TEXT | FK `tasks.id` | 任务 |
| `artifact_id` | TEXT | NULL FK `artifacts.id` | 关联产物 |
| `artifact_version_id` | TEXT | NULL FK `artifact_versions.id` | 具体版本 |
| `reviewer_user_id` | TEXT | FK `users.id` | 审批人 |
| `decision` | TEXT | NOT NULL | `approval_decision` |
| `comment` | TEXT | NULL | 审批意见 |
| `created_at` | INTEGER | NOT NULL | 创建时间 |

索引建议：

- `idx_approval_records_gate_id`
- `idx_approval_records_task_id`
- `idx_approval_records_reviewer_user_id`

### 11.3 `evidence_refs`

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | 证据 ID |
| `task_id` | TEXT | FK `tasks.id` | 任务 |
| `node_run_id` | TEXT | NULL FK `workflow_node_runs.id` | 来源节点 |
| `artifact_version_id` | TEXT | NULL FK `artifact_versions.id` | 被引用版本 |
| `source_type` | TEXT | NOT NULL | `code` / `doc` / `rule` / `chat` |
| `source_uri` | TEXT | NOT NULL | 来源定位 |
| `title` | TEXT | NULL | 标题 |
| `excerpt` | TEXT | NULL | 摘要或片段 |
| `reason` | TEXT | NOT NULL | 引用原因 |
| `confidence` | REAL | NULL | 置信度 |
| `created_by_execution_id` | TEXT | NULL FK `agent_executions.id` | 来源执行 |
| `created_at` | INTEGER | NOT NULL | 创建时间 |

索引建议：

- `idx_evidence_refs_task_id`
- `idx_evidence_refs_node_run_id`
- `idx_evidence_refs_artifact_version_id`

## 12. 审计与系统表

### 12.1 `audit_logs`

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | TEXT | PK | 审计 ID |
| `workspace_id` | TEXT | NULL FK `workspaces.id` | 工作空间 |
| `project_id` | TEXT | NULL FK `projects.id` | 项目 |
| `task_id` | TEXT | NULL FK `tasks.id` | 任务 |
| `actor_type` | TEXT | NOT NULL | `user` / `agent` / `system` |
| `actor_id` | TEXT | NULL | 行为主体 |
| `action` | TEXT | NOT NULL | 动作名 |
| `target_type` | TEXT | NOT NULL | 目标对象类型 |
| `target_id` | TEXT | NULL | 目标对象 ID |
| `result` | TEXT | NOT NULL | `success` / `failed` |
| `payload_json` | TEXT | NULL | 审计内容 |
| `created_at` | INTEGER | NOT NULL | 创建时间 |

索引建议：

- `idx_audit_logs_task_id`
- `idx_audit_logs_actor`
- `idx_audit_logs_action`
- `idx_audit_logs_created_at`

### 12.2 `system_kv_store`

用于桌面端本地系统级配置，例如最近打开项目、最后同步时间、特性开关等。

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `key` | TEXT | PK | 配置键 |
| `value_json` | TEXT | NOT NULL | 配置值 |
| `updated_at` | INTEGER | NOT NULL | 更新时间 |

## 13. 推荐索引总表

除各表内已列索引外，建议重点保证以下查询性能：

| 查询场景 | 推荐索引 |
| --- | --- |
| 任务列表按项目和阶段过滤 | `tasks(project_id, current_stage, updated_at)` |
| 恢复当前流程 | `workflow_runs(task_id, status)` |
| 获取当前节点 | `workflow_node_runs(workflow_run_id, status, created_at)` |
| 拉取消息历史 | `task_messages(task_id, sequence_no)` |
| 获取某阶段澄清字段 | `clarification_slots(task_id, phase, status)` |
| 获取某产物最新版本 | `artifact_versions(artifact_id, version_no desc)` |
| 拉取审批记录 | `approval_records(gate_id, created_at)` |
| 拉取证据列表 | `evidence_refs(task_id, created_at)` |

## 14. 事务边界建议

### 14.1 需要强一致的事务

以下操作建议放在单事务内：

1. 创建 `task` + `workflow_run`
2. 创建 `workflow_node_run` + 更新 `workflow_runs.current_node_key`
3. 创建 `artifact_version` + 更新 `artifacts.current_version_id`
4. 写入 `approval_record` + 更新 `approval_gates.status` + 更新任务状态
5. 节点执行结果写入 + 任务阶段推进

### 14.2 可最终一致的写入

以下内容可异步写入：

- 审计扩展信息
- 检索索引更新
- 导出文件生成
- 外部系统同步记录

## 15. 与 Drizzle ORM 的映射建议

### 15.1 建模建议

- 所有时间统一使用 `integer` 存 Unix ms
- JSON 字段在 SQLite 中使用 `text` 保存 JSON 字符串
- 枚举字段在应用层使用 TypeScript union + 校验器约束
- 对大文本字段如 `content_markdown` 使用 `text`

### 15.2 分文件建议

建议按领域拆分 schema 文件：

- `schema/workspace.ts`
- `schema/project.ts`
- `schema/task.ts`
- `schema/workflow.ts`
- `schema/clarification.ts`
- `schema/agent.ts`
- `schema/artifact.ts`
- `schema/approval.ts`
- `schema/evidence.ts`
- `schema/audit.ts`

## 16. MVP 最小建表集

如果第一阶段需要缩小范围，建议最少优先建以下表：

- `users`
- `workspaces`
- `projects`
- `repository_bindings`
- `tasks`
- `workflow_runs`
- `workflow_node_runs`
- `task_messages`
- `clarification_slots`
- `agent_definitions`
- `agent_executions`
- `context_packs`
- `artifacts`
- `artifact_versions`
- `approval_gates`
- `approval_records`
- `evidence_refs`
- `audit_logs`

## 17. 后续演进建议

后续可视业务复杂度继续扩展：

- `sync_jobs`：外部系统同步任务表
- `attachments`：文件附件表
- `prompt_templates`：Prompt 模板版本表
- `feature_flags`：功能开关表
- `cost_usage_daily`：模型成本聚合表

## 18. 结论

这套数据库设计的核心目标不是“把聊天记录存起来”，而是让整个软件交付流程具备：

- 明确的任务主实体
- 显式的流程状态与节点状态
- 可恢复的编排运行信息
- 可版本化的正式产物
- 可追溯的审批、证据和审计链路

在当前 `Electron + SQLite + AI SDK + Codex SDK + 自研 Workflow Orchestrator` 的技术前提下，这套表结构足以支撑 MVP 从需求澄清到开发准备的主链路闭环，并为后续接口设计与实现开发提供稳定基础。
