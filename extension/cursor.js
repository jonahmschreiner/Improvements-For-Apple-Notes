(() => {
  'use strict';
  const key = Symbol.for('ifan.cursor');
  if (window[key]) return;
  window[key] = true;
  let enabled = true, release, observer;
  try { enabled = localStorage.getItem('ifanCursor') !== 'false'; } catch {}
  const contexts = new WeakMap();
  const proto = HTMLCanvasElement.prototype;
  const original = proto.getContext;
  proto.getContext = function(type, ...args) {
    if (!enabled || type !== 'webgl' && type !== 'experimental-webgl')
      return original.call(this, type, ...args);
    const gl = original.call(this, type, {...args[0], preserveDrawingBuffer:true});
    if (gl) contexts.set(this, gl);
    return gl;
  };

  let timer, patch, sizeObserver;
  function reset() {
    clearTimeout(timer);
    release?.();
    release = null;
    observer?.disconnect();
    sizeObserver?.disconnect();
    patch?.remove();
    patch = null;
  }

  // Compare two frames. Reject full redraws, edits and scattered changes.
  function locate(a,b,w,h,s) {
    let l=w,r=-1,t=h,d=-1,n=0;
    for (let i=0;i<a.length;i++) {
      if (a[i]===b[i]) continue;
      const x=i%w, y=Math.floor(i/w);
      l=Math.min(l,x); r=Math.max(r,x);
      t=Math.min(t,y); d=Math.max(d,y);
      if (++n>500*s*s || r-l>4*s || d-t>80*s) return;
    }
    if (d-t<7*s || n<0.7*(d-t) || l<1 || r>=w-1) return;
    // The less conspicuous version of the line best matches its surroundings.
    function contrast(p) {
      let total=0;
      for(let y=t;y<=d;y++) for(let x=l;x<=r;x++) {
        const i=y*w+x;
        for(const shift of [0,8,16]) {
          const v=(p[i]>>>shift)&255;
          total+=Math.abs(v-((p[y*w+l-1]>>>shift)&255))+
                 Math.abs(v-((p[y*w+r+1]>>>shift)&255));
        }
      }
      return total;
    }
    const ca=contrast(a), cb=contrast(b);
    if (Math.abs(ca-cb)<12*n) return;
    return {l,t,width:r-l+1,height:d-t+1, pixels:ca<cb?a:b};
  }

  function scan() {
    reset();
    if (document.hasFocus() || document.hidden) return;
    const c=[...document.querySelectorAll('canvas')]
      .filter(el=>contexts.has(el) && el.width && el.height &&
        el.getBoundingClientRect().width>150 && el.getBoundingClientRect().height>100)
      .sort((a,b)=>b.width*b.height-a.width*a.height)[0];
    if (!c) return;
    const w=c.width,h=c.height;
    if(w*h>12000000) return;
    const copy=document.createElement('canvas');
    copy.width=w; copy.height=h;
    const ctx=copy.getContext('2d',{willReadFrequently:true});
    let prev,tries=0;
    release=()=>{ prev=null; copy.width=copy.height=0; };
    function sample() {
      try { read(); } catch { reset(); }
    }
    function read() {
      if(document.hasFocus() || document.hidden || !c.isConnected ||
          c.width!==w || c.height!==h || ++tries>13) return reset();
      const rect=c.getBoundingClientRect();
      if(!rect.width || !rect.height) return reset();
      ctx.clearRect(0,0,w,h);
      ctx.drawImage(c,0,0);
      const pixels=new Uint32Array(ctx.getImageData(0,0,w,h).data.buffer);
      const hit=prev && locate(prev,pixels,w,h,w/rect.width);
      if(hit) {
        const {l,t,width,height}=hit;
        patch=document.createElement('canvas');
        patch.width=width; patch.height=height;
        const g=patch.getContext('2d'), img=g.createImageData(width,height);
        const dest=new Uint32Array(img.data.buffer);
        for(let j=0;j<height;j++) {
          const i=(t+j)*w+l;
          const left=hit.pixels[i-1], right=hit.pixels[i+width];
          let background=0xff000000;
          for (const shift of [0,8,16]) {
            const channel=(((left>>>shift)&255)+((right>>>shift)&255))>>1;
            background |= channel << shift;
          }
          dest.fill(background,j*width,(j+1)*width);
        }
        g.putImageData(img,0,0);
        const sx=rect.width/w, sy=rect.height/h;
        patch.style.cssText='position:fixed;pointer-events:none;z-index:2147483646;'+
          'left:'+(rect.left+l*sx)+'px;top:'+(rect.top+t*sy)+'px;'+
          'width:'+width*sx+'px;height:'+height*sy+'px;';
        patch.setAttribute('aria-hidden','true');
        document.body.appendChild(patch);
        release();
        release=null;
        const moved=()=>{
          const box=c.getBoundingClientRect();
          if(!c.isConnected || w!==c.width || h!==c.height ||
             ['left','top','width','height'].some(k=>box[k]!==rect[k])) sync();
        };
        sizeObserver=new ResizeObserver(moved);
        sizeObserver.observe(c);
        observer=new MutationObserver(moved);
        observer.observe(document.body,{subtree:true,childList:true,attributes:true,
          attributeFilter:['style','class','width','height']});
        return;
      }
      prev=pixels;
      timer=setTimeout(sample,145);
    }
    sample();
  }
  function sync() {
    reset();
    if(enabled && !document.hidden && !document.hasFocus()) timer=setTimeout(()=>{
      try { scan(); } catch { reset(); }
    },45);
  }
  document.addEventListener('ifan-cursor',event=>{
    if(typeof event.detail!=='boolean') return;
    enabled=event.detail;
    if(!enabled) reset();
  });
  document.dispatchEvent(new Event('ifan-ready'));
  for(const event of ['focus','blur','resize','pageshow'])
    window.addEventListener(event,sync);
  for(const event of ['visibilitychange','scroll','wheel'])
    document.addEventListener(event,sync,{capture:true,passive:true});
  window.addEventListener('pagehide',reset);
  document.addEventListener('pointerdown',reset,true);
})();
