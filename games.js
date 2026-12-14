// 大廳遊戲清單：新增一款遊戲 = 在這裡加一筆 + 建一個子資料夾。
// status: 'play'（可以玩）| 'soon'（製作中，卡片不能點）
// cover: 封面截圖（能玩的遊戲必填，tests/lobby.test.js 會擋；用 node tools/shoot-covers.js <slug> 截）
window.ARCADE_GAMES = [
  {
    slug: 'runner',
    title: '公路小隊',
    desc: '小隊沿著棧橋衝刺、自動開火，穿過加減門壯大隊伍，打倒終點的紫帽將軍。',
    tags: ['跑酷', '射擊', '人數門'],
    color: '#2f7cf6',
    status: 'play',
    cover: 'runner/cover.jpg?v=1',
  },
  {
    slug: 'cat-guard',
    title: '黑貓保衛戰',
    desc: '畫一條線把黑貓罩起來，擋住蜂窩飛出來的蜜蜂，撐過倒數就過關。墨水用越少星星越多。',
    tags: ['畫線', '物理', '解謎'],
    color: '#ff6b9a',
    status: 'play',
    cover: 'cat-guard/cover.jpg?v=2',
  },
  {
    slug: 'jelly-shop',
    title: '果凍點心舖',
    desc: '出門敲果凍史萊姆，把果凍做成布丁賣給小動物，賺金幣解鎖砲塔、幫手兔，把小店越開越大。',
    tags: ['經營', '收集', '放置'],
    color: '#ff8fb8',
    status: 'play',
    cover: 'jelly-shop/cover.jpg?v=1',
  },
  {
    slug: 'white-cell',
    title: '白血球出動',
    desc: '圓滾滾的白血球被細菌大軍包圍！攻擊全自動，你只管走位撿能量升級，武器越疊越多，一圈一圈清掉幾百隻細菌，打倒病毒王。',
    tags: ['割草', '自動攻擊', '升級'],
    color: '#3fbf7f',
    status: 'play',
    cover: 'white-cell/cover.jpg?v=1',
  },
  {
    slug: 'pin-rescue',
    title: '拔插銷救援',
    desc: '地底藏寶洞裡，金幣、水、岩漿被一根根金插銷擋著。拔對順序，讓寶藏落到冒險家手上；拔錯了，岩漿就往他頭上倒！',
    tags: ['解謎', '物理', '拔插銷'],
    color: '#ff5a24',
    status: 'play',
    cover: 'pin-rescue/cover.jpg?v=1',
  },
  {
    slug: 'paper-tower',
    title: '紙塔大胃王',
    desc: '紙片做的小塔裡住滿了有數字的怪物。把主角拖到比自己小的敵人身上一口吃掉，戰力越吃越大；藥水、寶劍什麼時候拿最划算？想好順序，吃光整座塔！',
    tags: ['解謎', '算數', '拖曳'],
    color: '#ef7f6c',
    status: 'play',
    cover: 'paper-tower/cover.jpg?v=1',
  },
];
