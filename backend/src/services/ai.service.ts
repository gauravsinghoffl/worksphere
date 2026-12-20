
import { z } from "zod";

const requestSchema = z.object({
  message: z.string().trim().min(1).max(2000),
});

export type AIRequest = z.infer<typeof requestSchema>;

export interface AIResponse {
  answer: string;
  provider: string;
  citations: string[];
}

interface AIProvider {
  generate(message: string): Promise<AIResponse>;
}

class MockAIProvider implements AIProvider {
  async generate(message: string): Promise<AIResponse> {
    return {
      answer: `WorkSphere AI received your question: "${message}". I am currently running in mock mode. Connect a configured AI provider to generate contextual answers.`,
      provider: "mock",
      citations: [],
    };
  }
}

const provider: AIProvider = new MockAIProvider();

export async function generateAIResponse(
  input: unknown
): Promise<AIResponse> {
  const parsed = requestSchema.parse(input);

  return provider.generate(parsed.message);
}
