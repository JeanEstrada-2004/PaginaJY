# Prepara el edificio de la portada: quita rotulos, cables y logo inventado de
# original.png y pone el isotipo real. Los cables y rotulos se dibujan en la web
# (src/components/Edificio.astro). Uso: python _fuentes-img/portada/retocar.py
import numpy as np, sys
from PIL import Image, ImageDraw, ImageFilter
import os
AQUI=os.path.dirname(os.path.abspath(__file__)); WEB=os.path.join(AQUI,'..','..','public','img')
im=Image.open(os.path.join(AQUI,'original.png')).convert('RGBA'); W,H=im.size
a=np.array(im).astype(float); rgb=a[...,:3]; al=a[...,3]
def mask(draw, blur=0, dil=0):
    m=Image.new('L',(W,H),0); draw(ImageDraw.Draw(m))
    if dil: m=m.filter(ImageFilter.MaxFilter(dil))
    if blur: m=m.filter(ImageFilter.GaussianBlur(blur))
    return np.array(m)/255.
Y,X=np.mgrid[0:H,0:W].astype(float)
# --- 1. borrar lo que esta sobre transparente: rotulos de arriba, sus cables, arco
cielo=mask(lambda d:(d.rectangle([150,90,590,250],fill=255),d.polygon([(540,150),(590,160),(659,215),(659,250),(600,268),(540,240)],fill=255),
  d.rectangle([1150,0,1821,160],fill=255), d.polygon([(990,0),(1200,0),(1200,100),(1150,158),(1088,158),(1020,148),(1005,120)],fill=255),
  d.polygon([(1226,160),(1821,100),(1821,304),(1468,304),(1226,236)],fill=255),
  d.rectangle([1533,290,1821,680],fill=255)))
al[cielo>0]=0
# techo diagonal bajo el rotulo 2 y rotulo 3 fuera del edificio
tope=304+0.287*(X-1465)
al[(X>1440)&(X<1533)&(Y<tope)&(Y>200)]=0
al[(X>1519)&(Y>545)&(Y<655)]=0
# linea de techo en el nodo de Seguridad y contorno: nodo izquierdo (625,268)
# --- 2. relleno por difusion de cables/nodos sobre el edificio
def difundir(m, it=500):
    global rgb
    m=m>0.02
    ys,xs=np.where(m); y0,y1,x0,x1=ys.min()-3,ys.max()+4,xs.min()-3,xs.max()+4
    c=rgb[y0:y1,x0:x1].copy(); mm=m[y0:y1,x0:x1]
    c[mm]=c[~mm].mean(0)
    for _ in range(it):
        s=(np.roll(c,1,0)+np.roll(c,-1,0)+np.roll(c,1,1)+np.roll(c,-1,1))/4
        c[mm]=s[mm]
    rgb[y0:y1,x0:x1]=c
def linea(p,w): return mask(lambda d:(d.line(p,fill=255,width=w,joint='curve'),[d.ellipse([x-w/2,y-w/2,x+w/2,y+w/2],fill=255) for x,y in p]))
def correr(m,dx,dy,con_alfa):
    ys,xs=np.where(m>0.02); w=m[ys,xs][:,None]
    v=rgb[(ys+dy).round().astype(int),xs+dx]; rgb[ys,xs]=rgb[ys,xs]*(1-w)+v*w
    if con_alfa: al[ys,xs]=al[(ys+dy).round().astype(int),xs+dx]
correr(mask(lambda d:d.ellipse([590,232,662,302],fill=255))*(X<659),-74,74*0.2626,True)
nodo=mask(lambda d:d.ellipse([1008,130,1092,212],fill=255))
borde=183+0.262*(X-1013)
correr(nodo*(Y<borde)*(X<1080),-74,-17,False)
correr(nodo*(Y>=borde)*(X>=1036),62,62*0.262,False)
correr(nodo*(Y>=borde)*(X<1036),0,46,False)
al[(X>1000)&(X<1076)&(Y<130+0.27*(X-957))&(Y>80)]=0
# --- 3. fachada de vidrio: muestrear columnas vecinas en coordenadas de piso
L=[((1035,182),(1452,302)),((1036,250),(1345,321)),((1036,377),(1490,452)),((1036,410),(1490,480)),((1036,536),(1380,562)),((1036,579),(1345,600)),((1036,704),(1490,701)),((1036,735),(1490,731))]
lin=lambda k,x:L[k][0][1]+(x-L[k][0][0])*(L[k][1][1]-L[k][0][1])/(L[k][1][0]-L[k][0][0])
mull=np.array([1036,1070,1122,1177,1222,1265,1310,1347,1385,1422,1460,1490.])
def muestra(m,dn):
    ys,xs=np.where(m>0.02)
    n=np.interp(xs,mull,np.arange(len(mull)))
    if dn=='col4': # columna limpia de la planta baja (a la derecha del arbol)
        f=np.clip(n-np.floor(n),0,.97); dn=n-np.where(n>=5,4+np.where(f>.1,np.clip(f,.2,1),f),8+f)
    xs2=np.interp(n-dn,np.arange(len(mull)),mull)
    yl=np.stack([lin(k,xs) for k in range(8)]); yl2=np.stack([lin(k,xs2) for k in range(8)])
    k=np.clip((yl<=ys).sum(0)-1,0,6); i=np.arange(len(xs))
    v=(ys-yl[k,i])/(yl[k+1,i]-yl[k,i]); y2=yl2[k,i]+v*(yl2[k+1,i]-yl2[k,i])
    xi=np.clip(xs2,0,W-1).round().astype(int); yi=np.clip(y2,0,H-1).round().astype(int)
    val=rgb[yi,xi]; w=m[ys,xs][:,None]
    rgb[ys,xs]=rgb[ys,xs]*(1-w)+val*w; al[ys,xs]=np.where(ys>=yl[0,i]-1,255,al[ys,xs])
# cable de Sistemas (antes del rotulo) y de Electricidad
muestra(mask(lambda d:(d.line([(1352,355),(1318,357),(1285,370),(1258,395),(1234,428)],fill=255,width=30),d.ellipse([1200,393,1268,461],fill=255)),5),2)
cab=mask(lambda d:(d.line([(1400,600),(1362,605),(1330,625),(1300,655),(1270,690),(1250,712)],fill=255,width=46),d.ellipse([1226,682,1278,734],fill=255)),3)
muestra(cab*(Y<668),'col4'); correr(cab*(Y>=668),82,0,False)
r2=mask(lambda d:d.rounded_rectangle([1322,276,1492,432],26,fill=255),3)
muestra(r2,4)
r3=mask(lambda d:d.rounded_rectangle([1352,520,1492,668],26,fill=255),6)
muestra(r3,'col4')
# pilar derecho: prolongar la columna visible entre los dos rotulos
def pilar(y0,y1,x0,x1,ref):
    al_=rgb[ref[0]:ref[1],x0:x1].mean(0)
    for y in range(y0,y1): rgb[y,x0:x1]=al_
t=lambda x:304+0.287*(x-1465)
pilar(300,418,1490,1533,(430,460)); pilar(530,664,1490,1520,(664,690))
al[(X>=1490)&(X<1533)&(Y>=tope)&(Y<420)]=255
al[(X>=1490)&(X<1519)&(Y>530)&(Y<664)]=255
al[(X>=1519)&(Y>540)&(Y<660)]=0
for x in range(1486,1514):
    y0=int(t(x))-1
    for y in range(y0,y0+54): rgb[y,x]=rgb[int(round(y-0.287*30)),x-30]
al[(X>1512)&(X<1640)&(Y>200)&(Y<686)]=0
# borde del techo suavizado y restos de color
zona=(X>1465)&(X<1514)&(Y>290)&(Y<340)
al[zona]=(np.clip(Y-t(X)+.5,0,1)*255)[zona]
al[(X>1006)&(X<1026)&(Y>120)&(Y<150)]=0
# --- 4. muro: quitar el logo inventado
muro=mask(lambda d:d.polygon([(716,275),(1008,197),(1005,520),(760,494),(716,500)],fill=255))>0
lg=mask(lambda d:d.polygon([(745,470),(745,370),(820,280),(890,236),(950,232),(955,345),(880,365),(872,505),(830,520),(765,490)],fill=255),0,9)>0
lg&=muro
fit=muro&~lg
def base(x,y):
    x=(x-860)/150;y=(y-360)/150
    return np.stack([np.ones_like(x),x,y,x*x,y*y,x*y,x**3,y**3,x*x*y,x*y*y],-1)
C,_ ,_,_=np.linalg.lstsq(base(X[fit],Y[fit]),rgb[fit],rcond=None)
w=np.array(Image.fromarray((lg*255).astype('uint8')).filter(ImageFilter.GaussianBlur(4)))/255.; w=np.where(muro,w,0)[...,None]
rgb[:]=rgb*(1-w)+(base(X,Y)@C)*w
al_img=np.clip(np.dstack([rgb,al]),0,255).astype('uint8')
out=Image.fromarray(al_img,'RGBA')
# juntas tenues
ov=Image.new('RGBA',(W,H),0); d=ImageDraw.Draw(ov)
for x in (789,836,880,929): d.line([(x,245),(x,515)],fill=(120,140,190,60),width=1)
for (x0,y0,x1,y1) in ((720,311,1000,247),(720,398,1000,345),(720,470,1000,428)): d.line([(x0,y0),(x1,y1)],fill=(120,140,190,60),width=1)
ma=Image.fromarray(((w[...,0])*255).astype('uint8')); ov.putalpha(Image.fromarray((np.array(ov)[...,3]*(w[...,0])).astype('uint8')))
out.alpha_composite(ov)
# --- 5. isotipo real en perspectiva
iso=Image.open(os.path.join(WEB,'isotipo-jy.png')).convert('RGBA')
q=[(778,278),(962,232),(962,478),(778,512)]
def coef(dst,src):
    A=[];b=[]
    for (x,y),(u,v) in zip(dst,src):
        A+= [[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]]; b+=[u,v]
    return np.linalg.solve(np.array(A,float),np.array(b,float))
iso=iso.resize((iso.width*4,iso.height*4),Image.LANCZOS)
ss=3
co=coef([(x*ss,y*ss) for x,y in q],[(0,0),(iso.width,0),(iso.width,iso.height),(0,iso.height)])
wq=iso.transform((W*ss,H*ss),Image.PERSPECTIVE,co,Image.BICUBIC).resize((W,H),Image.LANCZOS)
gl=wq.getchannel('A').filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(5)).point(lambda v:min(255,int(v*.95)))
glow=Image.new('RGBA',(W,H),(255,255,255,0)); glow.putalpha(gl); out.alpha_composite(glow); out.alpha_composite(wq)
dst=os.path.join(WEB,'portada'); os.makedirs(dst,exist_ok=True)
fin=out.crop((60,20,1660,864))
fin.save(os.path.join(dst,'edificio.webp'),quality=90,method=6)
fin.resize((800,422),Image.LANCZOS).save(os.path.join(dst,'edificio-800.webp'),quality=88,method=6)
