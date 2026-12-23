// A self-contained excerpt from the team's PANELROAM course demonstration.
(() => {
  'use strict';
  const t = (zh, en) => document.documentElement.lang === 'en' ? en : zh;
  const project = {
    slug: 'panelroam',
    title: 'PANELROAM',
    type: t('双人课程项目', 'Two-person project'),
    time: t('2026 秋', 'Fall 2026'),
    role: t('命名、视觉风格、榜单与翻页测试', 'Naming, visual direction and chart testing'),
    tools: 'Vue 3 · TypeScript · FastAPI · SQLite',
    image: 'assets/panelroam.svg',
    caption: t('PANELROAM · 半格胶片，半页漫画', 'PANELROAM · Half film, half ink'),
    line: t('追完动画，再顺手翻到漫画那一页。', 'From the anime to the manga, in one turn.'),
    tabs: t(['杂志封面', '两张书签', '第 13 名'], ['Cover', 'Bookmarks', 'No. 13']),
    parts: t([
      ['把动画和漫画装进一本杂志',
        '一季动画追完了，还想接着看。我和同学在 ECE 590K 课上做了一本中英双语的动漫杂志，方便读者从动画那一页，找到同一部作品的漫画。',
        '我选了纸本杂志的版式，取名 PANELROAM。首页给动画和漫画各留了一排封面，没想好看什么时也能随手翻翻。我们用 Codex 辅助开发和测试。'],
      ['同一个故事，两张书签',
        '拿《葬送的芙莉莲》来说。动画页里能看制作公司和集数，顺着「系列关系」点进漫画页，就能查作者和出版信息。',
        '这两页可以分别收藏。比如给动画留一句「下次重听片尾曲」，给漫画记一句「接着读第 2 话」。下次用同一个浏览器打开，两张书签上各自的备注都还在。'],
      ['8.7 分，怎么排在 8.3 分后面？',
        '测试翻页时，我会看第二页能不能接上第一页。课程演示里，我们选了奇幻漫画，翻过去从第 13 名开始。往后再看三格，第 16 名的评分反而更高。',
        '原来这张榜看的是有多少人把作品加进了清单。我核对了榜单上的用词，也检查了翻页后有没有保留题材和排序。试试把这六部漫画按评分重排。'],
    ], [
      ['A magazine for anime and manga',
        'The season is over, but you’d like to keep reading. A classmate and I made a bilingual magazine for ECE 590K that lets you go from an anime listing to its manga.',
        'I named it PANELROAM and chose the look of a print magazine. Our front page has a row of covers for each medium, so you can browse without a title in mind. We used Codex to help build and test the site.'],
      ['One story, two bookmarks',
        'Take Frieren. The anime page lists the studio and episode count. Follow the link under Series relations to the manga and you can look up the creators and publication details.',
        'Save both editions and leave a different note on each. Maybe “Play the ending song again” on the anime and “Pick up at chapter 2” on the manga. Reopen the same browser and both notes are there.'],
      ['Why does 8.7 come after 8.3?',
        'When I tested the charts, I checked that page two picked up where page one left off. In our demo the fantasy manga chart resumes at No. 13. Three places down, No. 16 has the higher score.',
        'This chart counts how many people added each title to their list. I checked the labels and made sure each page kept the genre and sort order. Open the chart to try sorting these six by score.'],
    ]),
  };

  const reel = `<svg viewBox="0 0 100 100" aria-hidden="true" fill="currentColor">
    <path d="M46 87H98V92H46Z"/><circle cx="46" cy="49" r="43"/>
    <g fill="var(--leaf)">
      <circle cx="46" cy="49" r="5"/><circle cx="46" cy="24" r="10"/>
      <circle cx="68" cy="37" r="10"/><circle cx="68" cy="62" r="10"/>
      <circle cx="46" cy="74" r="10"/><circle cx="24" cy="62" r="10"/><circle cx="24" cy="37" r="10"/>
    </g></svg>`;
  const nib = `<svg viewBox="0 0 100 100" aria-hidden="true" fill="currentColor">
    <path d="M5 95Q56 70 74 71L82 51 49 18 29 26Q30 48 5 95ZM50 12L62 0 100 38 88 50Z"/>
    <path d="M3 97L44 56" stroke="var(--leaf)" stroke-width="4"/><circle cx="44" cy="56" r="8" fill="var(--leaf)"/>
    </svg>`;
  const bookmark = (icon, media, id, note) => `<div class="pr-ticket">
    ${icon}<strong>${media}</strong><span>MAL · ${id}</span><i>${note}</i></div>`;

  // Visible positions, MAL members and scores in docs/course-demo/panelroam-workflow.mp4 at 00:42.
  // These six stay local. Their printed ranks always refer to the original members chart.
  const rows = [
    [13, 231595, 8.3], [14, 218137, 8.1], [15, 216774, 8.3],
    [16, 211789, 8.7], [17, 201804, 8.3], [18, 198072, 7.6],
  ];
  const listCount = n => n.toLocaleString('en-US');
  const medal = ([rank, members, score]) => `<div class="pr-medal">
    <strong>${rank}</strong><span>★ ${score}</span><i>${listCount(members)}</i></div>`;

  const boards = [
    [
      `<div class="plate pr-board pr-bookmarks">
        <small>PANELROAM　 /　 02</small><b>${t('葬送的芙莉莲', 'Frieren')}</b>
        <div class="pr-pair">
          ${bookmark(reel, t('动画', 'Anime'), 52991, t('重听片尾曲', 'Replay the ending song'))}
          ${bookmark(nib, t('漫画', 'Manga'), 126287, t('接着读第 2 话', 'Start chapter 2'))}
        </div>
        <small>${t('私人备注示例', 'Sample private notes')}</small>
      </div>`,
      t('同一部作品，两条独立的收藏记录', 'Two saved entries with separate notes'),
    ],
    [
      `<div class="plate pr-board pr-chart">
        <small>PANELROAM　 /　 03</small>
        <b>${t('奇幻漫画关注榜', 'Fantasy manga')}</b>
        <div class="pr-duel">${medal(rows[0])}${medal(rows[3])}</div>
        <small>${t('名次　/　评分　/　加入清单人数', 'Rank　/　Score　/　MAL members')}</small>
      </div>`,
      t('课程演示 · 第二页的两部漫画', 'Course demo · Two entries on page two'),
    ],
  ];

  function chart(choice) {
    const byScore = choice === 1;
    const ordered = byScore ? [...rows].sort((a,b) => b[2]-a[2] || a[0]-b[0]) : rows;
    const previous = Array.from(document.querySelectorAll('.x-figure .pr-row'), el => +el.dataset.rank);
    const shift = (rank, index) => previous.length ? (previous.indexOf(rank)-index)*100 : 0;
    const note = byScore
      ? t('只比较演示里的这六部，原榜第 16 名的 8.7 分排到了最前面。三部 8.3 分的漫画保留了原来的先后顺序。',
          'Among these six, No. 16 moves to the top with 8.7. The three titles tied at 8.3 keep their original order.')
      : t('把第 13 名加入清单的读者，比第 16 名多了 19,806 人。这张榜上的人数来自 MyAnimeList。',
          'No. 13 was on 19,806 more lists than No. 16. This chart counts MyAnimeList members who added each manga to a list.');
    return `<div role="table" aria-label="${t('奇幻漫画榜', 'Fantasy manga ranking')}" class="pr-proof${byScore?' pr-scores':''}">
        <div class="pr-heading" role="row">
          <span role="columnheader">${t('原榜名次','Original rank')}</span>
          <span role="columnheader" aria-sort="${byScore?'none':'descending'}">${t('加入清单人数','MAL members')}</span>
          <span role="columnheader" aria-sort="${byScore?'descending':'none'}">${t('评分','Score')}</span>
        </div>
        ${ordered.map(([rank,members,score],i)=>`<div role="row" class="pr-row" data-rank="${rank}" style="--start:${shift(rank,i)}%">
          <span role="rowheader">${rank}</span><span role="cell">${listCount(members)}</span><span role="cell">${score}</span>
        </div>`).join('')}
      </div><div class="x-comment">${note}</div>`;
  }

  const exhibit = [
    t('试读奇幻漫画榜', 'Open manga chart'),
    t('奇幻漫画榜的第二页', 'Page two of the fantasy manga chart'),
    t('PANELROAM　/　课程演示 00:42 · 节选', 'PANELROAM　/　Demo excerpt at 00:42'),
    [[t('按关注人数', 'By members')], [t('按评分', 'By score')]],
    chart,
  ];
  window.panelroam = { project, boards, exhibit };
})();
