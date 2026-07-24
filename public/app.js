const form = document.getElementById("leadForm");
const whatsappInput = document.getElementById("whatsapp");
const originSelect = document.getElementById("comoConheceu");
const otherWrapper = document.getElementById("outroWrapper");
const otherInput = document.getElementById("outroDetalhe");
const submitButton = document.getElementById("submitButton");
const message = document.getElementById("message");

const accessKey = new URLSearchParams(window.location.search).get("key") || "";

originSelect.addEventListener("change", () => {
  const isOther = originSelect.value === "Outro";
  otherWrapper.classList.toggle("hidden", !isOther);
  otherInput.required = isOther;

  if (!isOther) {
    otherInput.value = "";
  }
});

whatsappInput.addEventListener("input", () => {
  const digits = whatsappInput.value.replace(/\D/g, "").slice(0, 11);

  if (digits.length <= 2) {
    whatsappInput.value = digits;
  } else if (digits.length <= 6) {
    whatsappInput.value = `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  } else if (digits.length <= 10) {
    whatsappInput.value =
      `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  } else {
    whatsappInput.value =
      `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearMessage();

  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  const payload = {
    nome: document.getElementById("nome").value.trim(),
    email: document.getElementById("email").value.trim(),
    whatsapp: whatsappInput.value,
    loja: document.getElementById("loja").value,
    comoConheceu: originSelect.value,
    outroDetalhe: otherInput.value.trim(),
    consultor: document.getElementById("consultor").value.trim(),
    aceiteMarketing: document.getElementById("aceiteMarketing").checked,
    formKey: accessKey
  };

  submitButton.disabled = true;
  submitButton.textContent = "Cadastrando...";

  try {
    const response = await fetch("/api/leads", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(accessKey ? { "X-Form-Key": accessKey } : {})
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(result.message || "Não foi possível cadastrar.");
    }

    showMessage(result.message || "Cliente cadastrado com sucesso.", "success");
    form.reset();
    otherWrapper.classList.add("hidden");
    otherInput.required = false;
    document.getElementById("nome").focus();
  } catch (error) {
    showMessage(error.message || "Erro inesperado.", "error");
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Cadastrar cliente";
  }
});

function showMessage(text, type) {
  message.textContent = text;
  message.className = `message ${type}`;
}

function clearMessage() {
  message.textContent = "";
  message.className = "message";
}
