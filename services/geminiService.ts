import { GoogleGenAI, Type } from "@google/genai";
import { DOD, TestSuite, TaskBreakdownItem } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
const modelId = "gemini-2.5-flash"; 

export const refineRequirement = async (rawInput: string): Promise<string> => {
  const prompt = `
    You are an expert System Analyst. Convert the following raw input into a structured Requirement definition.
    Include:
    1. User Story (As a, I want, So that)
    2. Business Requirements
    3. Acceptance Criteria list
    
    Raw Input: "${rawInput}"
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
    });
    return response.text || rawInput;
  } catch (error) {
    console.error("AI Refine Error:", error);
    return rawInput;
  }
};

export const generateDOD = async (requirement: string): Promise<DOD> => {
  const prompt = `
    You are an expert System Analyst. Based on the following requirement, generate a comprehensive Definition of Done (DOD) following this EXACT template structure:
    1. Functional Requirement
    2. Technical & API Requirement
    3. UI/UX Requirement
    4. Security Requirement
    5. QA Requirement
    6. Documentation

    Requirement: "${requirement}"

    Return the response as a valid JSON object matching the schema.
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isFinalized: { type: Type.BOOLEAN, description: "Always false initially" },
            sections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  category: { type: Type.STRING },
                  items: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ["id", "category", "items"],
              },
            },
          },
          required: ["isFinalized", "sections"],
        },
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    return JSON.parse(text) as DOD;
  } catch (error) {
    console.error("AI DOD Generation Error:", error);
    throw error;
  }
};

export const generateTestSuites = async (requirement: string, dod: DOD): Promise<TestSuite[]> => {
  const dodText = dod.sections.map(s => `${s.category}:\n- ${s.items.join('\n- ')}`).join('\n\n');
  
  const prompt = `
    You are an expert QA Engineer. Based on the Requirement and the finalized Definition of Done (DOD) below, generate a comprehensive Test Suite.
    
    Requirement: "${requirement}"
    
    DOD:
    ${dodText}

    Create structured Test Suites. You must incorporate the following testing techniques:
    
    1. **Functional Testing**: Verify the happy path and core business logic.
    2. **Boundary Value Analysis**: Specifically test edge cases (e.g., min/max characters, zero values, max limits, empty inputs).
    3. **Equivalence Partitioning**: Group inputs into valid and invalid classes and test representative values (e.g., valid email format vs invalid format).
    4. **Negative Testing**: Verify error handling, invalid inputs, and system resilience.
    5. **Security & API**: Check authorization, data validation, and API contract compliance.

    Organize the output into logical Test Suites (e.g., "Functional Suite", "Boundary & Limits Suite", "Security Suite").
    Each Suite must have multiple Test Cases.
    Each Test Case needs specific steps and expected results.
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              name: { type: Type.STRING },
              cases: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    precondition: { type: Type.STRING },
                    steps: { type: Type.ARRAY, items: { type: Type.STRING } },
                    expectedResult: { type: Type.STRING },
                    status: { type: Type.STRING, enum: ["PENDING"] },
                  },
                  required: ["id", "title", "precondition", "steps", "expectedResult", "status"],
                },
              },
            },
            required: ["id", "name", "cases"],
          },
        },
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    return JSON.parse(text) as TestSuite[];
  } catch (error) {
    console.error("AI Test Gen Error:", error);
    throw error;
  }
};

export const generateTaskBreakdown = async (requirement: string, dod: DOD): Promise<TaskBreakdownItem[]> => {
  const dodText = dod.sections.map(s => `${s.category}:\n- ${s.items.join('\n- ')}`).join('\n\n');

  const prompt = `
    You are a Senior Developer. Break down this task into smaller, actionable technical sub-tasks based on the requirements and DOD.
    
    Requirement: "${requirement}"
    DOD Summary: ${dodText.substring(0, 500)}...

    Output a list of specific tasks (e.g., "Create database schema", "Implement API endpoint", "Write unit tests").
  `;

  try {
     const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              title: { type: Type.STRING },
              isDone: { type: Type.BOOLEAN },
            },
            required: ["id", "title", "isDone"],
          },
        },
      },
    });
    
    const text = response.text;
    if (!text) throw new Error("No response from AI");
    return JSON.parse(text) as TaskBreakdownItem[];
  } catch (error) {
    console.error("AI Breakdown Gen Error:", error);
    throw error;
  }
};

export const generateApiDocumentation = async (requirement: string, dod: DOD): Promise<string> => {
  const dodText = dod.sections.map(s => `${s.category}:\n- ${s.items.join('\n- ')}`).join('\n\n');

  const prompt = `
    You are a Technical Writer. Generate API Documentation in Markdown format based on the Requirement and DOD.
    If this task does not involve an API (e.g. only UI change, database migration, or manual process), return exactly "N/A".
    
    Structure:
    ### Endpoint: [METHOD] /path
    **Description**: ...
    
    #### Request Headers
    - ...
    
    #### Request Body
    \`\`\`json
    { ... }
    \`\`\`
    
    #### Response
    \`\`\`json
    { ... }
    \`\`\`
    
    #### Error Codes
    - ...

    Requirement: "${requirement}"
    DOD:
    ${dodText}
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
    });
    const text = response.text;
    return text || "N/A";
  } catch (error) {
    console.error("AI API Doc Gen Error:", error);
    return "N/A";
  }
};