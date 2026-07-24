ALTER TABLE leads ADD COLUMN IF NOT EXISTS consultor_id BIGINT;
ALTER TABLE lead_interacoes ADD COLUMN IF NOT EXISTS consultor_id BIGINT;

CREATE INDEX IF NOT EXISTS idx_leads_consultor_id ON leads (consultor_id);
