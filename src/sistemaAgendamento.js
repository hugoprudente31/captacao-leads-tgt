const axios = require("axios");

async function resolveConsultorId(nome, loja) {
  const baseUrl = process.env.SISTEMA_AGENDAMENTO_BASE_URL;
  const apiKey = process.env.SISTEMA_AGENDAMENTO_API_KEY;

  if (!baseUrl || !apiKey) return null;

  try {
    const response = await axios.post(
      `${baseUrl}/api/internal/vendedores-consultores/resolve`,
      { nome, loja },
      {
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey
        },
        timeout: 15000,
        validateStatus: (status) => status >= 200 && status < 400
      }
    );

    return response.data?.id ?? null;
  } catch (error) {
    console.error("Falha ao resolver consultor no sistema:", error.message);
    return null;
  }
}

module.exports = {
  resolveConsultorId
};
