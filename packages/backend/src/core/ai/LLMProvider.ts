export interface GenerateOptions {
  systemInstruction?: string;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface ILLMProvider {
  /**
   * General purpose content generation
   */
  generate(prompt: string, options?: GenerateOptions): Promise<string>;
}
