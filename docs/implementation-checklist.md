# Production Implementation Checklist

## BTP
- [ ] Cloud Foundry enabled
- [ ] HANA Cloud entitlement and instance
- [ ] Destination service entitlement
- [ ] XSUAA entitlement
- [ ] AI Core / GenAI Hub access

## Security
- [ ] Role collections created
- [ ] Users assigned
- [ ] JWT email attribute mapped
- [ ] Audit retention reviewed

## AI
- [ ] Destination `AICORE_GENAI` created
- [ ] Embedding deployment ID configured
- [ ] Chat deployment ID configured
- [ ] `USE_LOCAL_AI_FALLBACK=false` in production

## Vector
- [ ] HANA vector column validated
- [ ] `USE_HANA_VECTOR_SQL=true` after vector query validation
- [ ] Similarity query tested

## UI
- [ ] Employee app can create achievement
- [ ] Employee app can upload PDF/DOCX/TXT
- [ ] Submit creates chunks
- [ ] Chapter Lead search returns sources
