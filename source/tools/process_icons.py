import sys, math
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pngtool import read_png, write_png
SRC='/data/workspace/memicut/v2/assets'
OUT='/data/workspace/memicut/v2/assets'
jobs=[
 dict(src='icon-upload-0.png', out='icon-192.png', lines=[(150,84,159,101),(155,95,165,106)], pad=3, dil=3),
 dict(src='icon-upload-1.png', out='icon-512.png', lines=[(401,225,427,270),(412,253,442,284)], pad=3, dil=6),
 dict(src='icon-upload-2.png', out='icon-maskable-512.png', lines=[(379,229,400,268),(388,254,414,279)], pad=3, dil=5),
]
def lerp(a,b,t): return tuple(a[i]+(b[i]-a[i])*t for i in range(3))
def is_ring(r,g,b):
    mx=max(r,g,b)
    if mx < 24: return False
    return (b < 105 and r > 20 and r > g*1.03 and g > b*1.05 and r > b*2.0 and r > 100*0.2)
for job in jobs:
    w,h,px=read_png(f"{SRC}/{job['src']}")
    n=w*h
    ring=bytearray(n); cat=bytearray(n); removed=bytearray(n)
    boxes=[(x0-job['pad'], y0-job['pad'], x1+job['pad'], y1+job['pad']) for x0,y0,x1,y1 in job['lines']]
    for y in range(h):
        for x in range(w):
            i=y*w+x; r,g,b=px[i*4],px[i*4+1],px[i*4+2]
            if any(x0<=x<=x1 and y0<=y<=y1 for x0,y0,x1,y1 in boxes):
                removed[i]=1; continue
            if is_ring(r,g,b):
                ring[i]=1; continue
            if max(r,g,b) > 36:
                cat[i]=1
    # dilate cat mask (keeps cat outline & antialiasing intact)
    for _ in range(job['dil']):
        nxt=bytearray(cat)
        for y in range(h):
            row=y*w
            for x in range(w):
                i=row+x
                if cat[i]: continue
                if (x>0 and cat[i-1]) or (x<w-1 and cat[i+1]) or (y>0 and cat[i-w]) or (y<h-1 and cat[i+w]):
                    nxt[i]=1
        cat=nxt
    # Exterior + ring-interior background mask: flood from borders through everything except the cat.
    # (Ring pixels are passable so the black area inside the circle is treated as background too.)
    exterior=bytearray(n); stack=[]
    def seed(i, x, y):
        if not cat[i] and not exterior[i]:
            exterior[i]=1; stack.append((x,y))
    for x in range(w):
        seed(x,x,0); seed((h-1)*w+x,x,h-1)
    for y in range(h):
        seed(y*w,0,y); seed(y*w+w-1,w-1,y)
    while stack:
        x,y=stack.pop()
        if x>0: seed(y*w+x-1,x-1,y)
        if x<w-1: seed(y*w+x+1,x+1,y)
        if y>0: seed((y-1)*w+x,x,y-1)
        if y<h-1: seed((y+1)*w+x,x,y+1)
    # gradient anchors (interface palette)
    cyan=(0.13,0.83,0.93)   # #22D3EE
    blue=(0.145,0.39,0.92)  # #2563EB
    bg_l=(10,22,43)         # #0A162B near cat
    bg_d=(5,7,12)           # #05070C edges
    cx,cy=w/2,h/2
    # ring vertical gradient bounds
    ys=[divmod(i,w)[0] for i in range(n) if ring[i]]
    ry0,ry1=min(ys),max(ys)
    for y in range(h):
        for x in range(w):
            i=y*w+x
            if removed[i]:
                rad=math.hypot((x-cx)/w,(y-cy)/h)
                t=max(0.0,min(1.0,(rad-0.10)/0.60))
                px[i*4:i*4+3]=bytes(int(round(v)) for v in lerp(bg_l,bg_d,t))
            elif ring[i]:
                r,g,b=px[i*4],px[i*4+1],px[i*4+2]
                m=max(r,g,b)/255.0
                k=max(0.0,min(1.0,m/0.95))
                t=max(0.0,min(1.0,(y-ry0)/max(1,ry1-ry0)))
                c=lerp(cyan,blue,t)
                px[i*4:i*4+3]=bytes(int(round(max(0.0,min(1.0,v*k))*255)) for v in c)
            elif exterior[i]:
                rad=math.hypot((x-cx)/w,(y-cy)/h)
                t=max(0.0,min(1.0,(rad-0.10)/0.60))
                px[i*4:i*4+3]=bytes(int(round(v)) for v in lerp(bg_l,bg_d,t))
            px[i*4+3]=255
    write_png(f"{OUT}/{job['out']}", w,h,px)
    print('wrote',job['out'],w,h)
