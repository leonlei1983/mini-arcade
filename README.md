# mini-arcade 小遊戲大廳

把看到的有趣玩法做成網頁版原創小遊戲，收在同一個大廳。純靜態網頁，放在 GitHub Pages：https://leonlei1983.github.io/mini-arcade/。

## 怎麼跑（本機）
```bash
/Users/leon.lei/workspace/mini-arcade/run.sh start    # http://127.0.0.1:8945/
/Users/leon.lei/workspace/mini-arcade/run.sh open runner/
/Users/leon.lei/workspace/mini-arcade/run.sh test     # node 測試
/Users/leon.lei/workspace/mini-arcade/run.sh stop
```

## 目錄
| 路徑 | 內容 |
|---|---|
| `index.html`、`games.js` | 大廳首頁與遊戲清單 |
| `<slug>/` | 每款遊戲一個資料夾（例 `runner/`） |
| `shared/save.js` | 共用存檔（localStorage、版本號、升級備份、多分頁、進度碼） |
| `tests/` | node 測試（`run.sh test`） |
| `tools/serve.py` | 本機預覽伺服器（只聽 127.0.0.1、擋隱藏目錄、no-cache） |
| `docs/` | 設計文件、預覽牆 |
| `refs/` | 使用者分享的參考影片（**不進 git**） |

## 遊戲
| slug | 名稱 | 狀態 |
|---|---|---|
| `runner` | 公路小隊（跑酷射擊） | 製作中 |

## 資料
- 存檔只在玩家瀏覽器的 localStorage，key 是 `mini-arcade.<slug>.save`；升級前備份在 `mini-arcade.<slug>.backup.v<舊版>`。
- 沒有伺服器、不收任何資料。

## 授權表
| 項目 | 用途 | 授權 | 可商用 |
|---|---|---|---|
| （目前無外部套件或素材） | | | |
