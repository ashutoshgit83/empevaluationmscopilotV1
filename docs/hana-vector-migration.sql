-- Run in HANA Database Explorer only if your generated column is not REAL_VECTOR yet.
-- Adjust physical table/column names based on your HDI container naming if required.

ALTER TABLE ACHIEVEMENTASSISTANT_CHUNKS ADD (EMBEDDING_VECTOR_REAL REAL_VECTOR(1536));

-- After introducing a real vector column, update srv/lib/vector-search.js to reference EMBEDDING_VECTOR_REAL.
-- Populate real vectors during ingestion using TO_REAL_VECTOR over the JSON vector string if supported in your HANA Cloud version.
