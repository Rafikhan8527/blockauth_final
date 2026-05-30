# backend/winnowing.py
import sys
import json
import re
import hashlib

def winnowing_fingerprint(text, k=5, w=4):
    """
    Generate winnowing fingerprint for plagiarism detection.
    k = gram size (characters), w = window size
    """
    # Clean text: lowercase, remove punctuation, collapse whitespace
    text = re.sub(r'[^a-z0-9\s]', '', text.lower())
    text = re.sub(r'\s+', ' ', text).strip()
    
    if len(text) < k:
        return {'fingerprints': [], 'total_fingerprints': 0}
    
    # Generate k-grams (character level)
    kgrams = []
    for i in range(len(text) - k + 1):
        kgram = text[i:i+k]
        kgrams.append(kgram)
    
    # Hash each k-gram
    hashes = []
    for kgram in kgrams:
        hash_val = hashlib.md5(kgram.encode()).hexdigest()[:8]
        hashes.append(hash_val)
    
    # Winnowing: select minimum hash in each sliding window
    fingerprints = []
    for i in range(len(hashes) - w + 1):
        window = hashes[i:i+w]
        min_hash = min(window)
        min_pos = i + window.index(min_hash)
        fingerprints.append({
            'hash': min_hash,
            'position': min_pos
        })
    
    # Deduplicate consecutive same hashes
    unique_fingerprints = []
    last_hash = None
    for fp in fingerprints:
        if fp['hash'] != last_hash:
            unique_fingerprints.append(fp)
            last_hash = fp['hash']
    
    return {
        'fingerprints': [fp['hash'] for fp in unique_fingerprints],
        'total_fingerprints': len(unique_fingerprints)
    }

def jaccard_similarity(fp1, fp2):
    """Calculate Jaccard similarity between two fingerprint sets"""
    set1 = set(fp1)
    set2 = set(fp2)
    if len(set1) == 0 or len(set2) == 0:
        return 0.0
    intersection = len(set1 & set2)
    union = len(set1 | set2)
    return intersection / union

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print(json.dumps({"error": "No text provided"}))
        sys.exit(1)
    
    text = sys.argv[1][:100000]
    result = winnowing_fingerprint(text)
    print(json.dumps(result))