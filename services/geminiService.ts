import { GoogleGenAI, Type, Schema } from "@google/genai";
import { QuizQuestion } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Schema for quiz questions
const quizSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    question: { type: Type.STRING, description: "The quiz question about Scratch." },
    options: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "4 possible answers.",
    },
    correctAnswer: { type: Type.STRING, description: "The correct answer from the options." },
  },
  required: ["question", "options", "correctAnswer"],
};

export const generateScratchQuiz = async (difficulty: 'easy' | 'hard'): Promise<QuizQuestion | null> => {
  try {
    const prompt = difficulty === 'easy' 
      ? "Generate a simple multiple-choice question about Scratch programming blocks (Motion, Looks, Sound, etc.) suitable for a beginner student."
      : "Generate a challenging multiple-choice question about Scratch programming logic, variables, or operators suitable for a Grade 9 student.";

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: quizSchema,
        systemInstruction: "You are a Scratch Programming teacher for Thai students (M.3). Output the question and answers in Thai language."
      },
    });

    if (response.text) {
      return JSON.parse(response.text) as QuizQuestion;
    }
    return null;
  } catch (error) {
    console.error("Error generating quiz:", error);
    // Fallback question in Thai
    return {
        question: "บล็อกคำสั่ง 'Move 10 steps' อยู่ในหมวดหมู่ใด?",
        options: ["Motion", "Looks", "Sound", "Control"],
        correctAnswer: "Motion"
    };
  }
};
