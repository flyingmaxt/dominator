# Prints the control points and roll coefficients that course.js holds.
#   python3 export.py [solution.npy]
import os,sys,numpy as np
os.chdir(os.path.dirname(os.path.abspath(__file__)));src=sys.argv[1] if len(sys.argv)>1 else 'solution.npy'
sys.argv=['solve.py','167.0332846787864','58','1']
exec(open('solve.py').read().split("if __name__=='__main__':")[0])
X=np.load(src);C,R,q=unpack(X[None]);f=lambda v:('%.4f'%v).rstrip('0').rstrip('.').replace('-0.','-.').lstrip('0') or '0'
f2=lambda v:(lambda s:s if s not in('-','') else '0')(('%.4f'%v).rstrip('0').rstrip('.').replace('0.','.',1) if abs(v)<1 else ('%.4f'%v).rstrip('0').rstrip('.'))
rows=['['+','.join(f2(v) for v in p)+']' for p in C[0]]
out='const heart=[\n'+''.join(' '+','.join(rows[i:i+5])+',\n' for i in range(0,len(rows),5)).rstrip(',\n')+'\n]\n'
r=[f2(v) for v in R[0]]
out+='const roll=[\n'+''.join(' '+','.join(r[i:i+16])+',\n' for i in range(0,len(r),16)).rstrip(',\n')+'\n]\n'
print(out)
