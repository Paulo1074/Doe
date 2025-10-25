import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import QRCode from "qrcode";
import Gerencianet from "gn-api-sdk-node";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
app.use(express.json());
app.use(cors());

// ===== Servir arquivos da pasta public/ =====
const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);
app.use(express.static(path.join(dirname, "../public")));

// ===== Configuração da API Gerencianet =====
const gn = new Gerencianet({
  client_id: process.env.CLIENT_ID,
  client_secret: process.env.CLIENT_SECRET,
  sandbox: true, // coloque false em produção
});

// ===== Endpoint para gerar QR Code PIX =====
app.post("/api/gerar-pix", async (req, res) => {
  const { valor, nomeDoador, mensagem } = req.body;

  // Monta o corpo da cobrança imediata
  const body = {
    calendario: { expiracao: 3600 },
    valor: { original: valor || "10.00" }, // valor padrão caso não venha do front
    chave: process.env.PIX_KEY, // chave PIX cadastrada na Gerencianet
    solicitacaoPagador: mensagem || `Doação de ${nomeDoador || "Anônimo"}`,
  };

  try {
    // Cria cobrança imediata
    const charge = await gn.pixCreateImmediateCharge([], body);
    const id = charge.loc.id;

    // Gera QR Code dinâmico
    const qrcode = await gn.pixGenerateQRCode({ id });
    const qrImage = await QRCode.toDataURL(qrcode.qrcode);

    // Retorna os dados ao front-end
    res.json({
      qrImage, // imagem base64
      copiaCola: qrcode.qrcode, // código copia e cola
      txid: charge.txid, // id da transação
    });
  } catch (error) {
    console.error("❌ Erro ao gerar PIX:", error.response?.data || error);
    res.status(500).json({ error: "Erro ao gerar QR Code PIX" });
  }
});

// ===== Webhook para notificações de pagamento =====
app.post("/api/pix/webhook", (req, res) => {
  console.log("📩 Pagamento recebido:", JSON.stringify(req.body, null, 2));
  // Aqui você pode atualizar o status no banco de dados
  res.status(200).send("OK");
});

// ===== Iniciar servidor =====
const PORT = 3000;
app.listen(PORT, () => {
  console.log(` Servidor rodando em http://localhost:${PORT}`);
});
