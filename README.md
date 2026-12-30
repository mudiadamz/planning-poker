# Planning Poker online: cara menentukan story point bersama tim

Cara menentukan story point dengan planning poker: setiap orang memilih angka sendiri, semua kartu dibuka serentak, lalu selisihnya dibicarakan. Aplikasi ini menjalankannya di browser HP, gratis dan tanpa daftar.

**Coba di sini: https://planning-poker.admuiux.com**

![Dua kartu sudah dibuka, 5 dan 8, dengan rata-rata 6,5](docs/reveal.png)

Nama dan angka pada gambar hanya contoh.

## Cara memakai

1. Buka alamat di atas, lalu tekan **Create room**.
2. Tekan **Copy** dan kirim alamat room kepada tim.
3. Setiap orang mengisi nama, lalu memilih satu kartu.
4. Tekan **Reveal Cards**. Rata-rata dan sebaran angka langsung tampil.
5. Tekan **Start New Voting** untuk story berikutnya.

## Arti angka story point

Panduan ini juga tampil di dalam room. Anggap sebagai titik awal dan sesuaikan dengan tim Anda.

| Kartu | Arti |
| --- | --- |
| 1 | Sangat kecil: perubahan sepele, salah ketik, atau konfigurasi |
| 2 | Kecil: tugas sederhana dan jelas, tanpa hal yang belum diketahui |
| 3 | Sederhana: fitur kecil pada satu area, beberapa jam kerja |
| 5 | Sedang: beberapa bagian, perlu diuji, kira-kira satu hari |
| 8 | Besar: rumit, lintas area, perlu sedikit desain |
| 13 | Sangat besar: pertimbangkan dipecah |
| 21 | Epic: wajib dipecah menjadi story yang lebih kecil |
| ? | Belum jelas: perlu diskusi atau riset dahulu |

## Yang tetap diputuskan oleh tim

Rata-rata bukan keputusan. Pada gambar di atas, kartu 5 dan 8 menghasilkan 6,5, angka yang tidak ada pada kartu. Minta pemilih angka terendah dan tertinggi menjelaskan alasannya, lalu pilih ulang.

Dibuat oleh Adam Mudianto, developer lead. Bacaan terkait: [Definition of Done, memutuskan arti "selesai"](https://admuiux.com/blog/software-makin-cepat-arti-selesai) dan [cara saya memimpin build](https://mudiadamz.github.io/leading-builds/).

---

# For developers

Real-time scrum planning poker built with **Next.js 15** + **Supabase Realtime**, ready to deploy on **Vercel**.

- Multi-room (each room has its own URL)
- Real-time vote sync via Supabase Postgres changes
- Switchable decks: Fibonacci, modified Fibonacci, Powers of 2, T-Shirt, or custom
- Emoji-friendly player names
- Average + per-value distribution after reveal
- Dark theme inspired by classic planning poker tools

## 1. Setup Supabase

1. Create a new project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, paste and run [`supabase/schema.sql`](supabase/schema.sql). This creates the `pp_rooms`, `pp_players` and `pp_voting_rounds` tables, the `pp_*` functions, the grants and the RLS policies, and enables realtime. Rooms are public by design: any anonymous user can create a room and read or write players, while changes to a room go through the functions. Voting history is readable only with the service role key.
   The dated file [`2026-07-01_allow_all_players_reveal_reset.sql`](supabase/2026-07-01_allow_all_players_reveal_reset.sql) is already included. Run it only on a database that was created before it and already uses the `pp_` names.
3. Go to **Project Settings → API** and copy:
   - `Project URL`
   - `anon` public key

> **Realtime check**: After running the SQL, open **Database → Replication** and confirm `pp_rooms` and `pp_players` are in the `supabase_realtime` publication. The script adds them automatically, but the UI is the easiest way to verify.

## 2. Local development

```bash
cp .env.example .env.local
# Fill NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY

npm install
npm run dev
```

Open <http://localhost:3000>.

## 3. Deploy to Vercel

1. Push this repo to GitHub.
2. On [vercel.com](https://vercel.com) click **Add New → Project**, import the repo. Vercel auto-detects Next.js, no extra config needed.
3. In **Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` *(used by the server-side cleanup route — see below)*
   - `CLEANUP_CRON_SECRET` *(or set `CRON_SECRET` — Vercel Cron auto-attaches it)*
4. Click **Deploy**. Done.

### Scheduled ghost cleanup (Vercel Cron)

`vercel.json` registers a cron job that hits `GET /api/cleanup` once
a day (00:00 UTC). The route uses the service role key to delete any
`pp_players` row whose `last_seen` is older than 60 minutes — across
**all** rooms. This is what catches ghosts in rooms nobody is
currently visiting (no client to run the in-page cleanup loop).
Per-room sweeps still run on every visitor's mount, so the daily
cadence is fine for the global safety net.

The endpoint requires `Authorization: Bearer <CLEANUP_CRON_SECRET>`,
which Vercel Cron attaches for you when you set `CRON_SECRET` (or our
explicit `CLEANUP_CRON_SECRET`) in project env vars.

## How it works

```mermaid
flowchart LR
    BrowserA[Player A] -->|insert/update vote| Supabase[(Supabase Postgres)]
    BrowserB[Player B] -->|insert/update vote| Supabase
    Supabase -->|postgres_changes broadcast| BrowserA
    Supabase -->|postgres_changes broadcast| BrowserB
    BrowserA -.->|static assets| Vercel[Vercel CDN]
    BrowserB -.->|static assets| Vercel
```

- **Create room** → insert a row in `pp_rooms` with a 6-char nanoid → redirect to `/room/<id>`.
- **Join room** → modal asks for a display name → insert a row in `pp_players` and remember the row id in `localStorage`.
- **Subscribe** → each client subscribes to a Supabase channel `room:<id>` filtered to that room only.
- **Vote** → updates `pp_players.vote`. Cards stay face-down for everyone until reveal.
- **Reveal** → flips `pp_rooms.revealed = true`. Average and distribution show up automatically.
- **Start new voting** → flips `pp_rooms.revealed = false` and clears all `pp_players.vote` for that room.
- **Heartbeat** → every 30s the local player updates `last_seen` (plus an immediate ping when the tab is shown or hidden). Periodic cleanup removes players whose `last_seen` is older than 60 minutes; on room load a tighter ~90s sweep clears obvious ghosts. Closing a tab sends a beacon that sets `left_at`, so the seat clears in ~20–30s when someone else is in the room.

## Project structure

```
app/
  layout.tsx
  page.tsx                  # Landing: metadata, renders HomeLobby
  room/[roomId]/layout.tsx  # Room metadata (noindex, link card)
  room/[roomId]/page.tsx    # Realtime poker table
components/
  Card.tsx                  # 3D-flip card
  DeckPicker.tsx
  HomeLobby.tsx             # Create / join room forms
  JoinDialog.tsx
  PlayerSeat.tsx
  PokerTable.tsx            # Top / left / right / bottom seating
  RoomControls.tsx          # Header: copy link, leave
  Stats.tsx                 # Distribution + average
  VoteDeck.tsx
lib/
  cn.ts
  decks.ts                  # Presets + numeric helpers
  site.ts                   # Public site URL
  store.ts                  # Zustand: persist player identity in localStorage
  supabase.ts               # Browser Supabase client
  types.ts
  useHeartbeat.ts
supabase/
  schema.sql                # Fresh install: tables, functions, RLS, grants, realtime
```

## Stack

- [Next.js 15](https://nextjs.org/) (App Router, React 19)
- [Supabase JS](https://supabase.com/docs/reference/javascript/introduction) (Postgres + Realtime)
- [Tailwind CSS](https://tailwindcss.com/)
- [Zustand](https://github.com/pmndrs/zustand) (persisted identity)
- [Lucide icons](https://lucide.dev/)

## License

MIT
