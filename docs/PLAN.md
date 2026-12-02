# Astralune — Зүүдээ бичээд 3D-ээр харах вэбсайт: системийн төлөвлөгөө

## Context
Хүмүүс зүүдээ (текст эсвэл дуугаар) оруулахад AI зүүдийг задлан шинжилж, scroll хийж аялах **3D scene** болгон харуулдаг сайт хийнэ. Харагдах байдал nocturnaldream.com-ын хэв маягаас санаа авна: цаасан/sepia өнгө, grain, манантай low-poly 3D орчин, наалт шиг том typography, HUD элементүүд. Гэхдээ Astralune өөрийн дүр төрхтэй байна (хэрээ, усан цамхаг, лого, текстийг нь хуулахгүй).
Repo одоогоор хоосон (commit байхгүй), тиймээс шинээр эхэлнэ.
Шийдсэн зүйлс: AI 3D scene + зураг, TypeScript-ээр бүхэлд нь, Монгол + Англи.

---

## 1. Дизайн систем (хэв маяг ижил, дүр нь өөр)

| Элемент | Nocturnal-ын хэв маяг | Astralune-ийн хувилбар |
|---|---|---|
| Өнгө | Sepia цаас + бараан бэх | `--paper #D9D0B4`, `--ink #34322D`, `--fog #B8AE93`, accent `--moon #E6C65A` (сарны шар) |
| Гол дүр | Хэрээ (том, урд талд) | **Шар шувуу** эсвэл **сарны туулай**, low-poly, flat shading |
| Орчин | Цөл, уул, усан цамхаг | **Монгол тал нутаг**: манантай уул, гэр, овоо, тэмээ, усан толь шиг тал |
| Typography | Хар хайрцагтай condensed гарчиг | `Oswald 700` (Кирилл бичгийг дэмждэг) + бичгийн машины "скотч" наалт; HUD-д `IBM Plex Mono` |
| Texture | Grain/noise | Бүтэн дэлгэцийн grain + paper fiber shader (postprocessing) |
| HUD | `[F] Storage`, `[G] Contact`, X/Y координат, винил, progress | `[F] Зүүдний архив`, `[G] Зүүд бичих`, X/Y = зүүдний координат, винил = ambient дуу асаах/унтраах, progress = зүүдний бүлгүүдээр явсан хэмжээ, `SCROLL TO WAKE UP` / `ГҮЙЛГЭЖ СЭР` |

Hero асуулт: **"ТА СҮҮЛИЙН ЗҮҮДЭЭ САНАЖ БАЙНА УУ?"** / "DO YOU REMEMBER YOUR LAST DREAM?" — энэ асуулт сайтын санаатай шууд холбоотой учраас ашиглаж болно. Гэхдээ бичиглэлийг өөрийнхөөрөө өөрчлөх нь дээр, жишээ нь "ӨЧИГДӨР ШӨНӨ ТА ХААНА БАЙСАН БЭ?"

## 2. Нэмэлт санаанууд (бүтээгдэхүүний feature)
**MVP:**
1. **Зүүд бичих**: текст оруулах талбар + дуугаар оруулах (STT: Монгол, Англи). Өглөө сэрээд нүдээ нухалсаар ярихад хамгийн хялбар.
2. **3D Dream Scene**: AI зүүдийг 3–6 "бүлэг" (beat) болгон хуваана. Бүлэг бүр өөрийн орчин, объект, өнгө, камерын хөдөлгөөн, наалт тексттэй. Scroll хийхэд бүлгээс бүлэг рүү шилжинэ.
3. **Хуваалцах линк + OG зураг**: `astralune.mn/d/abc123`. Нууцлалын 3 түвшин: Private / Unlisted / Public. Нэрээ нууцлах сонголттой.

**Дараагийн шат:**
4. **Dream Atlas**: бүх public зүүд шөнийн тэнгэрт од эсвэл тал дээрх арал шиг харагдана. Ижил бэлгэдэлтэй зүүдүүд (ус, нисэх, шүд унах...) хоорондоо одны зураасаар холбогдоно (pgvector similarity).
5. **"Би ч бас ийм зүүд зүүдэлсэн"** reaction, ижил зүүд зүүдэлсэн хүмүүсийн тоо.
6. **Бэлгэдлийн тайлбар**: Монгол уламжлалт зүүдний тайлал + сэтгэл зүйн тайлбар, "entertainment" гэсэн тэмдэглэгээтэй.
7. **Зүүдний тэмдэглэл ба статистик**: давтагддаг бэлгэдэл, сэтгэл хөдлөлийн график, lucid зүүдийг тэмдэглэх.
8. **Ambient дуу**: зүүдний сэтгэл хөдлөлөөс хамаарсан generative soundscape (Tone.js).
9. **Inventory (`[F]` storage)**: зүүд бүрээс нэг "дурсгалын эд зүйл" (жишээ нь түлхүүр, өд) цуглуулна. Хэрэглэгчийг дахин эргэж ирүүлэх gamification болно.

## 3. Tech stack (TypeScript)

**Frontend**
- **Next.js 15 (App Router) + React 19 + TypeScript**
- **React Three Fiber + drei + @react-three/postprocessing**: 3D, grain, fog, toon shading
- **GSAP ScrollTrigger + Lenis**: зөөлөн scroll ба камерын замыг scroll-той холбоно
- **Tailwind CSS v4** (CSS variable-уудад дизайн token-ууд), **Zustand** (scene, HUD state)
- **next-intl**: mn/en орчуулга
- **Tone.js / Howler**: ambient дуу
- 3D asset: Blender → glTF (Draco + KTX2), `gltfjsx`

**Backend** (Next.js дотор, нэг repo)
- **Route Handlers + Server Actions**, input-ийг **Zod**-оор шалгана
- **PostgreSQL (Neon) + Drizzle ORM + pgvector**
- **Better Auth** (Google + email magic link)
- **Inngest**: AI pipeline-ийг background job-оор олон алхамтай, retry-тай ажиллуулна
- **Cloudflare R2**: үүсгэсэн зураг, skybox, OG зураг хадгална
- **Upstash Redis**: rate limit, cache
- Явцыг frontend рүү **SSE** (Server-Sent Events)-ээр дамжуулна ("зүүд тань бүрэлдэж байна...")

**AI**
- **Claude (`claude-opus-5-5`, `CLAUDE_MODEL`-оор солих боломжтой)**: зүүдийг задлах, tool use / JSON schema ашиглан бүтэцтэй `DreamScene` гаргуулах. Монгол хэлний ойлголт сайн.
- **Image model** (FLUX, fal.ai эсвэл Replicate-ээр): бүлэг бүрийн skybox / backdrop texture, house style-ийн prompt-оор sepia, grain өнгө төрхтэй болгоно
- **Speech-to-text** (Whisper төрлийн, Монгол хэл дэмждэг): дуугаар оруулахад
- **Embeddings**: Atlas ба ижил зүүд олоход
- **Moderation**: оруулсан текст болон үүсгэсэн зургийг шалгана

**Hosting**: Vercel + Neon + R2 + Upstash + Inngest Cloud. Эхний үед зардал бага.

## 4. Системийн архитектур

```
[Browser]
  ├─ Landing (R3F hero scene + HUD)
  ├─ /write  ── text / voice ──► POST /api/dreams ──► DB (status=queued)
  │                                    └─► Inngest event "dream.created"
  ├─ /d/[id] ◄── SSE /api/dreams/[id]/events (progress)
  └─ /atlas

[Inngest pipeline: dream.created]
  1. moderate(text)
  2. (voice бол) transcribe(audio) → text
  3. parse → Claude → DreamScene JSON (Zod-оор шалгана, алдаа гарвал retry)
  4. resolve assets → asset library-аас таарах GLB-уудыг сонгоно, байхгүй бол ойролцоо fallback
  5. generate images → beat бүрд skybox/backdrop (зэрэгцээ) → R2
  6. embed(text + symbols) → pgvector
  7. render OG image (@vercel/og)
  8. status=ready → SSE push
```

**DreamScene JSON (Claude-ийн гаралт):**
```ts
{
  title: string, language: "mn"|"en",
  mood: { primary: "fear"|"joy"|"longing"|..., intensity: 0-1 },
  palette: { tint: "#hex", fogDensity: number },
  symbols: string[],               // "water", "flying", "teeth" ...
  beats: Array<{
    caption: string,               // наалт текст
    biome: "steppe"|"sea"|"desert"|"city"|"forest"|"void"|"sky",
    timeOfDay: "dawn"|"day"|"dusk"|"night",
    weather: "clear"|"fog"|"rain"|"snow"|"storm",
    objects: Array<{ asset: string, count?: number, placement: "near"|"far"|"floating"|"ground", scale?: number }>,
    camera: "dolly-in"|"orbit"|"fly-over"|"fall"|"rise",
    imagePrompt: string            // skybox/backdrop үүсгэх prompt
  }>
}
```

**Scene Composer (frontend)**: `DreamScene` JSON → R3F компонентууд. Biome бүр бэлэн preset (terrain, fog, гэрэл)-тэй. Объектуудыг instancing-оор байрлуулна. Камерын замыг beat бүрийн keyframe-ээс Catmull-Rom spline болгоод GSAP ScrollTrigger-ээр scroll-той холбоно. Ингэснээр нэг renderer хязгааргүй олон зүүдийг дүрсэлж чадна.

**Asset library**: эхэндээ ~40–60 low-poly, flat-shaded GLB (хүн, амьтан, гэр, хаалга, шат, машин, мод, загас, шүд, түлхүүр...). `assets.json` дотор tag болон synonym-уудтай байна. Claude-д энэ жагсаалтыг өгч зөвхөн тэндээс сонгуулна.

## 5. Data model (Drizzle)
- `users`: id, name, locale, created_at
- `dreams`: id, user_id (null байж болно = зочин), raw_text, audio_url, language, visibility, status (queued/processing/ready/failed), dreamed_at, created_at
- `dream_scenes`: dream_id, version, scene_json (jsonb), model, created_at
- `dream_assets`: dream_id, beat_index, kind (skybox/backdrop/og), url
- `symbols` + `dream_symbols` (many-to-many)
- `dream_embeddings`: dream_id, vector(1024)
- `reactions`: dream_id, user_id, type ("me_too", "beautiful", ...)
- `inventory_items`: user_id, dream_id, item_key

## 6. Folder бүтэц
```
astralune/
  app/[locale]/(site)/page.tsx          # landing hero
  app/[locale]/write/page.tsx
  app/[locale]/d/[id]/page.tsx          # dream viewer
  app/[locale]/atlas/page.tsx
  app/api/dreams/route.ts, [id]/events/route.ts
  app/api/inngest/route.ts
  components/three/                     # Scene, Biomes, Composer, CameraRig, Grain
  components/hud/                       # HudKey, Coordinates, Vinyl, Progress, StickerTitle
  lib/ai/                               # parseDream.ts (Claude), images.ts, stt.ts, moderation.ts
  lib/scene/schema.ts                   # Zod DreamScene (frontend/backend хоёулаа ашиглана)
  lib/db/schema.ts, lib/db/index.ts
  inngest/functions/processDream.ts
  public/models/*.glb, assets.json
  messages/mn.json, en.json
```

## 7. Хэрэгжүүлэх үе шатууд
1. **Phase 0, дизайн систем ба landing (1–2 долоо хоног)**: token-ууд, фонт, grain shader, HUD компонентууд, StickerTitle, R3F hero (тал нутаг + манан + гол дүр), Lenis + GSAP scroll, mn/en.
2. **Phase 1, MVP pipeline (2–3 долоо хоног)**: `/write` → API → Inngest → Claude parse → Composer-оор 3D зүүдийг харуулна. Зураг үүсгэлгүй, зөвхөн biome preset ашиглана. Зочин хэрэглэгч, unlisted линк.
3. **Phase 2 (2 долоо хоног)**: auth, `[F]` архив, AI skybox/backdrop, OG зураг, нууцлал, rate limit, moderation.
4. **Phase 3**: дуугаар оруулах, ambient дуу, Dream Atlas + embeddings, reactions, inventory.
5. **Phase 4, polish**: гар утсанд зориулсан fallback (DPR, асетийн тоо), `prefers-reduced-motion`, KTX2/Draco шахалт, Lighthouse, accessibility (HUD-ийг гарнаас удирдах, текст хувилбар).

## 8. Эрсдэл ба шийдэл
- **AI зардал**: нэг зүүдэд ~1 LLM дуудлага + 3–6 зураг. Хэрэглэгч бүрт өдрийн limit тавина, зургийг cache-лэнэ, зочинд зураггүй горим өгнө.
- **3D гүйцэтгэл**: instancing, хуваалцсан материал, нэг postprocessing pass, гар утсанд хөнгөн preset.
- **Нууцлал**: зүүд бол хувийн мэдээлэл. Default нь Private байна. Public болгохын өмнө анхааруулна. Устгах эрхтэй (cascade). Atlas-д зөвхөн public зүүд харагдана.
- **Хуулбарлах эрсдэл**: Nocturnal Dream-ийн асет, лого, текстийг ашиглахгүй. Зөвхөн хэв маягийн ерөнхий зарчмаас санаа авна.

## 9. Шалгах арга (Verification)
- `pnpm dev` → landing дээр grain, fog, HUD, scroll-оор камер хөдөлж байгааг шалгана. mn/en солиход бичиглэл зөв гарах ёстой.
- `/write` дээр жишээ зүүд оруулна (Монгол: "Би тэнгэрт нисээд далай дээгүүр явж байтал шүд минь унав"). SSE progress → `/d/[id]` дээр 3–6 бүлэг scroll-оор харагдана.
- `lib/scene/schema.ts`-д Vitest unit test: Claude-ийн гаралтын жишээнүүд Zod шалгалтыг давна. Буруу asset нэр fallback руу орно.
- Inngest Dev Server дээр pipeline-ийн алхам бүрийн retry ба алдааг ажиглана.
- Playwright: write → ready → share link нээгдэх e2e. Гар утасны viewport дээр FPS ≥ 30.

---

## 10. Явц (2026-12-02)

**Phase 0 дууссан:** дизайн систем, landing hero, HUD, бичих хуудас, mn/en.

**Phase 1 дууссан:** бичих → API → pipeline → `DreamScene` → `/d/[id]` 3D viewer (SSE status, retry, private/unlisted/public).

Төлөвлөгөөнөөс өөрчлөгдсөн зүйлс:
- Pipeline-ийг Inngest биш `after()`-оор process дотор ажиллуулж байна. Алхам бүр энгийн функц тул Inngest рүү шилжүүлэхэд хялбар. Production-д Inngest-д шилжүүлэх нь зүйтэй (retry, timeout).
- Локал хөгжүүлэлтэд PGlite (embedded Postgres) ашиглана. `DATABASE_URL` тохируулбал Neon/Postgres-д холбогдоно.
- Нэвтрэлт нэмэгдэх хүртэл төхөөрөмжийн httpOnly cookie-ийн hash-аар эзэмшигчийг тодорхойлно. Private зүүдийг зөвхөн бичсэн төхөөрөмж харна.
- Prop-ууд GLB биш, код дээр primitive-ээр бүтээгдсэн (32 ширхэг). Түлхүүр нь ижил тул Blender GLB-ээр нэг нэгээр нь сольж болно.
- Rate limit нь process-ийн санах ойд хадгалагдана (10 зүүд/өдөр). Phase 2-т Upstash болно.
- Claude-ийн замыг жинхэнэ API key-ээр хараахан туршаагүй. Локал задлагч болон алдааны замыг туршсан.
