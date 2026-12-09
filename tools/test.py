import asyncio
from playwright.async_api import async_playwright
OUT='/tmp/claude-0/-home-claude/21024b35-cdc2-54b8-a82f-17bcbdb972bb/scratchpad/'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    await pg.goto('file:///home/claude/peaasi.html'); await pg.wait_for_timeout(500)
    async def shot(n): await pg.wait_for_timeout(450); await pg.screenshot(path=OUT+n+'.png')
    await shot('start'); await pg.click('#start .btn'); await shot('menu')
    await pg.click('.card.blue'); await shot('sort0')
    # drag each item from a painted pixel to its slot
    async def solve(g):
      names=await pg.evaluate(f'{g}.items.map(i=>i.el.dataset.name)')
      done=0
      for _ in range(60):
        info=await pg.evaluate(f'''()=>{{for(const it of {g}.items.filter(i=>!i.done)){{
          for(let y=it.y-it.h*it.rest/2;y<it.y+it.h*it.rest/2;y+=5)for(let x=it.x-it.w*it.rest/2;x<it.x+it.w*it.rest/2;x+=5){{
           const top={g}.items.filter(i=>!i.done&&hit(i,{{x,y}})).sort((a,b)=>b.z-a.z)[0];
           if(top===it){{const t={g}.target(it);return {{x,y,tx:t.x+x-it.x,ty:t.y+y-it.y,n:it.el.dataset.name}}}}}}}}return null}}''')
        if not info: break
        await pg.mouse.move(info['x'],info['y']); await pg.mouse.down(); await pg.wait_for_timeout(250)
        # offset is measured after pickup (pieces may have moved to the side trays)
        off=await pg.evaluate('()=>{const t=drag.game.target(drag.it);return {x:t.x-drag.dx,y:t.y-drag.dy}}')
        await pg.mouse.move(off['x'],off['y'],steps=6); await pg.mouse.up(); await pg.wait_for_timeout(130); done+=1
        if done==5: await shot(g+'_mid')
      print(g,done,await pg.evaluate(f'{g}.items.filter(i=>i.done).length'),'/',len(names))
    await solve('sorting'); await pg.wait_for_timeout(300); await shot('sort_full'); print('opacities',await pg.evaluate("[...new Set([...document.querySelectorAll('#sorting .drag,#sorting .plate')].map(e=>getComputedStyle(e).opacity))]"))
    await pg.wait_for_timeout(2800); await shot('end')
    await pg.click('#end .btn.rust'); await pg.click('#start .btn'); await pg.click('.card.red'); await shot('puz_preview'); await pg.wait_for_timeout(3500); await shot('puz0')
    await solve('puzzle'); await shot('puz_full'); await pg.wait_for_timeout(3200)
    print('after puzzle',await pg.evaluate('screen'))
    await pg.evaluate('go("menu")'); await pg.click('.card.sage')
    await pg.mouse.move(300,300); await pg.mouse.down(); await pg.mouse.move(700,400,steps=10); await pg.mouse.up(); await shot('draw')
    await pg.click('.swatches button:nth-child(6)'); await shot('swatch'); await pg.click('#eraser'); await shot('eraser'); await pg.hover('#done'); await pg.mouse.down(); await shot('pressed_done'); await pg.mouse.up(); await shot('finish'); await pg.hover('#yes'); await pg.mouse.down(); await shot('pressed_yes'); await pg.mouse.move(5,5); await pg.mouse.up(); await pg.click('#no')
    await pg.click('#info'); await shot('info'); await pg.click('#close')
    await pg.click('#back'); await shot('leave'); await pg.click('#no'); await pg.wait_for_timeout(400); print('after leave',await pg.evaluate('screen'))
    await pg.click('[data-lang=en]'); await shot('menu_en')
    print('errors',errs); await b.close()
asyncio.run(main())
