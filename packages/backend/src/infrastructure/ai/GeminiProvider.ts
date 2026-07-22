import { GoogleGenAI } from '@google/genai';
import { ILLMProvider, GenerateOptions } from '../../core/ai/LLMProvider';
import { config } from '../../config';

export class GeminiProvider implements ILLMProvider {
  private ai: GoogleGenAI | null = null;
  private modelName = 'gemini-1.5-flash'; // default cost-effective model

  constructor() {
    if (config.geminiApiKey) {
      try {
        this.ai = new GoogleGenAI({ apiKey: config.geminiApiKey });
        console.log('Gemini AI Provider initialized successfully.');
      } catch (err: any) {
        console.warn('Failed to initialize GoogleGenAI client:', err.message);
      }
    } else {
      console.warn('GEMINI_API_KEY is not configured. Running AI in simulated mode.');
    }
  }

  async generate(prompt: string, options?: GenerateOptions): Promise<string> {
    if (!this.ai) {
      return this.generateMockResponse(prompt, options);
    }

    try {
      const response = await this.ai.models.generateContent({
        model: this.modelName,
        contents: prompt,
        config: {
          systemInstruction: options?.systemInstruction,
          temperature: options?.temperature ?? 0.2,
          maxOutputTokens: options?.maxOutputTokens
        }
      });

      return response.text || '';
    } catch (error: any) {
      console.error('Gemini API execution failed:', error.message);
      return this.generateMockResponse(prompt, options);
    }
  }

  private generateMockResponse(prompt: string, options?: GenerateOptions): string {
    console.log(`[AI Mock] Generate request with prompt preview: "${prompt.substring(0, 100)}..."`);
    
    const lowerPrompt = prompt.toLowerCase();
    
    if (lowerPrompt.includes('explain') || lowerPrompt.includes('what does')) {
      return `### Code Explanation (Simulated Mode)\n\nThis is a simulated explanation because the **GEMINI_API_KEY** environment variable is missing.\n\n*   **Summary**: The selected code is analyzed here.\n*   **Complexity**: Time complexity is evaluated.\n*   **Usage**: Recommend key patterns to improve readability.`;
    }
    
    if (lowerPrompt.includes('debug') || lowerPrompt.includes('fix') || lowerPrompt.includes('error')) {
      return `// AI Debugger Fix (Simulated Mode)\n// Set your GEMINI_API_KEY to retrieve live fixes.\n\nconsole.log("Analyzing diagnostic markers...");\n// Simulated fix returned. Check your code syntax.`;
    }

    if (lowerPrompt.includes('algorithm') || lowerPrompt.includes('visualize')) {
      return JSON.stringify({
        title: "Bubble Sort Algorithm",
        steps: [
          { index: 0, array: [4, 2, 7, 1], highlight: [0, 1], action: "Compare 4 and 2" },
          { index: 1, array: [2, 4, 7, 1], highlight: [1, 2], action: "Swap. Compare 4 and 7" },
          { index: 2, array: [2, 4, 7, 1], highlight: [2, 3], action: "Compare 7 and 1" },
          { index: 3, array: [2, 4, 1, 7], highlight: [3], action: "7 is in final sorted position" }
        ],
        complexity: "O(N^2)"
      }, null, 2);
    }
    
    return `// Scaffolding generated code (Simulated Mode)\n// Please add a GEMINI_API_KEY in backend configuration.\n\nfunction placeholder() {\n  console.log("Simulated logic output");\n}`;
  }
}

export default GeminiProvider;
