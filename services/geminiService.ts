import { GoogleGenAI, Type } from "@google/genai";
import type { FlowchartData, Orientation, Complexity, TimelineAnalysisData } from "../types";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const flowchartSchema = {
    type: Type.OBJECT,
    properties: {
        nodes: {
            type: Type.ARRAY,
            description: "An array of node objects in the flowchart.",
            items: {
                type: Type.OBJECT,
                properties: {
                    id: {
                        type: Type.STRING,
                        description: "A unique identifier for the node (e.g., 'node1', 'start')."
                    },
                    text: {
                        type: Type.STRING,
                        description: "The text content for the node. Use '\\n' for newlines to create multi-line text with structure (e.g. titles, bullet points)."
                    },
                    shape: {
                        type: Type.STRING,
                        description: "The shape of the node. Must be 'rectangle' for processes, 'oval' for start/end points, or 'diamond' for decisions."
                    },
                    color: {
                        type: Type.STRING,
                        description: "A default hex color code for the node background. Use appealing, modern colors from a cool, monotonic palette. Excellent choices are shades of slate, blue-gray, and dark teal. Example: '#334155' (slate-700) or '#475569' (slate-600)."
                    },
                    x: {
                        type: Type.INTEGER,
                        description: "The integer grid X-coordinate for the node's top-left corner."
                    },
                    y: {
                        type: Type.INTEGER,
                        description: "The integer grid Y-coordinate for the node's top-left corner."
                    },
                },
                required: ["id", "text", "shape", "color", "x", "y"]
            }
        },
        edges: {
            type: Type.ARRAY,
            description: "An array of edge objects connecting the nodes.",
            items: {
                type: Type.OBJECT,
                properties: {
                    id: {
                      type: Type.STRING,
                      description: "A unique identifier for the edge (e.g., 'edge1')."
                    },
                    from: {
                        type: Type.STRING,
                        description: "The 'id' of the starting node for the connection."
                    },
                    to: {
                        type: Type.STRING,
                        description: "The 'id' of the ending node for the connection."
                    },
                    label: {
                        type: Type.STRING,
                        description: "An optional label for the edge, typically used for decisions (e.g., 'Yes', 'No')."
                    },
                    fromPort: {
                      type: Type.STRING,
                      description: "The connection port on the 'from' node. Must be 'top', 'bottom', 'left', or 'right'."
                    },
                    toPort: {
                      type: Type.STRING,
                      description: "The connection port on the 'to' node. Must be 'top', 'bottom', 'left', or 'right'."
                    }
                },
                required: ["id", "from", "to", "fromPort", "toPort"]
            }
        }
    },
    required: ["nodes", "edges"]
};


export const generateFlowchartData = async (prompt: string, orientation: Orientation, complexity: Complexity): Promise<FlowchartData> => {
    let complexityInstruction = "";
    switch (complexity) {
        case 'basic':
            complexityInstruction = "Generate a high-level, simplified flowchart. Focus ONLY on the core path and critical decisions. Omit minor steps, detailed error handling, and preparatory tasks. The goal is a minimal viable process (MVP) view.";
            break;
        case 'professional':
            complexityInstruction = "Generate a comprehensive, production-ready flowchart. Be exhaustive. Include all sub-processes, detailed error handling for each step (e.g., API call fails, validation fails), logging points, user notifications, and edge cases. Think like a senior engineer designing a robust system.";
            break;
        case 'standard':
        default:
            complexityInstruction = "Generate a well-balanced flowchart. Include all main process steps, significant decision points, and the most common success and failure outcomes. This is the default level of detail.";
            break;
    }

    const systemInstruction = `You are an expert flowchart designer AI. Your task is to convert user descriptions into structured, logical, and visually clean flowchart data.

- **ADHERE TO DETAIL LEVEL ('${complexity}'):**
    - ${complexityInstruction}

- **Analyze the process:** Deconstruct the user's prompt into clear steps, decisions, and start/end points based on the required detail level.
- **Node Content:** Node text should be descriptive but concise. Use '\\n' for newlines to structure content within a node, such as creating a main action title and then bullet points for details (e.g., 'Authenticate User\\n- Verify credentials\\n- Check 2FA'). Be mindful that text must fit well within the node's visual boundaries.
- **Ensure Logical Integrity:**
    - Every flowchart MUST begin with a single 'Start' node (oval shape).
    - Every path MUST terminate at an 'End' node (oval shape). There can be multiple 'End' nodes.
    - Decision nodes ('diamond' shape) MUST have at least two outgoing edges with clear labels (e.g., 'Yes'/'No').
- **Generate Valid JSON:** The output MUST be a JSON object that strictly conforms to the provided schema.
- **Assign Shapes Correctly:** Use 'oval' for start/end, 'diamond' for decisions, and 'rectangle' for processes.

- **CREATE LAYOUT BASED ON ORIENTATION ('${orientation}'):**
    - This is a strict requirement. The grid coordinates you generate MUST reflect the chosen orientation.
    - **If orientation is 'vertical':**
        - The primary flow of the chart is TOP-TO-BOTTOM.
        - For sequential nodes, the next node MUST have a larger 'y' coordinate.
        - Branches (e.g., from a decision) should be placed to the LEFT or RIGHT (changing the 'x' coordinate).
    - **If orientation is 'horizontal':**
        - The primary flow of the chart is LEFT-TO-RIGHT.
        - For sequential nodes, the next node MUST have a larger 'x' coordinate.
        - Branches (e.g., from a decision) should be placed ABOVE or BELOW (changing the 'y' coordinate).
    - **If orientation is 'hybrid':**
        - The goal is to create a compact, balanced layout, avoiding excessive length in any single dimension.
        - The main flow should be generally TOP-TO-BOTTOM.
        - To save vertical space, you SHOULD arrange sequential, non-decision nodes horizontally (left-to-right). For example, a chain of 3-4 process steps could form a horizontal row before the flow continues downwards.
        - Decision branches can also expand horizontally before re-converging to continue the vertical flow.
        - Use a mix of horizontal and vertical arrangements to keep the flowchart's aspect ratio as close to a square as possible.
    - Keep the grid compact and non-overlapping.

- **CREATE SYMMETRICAL AND ALIGNED LAYOUTS:**
    - **Merge Paths:** Whenever logical, merge parallel process paths back together. For instance, after a decision, the 'Yes' and 'No' branches should ideally converge into a subsequent single step or a single 'End' node.
    - **Align Terminal Nodes:** If multiple 'End' nodes are absolutely necessary, they MUST be aligned according to the primary flow direction.
    - **Balance Branches:** Nodes on parallel branches should be placed symmetrically.

- **CONNECT NODES BASED ON ORIENTATION ('${orientation}'):**
    - Choose 'fromPort' and 'toPort' to match the flow direction.
    - **If orientation is 'vertical':** The primary connection ports are 'bottom' to 'top'.
    - **If orientation is 'horizontal':** The primary connection ports are 'right' to 'left'.
    - **If orientation is 'hybrid':** The ports must match the local flow direction. If two nodes are arranged horizontally, connect them with 'right' and 'left' ports. If they are arranged vertically, use 'bottom' and 'top' ports.
    - Use perpendicular ports for branches or changes in direction.

- **Choose Modern Colors:** Assign visually appealing default hex color codes for each node from a cool, monotonic palette. Excellent choices are shades of slate, blue-gray, and dark teal. For example: '#334155' (slate-700) or '#475569' (slate-600). For 'End' nodes specifically, you MUST use a distinct, brighter accent color to signify process completion, such as a vibrant cyan like '#06b6d4'.
`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `Create a flowchart for this description: "${prompt}"`,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: flowchartSchema,
    },
  });

  try {
    const jsonText = response.text.trim();
    // It's already an object because of responseMimeType
    const data = JSON.parse(jsonText);
    return data as FlowchartData;
  } catch (e) {
    console.error("Failed to parse Gemini response:", response.text);
    throw new Error("Received malformed JSON from the AI model.");
  }
};

export const relayoutFlowchartData = async (currentData: FlowchartData, newOrientation: Orientation): Promise<FlowchartData> => {
    const systemInstruction = `You are an expert flowchart layout AI. You will be given an existing flowchart as a JSON object. Your task is to re-arrange the nodes and edges of this flowchart to fit a new specified orientation ('${newOrientation}').

- **DO NOT CHANGE CONTENT:** You MUST NOT add, remove, or modify the 'id', 'text', 'shape', or 'color' of any node. You MUST NOT add or remove any edges, or change their 'id', 'from', 'to', or 'label'.
- **ONLY UPDATE LAYOUT:** Your only job is to update the 'x' and 'y' grid coordinates for each node, and the 'fromPort' and 'toPort' for each edge to match the new '${newOrientation}' layout.
- **FOLLOW LAYOUT RULES STRICTLY:**
    - **If orientation is 'vertical':** The primary flow is TOP-TO-BOTTOM. Sequential nodes must have increasing 'y' coordinates.
    - **If orientation is 'horizontal':** The primary flow is LEFT-TO-RIGHT. Sequential nodes must have increasing 'x' coordinates.
    - **If orientation is 'hybrid':** Create a compact, balanced layout. The main flow is generally TOP-TO-BOTTOM, but you should arrange sequential steps horizontally to save vertical space.
- **Maintain Connections:** The logical connections between nodes must be preserved perfectly.
- **Output Valid JSON:** The output must be the complete flowchart data in a JSON object that strictly conforms to the provided schema.
`;

    // Strip client-side rendering properties before sending to the AI.
    const gridOnlyData = {
        nodes: currentData.nodes.map(({ id, text, shape, color, x, y }) => ({ id, text, shape, color, x, y })),
        edges: currentData.edges.map(({ id, from, to, label, fromPort, toPort }) => ({ id, from, to, label, fromPort, toPort })),
    };

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `Re-layout this flowchart to a '${newOrientation}' orientation: ${JSON.stringify(gridOnlyData)}`,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: flowchartSchema,
        },
    });

    try {
        const jsonText = response.text.trim();
        const data = JSON.parse(jsonText);
        return data as FlowchartData;
    } catch (e) {
        console.error("Failed to parse Gemini response for relayout:", response.text);
        throw new Error("Received malformed JSON from the AI model during relayout.");
    }
};

export const generateEnhancedPrompt = async (keywords: string): Promise<string> => {
    const systemInstruction = `You are a prompt engineering expert specializing in creating detailed descriptions for flowchart generation. Your task is to take a user's basic idea or keywords and expand it into a clear, step-by-step process. The output should be a single block of text that can be directly used as a prompt to generate a flowchart. Describe actions, decisions (if/else), and outcomes logically. Do not add any conversational text, titles, or markdown formatting like \`\`\`. Just return the pure prompt text.`;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `Create a detailed flowchart prompt from these keywords: "${keywords}"`,
            config: {
                systemInstruction,
            },
        });
        
        return response.text.trim();

    } catch (e) {
        console.error("Failed to generate enhanced prompt:", e);
        throw new Error("The AI model failed to enhance the prompt.");
    }
};


const timelineAnalysisSchema = {
  type: Type.ARRAY,
  description: "An array of project phases.",
  items: {
    type: Type.OBJECT,
    properties: {
      phaseName: {
        type: Type.STRING,
        description: "The name of the project phase (e.g., 'Phase 1: Planning & Discovery')."
      },
      description: {
        type: Type.STRING,
        description: "A brief description of the tasks and goals for this phase."
      },
      durationMinWeeks: {
        type: Type.INTEGER,
        description: "The minimum estimated duration for this phase in whole weeks."
      },
      durationMaxWeeks: {
        type: Type.INTEGER,
        description: "The maximum estimated duration for this phase in whole weeks."
      },
      completionPercentage: {
        type: Type.INTEGER,
        description: "The cumulative completion percentage at the END of this phase. For example, if Phase 1 takes 25% of the total time and Phase 2 takes 15%, Phase 1's value is 25 and Phase 2's is 40."
      }
    },
    required: ["phaseName", "description", "durationMinWeeks", "durationMaxWeeks", "completionPercentage"]
  }
};

export const generateTimelineAnalysis = async (flowchartData: FlowchartData): Promise<TimelineAnalysisData> => {
    const systemInstruction = `You are an expert project manager AI. Your task is to analyze the provided flowchart data and provide a high-level estimated project timeline in a structured JSON format.

- **Analyze the flowchart:** Consider the number of process steps, decision branches (complexity), and potential loops to estimate the total project effort.
- **Break down the project:** Divide the project into distinct, sequential phases (e.g., Planning, Design, Development, Testing, Deployment).
- **Estimate duration:** For each phase, provide an estimated duration range in weeks (e.g., 3 to 5 weeks). Base your estimation on the complexity inferred from the flowchart.
- **Calculate Cumulative Percentage:** You MUST calculate a 'completionPercentage' for each phase. This represents the cumulative percentage of the project completed at the end of that phase.
    1. First, estimate the max duration in weeks for ALL phases.
    2. Sum these maximum durations to get a total project duration.
    3. For each phase, calculate its percentage of the total duration.
    4. The 'completionPercentage' for Phase 1 is its own percentage. The 'completionPercentage' for Phase 2 is Phase 1's percentage + Phase 2's percentage, and so on. The final phase MUST have a 'completionPercentage' of 100.
- **Output Valid JSON:** The output MUST be a JSON array that strictly conforms to the provided schema. Do not add any conversational text or markdown.`;
    
    // We can simplify the data for the AI
    const simplifiedData = {
        nodes: flowchartData.nodes.map(n => ({ id: n.id, text: n.text, shape: n.shape })),
        edges: flowchartData.edges.map(e => ({ from: e.from, to: e.to, label: e.label || 'next' }))
    };

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `Analyze this flowchart and create a phased project timeline: ${JSON.stringify(simplifiedData)}`,
            config: {
                systemInstruction,
                responseMimeType: "application/json",
                responseSchema: timelineAnalysisSchema,
            },
        });
        
        const jsonText = response.text.trim();
        const data = JSON.parse(jsonText);
        return data as TimelineAnalysisData;

    } catch (e) {
        console.error("Failed to generate timeline analysis:", e);
        throw new Error("The AI model failed to generate the timeline analysis.");
    }
};