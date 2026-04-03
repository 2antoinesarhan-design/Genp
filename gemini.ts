import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const gemini = {
  async optimizeCV(data: any, country: string) {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are an expert career consultant specializing in global recruitment standards. 
      Your task is to optimize the provided CV data to perfectly align with the professional standards, cultural expectations, and recruitment norms of ${country}.

      Key Requirements:
      1. Structure & Terminology: Adapt the structure and wording to ${country}'s standards (e.g., 'Resume' vs 'CV', 'GPA' vs 'Grade', 'Summary' vs 'Profile').
      2. Content Optimization: Rewrite bullet points to be impact-oriented, using strong action verbs and quantifying achievements where possible.
      3. Cultural Nuance: Ensure the tone is appropriate for ${country}'s business culture (e.g., more direct for US, more formal for some European or Asian markets).
      4. ATS Optimization: Use industry-standard keywords relevant to the candidate's field that are commonly used in ${country}.
      5. Any Country: If the country is not explicitly known for a specific format, use the most widely accepted international professional standard (typically US/UK hybrid).

      Return the optimized data as a JSON object matching the input structure exactly. Do not add or remove top-level keys.

      Input Data: ${JSON.stringify(data)}`,
      config: {
        responseMimeType: "application/json"
      }
    });
    let text = response.text;
    if (text.includes('```')) {
      const match = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (match) {
        text = match[1];
      }
    }
    
    try {
      return JSON.parse(text);
    } catch (e) {
      console.error('Failed to parse AI response as JSON:', text);
      throw new Error('Invalid AI response format');
    }
  },

  async generateDocument(type: string, context: any) {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Generate a professional ${type} based on the following context: ${JSON.stringify(context)}. 
      If the type is 'cv', 'cover-letter', 'certificate', 'proposal', 'report', or 'contract', return a structured JSON object.
      If the type is 'profile', 'bio', or 'vcard', return a structured JSON object.
      
      Return the result as a JSON object with 'title', 'content' (markdown format), and 'metadata' fields.
      For 'vcard', include 'vcardData' in metadata.
      For 'profile', include 'profileData' in metadata matching the DigitalProfile interface.`,
      config: {
        responseMimeType: "application/json"
      }
    });
    let text = response.text;
    if (text.includes('```')) {
      const match = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (match) {
        text = match[1];
      }
    }
    try {
      return JSON.parse(text);
    } catch (e) {
      console.error('Failed to parse AI response as JSON:', text);
      throw new Error('Invalid AI response format');
    }
  },

  async generateSocialHub(links: any) {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Create a professional social hub page description based on these links: ${JSON.stringify(links)}. 
      Return a JSON object with 'title', 'description', and 'layout' (e.g., 'grid', 'list').`,
      config: {
        responseMimeType: "application/json"
      }
    });
    return JSON.parse(response.text);
  },

  async suggestImprovements(data: any) {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze this data and suggest 3-5 specific improvements to make it stand out.
      
      Data: ${JSON.stringify(data)}`
    });
    return response.text;
  },

  async generateProfileBio(data: any) {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Generate a professional, catchy bio for a digital profile based on this info: ${JSON.stringify(data)}. Keep it under 150 characters.`
    });
    return response.text;
  },

  async generateImage(prompt: string) {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
        },
      },
    });
    
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error('No image generated');
  }
};
