(() => {
  const form=document.querySelector('#upload-form');
  const workbook=document.querySelector('#workbook');
  const sample=document.querySelector('#sample');
  const generate=document.querySelector('#generate');
  const dropzone=document.querySelector('#dropzone');
  const feedback=document.querySelector('#feedback');
  const slide=document.querySelector('#slide');
  const caption=document.querySelector('#preview-caption');
  const controls=document.querySelector('#controls');
  const previous=document.querySelector('#prev');
  const next=document.querySelector('#next');
  const timezone=document.querySelector('#timezone');
  const name=document.querySelector('#name');
  const {titles}=WrappedSlides;
  let result, file, index=0, busy=false;
  timezone.value=Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  document.querySelector('.header-link').addEventListener('click',()=>{document.querySelector('#export-help').open=true;});

  function showFile(selected) {
    file=selected;
    const invalid=file&&(!file.name.toLowerCase().endsWith('.xlsx')||file.size>WrappedAnalytics.MAX_FILE);
    if(file) workbook.required=false;
    else workbook.required=true;
    workbook.setCustomValidity(invalid?'Choose a LinkedIn .xlsx export under 4 MB.':'');
    document.querySelector('#file-title').textContent=file?file.name:'Choose a LinkedIn export';
    document.querySelector('#file-detail').textContent=invalid?'Choose a LinkedIn .xlsx export under 4 MB.':
      file?Math.max(1,Math.round(file.size/1024))+' KB · Click to replace':'Drag in an .xlsx file or click to browse · up to 4 MB';
  }

  workbook.addEventListener('change',()=>showFile(workbook.files[0]));
  dropzone.addEventListener('dragover',event=>{event.preventDefault();dropzone.classList.add('dragging');});
  dropzone.addEventListener('dragleave',()=>dropzone.classList.remove('dragging'));
  dropzone.addEventListener('drop',event=>{
    event.preventDefault();dropzone.classList.remove('dragging');
    const selected=event.dataTransfer.files[0];
    if(selected){workbook.value='';showFile(selected);}
  });

  sample.addEventListener('click',()=>{
    const bytes=Uint8Array.from(atob('__SAMPLE__'),c=>c.charCodeAt(0));
    workbook.value='';
    showFile(new File([bytes],'Wrapped Studio sample.xlsx'));
    name.value='Alex Rivera';
    feedback.textContent='Sample ready. Click Generate carousel.';
    generate.focus();
  });

  function showSlide() {
    if(!result) return;
    slide.src=result.frames[index];
    slide.alt=titles[index]+' slide';
    caption.textContent=titles[index];
    document.querySelector('#position').textContent=(index+1)+' / '+titles.length;
    previous.disabled=index===0;
    next.disabled=index===titles.length-1;
  }

  previous.addEventListener('click',()=>{if(index>0){index--;showSlide();}});
  next.addEventListener('click',()=>{if(index<titles.length-1){index++;showSlide();}});

  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(busy || !file) return;
    busy=true;generate.disabled=true;sample.disabled=true;
    form.setAttribute('aria-busy','true');
    feedback.textContent='Reading your workbook…';
    const chosenFile=file, chosenName=WrappedAnalytics.plain(name.value).slice(0,80);
    const zone=timezone.value.trim(), theme=form.querySelector('input[name=theme]:checked').value;
    try{
      const report=WrappedAnalytics.makeReport(new Uint8Array(await chosenFile.arrayBuffer()),zone);
      const deck=await WrappedSlides.generate(report,chosenName,theme,i=>{
        feedback.textContent='Building slide '+i+' of '+titles.length+'…';
      });
      if(result) for(const url of [...result.frames,result.pdf,result.zip]) URL.revokeObjectURL(url);
      result={frames:deck.frames.map(blob=>URL.createObjectURL(blob)),pdf:URL.createObjectURL(deck.pdf),zip:URL.createObjectURL(deck.zip)};
      index=0;
      document.querySelector('#pdf').href=result.pdf;
      document.querySelector('#pngs').href=result.zip;
      controls.hidden=false;
      showSlide();
      feedback.textContent='Your carousel is ready.';
      if(window.matchMedia('(max-width:780px)').matches)
        document.querySelector('#preview-title').scrollIntoView({block:'start'});
    } catch(error){
      feedback.textContent=error instanceof Error?error.message:'The workbook could not be read.';
    } finally {
      busy=false;generate.disabled=false;sample.disabled=false;form.removeAttribute('aria-busy');
    }
  });
})();
