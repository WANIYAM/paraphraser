document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const textInput = document.getElementById('text-input');
    const inputWords = document.getElementById('input-words');
    const inputChars = document.getElementById('input-chars');
    const btnSample = document.getElementById('btn-sample');
    const btnClear = document.getElementById('btn-clear');
    const btnAnalyze = document.getElementById('btn-analyze');
    const btnAuto = document.getElementById('btn-auto');
    const btnCopy = document.getElementById('btn-copy');
    
    const strengthSlider = document.getElementById('strength-slider');
    const strengthVal = document.getElementById('strength-val');
    
    const outputPlaceholder = document.getElementById('output-placeholder');
    const outputEditor = document.getElementById('output-editor');
    const textContainer = document.getElementById('interactive-text-container');
    const alteredPercent = document.getElementById('altered-percent');
    
    const popover = document.getElementById('synonym-popover');
    const popoverTargetWord = document.getElementById('popover-target-word');
    const popoverClose = document.getElementById('popover-close');
    const synonymList = document.getElementById('synonym-list');
    const customSynonymInput = document.getElementById('custom-synonym');
    const btnCustomApply = document.getElementById('btn-custom-apply');
    const btnRestoreWord = document.getElementById('btn-restore-word');

    // State Variables
    let activeTokenElement = null;
    let tokensData = []; // Store raw token data from server

    const sampleText = "The rapid development of technology has changed how people communicate. Today, individuals can connect instantly across long distances. Although this has brought positive results, it has also created challenges for physical interaction. Therefore, we should balance digital communication with face-to-face contact.";

    // Update Input Stats
    function updateInputStats() {
        const text = textInput.value;
        const chars = text.length;
        const words = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
        inputWords.textContent = `${words} word${words !== 1 ? 's' : ''}`;
        inputChars.textContent = `${chars} character${chars !== 1 ? 's' : ''}`;
    }

    textInput.addEventListener('input', updateInputStats);

    // Slider listener
    strengthSlider.addEventListener('input', () => {
        strengthVal.textContent = `${strengthSlider.value}%`;
    });

    // Try Sample Button
    btnSample.addEventListener('click', () => {
        textInput.value = sampleText;
        updateInputStats();
    });

    // Clear Button
    btnClear.addEventListener('click', () => {
        textInput.value = '';
        updateInputStats();
        resetOutput();
    });

    function resetOutput() {
        outputPlaceholder.classList.remove('hidden');
        outputEditor.classList.add('hidden');
        textContainer.innerHTML = '';
        btnCopy.disabled = true;
        alteredPercent.textContent = '0%';
        closePopover();
    }

    // Process Text (Highlight or Auto Paraphrase)
    async function processText(autoRewrite) {
        const text = textInput.value.trim();
        if (!text) return;

        btnAnalyze.disabled = true;
        btnAuto.disabled = true;
        
        const activeBtn = autoRewrite ? btnAuto : btnAnalyze;
        const originalHTML = activeBtn.innerHTML;
        activeBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing...';

        try {
            const response = await fetch('/api/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text })
            });

            if (!response.ok) throw new Error('API request failed');

            const data = await response.json();
            tokensData = data.tokens;
            renderInteractiveText(data.tokens, autoRewrite);
        } catch (error) {
            console.error('Error analyzing text:', error);
            alert('Failed to analyze text. Please check if the Python server is running.');
        } finally {
            btnAnalyze.disabled = false;
            btnAuto.disabled = false;
            btnAnalyze.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i> Highlight Words';
            btnAuto.innerHTML = '<i class="fa-solid fa-bolt"></i> Auto Paraphrase';
        }
    }

    btnAnalyze.addEventListener('click', () => processText(false));
    btnAuto.addEventListener('click', () => processText(true));

    // Render Interactive Text View
    function renderInteractiveText(tokens, autoRewrite = false) {
        textContainer.innerHTML = '';
        
        // Find indices of rewriteable words
        const rewriteableIndices = [];
        tokens.forEach((t, i) => {
            if (t.is_word && t.is_rewriteable) {
                rewriteableIndices.push(i);
            }
        });

        // Determine which words to automatically paraphrase based on slider strength
        const strength = parseInt(strengthSlider.value) / 100;
        const targetCount = Math.round(rewriteableIndices.length * strength);
        
        // Shuffle indices to pick a random subset to auto-replace
        const shuffled = [...rewriteableIndices].sort(() => 0.5 - Math.random());
        const indicesToReplace = new Set(shuffled.slice(0, targetCount));
        
        tokens.forEach((token, index) => {
            if (token.is_word && token.is_rewriteable) {
                const span = document.createElement('span');
                span.className = `rewriteable POS-${token.pos}`;
                span.dataset.index = index;
                span.dataset.original = token.text;
                span.dataset.synonyms = JSON.stringify(token.synonyms);
                span.dataset.pos = token.pos;
                
                // Auto rewrite this word if selected
                if (autoRewrite && indicesToReplace.has(index) && token.synonyms.length > 0) {
                    // Pick a random synonym from the list
                    const randomSyn = token.synonyms[Math.floor(Math.random() * token.synonyms.length)];
                    span.textContent = randomSyn;
                    span.classList.add('altered');
                } else {
                    span.textContent = token.text;
                }
                
                span.addEventListener('click', (e) => {
                    e.stopPropagation();
                    // Pass the CURRENT text content and the list of synonyms
                    openPopover(span, span.textContent, token.synonyms);
                });
                
                textContainer.appendChild(span);
            } else {
                // To keep HTML spacing and formatting, escape the text content
                const textNode = document.createTextNode(token.text);
                textContainer.appendChild(textNode);
            }
        });

        outputPlaceholder.classList.add('hidden');
        outputEditor.classList.remove('hidden');
        btnCopy.disabled = false;
        updateAlteredStats();
    }

    // Popover Management
    function openPopover(element, word, synonyms) {
        activeTokenElement = element;
        popoverTargetWord.textContent = word;
        customSynonymInput.value = '';
        
        // Clear old synonyms
        synonymList.innerHTML = '';
        
        // Populate synonyms
        if (synonyms && synonyms.length > 0) {
            synonyms.forEach(syn => {
                const btn = document.createElement('button');
                btn.className = 'synonym-tag';
                btn.textContent = syn;
                btn.addEventListener('click', () => {
                    applyReplacement(syn);
                });
                synonymList.appendChild(btn);
            });
        } else {
            synonymList.innerHTML = '<span class="text-muted" style="font-size: 0.8rem;">No suggestions found.</span>';
        }

        // Show popover
        popover.classList.remove('hidden');

        // Position popover
        const rect = element.getBoundingClientRect();
        const popoverWidth = popover.offsetWidth;
        const popoverHeight = popover.offsetHeight;
        
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
        
        // Position below word
        let top = rect.bottom + scrollTop + 8;
        let left = rect.left + scrollLeft - (popoverWidth / 2) + (rect.width / 2);
        
        // Handle screen boundary clipping
        if (left < 10) left = 10;
        if (left + popoverWidth > window.innerWidth - 10) {
            left = window.innerWidth - popoverWidth - 10;
        }
        
        popover.style.top = `${top}px`;
        popover.style.left = `${left}px`;
    }

    function closePopover() {
        popover.classList.add('hidden');
        activeTokenElement = null;
    }

    popoverClose.addEventListener('click', closePopover);
    
    // Close popover when clicking anywhere else
    document.addEventListener('click', (e) => {
        if (!popover.classList.contains('hidden') && !popover.contains(e.target)) {
            closePopover();
        }
    });

    // Apply replacement word
    function applyReplacement(newWord) {
        if (!activeTokenElement) return;
        
        const originalWord = activeTokenElement.dataset.original;
        
        activeTokenElement.textContent = newWord;
        
        if (newWord.toLowerCase() !== originalWord.toLowerCase()) {
            activeTokenElement.classList.add('altered');
        } else {
            activeTokenElement.classList.remove('altered');
        }
        
        updateAlteredStats();
        closePopover();
    }

    // Manual Custom Synonym Apply
    function applyCustomReplacement() {
        const customVal = customSynonymInput.value.trim();
        if (customVal) {
            // Match capitalization of the original word if possible
            const original = activeTokenElement.dataset.original;
            let casedVal = customVal;
            
            if (original.isupper && original.isupper()) {
                casedVal = customVal.toUpperCase();
            } else if (original[0] === original[0].toUpperCase()) {
                casedVal = customVal.charAt(0).toUpperCase() + customVal.slice(1);
            }
            
            applyReplacement(casedVal);
        }
    }

    btnCustomApply.addEventListener('click', applyCustomReplacement);
    customSynonymInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            applyCustomReplacement();
        }
    });

    // Restore Word
    btnRestoreWord.addEventListener('click', () => {
        if (!activeTokenElement) return;
        const original = activeTokenElement.dataset.original;
        applyReplacement(original);
    });

    // Calculate Modification Stats
    function updateAlteredStats() {
        const totalWords = textContainer.querySelectorAll('.rewriteable').length;
        const alteredWords = textContainer.querySelectorAll('.rewriteable.altered').length;
        
        if (totalWords === 0) {
            alteredPercent.textContent = '0%';
            return;
        }
        
        const percent = Math.round((alteredWords / totalWords) * 100);
        alteredPercent.textContent = `${percent}%`;
    }

    // Copy to Clipboard
    btnCopy.addEventListener('click', () => {
        // Construct text by iterating child nodes of container to maintain layout/spaces
        let outputText = '';
        textContainer.childNodes.forEach(node => {
            outputText += node.textContent;
        });
        
        navigator.clipboard.writeText(outputText)
            .then(() => {
                const originalText = btnCopy.innerHTML;
                btnCopy.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
                btnCopy.classList.add('btn-secure');
                setTimeout(() => {
                    btnCopy.innerHTML = originalText;
                    btnCopy.classList.remove('btn-secure');
                }, 2000);
            })
            .catch(err => {
                console.error('Failed to copy: ', err);
                alert('Failed to copy to clipboard.');
            });
    });
});
