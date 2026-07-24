const axios = require("axios");
const { URLSearchParams } = require("url");

function cityCodeByStore(store) {
  return store === "Gonzaga" ? "10" : "12";
}

async function subscribeToMailingBoss(lead) {
  const url = process.env.MAILINGBOSS_SUBSCRIBE_URL;

  if (!url) {
    throw new Error("MAILINGBOSS_SUBSCRIBE_URL não configurada.");
  }

  const form = new URLSearchParams();
  form.append("EMAIL", lead.email);
  form.append("FNAME", lead.nome);
  form.append("PHONE", lead.whatsapp);
  form.append("SUACIDADE[]", cityCodeByStore(lead.loja));
  form.append(
    "ORIGIN_UID",
    `captacao-tgt|${lead.loja}|${lead.consultor}|${lead.como_conheceu}`
  );
  form.append("METACSUM", "");

  const response = await axios.post(url, form.toString(), {
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "Captacao-Leads-TGT/1.0"
    },
    maxRedirects: 5,
    timeout: 15000,
    validateStatus: (status) => status >= 200 && status < 400
  });

  return {
    status: response.status,
    data:
      typeof response.data === "string"
        ? response.data.slice(0, 2000)
        : JSON.stringify(response.data).slice(0, 2000)
  };
}

module.exports = {
  subscribeToMailingBoss
};
