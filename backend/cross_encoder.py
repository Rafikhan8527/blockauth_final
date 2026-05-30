# backend/cross_encoder.py
import sys
import json
from sentence_transformers import CrossEncoder

# Load model once (cached)
model = CrossEncoder('cross-encoder/stsb-roberta-large')

def get_score(text1, text2):
    # Limit text length
    text1 = text1[:3000]
    text2 = text2[:3000]
    scores = model.predict([(text1, text2)])
    return float(scores[0])

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(json.dumps({"score": 0.0}))
        sys.exit(0)
    
    # Take first two arguments as text
    text1 = sys.argv[1]
    text2 = sys.argv[2]
    
    score = get_score(text1, text2)
    print(json.dumps({"score": score}))