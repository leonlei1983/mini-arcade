# mini-arcade 小遊戲大廳

把看到的有趣玩法做成網頁版原創小遊戲，收在同一個大廳。純靜態網頁，放在 GitHub Pages：https://leonlei1983.github.io/mini-arcade/。

## 怎麼跑（本機）
不需要伺服器：直接用瀏覽器開檔案。
```bash
open /Users/leon.lei/workspace/mini-arcade/index.html          # 大廳
open /Users/leon.lei/workspace/mini-arcade/runner/index.html   # 單一遊戲
node /Users/leon.lei/workspace/mini-arcade/tools/shoot-covers.js   # 重截大廳封面（需要 Playwright）
for f in /Users/leon.lei/workspace/mini-arcade/tests/*.test.js; do node "$f" || break; done   # 測試
```

## 目錄
| 路徑 | 內容 |
|---|---|
| `index.html`、`games.js` | 大廳首頁與遊戲清單 |
| `<slug>/` | 每款遊戲一個資料夾（例 `runner/`） |
| `<slug>/cover.jpg` | 大廳卡片的封面截圖（`tools/shoot-covers.js` 產生） |
| `cat-guard/js/` | 黑貓保衛戰：`world.js` 物理與規則（純邏輯，node 可測）、`levels.js` 18 關（每關附解法線）、`chars.js` 角色 SVG、`art.js` 烘焙、`render.js` 畫面、`audio.js` 音效、`main.js` 畫面切換、畫線輸入與存檔 |
| `jelly-shop/js/` | 果凍點心舖：`theme.js` 全部素材與名稱（換主題／換圖只改這個檔，每項可改成 `src: 'assets/x.png'`）、`sim.js` 邏輯（node 可測）、`art.js` 載入素材、`render.js` 畫面、`audio.js` 音效、`main.js` 搖桿與存檔 |
| `chalk-home/js/` | 粉筆放學路：`sim.js` 畫線、同時出發沿線走、相撞／水坑／車／狗判定（純邏輯，node 可測）、`levels.js` 12 關（含解答）、`draw.js` 黑板粉筆風小朋友與家、`render.js` 畫面、`audio.js` 音效、`main.js` 畫面切換、手指畫線與存檔 |
| `doodle-guard/js/` | 塗鴉守衛隊：`sim.js` 路徑、蓋塔／升級／賣、出兵與波次、子彈與護甲、機器人（純邏輯，node 可測）、`levels.js` 12 關、`draw.js` 筆記本塗鴉風的塔、墨漬蟲、小餅乾、`render.js` 畫面、`audio.js` 音效、`main.js` 畫面切換、蓋塔選單與存檔 |
| `ant-march/js/` | 螞蟻大遠征：`sim.js` 隊伍前進、算數門、紅螞蟻相減、籬笆、終點大軍、機器人（最佳／貪心／直走，純邏輯，node 可測）、`levels.js` 15 關（含 par）、`draw.js` 野餐風螞蟻、隊長、將軍、蛋糕城、`render.js` 捲動畫面、`audio.js` 音效、`main.js` 畫面切換、左右拖與存檔 |
| `honk-parking/js/` | 叭叭停車場：`sim.js` 格子停車場、誰擋誰、用種子產生保證可解的關卡（純邏輯，node 可測，含機器人）、`levels.js` 15 關、`draw.js` 車頭燈眼睛的小車與管理員阿伯、`render.js` 開走／撞到動畫、`audio.js` 音效、`main.js` 畫面切換、點車與存檔 |
| `fish-tank/js/` | 小小水族箱：`sim.js` 魚的個性、吃飼料、躲藏（純邏輯，node 可測）、`layout.js` 造景擺位、`field.js` 水流與漣漪、`fishmesh.js`／`fishdraw.js` 魚的曲面與花紋、`env.js`、`plants.js`、`bits.js` 水面、沙石、水草、氣泡、`gl.js`、`glsl.js`、`post.js`、`render.js` 原生 WebGL2 畫面、`audio.js` 音效、`main.js` 操作與自動降畫質 |
| `window-garden/js/` | 窗邊一盆：`grow.js` 水、光與生長（純邏輯，node 可測）、`plant.js` 種子碼→長相（純邏輯）、`water.js` 水絲與水珠、`mats-plant.js`／`mats-room.js`／`shaders.js` 材質、`shapes.js` 盆與窗台、`sky.js` 日夜、`gl.js`、`post.js`、`render.js`、`quality.js` 原生 WebGL2 畫面與自動降畫質、`input.js` 手勢、`audio.js` 音效、`main.js` 流程 |
| `last-pass/js/` | 一夫當關：`sim.js` 規則與機器人（純邏輯，node 可測）、`themes.js` 三個陣營設定表、`models.js` 士兵與大王的 3D 模型（基本形狀拼）、`scene.js` 峽谷與道具、`render.js` 人海與特效、`audio.js` 音效與戰鼓、`main.js` 介面與操作 |
| `toy-cannon/js/` | 玩具砲台大進擊：`sim.js` 小兵、倍增門、紅兵互撞、城堡血量（純邏輯，node 可測，含機器人）、`levels.js` 15 關、`draw.js` 玩具桌遊風小兵、國王、小隊長、`render.js` 畫面、`audio.js` 音效、`main.js` 畫面切換、按住拖曳與存檔 |
| `three-doors/js/` | 古宅三扇門：`sim.js` 選門規則、限時、門牌真假推理（純邏輯，node 可測）、`levels.js` 20 關、`draw.js` 月夜古宅漫畫風角色與怪物、`render.js` 門與線索、開門後的下場動畫、`audio.js` 音效、`main.js` 畫面切換、點門與存檔 |
| `paper-tower/js/` | 紙塔大胃王：`sim.js` 規則與解題器（純邏輯，node 可測）、`levels.js` 15 關、`draw.js` 剪紙風角色與表情、`render.js` 畫面與動畫、`audio.js` 音效、`main.js` 畫面切換、拖曳與存檔 |
| `pin-rescue/js/` | 拔插銷救援：`sim.js` 小球物理與規則（純邏輯，node 可測）、`levels.js` 20 關、`theme.js` 冒險漫畫風 SVG 素材、`art.js` 烘焙、`render.js` 畫面、`audio.js` 音效、`main.js` 畫面切換、點插銷與存檔 |
| `cat-guard/vendor/` | Matter.js 0.20.0（物理引擎，原檔未修改） |
| `runner/js/` | 公路小隊：`level.js` 關卡、`sim.js` 邏輯（純邏輯，node 可測）、`chars.js` 角色 SVG、`art.js` 場景道具與烘焙、`render.js` 畫面、`audio.js` 音效、`main.js` 畫面切換與存檔 |
| `shared/save.js` | 共用存檔（localStorage、版本號、升級備份、多分頁、進度碼） |
| `tests/` | node 測試 |
| `docs/` | 設計文件、預覽牆 |
| `refs/` | 使用者分享的參考影片（**不進 git**） |

## 遊戲
| slug | 名稱 | 狀態 |
|---|---|---|
| `runner` | 公路小隊（跑酷射擊，10 關＋升級商店） | 第一版可以玩 |
| `jelly-shop` | 果凍點心舖（打史萊姆→做布丁→賣給顧客→解鎖擴建，10 個解鎖約 20 分鐘） | 第一版可以玩 |
| `cat-guard` | 黑貓保衛戰（畫線保護，18 關，墨水越少星星越多） | 第一版可以玩 |
| `white-cell` | 白血球出動（俯視割草） | 已上架 Google Play，這裡只留指路頁 |
| `chalk-home` | 粉筆放學路（畫線帶小朋友回同色的家，同時出發不能相撞，躲水坑、車、狗，12 關，一次成功三星） | 第一版可以玩 |
| `doodle-guard` | 塗鴉守衛隊（塔防：鉛筆塔、墨水瓶、膠水塔擋墨漬蟲偷吃餅乾，12 關，一口都沒被咬三星） | 第一版可以玩 |
| `last-pass` | 一夫當關（3D 人海守隘口：左救人、右破門、中擋敵，三個陣營，一局約 95 秒） | demo，等使用者評 |
| `fish-tank` | 小小水族箱（側面看的一缸水：餵魚、劃水、手指引魚、日夜；養成還沒做） | 畫面試作，等使用者評 |
| `window-garden` | 窗邊一盆（窗台一盆花：澆水、撥葉子、拉陽光，約 70 秒開花；養成還沒做） | 畫面試作，等使用者評 |
| `ant-march` | 螞蟻大遠征（人數門跑酷：左右二選一算數門、撞紅螞蟻相減、籬笆分路、終點大軍，15 關，剩越多星越多） | 第一版可以玩 |
| `honk-parking` | 叭叭停車場（點車往車頭方向開出去，排出不會撞的順序，15 關，撞幾次決定星數） | 第一版可以玩 |
| `toy-cannon` | 玩具砲台大進擊（按住拖曳發射小兵，穿過倍增門推倒城堡，15 關，砲台剩幾顆心就幾星） | 第一版可以玩 |
| `three-doors` | 古宅三扇門（看門縫線索選安全的門，熄燈關靠門牌推理，20 關，越快過星星越多） | 第一版可以玩 |
| `paper-tower` | 紙塔大胃王（戰力數字塔：拖主角吃比自己小的敵人，15 關，最終戰力越高星星越多） | 第一版可以玩 |
| `pin-rescue` | 拔插銷救援（拔插銷物理解謎，20 關，拔越少根星星越多） | 第一版可以玩 |

## 資料
- 存檔只在玩家瀏覽器的 localStorage，key 是 `mini-arcade.<slug>.save`；升級前備份在 `mini-arcade.<slug>.backup.v<舊版>`。
- 沒有伺服器、不收任何資料。

## 授權表
| 項目 | 用途 | 授權 | 可商用 |
|---|---|---|---|
| 角色、場景、道具 | 手寫 SVG（`runner/js/chars.js`、`art.js`、`cat-guard/js/chars.js`、`jelly-shop/js/theme.js`），本專案原創 | 自有 | 可 |
| 音效 | WebAudio 即時合成（各遊戲 `js/audio.js`），沒有音檔 | 自有 | 可 |
| Matter.js 0.20.0（`cat-guard/vendor/`） | 2D 物理引擎；檔頭標 MIT，SHA-256 與 npm 官方建置（unpkg）一致 | MIT | 可（保留檔頭版權聲明） |
| 背景音樂（`runner/`、`cat-guard/`、`jelly-shop/`、`pin-rescue/` 的 `audio/bgm.mp3`） | 各遊戲 BGM；ai-multimodal 素材工廠用 ACE-Step 1.5 生成（2026-12-13 交付，T-1246），原始 FLAC 不進 git，mp3 由 ffmpeg 轉出 | 依 `audio/bgm.mp3.usage.json`：commercial、無附帶條件 | 可 |
| 背景音樂（`paper-tower/`、`three-doors/`、`toy-cannon/`、`honk-parking/`、`chalk-home/`、`doodle-guard/`、`ant-march/` 的 `audio/bgm.mp3`） | 紙塔大胃王、古宅三扇門、玩具砲台大進擊、叭叭停車場、粉筆放學路、塗鴉守衛隊、螞蟻大遠征 BGM（`tools/make-bgm.sh` 產生）；ai-multimodal 素材工廠用 ACE Music V1 Flash 生成（2026-12-14～15），照節拍切成約 57–64 秒循環段、壓到 -28 LUFS；原始 FLAC 不進 git | 依 `audio/bgm.mp3.usage.json`：commercial＋條件：遊戲標題畫面要顯示「ACE Music」並連到 https://acemusic.ai（已加）；不可拿來訓練模型；不可放在付費音樂生成 API 後面；年營收首次超過 50 萬美元要通知 | 可（照條件） |
| three.js r187（`last-pass/lib/three.min.js`，只打包用到的部分） | 3D 引擎；用 esbuild 從 npm 套件的 `build/three.module.js` 包成一個檔，檔頭保留授權聲明 | MIT | 可（保留檔頭版權聲明） |
| 開發人員網站的竹林風景與斗笠頭像（`tools/app-site/hero.jpg`、`leilab.png`） | apps.leilab.dev 首頁；ai-multimodal 素材工廠用 Klein 生成、HAT 放大（2026-12-29） | 依素材工廠標記：commercial，無附加條件 | 可 |
| 大廳封面 `*/cover.jpg` | 自己遊戲的截圖 | 自有 | 可 |
| Playwright（只在本機測試用，不隨網頁發布） | 瀏覽器自動測試 | Apache-2.0 | 可 |
