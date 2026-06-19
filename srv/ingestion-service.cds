using achievementassistant as db from '../db/schema';

@path: '/ingestion'
service IngestionService @(requires: 'Employee') {
  @readonly entity Employees as projection on db.Employees;

  entity MyAchievements as projection on db.Achievements actions {
    action submit() returns MyAchievements;
    action saveDraft() returns MyAchievements;
  };

  entity Attachments as projection on db.Attachments;
  @readonly entity Chunks as projection on db.Chunks;

  action getKpis() returns {
    total: Integer;
    submitted: Integer;
    drafts: Integer;
  };
}
