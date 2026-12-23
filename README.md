# SVE_deckeditor

Shadowverse EVOLVE（シャドウバース エボルヴ）日文版的組牌器，以 WIXOSS_deckeditor 系列為基礎改寫。**非官方**愛好者工具，非營利。

## 使用方式
直接用瀏覽器開啟 `index.html`（卡圖從官網讀取，需要連網；讀不到時改用文字卡）。

- 左上選「構築」：クラス構築／タイトル構築／クロスオーバー
- 搜尋結果點一下 → 加入，依種類自動放進リーダー／メインデッキ／エボルヴデッキ
- 牌組中點一下 → 移除；右鍵 → 再加一張
- 滑鼠移到卡片上顯示大圖與效果；按住 ALT 可鎖定預覽。同名的進化前／進化後可在預覽裡直接加入
- 點預覽大圖（或 ALT＋點牌組的卡）→ 選擇該卡的其他卡圖（パラレル／再錄）
- 「只顯示目前牌組可用的卡」：依リーダー的クラス／タイトル過濾；沒放リーダー時依牌組裡的卡推定
- 關鍵字：空白 = AND，`-字` = 排除，`"片語"` 用引號
- Deck Code：匯出／匯入、下載 CSV、存到 Deck List (localStorage)；也能貼上「`3 カード名`」格式的文字牌表
- Comment：每張卡可寫備註，可匯出／匯入 JSON

## 卡片搜尋頁（search/index.html）
手機友善，可安裝成 App；牌組與註解和 `index.html` 共用（localStorage）。

- 搜尋語法：`t:`種類 `c:`クラス `ti:`タイトル `ty:`タイプ `k:`キーワード `s:`商品代碼 `is:`標記；`cost` `atk` `hp` 可用 `= > >= < <= !=`。種類與クラス也可用中文或英文。例：`c:精靈 t:從者 cost<=3`、`k:疾走 -k:守護`
- 底部牌組列：展開時點卡＝加入，長按＝看詳細；長按牌組裡的卡＝換卡圖
- 官網沒有縮圖，每張卡圖約 650KB，用行動網路瀏覽時請留意流量
- 更新檔案後要把 `search/sw.js` 的 `CACHE` 版本往上加

## 構築規則
依[総合ルール](https://shadowverse-evolve.com/rules/) ver.1.29.1 與[カードの使用制限](https://shadowverse-evolve.com/card_limit/)（2026/12/23 確認）。

- 加卡時擋下：リーダー 1 張（クロスオーバー 2 張不同クラス）、メインデッキ 50 張、エボルヴデッキ 10 張、同名卡各 3 張（卡片寫明可放更多張者除外）、禁止カード、殿堂入り 1 張
- 禁止／殿堂入り只針對進化前的卡，同名的 EVOLVE 版仍可放 3 張（官方公告）。クロスオーバー用自己的限制表
- 只提示不阻擋：クラス／タイトル不符（紫色虛線框）、未滿 40 張、【スタートアミュレット】的種類與張數
- 無法自動檢查：ヴァンガード構築「有トリガー的卡必須和リーダー同クラス」（官網卡表沒有トリガー欄位）

限制表改定時，修改 `js/common.js` 的 `LIMIT_LIST`。

## 檔案
- `js/card_info.js`：卡片資料（由 `tools/build_card_info.py` 產生，勿手改）
- `js/common.js`：兩頁共用的構築規則、卡圖、Deck Code 解析
- `js/function.js`：`index.html` 專用；`search/app.js`：搜尋頁專用

## 資料
- [公式カードリスト](https://shadowverse-evolve.com/cardlist/) 2026/12/23：官網 8077 張中收 8001 張（3926 種），不含 EP・SEP 標記卡 76 張
- 同名同種的卡合併為一種；効果文採一般版中最新的版本
- 更新：在官網卡表頁的 Console 執行 `tools/scrape_console.js`，再執行 `python tools/build_card_info.py <sve_raw.json>`

## 卡圖
卡圖外連官網，本 repo 不含卡圖。官網的[カード画像使用のガイドライン](https://shadowverse-evolve.com/guidelines/)第 (2) 項寫明，畫像不能作為 Web 應用程式的一部分使用。把 `js/common.js` 的 `SHOW_CARD_IMG` 改成 `false`，就會全部改用文字卡、不讀取官網圖片。

© Cygames, Inc. ©Bushiroad

## Release note
20261223 v1.02
1. search/ 卡片搜尋頁：卡片詳細頁可左右滑切換上一張／下一張(往左滑＝下一張、往右滑＝上一張；短距離、上下或斜向滑動不會切換)

20261223 v1.01
1. 新增 `search/index.html`：手機版卡片搜尋＋組牌。

20261223 v1.00
1. First release.
