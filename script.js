document.addEventListener('DOMContentLoaded', () => {
    const generateBtn = document.getElementById('generate-btn');
    const dreamInput = document.getElementById('dream-input');
    const styleSelect = document.getElementById('title-style');
    
    const loader = document.getElementById('loader');
    const resultsWrapper = document.getElementById('results-wrapper');

    const titleContainer = document.getElementById('title-container');
    const summaryContainer = document.getElementById('summary-container');
    const analysisContainer = document.getElementById('analysis-container');
    const imagePromptContainer = document.getElementById('image-prompt-container');

    // NAYA: Image ke elements
    const imageContainer = document.getElementById('image-container');
    const imageLoader = document.getElementById('image-loader');
    const dreamImage = document.getElementById('dream-image');

    function addCopyIcon(parent, textToCopy) {
        const copyIcon = document.createElement('i');
        copyIcon.className = 'fas fa-copy copy-icon';
        copyIcon.title = 'Copy to clipboard';
        copyIcon.addEventListener('click', (e) => {
            e.stopPropagation();
            navigator.clipboard.writeText(textToCopy).then(() => {
                copyIcon.className = 'fas fa-check copy-icon';
                setTimeout(() => { copyIcon.className = 'fas fa-copy copy-icon'; }, 2000);
            }).catch(err => { console.error('Failed to copy: ', err); });
        });
        parent.appendChild(copyIcon);
    }

    // NAYA: Image generate karne wala function
    async function fetchDreamImage(prompt) {
        // Image loader dikhao, purani image hatao
        imageLoader.classList.remove('hidden');
        dreamImage.classList.add('hidden');
        dreamImage.src = ""; // Purani image ka source clear karo
        imageContainer.querySelector('h2').innerText = "Dream Visualization"; // Title reset karo

        try {
            const response = await fetch('http://127.0.0.1:5000/generate-image', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt: prompt }),
            });

            const data = await response.json();
            if (!response.ok) throw new Error(data.error || 'Image generation failed');

            // base64 data se image URL banakar image tag me daalna
            dreamImage.src = `data:image/png;base64,${data.image_base64}`;
            dreamImage.classList.remove('hidden');

        } catch (error) {
            console.error("Image generation error:", error);
            imageContainer.querySelector('h2').innerText = "Dream Visualization (Failed)"; // Title badal do error par
        } finally {
            imageLoader.classList.add('hidden'); // Loader hamesha hide karo
        }
    }

    generateBtn.addEventListener('click', async () => {
        const dreamText = dreamInput.value;
        const selectedStyle = styleSelect.value;

        if (dreamText.trim() === "") {
            alert("Please describe your dream first!");
            return;
        }

        loader.classList.remove('hidden');
        resultsWrapper.classList.add('hidden');
        generateBtn.disabled = true;

        try {
            // Step 1: Text Analysis fetch karna
            const analysisResponse = await fetch('http://127.0.0.1:5000/generate-analysis', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ dream: dreamText, style: selectedStyle }),
            });

            const analysisData = await analysisResponse.json();
            if (!analysisResponse.ok) throw new Error(analysisData.error || 'Something went wrong');
            
            // UI ko text data se update karna
            [titleContainer, summaryContainer, analysisContainer, imagePromptContainer].forEach(container => {
                const h2 = container.querySelector('h2');
                container.innerHTML = h2 ? `<h2>${h2.innerText}</h2><p></p>` : '';
            });

            if (analysisData.title) {
                const titleCard = document.createElement('div');
                titleCard.className = 'title-card';
                titleCard.textContent = analysisData.title;
                addCopyIcon(titleCard, analysisData.title);
                titleContainer.appendChild(titleCard);
            }
            if(summaryContainer.querySelector('p')) summaryContainer.querySelector('p').textContent = analysisData.summary || '';
            if(analysisContainer.querySelector('p')) analysisContainer.querySelector('p').textContent = analysisData.analysis || '';
            if(imagePromptContainer.querySelector('p')) imagePromptContainer.querySelector('p').textContent = analysisData.image_prompt || '';
            
            // Relevant sections me copy icons add karna
            if (analysisData.summary) addCopyIcon(summaryContainer, analysisData.summary);
            if (analysisData.analysis) addCopyIcon(analysisContainer, analysisData.analysis);
            if (analysisData.image_prompt) addCopyIcon(imagePromptContainer, analysisData.image_prompt);
            
            resultsWrapper.classList.remove('hidden');

            // Step 2: Agar image prompt mila hai, to image generate karna
            if (analysisData.image_prompt) {
                imageContainer.classList.remove('hidden');
                fetchDreamImage(analysisData.image_prompt);
            } else {
                imageContainer.classList.add('hidden'); // Agar prompt nahi hai to image section hide karo
            }

        } catch (error) {
            console.error('Error:', error);
            alert(`An error occurred: ${error.message}`);
        } finally {
            loader.classList.add('hidden');
            generateBtn.disabled = false;
        }
    });
});

