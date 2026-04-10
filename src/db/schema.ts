import {
  AnySQLiteColumn,
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

/**
 * Drizzle ORM schema draft for AI Workbench.
 *
 * Notes:
 * - This schema follows the current architecture docs under /docs.
 * - The storage target is SQLite first, but field naming keeps migration room.
 * - JSON-like fields are stored as TEXT in MVP for better SQLite compatibility.
 * - Timestamps use Unix milliseconds managed by the application layer.
 */

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const taskStages = [
  "Draft",
  "BusinessClarifying",
  "RequirementDrafting",
  "TechnicalClarifying",
  "ReadyForRequirementConfirmation",
  "RequirementConfirmed",
  "ReadyForTechDesign",
  "TechDesigning",
  "ReadyForTechReview",
  "TechDesignConfirmed",
  "Planning",
  "ReadyForDevelopment",
] as const;

export const runStatuses = [
  "pending",
  "running",
  "waiting_input",
  "waiting_approval",
  "failed",
  "failed_recoverable",
  "completed",
  "cancelled",
] as const;

export const artifactTypes = [
  "PRD",
  "TECH_DESIGN",
  "TASK_PLAN",
  "DEV_PREP",
  "TEST_CHECKLIST",
] as const;

export const approvalDecisions = [
  "approved",
  "conditional",
  "returned",
  "rejected",
] as const;

export const executionBackends = [
  "ai_sdk",
  "codex_sdk",
  "system",
  "manual",
] as const;

export const messageRoles = [
  "user",
  "assistant",
  "system",
  "approval",
  "tool",
] as const;

// ---------------------------------------------------------------------------
// Core identity tables
// ---------------------------------------------------------------------------

export const users = sqliteTable(
  "users",
  {
    // 主键：用户 ID
    id: text("id").primaryKey(),
    // 外部账号系统中的用户 ID
    externalUserId: text("external_user_id"),
    // 用户显示名称
    name: text("name").notNull(),
    // 用户邮箱
    email: text("email"),
    // 用户头像地址
    avatarUrl: text("avatar_url"),
    // 用户状态：active / disabled
    status: text("status").notNull(),
    // 创建时间（Unix ms）
    createdAt: integer("created_at").notNull(),
    // 更新时间（Unix ms）
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    index("idx_users_external_user_id").on(table.externalUserId),
    index("idx_users_email").on(table.email),
  ],
);

export const workspaces = sqliteTable(
  "workspaces",
  {
    // 主键：工作空间 ID
    id: text("id").primaryKey(),
    // 工作空间名称
    name: text("name").notNull(),
    // 工作空间唯一标识
    slug: text("slug").notNull(),
    // 工作空间拥有者
    ownerUserId: text("owner_user_id").references(() => users.id),
    // 工作空间说明
    description: text("description"),
    // 工作空间配置 JSON 字符串
    settingsJson: text("settings_json"),
    // 创建时间（Unix ms）
    createdAt: integer("created_at").notNull(),
    // 更新时间（Unix ms）
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [uniqueIndex("uq_workspaces_slug").on(table.slug)],
);

export const workspaceMembers = sqliteTable(
  "workspace_members",
  {
    // 主键：工作空间成员记录 ID
    id: text("id").primaryKey(),
    // 所属工作空间
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id),
    // 成员用户 ID
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    // 成员角色：admin / pm / tech_lead / developer
    role: text("role").notNull(),
    // 加入时间（Unix ms）
    joinedAt: integer("joined_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_workspace_members_workspace_user").on(
      table.workspaceId,
      table.userId,
    ),
  ],
);

export const projects = sqliteTable(
  "projects",
  {
    // 主键：项目 ID
    id: text("id").primaryKey(),
    // 所属工作空间
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id),
    // 项目名称
    name: text("name").notNull(),
    // 项目唯一标识（工作空间内）
    slug: text("slug").notNull(),
    // 项目说明
    description: text("description"),
    // 默认流程模板 key
    defaultWorkflowKey: text("default_workflow_key"),
    // 项目级配置 JSON 字符串
    settingsJson: text("settings_json"),
    // 创建时间（Unix ms）
    createdAt: integer("created_at").notNull(),
    // 更新时间（Unix ms）
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_projects_workspace_slug").on(table.workspaceId, table.slug),
  ],
);

export const repositoryBindings = sqliteTable(
  "repository_bindings",
  {
    // 主键：仓库绑定 ID
    id: text("id").primaryKey(),
    // 所属项目
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id),
    // 仓库提供方：local / github / gitlab
    provider: text("provider").notNull(),
    // 仓库名
    repoName: text("repo_name").notNull(),
    // 远端仓库 URL
    repoUrl: text("repo_url"),
    // 本地仓库路径
    localPath: text("local_path"),
    // 默认分支
    defaultBranch: text("default_branch"),
    // 是否主仓库
    isPrimary: integer("is_primary", { mode: "boolean" })
      .notNull()
      .default(false),
    // 额外元数据 JSON 字符串
    metadataJson: text("metadata_json"),
    // 创建时间（Unix ms）
    createdAt: integer("created_at").notNull(),
    // 更新时间（Unix ms）
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    index("idx_repository_bindings_project_id").on(table.projectId),
    index("idx_repository_bindings_local_path").on(table.localPath),
  ],
);

export const workflowDefinitions = sqliteTable(
  "workflow_definitions",
  {
    // 主键：流程模板 ID
    id: text("id").primaryKey(),
    // 工作空间级模板，可为空表示系统内置模板
    workspaceId: text("workspace_id").references(() => workspaces.id),
    // 模板 key
    key: text("key").notNull(),
    // 模板名称
    name: text("name").notNull(),
    // 模板版本号
    version: integer("version").notNull(),
    // 流程定义 JSON：节点、流转、策略
    definitionJson: text("definition_json").notNull(),
    // 模板状态：draft / active / archived
    status: text("status").notNull(),
    // 创建人
    createdBy: text("created_by").references(() => users.id),
    // 创建时间（Unix ms）
    createdAt: integer("created_at").notNull(),
    // 更新时间（Unix ms）
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_workflow_definitions_workspace_key_version").on(
      table.workspaceId,
      table.key,
      table.version,
    ),
  ],
);

// ---------------------------------------------------------------------------
// Task and workflow execution tables
// ---------------------------------------------------------------------------

export const tasks = sqliteTable(
  "tasks",
  {
    // 主键：任务 ID
    id: text("id").primaryKey(),
    // 所属工作空间
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id),
    // 所属项目
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id),
    // 任务标题
    title: text("title").notNull(),
    // 一句话需求或任务目标
    goal: text("goal").notNull(),
    // 可选详细描述
    description: text("description"),
    // 创建人
    creatorUserId: text("creator_user_id")
      .notNull()
      .references(() => users.id),
    // 当前负责人
    ownerUserId: text("owner_user_id").references(() => users.id),
    // 当前任务阶段
    currentStage: text("current_stage").notNull(),
    // 当前任务运行状态
    status: text("status").notNull(),
    // 优先级：low / medium / high / urgent
    priority: text("priority").notNull().default("medium"),
    // 关联流程模板
    workflowDefinitionId: text("workflow_definition_id").references(
      () => workflowDefinitions.id,
    ),
    // 当前激活的流程运行实例（循环依赖，使用 AnySQLiteColumn）
    activeWorkflowRunId: text("active_workflow_run_id").references(
      (): AnySQLiteColumn => workflowRuns.id,
    ),
    // 当前阶段摘要
    latestSummary: text("latest_summary"),
    // 业务澄清完整度评分
    businessCompletenessScore: real("business_completeness_score"),
    // 技术澄清完整度评分
    technicalCompletenessScore: real("technical_completeness_score"),
    // 当前阻塞原因
    blockedReason: text("blocked_reason"),
    // 创建时间（Unix ms）
    createdAt: integer("created_at").notNull(),
    // 更新时间（Unix ms）
    updatedAt: integer("updated_at").notNull(),
    // 归档时间（Unix ms）
    archivedAt: integer("archived_at"),
  },
  (table) => [
    index("idx_tasks_workspace_project").on(table.workspaceId, table.projectId),
    index("idx_tasks_current_stage").on(table.currentStage),
    index("idx_tasks_creator_user_id").on(table.creatorUserId),
    index("idx_tasks_active_workflow_run_id").on(table.activeWorkflowRunId),
  ],
);

export const taskRepositoryBindings = sqliteTable(
  "task_repository_bindings",
  {
    // 主键：任务与仓库绑定关系 ID
    id: text("id").primaryKey(),
    // 任务 ID
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id),
    // 仓库绑定 ID
    repositoryBindingId: text("repository_binding_id")
      .notNull()
      .references(() => repositoryBindings.id),
    // 任务下的仓库作用范围 JSON，例如目录/模块/分支过滤
    scopeJson: text("scope_json"),
    // 创建时间（Unix ms）
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_task_repository_bindings_task_repo").on(
      table.taskId,
      table.repositoryBindingId,
    ),
  ],
);

export const workflowRuns = sqliteTable(
  "workflow_runs",
  {
    // 主键：流程运行实例 ID
    id: text("id").primaryKey(),
    // 所属任务
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id),
    // 使用的流程模板
    workflowDefinitionId: text("workflow_definition_id").references(
      () => workflowDefinitions.id,
    ),
    // 当前阶段
    currentStage: text("current_stage").notNull(),
    // 当前节点 key
    currentNodeKey: text("current_node_key"),
    // 流程运行状态
    status: text("status").notNull(),
    // 检查点版本号
    checkpointVersion: integer("checkpoint_version").notNull().default(0),
    // 流程恢复快照 JSON
    checkpointSnapshot: text("checkpoint_snapshot"),
    // 最近一次错误信息
    lastErrorMessage: text("last_error_message"),
    // 启动时间（Unix ms）
    startedAt: integer("started_at").notNull(),
    // 结束时间（Unix ms）
    endedAt: integer("ended_at"),
    // 创建时间（Unix ms）
    createdAt: integer("created_at").notNull(),
    // 更新时间（Unix ms）
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    index("idx_workflow_runs_task_id").on(table.taskId),
    index("idx_workflow_runs_status").on(table.status),
    index("idx_workflow_runs_current_stage").on(table.currentStage),
  ],
);

export const workflowNodeRuns = sqliteTable(
  "workflow_node_runs",
  {
    // 主键：节点运行 ID
    id: text("id").primaryKey(),
    // 所属流程运行
    workflowRunId: text("workflow_run_id")
      .notNull()
      .references(() => workflowRuns.id),
    // 所属任务
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id),
    // 所属阶段
    stage: text("stage").notNull(),
    // 节点 key
    nodeKey: text("node_key").notNull(),
    // 节点类型，例如 business_clarification
    nodeType: text("node_type").notNull(),
    // 节点状态
    status: text("status").notNull(),
    // 当前执行次数
    attemptNo: integer("attempt_no").notNull().default(1),
    // 实际执行后端
    executionBackend: text("execution_backend"),
    // 节点输入快照 JSON
    inputSnapshot: text("input_snapshot"),
    // 节点输出快照 JSON
    outputSnapshot: text("output_snapshot"),
    // Context Pack 快照 JSON
    contextPackSnapshot: text("context_pack_snapshot"),
    // 等待原因
    waitingReason: text("waiting_reason"),
    // 错误信息
    errorMessage: text("error_message"),
    // 已重试次数
    retryCount: integer("retry_count").notNull().default(0),
    // 开始时间（Unix ms）
    startedAt: integer("started_at"),
    // 结束时间（Unix ms）
    finishedAt: integer("finished_at"),
    // 创建时间（Unix ms）
    createdAt: integer("created_at").notNull(),
    // 更新时间（Unix ms）
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    index("idx_workflow_node_runs_workflow_run_id").on(table.workflowRunId),
    index("idx_workflow_node_runs_task_id_stage").on(table.taskId, table.stage),
    index("idx_workflow_node_runs_node_key").on(table.nodeKey),
    index("idx_workflow_node_runs_status").on(table.status),
  ],
);

// ---------------------------------------------------------------------------
// Clarification and task conversation tables
// ---------------------------------------------------------------------------

export const taskMessages = sqliteTable(
  "task_messages",
  {
    // 主键：消息 ID
    id: text("id").primaryKey(),
    // 所属任务
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id),
    // 所属流程
    workflowRunId: text("workflow_run_id").references(() => workflowRuns.id),
    // 所属节点
    nodeRunId: text("node_run_id").references(() => workflowNodeRuns.id),
    // 消息角色：user / assistant / system / approval / tool
    role: text("role").notNull(),
    // 发送用户
    senderUserId: text("sender_user_id").references(() => users.id),
    // 对应的 Agent 执行记录
    agentExecutionId: text("agent_execution_id").references(
      (): AnySQLiteColumn => agentExecutions.id,
    ),
    // 消息类型：chat / question / answer / summary / system_notice
    messageType: text("message_type").notNull(),
    // Markdown 正文
    contentMarkdown: text("content_markdown").notNull(),
    // 结构化消息内容 JSON
    contentJson: text("content_json"),
    // 任务内顺序号
    sequenceNo: integer("sequence_no").notNull(),
    // 创建时间（Unix ms）
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    index("idx_task_messages_task_id_sequence_no").on(
      table.taskId,
      table.sequenceNo,
    ),
    index("idx_task_messages_node_run_id").on(table.nodeRunId),
  ],
);

export const clarificationSlots = sqliteTable(
  "clarification_slots",
  {
    // 主键：澄清槽位记录 ID
    id: text("id").primaryKey(),
    // 所属任务
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id),
    // 所属阶段：business / technical
    phase: text("phase").notNull(),
    // 槽位 key，例如 business_goal
    slotKey: text("slot_key").notNull(),
    // 槽位展示名称
    slotLabel: text("slot_label").notNull(),
    // 文本值
    valueText: text("value_text"),
    // 结构化值 JSON
    valueJson: text("value_json"),
    // 槽位状态：missing / partial / confirmed / obsolete
    status: text("status").notNull(),
    // 置信度
    confidence: real("confidence"),
    // 来源消息
    sourceMessageId: text("source_message_id").references(
      () => taskMessages.id,
    ),
    // 来源节点
    sourceNodeRunId: text("source_node_run_id").references(
      () => workflowNodeRuns.id,
    ),
    // 更新人，可为空表示系统
    updatedBy: text("updated_by").references(() => users.id),
    // 创建时间（Unix ms）
    createdAt: integer("created_at").notNull(),
    // 更新时间（Unix ms）
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_clarification_slots_task_phase_slot").on(
      table.taskId,
      table.phase,
      table.slotKey,
    ),
  ],
);

export const clarificationRounds = sqliteTable(
  "clarification_rounds",
  {
    // 主键：澄清轮次 ID
    id: text("id").primaryKey(),
    // 所属任务
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id),
    // 所属节点
    nodeRunId: text("node_run_id")
      .notNull()
      .references(() => workflowNodeRuns.id),
    // 所属阶段：business / technical
    phase: text("phase").notNull(),
    // 第几轮
    roundNo: integer("round_no").notNull(),
    // 已知事实 JSON
    knownFactsJson: text("known_facts_json"),
    // 缺失槽位 JSON
    missingSlotsJson: text("missing_slots_json"),
    // 推荐问题 JSON
    recommendedQuestionsJson: text("recommended_questions_json"),
    // 用户回答摘要
    userAnswerSummary: text("user_answer_summary"),
    // 是否可继续进入下一步
    enoughToContinue: integer("enough_to_continue", { mode: "boolean" })
      .notNull()
      .default(false),
    // 创建时间（Unix ms）
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_clarification_rounds_task_phase_round").on(
      table.taskId,
      table.phase,
      table.roundNo,
    ),
  ],
);

// ---------------------------------------------------------------------------
// Agent and context tables
// ---------------------------------------------------------------------------

export const agentDefinitions = sqliteTable(
  "agent_definitions",
  {
    // 主键：Agent 定义 ID
    id: text("id").primaryKey(),
    // 工作空间级 Agent，可为空表示系统默认
    workspaceId: text("workspace_id").references(() => workspaces.id),
    // Agent key
    key: text("key").notNull(),
    // Agent 名称
    name: text("name").notNull(),
    // Agent 角色
    role: text("role").notNull(),
    // Agent 后端：ai_sdk / codex_sdk
    backend: text("backend").notNull(),
    // Prompt 模板
    promptTemplate: text("prompt_template"),
    // 工具权限规则 JSON
    toolPolicyJson: text("tool_policy_json"),
    // 输出 Schema JSON
    outputSchemaJson: text("output_schema_json"),
    // 状态：active / disabled
    status: text("status").notNull(),
    // 版本号
    version: integer("version").notNull(),
    // 创建时间（Unix ms）
    createdAt: integer("created_at").notNull(),
    // 更新时间（Unix ms）
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_agent_definitions_workspace_key_version").on(
      table.workspaceId,
      table.key,
      table.version,
    ),
  ],
);

export const agentExecutions = sqliteTable(
  "agent_executions",
  {
    // 主键：Agent 执行 ID
    id: text("id").primaryKey(),
    // 所属任务
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id),
    // 所属流程
    workflowRunId: text("workflow_run_id")
      .notNull()
      .references(() => workflowRuns.id),
    // 所属节点
    nodeRunId: text("node_run_id")
      .notNull()
      .references(() => workflowNodeRuns.id),
    // Agent 定义
    agentDefinitionId: text("agent_definition_id")
      .notNull()
      .references(() => agentDefinitions.id),
    // 执行后端
    executionBackend: text("execution_backend").notNull(),
    // 实际模型名
    modelName: text("model_name"),
    // 输入摘要
    inputSummary: text("input_summary"),
    // 输入快照 JSON
    inputSnapshot: text("input_snapshot"),
    // 输出摘要
    outputSummary: text("output_summary"),
    // 输出快照 JSON
    outputSnapshot: text("output_snapshot"),
    // 工具调用记录 JSON
    toolCallsJson: text("tool_calls_json"),
    // 执行状态
    status: text("status").notNull(),
    // 错误信息
    errorMessage: text("error_message"),
    // token / 成本统计 JSON
    costJson: text("cost_json"),
    // 开始时间（Unix ms）
    startedAt: integer("started_at"),
    // 结束时间（Unix ms）
    finishedAt: integer("finished_at"),
    // 创建时间（Unix ms）
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    index("idx_agent_executions_task_id").on(table.taskId),
    index("idx_agent_executions_node_run_id").on(table.nodeRunId),
    index("idx_agent_executions_agent_definition_id").on(
      table.agentDefinitionId,
    ),
  ],
);

export const contextPacks = sqliteTable(
  "context_packs",
  {
    // 主键：Context Pack ID
    id: text("id").primaryKey(),
    // 所属任务
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id),
    // 所属流程
    workflowRunId: text("workflow_run_id")
      .notNull()
      .references(() => workflowRuns.id),
    // 所属节点
    nodeRunId: text("node_run_id")
      .notNull()
      .references(() => workflowNodeRuns.id),
    // 当前节点目标
    objective: text("objective").notNull(),
    // 当前阶段
    currentStage: text("current_stage").notNull(),
    // 任务摘要
    taskSummary: text("task_summary"),
    // 对话摘要
    chatSummary: text("chat_summary"),
    // 待确认问题 JSON
    pendingQuestionsJson: text("pending_questions_json"),
    // 相关代码引用 JSON
    relatedCodeRefsJson: text("related_code_refs_json"),
    // 相关文档引用 JSON
    relatedDocsJson: text("related_docs_json"),
    // 约束 JSON
    constraintsJson: text("constraints_json"),
    // 目标输出 Schema JSON
    outputSchemaJson: text("output_schema_json"),
    // 证据摘要 JSON
    evidenceSummaryJson: text("evidence_summary_json"),
    // 来源 Agent 执行
    createdByExecutionId: text("created_by_execution_id").references(
      () => agentExecutions.id,
    ),
    // 创建时间（Unix ms）
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    index("idx_context_packs_node_run_id").on(table.nodeRunId),
    index("idx_context_packs_task_id_created_at").on(
      table.taskId,
      table.createdAt,
    ),
  ],
);

// ---------------------------------------------------------------------------
// Artifact and version tables
// ---------------------------------------------------------------------------

export const artifacts = sqliteTable(
  "artifacts",
  {
    // 主键：产物 ID
    id: text("id").primaryKey(),
    // 所属任务
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id),
    // 产物类型
    artifactType: text("artifact_type").notNull(),
    // 产物标题
    title: text("title").notNull(),
    // 当前负责人
    ownerUserId: text("owner_user_id").references(() => users.id),
    // 当前审批状态
    approvalStatus: text("approval_status").notNull(),
    // 当前版本号
    currentVersionNo: integer("current_version_no").notNull().default(0),
    // 当前版本 ID（循环依赖）
    currentVersionId: text("current_version_id").references(
      (): AnySQLiteColumn => artifactVersions.id,
    ),
    // 最新摘要
    latestSummary: text("latest_summary"),
    // 创建时间（Unix ms）
    createdAt: integer("created_at").notNull(),
    // 更新时间（Unix ms）
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_artifacts_task_type").on(table.taskId, table.artifactType),
  ],
);

export const artifactVersions = sqliteTable(
  "artifact_versions",
  {
    // 主键：版本 ID
    id: text("id").primaryKey(),
    // 所属产物
    artifactId: text("artifact_id")
      .notNull()
      .references(() => artifacts.id),
    // 版本号
    versionNo: integer("version_no").notNull(),
    // 来源类型：agent / user / system
    sourceType: text("source_type").notNull(),
    // 来源用户
    sourceUserId: text("source_user_id").references(() => users.id),
    // 来源执行
    sourceExecutionId: text("source_execution_id").references(
      () => agentExecutions.id,
    ),
    // 内容存储方式：inline / file
    storageType: text("storage_type").notNull().default("inline"),
    // Markdown 正文
    contentMarkdown: text("content_markdown"),
    // 结构化 JSON
    contentJson: text("content_json"),
    // 文件存储 URI
    contentUri: text("content_uri"),
    // 与上一版本差异 JSON
    diffFromPrevJson: text("diff_from_prev_json"),
    // 本次变更摘要
    changeSummary: text("change_summary"),
    // 创建时间（Unix ms）
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_artifact_versions_artifact_version").on(
      table.artifactId,
      table.versionNo,
    ),
    index("idx_artifact_versions_artifact_id").on(table.artifactId),
    index("idx_artifact_versions_source_execution_id").on(
      table.sourceExecutionId,
    ),
  ],
);

// ---------------------------------------------------------------------------
// Approval and evidence tables
// ---------------------------------------------------------------------------

export const approvalGates = sqliteTable(
  "approval_gates",
  {
    // 主键：审批门 ID
    id: text("id").primaryKey(),
    // 所属任务
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id),
    // 所属流程
    workflowRunId: text("workflow_run_id")
      .notNull()
      .references(() => workflowRuns.id),
    // 触发节点
    nodeRunId: text("node_run_id")
      .notNull()
      .references(() => workflowNodeRuns.id),
    // 审批类型：requirement_confirm / tech_review / dev_ready
    gateType: text("gate_type").notNull(),
    // 审批门状态
    status: text("status").notNull(),
    // 通过条件 JSON
    passConditionJson: text("pass_condition_json"),
    // 失败回退策略 JSON
    fallbackActionJson: text("fallback_action_json"),
    // 创建时间（Unix ms）
    createdAt: integer("created_at").notNull(),
    // 更新时间（Unix ms）
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    index("idx_approval_gates_task_id").on(table.taskId),
    index("idx_approval_gates_node_run_id").on(table.nodeRunId),
    index("idx_approval_gates_status").on(table.status),
  ],
);

export const approvalRecords = sqliteTable(
  "approval_records",
  {
    // 主键：审批记录 ID
    id: text("id").primaryKey(),
    // 所属审批门
    gateId: text("gate_id")
      .notNull()
      .references(() => approvalGates.id),
    // 所属任务
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id),
    // 关联产物
    artifactId: text("artifact_id").references(() => artifacts.id),
    // 关联产物版本
    artifactVersionId: text("artifact_version_id").references(
      () => artifactVersions.id,
    ),
    // 审批人
    reviewerUserId: text("reviewer_user_id")
      .notNull()
      .references(() => users.id),
    // 审批结论
    decision: text("decision").notNull(),
    // 审批意见
    comment: text("comment"),
    // 创建时间（Unix ms）
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    index("idx_approval_records_gate_id").on(table.gateId),
    index("idx_approval_records_task_id").on(table.taskId),
    index("idx_approval_records_reviewer_user_id").on(table.reviewerUserId),
  ],
);

export const evidenceRefs = sqliteTable(
  "evidence_refs",
  {
    // 主键：证据 ID
    id: text("id").primaryKey(),
    // 所属任务
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id),
    // 来源节点
    nodeRunId: text("node_run_id").references(() => workflowNodeRuns.id),
    // 被引用的产物版本
    artifactVersionId: text("artifact_version_id").references(
      () => artifactVersions.id,
    ),
    // 证据来源类型：code / doc / rule / chat
    sourceType: text("source_type").notNull(),
    // 来源定位 URI
    sourceUri: text("source_uri").notNull(),
    // 来源标题
    title: text("title"),
    // 证据片段或摘要
    excerpt: text("excerpt"),
    // 引用原因
    reason: text("reason").notNull(),
    // 置信度
    confidence: real("confidence"),
    // 创建本证据的执行记录
    createdByExecutionId: text("created_by_execution_id").references(
      () => agentExecutions.id,
    ),
    // 创建时间（Unix ms）
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    index("idx_evidence_refs_task_id").on(table.taskId),
    index("idx_evidence_refs_node_run_id").on(table.nodeRunId),
    index("idx_evidence_refs_artifact_version_id").on(table.artifactVersionId),
  ],
);

// ---------------------------------------------------------------------------
// Audit and local system tables
// ---------------------------------------------------------------------------

export const auditLogs = sqliteTable(
  "audit_logs",
  {
    // 主键：审计日志 ID
    id: text("id").primaryKey(),
    // 所属工作空间
    workspaceId: text("workspace_id").references(() => workspaces.id),
    // 所属项目
    projectId: text("project_id").references(() => projects.id),
    // 所属任务
    taskId: text("task_id").references(() => tasks.id),
    // 行为主体类型：user / agent / system
    actorType: text("actor_type").notNull(),
    // 行为主体 ID
    actorId: text("actor_id"),
    // 动作名称
    action: text("action").notNull(),
    // 目标对象类型
    targetType: text("target_type").notNull(),
    // 目标对象 ID
    targetId: text("target_id"),
    // 执行结果：success / failed
    result: text("result").notNull(),
    // 审计载荷 JSON
    payloadJson: text("payload_json"),
    // 创建时间（Unix ms）
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    index("idx_audit_logs_task_id").on(table.taskId),
    index("idx_audit_logs_actor").on(table.actorType, table.actorId),
    index("idx_audit_logs_action").on(table.action),
    index("idx_audit_logs_created_at").on(table.createdAt),
  ],
);

export const systemKvStore = sqliteTable("system_kv_store", {
  // 主键：配置 key
  key: text("key").primaryKey(),
  // 配置值 JSON 字符串
  valueJson: text("value_json").notNull(),
  // 更新时间（Unix ms）
  updatedAt: integer("updated_at").notNull(),
});

// ---------------------------------------------------------------------------
// Export helper
// ---------------------------------------------------------------------------

export const schema = {
  users,
  workspaces,
  workspaceMembers,
  projects,
  repositoryBindings,
  workflowDefinitions,
  tasks,
  taskRepositoryBindings,
  workflowRuns,
  workflowNodeRuns,
  taskMessages,
  clarificationSlots,
  clarificationRounds,
  agentDefinitions,
  agentExecutions,
  contextPacks,
  artifacts,
  artifactVersions,
  approvalGates,
  approvalRecords,
  evidenceRefs,
  auditLogs,
  systemKvStore,
};

export type User = typeof users.$inferSelect;
export type Workspace = typeof workspaces.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type WorkflowRun = typeof workflowRuns.$inferSelect;
export type WorkflowNodeRun = typeof workflowNodeRuns.$inferSelect;
export type TaskMessage = typeof taskMessages.$inferSelect;
export type ClarificationSlot = typeof clarificationSlots.$inferSelect;
export type ClarificationRound = typeof clarificationRounds.$inferSelect;
export type AgentExecution = typeof agentExecutions.$inferSelect;
export type ContextPack = typeof contextPacks.$inferSelect;
export type Artifact = typeof artifacts.$inferSelect;
export type ArtifactVersion = typeof artifactVersions.$inferSelect;
export type ApprovalGate = typeof approvalGates.$inferSelect;
export type ApprovalRecord = typeof approvalRecords.$inferSelect;
export type EvidenceRef = typeof evidenceRefs.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;

// A tiny helper that can be reused by repository code later.
export const nowMs = () => Date.now();
