// NotifyPC: avisa no celular (ntfy) quando o PC liga ou é desbloqueado.
// Uso: node notifypc.js <Ligou|Desbloqueou|Teste> [--topico-arquivo <caminho>]
// Chamado pelas tarefas NotifyPC-Ligou e NotifyPC-Desbloqueou do Agendador do Windows.
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const EVENTOS = {
  Ligou: (hora) => ({ titulo: 'PC ligado', tag: 'computer', msg: `O ${os.hostname()} foi ligado e o usuário ${os.userInfo().username} entrou às ${hora}.` }),
  Desbloqueou: (hora) => ({ titulo: 'PC desbloqueado', tag: 'unlock', msg: `O ${os.hostname()} foi desbloqueado às ${hora}.` }),
  Teste: (hora) => ({ titulo: 'Teste do NotifyPC', tag: 'test_tube', msg: `Teste enviado às ${hora}. Se chegou, o NotifyPC está funcionando.` }),
};
const TENTATIVAS = 6;
const ESPERA_MS = 10_000;
const TIMEOUT_MS = 15_000;

const args = process.argv.slice(2);
const evento = args[0] ?? 'Teste';
const iArq = args.indexOf('--topico-arquivo');
// Arquivo com o nome do tópico (fora do git). Padrão: o mesmo tópico do Jarvis.
const arquivoTopico = iArq >= 0 ? args[iArq + 1]
  : path.join(os.homedir(), 'Programacao-local', 'assistente-jarvis', 'avisos', 'ntfy-topico.txt');

const pastaLog = path.join(__dirname, 'logs');
function log(texto) {
  fs.mkdirSync(pastaLog, { recursive: true });
  const agora = new Date().toLocaleString('sv-SE'); // AAAA-MM-DD HH:MM:SS
  fs.appendFileSync(path.join(pastaLog, 'notifypc.md'), `- ${agora} | ${evento} | ${texto}\n`, 'utf8');
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

function motivoDoErro(status, erro) {
  if (status === 429) return 'limite de envios do ntfy (HTTP 429)';
  if (status >= 500) return `servidor do ntfy com problema (HTTP ${status})`;
  if (status >= 400) return `ntfy recusou o envio (HTTP ${status})`;
  if (erro?.name === 'TimeoutError') return `sem resposta em ${TIMEOUT_MS / 1000} s`;
  return `sem internet ou falha de rede: ${erro?.cause?.code ?? erro?.message ?? 'desconhecido'}`;
}

async function main() {
  if (!EVENTOS[evento]) {
    log(`ERRO: evento inválido "${evento}". Use Ligou, Desbloqueou ou Teste.`);
    return 2;
  }
  let topico;
  try {
    topico = fs.readFileSync(arquivoTopico, 'utf8').trim();
  } catch {
    log(`ERRO: arquivo do tópico não encontrado em ${arquivoTopico}. Nada enviado.`);
    return 2;
  }
  if (!topico) {
    log(`ERRO: arquivo do tópico está vazio (${arquivoTopico}). Nada enviado.`);
    return 2;
  }

  const hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const { titulo, tag, msg } = EVENTOS[evento](hora);

  for (let i = 1; i <= TENTATIVAS; i++) {
    let status = null;
    let erro = null;
    try {
      const resp = await fetch(`https://ntfy.sh/${encodeURIComponent(topico)}`, {
        method: 'POST',
        body: msg,
        headers: { Title: titulo, Tags: tag, 'Content-Type': 'text/plain; charset=utf-8' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (resp.ok) {
        if (i > 1) log(`enviado na tentativa ${i}`);
        return 0;
      }
      status = resp.status;
    } catch (e) {
      erro = e;
    }
    log(`tentativa ${i} de ${TENTATIVAS} falhou: ${motivoDoErro(status, erro)}`);
    if (status >= 400 && status < 500 && status !== 429) break; // erro do pedido: repetir não resolve
    if (i < TENTATIVAS) await esperar(ESPERA_MS * i);
  }
  log('ERRO: aviso NÃO enviado depois de todas as tentativas.');
  return 1;
}

main().then((codigo) => { process.exitCode = codigo; });
