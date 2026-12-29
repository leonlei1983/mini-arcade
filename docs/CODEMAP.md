# mini-arcade 程式索引（CODEMAP）

由 `codemap`（lei-tools skill）產生，勿手改；commit 時 pre-commit 自動重產（手動：`codemap.py <repo>`）。
索引只說「哪個檔管什麼」，改之前仍要讀該檔。格式：`repo 內路徑｜行數｜檔頭說明｜頂層名稱`（依目錄分節；grep 一行即可複製路徑）。

## 程式檔（172 檔）

### （根目錄）

- games.js｜142｜大廳遊戲清單：新增一款遊戲 = 在這裡加一筆 + 建一個子資料夾。｜ARCADE_GAMES

### `.claude/guard/`

- .claude/guard/guard.py｜26｜lei-tools:guard 轉發檔（install.py 產生，勿手改）：程式在 lei-tools 一份，這裡只指過去；規則在同目錄 rules.jso…｜newest_cache

### `ant-march/`

- ant-march/style.css｜90｜螞蟻大遠征：畫面版型（HUD、進度條、開始提示、標題、選關、結算），晴天野餐風：草綠、白底黑線、黃色重點

### `ant-march/js/`

- ant-march/js/audio.js｜51｜螞蟻大遠征：音效（WebAudio 即時合成；聲音核心、背景音樂、防爆音在 shared/sound.js）
- ant-march/js/draw.js｜201｜螞蟻大遠征：畫法（晴天野餐插畫：草地、藍白格子野餐布、黑螞蟻我方、紅火蟻敵方、果醬罐、餅乾棒籬笆、草莓蛋糕城），含表情
- ant-march/js/levels.js｜28｜螞蟻大遠征：關卡資料。g(y, 左門, 右門)：一對算數門（+n −n ×n ÷n 寫成 '+10' '-5' 'x3' '/2'）；
- ant-march/js/main.js｜163｜螞蟻大遠征：畫面切換（標題、選關、遊戲、結算）、按住左右拖操控隊伍、進度條、存檔、主迴圈
- ant-march/js/render.js｜225｜螞蟻大遠征：畫面（鏡頭跟著隊伍往前捲：草地、格子野餐布、門、果醬罐、籬笆、紅螞蟻、終點大軍、蛋糕城、我方隊伍與隊長、飄字特效）
- ant-march/js/sim.js｜182｜螞蟻大遠征：純邏輯（node 可測）。螞蟻隊伍自動往前走，玩家左右拖；

### `cat-guard/`

- cat-guard/style.css｜76｜（無說明）

### `cat-guard/js/`

- cat-guard/js/art.js｜42｜黑貓保衛戰：把角色 SVG 烘成點陣圖（每幀畫 canvas 比每幀解析 SVG 快）
- cat-guard/js/audio.js｜93｜黑貓保衛戰：音效（WebAudio 即時合成，不用音檔，沒有授權問題；iOS 要使用者點一下才會出聲）
- cat-guard/js/chars.js｜112｜黑貓保衛戰：角色 SVG（照 lei-tools:svg-characters 的可愛規則：粗描邊、平塗＋高光＋腮紅、圓滾、眼睛偏低、嘴小）
- cat-guard/js/levels.js｜61｜黑貓保衛戰：關卡資料（邏輯畫面 400 x 700）
- cat-guard/js/main.js｜264｜黑貓保衛戰：畫面切換、畫線輸入、存檔、主迴圈
- cat-guard/js/render.js｜209｜黑貓保衛戰：畫面（canvas 2D）。邏輯座標 400 x 700，等比縮放置中，多出來的地方延伸背景。
- cat-guard/js/world.js｜322｜黑貓保衛戰：物理世界與規則（純邏輯，不碰 DOM；node 測試也會載入）

### `chalk-home/`

- chalk-home/style.css｜79｜粉筆放學路：畫面版型（HUD、標題、選關、結算），黑板粉筆風：墨綠黑板、木框、粉筆色按鈕

### `chalk-home/js/`

- chalk-home/js/audio.js｜51｜粉筆放學路：音效（WebAudio 即時合成；聲音核心、背景音樂、防爆音在 shared/sound.js）
- chalk-home/js/draw.js｜133｜粉筆放學路：畫法（黑板粉筆塗鴉風：墨綠黑板、木框、彩色粉筆線條有點抖、斜線塗色），含小朋友的表情
- chalk-home/js/levels.js｜27｜粉筆放學路：關卡資料。kids：起點 x,y、顏色 c（p 粉 b 藍 y 黃 g 綠）、家門 dx,dy；walls 圍牆矩形；puddles 水坑圓；
- chalk-home/js/main.js｜171｜粉筆放學路：畫面切換（標題、選關、遊戲、結算）、用手指畫線、出發、失敗後重畫、存檔、主迴圈
- chalk-home/js/render.js｜155｜粉筆放學路：畫面（黑板底圖、家、圍牆、水坑、粉筆路線、車和小狗、小朋友表情、泡泡字）
- chalk-home/js/sim.js｜134｜粉筆放學路：純邏輯（node 可測）。從小朋友畫線到同顏色的家門；畫完全部一起出發、照同樣速度沿線走。

### `docs/previews/`

- docs/previews/pin-rescue-chibi.theme.js｜356｜小礦工拔拔樂：主題素材（換主題或換圖只改這個檔）

### `doodle-guard/`

- doodle-guard/style.css｜111｜塗鴉守衛隊：畫面版型（HUD、出兵鈕、蓋塔選單、標題、選關、結算），筆記本塗鴉風：米白紙、黑色墨線、黃色重點

### `doodle-guard/js/`

- doodle-guard/js/audio.js｜60｜塗鴉守衛隊：音效（WebAudio 即時合成；聲音核心、背景音樂、防爆音在 shared/sound.js）
- doodle-guard/js/draw.js｜257｜塗鴉守衛隊：畫法（簡單筆觸：米白筆記本紙、墨線有點抖、每條線描兩次、淡彩塗色稍微偏出線外），含角色表情
- doodle-guard/js/levels.js｜34｜塗鴉守衛隊：關卡資料。path：墨漬蟲走的路（第一點是出生的墨水漬，最後一點是小餅乾）；nSpots：自動擺幾個空位；
- doodle-guard/js/main.js｜237｜塗鴉守衛隊：畫面切換（標題、選關、遊戲、結算）、點空位蓋塔／點塔升級賣掉、出兵鈕、加速、存檔、主迴圈
- doodle-guard/js/render.js｜197｜塗鴉守衛隊：畫面（筆記本紙底圖、鉛筆畫的路、空位、塔、墨漬蟲、子彈、噴濺、飄字、泡泡、小餅乾表情）
- doodle-guard/js/sim.js｜282｜塗鴉守衛隊：純邏輯（node 可測）。墨漬蟲沿著鉛筆畫的路爬向小餅乾；在空位蓋塔（鉛筆、墨水瓶、膠水），

### `fish-tank/`

- fish-tank/style.css｜22｜小小水族箱：畫面版型（整片都是水，只有上緣幾顆玻璃按鈕、一句提示、暫停）

### `fish-tank/js/`

- fish-tank/js/audio.js｜22｜小小水族箱：輕柔的水聲（WebAudio 即時合成；聲音核心、防爆音在 shared/sound.js），沒有背景音樂
- fish-tank/js/bits.js｜23｜小小水族箱：小東西（飄著的浮粒、氣泡、飼料），全部用點畫
- fish-tank/js/env.js｜117｜小小水族箱：不會動的景（沙地、青苔圓石、金繕陶罐）、水面底面、遠處水色
- fish-tank/js/field.js｜34｜小小水族箱：手指推水（純邏輯，node 可測）。wave＝水紋（波動方程，畫面用來扭曲），flow＝水流位移（彈簧，水草與浮粒用來被推開）
- fish-tank/js/fishdraw.js｜149｜小小水族箱：魚的畫法（脊椎彎曲、鱗片反光、花紋、半透明鰭、會看人的眼睛）
- fish-tank/js/fishmesh.js｜80｜小小水族箱：三種魚的外形（身體剖面曲線、嘴、鰭的輪廓），產生網格。單位＝身長；s 從嘴 0 到尾柄 1，up 向上，side 向側面
- fish-tank/js/gl.js｜57｜小小水族箱：WebGL2 小工具（編譯、網格、貼圖、畫布外緩衝），不管畫什麼
- fish-tank/js/glsl.js｜49｜小小水族箱：所有 shader 共用的片段（每格參數、水色與霧、光紋、雜訊、水面波形）
- fish-tank/js/layout.js｜51｜小小水族箱：魚缸尺寸、沙地高低、石頭、陶罐、水草的擺放（純邏輯，node 可測；畫面與魚的行為共用同一份）
- fish-tank/js/main.js｜67｜小小水族箱：手指操作、按鈕、設定存檔、主迴圈（分頁隱藏或暫停就停止畫；畫不動自動降畫質）
- fish-tank/js/plants.js｜58｜小小水族箱：水草（長帶草、紅銅寬葉、羽葉、前景短草）。一片葉子一個實例，隨水流擺、被手指推開，逆光會透亮
- fish-tank/js/post.js｜53｜小小水族箱：光紋貼圖（水面把光折射到缸底）、光束、柔光、水紋扭曲與最後調色
- fish-tank/js/render.js｜50｜小小水族箱：把每一層依序畫出來、日夜的光、自動降畫質。只讀局面，不改規則
- fish-tank/js/sim.js｜169｜小小水族箱：魚的行為、飼料、氣泡、手勢判斷（純邏輯，node 可測；固定每步 1/60 秒，同種子結果相同）

### `honk-parking/`

- honk-parking/style.css｜79｜叭叭停車場：畫面版型（HUD、標題、選關、結算），晴天早晨扁平插畫：草地綠、軟糖色按鈕、粗邊

### `honk-parking/js/`

- honk-parking/js/audio.js｜43｜叭叭停車場：音效（WebAudio 即時合成；聲音核心、背景音樂、防爆音在 shared/sound.js）
- honk-parking/js/draw.js｜111｜叭叭停車場：畫法（晴天早晨俯視扁平插畫：淺灰柏油、白格線、軟糖色小車；車頭燈就是眼睛，保險桿是嘴），含車子和管理員阿伯的表情
- honk-parking/js/levels.js｜24｜叭叭停車場：關卡資料。w×h 格子、n 台車、long 長車（公車）比例、rocks 三角錐、sleepy 睡車數、waves 目標波數（挑種子用）、seed…
- honk-parking/js/main.js｜134｜叭叭停車場：畫面切換（標題、選關、遊戲、結算）、點車、存檔、主迴圈
- honk-parking/js/render.js｜179｜叭叭停車場：畫面（草地＋外圈馬路＋柏油停車格底圖、車子開出去／撞到退回的動畫、叭叭泡泡、管理員阿伯、提示發光）
- honk-parking/js/sim.js｜111｜叭叭停車場：純邏輯（node 可測）。格子停車場，每台車只能往車頭方向直直開；前面沒車就開出去，有車就撞到折回（扣星）。

### `jelly-shop/`

- jelly-shop/style.css｜42｜（無說明）

### `jelly-shop/js/`

- jelly-shop/js/art.js｜53｜果凍點心舖：載入 theme.js 的素材（SVG 字串或 PNG 檔），烘成點陣圖
- jelly-shop/js/audio.js｜37｜果凍點心舖：音效（WebAudio 即時合成，沒有音檔；iOS 要點一下才會出聲）
- jelly-shop/js/main.js｜149｜果凍點心舖：輸入（搖桿／鍵盤）、存檔、主迴圈
- jelly-shop/js/render.js｜272｜果凍點心舖：畫面（canvas 2D，俯視角，鏡頭跟著主角）
- jelly-shop/js/sim.js｜336｜果凍點心舖：遊戲邏輯（純邏輯，不碰 DOM；node 測試會載入）
- jelly-shop/js/theme.js｜343｜果凍點心舖：主題素材（換主題或換圖只改這個檔）

### `last-pass/`

- last-pass/style.css｜48｜一夫當關：畫面版型（標題選陣營、血條、頭上數字、結算）

### `last-pass/js/`

- last-pass/js/audio.js｜35｜一夫當關：音效與戰鼓（WebAudio 即時合成；聲音核心、防爆音在 shared/sound.js）
- last-pass/js/main.js｜85｜一夫當關：畫面切換（選陣營、戰鬥、結算）、拖曳操作、頭上數字、主迴圈
- last-pass/js/models.js｜179｜一夫當關：3D 模型（全部用基本形狀拼，正常人比例約 7 頭身，不用外部模型檔）
- last-pass/js/render.js｜131｜一夫當關：畫面。人海用 InstancedMesh（一種兵一次畫完），走路在顯示卡上算；屍體、碎片、火花、鏡頭震動也在這裡。只讀局面，不改規則
- last-pass/js/scene.js｜68｜一夫當關：場景（峽谷、地面、火把、囚車、大門、重兵器、旗子）與打光
- last-pass/js/sim.js｜152｜一夫當關：遊戲規則（純邏輯，瀏覽器與 node 測試共用）
- last-pass/js/themes.js｜25｜一夫當關：三個陣營的設定表（模型名、配色、打光、文字）。加一個陣營＝加一列，不改規則與畫面程式

### `paper-tower/`

- paper-tower/style.css｜70｜紙塔大胃王：畫面版型（HUD、標題、選關、結算），剪紙風：米色紙、圓角紙卡、柔和投影

### `paper-tower/js/`

- paper-tower/js/audio.js｜54｜紙塔大胃王：音效（WebAudio 即時合成；聲音核心、背景音樂、防爆音在 shared/sound.js）
- paper-tower/js/draw.js｜179｜紙塔大胃王：角色與道具的畫法（剪紙風：每塊紙片下面一層淡投影），含表情：主角、敵人三種、魔王、藥水、寶劍、陷阱
- paper-tower/js/levels.js｜36｜紙塔大胃王：關卡資料。每座塔由下往上寫；數字＝敵人，B＝魔王，+n／xn／-n＝道具，H＝主角起點
- paper-tower/js/main.js｜161｜紙塔大胃王：畫面切換（標題、選關、遊戲、結算）、拖曳主角、存檔、主迴圈
- paper-tower/js/render.js｜216｜紙塔大胃王：畫面（塔的排版、背景與塔先畫成底圖、角色表情、吃東西動畫、紙花特效、點到哪一間的判斷）
- paper-tower/js/sim.js｜121｜紙塔大胃王：規則核心（純邏輯，瀏覽器與 node 測試共用）：戰力、吃房間、輸贏、星數、解題器

### `pin-rescue/`

- pin-rescue/style.css｜71｜拔插銷救援：畫面版型（HUD、標題、選關、結算），冒險漫畫風：粗黑框、斜體、硬陰影

### `pin-rescue/js/`

- pin-rescue/js/art.js｜107｜小礦工拔拔樂：把 theme.js 的 SVG 烘成點陣圖（canvas），遊戲每幀只做 drawImage。
- pin-rescue/js/audio.js｜45｜拔插銷救援：音效（WebAudio 即時合成；聲音核心、背景音樂、防爆音在 shared/sound.js）
- pin-rescue/js/levels.js｜78｜拔插銷救援：20 關手做關卡（純資料；球數用腔體區域自動鋪）
- pin-rescue/js/main.js｜164｜拔插銷救援：畫面切換（標題、選關、遊戲、結算）、點插銷、存檔、主迴圈
- pin-rescue/js/render.js｜475｜小礦工拔拔樂：畫面（Canvas 2D，A. 冒險漫畫風）
- pin-rescue/js/sim.js｜315｜拔插銷救援：遊戲邏輯（純計算，不碰畫面；node 可直接測）
- pin-rescue/js/theme.js｜450｜小礦工拔拔樂：主題素材——A. 冒險漫畫風（使用者 12-14 選定：「選A」）

### `runner/`

- runner/style.css｜79｜（無說明）

### `runner/js/`

- runner/js/art.js｜115｜公路小隊：道具與場景美術＋烘焙（角色本身在 chars.js，要換角色只換那個檔）
- runner/js/audio.js｜91｜公路小隊：音效（WebAudio 即時合成，不用音檔，沒有授權問題；iOS 要使用者點一下才會出聲）
- runner/js/chars.js｜178｜公路小隊：角色 SVG（照 spell-xmas 的可愛規則：粗描邊、平塗＋一筆高光＋腮紅、頭大身小、眼睛偏低、嘴小）
- runner/js/level.js｜106｜公路小隊：關卡產生（純邏輯，不碰 DOM；node 測試也會載入）
- runner/js/main.js｜310｜公路小隊：畫面切換、輸入、存檔、商店、主迴圈
- runner/js/render.js｜481｜公路小隊：畫面（canvas 2D 透視公路 + 烘焙好的角色圖）
- runner/js/sim.js｜292｜公路小隊：遊戲邏輯（純邏輯，不碰 DOM；畫面與音效只讀 state 和 events）
- runner/js/tilt.js｜64｜公路小隊：傾斜手機控制（DeviceOrientation）

### `shared/`

- shared/save.js｜127｜mini-arcade 共用存檔模組（localStorage，每款遊戲自己的前綴）
- shared/sound.js｜131｜共用聲音核心（三款遊戲都用）：AudioContext、音量、壓縮器、背景音樂、防爆音
- shared/update.js｜26｜自動檢查新版（所有遊戲共用）

### `three-doors/`

- three-doors/style.css｜77｜古宅三扇門：畫面版型（HUD、限時條、標題、選關、結算），月夜古宅漫畫風：深紫底、粗深紫線、硬陰影、奶油色紙卡

### `three-doors/js/`

- three-doors/js/audio.js｜51｜古宅三扇門：音效（WebAudio 即時合成；聲音核心、背景音樂、防爆音在 shared/sound.js）
- three-doors/js/draw.js｜165｜古宅三扇門：角色與道具畫法（月夜古宅漫畫風：粗深紫線、硬投影、誇張表情）：主角、怪物、鯊魚、寶箱、門、線索
- three-doors/js/levels.js｜34｜古宅三扇門：關卡資料。字母＝門後的東西：f 火、w 淹水鯊魚、m 醒著的怪物、p 大洞、g 寶藏、z 打呼的怪物（安全）、e 空走廊（安全）
- three-doors/js/main.js｜166｜古宅三扇門：畫面切換（標題、選關、遊戲、結算）、點門、限時條、存檔、主迴圈
- three-doors/js/render.js｜297｜古宅三扇門：畫面（背景先畫成底圖、門與線索動畫、開門後的各種下場、門牌與熄燈、轉場、點門判斷）
- three-doors/js/sim.js｜83｜古宅三扇門：規則核心（純邏輯，瀏覽器與 node 測試共用）：一關幾道門、選門結果、限時、門牌真假推理、星數、唯一解檢查

### `tools/`

- tools/ant-levels.js｜17｜螞蟻大遠征平衡檢查：每關跑三種機器人，印出結果與剩幾隻
- tools/app-list.js｜49｜「我的 App 清單」頁（使用者的 claude.ai 私人頁）：從 launch.js 的現況產生，內容不用手寫｜entry, page
- tools/app-site.js｜166｜開發人員網站 https://apps.leilab.dev ：首頁與每款 App 的隱私權政策都由這支產生，不要手改 games/leilab-apps 裡…｜render, policy, load, files, build, check
- tools/bgm-loopcut.py｜37｜背景音樂循環段：找節拍對齊、接縫最像的一段（至少 55 秒），切出來並在接縫做 40ms 交叉淡化；由 tools/make-bgm.sh 呼叫｜feat
- tools/bump.js｜23｜升一款遊戲的版號：index.html 所有 ?v=、main.js 的 BUILD、version.json 一起改
- tools/bundle-check.js｜54｜上架標準：正式版一定要壓縮混淆，而且帶著對照檔（使用者 2026-12-27）。看成品 aab，不看設定檔怎麼寫｜renamed, judge, signer, certs, check
- tools/cannon-levels.js｜15｜玩具砲台關卡檢查：三種機器人（追最划算的門／一直射中間／對著壞門）各打一次，印結果、秒數、剩彈、人數高峰（調關卡用）｜run
- tools/check-bgm.js｜28｜實測背景音樂：用假網址把 repo 當網站（file:// 不放音樂），點一下後 bgm 要解碼完成並循環
- tools/check-doodle-menu.js｜42｜塗鴉守衛隊蓋塔選單檢查（使用者 12-15：「手機觸控點建築…常常輕觸一下就按到選單，很難控制」）
- tools/check-runner-tilt.js｜55｜公路小隊：傾斜操控＋存檔 v1→v2 升級的瀏覽器檢查（手機尺寸、觸控）
- tools/check-sound.js｜39｜瀏覽器實測聲音核心（shared/sound.js）：點畫面後聲音系統在跑；暫停（模擬鎖屏/切 App）時 live() 要是 false（不排音效）；
- tools/check-update.js｜29｜實測「自動檢查新版」：用假網址把 repo 當網站，version.json 回比頁面新的版號，
- tools/deps-check.py｜222｜開源套件安全檢查：python3 -I tools/deps-check.py [app-files|app-alarm|…]，不帶參數＝全部 App。不合就…｜http, gradle, npm, licence, npm_licences, verdict +6
- tools/doodle-levels.js｜13｜塗鴉守衛隊平衡檢查：每關跑三種機器人，印出剩幾條命、花多久
- tools/games.js｜53｜上架遊戲總覽：games/ 底下每個 game-*、app-* repo 的狀態。
- tools/launch.js｜148｜上架走到哪、下一步誰做：每次都從檔案、線上網站、Google Play 現況算出來，不靠記憶｜listing, images, wordy, table
- tools/make-bgm.sh｜37｜把素材工廠交來的一首 FLAC 做成遊戲 BGM：交付登記（aimm deliver，帶 usage 標記）→ 照節拍切循環段 → 壓到 -28 LUFS 轉…
- tools/pace.js｜24｜正式版不要更新太密：距離上次推到正式版不到 14 天就擋（play-api.js promote 會看）｜early, record, opened
- tools/parking-levels.js｜25｜叭叭停車場關卡檢查：每關的車數、要分幾波、一開始能直接開走幾台、亂點平均撞幾次｜randomBumps
- tools/pin-levels.js｜52｜除錯用：看拔插銷救援的關卡（純 node、不開伺服器）｜png, draw
- tools/play-ant-march.js｜59｜螞蟻大遠征瀏覽器實測：手機尺寸，用真的按住拖曳。第 1 關照最佳走法拖過去要贏三星；第 3 關一直不動（走右邊）要輸；
- tools/play-api.js｜114｜Google Play 上傳工具（服務帳號 play-upload，金鑰在 ~/.android-keys/play-upload.json，內容不印、不進 …｜login, planPromote
- tools/play-cat-guard.js｜76｜黑貓保衛戰瀏覽器實測：手機尺寸 390x844、觸控。用真的滑鼠拖曳畫出第 1 關解法，等過關，檢查存檔、主控台錯誤；再畫一關岩漿關截圖。｜drawSolution
- tools/play-chalk-home.js｜60｜粉筆放學路瀏覽器實測：手機尺寸，用真的手指拖曳畫線。第 1 關一次過三星；第 4 關先畫直線相撞、再只重畫一條過關（兩星）；
- tools/play-doodle-guard.js｜72｜塗鴉守衛隊瀏覽器實測：手機尺寸、用真的點擊。第 1 關點空位蓋鉛筆塔、按出兵、升級，加速打完要三星；
- tools/play-fish-tank.js｜34｜小小水族箱瀏覽器實測：真的用觸控撒飼料、劃水、停住、切日夜、暫停、靜音、轉向，三種尺寸 console 0 錯誤，量每格時間
- tools/play-honk-parking.js｜45｜叭叭停車場瀏覽器實測：手機尺寸，用真的點擊（點車子所在的格子）過第 1 關三星、第 8 關故意撞一次與叫醒睡車、存檔、fps
- tools/play-jelly-shop.js｜92｜果凍點心舖瀏覽器實測：手機 390x844。真的用手指拖曳搖桿走一段，再用機器人快轉幾分鐘，截圖、檢查存檔與主控台錯誤。
- tools/play-last-pass.js｜25｜一夫當關瀏覽器實測：手機尺寸，真的用指標按住拖曳打完一局（贏），再不動一局（輸），換三個陣營、暫停、存檔、每秒幾格
- tools/play-paper-tower.js｜67｜紙塔大胃王瀏覽器實測：手機尺寸開遊戲，真的用指標拖主角玩第 1 關、第 4 關照最佳順序三星、拖到大敵人會輸、存檔、fps
- tools/play-pin-rescue.js｜47｜拔插銷救援瀏覽器實測：手機尺寸開遊戲、真的點插銷玩第 1 關到過關、看第 3 關水碰岩漿、失敗畫面、存檔。
- tools/play-runner.js｜71｜公路小隊瀏覽器實測：手機尺寸 390x844、觸控，自動玩完第 1 關，檢查角色圖、存檔、主控台錯誤。
- tools/play-status.js｜19｜商店上實際看得到哪一版：node tools/play-status.js 看 games/ 每個 App 的 Google Play 公開頁（套件名讀各款的…
- tools/play-three-doors.js｜61｜古宅三扇門瀏覽器實測：手機尺寸開遊戲，真的點門：第 1 關選對、第 1 關選錯（火）、第 7 關連過兩道門、第 9 關熄燈門牌、第 10 關限時到、每種門後的…
- tools/play-toy-cannon.js｜54｜玩具砲台大進擊瀏覽器實測：手機尺寸，真的用指標按住拖曳（追最划算的門）打第 1、第 8 關，鬆手停火、紅兵攻到砲台會輸、存檔、fps
- tools/play-window-garden.js｜36｜窗邊一盆瀏覽器實測：真的用觸控種一顆、按住澆水、滑葉子、拖太陽、拉窗簾、換時段、暫停、開花、再種，並量每格時間
- tools/product-status.js｜36｜把每款 App 的現況寫給 hub「產品」頁：node tools/product-status.js [--check] （--check 只檢查格式不寫入）｜product
- tools/quiet.sh｜11｜吃 CPU 的指令（測試、量難度、建置、模擬器測試）一律用這支跑：全機一次只跑一支、優先權最低、每支最多 3 個程序
- tools/route-levels.js｜49｜粉筆放學路關卡檢查：每關的 sol 能不能過、全部畫直線會怎樣（應該要失敗）｜runSubset, candidates, solve
- tools/serve-games.py｜69｜上架前遊戲的試玩伺服器：只聽 127.0.0.1，手機經 Tailscale 連。｜games, Handler, title, Server
- tools/serve-games.sh｜15｜上架前遊戲試玩網址。用法：tools/serve-games.sh start | stop | status
- tools/shoot-covers.js｜169｜大廳封面截圖：每款遊戲開一個代表性的遊戲畫面，截一塊存成 <slug>/cover.jpg（大廳卡片用）。
- tools/store-page.js｜55｜商店頁（名稱、說明、圖、聯絡方式）：本機 docs/store-listing.md、store/out 跟 Google Play 後台差在哪；play-a…｜local, diff, apply, formsLeft
- tools/tested.js｜22｜這一版該測的都測完了沒：沒測完不能推到正式版（launch.js 與 play-api.js promote 都會看）｜left, check
- tools/tower-levels.js｜9｜紙塔大胃王關卡檢查：每關能不能贏、最高戰力、最佳順序、貪心玩法拿幾星（調關卡用）

### `tools/app-site/`

- tools/app-site/home.css｜40｜（無說明）

### `toy-cannon/`

- toy-cannon/style.css｜78｜玩具砲台大進擊：畫面版型（HUD、標題、選關、結算），玩具桌遊風：木頭色、圓角塑膠按鈕、粗邊

### `toy-cannon/js/`

- toy-cannon/js/audio.js｜52｜玩具砲台大進擊：音效（WebAudio 即時合成；聲音核心、背景音樂、防爆音在 shared/sound.js）
- toy-cannon/js/draw.js｜138｜玩具砲台大進擊：畫法（玩具桌遊風：塑膠亮面小兵、木頭積木城堡、塑膠拱門、綠色絨布棋盤），含國王與小隊長的表情
- toy-cannon/js/levels.js｜25｜玩具砲台大進擊：關卡資料。gates：y 高度、cx 中心、w 寬、op（x 乘、+ 加、- 吃掉小兵的壞門，n 吃幾個就壞）、amp/spd/ph 左右移動
- toy-cannon/js/main.js｜150｜玩具砲台大進擊：畫面切換（標題、選關、遊戲、結算）、按住拖曳瞄準發射、存檔、主迴圈
- toy-cannon/js/render.js｜120｜玩具砲台大進擊：畫面（棋盤底圖、小兵先畫成小圖、門、積木城堡與國王、砲台與小隊長、碰撞小煙、城堡倒塌）
- toy-cannon/js/sim.js｜121｜玩具砲台大進擊：遊戲邏輯（純邏輯，瀏覽器與 node 測試共用）：砲台射小兵、穿過倍增門變多、跟紅兵互撞、推倒城堡

### `window-garden/`

- window-garden/style.css｜46｜窗邊一盆：畫面版型（直排標題、右上時段鈕、左上暫停、下方一句提示、暫停卡）

### `window-garden/js/`

- window-garden/js/audio.js｜36｜窗邊一盆：輕柔音效（WebAudio 即時合成；聲音核心、防爆音在 shared/sound.js）
- window-garden/js/gl.js｜53｜窗邊一盆：WebGL2 小工具（程式、網格、畫布、矩陣）。不懂遊戲，只管跟顯示卡講話
- window-garden/js/grow.js｜39｜窗邊一盆：養成規則（純邏輯，node 可測）。水、光 → 長多快、垂不垂、往哪邊彎。植物不會死，缺水只會垂下來、停止生長
- window-garden/js/input.js｜25｜窗邊一盆：手勢。按下去先看按在哪：太陽 → 拖光；窗簾 → 拉窗簾；其他地方：滑動＝撥葉子、停住不動＝澆水（澆水時手指可以帶著壺走）
- window-garden/js/main.js｜103｜窗邊一盆：流程（標題 → 種下 → 長大 → 開花 → 再種）、手勢接到植物與光、提示字、主迴圈、掉幀自動降畫質
- window-garden/js/mats-plant.js｜78｜窗邊一盆：植物的材質 shader：葉與花瓣（逆光透光、葉脈、邊緣）、莖、顆粒（土粒、花藥、種子）、水珠
- window-garden/js/mats-room.js｜104｜窗邊一盆：場景的材質 shader：窗外散景、窗簾、木窗台、陶盆與底盤的釉、土、澆水壺、光塵、水流
- window-garden/js/plant.js｜132｜窗邊一盆：植物的基因與長相（純邏輯，node 可測）。種子碼 → 基因；基因＋生長進度 g → 莖的曲線、每片葉子花瓣的姿勢
- window-garden/js/post.js｜30｜窗邊一盆：後製：光束、柔光暈（bloom）、調色、暗角、細顆粒
- window-garden/js/quality.js｜20｜窗邊一盆：掉幀自動降畫質的判斷（純邏輯，node 可測）。餵每格毫秒，回傳要不要換級數
- window-garden/js/render.js｜89｜窗邊一盆：畫面總管：鏡頭、陰影、各層順序、自動降畫質。只讀局面，不改規則
- window-garden/js/shaders.js｜87｜窗邊一盆：共用 shader 片段（雜訊、陽光與窗簾、軟陰影、環境光、彎曲薄片公式）與開場一次烘好的貼圖（葉脈、花瓣、木紋、雜訊）
- window-garden/js/shapes.js｜40｜窗邊一盆：網格形狀（手拉坯盆、底盤、土面、窗台、澆水壺、管子、球、薄片格）。只產生頂點，不管材質
- window-garden/js/sky.js｜14｜窗邊一盆：白天／黃昏／夜晚的光與窗外顏色表（線性色）。切換時整張表慢慢混過去
- window-garden/js/water.js｜113｜窗邊一盆：水。澆水壺跟著手指、水絲往下落（打到葉子就斷在葉子上）、葉上水珠會變大滑落、滴到窗台留下濕印、開花時的花粉光點

## 缺檔頭說明（4）

- cat-guard/style.css
- jelly-shop/style.css
- runner/style.css
- tools/app-site/home.css
