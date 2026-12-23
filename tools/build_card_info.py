#!/usr/bin/env python3
"""sve_raw.json (tools/scrape_console.js 的輸出) → js/card_info.js

用法: python tools/build_card_info.py <sve_raw.json>

同名・同種類・同クラス的卡合併為一列，各版本 (パラレル／再錄) 放進 ALT_ART。
効果文依官方「テキスト表記の異なる同名同種のカードについて」：基本レアリティ優先，其次取最新的。
"""
import datetime, json, os, re, sys

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'js', 'card_info.js')
BASE_RARE = {'BR', 'GR', 'SR', 'LG', '-'}


ICON_KEYWORD = {'fanfare': 'ファンファーレ', 'lastword': 'ラストワード', 'evolve': '進化', 'stand': '起動', 'advancestand': 'アドバンス起動',
                'quick': 'クイック', 'UB': 'ユニオンバースト', 'syokuzi': '食事', 'ride': '憑依'}


def keywords(text):
    res = [ICON_KEYWORD[k] for k in re.findall(r'\{(\w+)\}', text) if k in ICON_KEYWORD]
    for k in re.findall(r'【([^】]+)】', text):
        k = re.sub(r'_.*$', '', k)                  # レッスン_1 → レッスン
        if not k.isdigit():                         # 【1】【2】是チョイス的選項編號
            res.append({'NC': 'ネクロチャージ', 'SC': 'スペルチェイン'}.get(k, k))
    return dict.fromkeys(res)


def main(path):
    raw = json.load(open(path, encoding='utf-8'))
    codes = [s[0] for s in raw['sets']]             # 官網順序：新 → 舊，PR 在最後
    order = {c: i for i, c in enumerate(codes)}

    def set_of(no):
        p = no.rsplit('-', 1)[0].upper()
        return p if p in order else re.sub(r'[A-Z]$', '', p)

    def natural(no):
        return [int(x) if x.isdigit() else x for x in re.split(r'(\d+)', no.rsplit('-', 1)[1])]

    def tail(no):       # 001 這類本體編號排在 P01 / SL01 前面
        t = no.rsplit('-', 1)[1]
        return (not t[0].isdigit(), [str(x).zfill(6) for x in natural(no)])

    groups, skipped = {}, 0
    for c in raw['cards'].values():
        kind, _, sp = c['st'][0].partition('・')
        if kind in ('EP', 'SEP'):                   # 遊戲用標記卡，不屬於牌組
            skipped += 1
            continue
        if set_of(c['no']) not in order:
            sys.exit('未知的商品代碼: ' + c['no'])
        groups.setdefault((c['name'], kind, sp, c['cls']), []).append(c)

    rows, alts = [], {}
    for (name, kind, sp, cls), cards in groups.items():
        # 舊 → 新；PR 發售時期不明，放最後
        cards.sort(key=lambda c: (set_of(c['no']) == 'PR', -order[set_of(c['no'])], tail(c['no'])))
        base = [c for c in cards if c['st'][2] in BASE_RARE and not c['no'].startswith('PR-')]
        first = (base or cards)[0]
        arts = [first] + [c for c in cards if c is not first]
        with_text = [c for c in base if c['text']]
        text = with_text[-1]['text'] if with_text else max((c['text'] for c in cards), key=len)
        types = first['st'][1]
        types = [] if types == '-' else re.findall(r'(?:〈[^〉]*〉|[^・〈])+', types)
        num = lambda v: '' if v in ('-', '') else v
        cap = re.search(r'(\d+)枚まで入れることができる', text)
        rows.append([first['no'], name, kind, sp, cls, raw['titles'].get(first['no'], ''), '|'.join(types),
                     num(first['cost']), num(first['atk']), num(first['hp']), text, int(cap.group(1)) if cap else 0,
                     '|'.join(keywords(text))])
        alts[first['no']] = [[c['no'], c['st'][2], c['img'][0]] for c in arts]
    rows.sort(key=lambda r: (order[set_of(r[0])], tail(r[0])))

    icons = {re.sub('^icon_', '', k): v for k, v in sorted(raw['icons'].items())}
    dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    n = sum(len(a) for a in alts.values())
    out = f'''/*
	Shadowverse EVOLVE card data
	source: https://shadowverse-evolve.com/cardlist/
	built: {datetime.date.today()} ({len(rows)} cards / {n} printings; 不含 EP・SEP 標記卡 {skipped} 張)
	regenerate: tools/scrape_console.js → python tools/build_card_info.py <sve_raw.json>
	© Cygames, Inc. ©Bushiroad
*/

const ID = 0;	// 卡號 (最早的一般版)
const NAME = 1;
const KIND = 2;	// フォロワー / スペル / アミュレット / リーダー ...
const SP = 3;	// 特殊な種類: エボルヴ / アドバンス / トークン
const CLASS = 4;
const TITLE = 5;	// コラボタイトル
const TYPE = 6;	// タイプ (| 區隔)
const COST = 7;
const ATK = 8;
const HP = 9;
const TEXT = 10;	// {{xxx}} = 圖示
const CAP = 11;	// 「N枚まで入れることができる」的 N，沒有則為 0
const KEYWORD = 12;	// キーワード (| 區隔)

const IMG_BASE = "https://shadowverse-evolve.com/wordpress/wp-content/images/cardlist/";

const ICON_ALT = {dump(icons)};

// [代碼, 商品名] 新 → 舊
const SET_LIST = [
''' + ',\n'.join('\t' + dump(s) for s in raw['sets']) + '\n];\n\nconst cardData = [\n' + ',\n'.join(dump(r) for r in rows) + \
        '\n];\n\n// 卡號 → [[版本卡號, レアリティ, 圖檔], ...]\nconst ALT_ART = {\n' + ',\n'.join(dump(k) + ':' + dump(v) for k, v in alts.items()) + '\n};\n'
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write(out)
    print(f'{len(rows)} cards / {n} printings, skipped {skipped}')


if __name__ == '__main__':
    main(sys.argv[1])
