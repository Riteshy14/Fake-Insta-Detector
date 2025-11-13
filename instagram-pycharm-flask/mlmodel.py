# mlmodel_fixed.py
# Retrains model while DROPPING username-based features that caused bias:
# - drops: numslengthusername, numslengthfullname, nameusername (these names match your dataset columns)
# Saves model_fixed.pkl and prints test accuracy + feature importances.

import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
import pickle
import json
import sklearn

# Adjust filename if your CSV has another name
CSV = "traininsta.csv"

df = pd.read_csv(CSV)

# Print column names for sanity
print("Columns in CSV:", df.columns.tolist())

# Map known columns (adjust names if different in your CSV)
# from earlier prints: profilepic, numslengthusername, fullnamewords, numslengthfullname,
# nameusername, descriptionlength, externalURL, private, posts, followers, follows, fake (target)
# If your target column is named differently, change TARGET below.
TARGET = "fake"

# Defensive: ensure target exists
if TARGET not in df.columns:
    raise RuntimeError(f"Target column '{TARGET}' not found in CSV. Columns: {df.columns.tolist()}")

# List of features to drop because they are username-driven and caused bias
username_features = [
    'numslengthusername',   # username length
    'numslengthfullname',   # fullname length
    'nameusername'          # name equals username flag
]

# Check which username features are present
present_username_features = [c for c in username_features if c in df.columns]
print("Dropping username features:", present_username_features)

# Prepare X,y
X = df.drop(columns=[TARGET] + present_username_features)
y = df[TARGET].astype(int)

# If there are non-numeric columns left, try to convert (simple)
X = X.copy()
for col in X.columns:
    if X[col].dtype == object:
        try:
            X[col] = pd.to_numeric(X[col].str.replace(',', '').fillna(0))
        except Exception:
            # fallback: label encode small cardinality
            X[col] = X[col].astype('category').cat.codes

# Train-test split
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

print("Training shape:", X_train.shape, "Test shape:", X_test.shape)

# Train a robust classifier (HistGradientBoosting is fast and handles numeric data well)
clf = HistGradientBoostingClassifier(random_state=42)
clf.fit(X_train, y_train)

# Evaluate
y_pred = clf.predict(X_test)
acc = accuracy_score(y_test, y_pred)
print("Test accuracy (fixed model):", acc)
print(classification_report(y_test, y_pred))
print("Confusion matrix:\n", confusion_matrix(y_test, y_pred))

# Feature importances (if available)
if hasattr(clf, "feature_importances_"):
    fi = clf.feature_importances_
    features = X.columns.tolist()
    importances = sorted(zip(features, fi), key=lambda x: -x[1])
    print("\nFeature importances:")
    for f, v in importances:
        print(f"{f:25s} {v:.4f}")

# Save model and metadata
with open("model_fixed.pkl", "wb") as f:
    pickle.dump(clf, f)

meta = {
    "sklearn_version": sklearn.__version__,
    "features": X.columns.tolist(),
    "accuracy_test": float(acc)
}
with open("model_fixed_metadata.json", "w") as f:
    json.dump(meta, f, indent=2)

print("Saved model_fixed.pkl and model_fixed_metadata.json")
