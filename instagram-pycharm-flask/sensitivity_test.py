# sensitivity_test.py
import pickle
import numpy as np

model = pickle.load(open('model.pkl','rb'))

def predict(vec):
    p = model.predict(np.array([vec]))[0]
    print("vec:", vec, "->", p, " label:", "Fake" if int(p)==1 else "Real")

# baseline (what you sent)
base = [1, 14, 1, 12, 0, 0, 0, 1, 1, 102, 91]
predict(base)

# try adding bio (deslen=30)
v = base.copy(); v[5] = 30
predict(v)

# try more posts
v = base.copy(); v[8] = 5
predict(v)

# try public account
v = base.copy(); v[7] = 0
predict(v)

# try followers higher
v = base.copy(); v[9] = 2000
predict(v)

# combination: bio + posts + public
v = base.copy(); v[5]=40; v[8]=10; v[7]=0
predict(v)
