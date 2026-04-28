/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI } from "@google/genai";
import { MASTER_PROMPT, ChatMessage } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const model = "gemini-3.1-pro-preview";

export async function processNotes(noteContent: string) {
  const prompt = `
  ${MASTER_PROMPT}
  
  CONTEXT: The user has just uploaded their notes.
  NOTES CONTENT:
  """
  ${noteContent}
  """
  
  TASK: Perform Phase 1 (Note Processing) and provide exactly:
  1. The "Big Picture" (3 sentences)
  2. The Knowledge Map (bulleted list)
  3. The Missing Links
  `;

  const response = await ai.models.generateContent({
    model,
    contents: [{ parts: [{ text: prompt }] }],
  });

  return response.text;
}

export async function sendMessage(
  noteContent: string,
  history: ChatMessage[],
  newMessage: string
) {
  const prompt = `
  ${MASTER_PROMPT}

  GROUNDING NOTES:
  """
  ${noteContent}
  """

  CURRENT TASK: Respond to the user's latest message using the Socratic Tutoring Logic (Phase 2) or specific Study Modes (Phase 3) if requested.

  IMPORTANT: If this is a Socratic response that helps explain a concept, conclude your response naturally, and the system will handle the confidence prompt.

  LATEST MESSAGE: ${newMessage}
  `;

  const contents = [
    ...history.map((msg) => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.text }],
    })),
    {
      role: "user",
      parts: [{ text: prompt }],
    },
  ];

  const response = await ai.models.generateContent({
    model,
    contents: contents as any,
  });

  return response.text;
}

export async function deepDive(noteContent: string, concept: string) {
  const prompt = `
  ${MASTER_PROMPT}
  
  GROUNDING NOTES:
  """
  ${noteContent}
  """
  
  TASK: Perform a "Deep Dive" for the concept: "${concept}".
  Format your response exactly as follows:
  1. Overview: A concise explanation.
  2. Key Sub-topics: A list of specific areas within this concept found in the notes.
  3. Related Concepts: How this connects to other parts of the syllabus.
  4. Socratic Exploration: 3-5 high-level questions to guide deeper thinking.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: [{ parts: [{ text: prompt }] }],
  });

  return response.text;
}
