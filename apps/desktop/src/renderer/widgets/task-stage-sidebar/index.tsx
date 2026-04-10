const STAGES = [
  "Draft",
  "BusinessClarifying",
  "RequirementDrafting",
  "TechnicalClarifying",
  "ReadyForRequirementConfirmation"
];

export function TaskStageSidebar() {
  return (
    <aside>
      <h3>阶段视图</h3>
      <ul>
        {STAGES.map((stage) => (
          <li key={stage}>{stage}</li>
        ))}
      </ul>
    </aside>
  );
}
