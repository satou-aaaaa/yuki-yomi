// 雪よみの問題を作る（ブラウザと node の両方で使う）。
// 中身は、気象庁「予報用語」の「雪に関する用語」（降水に関する用語のページ）に書いてあることだけ（2026-12-23・12-25 に読んだ。要点は共有フォルダ games/yuki-research.md）。
// 数の基準は、強い雪＝降雪量がおよそ3cm/h以上・弱い雪＝およそ1cm/hに達しない・小雪＝数時間降り続いても降水量として1mmに達しない・あられ＝直径5mm未満・ひょう＝直径5mm以上。
// 地域ごとに違う警報の基準の数字は出さない。雪の降り方を「天気予報の言い方」として知る練習で、その日の雪の判断には使わない。
// 1問は、ようす（数字・はたらき）から用語（17）を選ぶか、用語の決まりの問いに答える。降る量・ふつう・むずかしいの用語の問題は、正解したら2段目「どの仲間？」（6つ）も選ぶ。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる（選ぶ範囲が変わるため）。公開したあとは変えず、変えるときは qa/run.mjs の PINS を作り直して PR に理由を書く。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    jma: ["気象庁「予報用語」降水に関する用語（雪・ふぶき・あられ・ひょうなど）", "https://www.jma.go.jp/jma/kishou/know/yougo_hp/kousui.html"],
  };

  // 1段目の答えになる用語（番号で持つ）
  const TERMS = ["強い雪", "弱い雪", "小雪", "大雪", "豪雪", "ふぶき", "猛ふぶき", "地ふぶき", "暴風雪", "ホワイトアウト", "みぞれ", "あられ", "ひょう", "乾いた雪", "湿り雪", "降雪の深さ", "積雪の深さ"];
  const T = Object.fromEntries(TERMS.map((t, i) => [t, i]));

  // 2段目「どの仲間？」の6つ。名前と sub に1段目の答えの言葉を書かない。仲間は用語ごとに1つ
  const GROUPS = {
    g0: { name: "量ではかる降り方", sub: "例：1時間の量・数時間の量" },
    g1: { name: "ひどい被害のめやす", sub: "例：注意報・著しい災害" },
    g2: { name: "風と雪のあわさり", sub: "例：風速・視界・吹き上げ" },
    g3: { name: "空から落ちる粒", sub: "例：雨とまじる・氷の大きさ" },
    g4: { name: "水分のちがい", sub: "例：含水率・着くか舞うか" },
    g5: { name: "積もりぐあいの言い方", sub: "例：cm・期間" },
  };
  const GK = Object.keys(GROUPS);
  const GOF = [0, 0, 0, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 4, 4, 5, 5]; // 用語の番号 → 仲間の番号
  const GWHY = [
    "降る量の基準で分ける言い方です。1時間のcmや、数時間の降水量で決まります。",
    "注意報の基準や、起きた災害の大きさで分ける言い方です。",
    "風と雪が合わさる現象の言い方です。風の強さ・視界・吹き上げで分けます。",
    "空から落ちてくる粒の言い方です。雨とまじるか、氷の大きさで分けます。",
    "雪がふくむ水分（含水率）のちがいの言い方です。",
    "積もった雪の深さ（cm）の言い方です。期間をかぎるかどうかで分けます。",
  ];
  const GSRC = Object.fromEntries(GK.map((g) => [g, ["jma"]]));

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  // part:wrongByRank:begin（shared-workflows の template/parts/data/wrongByRank.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function wrongByRank(R, ans, pool, n) { const u = [...new Set(pool)].filter((v) => v !== ans), lo = u.filter((v) => v < ans), hi = u.filter((v) => v > ans); if (lo.length + hi.length < n) return pickN(R, u, n); const a = Math.max(0, n - hi.length), b = Math.min(n, lo.length), r = a + Math.floor(R() * (b - a + 1)); return [...pickN(R, lo, r), ...pickN(R, hi, n - r)]; }
  // part:wrongByRank:end
  // 数の選び肢は「正解より小さい選び肢の数」をどれも同じ割合にする（正解がいつも大きさの真ん中、をなくす。2026-12-25 の公開から）
  const numOf = (o) => { const ms = String(o).replace(/(\d),(?=\d{3})/g, "$1").match(/-?\d+(?:\.\d+)?万?/g); return ms && ms.length === 1 ? parseFloat(ms[0]) * (ms[0].endsWith("万") ? 1e4 : 1) : NaN; };
  function wrongOf(R, ans, ws, n) {
    const u = [...new Set(ws)].filter((x) => x !== ans), byNum = new Map(u.map((x) => [numOf(x), x]));
    if (typeof ans !== "string" || !Number.isFinite(numOf(ans)) || byNum.has(NaN) || byNum.size !== u.length || byNum.size < n || byNum.has(numOf(ans))) return pickN(R, ws, n);
    return wrongByRank(R, numOf(ans), [...byNum.keys()], n).map((v) => byNum.get(v));
  }
  const MEDIA = { ryo: "降る量", tsubu: "降ってくる粒", sei: "雪の水分", kaze: "風と雪", fukai: "積もった深さ", dai: "ひどい雪", ji: "吹き上げ・視界", fact: "雪の決まり" };

  // 用語の選び肢：やさしいは3つ、ふつう・むずかしいは4つ。むずかしいはまぎらわしい相手 p を必ず入れる。pool：選び肢の候補（番号）
  // ふぶき・猛ふぶき・暴風雪は定義が重なるので、選び肢には合わせて1つまで（答えを含めて）
  const TRIO = [5, 6, 8];
  function distract(R, a, lv, p, pool) {
    const out = [], set = [a], n = lv === 0 ? 2 : 3, ok = (i) => !TRIO.includes(i) || !set.some((x) => TRIO.includes(x));
    if (lv === 2 && p != null && ok(p)) { out.push(p); set.push(p); }
    for (const i of shuffle(R, pool.filter((x) => x !== a && !out.includes(x)))) { if (out.length >= n) break; if (ok(i)) { out.push(i); set.push(i); } }
    return out;
  }
  // 用語を選ぶ問題。pick(R)：{ a：答えの番号, q：問い, p：まぎらわしい相手, pool：選び肢の候補, v：印 }
  function nameQ(col, pick) {
    return (R, lv) => {
      const x = pick(R), ds = distract(R, x.a, lv, x.p, x.pool);
      return { type: "act", media: MEDIA[col], q: x.q, opts: shuffle(R, [x.a, ...ds]).map((i) => TERMS[i]), ans: TERMS[x.a], rev: false, v: `${x.v}:${ds.join(".")}` };
    };
  }
  // 決まりの問題。ans：答え、ws：まちがいの選び肢の候補（やさしいは2つ、ほかは3つ使う）、sit：問いの言い方
  function fact(sit, ans, ws) {
    return (R, lv) => {
      const si = ri(R, 0, sit.length - 1), ds = wrongOf(R, ans, ws, lv === 0 ? 2 : 3);
      return { type: "fact", media: MEDIA.fact, q: sit[si], opts: shuffle(R, [ans, ...ds]), ans, rev: false, v: `${si}:${ds.map((d) => ws.indexOf(d)).join(".")}` };
    };
  }
  // 答えを問いごとに決める決まりの問題。pick(R)：{ q, ans, ws, v }
  function factQ(pick) {
    return (R, lv) => {
      const x = pick(R), ds = wrongOf(R, x.ans, x.ws, lv === 0 ? 2 : 3);
      return { type: "fact", media: MEDIA.fact, q: x.q, opts: shuffle(R, [x.ans, ...ds]), ans: x.ans, rev: false, v: `${x.v}:${ds.map((d) => x.ws.indexOf(d)).join(".")}` };
    };
  }
  // A：用語を答える問題（lv1・2の用語の問題は2段目あり。grp は make で付く）。F：決まりの問題
  const A = (id, lv, col, name, look, key, why, make) => ({ id, lv, a: 0, ans: null, grp: lv > 0 || id === "ryo", col, name, look, key, why, src: ["jma"], make });
  const F = (id, lv, name, look, key, why, make) => ({ id, lv, a: -1, ans: null, grp: false, col: "fact", name, look, key, why, src: ["jma"], make });
  const NL = "気象庁の予報用語では、";
  const ALL = TERMS.map((_, i) => i);
  const WIND = [5, 6, 7, 8, 9];

  const KINDS = [
    // ---- やさしい ----
    A("ryo", 0, "ryo", "降る量（強い雪・弱い雪・小雪）", "1時間のcmか、数時間の降水量で分けます。", "強い雪は1時間におよそ3cm以上、弱い雪は1cmに達しません。",
      NL + "強い雪は降雪量がおよそ3cm/h以上、弱い雪はおよそ1cm/hに達しない雪、小雪は数時間降り続いても降水量として1mmに達しない雪です。",
      nameQ("ryo", (R) => {
        const a = ri(R, 0, 2), s = ri(R, 0, 2), n = ri(R, 4, 12), c = ri(R, 2, 8), h = ri(R, 3, 8), pool = [0, 1, 2];
        const q = a === 0 ? [`降雪量が1時間に${n}cmの雪は？`, `1時間に${n}cmのいきおいで降る雪は？`, `降雪量がおよそ${n}cm/hの雪は？`][s]
          : a === 1 ? [`降雪量が1時間に0.${c}cmの雪は？`, `1時間に0.${c}cmしか降らない雪は？`, `降雪量がおよそ0.${c}cm/hの雪は？`][s]
            : [`${h}時間降り続いても、降水量が0.${c}mmの雪は？`, `${h}時間降っても降水量が0.${c}mmにしかならない雪は？`, `降水量として、${h}時間で0.${c}mm（1mmに達しない）の雪は？`][s];
        return { a, p: a === 0 ? 1 : 0, pool, q, v: `${a}.${s}.${n}.${c}.${h}` };
      })),
    A("tsubu", 0, "tsubu", "降ってくる粒", "雨とまじるか、氷の粒の大きさで分けます。", "あられは直径5mm未満、ひょうは5mm以上の氷です。",
      NL + "みぞれは雨と雪が混在して降る降水、あられは直径5mm未満の氷の粒、ひょうは積乱雲から降る直径5mm以上の氷塊です。",
      nameQ("tsubu", (R) => {
        const a = [10, 11, 12][ri(R, 0, 2)], s = ri(R, 0, 2), m = ri(R, 1, 4), b = ri(R, 5, 30), pool = [10, 11, 12];
        const q = a === 10 ? ["雨と雪がまじって降る降水は？", "雨と雪が混在して降るものは？", "雨まじりに雪が降る降水は？"][s]
          : a === 11 ? [`雲から落ちる氷の粒で、直径が${m}mmのものは？`, `直径${m}mmの氷の粒が雲から落ちてきた。これは？`, `氷の粒のうち、直径が5mm未満（${m}mm）のものは？`][s]
            : [`積乱雲から降る、直径${b}mmの氷のかたまりは？`, `直径${b}mmの氷塊が積乱雲から降ってきた。これは？`, `氷の粒のうち、直径が5mm以上（${b}mm）のものは？`][s];
        return { a, p: a === 11 ? 12 : 11, pool, q, v: `${a}.${s}.${m}.${b}` };
      })),
    A("sei", 0, "sei", "雪の水分（乾いた雪・湿り雪）", "含水率（水分のふくみぐあい）の大小です。", "含水率が小さいのが乾いた雪、大きいのが湿り雪です。",
      NL + "乾いた雪は含水率の小さい雪、湿り雪は含水率の大きい雪です。",
      nameQ("sei", (R) => {
        const a = 13 + ri(R, 0, 1), s = ri(R, 0, 2), pool = [13, 14, 10, 1, 2];
        const q = a === 13 ? ["含水率の小さい雪は？", "含水率が小さい雪を、なんという？", "雪のうち、含水率が小さいものは？"][s] : ["含水率の大きい雪は？", "含水率が大きい雪を、なんという？", "雪のうち、含水率が大きいものは？"][s];
        return { a, p: a === 13 ? 14 : 13, pool, q, v: `${a}.${s}` };
      })),
    // ---- ふつう ----
    A("kaze", 1, "kaze", "風といっしょの雪（ふぶき・暴風雪）", "風の強さで分けます。", "やや強い風以上で雪をともなえば、ふぶきです。",
      NL + "ふぶきは「やや強い風」程度以上の風が雪を伴って吹く状態、猛ふぶきは強い風以上の風を伴うふぶき、暴風雪は暴風に雪を伴うものです。",
      nameQ("kaze", (R) => {
        const a = [5, 6, 8][ri(R, 0, 2)], s = ri(R, 0, 2);
        // ふぶきの中に猛ふぶき・暴風雪がふくまれるので、この3つは選び肢に合わせて1つまで（distract が守る）
        const pool = a === 5 ? [5, 7, 9, 10, 2] : a === 6 ? [5, 6, 7, 9, 10] : [8, 7, 9, 3, 4];
        const q = a === 5 ? ["「やや強い風」程度以上の風が、雪をともなって吹く状態は？", "やや強い風以上の風が雪をともなって吹くのは？", "雪をともなって、やや強い風程度以上の風が吹く状態は？"][s]
          : a === 6 ? ["ふぶきのうち、強い風以上の風をともなうものは？", "強い風以上の風をともなう、ふぶきの強いものは？", "風が「強い風」以上のふぶきは？"][s]
            : ["暴風に雪をともなうものは？", "雪をともなう暴風は？", "暴風に雪がともなうのは？"][s];
        return { a, p: a === 5 ? 7 : a === 6 ? 5 : 7, pool, q, v: `${a}.${s}` };
      })),
    A("fukai", 1, "fukai", "積もった雪の深さ", "期間をかぎるかどうかで言い分けます。", "一定の期間内に積もった深さが降雪の深さです。",
      NL + "降雪の深さは一定の期間内に積もった雪の深さ、積雪の深さは積もった雪の深さ（どちらもcm単位）です。",
      nameQ("fukai", (R) => {
        const a = 15 + ri(R, 0, 1), s = ri(R, 0, 2), h = [3, 6, 12, 24][ri(R, 0, 3)], c = ri(R, 5, 60), pool = [15, 16, 3, 0, 1, 2];
        const q = a === 15 ? [`一定の期間内に積もった雪の深さは？`, `この${h}時間に積もった雪の深さ（cm）は？`, `ある期間のあいだに${c}cm積もった。この深さは？`][s]
          : [`期間をかぎらず、積もった雪の深さ（cm）は？`, `積もっている雪の深さが${c}cm。この深さは？`, `「一定の期間内」とかぎらず、積もった雪の深さは？`][s];
        return { a, p: a === 15 ? 16 : 15, pool, q, v: `${a}.${s}.${h}.${c}` };
      })),
    F("gokai", 1, "あられとひょうの分かれ目", "氷の大きさ（直径）で分けます。", "あられは5mm未満、ひょうは5mm以上です。",
      NL + "あられは直径5mm未満の氷の粒、ひょうは直径5mm以上の氷塊としています。",
      fact(["あられは、直径が何mm未満の氷の粒？", "ひょうは、直径が何mm以上の氷のかたまり？", "あられとひょうは、直径が何mmで分ける？"], "5mm", ["1mm", "2mm", "3mm", "10mm", "15mm", "30mm"])),
    F("tsuyo", 1, "強い雪・弱い雪の目安", "1時間に降る量（cm）で分けます。", "強い雪はおよそ3cm/h以上、弱い雪はおよそ1cm/hに達しません。",
      NL + "強い雪は降雪量がおよそ3cm/h以上の雪、弱い雪は降雪量がおよそ1cm/hに達しない雪としています。",
      factQ((R) => { const s = ri(R, 0, 3);
        return s < 2 ? { q: ["強い雪は、降雪量が1時間におよそ何cm以上の雪？", "1時間の降雪量がおよそ何cm以上だと強い雪？"][s], ans: "3cm", ws: ["0.5cm", "1cm", "2cm", "5cm", "10cm"], v: `a${s}` }
          : { q: ["弱い雪は、降雪量が1時間におよそ何cmに達しない雪？", "1時間の降雪量がおよそ何cmに達しないと弱い雪？"][s - 2], ans: "1cm", ws: ["0.5cm", "2cm", "3cm", "5cm", "10cm"], v: `b${s}` }; })),
    // ---- むずかしい ----
    A("dai", 2, "dai", "大雪と豪雪", "注意報の基準か、起きた災害で分けます。", "注意報の基準以上が大雪、著しい災害が出た大雪が豪雪です。",
      NL + "大雪は大雪注意報基準以上の雪、豪雪は著しい災害が発生した顕著な大雪現象としています。",
      nameQ("dai", (R) => {
        const a = 3 + ri(R, 0, 1), s = ri(R, 0, 2), pool = [3, 4, 0, 1, 5, 8];
        const q = a === 3 ? ["雪の注意報の基準以上の雪は？", "注意報の基準に達した、ひどい雪は？", "雪についての注意報の基準以上になった雪は？"][s]
          : ["著しい災害が発生した、顕著な雪の現象は？", "著しい災害を出した、顕著な雪の現象は？", "著しい災害が起きた雪の現象は？"][s];
        return { a, p: a === 3 ? 4 : 3, pool, q, v: `${a}.${s}` };
      })),
    A("ji", 2, "ji", "吹き上げと視界（地ふぶき・ホワイトアウト）", "積もった雪の吹き上げか、視界の白さかを見ます。", "吹き上げは地ふぶき、視界が白一色なのがホワイトアウトです。",
      NL + "地ふぶきは積もった雪が風のために空中に吹き上げられる現象、ホワイトアウトは視界が白一色になる現象としています。",
      nameQ("ji", (R) => {
        const a = ri(R, 0, 1) ? 7 : 9, s = ri(R, 0, 2), pool = [5, 6, 7, 8, 9, 13, 14, 10, 2];
        const q = a === 7 ? ["積もった雪が風のために空中に吹き上げられる現象は？", "風で、積もった雪が空中に吹き上げられる現象は？", "積もった雪が風に吹き上げられて空中を舞う現象は？"][s]
          : ["視界が白一色になる現象は？", "吹雪や降雪のとき、視程より近くに雪以外で見分けられる物がない状況は？", "視界が白一色で、雪以外に見分けられる物がない状況は？"][s];
        return { a, p: a === 7 ? 5 : 8, pool, q, v: `${a}.${s}` };
      })),
    A("sei2", 2, "sei", "雪の水分と被害", "含水率のちがいで、起きやすいことが変わります。", "乾いた雪は舞い上がりやすく、湿り雪は着雪が起きやすいです。",
      NL + "乾いた雪は風で舞い上がりやすく地ふぶきによる視程障害を起こしやすい雪、湿り雪は大きな雪片となりやすく着雪の被害を起こしやすい雪としています。",
      nameQ("sei", (R) => {
        const a = 13 + ri(R, 0, 1), s = ri(R, 0, 2), pool = [13, 14, 7, 10, 11, 12];
        const q = a === 13 ? ["風で舞い上がりやすい雪は？", "地ふぶきによる視程障害を起こしやすい雪は？", "含水率が小さく、風で舞い上がりやすい雪は？"][s]
          : ["着雪の被害を起こしやすい雪は？", "大きな雪片になりやすい雪は？", "含水率が大きく、大きな雪片になりやすい雪は？"][s];
        return { a, p: a === 13 ? 14 : 13, pool, q, v: `${a}.${s}` };
      })),
    A("tsubu2", 2, "tsubu", "あられとひょう（大きさ）", "直径が5mmより小さいか、大きいかです。", "5mm未満があられ、5mm以上がひょうです。",
      NL + "あられは直径5mm未満の氷の粒、ひょうは積乱雲から降る直径5mm以上の氷塊としています。",
      nameQ("tsubu", (R) => {
        const a = ri(R, 0, 1) ? 11 : 12, s = ri(R, 0, 2), m = ri(R, 1, 4), b = ri(R, 5, 40), pool = [10, 11, 12, 2, 1, 13];
        const q = a === 11 ? [`直径${m}mmの氷の粒は？`, `雲から落ちる氷の粒で、${m}mmのものは？`, `氷の粒を直径で分けると、${m}mmのものは？`][s]
          : [`積乱雲から降る、直径${b}mmの氷は？`, `直径${b}mmの氷が降ってきた。これは？`, `氷を直径で分けると、${b}mmのものは？`][s];
        return { a, p: a === 11 ? 12 : 11, pool, q, v: `${a}.${s}.${m}.${b}` };
      })),
    F("chaku", 2, "着雪と、雪の水分の被害", "湿った雪が物につきます。", "湿り雪は着雪の被害、乾いた雪は視程障害です。",
      NL + "着雪は湿った雪が電線や樹木などに付着する現象です。乾いた雪は地ふぶきによる視程障害、湿り雪は着雪の被害を起こしやすい雪です。",
      factQ((R) => { const s = ri(R, 0, 3);
        return s < 2 ? { q: ["着雪とは、どんな現象？", "電線や樹木に起きる「着雪」とは？"][s], ans: "湿った雪が電線や樹木などに付着する現象", ws: ["積もった雪が風で吹き上げられる現象", "雨と雪が混在して降る現象", "強い風が雪をともなって吹く現象", "積乱雲から氷の塊が降る現象"], v: `a${s}` }
          : s === 2 ? { q: "湿り雪が起こしやすい被害は？", ans: "着雪の被害", ws: ["地ふぶきによる視程障害", "ホワイトアウト", "氷のかたまりの落下", "大雨による浸水"], v: "b" }
            : { q: "乾いた雪が起こしやすい被害は？", ans: "地ふぶきによる視程障害", ws: ["着雪の被害", "電線への付着", "氷のかたまりの落下", "大雨による浸水"], v: "c" }; })),
    F("shou", 2, "小雪の目安", "数時間降り続いた降水量で分けます。", "小雪は、数時間降り続いても降水量が1mmに達しません。",
      NL + "小雪は、数時間降り続いても、降水量として1mmに達しない雪としています。",
      fact(["小雪は、数時間降り続いても降水量として何mmに達しない雪？", "数時間降り続いても、降水量が何mmに達しないと小雪？", "小雪の目安は、降水量が何mmに達しないこと？"], "1mm", ["0.1mm", "0.5mm", "3mm", "5mm", "10mm", "30mm"])),
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "ji|2026-12-25:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = Object.prototype.hasOwnProperty.call(BY, kind) ? BY[kind] : null;
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)), k.lv), grp = k.grp ? GK[GOF[TERMS.indexOf(p.ans)]] : null;
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, ...p, grp, gwhy: grp ? GWHY[GK.indexOf(grp)] : "", src: [...new Set([...k.src, ...(grp ? GSRC[grp] : [])])].map((s) => SRC[s]) };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  // part:hardPick:begin（shared-workflows の template/parts/data/hardPick.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function hardPick(date, pool, extra, n) { const ord = (a) => a.slice().sort((x, y) => seedOf("hard-order:" + x) - seedOf("hard-order:" + y)), p = ord(pool), e = ord(extra || []); while (p.length < 2 * n && e.length) p.push(e.shift()); const s = (Math.floor(Date.parse(date) / 864e5) * n) % p.length; return Array.from({ length: Math.min(n, p.length) }, (_, i) => p[(s + i) % p.length]); }
  // part:hardPick:end
  // 上級の種類は前の日と重ならないよう回して選ぶ（公開の日から。むずかしい6種類から3つ）。今日のむずかしい1問は上級の3種類のほかから選ぶ
  const hardWin = (date) => hardPick(date, kindsOf(2), kindsOf(1), 3);
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, kindsOf(2).filter((x) => !hardWin(date).includes(x)), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  function hardTags(date) { return hardWin(date).map((id, i) => `${id}|${date}:h${i}`); }

  const YUK = { KINDS, BY, GROUPS, GOF, GWHY, GSRC, LV, SRC, TERMS, ORGS: TERMS, MEDIA, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = YUK; else root.YUK = YUK;
})(typeof self !== "undefined" ? self : this);
