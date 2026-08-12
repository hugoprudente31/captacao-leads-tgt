const axios = require("axios");

// Bug real encontrado em produção: o link público de inscrição do MailingBoss
// (https://app.mailingboss.com/lists/<uid>/subscribe) está protegido por um
// captcha (Altcha) que só um navegador consegue resolver. Um POST
// servidor-a-servidor sempre recebia HTTP 200 de volta, mas o corpo era a
// PÁGINA DO CAPTCHA, não uma confirmação -- a inscrição nunca era
// processada de verdade, mesmo o app registrando "enviado" com sucesso.
// Nenhum dos leads capturados até agora realmente chegou no MailingBoss, por
// isso nenhum e-mail automático saía.
//
// A correção usa a API de integração oficial (autenticada por token), feita
// exatamente para uso servidor-a-servidor -- sem captcha.
const MAILINGBOSS_HOST = "https://member.mailingboss.com";
const DEFAULT_LIST_UID = "69aed2fb15918"; // Lista Exclusiva Para Sorteios, Brindes, Promoções e Novidades

function clean(v) {
  return v === null || v === undefined ? "" : String(v).trim();
}

function normalizeKey(v) {
  return clean(v)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Campo obrigatório dessa lista (checkbox "SUACIDADE": Santos=10, Guarujá=12)
// -- mesma regra que já existia no envio antigo pelo formulário.
function cityCodeByStore(store) {
  return store === "Gonzaga" ? "10" : "12";
}

async function subscribeToMailingBoss(lead) {
  const token = process.env.MAILINGBOSS_TOKEN;
  if (!token) {
    throw new Error("MAILINGBOSS_TOKEN não configurada.");
  }

  const listUid = process.env.MAILINGBOSS_LIST_UID || DEFAULT_LIST_UID;
  const nome = clean(lead.nome);

  const taginternals = [
    "captacao-tgt",
    lead.loja ? `loja-${normalizeKey(lead.loja)}` : null,
    lead.consultor ? `consultor-${normalizeKey(lead.consultor)}` : null,
    lead.como_conheceu ? `origem-${normalizeKey(lead.como_conheceu)}` : null,
  ].filter(Boolean).join(", ");

  const url = `${MAILINGBOSS_HOST}/integration/index.php/lists/subscribers/create/${token}`;
  const response = await axios.post(
    url,
    {
      email: clean(lead.email),
      list_uid: listUid,
      taginternals,
      FNAME: nome,
      PHONE: clean(lead.whatsapp),
      SUACIDADE: cityCodeByStore(lead.loja),
      ORIGIN_UID: `captacao-tgt|${lead.loja || ""}|${lead.consultor || ""}|${lead.como_conheceu || ""}`,
    },
    {
      headers: { "Content-Type": "application/json" },
      timeout: 15000,
      validateStatus: () => true, // tratamos o corpo abaixo, não só o status HTTP
    }
  );

  const bodyOk = response.data && response.data.status === "success";
  if (response.status < 200 || response.status >= 300 || !bodyOk) {
    const resumo = typeof response.data === "string"
      ? response.data.slice(0, 500)
      : JSON.stringify(response.data).slice(0, 500);
    throw new Error(`Mailingboss create falhou: HTTP ${response.status} ${resumo}`);
  }

  return {
    status: response.status,
    data: JSON.stringify(response.data).slice(0, 2000),
  };
}

module.exports = {
  subscribeToMailingBoss,
};
