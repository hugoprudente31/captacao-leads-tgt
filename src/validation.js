const validator = require("validator");

const LOJAS = [
  "Gonzaga",
  "Pitangueiras",
  "Enseada",
  "Santo Antônio"
];

const ORIGENS = [
  "Instagram",
  "Facebook",
  "Google",
  "WhatsApp",
  "Indicação",
  "Passou em frente",
  "Cliente antigo",
  "Outro"
];

function cleanText(value, maxLength = 150) {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

function normalizePhone(value) {
  const digits = String(value || "").replace(/\D/g, "");

  if (digits.startsWith("55") && (digits.length === 12 || digits.length === 13)) {
    return digits;
  }

  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`;
  }

  return digits;
}

function validateLead(payload) {
  const data = {
    nome: cleanText(payload.nome, 150),
    email: cleanText(payload.email, 254).toLowerCase(),
    whatsapp: normalizePhone(payload.whatsapp),
    loja: cleanText(payload.loja, 60),
    comoConheceu: cleanText(payload.comoConheceu, 80),
    outroDetalhe: cleanText(payload.outroDetalhe, 150),
    consultor: cleanText(payload.consultor, 120),
    aceiteMarketing: payload.aceiteMarketing === true
  };

  const errors = [];

  if (data.nome.length < 2 || !/[A-Za-zÀ-ÿ]/.test(data.nome)) {
    errors.push("Informe um nome válido.");
  }

  if (!validator.isEmail(data.email)) {
    errors.push("Informe um e-mail válido.");
  }

  if (!/^55\d{10,11}$/.test(data.whatsapp)) {
    errors.push("Informe um WhatsApp válido com DDD.");
  }

  if (!LOJAS.includes(data.loja)) {
    errors.push("Selecione uma loja válida.");
  }

  if (!ORIGENS.includes(data.comoConheceu)) {
    errors.push("Selecione como o cliente conheceu a loja.");
  }

  if (data.comoConheceu === "Outro" && data.outroDetalhe.length < 2) {
    errors.push("Informe como o cliente conheceu a loja.");
  }

  if (data.consultor.length < 2) {
    errors.push("Informe o nome do consultor.");
  }

  if (!data.aceiteMarketing) {
    errors.push("É necessário confirmar a autorização do cliente.");
  }

  return {
    valid: errors.length === 0,
    errors,
    data
  };
}

module.exports = {
  validateLead,
  LOJAS,
  ORIGENS
};
