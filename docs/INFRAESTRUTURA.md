# Infraestrutura — UkeMaster Pro

Atualizado em 30/12/2026.

- **Site público:** https://ukemasterpro.com na Vercel (projeto `ukemaster`, deploy a partir deste repositório; `site-cifra-mapa/` é a superfície atual).
- **VPS de produção:** **EletricHost** desde 19/12/2026 — backend/worker/cron e Supabase auto-hospedado. Acesso SSH por chave via Tailscale (`100.84.9.109`, override pela variável `VPS_HOST` nos scripts).
- **Hetzner:** apenas rollback histórico, desligada para este projeto. **Não religar** nem apontar DNS/scripts para ela sem ordem expressa do Iluminatto.
- **Deploy web:** commit + push neste repositório e deploy Vercel de produção, com verificação ao vivo em ukemasterpro.com. Layout/tema não mudam em tarefa de infraestrutura.
- **Deploy worker:** `node scripts/deploy-workers.mjs --alvo vps` (destino EletricHost, `/root/ukemaster-cron`, preservando `.env`).
