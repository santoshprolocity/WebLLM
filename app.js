import * as webllm from "https://esm.run/@mlc-ai/web-llm";

const status = document.getElementById('status');
const promptInput = document.getElementById('prompt-input');
const generateBtn = document.getElementById('generate-btn');
const output = document.getElementById('output');

let engine = null;

// Initialize the engine
(async function() {
    try {
        status.textContent = 'Loading model... This will take a few minutes on first load.';
        
        // Create the engine with a small, fast model
        // You can change this to other models from https://webllm.mlc.ai/
        engine = await webllm.CreateMLCEngine(
            "Phi-3-mini-4k-instruct-q4f16_1-MLC", // Model optimized for web
            {
                initProgressCallback: (progress) => {
                    status.innerHTML = `<span class="progress">Loading: ${progress.text}</span>`;
                }
            }
        );
        
        status.textContent = 'Model loaded. Ready to chat!';
        generateBtn.disabled = false;
        
    } catch (err) {
        status.textContent = `Error: ${err.message}`;
        console.error(err);
    }
})();

// Generate response
generateBtn.addEventListener('click', async () => {
    if (!engine) {
        output.textContent = 'Model not loaded yet. Please wait.';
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
            max_tokens: 512,
            stream: true,
        });
        
        let fullResponse = '';
        for await (const chunk of reply) {
            const content = chunk.choices[0]?.delta?.content || '';
            fullResponse += content;
            output.textContent = fullResponse;
        }
        
        status.textContent = 'Model loaded. Ready to chat!';
        
    } catch (err) {
        output.textContent = `Error: ${err.message}`;
        status.textContent = 'Error occurred. Try again.';
        console.error(err);
    } finally {
        generateBtn.disabled = false;
    }
});