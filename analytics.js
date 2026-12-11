/* Read only the worksheets used by personal LinkedIn analytics exports. */
const WrappedAnalytics = (() => {
  const MAX_FILE = 4 * 1024 * 1024;
  const MAX_XML = 24 * 1024 * 1024;
  const DAY = 86400000;
  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const WEEKDAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const WINDOWS = ['Before 8 a.m.','8–10 a.m.','10 a.m.–noon','Noon or later'];
  const TAGS = {
    'Careers & hiring': 'career|careers|job|jobs|hiring|recruiting|interview|resume|mentor|mentoring|faculty',
    'Leadership & teamwork': 'leadership|management|leader|teamwork|culture|employee|workplace|orgpsych|iopsych',
    'Research & data': 'research|data|study|publication|publishing|psychometrics|science|survey|analysis|statistics|stats|findings',
    'Learning & teaching': 'teaching|class|education|student|students|course|learning|training|pedagogy|workshop',
    'Technology & AI': 'ai|tech|software|artificial intelligence|automation|machine learning|developer|product',
    'Community & milestones': 'award|awards|event|conference|community|milestone|congratulations|volunteer|volunteers',
  };
  const plain = x => String(x ?? '').replace(/[\u0000-\u001F\u007F]/g,' ').replace(/\s+/g,' ').trim();
  const stableDay = d => d.toISOString().slice(0,10);

  function safeLink(value) {
    try {
      const u = new URL(plain(value));
      if (u.protocol !== 'https:' || !['linkedin.com','www.linkedin.com'].includes(u.host) ||
          u.username || u.password || !/^\/(posts\/[\w%.\-]+|feed\/update\/urn:li:[\w:%-]+)\/?$/.test(u.pathname)) return null;
      return 'https://www.linkedin.com' + u.pathname.replace(/\/$/,'');
    } catch { return null; }
  }

  function xml(file) {
    if (!file) throw new Error('This workbook is missing required Excel records.');
    const source = fflate.strFromU8(file);
    if (/<!DOCTYPE/i.test(source)) throw new Error('This workbook contains an unsupported XML declaration.');
    const document = new DOMParser().parseFromString(source, 'application/xml');
    if (document.getElementsByTagName('parsererror').length) throw new Error('This workbook contains unreadable XML.');
    return document;
  }

  function nodes(root, name) {
    return [...root.getElementsByTagNameNS('*',name)];
  }

  function column(reference) {
    const letters = /^[A-Z]+/.exec(reference || '')?.[0] || '';
    return [...letters].reduce((n, letter) => n * 26 + letter.charCodeAt(0) - 64, 0) - 1;
  }

  function open(bytes) {
    if (!bytes.length || bytes.length > MAX_FILE || bytes[0] !== 80 || bytes[1] !== 75)
      throw new Error('Choose a LinkedIn .xlsx export under 4 MB.');
    let inflated = 0, entries = 0;
    let files;
    try {
      files = fflate.unzipSync(bytes,{filter: entry => {
        if (++entries > 180) throw new Error('too many files');
        if (!/^xl\/(?:workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/[\w.-]+\.xml)$/.test(entry.name)) return false;
        inflated += entry.originalSize;
        if (inflated > MAX_XML) throw new Error('too large');
        return true;
      }});
    } catch { throw new Error('The Excel workbook could not be opened or is too large.'); }
    const sheetNames = new Map();
    const wb = xml(files['xl/workbook.xml']);
    const rel = xml(files['xl/_rels/workbook.xml.rels']);
    const targets = new Map(nodes(rel,'Relationship').map(node => [node.getAttribute('Id'),node.getAttribute('Target')]));
    for (const node of nodes(wb,'sheet')) {
      const key = node.getAttribute('name').trim().toUpperCase();
      const id = node.getAttribute('r:id') || [...node.attributes].find(x => x.localName === 'id')?.value;
      const target = targets.get(id) || '';
      if (/^\/?(?:xl\/)?worksheets\/[\w.-]+\.xml$/.test(target))
        sheetNames.set(key, target.startsWith('/') ? target.slice(1) : target.startsWith('xl/') ? target : 'xl/' + target);
    }
    const strings = files['xl/sharedStrings.xml']
      ? nodes(xml(files['xl/sharedStrings.xml']),'si').map(node => nodes(node,'t').map(t => t.textContent).join(''))
      : [];
    const uses1904 = /^(1|true)$/.test(nodes(wb,'workbookPr')[0]?.getAttribute('date1904') || '');
    return {
      uses1904,
      rows(name) {
        if (!sheetNames.has(name)) return [];
        const records = nodes(xml(files[sheetNames.get(name)]),'row');
        if (records.length > 3000) throw new Error('This workbook has more rows than a one-year LinkedIn export.');
        return records.map(row => {
          const values = [];
          let next = 0;
          for (const c of nodes(row,'c')) {
            const col = Math.max(next,column(c.getAttribute('r')));
            next = col + 1;
            if (col >= 20) break;
            const type = c.getAttribute('t');
            const raw = nodes(c,'v')[0]?.textContent ?? '';
            if (type === 's') values[col] = strings[Number(raw)] ?? '';
            else if (type === 'inlineStr') values[col] = nodes(c,'t').map(t => t.textContent).join('');
            else if (!type || type === 'n') values[col] = raw !== '' && Number.isFinite(Number(raw)) ? Number(raw) : raw;
            else values[col] = raw;
          }
          return values;
        });
      },
    };
  }

  function headings(rows, expected) {
    const index = rows.slice(0,12).findIndex(row => expected.every((name,i) => plain(row[i]).toLowerCase() === name));
    return index < 0 ? [] : rows.slice(index+1);
  }

  function int(value) {
    const s = plain(value).replaceAll(',','');
    const n = /^-?\d+(?:\.0+)?$/.test(s) ? Number(s) : NaN;
    return Number.isSafeInteger(n) ? n : null;
  }

  function utcDate(y,m,d) {
    const value = new Date(Date.UTC(y,m-1,d));
    return y >= 2000 && y < 2100 && value.getUTCMonth() === m-1 && value.getUTCDate() === d ? stableDay(value) : null;
  }

  function dateCell(value, use1904) {
    if (typeof value === 'number' && value > 35000 && value < 80000) {
      return stableDay(new Date(Date.UTC(use1904 ? 1904 : 1899, use1904 ? 0 : 11, use1904 ? 1 : 30) + Math.floor(value)*DAY));
    }
    const s = plain(value);
    const iso = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T ])/.exec(s);
    if (iso) return utcDate(+iso[1],+iso[2],+iso[3]);
    const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:$| )/.exec(s);
    return us ? utcDate(+us[3],+us[1],+us[2]) : null;
  }

  function timestamp(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d[T ]\d\d:\d\d.*(?:Z|[+-]\d\d:\d\d)$/.test(value.trim())) return null;
    const ms = Date.parse(value);
    return Number.isFinite(ms) ? ms : null;
  }

  function titleFromUrl(link) {
    const m = /\/posts\/[^/]+?_(.+?)-(?:activity|share|ugcPost)-\d{15,}/i.exec(link);
    if (!m) return '';
    let decoded = m[1];
    try { decoded = decodeURIComponent(decoded); } catch { /* keep original slug */ }
    const title = plain(decoded.replace(/[^\p{L}\p{N} ]+/gu,' ')).slice(0,120);
    return title.charAt(0).toUpperCase() + title.slice(1);
  }

  function classify(text) {
    const found = Object.entries(TAGS).map(([label,words]) => [label,(text.match(new RegExp('\\b(?:'+words+')\\b','gi')) || []).length]);
    found.sort((a,b) => b[1]-a[1]);
    return found[0][1] ? found[0][0] : '';
  }

  function weightedDay(key) {
    return new Date(key+'T00:00:00Z').getUTCDay();
  }

  function makeReport(bytes, zone) {
    let formatter;
    try {
      formatter = new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'});
    } catch { throw new Error('Enter a time zone such as America/Los_Angeles, Europe/London, or UTC.'); }
    const localParts = stamp => Object.fromEntries(formatter.formatToParts(stamp).map(({type,value})=>[type,value]));
    const book = open(bytes);
    const getDate = value => dateCell(value,book.uses1904);
    const daily = new Map();
    for (const [date,i,e] of headings(book.rows('ENGAGEMENT'),['date','impressions','engagements'])) {
      const key = getDate(date), impressions = int(i), engagements = int(e);
      if (!key || impressions === null || engagements === null) continue;
      if (daily.has(key) || impressions < 0 || engagements < 0) throw new Error('The engagement sheet has duplicate dates or invalid counts.');
      daily.set(key,[impressions,engagements]);
    }
    if (!daily.size) throw new Error('This workbook needs LinkedIn’s ENGAGEMENT sheet with daily impressions and engagements.');
    const keys = [...daily.keys()].sort();
    const start = keys[0], end = keys.at(-1);
    if ((Date.parse(end)-Date.parse(start))/DAY>366) throw new Error('Choose an export covering up to one year.');

    const grouped = new Map();
    for (let next = new Date(start.slice(0,7)+'-01T00:00:00Z'); stableDay(next)<=end; next.setUTCMonth(next.getUTCMonth()+1)) {
      const first = stableDay(next);
      const eom = stableDay(new Date(Date.UTC(next.getUTCFullYear(),next.getUTCMonth()+1,0)));
      grouped.set(first.slice(0,7),{month:next.getUTCMonth(),year:next.getUTCFullYear(),partial:first<start||eom>end,values:[0,0,0]});
    }
    let impressions=0, engagements=0;
    for (const [date,[views,reactions]] of daily) {
      const group=grouped.get(date.slice(0,7));
      group.values[0]+=views;
      group.values[1]+=reactions;
      impressions+=views;
      engagements+=reactions;
    }
    if (!Number.isSafeInteger(impressions) || !Number.isSafeInteger(engagements)) throw new Error('The exported counts are too large to aggregate safely.');
    const followerRows=book.rows('FOLLOWERS');
    const snapshot=followerRows.find(row=>/^total followers on /i.test(plain(row[0])));
    const followerDate=snapshot ? getDate(plain(snapshot[0]).slice(19)) : null;
    const followers=snapshot ? int(snapshot[1]) : null;
    const followerDaily=new Map();
    for (const [date,n] of headings(followerRows,['date','new followers'])) {
      const key=getDate(date), value=int(n);
      if (key && key>=start && key<=end && value!==null) followerDaily.set(key,value);
    }
    let newFollowers=followerDaily.size ? 0 : null;
    for (const [key,n] of followerDaily) {
      grouped.get(key.slice(0,7)).values[2]+=n;
      newFollowers+=n;
    }
    const reached=int(book.rows('DISCOVERY').find(row=>plain(row[0]).toLowerCase()==='members reached')?.[1]);
    const posts=new Map();
    for (const row of headings(book.rows('TOP POSTS'),['post url','post publish date','engagements']).slice(0,100)) {
      for (const [offset,field] of [[0,'engagements'],[4,'impressions']]) {
        const url=safeLink(row[offset]), date=getDate(row[offset+1]), value=int(row[offset+2]);
        if (!url || !date || value===null || value<0) continue;
        const title=titleFromUrl(url);
        if (!posts.has(url)) posts.set(url,{url,date,title:title||'LinkedIn post',origin:title?'From post URL':'Post link',topic:classify(title),hour:null});
        const post=posts.get(url);
        post[field]=value;
        const stamp=timestamp(row[offset+1]);
        if (stamp!==null) post.hour=Number(localParts(stamp).hour);
      }
    }
    for (const [link,title,topic,publishedAt] of headings(book.rows('POST DETAILS'),['post url','title','topic','published at']).slice(0,200)) {
      const post=posts.get(safeLink(link));
      if (!post) continue;
      if (plain(title)) { post.title=plain(title).slice(0,120); post.origin='Provided title'; }
      if (plain(topic)) post.topic=plain(topic).slice(0,65);
      const stamp=timestamp(publishedAt);
      if (stamp!==null) post.hour=Number(localParts(stamp).hour);
    }
    const demographics=new Map();
    for (const [category,label,pct] of headings(book.rows('AUDIENCE DEMOGRAPHICS'),['top demographics','value','percentage'])) {
      const part=typeof pct==='number'&&pct>=0&&pct<=1 ? (pct*100).toFixed(3).replace(/\.?0+$/,'')+'%' : plain(pct).replace(/\s+/g,'');
      const m=/^(<)?(\d{1,3}(?:\.\d+)?)%$/.exec(part);
      if (!m || +m[2]>100 || !plain(label) || !plain(category)) continue;
      const kind=plain(category).toLowerCase();
      if (!demographics.has(kind)) demographics.set(kind,[]);
      demographics.get(kind).push({name:plain(label).slice(0,120),share:part,value:m[1]?0:+m[2]});
    }
    for (const list of demographics.values()) list.sort((a,b)=>b.value-a.value);
    const days=Array.from({length:7},()=>[]), times=Array.from({length:4},()=>[]);
    for (const post of posts.values()) {
      if (post.engagements===undefined) continue;
      days[weightedDay(post.date)].push(post.engagements);
      if (post.hour!==null) times[post.hour<8?0:post.hour<10?1:post.hour<12?2:3].push(post.engagements);
    }
    return { start,end,impressions,engagements,reached,newFollowers,followers,followerDate,months:[...grouped.values()],
      posts:[...posts.values()],demographics,days,times,zone };
  }

  function dateLabel(iso,withYear=false) {
    const [y,m,d]=iso.split('-').map(Number);
    return MONTHS[m-1]+' '+d+(withYear?', '+y:'');
  }

  const median = a => {
    const s=[...a].sort((x,y)=>x-y), i=Math.floor(s.length/2);
    return s.length%2?s[i]:(s[i-1]+s[i])/2;
  };

  return {MAX_FILE,MONTHS,WEEKDAYS,WINDOWS,dateLabel,makeReport,median,plain};
})();
