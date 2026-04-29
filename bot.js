const TelegramBot = require('node-telegram-bot-api');
const fs = require('fs');

const token = process.env.TOKEN;
const bot = new TelegramBot(token, { polling: true });

// CONTROLE DE CONVERSA
let estadoUsuario = {};
let dadosTemp = {};

// BANCO
function carregarDados() {
  return JSON.parse(fs.readFileSync('dados.json'));
}

function salvarDados(dados) {
  fs.writeFileSync('dados.json', JSON.stringify(dados, null, 2));
}

// MESES
const meses = [
  "Janeiro", "Fevereiro", "Março", "Abril",
  "Maio", "Junho", "Julho", "Agosto",
  "Setembro", "Outubro", "Novembro", "Dezembro"
];

bot.on('message', (msg) => {
  const chatId = msg.chat.id;
  const texto = msg.text;

  let dados = carregarDados();

  // =========================
  // INICIAR REGISTRO
  // =========================
  if (texto.toLowerCase() === "registrar") {
    estadoUsuario[chatId] = "data";
    dadosTemp[chatId] = {};

    bot.sendMessage(chatId, "📅 Qual a data? (Ex: 10/04)");
    return;
  }

  // DATA
  if (estadoUsuario[chatId] === "data") {
    dadosTemp[chatId].data = texto;
    estadoUsuario[chatId] = "descricao";

    bot.sendMessage(chatId, "🛒 O que você comprou?");
    return;
  }

  // DESCRIÇÃO
  if (estadoUsuario[chatId] === "descricao") {
    dadosTemp[chatId].descricao = texto;
    estadoUsuario[chatId] = "valor";

    bot.sendMessage(chatId, "💰 Qual o valor?");
    return;
  }

  // VALOR
  if (estadoUsuario[chatId] === "valor") {

    let valor = parseFloat(texto);

    if (isNaN(valor)) {
      bot.sendMessage(chatId, "❌ Digite apenas números. Ex: 30");
      return;
    }

    dadosTemp[chatId].valor = valor;

    // SALVAR
    dados.push(dadosTemp[chatId]);
    salvarDados(dados);

    bot.sendMessage(chatId, "✅ Gasto registrado com sucesso!");

    // LIMPAR
    estadoUsuario[chatId] = null;
    dadosTemp[chatId] = null;

    return;
  }

  // =========================
  // RELATÓRIO MENSAL
  // =========================
  if (texto.toLowerCase() === "total") {

    let hoje = new Date();
    let mesAtual = hoje.getMonth();
    let anoAtual = hoje.getFullYear();

    let total = 0;
    let quantidade = 0;
    let resposta = `📊 Relatório de ${meses[mesAtual]}\n\n`;

    dados.forEach(g => {

      let partes = g.data.split("/");
      let mes = parseInt(partes[1]) - 1;
      let ano = partes[2] ? parseInt(partes[2]) : anoAtual;

      if (mes === mesAtual && ano === anoAtual) {

        total += g.valor;
        quantidade++;

        resposta += `Na ${g.data} você comprou ${g.descricao} no valor de R$ ${g.valor}\n`;
      }
    });

    if (quantidade === 0) {
      bot.sendMessage(chatId, "📭 Você não tem gastos neste mês.");
      return;
    }

    resposta += `\n💰 Total do mês: R$ ${total}`;
    resposta += `\n📦 Quantidade de gastos: ${quantidade}`;

    bot.sendMessage(chatId, resposta);
    return;
  }

  // =========================
  // AJUDA
  // =========================
  bot.sendMessage(chatId,
`🤖 Comandos disponíveis:

- registrar → adicionar gasto
- total → ver relatório do mês`
  );
});


