(() => {
  const page = document.querySelector('#design-content');
  const list = page.querySelector('#social-list');
  const reader = page.querySelector('.social-reader');
  const stage = page.querySelector('.design-stage');
  const headings = ['项目背景', '内容洞察', '策略拆解', '执行过程', '数据表现', '复盘思考'];
  const cases = [
    {
      title: '《燕云十六声》无名春山地图攻略',
      tags: '20,630 浏览 · 957 点赞 · 381 收藏 · 46 评论',
      image: './assets/wuming-chunshan-note-thumb.webp',
      detailImage: './assets/wuming-chunshan-note-detail.webp',
      alt: '桑榆村探索路线与点位地图',
      headings: ['时效性', '差异性'],
      sections: [
        '紧抓新副本上线的流量窗口，快速满足玩家的攻略需求。',
        '同类地图都是手绘，导致辨识度非常低。因此采用印刷体标注与颜色分类，提升地图可读性及查阅效率。'
      ]
    },
    {
      title: '《燕云十六声》孤云门派话题创作',
      tags: '18,358 浏览 · 937 点赞 · 63 收藏 · 134 评论',
      image: './assets/guyun-note-thumb.webp',
      detailImage: './assets/guyun-note.jpg',
      alt: '孤云其实是修仙，归隐就是入魔道了。小红书笔记截图',
      headings: ['时效性', '封面排版'],
      sections: [
        '紧抓孤云门派归隐机制上线的热点，结合玩家真实体验，以幽默调侃引发共鸣与讨论。',
        '采用极简白底大字排版，以“孤云”“归隐”“魔道”三个关键词吸引读者眼球。'
      ]
    }
  ];

  function cover(index) {
    const repeat = (n, draw) => Array.from({length:n}, (_,i) => draw(i)).join('');
    const art = [
      repeat(13, i => `<ellipse cx="160" cy="100" rx="134" ry="42" transform="rotate(${i*14} 160 100)"/>`),
      repeat(24, i => `<path d="M${i*14} 200 Q${i*6} ${i*10} ${320-i*13} 0"/>`),
      repeat(15, i => `<rect x="${i*9}" y="${i*6}" width="${320-i*18}" height="${200-i*12}" transform="rotate(${i*3} 160 100)"/>`)
    ];
    return `<span class="social-art" aria-hidden="true"><svg viewBox="0 0 320 200">
      <rect width="320" height="200" fill="${['#123fcd','#e6e8ef','#0c1a45'][index]}"/>
      <g fill="none" stroke="${index === 1 ? '#002fa7' : '#eef2ff'}" stroke-width="1.6">${art[index]}</g>
    </svg></span>`;
  }

  cases.forEach((item, i) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'social-row';
    row.setAttribute('aria-haspopup', 'dialog');
    const tags = item.image
      ? item.tags.replace(/[\d,]+/g, '<strong class="social-metric">$&</strong>')
      : '示例　/　' + item.tags;
    const art = item.image
      ? '<span class="social-art social-map"><img loading=lazy decoding=async src="' + item.image + '" alt="' + item.alt + '"></span>'
      : cover(i);
    row.innerHTML = `<small>0${i+1}</small><span><b>${item.title}</b><small>${tags}</small></span>${art}<i aria-hidden="true">↗</i>`;
    row.onclick = () => {
      const detailArt = item.image
        ? '<span class="social-art social-map"><img src="' + item.detailImage + '" alt="' + item.alt + '" width="1152" height="2520" decoding="async" fetchpriority="high"></span>'
        : art;
      reader.querySelector('article').innerHTML = `<small>${tags}</small>
        <h2 id="case-title">${item.title}</h2>${detailArt}` +
        item.sections.map((copy,j) => `<h3>0${j+1}　${(item.headings || headings)[j]}</h3><p>${copy}</p>`).join('');
      reader.showModal();
      reader.scrollTop = 0;
    };
    list.append(row);
  });

  let warmed = false;
  window.addEventListener('siteprojectopen', event => {
    if (event.detail.item !== '03' || warmed) return;
    warmed = true;
    for (const item of cases) {
      if (!item.detailImage) continue;
      const img = new Image();
      img.fetchPriority = 'low';
      img.src = item.detailImage;
    }
  });
  window.addEventListener('sitepagechange', () => { if (page.hidden) reader.close(); });
})();
