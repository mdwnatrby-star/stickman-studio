# حرب أكتوبر 1973 — من وجهة النظر المصرية
## Documentary motion-graphics video (16:9, 1920×1080, Arabic narration, word-by-word captions)

### Concept
A ~3.5–4 minute Arabic documentary short built entirely from code-driven motion
graphics: interactive-style maps (pan / zoom / callouts / animated fronts),
visual effects (barrage flashes, water-breach bursts, particle grain, light
sweeps), deep Arabic voiceover (voice-00), word-by-word on-screen captions,
and a rhythmic cinematic background score with synchronized SFX.

Free stack only: Natural Earth vectors (public domain) for geography, Web Audio
rendered offline in Node for music/SFX, headless Chromium (bundled, no GPU) for
frames, static ffmpeg for muxing.

---

### Narration script (Modern Standard Arabic, deep documentary register)

Word-by-word captions show each token exactly as spoken. Numbers are spelled
out in Arabic words so caption tokens match speech timing.

| # | Scene | Segment text |
|---|-------|--------------|
| s01 | hook | في السادس من أكتوبر عام ألف وتسعمائة وثلاثة وسبعين، الساعة الثانية عصراً، اهتزّت الأرض على ضفتي قناة السويس. |
| s02 | hook | انطلقت مصر في عملية عبور كتبها جيشها، وغيّرت وجه الخريطة ووجه المنطقة كلها. |
| s03 | context | بعد حرب حزيران عام ألف وتسعمائة وسبعة وستين، أُغلقت القناة، ووقفت الملاحة، وبُني على الضفة الشرقية تحصينٌ أسموه خط بارليف. |
| s04 | context | سدٌّ ترابي بارتفاع عشرين متراً، وطول مئة وسبعين كيلومتراً، وحصونٌ تُراقب كل شبر من الماء. |
| s05 | context | ستّ سنوات من الجمود، وحرب استنزاف لا تنتهي، وقرارٌ مصري: لا مفاوضات إلا من موقع القوة. |
| s06 | prep | قرر الرئيس أنور السادات: لا عودة إلى المفاوضات إلا بسلاح جديد. وفي عام ألف وتسعمائة واثنين وسبعين تغيّرت موازين التسليح. |
| s07 | prep | يناير ألف وتسعمائة وثلاثة وسبعين: خطةٌ سرّية اسمها «بدر». ويومها: كيبور للعدو، ورمضان في مصر. |
| s08 | crossing | الثانية عصراً: مئات المدافع فتحت النار، وحلّت الطائرات فوق القناة، وتحركت القوارب تحت القصف مباشرة. |
| s09 | crossing | مضخات مياه عالية الضغط — فكرة مهندس مصري اختُبرت أعوام — فتحت أكثر من ثمانين ثغرة في الساتر الرملي. |
| s10 | crossing | في ثلاث ساعات عبر أكثر من ثلاثين ألف جندي، ونصب المهندسون كبارَهم تحت النار، وانطلقت المدرعات إلى عمق سيناء. |
| s11 | crossing | في أقل من ست ساعات سقط خط بارليف، ورُفع العلم المصري على حصونه. |
| s12 | crossing | وفي الجولان، اشتعلت الجبهة الشمالية في الوقت نفسه. |
| s13 | stalemate | صمد الجيب المكتسَب أمام كل محاولات العدو للانقضاض عليه بين الثامن والحادي عشر من أكتوبر. |
| s14 | stalemate | وفي الرابع عشر، اشتبكت الدروع في أكبر معركة دبابات منذ الحرب العالمية الثانية. ثمنٌ ثقيل، لكن الخط الشرقي بقي صامداً. |
| s15 | counter | وفي الخامس عشر، عبر العدو عند «الدفرسوار» شمال البحيرة المرة، ودار قتالٌ ضروس عند «الصحراء الصينية». |
| s16 | counter | ثم قطعوا طريق الإمداد، وطوّقوا الجيش الثالث شرق القناة، وبلغوا ضواحي مدينة السويس في الثاني والعشرين. |
| s17 | ceasefire | دعا القرار الأممي إلى وقف إطلاق نار في الثاني والعشرين من أكتوبر، وتوقّفت المعارك فعلياً في الخامس والعشرين. |
| s18 | aftermath | ومن بعدها بدأت مفاوضات، ثم اتفاقات فصل القوات، ثم عودة سيناء إلى مصر عام ألف وتسعمائة واثنين وثمانين. |
| s19 | aftermath | وفي الخلفية، أضربت دول الخليج النفط، وارتفعت الأسعار أربع مرات، فانقلب موازين القوى في العالم. |
| s20 | aftermath | وفي الخامس من يونيو عام ألف وتسعمائة وخمسة وسبعين، أُعيد فتح القناة للملاحة، ثماني سنوات بعد إغلاقها. |
| s21 | meaning | أكتوبر ألف وتسعمائة وثلاثة وسبعين لم يغيّر الخريطة فقط؛ أعاد إلى مصر شعور بأنها قادرة على صناعة قرارها. |
| s22 | meaning | أكتوبر… لحظة تغيّرت فيها مصر، ووقف العالم كله ليكتب تاريخها باسمها. |

---

### Scene / map breakdown

| Scene | Camera | Map content |
|-------|--------|-------------|
| hook | regional → hard zoom to canal | canal draws itself, 14:00 shockwaves, title «حرب أكتوبر 1973» + «من وجهة النظر المصرية» |
| context | Egypt wide → canal line | 1967 front = canal, «الملاحة مغلقة» stamp, Bar-Lev line draws (170 km, 20–22 m, 20 strongpoints), attrition puffs 1969–70, KPI chips |
| prep | west bank staging | Soviet arms arrows arrive, «خطة بدر · يناير 1973» card, calendar flip to 6 أكتوبر, clock to 14:00 |
| crossing | canal close-up → pull back | 2,000-gun barrage flashes, assault boats + wakes, high-pressure water breaches in the sand barrier, bridges, zone expands east, Egyptian flags pop on strongpoints, KPI chips (30,000 / 80+ breaches / <6 h), then pull back: Golan flares in the north |
| stalemate | east bank | defensive line holds, Israeli counterattack arrows repelled 8–11 Oct, 14 Oct tank collision, KPI «أكبر معركة دبابات…» |
| counter | Deversoir / Chinese Farm close | night fall, Israeli crossing at Deversoir (night 15→16), Chinese Farm battles, west-bank corridor sweeps south, Third Army pocket rings in, date ticks 15→22 |
| ceasefire | canal | UN blue lines flash, resolution chips (قرار 338 · 22 أكتوبر), front freezes, stamp «وقف إطلاق نار», date → 25 أكتوبر |
| aftermath | Egypt wide → Suez Canal | peace timeline (جنيف 1973 → فصل القوات 1974/75 → كامب ديفيد 1978 → سيناء 1982), oil shock ×4 with Gulf→Europe arrows, canal reopens 5 June 1975 with convoy |
| meaning | pull back to region | gold light sweep, title reprise, flag-color rule, end card |

### Audio plan
- **Voice**: voice-00 (deep Arabic narration), one clip per segment → exact
  durations → word timings distributed by glyph count inside each clip.
- **Music**: offline-synthesized rhythmic cinematic bed (≈92 BPM, D minor),
  section-per-scene (intro drone → pulse → build → full percussion at crossing
  → tension → ceasefire sustain → aftermath lift → outro resolve), sidechain
  ducked under narration spans.
- **SFX**: artillery barrage rumble, whooshes on camera moves, water-breach
  hiss, bridge clank, tank rumble, collision boom, night ambience, UN stamp
  gong, ship horn, title hits — all synthesized, all triggered from timeline
  events.

### Facts & sources (checked)
- Bar-Lev Line: sand barrier **20–22 m** high, **~170 km** along the east
  bank, ~20 strongpoints, cost ≈ **$500M**; breached with **high-pressure
  water pumps** (idea of engineer Maj. Gen. Bakri Zaki Yusuf, tested 1969–72),
  **80+ breaches** — [maspero.eg](https://maspero.eg/reports-egypt/2023/10/06/723561/),
  [aljazeera.net](https://www.aljazeera.net/encyclopedia/2024/2/3/خط-بارليف-أقوى-خط-دفاع-إسرائيلي-اختراقه).
- **30,000+ soldiers crossed in the first hours** (6 Oct 1973, 14:00 attack,
  2,000+ guns, hundreds of aircraft) — same sources; ~80,000 across by midnight
  ([LOC country study](https://countrystudies.us/egypt/131.htm)).
- Operation Badr planned from **January 1973**; 6 Oct = Yom Kippur + Ramadan —
  Wikipedia, Yom Kippur War.
- **14 Oct 1973**: largest tank battle since WWII (~1,000 vs 700 tanks) —
  Wikipedia / LOC.
- **Night 15→16 Oct**: Israeli crossing at **Deversoir**, north of Great Bitter
  Lake; Battle of the Chinese Farm 15–17 Oct east of the canal; Third Army
  encircled, Israelis reach Suez outskirts **22 Oct** — Wikipedia (Chinese
  Farm / Abirey-Halev), armyupress.army.mil.
- Ceasefire: UNSCR **338 on 22 Oct 1973**; fighting effectively ends **25 Oct**.
- Suez Canal **reopened 5 June 1975**, eight years after closure —
  [Suez Canal Authority](https://www.suezcanal.gov.eg/English/About/SuezCanal/Pages/CanalHistory.aspx).
- Casualties (estimates; Egypt has published no official figure):
  Egypt ≈ 5,000–16,000 killed; Israel ≈ 2,521–2,800 killed; Syria ≈ 3,000–3,500.
  Oil embargo Oct 1973 → prices ×4. Sinai fully returned **April 1982**.

### Pipeline
1. `node tools/prep-map.mjs` — slice/simplify Natural Earth → `assets/map/me.json`
2. `generate_speech` ×22 → `assets/audio/seg-*.mp3`
3. `node tools/build-timeline.mjs` — ffprobe durations → `assets/timeline.json`
4. `node tools/build-audio.mjs` — music + SFX → `out/soundtrack.wav`
5. `node tools/october-stills.mjs` — QA contact sheet
6. `node tools/october-render.mjs` — frames → `out/october-1973.mp4` (+mux)
