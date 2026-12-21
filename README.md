# Setup Guard app

Your trading assistant as a private web app. It shows what Setup Guard sees,
in plain words, on any phone. It never places trades.

- **Home:** today's setups, how many of the 5 steps are done, what it's waiting for,
  and entry, stop and target once a setup is ready.
- **Strategy:** the built-in "Top-down analysis" as 5 plain steps. Tap Edit to change them.
- **Alerts:** turn the app's own Telegram alerts on or off, and send yourself a test alert.

Not financial advice: every trade decision stays with you.

## How it works

- It reads the last scan from the `setup-guard` repo (the locked `latest.json.enc`) and
  opens it with the same Telegram bot key. Setup Guard itself is not changed.
- It runs on Cloudflare Workers' free plan. Your strategy and alert choices are saved in
  free Cloudflare KV storage.
- Only you can open it: your private link sets a key on your phone.

## Put it live (free)

1. In this repo, add three secrets (Settings → Secrets and variables → Actions → New repository secret),
   the same values as in setup-guard: `CLOUDFLARE_API_TOKEN`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`.
2. Actions → deploy → Run workflow. It runs the tests, puts the app live and sends your
   private link to your Telegram.

Nothing goes live on its own: the deploy only runs when you press Run workflow.

## Checks

`npm test` runs the app's checks (no install needed, Node 22).

## Next milestones

1. Chart eyes: a chart view with the bot's zones drawn, candle patterns read from real
   price data, and the AI chart check.
2. Strategy learner: teach a strategy with a YouTube link or your own words.
3. Wake-up alerts: loud push alert, then the call alarm.
4. Other users: sign-up, plans and payments.
