import * as webllm from "https://esm.run/@mlc-ai/web-llm";

const status = document.getElementById('status');
const promptInput = document.getElementById('prompt-input');
const generateBtn = document.getElementById('generate-btn');
const output = document.getElementById('output');
const modelSelect = document.getElementById('model-select');
const loadModelBtn = document.getElementById('load-model-btn');
const modelInfo = document.getElementById('model-info');

let engine = null;
let currentModel = null;

// Model descriptions
const modelDescriptions = {
    "TinyLlama-1.1B-Chat-v1.0-q4f16_1-MLC": "Fastest model, great for quick responses. Best for simple questions.",
    "Phi-2-q4f16_1-MLC": "Fast and capable. Good for most tasks with quick responses.",
    "Phi-3-mini-4k-instruct-q4f32_1-MLC": "Phi-3 Mini provides the best balance of speed and quality for your GTX 1050 Max-Q",
    "Phi-3-mini-4k-instruct-q4f16_1-MLC": "Highest quality Phi-3, but slower. Best for complex questions."
};

// Update model info when selection changes
modelSelect.addEventListener('change', () => {
    const selectedModel = modelSelect.value;
    modelInfo.textContent = modelDescriptions[selectedModel];
});

// Load model button
loadModelBtn.addEventListener('click', async () => {
    const selectedModel = modelSelect.value;
    
    // If same model is already loaded, don't reload
    if (currentModel === selectedModel && engine) {
        status.textContent = 'Model already loaded. Ready to chat!';
        return;
    }
    
    try {
        loadModelBtn.disabled = true;
        modelSelect.disabled = true;
        generateBtn.disabled = true;
        status.textContent = 'Loading model... This will take a few minutes on first load.';
        output.textContent = '';
        
        // Unload previous model if exists
        if (engine) {
            await engine.unload();
            engine = null;
        }
        
        // Load new model
        engine = await webllm.CreateMLCEngine(
            selectedModel,
            {
                initProgressCallback: (progress) => {
                    status.innerHTML = `<span class="progress">Loading: ${progress.text}</span>`;
                }
            }
        );
        
        currentModel = selectedModel;
        status.textContent = `${selectedModel.split('-')[0]} model loaded. Ready to chat!`;
        generateBtn.disabled = false;
        
    } catch (err) {
        status.textContent = `Error: ${err.message}`;
        console.error(err);
        generateBtn.disabled = true;
    } finally {
        loadModelBtn.disabled = false;
        modelSelect.disabled = false;
    }
});

// Generate response
generateBtn.addEventListener('click', async () => {
    if (!engine) {
        output.textContent = 'Please load a model first.';
        return;
    }
    
    const prompt = promptInput.value.trim();
    if (!prompt) {
        output.textContent = 'Please enter a prompt.';
        return;
    }
    
    output.textContent = '';
    generateBtn.disabled = true;
    status.textContent = 'Generating...';
    
    try {
        const messages = [
            { role: "user", content: prompt }
        ];
        
        // Stream the response
        const reply = await engine.chat.completions.create({
            messages,
            temperature: 0.7,
            max_tokens: 128,
            stream: true,
        });
        
        let fullResponse = '';
        for await (const chunk of reply) {
            const content = chunk.choices[0]?.delta?.content || '';
            fullResponse += content;
            output.textContent = fullResponse;
        }
        
        status.textContent = `${currentModel.split('-')[0]} ready. Generated successfully!`;
        
    } catch (err) {
        output.textContent = `Error: ${err.message}`;
        status.textContent = 'Error occurred. Try again.';
        console.error(err);
    } finally {
        generateBtn.disabled = false;
    }
});