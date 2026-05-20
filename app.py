import os
import re
from flask import Flask, request, jsonify, render_template
import nltk
from nltk.corpus import wordnet

# Initialize Flask App
app = Flask(__name__, template_folder='templates', static_folder='static')

# Set NLTK data path to the local directory
base_dir = os.path.dirname(os.path.abspath(__file__))
nltk_data_dir = os.path.join(base_dir, 'nltk_data')
nltk.data.path.append(nltk_data_dir)

def get_wordnet_pos(treebank_tag):
    """Map Penn Treebank POS tags to WordNet POS tags."""
    if treebank_tag.startswith('J'):
        return 'a'  # Adjective
    elif treebank_tag.startswith('V'):
        return 'v'  # Verb
    elif treebank_tag.startswith('N'):
        return 'n'  # Noun
    elif treebank_tag.startswith('R'):
        return 'r'  # Adverb
    return None

def match_casing(original, suggestion):
    """Ensure the suggested synonym matches the capitalization of the original word."""
    if original.isupper():
        return suggestion.upper()
    elif original.istitle():
        return suggestion.capitalize()
    return suggestion

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/analyze', methods=['POST'])
def analyze():
    data = request.get_json() or {}
    text = data.get('text', '')
    
    if not text:
        return jsonify({"tokens": []})
        
    # Split text into tokens including whitespace and punctuation
    # Regex matches: words (including contraction apostrophes), non-words/punctuation, or whitespace
    raw_tokens = re.findall(r"\w+(?:'\w+)?|[^\w\s]|\s+", text)
    
    words_only = []
    word_indices = []
    
    for idx, token in enumerate(raw_tokens):
        # Identify words (containing alphanumeric characters)
        if re.match(r"^\w+(?:'\w+)?$", token):
            words_only.append(token)
            word_indices.append(idx)
            
    # Tag POS
    try:
        pos_tags = nltk.pos_tag(words_only)
    except Exception as e:
        # Fallback if NLTK is not properly initialized
        pos_tags = [(w, 'NN') for w in words_only]
        
    # Build final response tokens
    response_tokens = []
    for idx, token in enumerate(raw_tokens):
        if idx in word_indices:
            word_idx = word_indices.index(idx)
            word, pos = pos_tags[word_idx]
            wn_pos = get_wordnet_pos(pos)
            
            synonyms = []
            is_rewriteable = False
            
            if wn_pos:
                try:
                    # Get synsets
                    syn_set = set()
                    for syn in wordnet.synsets(word, pos=wn_pos):
                        for lemma in syn.lemmas():
                            syn_word = lemma.name().replace('_', ' ')
                            if syn_word.lower() != word.lower():
                                # Match casing
                                cased_syn = match_casing(word, syn_word)
                                syn_set.add(cased_syn)
                    synonyms = sorted(list(syn_set))
                    if synonyms:
                        is_rewriteable = True
                except Exception as e:
                    pass
            
            # Map tag to a user-friendly label for CSS styling classes
            pos_label = "Other"
            if pos.startswith('N'): pos_label = "Noun"
            elif pos.startswith('V'): pos_label = "Verb"
            elif pos.startswith('J'): pos_label = "Adjective"
            elif pos.startswith('R'): pos_label = "Adverb"
            
            response_tokens.append({
                "text": token,
                "is_word": True,
                "is_rewriteable": is_rewriteable,
                "pos": pos_label,
                "synonyms": synonyms
            })
        else:
            response_tokens.append({
                "text": token,
                "is_word": False,
                "is_rewriteable": False,
                "pos": None,
                "synonyms": []
            })
            
    return jsonify({"tokens": response_tokens})

# For local development
if __name__ == '__main__':
    app.run(debug=True, port=5000)
