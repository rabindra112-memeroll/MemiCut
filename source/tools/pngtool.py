import struct, zlib

def read_png(path):
    data=open(path,'rb').read(); assert data[:8]==b'\x89PNG\r\n\x1a\n'
    pos=8; idat=b''; w=h=bd=ct=None
    while pos < len(data):
        ln=struct.unpack('>I',data[pos:pos+4])[0]; typ=data[pos+4:pos+8]; chunk=data[pos+8:pos+8+ln]; pos+=12+ln
        if typ==b'IHDR': w,h,bd,ct,comp,filt,inter=struct.unpack('>IIBBBBB',chunk); assert bd==8 and inter==0,(bd,inter)
        elif typ==b'IDAT': idat+=chunk
        elif typ==b'IEND': break
    bpp={0:1,2:3,3:1,4:2,6:4}[ct]; stride=w*bpp
    raw=zlib.decompress(idat); rows=[]; prev=bytearray(stride); p=0
    for y in range(h):
        ft=raw[p]; p+=1; line=bytearray(raw[p:p+stride]); p+=stride
        if ft==1:
            for i in range(bpp,stride): line[i]=(line[i]+line[i-bpp])&255
        elif ft==2:
            for i in range(stride): line[i]=(line[i]+prev[i])&255
        elif ft==3:
            for i in range(stride):
                a=line[i-bpp] if i>=bpp else 0; b=prev[i]; line[i]=(line[i]+((a+b)>>1))&255
        elif ft==4:
            for i in range(stride):
                a=line[i-bpp] if i>=bpp else 0; b=prev[i]; c=prev[i-bpp] if i>=bpp else 0
                pp=a+b-c; pa=abs(pp-a); pb=abs(pp-b); pc=abs(pp-c)
                pr=a if (pa<=pb and pa<=pc) else (b if pb<=pc else c)
                line[i]=(line[i]+pr)&255
        elif ft!=0: raise ValueError('filter '+str(ft))
        rows.append(line); prev=line
    # expand to RGBA
    px=bytearray(w*h*4)
    for y in range(h):
        line=rows[y]
        for x in range(w):
            i=(y*w+x)*4; j=x*bpp
            if ct==6: px[i:i+4]=line[j:j+4]
            elif ct==2: px[i:i+3]=line[j:j+3]; px[i+3]=255
            elif ct==0: px[i]=px[i+1]=px[i+2]=line[j]; px[i+3]=255
    return w,h,px

def write_png(path,w,h,px):
    def chunk(t,d): return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    raw=bytearray()
    for y in range(h):
        raw.append(0); raw+=px[y*w*4:(y+1)*w*4]
    data=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(bytes(raw),9))+chunk(b'IEND',b'')
    open(path,'wb').write(data)
