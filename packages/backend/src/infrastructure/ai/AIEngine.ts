import GeminiProvider from './GeminiProvider';
import { ContextEngine, Diagnostic } from './ContextEngine';
import MemoryManager from './MemoryManager';
import { GenerateOptions } from '../../core/ai/LLMProvider';

export class AIEngine {
  private provider: GeminiProvider;
  private memoryManager: MemoryManager;

  constructor() {
    this.provider = new GeminiProvider();
    this.memoryManager = new MemoryManager();
  }

  /**
   * Generates a code explanation based on workspace context
   */
  public async explainCode(
    projectId: string,
    userId: string,
    activeFilePath: string,
    activeFileContent: string,
    diagnostics?: Diagnostic[]
  ): Promise<string> {
    const structuredContext = await ContextEngine.gatherContext({
      projectId,
      activeFilePath,
      activeFileContent,
      diagnostics
    });

    const contextPrompt = ContextEngine.formatPrompt(structuredContext);
    
    // Fetch previous short term session memory
    const history = await this.memoryManager.getShortTermMemory(userId, projectId);
    const historyText = history.map(h => `${h.role.toUpperCase()}: ${h.text}`).join('\n');

    const prompt = `${contextPrompt}
${history.length > 0 ? `=== CONVERSATION HISTORY ===\n${historyText}\n\n` : ''}
Please explain the active code file in detail. Break down the logic, explain input parameters, and discuss overall time/space complexity. Keep it technical and concise.`;

    const systemInstruction = 'You are an elite software architect explaining complex codebases to developers.';
    const response = await this.provider.generate(prompt, { systemInstruction });

    // Save logs to short term memory
    await this.memoryManager.saveShortTermMemory(userId, projectId, 'user', `Explain code for ${activeFilePath}`);
    await this.memoryManager.saveShortTermMemory(userId, projectId, 'assistant', response);

    return response;
  }

  /**
   * Diagnoses compilation or execution errors and returns refactored code fixes
   */
  public async debugCode(
    projectId: string,
    userId: string,
    activeFilePath: string,
    activeFileContent: string,
    errorMsg: string,
    diagnostics?: Diagnostic[]
  ): Promise<string> {
    const structuredContext = await ContextEngine.gatherContext({
      projectId,
      activeFilePath,
      activeFileContent,
      diagnostics
    });

    const contextPrompt = ContextEngine.formatPrompt(structuredContext);

    const prompt = `${contextPrompt}
=== RUNTIME OR COMPILER ERROR ===
${errorMsg}

Please identify the bug causing this issue. Output a clean, refactored version of the code that resolves this error. Highlight what changes you made.`;

    const systemInstruction = 'You are a senior debugging assistant. Output safe, clean code fixes preserving user styles.';
    const response = await this.provider.generate(prompt, { systemInstruction, temperature: 0.1 });

    // Save to short term memory
    await this.memoryManager.saveShortTermMemory(userId, projectId, 'user', `Debug code for ${activeFilePath}: ${errorMsg}`);
    await this.memoryManager.saveShortTermMemory(userId, projectId, 'assistant', response);

    // Save resolved bug as a preference memory in long term storage
    await this.memoryManager.saveLongTermMemory(userId, projectId, 'resolved_bug', `fix:${activeFilePath}`, {
      error: errorMsg,
      timestamp: new Date()
    });

    return response;
  }

  /**
   * Generates new code blocks inline or scaffolds files
   */
  public async generateCode(
    projectId: string,
    userId: string,
    activeFilePath: string,
    activeFileContent: string,
    userPrompt: string,
    diagnostics?: Diagnostic[]
  ): Promise<string> {
    const structuredContext = await ContextEngine.gatherContext({
      projectId,
      activeFilePath,
      activeFileContent,
      diagnostics
    });

    // Retrieve coding preference styles (tabs, naming rules) from long-term memory
    const preferences = await this.memoryManager.getLongTermMemories(userId, projectId);
    const styleRule = preferences.find(p => p.type === 'preference' && p.key === 'style')?.value || 'Standard formatting';

    const contextPrompt = ContextEngine.formatPrompt(structuredContext);

    const prompt = `${contextPrompt}
=== CODING PREFERENCE AND STYLES ===
${styleRule}

=== USER GENERATION REQUEST ===
${userPrompt}

Please generate the code requested. Write only clean, syntactically correct code blocks, comments where necessary, and ensure imports align with the active workspace structure.`;

    const systemInstruction = 'You are a principal engineer. Output production-ready, clean code conforming to project style rules.';
    const response = await this.provider.generate(prompt, { systemInstruction });

    // Save logs to memory
    await this.memoryManager.saveShortTermMemory(userId, projectId, 'user', `Generate code: ${userPrompt}`);
    await this.memoryManager.saveShortTermMemory(userId, projectId, 'assistant', response);

    return response;
  }

  /**
   * Creates a detailed system design schema including Mermaid flowcharts
   */
  public async generateSystemDesign(
    projectId: string,
    userId: string,
    requirements: string
  ): Promise<string> {
    const prompt = `=== SYSTEM DESIGN REQUIREMENTS ===
${requirements}

Please design a comprehensive software architecture and systems design flow for this request. Include:
1. Microservices or modular component layout.
2. Data Flow mappings.
3. Database design proposals.
4. A Mermaid sequence or flow diagram block representing interactions.

Keep diagrams clear and quote node labels containing special characters.`;

    const systemInstruction = 'You are a Principal Software Architect detailing enterprise-grade system schemas.';
    const response = await this.provider.generate(prompt, { systemInstruction });

    await this.memoryManager.saveShortTermMemory(userId, projectId, 'user', `Generate System Design for: ${requirements}`);
    await this.memoryManager.saveShortTermMemory(userId, projectId, 'assistant', response);

    return response;
  }

  /**
   * Scaffolds step-by-step algorithms and yields animation coordinates for visualization
   */
  public async generateAlgorithm(
    projectId: string,
    userId: string,
    algorithmTopic: string
  ): Promise<string> {
    const prompt = `=== ALGORITHM SUBJECT ===
${algorithmTopic}

Please generate:
1. A step-by-step mathematical explanation of this algorithm.
2. Code implementation.
3. A JSON block representing array or node indices at each transition step to animate this algorithm in the client.

Ensure the JSON is strictly formatted and valid.`;

    const systemInstruction = 'You are a computer science professor teaching data structures and algorithms.';
    const response = await this.provider.generate(prompt, { systemInstruction });

    await this.memoryManager.saveShortTermMemory(userId, projectId, 'user', `Generate algorithm: ${algorithmTopic}`);
    await this.memoryManager.saveShortTermMemory(userId, projectId, 'assistant', response);

    return response;
  }
}

export default AIEngine;
