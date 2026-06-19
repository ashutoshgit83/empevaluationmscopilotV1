using achievementassistant as db from '../db/schema';

@path: '/ai'
service AIService @(requires: 'ChapterLead') {
  @readonly entity Employees as projection on db.Employees;

  type SearchResult {
    chunkId       : UUID;
    achievementId: UUID;
    employeeName : String;
    employeeId   : String;
    department   : String;
    role         : String;
    category     : String;
    title        : String;
    text         : LargeString;
    similarity   : Decimal(9,6);
  }

  type SearchResponse {
    answer       : LargeString;
    localOnly    : Boolean;
    totalMatches : Integer;
    employeeCount: Integer;
    results      : many SearchResult;
  }

  action search(query: String, employeeId: String, department: String, limit: Integer) returns SearchResponse;
}
