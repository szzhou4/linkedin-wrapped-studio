/* The Wrapped Studio portrait layout and exports. */
const WrappedSlides = (() => {
  const W=1080,H=1350,L=76,R=1004;
  const paper='#F9F8F7',ink='#231F20';
  const palettes={
    maroon:{accent:'#981A31',dark:'#74001C',slate:'#264D66',light:'#D0DFEE',warm:'#FFE1BA',spark:'#E0AA0F'},
    mint:{accent:'#226752',dark:'#123F37',slate:'#213D54',light:'#D8E9E4',warm:'#D9F5CB',spark:'#B2DC70'},
  };
  const titles=['Cover','Reach and engagement','Follower growth','Posting days and times','Top posts by engagement','Top posts by impressions','Posting topics','Follower locations','Follower roles and industries'];
  const num = x => x.toLocaleString('en-US',{maximumFractionDigits:2});
  const mix=(a,b,w)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-w)+parseInt(b.slice(i,i+2),16)*w).toString(16).padStart(2,'0')).join('');
  const {MONTHS,WEEKDAYS,WINDOWS,dateLabel,median}=WrappedAnalytics;
  const shortNum=n=>Math.abs(n)>=1e9?(n/1e9).toPrecision(3)*1+'B':Math.abs(n)>=1e6?(n/1e6).toPrecision(3)*1+'M':Math.abs(n)>=1e3?(n/1e3).toPrecision(3)*1+'k':String(n);

  class Slide {
    constructor(bg,fg) {
      this.canvas=document.createElement('canvas');
      this.canvas.width=W; this.canvas.height=H;
      this.ctx=this.canvas.getContext('2d',{alpha:false});
      this.fg=fg; this.links=[];
      this.rect(0,0,W,H,bg);
    }
    text(x,y,text,size=34,role='regular',color=this.fg,align='left',limit=R-L) {
      const ctx=this.ctx, weight=role==='black'?900:role==='bold'?800:role==='semi'?650:400;
      const face=role==='mono'?'Space Mono, monospace':'Archivo, system-ui, sans-serif';
      const setFont=()=>{ctx.font=weight+' '+size+'px '+face;};
      setFont();
      let value=String(text);
      while (ctx.measureText(value).width>limit && size>20) {size-=2;setFont();}
      if (ctx.measureText(value).width>limit) {
        const chars=Array.from(value);
        while (chars.length && ctx.measureText(chars.join('')+'…').width>limit) chars.pop();
        value=chars.join('').trim()+'…';
      }
      ctx.textBaseline='top';ctx.textAlign=align;
      ctx.fillStyle=color;ctx.fillText(value,x,y);
      return ctx.measureText(value).width;
    }
    rect(x,y,w,h,color,radius=0,outline) {
      const c=this.ctx;
      if (w<=0||h<=0) return;
      c.beginPath();c.roundRect(x,y,w,h,Math.min(radius,w/2,h/2));
      if(color){c.fillStyle=color;c.fill();}
      if(outline){c.strokeStyle=outline;c.lineWidth=2;c.stroke();}
    }
    line(x,y,ex,ey,color,width=1) {
      const c=this.ctx;
      c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.strokeStyle=color;c.lineWidth=width;c.stroke();
    }
    ellipse(x,y,a,b,rotate,from,to,color,width) {
      const c=this.ctx;
      c.beginPath();c.ellipse(x,y,a,b,rotate*Math.PI/180,from*Math.PI/180,to*Math.PI/180);
      c.strokeStyle=color;c.lineWidth=width;c.stroke();
    }
    dot(x,y,r,color) {
      const c=this.ctx;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill();
    }
    star(x,y,r,color) {
      const c=this.ctx;c.beginPath();
      for(let i=0;i<8;i++){
        const angle=(i/4-.5)*Math.PI, len=i%2===0?r:r*.23;
        c[i?'lineTo':'moveTo'](x+Math.cos(angle)*len,y+Math.sin(angle)*len);
      }
      c.closePath();c.fillStyle=color;c.fill();
    }
    orbit(x,y,main,accent) {
      this.ellipse(x,y,65,28,-40,0,360,main,2);
      this.ellipse(x,y,65,28,35,0,360,main,2);
      this.dot(x,y,7,accent);this.star(x+46,y-40,12,accent);
    }
    tag(left,right,color) {
      this.text(L,65,left,22,'mono',color,'left',452);
      this.text(R,65,right,22,'mono',color,'right',445);
    }
    heading(lines, width=930) {
      for (const [i,line] of lines.entries()) this.text(L-3,130+i*92,line,83,'bold',this.fg,'left',width);
    }
    finish(name,position,grid,color) {
      this.line(L,1259,R,1259,grid);
      this.text(L,1290,name?name.toUpperCase()+'  /  LINKEDIN WRAPPED':'LINKEDIN WRAPPED',19,'mono',color,'left',808);
      this.text(R,1290,String(position).padStart(2,'0')+' / 09',19,'mono',color,'right',102);
      return this;
    }
  }

  class Carousel {
    constructor(report,name,theme) {
      this.r=report;this.name=name;this.p=palettes[theme];
      this.grid=mix(paper,this.p.slate,.2);
      this.darkGrid=mix(this.p.slate,this.p.light,.28);
      this.accentGrid=mix(this.p.dark,this.p.warm,.36);
      const same=report.start.slice(0,4)===report.end.slice(0,4);
      this.period=(dateLabel(report.start,!same)+' – '+dateLabel(report.end,true)).toUpperCase();
      this.snapshot=report.followerDate?'AS OF '+dateLabel(report.followerDate,true).toUpperCase():this.period;
      this.partial=report.months.some(month=>month.partial);
    }
    finish(s,i,grid=this.grid,color=this.p.slate) {return s.finish(this.name,i,grid,color);}
    cover() {
      const {p,r}=this, s=new Slide(p.dark,paper);
      s.tag(this.name?this.name.toUpperCase():'LINKEDIN ANALYTICS',this.period,p.light);
      s.line(L,112,R,112,this.accentGrid);
      s.text(L-5,161,'My LinkedIn',115,'black',paper);
      s.text(L-5,294,'Wrapped',153,'black',p.warm);
      s.text(L,468,r.start.slice(0,4)===r.end.slice(0,4)?r.end.slice(0,4):r.start.slice(0,4)+'–'+r.end.slice(0,4),90,'black',p.light,'left',425);
      for(let x=610;x<1018;x+=29) for(let y=457;y<896;y+=29) if(((x-805)/233)**2+((y-657)/235)**2 < 1.18) s.dot(x,y,1.6,this.accentGrid);
      for(let i=0;i<11;i++) s.ellipse(738,674,248-i*8,92+i*3,-38+i*3,10,354,mix(p.light,p.warm,i/14),2.7);
      s.ellipse(749,654,249,109,-43,196,347,p.spark,10);
      s.ellipse(749,654,249,109,-43,18,153,p.warm,2);
      for(const [radius,color] of [[54,p.warm],[41,p.slate],[30,p.light],[7,p.slate]]) s.dot(760,649,radius,color);
      s.star(959,470,28,p.spark);s.star(480,796,26,p.light);s.dot(946,795,10,p.light);s.star(989,585,13,p.light);
      s.line(L,900,R,900,this.accentGrid);
      s.text(L-3,942,num(r.impressions),171,'black',paper);
      s.text(L,1116,'impressions',44,'semi');
      if(r.reached!==null) s.text(R,1124,num(r.reached)+' members reached',26,'mono',p.light,'right',545);
      return this.finish(s,1,this.accentGrid,p.light);
    }
    bars(s,series,top,bottom) {
      const {p,r}=this, values=r.months.map(m=>m.values[series]);
      const min=Math.min(0,...values),max=Math.max(0,...values);
      const span=Math.max(1,max-min);
      const y=value=>bottom-(bottom-top)*(value-min)/span;
      const zero=y(0), barColor=mix(p.slate,p.light,.47), step=(R-152)/values.length;
      const gridValues=[min,max].filter((n,i,a)=>n!==0&&a.indexOf(n)===i);
      if(min===0&&max>0) gridValues.push(max/2);
      for(const n of [0,...gridValues]){
        s.line(152,y(n),R,y(n),this.grid);
        s.text(L,y(n)-10,shortNum(n),21,'mono',p.slate,'left',68);
      }
      for(const [i,month] of r.months.entries()) {
        const v=values[i], x=152+(i+.5)*step,w=Math.min(step*.62,62);
        const color=v===max&&max>0?p.accent:barColor;
        if(v) s.rect(x-w/2,Math.min(zero,y(v)),w,Math.max(1,Math.abs(zero-y(v))),month.partial?null:color,0,month.partial?color:undefined);
        if(max>0&&v===max&&i===values.indexOf(max)) s.text(x,y(v)-34,num(v),22,'mono',ink,'center',110);
        s.text(x,bottom+17,MONTHS[month.month]+(month.partial?'*':''),19,'mono',p.slate,'center',step-2);
      }
    }
    activity() {
      const {p,r}=this,s=new Slide(paper,ink);
      s.tag('REACH + ENGAGEMENT',this.period,p.accent);
      s.heading(['The year in numbers'],760);s.orbit(927,187,p.slate,p.accent);
      for(const [i,[value,label]] of [[r.impressions,'impressions'],[r.engagements,'engagements']].entries()) {
        const y=i*430;
        s.line(L,247+y,R,247+y,this.grid);
        const w=s.text(L,282+y,num(value),74,'black',p.accent,'left',585);
        s.text(L+w+23,310+y,label,35,'semi',ink,'left',288);
        this.bars(s,i,430+y,611+y);
      }
      const peak=i=>r.months.reduce((a,b)=>a.values[i]>=b.values[i]?a:b);
      const insight=[r.impressions?MONTHS[peak(0).month]+' led in impressions.':'',r.engagements?MONTHS[peak(1).month]+' led in engagements.':''].filter(Boolean).join(' ');
      if(insight) s.text(L,1116,insight,30,'semi');
      if(this.partial) s.text(L,1181,'* Partial month within the export dates.',22,'mono',p.slate);
      return this.finish(s,2);
    }
    growth() {
      const {p,r}=this,s=new Slide(p.light,ink);
      s.tag('FOLLOWER GROWTH',this.period,p.slate);s.heading(['The follower count']);
      if(r.newFollowers!==null){
        s.text(L-5,264,(r.newFollowers>0?'+':'')+num(r.newFollowers),147,'black',p.slate,'left',626);
        s.text(L,420,'new followers',46,'semi');
      } else s.text(L,325,'Daily follower counts unavailable',39,'semi',ink,'left',620);
      if(r.followers!==null){
        s.rect(745,286,R-745,171,p.accent,24);
        s.text(874,324,num(r.followers),65,'black',p.warm,'center',228);
        s.text(874,403,'TOTAL FOLLOWERS',18,'mono',paper,'center',222);
      }
      if(r.newFollowers!==null) {
        s.line(L,507,R,507,this.grid);
        s.text(L,540,'NEW FOLLOWERS BY MONTH',22,'mono',p.slate);
        this.bars(s,2,668,1014);
        const top=r.months.reduce((a,b)=>a.values[2]>=b.values[2]?a:b);
        if(top.values[2]>0) s.text(L,1107,MONTHS[top.month]+' led with '+num(top.values[2])+' new followers.',32,'semi');
        if(this.partial) s.text(L,1180,'* Partial month within the export dates.',22,'mono',p.slate);
      }
      return this.finish(s,3);
    }
    timing() {
      const {p,r}=this,s=new Slide(p.slate,paper);
      const byDay=r.days.reduce((total,v)=>total+v.length,0), byTime=r.times.reduce((total,v)=>total+v.length,0);
      s.tag('POSTING DAYS + TIMES',r.zone.replaceAll('_',' '),p.light);
      s.heading(['When my posts','got engagement']);
      s.text(L,318,'Median engagements per ranked post · '+byDay+' posts',31,'regular',p.light);
      for(const panel of [{x:L,label:'BEST DAY',groups:r.days,names:WEEKDAYS,order:[1,2,3,4,5,6,0]},
                          {x:556,label:'BEST TIME',groups:r.times,names:WINDOWS,order:[0,1,2,3]}]) {
        const {x,label,groups,names,order}=panel;
        const rows=order.filter(i=>groups[i].length).map(i=>({i,n:groups[i].length,score:median(groups[i])}));
        const eligible=rows.filter(row=>row.n>=5).sort((a,b)=>b.score-a.score);
        const winner=eligible[0]?.i;
        s.rect(x,384,448,165,mix(p.slate,ink,.53),22);
        s.text(x+23,410,label,21,'mono',p.light);
        s.text(x+23,456,winner===undefined?(rows.length?'Too few posts':'Unavailable'):names[winner],49,'bold',p.warm,'left',404);
        const ceiling=Math.max(1,...rows.map(row=>row.score));
        for(const [j,{i,n,score}] of rows.entries()){
          const y=590+j*75,color=i===winner?p.warm:p.light;
          s.text(x,y,x===L?names[i].slice(0,3):names[i],27,'semi',color,'left',227);
          s.text(x+295,y+4,'n='+n,21,'mono',p.light,'right',80);
          s.text(x+448,y,num(score),29,'mono',color,'right',135);
          s.rect(x,y+39,448,8,this.darkGrid,3);
          if(score>0) s.rect(x,y+39,448*score/ceiling,8,n>=5?color:null,3,n<5?color:undefined);
        }
      }
      s.text(L,1139,'Day and time are ranked separately. Groups of 5+ qualify.',23,'semi');
      s.text(L,1189,byTime?'Time uses '+byTime+' ranked posts with explicit timestamps.':'Time of day requires a timestamp. The export only provided dates.',21,'mono',p.light);
      return this.finish(s,4,this.darkGrid,p.light);
    }
    ranking(key,i) {
      const {p,r}=this,isReach=key==='impressions',s=new Slide(isReach?p.warm:p.dark,isReach?ink:paper);
      const accent=isReach?p.accent:p.warm, secondary=isReach?p.slate:paper;
      const track=isReach?mix(p.warm,ink,.3):this.accentGrid;
      const banner=isReach?p.accent:p.warm, onBanner=isReach?paper:p.dark;
      s.tag('TOP POSTS BY '+key.toUpperCase(),this.period,secondary);
      s.heading(isReach?['Posts that','traveled farthest']:['Posts you','engaged with most'],802);
      s.orbit(925,189,isReach?p.slate:p.light,isReach?p.accent:p.spark);
      const rows=r.posts.filter(post=>post[key]!==undefined).sort((a,b)=>b[key]-a[key]).slice(0,5);
      for(const [j,post] of rows.entries()){
        const detail=dateLabel(post.date)+'  ·  '+post.origin;
        const n=num(post[key]);
        if(j===0){
          s.rect(L,355,R-L,184,banner,20);
          s.text(L+24,388,'01',26,'mono',onBanner);
          s.text(L+84,386,post.title,37,'bold',onBanner,'left',802);
          s.text(L+84,454,detail,25,'regular',onBanner,'left',507);
          s.text(R-24,443,n,66,'black',onBanner,'right',318);
          s.links.push({x:L,y:355,w:R-L,h:184,url:post.url});
        } else {
          const y=569+(j-1)*133;
          s.text(L,y+4,String(j+1).padStart(2,'0'),25,'mono',secondary);
          s.text(L+64,y,post.title,34,'bold',s.fg,'left',646);
          s.text(R,y-3,n,37,'mono',accent,'right',178);
          s.text(L+64,y+48,detail,25,'regular',secondary,'left',760);
          s.rect(L+64,y+91,R-L-64,6,track,3);
          if(post[key]) s.rect(L+64,y+91,(R-L-64)*post[key]/rows[0][key],6,accent,3);
          s.links.push({x:L,y:y-6,w:R-L,h:106,url:post.url});
        }
      }
      if(!rows.length) s.text(L,430,'LinkedIn did not include a ranked post list.',38,'semi');
      if(rows.length>1&&rows[0][key]){
        const share=rows[0][key]/rows.reduce((sum,post)=>sum+post[key],0);
        s.text(L,1131,'The leading post made up '+Math.round(share*100)+'% of the displayed '+key+'.',28,'semi');
      }
      return this.finish(s,i,track,secondary);
    }
    topics() {
      const {p,r}=this,s=new Slide(paper,ink);
      s.tag('CONTENT TOPICS',r.posts.length+' RANKED POSTS',p.slate);
      s.heading(['What I kept','coming back to'],760);s.orbit(916,226,p.slate,p.accent);
      const bins=new Map();
      for(const post of r.posts) if(post.topic) bins.set(post.topic,(bins.get(post.topic)||0)+1);
      const counts=[...bins].sort((a,b)=>b[1]-a[1]);
      const n=counts.reduce((total,item)=>total+item[1],0);
      s.text(L,344,n+' of '+r.posts.length+' ranked posts had enough text to label.',29,'regular',p.slate);
      if(!n){
        s.text(L,473,'No topics could be inferred from the available post URLs.',36,'semi');
        return this.finish(s,7);
      }
      const show=counts.slice(0,5), remainder=n-show.reduce((a,b)=>a+b[1],0);
      if(remainder) show.push(['Other topics',remainder]);
      const colors=[p.accent,p.slate,p.spark,p.light,'#7C6A55',mix(p.warm,p.accent,.33)];
      let x=L;
      for(const [j,[,count]] of show.entries()){
        const w=(R-L)*count/n;
        s.rect(x,432,Math.max(1,w-3),96,colors[j],6);x+=w;
      }
      s.text(L,566,'ESTIMATED PRIMARY TOPIC',21,'mono',p.slate);
      s.text(R-112,566,'POSTS',21,'mono',p.slate,'right');
      s.text(R,566,'SHARE',21,'mono',p.slate,'right');
      for(const [j,[name,count]] of show.entries()){
        const y=617+j*78;
        s.line(L,y-15,R,y-15,this.grid);
        s.rect(L,y+4,25,25,colors[j],4);
        s.text(L+50,y,name,32,'semi',ink,'left',640);
        s.text(R-112,y,count,29,'mono',p.slate,'right');
        s.text(R,y,Math.round(100*count/n)+'%',30,'mono',ink,'right');
      }
      s.text(L,1127,'Shares are based on the posts we could label.',29,'semi');
      return this.finish(s,7);
    }
    geography() {
      const {p,r}=this,s=new Slide(p.light,ink);
      s.tag('FOLLOWER GEOGRAPHY',this.snapshot,p.slate);
      s.heading(['Where you’re','following from'],762);s.orbit(920,229,p.slate,p.accent);
      const rows=(r.demographics.get('location')||[]).slice(0,4);
      if(!rows.length) s.text(L,425,'Follower locations were unavailable in this export.',38,'semi');
      else{
        s.text(L,366,'TOP LOCATIONS',22,'mono',p.slate);
        s.text(R,366,'SHARE OF FOLLOWERS',22,'mono',p.slate,'right',410);
      }
      const grid=mix(p.light,p.slate,.27), ceiling=Math.min(100,Math.max(5,Math.ceil((rows[0]?.value||0)/5)*5));
      for(const [j,item] of rows.entries()){
        const y=435+j*153,color=j===0?p.accent:p.slate;
        s.text(L,y+8,item.name,39,'bold',ink,'left',747);
        s.text(R,y,item.share,53,'black',color,'right',164);
        s.rect(L,y+68,R-L,21,grid,5);
        if(item.value) s.rect(L,y+68,(R-L)*item.value/ceiling,21,color,5);
      }
      if(rows[0]?.value) s.text(L,1115,rows[0].name+' had the largest reported share.',30,'semi');
      return this.finish(s,8,grid);
    }
    roles() {
      const {p,r}=this,s=new Slide(p.slate,paper);
      s.tag('FOLLOWER ROLES + INDUSTRIES',this.snapshot,p.light);
      s.heading(['Who’s following'],752);s.orbit(921,190,p.light,p.spark);
      s.line(L,260,R,260,this.darkGrid);
      const tiers=(r.demographics.get('seniority')||[]).slice(0,4);
      if(tiers.length){
        s.text(L-5,294,tiers[0].share,149,'black',p.warm,'left',466);
        s.text(L,465,tiers[0].name+' seniority',38,'semi',paper,'left',468);
        for(const [j,item] of tiers.slice(1).entries()){
          const y=316+j*66;
          s.text(590,y+7,item.name,31,'regular',p.light,'left',268);
          s.text(R,y,item.share,38,'mono',paper,'right',130);
          s.line(590,y+57,R,y+57,this.darkGrid);
        }
      } else s.text(L,375,'Seniority breakdown unavailable.',39,'semi');
      s.line(L,560,R,560,this.darkGrid);
      for(const [key,heading,x] of [['job title','TOP JOB TITLES',L],['industry','TOP INDUSTRIES',555]]){
        s.text(x,609,heading,23,'mono',p.light);
        const rows=(r.demographics.get(key)||[]).slice(0,4);
        if(!rows.length) s.text(x,674,'Unavailable in this export',27,'regular',p.light,'left',447);
        for(const [j,item] of rows.entries()){
          const y=675+j*74;
          s.text(x,y,item.name,31,'semi',paper,'left',328);
          s.text(x+448,y+2,item.share,29,'mono',j===0?p.warm:p.light,'right',104);
          s.line(x,y+52,x+448,y+52,this.darkGrid);
        }
      }
      s.text(L,1136,'Thanks for following along.',34,'regular',p.light);
      return this.finish(s,9,this.darkGrid,p.light);
    }
    pages() {
      return [
        ()=>this.cover(),()=>this.activity(),()=>this.growth(),()=>this.timing(),
        ()=>this.ranking('engagements',5),()=>this.ranking('impressions',6),()=>this.topics(),
        ()=>this.geography(),()=>this.roles(),
      ];
    }
  }

  async function generate(report,name,theme,progress) {
    await document.fonts.ready;
    const pdf=new jspdf.jsPDF({orientation:'portrait',unit:'pt',format:[432,540],compress:true});
    pdf.setProperties({title:'LinkedIn Wrapped',author:name||undefined});
    const carousel=new Carousel(report,name,theme);
    const frames=[], pngs={};
    for (const [index,render] of carousel.pages().entries()) {
      const slide=render();
      progress(index+1);
      const blob=await new Promise((resolve,reject)=>slide.canvas.toBlob(result=>result?resolve(result):reject(new Error('The browser could not export a slide.')),'image/png'));
      frames.push(blob);
      const title=titles[index].toLowerCase().replaceAll(' ','-');
      pngs[String(index+1).padStart(2,'0')+'-'+title+'.png']=new Uint8Array(await blob.arrayBuffer());
      if(index>0) pdf.addPage([432,540],'portrait');
      pdf.addImage(slide.canvas.toDataURL('image/jpeg',.96),'JPEG',0,0,432,540);
      for(const {x,y,w,h,url} of slide.links) pdf.link(x*.4,y*.4,w*.4,h*.4,{url});
    }
    return {frames,pdf:pdf.output('blob'),zip:new Blob([fflate.zipSync(pngs,{level:0})],{type:'application/zip'})};
  }

  return {titles,generate};
})();
