import { GoogleGenAI } from "@google/genai";

// If process.env.API_KEY is not working, paste your API key inside the quotes below.
// e.g. const HARDCODED_KEY = 'AIzaSy...';
const HARDCODED_KEY = ''; 

const apiKey = process.env.API_KEY || HARDCODED_KEY;

// Initialize client (use a dummy key if missing to prevent immediate crash, but calls will fail)
const ai = new GoogleGenAI({ apiKey: apiKey || 'missing-key' });

/**
 * Generates FFmpeg arguments based on a natural language request.
 * @param userPrompt The user's description of the task.
 * @param inputFilename The name of the input file.
 * @returns A string of FFmpeg arguments.
 */
export const generateFFmpegCommand = async (userPrompt: string, inputFilename: string): Promise<string> => {
  try {
    if (!apiKey) {
      throw new Error("Gemini API Key is missing. Please set process.env.API_KEY or fill in HARDCODED_KEY in services/geminiService.ts");
    }

    const systemInstruction = `
      You are an expert FFmpeg command generator.
      
      Your goal: Convert the user's natural language request into a valid set of FFmpeg arguments.
      
      CONTEXT:
      - The command will be executed as: ffmpeg -i "${inputFilename}" [YOUR_OUTPUT]
      - You are providing [YOUR_OUTPUT] only.
      
      RULES:
      1. Output ONLY the arguments string. No markdown, no explanations, no "ffmpeg", no "-i input".
      2. Always end with a suitable output filename (e.g., output.mp4, audio.mp3).
      3. Use standard codecs (libx264, aac) unless requested otherwise.
      4. If the user asks for complex filtering, use -filter_complex or -vf.
      5. Do not assume any other input files exist.
      
      EXAMPLES:
      User: "Make it black and white"
      Output: -vf hue=s=0 output.mp4

      User: "Convert to MP3"
      Output: -vn -acodec libmp3lame -q:a 2 audio.mp3
      
      User: "Speed up by 2x"
      Output: -filter:v "setpts=0.5*PTS" output.mp4
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: userPrompt,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.1, // Very low temperature for precision
      }
    });

    const text = response.text?.trim() || "";
    // Remove any markdown code block syntax if the model ignores instructions
    return text.replace(/^```(bash|sh)?\n/, '').replace(/\n```$/, '');
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Failed to generate command. Check console for details.");
  }
};