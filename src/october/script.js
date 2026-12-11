// Narration script, scene structure and timeline builder for the
// October 1973 documentary. Pure data + pure functions: the timeline is
// computed after the TTS clips exist (tools/build-timeline.mjs).

export const FPS = 24;
export const WIDTH = 1920;
export const HEIGHT = 1080;

export const SCENES = [
  { id: 'hook',       title: 'الانطلاق',        chapter: 'المشهد الأول' },
  { id: 'context',    title: 'ستّ سنوات',       chapter: 'المشهد الثاني' },
  { id: 'prep',       title: 'خطة بدر',         chapter: 'المشهد الثالث' },
  { id: 'crossing',   title: 'العبور',          chapter: 'المشهد الرابع' },
  { id: 'stalemate',  title: 'الخط الشرقي',     chapter: 'المشهد الخامس' },
  { id: 'counter',    title: 'الثغرة',          chapter: 'المشهد السادس' },
  { id: 'ceasefire',  title: 'وقف إطلاق النار', chapter: 'المشهد السابع' },
  { id: 'aftermath',  title: 'ما بعد الحرب',    chapter: 'المشهد الثامن' },
  { id: 'meaning',    title: 'أكتوبر',          chapter: 'المشهد التاسع' }
];

export const SEGMENTS = [
  { id: 's01', scene: 'hook', text: 'في السادس من أكتوبر عام ألف وتسعمائة وثلاثة وسبعين، الساعة الثانية عصراً، اهتزّت الأرض على ضفتي قناة السويس.' },
  { id: 's02', scene: 'hook', text: 'انطلقت مصر في عملية عبور كتبها جيشها، وغيّرت وجه الخريطة ووجه المنطقة كلها.' },

  { id: 's03', scene: 'context', text: 'بعد حرب حزيران عام ألف وتسعمائة وسبعة وستين، أُغلقت القناة، ووقفت الملاحة، وبُني على الضفة الشرقية تحصينٌ أسموه خط بارليف.' },
  { id: 's04', scene: 'context', text: 'سدٌّ ترابي بارتفاع عشرين متراً، وطول مئة وسبعين كيلومتراً، وحصونٌ تُراقب كل شبر من الماء.' },
  { id: 's05', scene: 'context', text: 'ستّ سنوات من الجمود، وحرب استنزاف لا تنتهي، وقرارٌ مصري: لا مفاوضات إلا من موقع القوة.' },

  { id: 's06', scene: 'prep', text: 'قرر الرئيس أنور السادات: لا عودة إلى المفاوضات إلا بسلاح جديد. وفي عام ألف وتسعمائة واثنين وسبعين تغيّرت موازين التسليح.' },
  { id: 's07', scene: 'prep', text: 'يناير ألف وتسعمائة وثلاثة وسبعين: خطةٌ سرّية اسمها «بدر». ويومها: كيبور للعدو، ورمضان في مصر.' },

  { id: 's08', scene: 'crossing', text: 'الثانية عصراً: مئات المدافع فتحت النار، وحلّت الطائرات فوق القناة، وتحركت القوارب تحت القصف مباشرة.' },
  { id: 's09', scene: 'crossing', text: 'مضخات مياه عالية الضغط — فكرة مهندس مصري اختُبرت أعوام — فتحت أكثر من ثمانين ثغرة في الساتر الرملي.' },
  { id: 's10', scene: 'crossing', text: 'في ثلاث ساعات عبر أكثر من ثلاثين ألف جندي، ونصب المهندسون كبارَهم تحت النار، وانطلقت المدرعات إلى عمق سيناء.' },
  { id: 's11', scene: 'crossing', text: 'في أقل من ست ساعات سقط خط بارليف، ورُفع العلم المصري على حصونه.' },
  { id: 's12', scene: 'crossing', text: 'وفي الجولان، اشتعلت الجبهة الشمالية في الوقت نفسه.' },

  { id: 's13', scene: 'stalemate', text: 'صمد الجيب المكتسَب أمام كل محاولات العدو للانقضاض عليه بين الثامن والحادي عشر من أكتوبر.' },
  { id: 's14', scene: 'stalemate', text: 'وفي الرابع عشر، اشتبكت الدروع في أكبر معركة دبابات منذ الحرب العالمية الثانية. ثمنٌ ثقيل، لكن الخط الشرقي بقي صامداً.' },

  { id: 's15', scene: 'counter', text: 'وفي الخامس عشر، عبر العدو عند «الدفرسوار» شمال البحيرة المرة، ودار قتالٌ ضروس عند «الصحراء الصينية».' },
  { id: 's16', scene: 'counter', text: 'ثم قطعوا طريق الإمداد، وطوّقوا الجيش الثالث شرق القناة، وبلغوا ضواحي مدينة السويس في الثاني والعشرين.' },

  { id: 's17', scene: 'ceasefire', text: 'دعا القرار الأممي إلى وقف إطلاق نار في الثاني والعشرين من أكتوبر، وتوقّفت المعارك فعلياً في الخامس والعشرين.' },

  { id: 's18', scene: 'aftermath', text: 'ومن بعدها بدأت مفاوضات، ثم اتفاقات فصل القوات، ثم عودة سيناء إلى مصر عام ألف وتسعمائة واثنين وثمانين.' },
  { id: 's19', scene: 'aftermath', text: 'وفي الخلفية، أضربت دول الخليج النفط، وارتفعت الأسعار أربع مرات، فانقلب موازين القوى في العالم.' },
  { id: 's20', scene: 'aftermath', text: 'وفي الخامس من يونيو عام ألف وتسعمائة وخمسة وسبعين، أُعيد فتح القناة للملاحة، ثماني سنوات بعد إغلاقها.' },

  { id: 's21', scene: 'meaning', text: 'أكتوبر ألف وتسعمائة وثلاثة وسبعين لم يغيّر الخريطة فقط؛ أعاد إلى مصر شعور بأنها قادرة على صناعة قرارها.' },
  { id: 's22', scene: 'meaning', text: 'أكتوبر… لحظة تغيّرت فيها مصر، ووقف العالم كله ليكتب تاريخها باسمها.' }
];

// Timing padding (seconds)
export const TIMING = {
  intro: 2.6,        // music-only lead before the first words
  leadIn: 1.05,      // transition breath at the start of every later scene
  segGap: 0.34,      // pause between segments inside one scene
  outro: 5.4         // music-only tail after the last words
};

const PUNCT = /^[\s،.,:؛;!?؟…—–\-«»"'()\[\]{}]+|[\s،.,:؛;!?؟…—–\-«»"'()\[\]{}]+$/g;

/** Split a segment into caption tokens (punctuation stripped, order kept). */
export function tokenize(text) {
  return text.split(/\s+/).filter(Boolean).map(raw => raw.replace(PUNCT, '')).filter(Boolean);
}

function weight(token) {
  // Arabic glyph count; diacritics and tatweel do not add width.
  const letters = token.replace(/[\u064B-\u0652\u0640]/g, '');
  return Math.max(1, letters.length);
}

/**
 * Build the master timeline from measured TTS durations.
 * @param durations {segmentId: seconds}
 * @returns timeline { duration, scenes:[{id,start,end,...}], segments:[{id,scene,start,end,words:[{t,start,end}]}], speech:[[a,b]...], events:[...] }
 */
export function buildTimeline(durations) {
  const byScene = new Map(SCENES.map(s => [s.id, []]));
  for (const seg of SEGMENTS) {
    if (!(seg.id in durations)) throw new Error(`missing duration for ${seg.id}`);
    byScene.get(seg.scene).push(seg);
  }

  const scenes = [];
  const segments = [];
  let t = 0;

  SCENES.forEach((scene, index) => {
    const start = t;
    t += index === 0 ? TIMING.intro : TIMING.leadIn;
    const list = byScene.get(scene.id);
    list.forEach((seg, j) => {
      if (j > 0) t += TIMING.segGap;
      const dur = durations[seg.id];
      const segStart = t;
      const words = [];
      const tokens = tokenize(seg.text);
      const weights = tokens.map(weight);
      const total = weights.reduce((a, b) => a + b, 0);
      let acc = 0;
      tokens.forEach((word, i) => {
        const wStart = segStart + (acc / total) * dur;
        acc += weights[i];
        const wEnd = segStart + (acc / total) * dur;
        words.push({ t: word, start: wStart, end: wEnd });
      });
      const entry = { id: seg.id, scene: scene.id, text: seg.text, start: segStart, end: segStart + dur, words };
      segments.push(entry);
      t = segStart + dur;
    });
    scenes.push({ ...scene, start, end: 0, index });
    if (index === SCENES.length - 1) t += TIMING.outro;
  });

  for (let i = 0; i < scenes.length; i++) {
    scenes[i].end = i + 1 < scenes.length ? scenes[i + 1].start : t;
  }

  const speech = segments.map(s => [s.start, s.end]);
  const events = buildEvents(segments, scenes);

  return { duration: t, scenes, segments, speech, events, fps: FPS, width: WIDTH, height: HEIGHT };
}

// --- Cue events consumed by tools/build-audio.mjs -------------------------
// offset is seconds after the segment start.
function ev(segments, segId, offset, type, gain = 1) {
  const seg = segments.find(s => s.id === segId);
  if (!seg) throw new Error(`unknown segment ${segId}`);
  return { t: seg.start + offset, type, gain };
}

function buildEvents(segments, scenes) {
  const sceneOf = id => scenes.find(s => s.id === id);
  const list = [
    // hook
    { t: 0.35, type: 'titleHit', gain: 1 },
    { t: 1.55, type: 'whoosh', gain: .7 },
    ev(segments, 's01', 0.15, 'barrage', .85),
    ev(segments, 's02', 0.0, 'whoosh', .8),
    // context
    ev(segments, 's03', 4.2, 'thud', .8),
    ev(segments, 's03', 7.4, 'stampClose', .7),
    ev(segments, 's04', 0.3, 'tick', .5),
    ev(segments, 's04', 4.6, 'tick', .5),
    ev(segments, 's05', 0.2, 'pulse', .6),
    // prep
    ev(segments, 's06', 0.2, 'whoosh', .6),
    ev(segments, 's06', 8.6, 'cardIn', .7),
    ev(segments, 's07', 0.15, 'cardIn', .8),
    ev(segments, 's07', 5.4, 'clockTick', .8),
    // crossing
    ev(segments, 's08', 0.1, 'barrage', 1),
    ev(segments, 's09', 1.2, 'waterBreach', .9),
    ev(segments, 's10', 0.4, 'waterBreach', .7),
    ev(segments, 's10', 4.6, 'bridgeClank', .9),
    ev(segments, 's11', 0.3, 'flagRise', .9),
    ev(segments, 's12', 0.2, 'flare', .8),
    // stalemate
    ev(segments, 's13', 0.4, 'repel', .8),
    ev(segments, 's13', 5.0, 'repel', .7),
    ev(segments, 's14', 0.6, 'tankCollision', 1),
    ev(segments, 's14', 6.4, 'thud', .7),
    // counter
    ev(segments, 's15', 0.2, 'nightWhoosh', .9),
    ev(segments, 's15', 4.4, 'battleBurst', .9),
    ev(segments, 's16', 0.6, 'boom', .95),
    ev(segments, 's16', 6.0, 'encircle', .9),
    // ceasefire
    ev(segments, 's17', 0.4, 'gong', .9),
    ev(segments, 's17', 7.6, 'stampClose', .8),
    // aftermath
    ev(segments, 's18', 0.4, 'cardIn', .6),
    ev(segments, 's19', 0.3, 'tick', .6),
    ev(segments, 's19', 5.2, 'coinRise', .8),
    ev(segments, 's20', 0.3, 'shipHorn', .9),
    // meaning
    ev(segments, 's21', 0.3, 'rise', .7),
    { t: sceneOf('meaning').end - 2.6, type: 'finalHit', gain: 1 }
  ];
  return list.sort((a, b) => a.t - b.t);
}

export default { SCENES, SEGMENTS, TIMING, tokenize, buildTimeline, FPS, WIDTH, HEIGHT };
