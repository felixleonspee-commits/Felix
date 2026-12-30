import zipfile,pickle,numpy as np,onnx,io,sys
from onnx import helper as h,TensorProto as T,numpy_helper as nh
def load(p):
    z=zipfile.ZipFile(p);pre=[n for n in z.namelist() if n.endswith('data.pkl')][0][:-8]
    class U(pickle.Unpickler):
        def find_class(s,m,n):
            if n=='_rebuild_tensor_v2': return lambda st,off,size,stride,*a:np.frombuffer(z.read(pre+'data/'+st[1]),st[0])[off:off+int(np.prod(size))].reshape(size)
            if n=='OrderedDict': import collections;return collections.OrderedDict
            if n.endswith('Storage'): return {'FloatStorage':'<f4','HalfStorage':'<f2'}[n]
            raise pickle.UnpicklingError(m+'.'+n)
        def persistent_load(s,i): return (i[1],i[2])
    d=U(io.BytesIO(z.read(pre+'data.pkl'))).load();return d.get('params',d.get('params_ema',d))
a,b=load(sys.argv[1]),load(sys.argv[2]);w=float(sys.argv[3]);P={k:(w*a[k].astype('f4')+(1-w)*b[k].astype('f4')) for k in a}
N,I=[],[];x='x';ks=sorted({int(k.split('.')[1]) for k in P})
for k in ks:
    W=P[f'body.{k}.weight'];y=f'y{k}'
    if W.ndim==4: I+=[nh.from_array(W,f'w{k}'),nh.from_array(P[f'body.{k}.bias'],f'b{k}')];N.append(h.make_node('Conv',[x,f'w{k}',f'b{k}'],[y],pads=[1]*4))
    else: I.append(nh.from_array(W.reshape(-1,1,1),f'w{k}'));N.append(h.make_node('PRelu',[x,f'w{k}'],[y]))
    x=y
I.append(nh.from_array(np.array([1,1,4,4],'f4'),'sc'));N+=[h.make_node('DepthToSpace',[x],['s'],blocksize=4,mode='CRD'),h.make_node('Resize',['x','','sc'],['u'],mode='nearest',coordinate_transformation_mode='asymmetric',nearest_mode='floor'),h.make_node('Add',['s','u'],['o'])]
f=lambda n:h.make_tensor_value_info(n,T.FLOAT,[1,3,None,None]);m=h.make_model(h.make_graph(N,'g',[f('x')],[f('o')],I),opset_imports=[h.make_opsetid('',13)]);m.ir_version=8;onnx.checker.check_model(m);onnx.save(m,'sr.onnx');print(len(ks),'Ebenen')
