# English Trainer

Personal English vocabulary trainer for Telegram: daily learning goals, spaced repetition, pronunciation practice, lesson tests and leaderboards.

## Architecture
- Cloudflare Worker: Telegram webhook + JSON API
- Cloudflare D1: users, vocabulary, progress, lessons, tests and activity
- Telegram Mini App: lightweight web client
- Telegram Bot API: reminders, prompts and voice messages

## Current status
- D1 database `english-trainer` is provisioned.
- The Telegram Worker and Mini App are deployed; production uses Cloudflare D1.
- The new voice-assessment and source-import changes are staged on a review branch and are not deployed.
- Azure Speech credentials are required before phonetic voice scoring can run.

## Development
Install Wrangler and deploy the Worker:

```bash
npm install
npx wrangler login
npx wrangler deploy
```

Set secrets with `wrangler secret put`:
- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_WEBHOOK_SECRET`
- `TELEGRAM_BOT_USERNAME` (optional)
- `AZURE_SPEECH_KEY` — Azure AI Speech resource key

Set Worker variables:
- `AZURE_SPEECH_REGION` — resource region, for example `westeurope`
- `AZURE_SPEECH_LOCALE` — defaults to `en-GB`
- `AZURE_SPEECH_VOICE` — defaults to `en-GB-SoniaNeural`

Telegram voice notes are synthesized as OGG/OPUS and sent with `sendVoice`. Incoming voice notes are assessed against the target word using Azure Speech Pronunciation Assessment; the app stores the score breakdown and word/phoneme feedback. No R2 bucket is required.

Set the D1 database ID in `wrangler.toml` before deployment.

## Product scope
1. Placement test and level assignment.
2. Daily vocabulary target adjustable in settings.
3. Review scheduling and lesson-end tests.
4. Telegram audio prompts and voice replies.
5. XP, streaks and leaderboards.

## Private source knowledge import

The private source archive is preserved separately. Searchable text can be imported into D1 through the authenticated `/knowledge-import` page using `Lera_English_Knowledge_Import_v4.json`. The importer is resumable and skips duplicate chunk hashes. It imports extracted text only; 11 scanned PDFs still need OCR. MP3 files remain in the archive and are not copied into D1 or R2.

## Telegram voice practice

The `/voice` command sends a generated OGG/OPUS voice note, waits for a Telegram voice reply, and assesses the reply against the target word with Azure Speech Pronunciation Assessment. It records pronunciation accuracy, fluency, completeness, optional prosody, and detailed word/phoneme results. A word is counted toward the daily goal only after it passes the configured pronunciation threshold. No R2 bucket is required.
