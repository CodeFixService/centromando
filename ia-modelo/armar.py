# Recorta el vocabulario del modelo multilingüe a español (textos en minúscula y sin tildes, como los deja CFX_IA.norm).
import json,re,unicodedata,sys,glob,gzip,hashlib,os,shutil
import numpy as np, onnx, onnxruntime as rt
from onnx import numpy_helper as nh
from tokenizers import Tokenizer
from wordfreq import top_n_list
S,V_=sys.argv[1],sys.argv[2]  # carpeta de trabajo (ver LEEME.md) y versión (v1, v2…)
AQUI=os.path.dirname(os.path.abspath(__file__)); APPS=os.path.dirname(os.path.dirname(AQUI))
norm=lambda s:''.join(c for c in unicodedata.normalize('NFD',s.lower()) if not 0x300<=ord(c)<=0x36f)
tk=Tokenizer.from_file(S+'/mod/tokenizer.json'); tj=json.load(open(S+'/mod/tokenizer.json')); V=tj['model']['vocab']
W=set(map(norm,top_n_list('es',200000)))|set(map(norm,top_n_list('en',8000)))
W|=set(norm(w) for w in json.load(open(S+'/pal/package/index.json')))
# palabras de las 6 apps (menús, frases, ayudas)
for r in 'centromando despegapyme billetera reservaki bicitaller estacionamiento'.split():
    for f in glob.glob(APPS+'/'+r+'/**/*.js',recursive=True)+glob.glob(APPS+'/'+r+'/**/*.html',recursive=True):
        if 'node_modules' in f or 'pruebas' in f: continue
        W|=set(re.findall(r'[a-z0-9]{2,20}',norm(open(f,encoding='utf-8',errors='ignore').read())))
W=sorted(w for w in W if len(w)<=24); print('palabras',len(W))
usa={}
for i in range(0,len(W),200):
    for x in tk.encode(' '.join(W[i:i+200]),add_special_tokens=False).ids: usa[x]=usa.get(x,0)+1
ok=re.compile(r'^▁?[\x21-\x7e]*$')
K={0,1,2,3}
frec=set(); 
for w in top_n_list('es',60000): frec|=set(tk.encode(norm(w),add_special_tokens=False).ids)
for i,(p,_) in enumerate(V):
    if i<4: continue
    if i in frec or usa.get(i,0)>=2: K.add(i)
    elif ok.match(p) and p==p.lower() and len(p.replace('▁',''))<=3: K.add(i)
    elif len(p)==1 and (p in '¿¡°$€–—…“”•' ): K.add(i)
K=sorted(k for k in K if k<250001); print('vocab',len(K))
m=onnx.load(S+'/mod/model_quantized.onnx')
for t in m.graph.initializer:
    if t.name=='embeddings.word_embeddings.weight_quantized':
        a=nh.to_array(t); t.CopyFrom(nh.from_array(a[K].copy(),t.name))
os.makedirs(S+'/sal',exist_ok=True); onnx.save(m,S+'/sal/modelo.onnx')
# solo hace falta el vector promedio: [pieza, puntaje]
json.dump({'v':[[V[k][0],round(V[k][1],4)] for k in K]},open(S+'/sal/vocab.json','w'),ensure_ascii=False,separators=(',',':'))
print(os.path.getsize(S+'/sal/modelo.onnx')/1e6,os.path.getsize(S+'/sal/vocab.json')/1e6)
# comparación original vs recorte
nt=Tokenizer.from_str(json.dumps({**tj,'added_tokens':tj['added_tokens'][:4],'model':{**tj['model'],'vocab':[V[k] for k in K]}}))
A,B=rt.InferenceSession(S+'/mod/model_quantized.onnx'),rt.InferenceSession(S+'/sal/modelo.onnx')
def v(s,t,x):
    i=np.array([t.encode(x).ids]);o=s.run(None,{'input_ids':i,'attention_mask':np.ones_like(i),'token_type_ids':np.zeros_like(i)})[0][0].mean(0);return o/np.linalg.norm(o)
F=['vendi 3 tazas con tarjeta','cuanto me debe juan perez','quiero cuadrar la caja del turno','agendar hora para manana a las cinco','cachai como hago un descuento al tiro','arreglar la bici del cabro con pinchazo','boleta electronica sii folio 1234','recuerdame llamar al proveedor de harina','¿como cambio el horario de atencion?','patente bbcl23 estacionada en el 14','cortinas black out con instalacion','weon no me funciona la weá']
F=[norm(f) for f in F]
print([round(float(v(A,tk,f)@v(B,nt,f)),4) for f in F])
# motor onnxruntime-web (solo CPU, trae el cargador adentro) y todo en trozos de 2 MB comprimidos, con su huella
ORT=S+'/mod/ort/package/dist/'
open(S+'/sal/motor.mjs','w').write(re.sub(r'(?m)^//# sourceMappingURL=.*$','',open(ORT+'ort.wasm.bundle.min.mjs',encoding='utf-8').read()))
shutil.copy(ORT+'ort-wasm-simd-threaded.wasm',S+'/sal/motor.wasm')
D=os.path.join(AQUI,V_,''); os.makedirs(D,exist_ok=True)
for f in os.listdir(D): os.remove(D+f)
T=2<<20; n=0; A=[]
for k in ('motor.mjs','motor.wasm','vocab.json','modelo.onnx'):
    z=gzip.compress(open(S+'/sal/'+k,'rb').read(),9,mtime=0); P=[]
    for i in range(0,len(z),T):
        b=z[i:i+T]; nom='p%02d.bin'%n; n+=1; open(D+nom,'wb').write(b); P.append([nom,len(b),hashlib.sha256(b).hexdigest()])
    A.append({'k':k,'p':P})
s=json.dumps({'v':int(V_[1:]),'a':A},separators=(',',':')); open(D+'indice.json','w').write(s)
print(n,'trozos',sum(p[1] for a in A for p in a['p'])/1e6,'MB'); print('sha indice',hashlib.sha256(s.encode()).hexdigest())
