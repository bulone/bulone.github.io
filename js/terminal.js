/* ============================================================
   打字机播放器（基于 TypeIt）
   配置读自 hugo.toml → [params.typewriter]（经 window.TW 注入）
   节奏：整块现形 → 命令逐字(带光标) → 停 commandPause
        → 输出(Markdown HTML)逐字 → 停 pause → 下一块
        → 全部播完显示结尾 $ █
   ============================================================ */
(function(){
  window.__TW_RAN = true;   /* 诊断标记 */
  var C = window.TW || {};
  var cps  = C.commandSpeed || 62;
  var ops  = C.outputSpeed  || 45;
  var cgap = C.commandPause || 260;
  var sdel = C.startDelay   || 600;
  var pdef = C.pauseDefault || 900;

  /* ---------- 时钟（东八区走秒） ---------- */
  if (C.clock !== false){
    var clockEl = document.querySelector('.clock');
    function fmtClock(){
      var d = new Date(), p = function(n){ return (n<10?'0':'')+n; };
      var wk = '日一二三四五六'.charAt(d.getDay());
      return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())
           +' 星期'+wk+' '+p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds());
    }
    if (clockEl){
      clockEl.textContent = fmtClock();
      setInterval(function(){ clockEl.textContent = fmtClock(); }, 1000);
    }
  }

  /* 库缺失或未启用动画 → 全部块直接显示（兜底） */
  if (typeof TypeIt === 'undefined' || C.enabled === false){
    var al = document.querySelectorAll('.block');
    for (var i = 0; i < al.length; i++) al[i].classList.add('play');
    return;
  }

  var blocks = Array.prototype.slice.call(document.querySelectorAll('.block'));

  /* ---------- 命令逐字（TypeIt + 显式 .go() + 防卡死保险） ---------- */
  function typeCmd(echo, text, done){
    var finished = false, est = text.length * cps + 3000;   /* 预算时长 +3s */
    var it = new TypeIt(echo, {
      strings: [text],
      speed: cps,
      cursor: C.cursor !== false,
      lifeLike: false,
      afterComplete: function(inst){
        if (finished) return;
        finished = true;
        inst.destroy();
        done();
      }
    });
    it.go();                                    /* 关键：显式启动 */
    setTimeout(function(){                      /* 保险：超时也放行，绝不卡死 */
      if (finished) return;
      finished = true;
      try { it.destroy(); } catch(e){}
      done();
    }, est);
  }

  /* ---------- 输出逐字（Markdown HTML 进 TypeIt） ---------- */
  function typeOut(el, html, done){
    var finished = false, est = html.replace(/<[^>]*>/g, '').length * ops + 3000;
    var it = new TypeIt(el, {
      strings: [html],
      speed: ops,
      cursor: false,
      lifeLike: false,
      afterComplete: function(inst){
        if (finished) return;
        finished = true;
        inst.destroy();
        done();
      }
    });
    it.go();
    setTimeout(function(){
      if (finished) return;
      finished = true;
      try { it.destroy(); } catch(e){}
      done();
    }, est);
  }

  /* ---------- 结尾 $ █ 闪烁等待 ---------- */
  function endCursor(){
    if (C.endCursor === false) return;
    var row = document.createElement('div');
    row.className = 'block play cmdline tail';
    var ps = document.createElement('span');
    ps.className = 'ps'; ps.textContent = '$';
    var cur = document.createElement('span');
    cur.className = 'cursor blink';
    cur.textContent = '█';
    row.appendChild(ps); row.appendChild(cur);
    var main = document.querySelector('main.screen');
    if (main) main.appendChild(row);
  }

  /* ---------- 顺序播放 ---------- */
  var idx = 0;
  function next(){
    if (idx >= blocks.length){ endCursor(); return; }
    var block = blocks[idx++];
    block.classList.add('play');
    if (block.getBoundingClientRect().bottom > window.innerHeight)
      block.scrollIntoView({ behavior:'smooth', block:'end' });

    var echo = block.querySelector('.echo');
    var out  = block.querySelector('.outline');
    typeCmd(echo, echo.getAttribute('data-full') || '', function(){
    var html = out.innerHTML;                /* markdownify 结果 */
    out.innerHTML = '';                      /* 先清空 */
    block.classList.add('out-show');         /* 命令打完，输出区才现身(空) */
    typeOut(out, html, function(){           /* 然后才开始逐字输出 */
        setTimeout(next, parseInt(block.getAttribute('data-pause') || pdef, 10));
      });
    });
  }
  setTimeout(next, sdel);
})();