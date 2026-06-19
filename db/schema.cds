namespace achievementassistant;
using { cuid, managed } from '@sap/cds/common';

type Category : String enum { DELIVERY; LEARNING; COLLABORATION; INNOVATION; LEADERSHIP; }
type AchievementStatus : String enum { DRAFT; SUBMITTED; ARCHIVED; }

entity Employees : cuid, managed {
  Name        : String(120) not null;
  Email       : String(255) not null @assert.unique;
  Department  : String(120);
  Role        : String(120);
  IsActive    : Boolean default true;
  Achievements: Composition of many Achievements on Achievements.Employee = $self;
}

entity Achievements : cuid, managed {
  Employee    : Association to Employees not null;
  Title       : String(200) not null;
  Category    : Category not null;
  AchievedOn  : Date not null;
  Text        : LargeString not null;
  Status      : AchievementStatus default 'DRAFT';
  SubmittedAt : Timestamp;
  SubmittedBy : String(255);
  Attachments : Composition of many Attachments on Attachments.Achievement = $self;
  Chunks      : Composition of many Chunks on Chunks.Achievement = $self;
}

entity Attachments : cuid, managed {
  Achievement : Association to Achievements not null;
  FileName    : String(255) not null;
  MediaType   : String(100) not null;
  Content     : LargeBinary @Core.MediaType: MediaType;
  Size        : Integer;
  ParsedText  : LargeString;
  ParseStatus : String(30) default 'PENDING';
  ParseError  : String(1000);
}

entity Chunks : cuid, managed {
  Achievement    : Association to Achievements not null;
  Text           : LargeString not null;
  ChunkIndex     : Integer not null;
  EmbeddingJson  : LargeString;
  // Productive HANA Vector column. If CDS compiler/runtime in your landscape
  // does not support REAL_VECTOR directly, keep JSON fallback and add vector
  // column with an HDI migration or native artifact.
  EmbeddingVector: LargeString @cds.persistence.name: 'EMBEDDING_VECTOR';
}

entity SearchAuditLogs : cuid, managed {
  QueryText      : LargeString;
  RequestedBy    : String(255);
  EmployeeFilter : String(80);
  ResultCount    : Integer;
  EmployeeCount  : Integer;
  LocalFallback  : Boolean;
}
