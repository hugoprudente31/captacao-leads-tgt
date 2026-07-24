require("dotenv").config();

const path = require("path");
const express = require("express");
const helmet = require("helmet");
const compression = require("compression");
const cors = require("cors");
const rateLimit = require("express-rate-limit");

const pool = require("./database");
const { validateLead } = require("./validation");
const { subscribeToMailingBoss } = require("./mailingboss");
const { resolveConsultorId } = require("./sistemaAgendamento");

const app = express();
const port = Number(process.env.PORT || 3000);

app.set("trust proxy", 1);

app.use(
  helmet({
    contentSecurityPolicy: false
  })
);
app.use(compression());
app.use(cors());
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false, limit: "100kb" }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.RATE_LIMIT_MAX || 60),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Muitas tentativas. Aguarde alguns minutos e tente novamente."
  }
});

app.use("/api", limiter);

function requireAccessKey(req, res, next) {
  const configuredKey = process.env.FORM_ACCESS_KEY;

  if (!configuredKey) return next();

  const suppliedKey =
    req.query.key ||
    req.headers["x-form-key"] ||
    req.body?.formKey;

  if (suppliedKey !== configuredKey) {
    return res.status(403).json({
      success: false,
      message: "Acesso não autorizado."
    });
  }

  next();
}

app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ success: true, service: "captacao-leads-tgt" });
  } catch (error) {
    res.status(503).json({ success: false, message: "Banco indisponível." });
  }
});

app.post("/api/leads", requireAccessKey, async (req, res) => {
  const validation = validateLead(req.body);

  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      message: validation.errors[0],
      errors: validation.errors
    });
  }

  const lead = validation.data;
  const consultorId = await resolveConsultorId(lead.consultor, lead.loja);
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const duplicateToday = await client.query(
      `
        SELECT id
        FROM leads
        WHERE (LOWER(email) = LOWER($1) OR whatsapp = $2)
          AND created_at >= date_trunc('day', NOW())
        ORDER BY created_at DESC
        LIMIT 1
      `,
      [lead.email, lead.whatsapp]
    );

    if (duplicateToday.rowCount > 0) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "Este cliente já foi cadastrado hoje."
      });
    }

    const existing = await client.query(
      `
        SELECT id
        FROM leads
        WHERE LOWER(email) = LOWER($1) OR whatsapp = $2
        ORDER BY created_at ASC
        LIMIT 1
      `,
      [lead.email, lead.whatsapp]
    );

    let leadId;
    let returningCustomer = false;

    if (existing.rowCount > 0) {
      returningCustomer = true;
      leadId = existing.rows[0].id;

      await client.query(
        `
          INSERT INTO lead_interacoes
            (lead_id, loja, como_conheceu, outro_detalhe, consultor, consultor_id)
          VALUES ($1, $2, $3, $4, $5, $6)
        `,
        [
          leadId,
          lead.loja,
          lead.comoConheceu,
          lead.outroDetalhe || null,
          lead.consultor,
          consultorId
        ]
      );

      await client.query(
        `
          UPDATE leads
          SET nome = $2,
              email = $3,
              whatsapp = $4,
              loja = $5,
              como_conheceu = $6,
              outro_detalhe = $7,
              consultor = $8,
              aceite_marketing = $9,
              consultor_id = $10,
              updated_at = NOW()
          WHERE id = $1
        `,
        [
          leadId,
          lead.nome,
          lead.email,
          lead.whatsapp,
          lead.loja,
          lead.comoConheceu,
          lead.outroDetalhe || null,
          lead.consultor,
          lead.aceiteMarketing,
          consultorId
        ]
      );
    } else {
      const inserted = await client.query(
        `
          INSERT INTO leads
            (
              nome,
              email,
              whatsapp,
              loja,
              como_conheceu,
              outro_detalhe,
              consultor,
              aceite_marketing,
              consultor_id
            )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          RETURNING id
        `,
        [
          lead.nome,
          lead.email,
          lead.whatsapp,
          lead.loja,
          lead.comoConheceu,
          lead.outroDetalhe || null,
          lead.consultor,
          lead.aceiteMarketing,
          consultorId
        ]
      );

      leadId = inserted.rows[0].id;
    }

    await client.query("COMMIT");

    let mailingBossStatus = "enviado";
    let mailingBossResponse = "";

    try {
      const result = await subscribeToMailingBoss({
        ...lead,
        como_conheceu: lead.comoConheceu
      });
      mailingBossResponse = `HTTP ${result.status}: ${result.data}`;
    } catch (error) {
      mailingBossStatus = "pendente";
      mailingBossResponse =
        error.response?.data
          ? JSON.stringify(error.response.data).slice(0, 2000)
          : String(error.message).slice(0, 2000);

      console.error("Falha no MailingBoss:", error.message);
    }

    await pool.query(
      `
        UPDATE leads
        SET mailingboss_status = $2,
            mailingboss_response = $3,
            updated_at = NOW()
        WHERE id = $1
      `,
      [leadId, mailingBossStatus, mailingBossResponse]
    );

    return res.status(returningCustomer ? 200 : 201).json({
      success: true,
      leadId,
      returningCustomer,
      mailingBossStatus,
      message: returningCustomer
        ? "Cliente já existente. A nova visita foi registrada."
        : mailingBossStatus === "enviado"
          ? "Cliente cadastrado e enviado para a Lista VIP."
          : "Cliente cadastrado. O envio para a Lista VIP ficou pendente."
    });
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (_) {}

    console.error("Erro ao cadastrar lead:", error);

    return res.status(500).json({
      success: false,
      message: "Não foi possível cadastrar o cliente."
    });
  } finally {
    client.release();
  }
});

app.post("/api/retry-mailingboss", requireAccessKey, async (req, res) => {
  try {
    const result = await pool.query(
      `
        SELECT *
        FROM leads
        WHERE mailingboss_status = 'pendente'
        ORDER BY updated_at ASC
        LIMIT 50
      `
    );

    let enviados = 0;
    let erros = 0;

    for (const row of result.rows) {
      try {
        const response = await subscribeToMailingBoss({
          nome: row.nome,
          email: row.email,
          whatsapp: row.whatsapp,
          loja: row.loja,
          consultor: row.consultor,
          como_conheceu: row.como_conheceu
        });

        await pool.query(
          `
            UPDATE leads
            SET mailingboss_status = 'enviado',
                mailingboss_response = $2,
                updated_at = NOW()
            WHERE id = $1
          `,
          [row.id, `HTTP ${response.status}: ${response.data}`]
        );

        enviados++;
      } catch (error) {
        erros++;

        await pool.query(
          `
            UPDATE leads
            SET mailingboss_response = $2,
                updated_at = NOW()
            WHERE id = $1
          `,
          [row.id, String(error.message).slice(0, 2000)]
        );
      }
    }

    res.json({
      success: true,
      processados: result.rowCount,
      enviados,
      erros
    });
  } catch (error) {
    console.error("Erro no reenvio:", error);
    res.status(500).json({
      success: false,
      message: "Falha ao reprocessar envios."
    });
  }
});

app.use(express.static(path.join(__dirname, "..", "public")));

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "index.html"));
});

app.listen(port, () => {
  console.log(`Servidor iniciado na porta ${port}.`);
});
