(function(){
"use strict";

/* Miu's Japanese copy edits for the business overview, channels, audience and pricing. */
function applyFront(root) {
  const doc = root.nodeType === 9 ? root : root.ownerDocument;
  if (doc.documentElement.lang !== 'ja') return;
  const svgNS = 'http://www.w3.org/2000/svg';
  const type = '"Review Noto Sans JP","Noto Sans JP","Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
  const logo = './assets/wordmark.png';
  function svgNode(name, attrs, value) {
    const node = doc.createElementNS(svgNS, name);
    for (const [key,val] of Object.entries(attrs)) node.setAttribute(key, val);
    if (value) node.textContent = value;
    return node;
  }
  function overlay(parent, id, label) {
    if (!parent || parent.querySelector('[data-miu-art="'+id+'"]')) return;
    const svg = svgNode('svg', {
      'data-miu-art':id,viewBox:'0 0 1008 567',role:'img',
      'aria-label':label, 'font-family':type,focusable:'false',
      style:'position:absolute;display:block;inset:0;width:100%;height:100%;pointer-events:none'
    });
    parent.append(svg);
    return svg;
  }
  function rect(x,y,width,height) {return svgNode('rect',{x,y,width,height,fill:'#000'});}
  function line(x,y,copy,size,color,weight=400,anchor='start') {
    return svgNode('text',{x,y,'font-size':size,fill:color,'font-weight':weight,'text-anchor':anchor},copy);
  }
  function wordmark(x,y,width) {return svgNode('image',{href:logo,x,y,width,height:width*213/1123});}
  const scope = doc.getElementById('slide-5');
  const intro = 'は、オンラインとオフラインでブランドと人が出会う場をつくります。';
  if (scope) {
    const heading = scope.querySelector('.scope-revised .owned-heading h2');
    if (heading && ['BUSINESS SCOPE','事業領域'].includes(heading.textContent.trim())) heading.textContent = 'メディア＆コマース';
    const sub = scope.querySelector('.scope-revised .owned-heading p');
    if (sub && !sub.hasAttribute('data-miu-front-intro')) {
      const mark = doc.createElement('img');
      mark.src=logo; mark.alt='1%CLUB';
      mark.style.cssText='display:inline-block;height:.77em;width:auto;max-width:none;vertical-align:baseline;margin-right:.06em';
      sub.replaceChildren(mark, doc.createTextNode(intro));
      sub.setAttribute('data-miu-front-intro','');
    }
    if (scope.querySelector('img.scope-original')) {
      const art = overlay(scope,'scope','メディア＆コマース。1%CLUB'+intro);
      if (art) art.append(rect(21,76,475,46),line(28,105,'メディア＆コマース',22,'#a2acb3',650),
        rect(512,90,475,40),wordmark(517,98,40),line(559,107,intro,10,'#d4d8da'));
    }
    if (scope.dataset.title==='BUSINESS SCOPE' || scope.dataset.title==='事業領域') scope.dataset.title='メディア＆コマース';
  }
  const channels=doc.getElementById('slide-6');
  if(channels) {
    const art=overlay(channels.querySelector('.rv-profile-art'),'profiles','1%CLUB Japan。ラグジュアリーな暮らしに関心を持つ日本在住の方に向けて発信。MyFirstKorea。');
    if(art) art.append(rect(355,468,303,91),rect(664,468,249,32),
      wordmark(465,482,46),line(514,491,'Japan',11.7,'#f4f4f4',550),
      line(504,517,'ラグジュアリーな暮らしに関心を持つ',9.4,'#b4b8bb',400,'middle'),
      line(504,535,'日本在住の方に向けて発信',9.4,'#b4b8bb',400,'middle'),
      line(785,491,'MyFirstKorea',12,'#f4f4f4',550,'middle'));
    const corrections=new Map([
      ['日本在住の日本語読者','日本在住の読者'],
      ['日本の通販サイトの発売日や特典を案内したいとき','日本の通販サイトでの発売日や特典を案内したいとき'],
      ['デザイナーや職人に哲学と技を語ってもらうとき','デザイナーや職人の哲学と技を紹介したいとき'],
      ['日本で開くポップアップや展示会に人を呼びたいとき','日本で開くポップアップや展示会に人を招きたいとき'],
      ['韓国の店舗限定商品を海外の買い物客に届けたいとき','韓国の店舗限定商品を海外の買い物客に紹介したいとき'],
      ['訪韓客にお店を巡る街歩きを提案したいとき','訪韓客に街歩きでお店を紹介したいとき'],
      ['韓国で暮らす外国人を会員イベントに招きたいとき','韓国在住の外国人を会員向けイベントに招待したいとき'],
      ['韓国の読者に新作コレクションを届けたいとき','韓国の読者に新作コレクションを紹介したいとき'],
      ['新店舗の魅力を伝え、来店につなげたいとき','新店舗の魅力を伝えて来店につなげたいとき'],
      ['限定試乗会や試飲会にお客様を招きたいとき','特別試乗会や試飲会にお客様を招きたいとき'],
      ['宿泊プランやシェフのディナーの予約を募るとき','宿泊プランや特別ディナーの予約につなげたいとき'],
      ['訪韓を計画中の読者にホテルを紹介したいとき','韓国旅行を計画している読者にホテルを紹介したいとき'],
      ['韓国の店舗への行き方や免税手続きを伝えたいとき','韓国の店舗へのアクセスや免税手続きを伝えたいとき'],
    ]);
    for(const node of channels.querySelectorAll('.rv-use-title,.rv-audience')) {
      const fix=corrections.get(node.textContent.trim());
      if(fix) node.textContent=fix;
    }
  }

  for (const item of doc.querySelectorAll('#slide-45 .jp-rate-cards h3,#slide-6 .rv-channel h3')) {
    if (item.textContent.trim() === 'Myfirstkorea') item.textContent='MyFirstKorea';
  }

  const rates=doc.getElementById('slide-84');
  if(rates) {
    const art=overlay(rates.querySelector('.review-artwork'),'rate-name','MyFirstKorea');
    if(art) art.append(rect(363,160,245,36),line(367,189,'MyFirstKorea',18,'#efc751',690));
    const details=rates.querySelector('.jp-price-details');
    if(details) {
      const nodes=doc.createTreeWalker(details,NodeFilter.SHOW_TEXT);
      while(nodes.nextNode()) {
        const n=nodes.currentNode;
        const fixed=n.data.replace(/(?<!@)Myfirstkorea/g,'MyFirstKorea');
        if(fixed!==n.data) n.data=fixed;
      }
    }
  }

  const audience=doc.getElementById('slide-8');
  if (audience) {
    function updateAudience() {
      for(const node of audience.querySelectorAll('.audience-layer text,.audience-note p, .audience-note dt')) {
        const value=node.textContent;
        const edited=value.replace('フォロワー数以外のデータは2026年5月時点のものです。','フォロワー数を除く各種データは、2026年5月時点のものです。')
          .replace(/公式日次集計\s*[·・]\s*(\d{4}年\d{1,2}月\d{1,2}日)/g,'公式アカウントの集計データ（$1時点）');
        if(edited!==value) node.textContent=edited;
      }
    }
    updateAudience();
    if(!audience.miuEditorialObserver) {
      audience.miuEditorialObserver=new MutationObserver(updateAudience);
      audience.miuEditorialObserver.observe(audience,{subtree:true,childList:true,characterData:true});
    }
  }
}

// Miu's Japanese proof, portfolio and services. Use the current cards and their source posts.
function applyMiddle(root) {
  const doc = root.nodeType === 9 ? root : root.ownerDocument;
  const slide = id => root.querySelector('#slide-' + id);
  const text = (el, before, after) => {
    if (el && el.textContent.trim() === before) el.textContent = after;
  };
  const attr = (el, key, before, after) => {
    if (el?.getAttribute(key) === before) el.setAttribute(key, after);
  };
  const originalArt = (el,id) => el?.querySelector('img.flow-image')?.getAttribute('src')?.split('?')[0]?.endsWith('/pages/ja/' + id + '.webp');

  const categoryTitles = {
    57:['ラグジュアリー · 自動車','ラグジュアリー｜自動車'],
    58:['ラグジュアリー · ファッション','ラグジュアリー｜ファッション'],
    59:['ラグジュアリー · ビューティー・ジュエリー','ラグジュアリー｜ビューティー・ジュエリー'],
    60:['ラグジュアリー · インテリア・空間','ラグジュアリー｜インテリア・空間'],
    61:['ラグジュアリー · ホテル・ダイニング','ラグジュアリー｜ホテル・ダイニング'],
    62:['ラグジュアリー · ワイン・スピリッツ','ラグジュアリー｜ワイン・スピリッツ'],
    63:['グローバル · 旅行・訪韓ショッピング','グローバル｜旅行・韓国ショッピング'],
    64:['グローバル · 海外現地取材','グローバル｜海外現地取材 ― 自動車・F1'],
    65:['ウェルネス · Kビューティー · メディカル','ウェルネス｜Kビューティー・メディカル'],
    66:['ブランドキャンペーン · カルチャー・ライフスタイル','ブランドキャンペーン｜カルチャー・ライフスタイル'],
    67:['ブランドキャンペーン · テクノロジー・教育','ブランドキャンペーン｜テクノロジー・教育'],
    68:['グローバル · 海外現地取材','グローバル｜海外現地取材 ― ホテル・リゾート'],
    69:['グローバル · 海外現地取材','グローバル｜海外現地取材 ― ワインとアート'],
    70:['グローバル · ロンドンとパリのアートと食','グローバル｜ロンドンとパリの食とアート'],
    71:['グローバル · クロアチアの島と遺産','グローバル｜クロアチアの島と世界遺産'],
    72:['グローバル · カリフォルニア海岸取材','グローバル｜カリフォルニア沿岸取材']
  };
  for (const [id, [before, after]] of Object.entries(categoryTitles)) {
    const el = slide(id);
    attr(el,'data-title',before,after);
    text(el?.querySelector('.rv-title'),before,after);
  }
  const shopping = {
    '訪韓ショッピング・ポップアップ (グロンドーナ)':'韓国ショッピング・ポップアップ (グロンドーナ)',
    '訪韓ショッピング・店舗オープン (UVU)':'韓国ショッピング・店舗オープン (UVU)'
  };
  slide(63)?.querySelectorAll('.rv-bar').forEach(el => {
    const before = el.textContent.trim();
    if (shopping[before]) text(el,before,shopping[before]);
  });
  const partners = slide(30);
  if (partners) {
    text(partners.querySelector('.fb-partner-lead'),'ブランドの顧客層と目的に合わせて、発信先と参加者を組み合わせます。','ブランドの顧客層や目的に合わせて、最適な発信先と参加者をご提案します。');
    const cards = partners.querySelectorAll('.fb-network-card');
    text(cards[0]?.querySelector('.fb-network-body'),'韓国・日本・海外の読者からターゲットに合う媒体を選び、読者の言語と関心に合わせてコンテンツを制作します。','韓国・日本・海外の読者層に応じた媒体を選び、読者の言語や関心に合わせてコンテンツを制作します。');
    text(cards[1]?.querySelector('.fb-network-body'),'キャンペーンに合う提携媒体を選定し、掲載形式とスケジュールを調整してブランドのコンテンツを配信します。','キャンペーンに適した提携媒体を選び、掲載形式やスケジュールを調整してブランドのコンテンツを配信します。');
    const scope = cards[2]?.querySelector('.fb-network-scope');
    text(scope,'参加者選定 · 招待・出欠管理 · 現場コンテンツ','参加者選定 · 招待・出欠管理 · イベントコンテンツ');
  }
  text(slide(92)?.querySelector('.brand-work-role'),'ブランドローンチの現場紹介','ブランド発表の現地取材');

  const overview = slide(9);
  if (originalArt(overview,'09') && !overview.querySelector('.miu-service-list')) {
    const labels = [
      '写真・映像制作','イベント取材','SNSコンテンツの制作・配信','提携メディア・インフルエンサー',
      'メディア運営代行','ブランドイベントの企画・運営','読者招待イベント・メッセージ広告',
      '海外の方に向けた医療サービスの紹介'
    ];
    const ol = doc.createElement('ol');
    ol.className = 'miu-service-list';
    ol.setAttribute('aria-label','サービス一覧');
    const original = [...overview.querySelectorAll(':scope > .experience-label')];
    labels.forEach((label, index) => {
      const item = doc.createElement('li');
      const existing = (index === 5 || index === 6) ? original[index-5] : null;
      const name = existing ? existing.cloneNode(false) : doc.createElement('span');
      name.className = 'miu-service-name';
      name.textContent = existing?.querySelector('.experience-name')?.textContent.trim() || label;
      item.append(name);
      ol.append(item);
    });
    original.forEach(el=>el.remove());
    const heading = doc.createElement('h2');
    heading.className = 'miu-service-heading';
    heading.textContent = 'サービス一覧';
    overview.append(heading,ol);
  }
  const chapter = slide(110);
  if (chapter) {
    const label = '訪韓客に向けた店舗・医療サービスの紹介';
    const before = '訪韓客・外国人患者の誘致';
    attr(chapter,'data-title',before,label);
    text(chapter.querySelector('.chapter-local'),before,label);
    attr(chapter.querySelector('h2'),'aria-label',before,label);
  }
  const outreach = slide(44);
  if (outreach) {
    const label = '8. 海外の方に向けた店舗・医療サービスの紹介';
    const before = '8. 海外からの患者・来店客の誘致';
    attr(outreach,'data-title',before,label);
    text(outreach.querySelector('.rv-title'),before,label);
  }
  const brand = slide(33)?.querySelector('.brand-overview-art');
  if (originalArt(brand,'33') && !brand.querySelector('.miu-brand-header')) {
    const header = doc.createElement('header');
    header.className = 'miu-brand-header';
    for (const [tag, value] of [
      ['small','BRAND CHANNELS'], ['h2','ブランド公式チャンネルの運営'],
      ['p','ブランド公式のInstagramやアプリで、企画・制作から投稿、日々の運営までを担っています。掲載画像は各チャンネルで実際に公開したコンテンツです。']
    ]) {
      const el = doc.createElement(tag); el.textContent = value; header.append(el);
    }
    brand.append(header);
  }
}

// Keep the observed period, reported amount, exchange basis, tax and linked details intact.
function applyEnd(doc) {
  const copy = new Map([
    ['2026年8月、MyFirstKoreaを通じて来院した2名がTUデンタルで支払った診療費の合計です。','2026年8月にMyFirstKoreaを通じてTUデンタルに来院した患者2名の診療費の合計です。'],
    ['対象業種の例','対象施設・サービスの例'],
    ['すべて税別。円表示の換算基準は1,000韓国ウォン＝100円です。撮影場所・内容、コンテンツの二次利用は個別にご相談ください。','すべて税別。日本円への換算基準は1,000ウォン＝100円です。撮影場所・内容やコンテンツの二次利用については個別にご相談ください。']
  ]);
  for(const node of doc.querySelectorAll('#slide-44 .rv-med-copy p, #slide-44 .rv-med-copy h4, #slide-45 .jp-rate-note')){
    for(const child of node.childNodes){
      if(child.nodeType !== 3) continue;
      const value=child.textContent.trim();
      if(copy.has(value)) child.textContent=child.textContent.replace(value,copy.get(value));
    }
  }
  for(const node of doc.querySelectorAll('a[href*="join/"], #careers-title')){
    if(node.textContent.includes('採用')) {node.lang='ja';node.classList.add('jp-recruit-copy');}
  }
}

const art={
  "3": {
    "src": "./assets/ja-proof-20261130/03-1680.webp",
    "srcset": "./assets/ja-proof-20261130/03-1680.webp 1680w, ./assets/ja-proof-20261130/03-3360.webp 3360w",
    "description": "「人は、想像できないものには憧れない。」 自分は何が好きなのか。そう問いながら、探し続けたことはありませんか。 人は、想像できないものに憧れることはできません。 私たちの選択は、思い描けるものから始まります。 1%CLUBが提案するのは、物質的な豊かさを超えた、 「こんなふうに暮らしたい」と思える新たなライフスタイルです。 これまで知らなかった暮らしの価値観に、 1%CLUBで出会ってください。"
  },
  "4": {
    "src": "./assets/ja-proof-20261130/04-1680.webp",
    "srcset": "./assets/ja-proof-20261130/04-1680.webp 1680w, ./assets/ja-proof-20261130/04-3360.webp 3360w",
    "description": "経済、文化、知識、社会、身体、心理、言語。 これら7つの領域における上位1%のライフスタイルを、 オンラインとオフラインの両面から掘り下げて紹介します。"
  },
  "10": {
    "src": "./assets/ja-proof-20261130/10-1680.webp",
    "srcset": "./assets/ja-proof-20261130/10-1680.webp 1680w, ./assets/ja-proof-20261130/10-3360.webp 3360w",
    "description": "1. 写真・映像制作｜ホテル・VIPイベントの映像"
  },
  "11": {
    "src": "./assets/ja-proof-20261130/11-1680.webp",
    "srcset": "./assets/ja-proof-20261130/11-1680.webp 1680w, ./assets/ja-proof-20261130/11-3360.webp 3360w",
    "description": "1. 写真・映像制作｜広告映像・イベントの記録"
  },
  "12": {
    "src": "./assets/ja-proof-20261130/12-1680.webp",
    "srcset": "./assets/ja-proof-20261130/12-1680.webp 1680w, ./assets/ja-proof-20261130/12-3360.webp 3360w",
    "description": "1. 写真・映像制作｜ファッション・ジュエリー・ビューティー"
  },
  "13": {
    "src": "./assets/ja-proof-20261130/13-1680.webp",
    "srcset": "./assets/ja-proof-20261130/13-1680.webp 1680w, ./assets/ja-proof-20261130/13-3360.webp 3360w",
    "description": "1. 写真・映像制作｜空間・自動車・フレグランス"
  },
  "14": {
    "src": "./assets/ja-proof-20261130/14-1680.webp",
    "srcset": "./assets/ja-proof-20261130/14-1680.webp 1680w, ./assets/ja-proof-20261130/14-3360.webp 3360w",
    "description": "1. 写真・映像制作｜車両のディテール撮影"
  },
  "15": {
    "src": "./assets/ja-proof-20261130/15-1680.webp",
    "srcset": "./assets/ja-proof-20261130/15-1680.webp 1680w, ./assets/ja-proof-20261130/15-3360.webp 3360w",
    "description": "1. 写真・映像制作｜自動車の縦型映像"
  },
  "16": {
    "src": "./assets/ja-proof-20261130/16-1680.webp",
    "srcset": "./assets/ja-proof-20261130/16-1680.webp 1680w, ./assets/ja-proof-20261130/16-3360.webp 3360w",
    "description": "1. 写真・映像制作｜ブランドのプライベートイベント"
  },
  "17": {
    "src": "./assets/ja-proof-20261130/17-1680.webp",
    "srcset": "./assets/ja-proof-20261130/17-1680.webp 1680w, ./assets/ja-proof-20261130/17-3360.webp 3360w",
    "description": "1. 写真・映像制作｜ホテル・レジデンスの空間撮影"
  },
  "18": {
    "src": "./assets/ja-proof-20261130/18-1680.webp",
    "srcset": "./assets/ja-proof-20261130/18-1680.webp 1680w, ./assets/ja-proof-20261130/18-3360.webp 3360w",
    "description": "1. 写真・映像制作｜ファッションショーの記録"
  },
  "19": {
    "src": "./assets/ja-proof-20261130/19-1680.webp",
    "srcset": "./assets/ja-proof-20261130/19-1680.webp 1680w, ./assets/ja-proof-20261130/19-3360.webp 3360w",
    "description": "1. 写真・映像制作｜ファッションの舞台裏"
  },
  "21": {
    "src": "./assets/ja-proof-20261130/21-1680.webp",
    "srcset": "./assets/ja-proof-20261130/21-1680.webp 1680w, ./assets/ja-proof-20261130/21-3360.webp 3360w",
    "description": "3. SNSコンテンツの制作・配信（ニュース・トピックス）"
  },
  "22": {
    "src": "./assets/ja-proof-20261130/22-1680.webp",
    "srcset": "./assets/ja-proof-20261130/22-1680.webp 1680w, ./assets/ja-proof-20261130/22-3360.webp 3360w",
    "description": "3. SNSコンテンツの制作・配信（ニュース・トピックス）"
  },
  "23": {
    "src": "./assets/ja-proof-20261130/23-1680.webp",
    "srcset": "./assets/ja-proof-20261130/23-1680.webp 1680w, ./assets/ja-proof-20261130/23-3360.webp 3360w",
    "description": "3. SNSコンテンツの制作・配信（ニュース・トピックス）"
  },
  "37": {
    "src": "./assets/ja-proof-20261130/37-1680.webp",
    "srcset": "./assets/ja-proof-20261130/37-1680.webp 1680w, ./assets/ja-proof-20261130/37-3360.webp 3360w",
    "description": "新商品発売、キャンペーン開始、限定販売、 先行予約のご案内などをメッセージで配信し、 関心の高い読者の行動につなげます。"
  },
  "38": {
    "src": "./assets/ja-proof-20261130/38-1680.webp",
    "srcset": "./assets/ja-proof-20261130/38-1680.webp 1680w, ./assets/ja-proof-20261130/38-3360.webp 3360w",
    "description": "李禹煥の原画を飾る会場で、デザインディレクターと アートコレクターを迎えたプライベートディナー。 時計ブランドとカン・ミンチョルシェフがコラボ。 おまかせコースで総額10億ウォンの時計を紹介。 1回200万ウォンの会員制バー「ドエン清潭」で、 ボルドー五大シャトーのワインを味わう会を開催。 世界に2軒だけのバルヴェニーバーで、韓国唯一の ブランドアンバサダーを迎えたウイスキーの試飲会。"
  },
  "40": {
    "src": "./assets/ja-proof-20261130/40-1680.webp",
    "srcset": "./assets/ja-proof-20261130/40-1680.webp 1680w, ./assets/ja-proof-20261130/40-3360.webp 3360w",
    "description": "1%CLUBはブランドとともに、お金では買えない体験を読者に届けます。"
  },
  "42": {
    "src": "./assets/ja-proof-20261130/42-1680.webp",
    "srcset": "./assets/ja-proof-20261130/42-1680.webp 1680w, ./assets/ja-proof-20261130/42-3360.webp 3360w",
    "description": "1%CLUBはブランドとともに、お金では買えない体験を読者に届けます。"
  },
  "46": {
    "src": "./assets/ja-proof-20261130/46-1680.webp",
    "srcset": "./assets/ja-proof-20261130/46-1680.webp 1680w, ./assets/ja-proof-20261130/46-3360.webp 3360w",
    "description": "掲載素材と 必要書類の送付 税金計算書（韓国）などを発行 掲載料のお支払い（前払い） 掲載予定のコンテンツを共有 掲載希望日・掲載素材・参考リンク 韓国企業：事業者登録証 日本企業：必要書類を個別にご案内 請求関連書類の送付先 メールアドレス"
  },
  "48": {
    "src": "./assets/ja-proof-20261130/48-1680.webp",
    "srcset": "./assets/ja-proof-20261130/48-1680.webp 1680w, ./assets/ja-proof-20261130/48-3360.webp 3360w",
    "description": "掲載の意図が伝わる原稿、ご希望のハッシュタグ、画像、動画などをお送りください。 サムネイル用には、文字の入っていない元画像をご用意ください。 縦長は1080 × 1350ピクセル、正方形は1080 × 1080ピクセル以上の高解像度画像をご用意ください。 どのようなブランドを優先して掲載していますか？ 縦型のリールやストーリーズには、1080 × 1920ピクセル以上の高画質素材をご用意ください。"
  }
};

function apply(doc) {
  if (doc.documentElement.lang!=='ja') return;
  applyFront(doc);
  applyMiddle(doc);
  applyEnd(doc);
  for(const [id, spec] of Object.entries(art)) {
    const target=doc.querySelector('#slide-'+id+' img.flow-image');
    if(!target) continue;
    const old=target.getAttribute('src') || '';
    if(!old.split('?')[0].endsWith('/pages/ja/'+id.padStart(2,'0')+'.webp')) continue;
    target.setAttribute('srcset', spec.srcset);
    target.setAttribute('src', spec.src);
    target.alt=spec.description;
  }
}
window.applyJapaneseEdition=apply;
const refresh=()=>apply(document);
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',refresh,{once:true});
else refresh();
window.addEventListener('kit-publication-mounted',refresh);
})();