CREATE TABLE IF NOT EXISTS leads (
    id BIGSERIAL PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    email VARCHAR(254) NOT NULL,
    whatsapp VARCHAR(20) NOT NULL,
    loja VARCHAR(60) NOT NULL,
    como_conheceu VARCHAR(80) NOT NULL,
    outro_detalhe VARCHAR(150),
    consultor VARCHAR(120) NOT NULL,
    aceite_marketing BOOLEAN NOT NULL DEFAULT FALSE,
    mailingboss_status VARCHAR(20) NOT NULL DEFAULT 'pendente',
    mailingboss_response TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leads_email ON leads (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_leads_whatsapp ON leads (whatsapp);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_mailingboss_status ON leads (mailingboss_status);

CREATE TABLE IF NOT EXISTS lead_interacoes (
    id BIGSERIAL PRIMARY KEY,
    lead_id BIGINT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    loja VARCHAR(60) NOT NULL,
    como_conheceu VARCHAR(80) NOT NULL,
    outro_detalhe VARCHAR(150),
    consultor VARCHAR(120) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_interacoes_lead_id ON lead_interacoes (lead_id);
