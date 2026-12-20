
import type { Request, Response } from "express";
import { ZodError } from "zod";
import { generateAIResponse } from "../services/ai.service.js";

export async function askAI(req: Request, res: Response) {
  try {
    const result = await generateAIResponse(req.body);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        message: "Invalid AI request. Message must be 1–2000 characters.",
      });
    }

    console.error("AI request failed:", error);

    return res.status(500).json({
      success: false,
      message: "AI service is temporarily unavailable.",
    });
  }
}
