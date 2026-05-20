import os
import nltk

def download_data():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    nltk_data_dir = os.path.join(base_dir, 'nltk_data')
    
    if not os.path.exists(nltk_data_dir):
        os.makedirs(nltk_data_dir)
        
    print(f"Downloading NLTK data to {nltk_data_dir}...")
    
    # Download packages to the local project folder
    nltk.download('punkt', download_dir=nltk_data_dir)
    nltk.download('punkt_tab', download_dir=nltk_data_dir)
    nltk.download('averaged_perceptron_tagger', download_dir=nltk_data_dir)
    nltk.download('averaged_perceptron_tagger_eng', download_dir=nltk_data_dir)
    nltk.download('wordnet', download_dir=nltk_data_dir)
    nltk.download('omw-1.4', download_dir=nltk_data_dir)
    
    print("NLTK data download completed successfully.")

if __name__ == '__main__':
    download_data()
