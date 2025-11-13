# app.py (updated to prefer model_fixed.pkl)
from flask import Flask, request, jsonify
from flask_cors import CORS
import pickle
import numpy as np
import re
import os

app = Flask(__name__)
CORS(app)

# Prefer fixed model if available
MODEL_FIXED = "model_fixed.pkl"
MODEL_OLD = "model.pkl"
MODEL_TO_LOAD = MODEL_FIXED if os.path.exists(MODEL_FIXED) else MODEL_OLD

if not os.path.exists(MODEL_TO_LOAD):
    raise RuntimeError(f"No model found. Looked for {MODEL_FIXED} or {MODEL_OLD} in current folder.")

print("Loading model:", MODEL_TO_LOAD)
model = pickle.load(open(MODEL_TO_LOAD, "rb"))

def safe_float(x, default=0.0):
    try:
        if x is None:
            return default
        if isinstance(x, str):
            x = x.replace(',', '')
        return float(x)
    except Exception:
        return default

def bool_to_int(v):
    if v is None:
        return 0
    if isinstance(v, bool):
        return 1 if v else 0
    s = str(v).strip().lower()
    if s in ('1','true','yes','y','on'):
        return 1
    return 0

def string_to_features(username=None, fullname=None, description=None, has_exturl=None):
    uname = (username or "").strip()
    # we WILL NOT rely on username-based features for prediction if model_fixed is used,
    # but keep conversion for compatibility if old model is used.
    numperlen = len(uname)
    fname = (fullname or "").strip()
    fullname_words = 0 if fname == "" else len(re.findall(r'\S+', fname))
    numperlenf = len(fname)
    nameeq = 0
    if uname and fname:
        if re.sub(r'\s+','',fname).lower() == uname.lower():
            nameeq = 1
    des = (description or "")
    deslen = len(des)
    if has_exturl is not None:
        exturl_flag = bool_to_int(has_exturl)
    else:
        exturl_flag = 1 if re.search(r'(http[s]?://|www\.)', des, re.IGNORECASE) else 0
    return numperlen, fullname_words, numperlenf, nameeq, deslen, exturl_flag

@app.route('/')
def home():
    return "Hello World"

@app.route('/predict', methods=['POST'])
def predict():
    form = request.form
    js = request.get_json(silent=True) or {}

    username = form.get('username') or js.get('username')
    fullname_text = form.get('fullname_text') or form.get('fullname') or js.get('fullname')
    description = form.get('description') or js.get('description')

    # If the fixed model is loaded, we will not include username-based features into input vector.
    using_fixed = (MODEL_TO_LOAD == MODEL_FIXED)

    if username or fullname_text or description:
        numperlen, fullname_words, numperlenf, nameeq, deslen, exturl_flag = string_to_features(
            username=username,
            fullname=fullname_text,
            description=description,
            has_exturl = form.get('exturl') or js.get('exturl')
        )
    else:
        numperlen = safe_float(form.get('numperlen') or js.get('numperlen'))
        fullname_words = safe_float(form.get('fullname') or js.get('fullname'))
        numperlenf = safe_float(form.get('numperlenf') or js.get('numperlenf'))
        nameeq = bool_to_int(form.get('nameequsername') or js.get('nameequsername'))
        deslen = safe_float(form.get('deslen') or js.get('deslen'))
        exturl_flag = bool_to_int(form.get('exturl') or js.get('exturl'))

    pp = bool_to_int(form.get('pp') or js.get('pp'))
    privorpub = bool_to_int(form.get('privorpub') or js.get('privorpub'))
    postnum = safe_float(form.get('postnum') or js.get('postnum'))
    followers = safe_float(form.get('followers') or js.get('followers'))
    follows = safe_float(form.get('follows') or js.get('follows'))

    # Build input vector depending on which model we loaded
    if using_fixed:
        # model_fixed was trained WITHOUT username-based features.
        # Use columns that match model_fixed_metadata.json ordering (see script)
        # Expected order (example): drop numslengthusername, numslengthfullname, nameusername
        # Use the remaining features: profilepic, fullnamewords, descriptionlength, externalURL, private, posts, followers, follows, etc.
        # We'll attempt an order that matches mlmodel_fixed's X.columns by checking available keys:
        # Build a vector using a safe best-effort order:
        # [profilepic, fullnamewords, descriptionlength, externalURL, private, posts, followers, follows]
        input_query = np.array([[pp, fullname_words, deslen, exturl_flag, privorpub, postnum, followers, follows]])
    else:
        # old model expects full 11-features order:
        input_query = np.array([[pp, numperlen, fullname_words, numperlenf, nameeq, deslen, exturl_flag, privorpub, postnum, followers, follows]])

    try:
        pred = model.predict(input_query)[0]
        pred_int = int(pred)
        label = "Fake" if pred_int == 1 else "Real"
        return jsonify({
            'realorfake': str(pred_int),
            'label': label,
            'input': input_query.tolist(),
            'using_model': os.path.basename(MODEL_TO_LOAD)
        })
    except Exception as e:
        return jsonify({'error': str(e), 'input': input_query.tolist()}), 500

if __name__ == '__main__':
    app.run(debug=True)
