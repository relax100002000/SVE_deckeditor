/*
	index.html 與 search/index.html 共用：常數、卡片索引、卡圖、構築規則、Deck Code 解析
	(先載入 card_info.js 再載入本檔)
*/

// 卡圖直接連官網。改成 false 時全部改用文字卡 (不讀取官網圖片)
const SHOW_CARD_IMG = true;

const MAIN_MIN = 40;
const MAIN_MAX = 50;
const EVO_MAX = 10;
const SAME_NAME_MAX = 3;

const CLASS_LIST = ["エルフ", "ロイヤル", "ウィッチ", "ドラゴン", "ナイトメア", "ビショップ", "ニュートラル"];
const NEUTRAL = "ニュートラル";
const CLASS_HEX = { "エルフ": "#4f9a3c", "ロイヤル": "#c9a227", "ウィッチ": "#4a62c4", "ドラゴン": "#d2691e", "ナイトメア": "#a8324a", "ビショップ": "#b9a77c", "ニュートラル": "#8a8a8a" };
// 篩選用的種類 (特殊種類優先)
const GROUP_LIST = ["フォロワー", "スペル", "アミュレット", "エボルヴ", "アドバンス", "リーダー", "トークン"];
const GROUP_HEX = { "フォロワー": "#5b7a3a", "スペル": "#3a5f9a", "アミュレット": "#8a6a2f", "エボルヴ": "#c77400", "アドバンス": "#7b3fa0", "リーダー": "#b8860b", "トークン": "#666666" };
const FORMAT_NAME = { "class": "クラス構築", "title": "タイトル構築", "cross": "クロスオーバー" };
const VANGUARD = "カードファイト!! ヴァンガード";

/* カードの使用制限 (https://shadowverse-evolve.com/card_limit/、/rules/crossover/)
 * 2026/12/23 確認。ban = 禁止、one = 殿堂入り (1 枚)。以卡名指定 */
const LIMIT_DATE = "2026/10/08";
const LIMIT_LIST = {
	"std": {
		ban: ["簒奪の絶傑・オクトリス", "ワールドブレイク", "運命への反逆", "星の鎧", "スターダスト・トランペッター", "リザードランナー アンドゥー"],
		one: ["清浄の領域", "烈絶の崇拝者", "竜巫女の儀式"]
	},
	"cross": {
		ban: ["ブリキの兵隊", "セイントタイガー", "運命への反逆"],
		one: ["清浄の領域", "天下の大泥棒・ジエモン"]
	}
};

var cardById = {};		// 卡號 → cardData 列
var cardByName = {};	// 正規化卡名 → [列]
var artToId = {};		// 版本卡號 → 卡號
var artByUpper = {};	// 大寫版本卡號 → 版本卡號
var setByCode = {};
const ART = 13;	// 牌組列才有：所選版本的卡號

(function() {
	SET_LIST.forEach(function(x) { setByCode[x[0]] = x; });
	cardData.forEach(function(c) {
		cardById[c[ID]] = c;
		var n = nameKey(c[NAME]);
		(cardByName[n] = cardByName[n] || []).push(c);
		ALT_ART[c[ID]].forEach(function(v) { artToId[v[0]] = c[ID]; artByUpper[v[0].toUpperCase()] = v[0]; });
	});
})();

function escapeHtml(s)
{
	return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// 全形／半形、大小寫、空白統一 (搜尋與卡名比對用)
function nameKey(s) { return String(s).normalize("NFKC").toLowerCase().replace(/[‘’`]/g, "'").replace(/[“”]/g, "\"").replace(/\s+/g, " ").trim(); }
function typeList(c) { return c[TYPE] ? c[TYPE].split("|") : []; }
function groupOf(c) { return c[SP] || c[KIND]; }
function isLeader(c) { return c[KIND] == "リーダー"; }
function isToken(c) { return c[SP] == "トークン"; }
function isEvo(c) { return c[SP] == "エボルヴ" || c[SP] == "アドバンス"; }
function zoneOf(c) { return isLeader(c) ? "leader" : (isEvo(c) ? "evo" : "main"); }
function kindLabel(c) { return c[KIND] + (c[SP] ? "・" + c[SP] : ""); }
function hasStart(c) { return c[TEXT].indexOf("【スタートアミュレット】") != -1; }

function setLabel(code) { var s = setByCode[code]; return s ? "[" + code + "] " + s[1] : code; }

function setOf(no)
{
	var p = no.slice(0, no.lastIndexOf("-")).toUpperCase();
	return setByCode[p] ? p : p.replace(/[A-Z]$/, "");
}

// 同名的進化前／進化後
function counterparts(c)
{
	if(isToken(c) || isLeader(c)) return [];
	return cardByName[nameKey(c[NAME])].filter(function(x) { return x !== c && x[ID] != c[ID] && !isToken(x) && !isLeader(x) && x[CLASS] == c[CLASS] && isEvo(x) != isEvo(c); });
}

/* ========================================================= */
/*  Card image (text placeholder when the image cannot load)  */
/* ========================================================= */

var placeholderCache = {};
var failedSrc = {};
var srcCard = {};	// 圖片網址 → 卡 (讀取失敗時做文字卡用)

function deckCardId(row) { return row[ART] || row[ID]; }

function artRow(card)
{
	var pid = deckCardId(card), v = ALT_ART[card[ID]];
	for(var i = 0; i < v.length; i++) if(v[i][0] == pid) return v[i];
	return v[0];
}

function artUrl(art) { return IMG_BASE + art[2]; }

function artSrc(card, art)
{
	if(!SHOW_CARD_IMG) return makePlaceholder(card);
	var src = artUrl(art);
	srcCard[src] = card;
	return failedSrc[src] ? makePlaceholder(card) : src;
}

function cardImgSrc(card) { return card ? artSrc(card, artRow(card)) : "img/empty.jpg"; }

document.addEventListener('error', function(e) {
	var img = e.target;
	if(!img || img.tagName !== 'IMG') return;
	var src = img.getAttribute('src') || "";
	if(src.indexOf(IMG_BASE) != 0) return;
	failedSrc[src] = true;
	if(srcCard[src]) img.setAttribute('src', makePlaceholder(srcCard[src]));
}, true);

function makePlaceholder(card)
{
	if(placeholderCache[card[ID]]) return placeholderCache[card[ID]];
	var bg = CLASS_HEX[card[CLASS]] || "#666";
	var stat = [card[COST] !== "" ? "コスト" + card[COST] : "", card[ATK] !== "" ? card[ATK] + " / " + card[HP] : ""].filter(function(s) { return s; }).join("　");
	var t = function(y, fs, fill, s) { return "<text x='230' y='" + y + "' font-size='" + fs + "' font-family='sans-serif' font-weight='bold' text-anchor='middle' fill='" + fill + "'>" + escapeHtml(s) + "</text>"; };
	var name = card[NAME].match(/.{1,9}/g) || [""];
	var svg = "<svg xmlns='http://www.w3.org/2000/svg' width='459' height='641' viewBox='0 0 459 641'>" +
		"<rect width='459' height='641' rx='22' fill='#111'/>" +
		"<rect x='14' y='14' width='431' height='613' rx='16' fill='" + bg + "'/>" +
		"<rect x='30' y='100' width='399' height='340' rx='12' fill='#fff' opacity='0.9'/>" +
		t(70, 34, "#fff", card[ID]);
	name.forEach(function(l, i) { svg += t(285 + (i - (name.length - 1) / 2) * 52, 42, "#222", l); });
	svg += t(500, 30, "#fff", card[CLASS]) + t(545, 28, "#fff", kindLabel(card)) + t(598, 38, "#fff", stat) + "</svg>";
	return placeholderCache[card[ID]] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

/* ========================================================= */
/*  構築規則 (総合ルール ver.1.29.1 6.1、14.4.2、付録 クロスオーバー)  */
/* ========================================================= */

function leaderMax(fmt) { return fmt == "cross" ? 2 : 1; }

// cards 裡 fn 的值，依張數多→少
function ranked(cards, fn)
{
	var n = {}, order = [];
	cards.forEach(function(c) { var v = fn(c); if(!v) return; if(!n[v]) { n[v] = 0; order.push(v); } n[v]++; });
	return order.sort(function(a, b) { return n[b] - n[a]; });
}

/* 牌組目前的クラス／タイトル。沒放リーダー時由牌組裡的卡推定 */
function deckContext(fmt, leaders, main, evo)
{
	var ctx = { fmt: fmt, classes: [], title: "" }, all = main.concat(evo);
	var cls = function(c) { return c[CLASS] == NEUTRAL ? "" : c[CLASS]; };
	if(fmt == "title")
	{
		ctx.title = (leaders[0] && leaders[0][TITLE]) || ranked(all, function(c) { return c[TITLE]; })[0] || "";
		return ctx;
	}
	ctx.classes = ranked(leaders, function(c) { return c[CLASS]; });
	ranked(all, cls).forEach(function(k) { if(ctx.classes.length < leaderMax(fmt) && ctx.classes.indexOf(k) == -1) ctx.classes.push(k); });
	return ctx;
}

// 不能放進這副牌組的理由；可以放回傳 ""
function illegalReason(c, ctx)
{
	if(ctx.fmt == "title")
	{
		if(!c[TITLE]) return "沒有タイトル的卡不能用於タイトル構築";
		return ctx.title && c[TITLE] != ctx.title ? "タイトル不同（" + c[TITLE] + "）" : "";
	}
	if(isLeader(c) || c[CLASS] == NEUTRAL) return "";
	if(ctx.classes.length >= leaderMax(ctx.fmt) && ctx.classes.indexOf(c[CLASS]) == -1) return "クラス不符（" + c[CLASS] + "）";
	return "";
}

// 「只顯示目前牌組可用的卡」。リーダー已放滿或クラス已定時不列其他リーダー (onlyKind = 只搜尋單一種類時除外)
function usableInDeck(c, ctx, leaders, onlyKind)
{
	if(illegalReason(c, ctx)) return false;
	if(!isLeader(c) || onlyKind) return true;
	var n = leaderMax(ctx.fmt);
	return leaders.length < n && (ctx.classes.length < n || ctx.classes.indexOf(c[CLASS]) != -1);
}

function limitSet(fmt) { return LIMIT_LIST[fmt == "cross" ? "cross" : "std"]; }
// 官方公告：禁止・殿堂入り只針對進化前的卡，同名的 EVOLVE 版仍可放 3 張
function isBanned(c, fmt) { return zoneOf(c) == "main" && !isToken(c) && limitSet(fmt).ban.indexOf(c[NAME]) != -1; }
function isRestricted(c, fmt) { return zoneOf(c) == "main" && !isToken(c) && limitSet(fmt).one.indexOf(c[NAME]) != -1; }
function maxCopies(c, fmt)
{
	if(isBanned(c, fmt)) return 0;
	if(isRestricted(c, fmt)) return 1;
	return c[CAP] || SAME_NAME_MAX;
}

function countByName(name, arr) { return arr.filter(function(c) { return c[NAME] == name; }).length; }

// 加不進去的理由 (只擋張數)；可以加回傳 ""
function limitReason(c, fmt, leaders, main, evo)
{
	if(isToken(c)) return "トークン不能放進牌組";
	if(isLeader(c))
	{
		if(leaders.length >= leaderMax(fmt)) return "リーダー最多 " + leaderMax(fmt) + " 張，請先移出目前的リーダー";
		if(leaders.some(function(l) { return l[CLASS] == c[CLASS]; })) return "クロスオーバー的 2 張リーダー必須是不同クラス";
		return "";
	}
	var z = isEvo(c) ? evo : main;
	if(isBanned(c, fmt)) return "『" + c[NAME] + "』是禁止カード";
	if(!isEvo(c) && z.length >= MAIN_MAX) return "メインデッキ最多 " + MAIN_MAX + " 張";
	if(isEvo(c) && z.length >= EVO_MAX) return "エボルヴデッキ最多 " + EVO_MAX + " 張";
	var m = maxCopies(c, fmt);
	if(countByName(c[NAME], z) >= m) return isRestricted(c, fmt) ? "『" + c[NAME] + "』是殿堂入りカード，只能放 1 張" : "同名卡最多 " + m + " 張";
	return "";
}

function overNames(arr, fmt)
{
	return ranked(arr, function(c) { return c[NAME]; }).filter(function(n) {
		var c = arr.filter(function(x) { return x[NAME] == n; })[0];
		return !isBanned(c, fmt) && countByName(n, arr) > maxCopies(c, fmt);
	});
}

function deckWarnings(fmt, leaders, main, evo)
{
	var w = [], all = main.concat(evo);
	if(!all.length && !leaders.length) return w;
	var ctx = deckContext(fmt, leaders, main, evo);
	if(leaders.length < leaderMax(fmt)) w.push("リーダー " + leaders.length + " / " + leaderMax(fmt) + "（先依牌組內容判斷" + (fmt == "title" ? "タイトル" : "クラス") + "）");
	if(leaders.length > leaderMax(fmt)) w.push("リーダー只能 " + leaderMax(fmt) + " 張");
	if(main.length && main.length < MAIN_MIN) w.push("メインデッキ還差 " + (MAIN_MIN - main.length) + " 張（" + MAIN_MIN + "～" + MAIN_MAX + "）");
	if(main.length > MAIN_MAX) w.push("メインデッキ超過 " + MAIN_MAX + " 張");
	if(evo.length > EVO_MAX) w.push("エボルヴデッキ超過 " + EVO_MAX + " 張");
	var bad = leaders.concat(all).filter(function(c) { return illegalReason(c, ctx); }).length;
	if(bad) w.push("不符合" + FORMAT_NAME[fmt] + "的卡 " + bad + " 張（紫色虛線框）");
	var ban = all.filter(function(c) { return isBanned(c, fmt); }).length;
	if(ban) w.push("禁止カード " + ban + " 張（紅色實線框）");
	overNames(main, fmt).concat(overNames(evo, fmt)).forEach(function(n) { w.push("『" + n + "』超過張數上限"); });
	if(fmt == "cross" && main.length)
	{
		ranked(leaders, function(c) { return c[CLASS]; }).forEach(function(k) {
			if(!main.some(function(c) { return c[CLASS] == k; })) w.push("メインデッキ至少要有 1 張" + k + "的卡");
		});
	}
	var starts = ranked(all.filter(hasStart), function(c) { return c[NAME]; });
	if(starts.length > 1) w.push("【スタートアミュレット】只能放 1 種：" + starts.join("、"));
	if(fmt == "title" && ctx.title == VANGUARD && main.length)
	{
		if(!starts.length) w.push("ヴァンガード構築要放 1 張以上【スタートアミュレット】");
		w.push("請自行確認：有トリガー的卡必須和リーダー同クラス");
	}
	return w;
}

/* ========================================================= */
/*  Sort helpers                                              */
/* ========================================================= */

function groupIdx(c) { return GROUP_LIST.indexOf(groupOf(c)); }
function classIdx(c) { return CLASS_LIST.indexOf(c[CLASS]); }
function costNum(c) { return c[COST] === "" ? 99 : (parseInt(c[COST], 10) || 0); }
function numOf(c, col) { return c[col] === "" ? -1 : (parseInt(c[col], 10) || 0); }
function cmpText(a, b) { return a < b ? -1 : (a > b ? 1 : 0); }
function cmpDeck(a, b)
{
	return costNum(a) - costNum(b) || groupIdx(a) - groupIdx(b) || classIdx(a) - classIdx(b) || cmpText(a[NAME], b[NAME]) || cmpText(a[ID], b[ID]) || cmpText(deckCardId(a), deckCardId(b));
}

/* ========================================================= */
/*  効果文字                                                   */
/* ========================================================= */

const ICON_HEX = {
	"evolve": "#c77400", "fanfare": "#2f6fb0", "lastword": "#6b3fa0", "stand": "#2e7d5b", "act": "#444", "quick": "#c2185b", "power": "#b8651b", "hp": "#b71c1c"
};

function iconHtml(k)
{
	var m = k.match(/^cost0*(\d+|X)$/i);
	if(m) return "<i class='tk tk-cost' title='コスト'>" + m[1] + "</i>";
	var label = ICON_ALT[k] || k;
	return "<i class='tk' style='background:" + (ICON_HEX[k] || CLASS_HEX[label] || "#555") + "'>" + escapeHtml(label) + "</i>";
}

function formatText(t)
{
	return t.split("\n").map(function(line) {
		if(/^[―-]{5,}$/.test(line)) return "<hr style='margin:4px 0;border:0;border-top:1px dashed #999;'>";
		return escapeHtml(line).replace(/【[^】]+】/g, "<b style='color:#c2185b'>$&</b>").replace(/\{([^}]+)\}/g, function(m, k) { return iconHtml(k); }) + "<br>";
	}).join("").replace(/<br>$/, "");
}

/* ========================================================= */
/*  Deck Code                                                 */
/* ========================================================= */

/* 支援兩種格式:
 *   format,class / leader,.. / main,BP01-001,BP01-001,... / evolve,...   (本站 Deck Code)
 *   Main: / 3 カード名 (或 3 BP01-001)                                    (文字牌表)
 * 卡片放哪一區由種類決定；同名時 evolve 區段優先找エボルヴ */
function parseCode(text)
{
	var r = { fmt: "", leader: [], main: [], evo: [], unknown: [] }, section = "main";
	var put = function(c, n, raw) {
		if(isToken(c)) { r.unknown.push(raw); return; }
		for(; n > 0; n--) r[zoneOf(c)].push(c);
	};
	String(text || "").replace(/\r/g, "").split("\n").forEach(function(line) {
		line = line.trim();
		if(!line) return;
		var m = line.match(/^format\s*[,:]\s*(class|title|cross)\s*$/i);
		if(m) { r.fmt = m[1].toLowerCase(); return; }
		m = line.match(/^(leader|main|evolve|evo)(?: deck)?\s*(?:[,:]|$)/i);
		if(m)
		{
			section = { "l": "leader", "m": "main", "e": "evo" }[m[1].charAt(0).toLowerCase()];
			line = line.slice(m[0].length).trim();
			if(!line) return;
		}
		var single = cardFromName(line, section);
		if(single) { put(single, 1, line); return; }
		m = line.match(/^(\d+)\s*[x×]?\s+(.+)$/i);
		if(m)
		{
			var c = cardFromCode(m[2].trim()) || cardFromName(m[2], section);
			if(c) put(c, Math.min(+m[1], MAIN_MAX), m[2]); else r.unknown.push(m[2]);
			return;
		}
		line.split(",").forEach(function(p) {
			p = p.trim();
			if(!p) return;
			var c2 = cardFromCode(p);
			if(c2) put(c2, 1, p); else r.unknown.push(p);
		});
	});
	return r;
}

function cardFromName(name, section)
{
	var list = (cardByName[nameKey(name)] || []).filter(function(c) { return !isToken(c); });
	return list.filter(function(c) { return zoneOf(c) == section; })[0] || list[0] || null;
}

function withArt(card, key)
{
	if(!card || !key || artToId[key] != card[ID]) return card;
	var c = cardById[card[ID]];
	if(key == c[ID]) return c;
	c = c.slice();
	c[ART] = key;
	return c;
}

// Deck Code の 1 項目 (版本卡號) → 牌組列
function cardFromCode(code)
{
	var k = artByUpper[String(code).toUpperCase()];
	return k ? withArt(cardById[artToId[k]], k) : null;
}
