# Astralune

Зүүдээ бичээд, AI-аар бүтээгдсэн 3D ертөнц дотор нь алхах вэбсайт. Бүрэн төлөвлөгөө: [docs/PLAN.md](docs/PLAN.md).

## Ажиллуулах

```bash
pnpm install
cp .env.example .env.local   # заавал биш
pnpm dev                     # http://localhost:3000 → /mn эсвэл /en
pnpm test                    # Vitest
pnpm lint
pnpm build
```

Node 22+ хэрэгтэй (`nvm use 22`).

- **AI:** `ANTHROPIC_API_KEY` тохируулсан бол зүүдийг Claude (`claude-opus-5-5`) задална. Тохируулаагүй бол локал түлхүүр үгийн задлагч ажиллах бөгөөд viewer дээр "туршилтын горим" гэж тэмдэглэгдэнэ.
- **Өгөгдлийн сан:** `DATABASE_URL` тохируулсан бол Postgres-д холбогдоно. Тохируулаагүй бол PGlite (`.data/pglite`) ашиглана, тусдаа сервер шаардлагагүй. Migration эхний хүсэлтээр автоматаар ажиллана.
- **Schema өөрчлөх:** `lib/db/schema.ts`-г засаад `pnpm db:generate` ажиллуулна.

## GitHub Pages демо

`main` руу push хийх бүрт [.github/workflows/pages.yml](.github/workflows/pages.yml) статик демо хувилбарыг бүтээж GitHub Pages-д нийтэлнэ: https://giiguuuuulen.github.io/astalune/

- Pages зөвхөн статик файл үйлчилдэг тул API, өгөгдлийн сан, `/d/[id]` болон `proxy.ts` демо build-д ордоггүй.
- Зүүдийг browser дотор локал задлагч задалж, `localStorage`-д хадгална. `/[lang]/view#<id>` хуудсаар харна ([lib/staticDemo.ts](lib/staticDemo.ts)).
- Claude болон хуваалцах линк зөвхөн серверт (жишээ нь Vercel) байршуулсан бүрэн хувилбарт ажиллана.
- Локал дээр турших: `rm -rf app/api "app/[lang]/d" proxy.ts` хийсний дараа `NEXT_PUBLIC_STATIC_DEMO=1 pnpm build` ажиллуулна (дараа нь `git checkout .` хийнэ).

## Урсгал

```
/write → POST /api/dreams → dreams (queued) → after(): processDream
                                                ├─ claim (queued→processing, atomic)
                                                ├─ interpretDream → DreamScene JSON (Zod)
                                                └─ dream_scenes + status=ready|failed
/d/[id] ← SSE /api/dreams/[id]/events (status) → GET /api/dreams/[id] → DreamWorld (R3F)
```

## Бүтэц

| Зам | Юу байгаа |
|---|---|
| `proxy.ts` | `/` хаягийг `Accept-Language`-ээс хамаарч `/mn` эсвэл `/en` руу шилжүүлнэ |
| `app/[lang]/` | Хуудсууд (landing, write, `d/[id]`) ба `dictionaries/{mn,en}.json` |
| `app/api/dreams/` | Зүүд үүсгэх, авах, SSE status, retry |
| `lib/scene/` | `DreamScene` schema ба normalize, 32 prop-ын каталог, локал задлагч, test-үүд |
| `lib/ai/interpretDream.ts` | Claude structured output (`messages.parse` + Zod), refusal fallback |
| `lib/pipeline.ts`, `lib/dreams.ts`, `lib/db/` | Pipeline, repository, Drizzle schema ба холболт |
| `lib/owner.ts` | Нэвтрэлт нэмэгдэх хүртэл төхөөрөмжийн cookie-гоор эзэмшигчийг тодорхойлно (private зүүдэнд) |
| `components/three/dream/` | Зүүдний renderer: бүлэг бүр нь станц, 9 biome, 32 prop, цаг агаар, камерын 5 хөдөлгөөн |
| `components/three/` | Landing-ийн hero scene |
| `components/hud/`, `components/site/` | HUD, landing, бичих form, зүүд үзэгч |
