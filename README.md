# Achievement Assistant — Production-Ready SAP BTP Starter

This upgraded project is a production-oriented SAP BTP CAP + SAPUI5 implementation for the **Achievement Assistant** solution.

It contains:

- CAP Node.js backend with real services and handlers
- SAPUI5 Employee app wired to CAP OData V4
- SAPUI5 Chapter Lead RAG search app wired to CAP action `/ai/search`
- XSUAA role model: `Employee`, `ChapterLead`, `Admin`
- App Router route protection
- HANA Cloud Vector Engine-ready artifacts and search code
- SAP AI Core / Generative AI Hub client integration pattern using Destination service
- Upload validation for PDF, DOCX, TXT
- File text extraction with `pdf-parse` and `mammoth`
- Chunking with 500 chars and 100 overlap
- Audit logging for Chapter Lead searches
- Ownership checks for employee achievements
- Local fallback mode for developer testing
- MTA deployment descriptor
- ADO pipeline YAML

## Important Production Note

This package is **deployable**, but productive AI/vector execution requires your real SAP BTP services:

1. HANA Cloud with Vector Engine support
2. Destination named `AICORE_GENAI`
3. SAP AI Core / Generative AI Hub deployment URLs/model deployments
4. Role collections assigned to users

The code includes local fallback for development and real integration points for production.

## Quick Local Run

```bash
npm install
npm run deploy:sqlite
npm run watch
```

Open locally:

- Employee UI: `app/my-achievements/webapp/index.html`
- Chapter Lead UI: `app/achievement-assistant/webapp/index.html`
- CAP service: `http://localhost:4004`

## SAP BTP Deploy

```bash
npm install
mbt build
cf deploy mta_archives/achievement-assistant-prod_1.0.0.mtar
```

## Required Role Collections

Create/assign role collections after deployment:

- `Achievement_Assistant_Employee`
- `Achievement_Assistant_ChapterLead`
- `Achievement_Assistant_Admin`

Chapter Lead users need both:

- Employee role template
- ChapterLead role template

## Required Destination

Create this destination in your BTP subaccount:

```text
Name: AICORE_GENAI
Type: HTTP
Authentication: OAuth2ClientCredentials
ProxyType: Internet
URL: <your SAP AI Core / GenAI Hub API base URL>
clientId: <client id>
clientSecret: <client secret>
tokenServiceURL: <oauth token url>
```

Additional properties used by `srv/lib/ai-core-client.js`:

```text
embeddingDeploymentId=<deployment id for text-embedding-3-small or text-embedding-ada-002>
chatDeploymentId=<deployment id for gpt-4o or gpt-35-turbo>
resourceGroup=default
apiVersion=2024-02-01
```

## HANA Vector Engine

This project stores embeddings in two ways:

- `EmbeddingJson` for fallback/development
- `EmbeddingVector` for HANA Vector Engine productive search

The productive SQL search is implemented in:

```text
srv/lib/vector-search.js
```

If the vector column is not available in your HANA tenant, the app safely falls back to JSON cosine similarity.

## Important Files

```text
app/my-achievements/webapp/       Employee SAPUI5 app, real OData calls
app/achievement-assistant/webapp/ Chapter Lead SAPUI5 app, real search action calls
srv/ingestion-service.js          Ownership, submit, extraction, chunking, embedding
srv/ai-service.js                 RAG search and audit logging
srv/lib/ai-core-client.js         SAP AI Core / GenAI Hub integration
srv/lib/vector-search.js          HANA Vector SQL + fallback
srv/lib/file-parser.js            PDF/DOCX/TXT extraction
srv/lib/security.js               User/e-mail/scope helpers
xs-security.json                  Scopes and roles
approuter/xs-app.json             Scope-protected routes
azure-pipelines.yml               CI/CD starter for Azure DevOps
```

## Production Hardening Already Included

- Scope checks through CDS and App Router
- Employee ownership filtering
- Chapter Lead-only search endpoint
- Upload MIME/extension allowlist
- Size limit validation hook
- Audit log entity for searches
- Destination-based AI client pattern
- Local fallback isolated by `USE_LOCAL_AI_FALLBACK`
- Clean separation of ingestion/search services

## Recommended Final Checks Before Productive Go-Live

- Confirm legal/privacy approval for performance-related achievement search.
- Configure audit retention policy.
- Configure malware scanning for binary uploads.
- Move large attachments to Object Store if file volume is high.
- Activate productive HANA vector column and verify `COSINE_SIMILARITY` query.
- Use named service keys/destinations from your SAP BTP landscape.
