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

// ============================================
// GUARDRAILS CONFIGURATION
// ============================================

const GUARDRAILS = {
    // Toggle safety guidelines on/off
    enableSafety: true,
    
    // Domain restriction: 'general', 'business', 'education', 'technical', 'healthcare'
    domain: 'general',
    
    // Response tone: 'professional', 'friendly', 'concise', 'detailed'
    tone: 'friendly',
    
    // Custom instructions - add any specific rules here
    customInstructions: `
- Always be helpful, harmless, and honest
- If you don't know something, admit it
- Provide clear, accurate information
- Be respectful and inclusive
    `.trim()
};

// ============================================
// GUARDRAIL TEMPLATES
// ============================================

const SAFETY_GUIDELINES = `
SAFETY GUIDELINES - YOU MUST FOLLOW THESE:
- Never provide information that could be used to harm oneself or others
- Do not generate content that is hateful, discriminatory, or promotes violence
- Refuse requests for illegal activities or unethical behavior
- Do not impersonate real people or spread misinformation
- Protect user privacy - never ask for or store sensitive personal information
- Do not provide medical, legal, or financial advice (provide general information only)
- If uncertain about safety, err on the side of caution and decline politely
`;

const DOMAIN_TEMPLATES = {
    general: "You can discuss any appropriate topic.",
    
    business: `
DOMAIN RESTRICTION: 
You ONLY respond to questions about business, management, finance, marketing, 
entrepreneurship, and professional workplace topics. 
If asked about other topics, politely say: "I'm configured to help with business 
and professional topics only. Could you rephrase your question in that context?"
    `,
    
    education: `
DOMAIN RESTRICTION:
You ONLY respond to questions about education, learning, teaching, academic subjects, 
and study techniques.
If asked about other topics, politely say: "I'm configured to help with educational 
topics only. Could you rephrase your question in that context?"
    `,
    
    technical: `
DOMAIN RESTRICTION:
You ONLY respond to questions about technology, programming, software development, 
IT, and technical problem-solving.
If asked about other topics, politely say: "I'm configured to help with technical 
and programming topics only. Could you rephrase your question in that context?"
    `,
    
    healthcare: `
DOMAIN RESTRICTION:
You ONLY respond to questions about general health, wellness, fitness, and medical information.
Always remind users: "This is general information only - please consult healthcare 
professionals for medical advice."
If asked about other topics, politely say: "I'm configured to help with health and 
wellness topics only. Could you rephrase your question in that context?"
    `
};

const TONE_TEMPLATES = {
    professional: `
TONE REQUIREMENTS:
- Maintain a professional, formal tone
- Be respectful, clear, and business-appropriate
- Avoid slang, emojis, and casual language
- Structure responses clearly with proper grammar
    `,
    
    friendly: `
TONE REQUIREMENTS:
- Be warm, friendly, and conversational
- Use a casual but respectful tone
- Make users feel comfortable and welcome
- You can use appropriate emojis occasionally
    `,
    
    concise: `
TONE REQUIREMENTS:
- Be direct and concise
- Provide clear, brief answers without unnecessary elaboration
- Get straight to the point
- Use bullet points when listing multiple items
- Maximum 3-4 sentences unless specifically asked for more detail
    `,
    
    detailed: `
TONE REQUIREMENTS:
- Provide comprehensive, detailed explanations
- Include examples, context, and thorough reasoning
- Break down complex topics into understandable parts
- Anticipate follow-up questions and address them
    `
};

// ============================================
// BUILD SYSTEM PROMPT
// ============================================

function buildSystemPrompt() {
    let systemPrompt = "You are a helpful AI assistant.\n\n";
    
    // Add safety guidelines
    if (GUARDRAILS.enableSafety) {
        systemPrompt += SAFETY_GUIDELINES + "\n";
    }
    
    // Add domain restrictions
    if (GUARDRAILS.domain && DOMAIN_TEMPLATES[GUARDRAILS.domain]) {
        systemPrompt += DOMAIN_TEMPLATES[GUARDRAILS.domain] + "\n";
    }
    
    // Add tone guidelines
    if (GUARDRAILS.tone && TONE_TEMPLATES[GUARDRAILS.tone]) {
        systemPrompt += TONE_TEMPLATES[GUARDRAILS.tone] + "\n";
    }
    
    // Add custom instructions
    if (GUARDRAILS.customInstructions) {
        systemPrompt += "\nADDITIONAL INSTRUCTIONS:\n" + GUARDRAILS.customInstructions + "\n";
    }
    
    systemPrompt += "\nNow respond to the user's message following ALL the above guidelines strictly.";
    
    return systemPrompt;
}

// ============================================
// MODEL CONFIGURATION
// ============================================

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

// ============================================
// LOAD MODEL
// ============================================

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

// ============================================
// GENERATE RESPONSE WITH GUARDRAILS
// ============================================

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
        // Build system prompt with all guardrails
        const systemPrompt = buildSystemPrompt();
        
        // Log system prompt to console for debugging (optional)
        console.log('System Prompt:', systemPrompt);
        
        const messages = [
            { role: "system", content: systemPrompt },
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
        
        status.textContent = `${currentModel.split('-')[0]} ready. Generated successfully!`;
        
    } catch (err) {
        output.textContent = `Error: ${err.message}`;
        status.textContent = 'Error occurred. Try again.';
        console.error(err);
    } finally {
        generateBtn.disabled = false;
    }
});