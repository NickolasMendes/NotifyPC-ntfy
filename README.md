# NotifyPC 💻

Avisa no celular quando o PC é ligado ou desbloqueado. Um script Node.js (22+, sem dependências) manda a notificação pelo [ntfy](https://ntfy.sh) (grátis, sem conta), disparado pelo Agendador de Tarefas do Windows. Nada fica rodando em segundo plano.

## Como funciona

- `node notifypc.js Ligou|Desbloqueou|Teste` envia o aviso pro tópico do ntfy.
- O nome do tópico fica num arquivo de texto fora do repositório (padrão: `%USERPROFILE%\Programacao-local\assistente-jarvis\avisos\ntfy-topico.txt`, ou `--topico-arquivo <caminho>`). Use um nome longo e aleatório: no ntfy, quem souber o tópico lê as mensagens.
- Se o envio falhar (sem internet logo após ligar, limite de envios, erro do servidor), tenta de novo até 6 vezes e grava o motivo em `logs/notifypc.md`.

## Instalação

1. No celular: instale o app **ntfy** e inscreva-se no tópico.
2. No PC, crie as tarefas (sem precisar de administrador):
   - `NotifyPC-Ligou`: gatilho "Ao fazer logon", atraso de 20 s.
   - `NotifyPC-Desbloqueou`: gatilho "Ao desbloquear a estação de trabalho".
   - Ação: `conhost.exe --headless "<caminho>\node.exe" "<pasta>\notifypc.js" Ligou` (ou `Desbloqueou`). O `conhost --headless` evita a janela piscando.
3. Teste: `node notifypc.js Teste`.

## Aprendizados 🖊

- Notificação push com o [ntfy](https://ntfy.sh), com nova tentativa e log de falha.
- Gatilhos de logon e desbloqueio no Agendador de Tarefas do Windows.

## Versão anterior

A versão 1.0 (2024) usava PHP e o Pushbullet. Foi substituída por esta.
