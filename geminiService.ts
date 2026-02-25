import { GoogleGenAI, Type } from "@google/genai";
import { StudySheetData, MCQ, DictionaryItem } from "./types";

const ai = new GoogleGenAI({ 
  apiKey: import.meta.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY || process.env.API_KEY || "" 
});

// --- Image Generation Helper ---
const generateImage = async (prompt: string): Promise<string | undefined> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: {
        parts: [{ text: prompt }],
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
  } catch (e) {
    console.error("Failed to generate image", e);
  }
  return undefined;
};

// --- Existing Sheet Generation ---
export const generateStudySheets = async (
  input: string,
): Promise<StudySheetData[]> => {
  const prompt = `אתה "המחולל הפדגוגי", מומחה להוראת גמרא בישיבות תיכוניות.
  קיבלת כקלט טקסט מהגמרא. עליך לייצר דפי עבודה מקיפים המכסים את כל התוכן.
  
  זהה את המסכת והדף המדויקים וספק קישור לצורת הדף המקורית (למשל באתר daf-yomi.com).

  עבור כל סוגיה (דף עבודה), עליך לייצר:
  1. "vocabulary": מילים בארמית + תרגום.
  2. "concepts": מושגים + הסבר.
  3. comparison: טבלה מסכמת ושאלה עליה.
  4. review: 5 שאלות אמריקאיות.
  5. **independentWork**: דף עבודה עצמית הכולל:
     - openQuestions: 3 שאלות פתוחות על הבנת הסוגיה, כולל התשובה המלאה (question, answer).
     - clozeTask: קטע סיכום קצר של הסוגיה עם מילים חסרות (מיוצגות ע"י ________) ובנק מילים (wordBank).
     - matchingTask: משימת "מתיחת קו" בין שני עמודות (למשל מושג והגדרתו, או קושיה ותירוצה).
     - tableTask: טבלה לסיכום המקרה בגמרא (למשל: דמות, טענה, ראיה) כאשר חלק מהתאים ריקים או מכילים קווים להשלמה.
  6. **imagePrompt**: תיאור קצר ומדויק באנגלית ליצירת איור הממחיש את המקרה או המושג המרכזי בסוגיה (אם רלוונטי). אם אין צורך באיור, השאר ריק.
  7. **freeExplanation**: ביאור חופשי ורציף של קטע הגמרא (sourceText) בשפה פשוטה וברורה.
  8. **visualElement**: אלמנט ויזואלי להמחשת הנושא. בחר את הסוג המתאים ביותר (type): 'image' (תמונה - ספק תיאור באנגלית), 'timeline' (ציר זמן בפורמט mermaid תקני, הקפד על כותרת בשורה נפרדת), 'slogan' (משפט מחץ/סלוגן קליט), או 'none'. ב-content שים את התוכן.

  הנחיות ל-sourceText: ניקוּד מלא ועיצוב עם ירידות שורה לכל שלב לוגי.
  
  המקור: "${input}"
  `;

  const mcqSchema = {
    type: Type.OBJECT,
    properties: {
      question: { type: Type.STRING },
      options: { type: Type.ARRAY, items: { type: Type.STRING } },
      correctAnswerIndex: { type: Type.NUMBER },
    },
    required: ["question", "options", "correctAnswerIndex"],
  };

  const dictionaryItemSchema = {
    type: Type.OBJECT,
    properties: {
      term: { type: Type.STRING },
      definition: { type: Type.STRING },
    },
    required: ["term", "definition"],
  };

  const sheetSchema = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      masechet: { type: Type.STRING },
      perek: { type: Type.STRING },
      daf: { type: Type.STRING },
      originalDafLink: { type: Type.STRING },
      sourceText: { type: Type.STRING },
      freeExplanation: { type: Type.STRING },
      vocabulary: { type: Type.ARRAY, items: dictionaryItemSchema },
      concepts: { type: Type.ARRAY, items: dictionaryItemSchema },
      mermaidCode: { type: Type.STRING },
      imagePrompt: { type: Type.STRING },
      visualElement: {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING },
          content: { type: Type.STRING },
        },
      },
      questions: {
        type: Type.OBJECT,
        properties: {
          comparison: {
            type: Type.OBJECT,
            properties: {
              table: {
                type: Type.OBJECT,
                properties: {
                  headers: { type: Type.ARRAY, items: { type: Type.STRING } },
                  rows: {
                    type: Type.ARRAY,
                    items: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                },
              },
              question: mcqSchema,
            },
            required: ["table", "question"],
          },
          review: { type: Type.ARRAY, items: mcqSchema },
        },
        required: ["comparison", "review"],
      },
      independentWork: {
        type: Type.OBJECT,
        properties: {
          openQuestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                answer: { type: Type.STRING },
              },
            },
          },
          clozeTask: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING },
              wordBank: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
          matchingTask: {
            type: Type.OBJECT,
            properties: {
              sideA: { type: Type.ARRAY, items: { type: Type.STRING } },
              sideB: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
          tableTask: {
            type: Type.OBJECT,
            properties: {
              headers: { type: Type.ARRAY, items: { type: Type.STRING } },
              rows: {
                type: Type.ARRAY,
                items: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
            },
          },
        },
      },
    },
    required: [
      "title",
      "sourceText",
      "questions",
      "vocabulary",
      "concepts",
      "daf",
      "independentWork",
    ],
  };

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: { type: Type.ARRAY, items: sheetSchema },
      },
    });

    const results = JSON.parse(response.text) as StudySheetData[];

    // Generate images in parallel if prompts exist
    await Promise.all(
      results.map(async (sheet) => {
        if (sheet.imagePrompt && sheet.imagePrompt.length > 5) {
          sheet.imageUrl = await generateImage(sheet.imagePrompt);
        } else if (
          sheet.visualElement?.type === "image" &&
          sheet.visualElement.content.length > 5
        ) {
          sheet.imageUrl = await generateImage(sheet.visualElement.content);
        }
      }),
    );

    return results;
  } catch (error: any) {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: { type: Type.ARRAY, items: sheetSchema },
      },
    });

    const results = JSON.parse(response.text) as StudySheetData[];

    // Generate images in parallel if prompts exist
    await Promise.all(
      results.map(async (sheet) => {
        if (sheet.imagePrompt && sheet.imagePrompt.length > 5) {
          sheet.imageUrl = await generateImage(sheet.imagePrompt);
        } else if (
          sheet.visualElement?.type === "image" &&
          sheet.visualElement.content.length > 5
        ) {
          sheet.imageUrl = await generateImage(sheet.visualElement.content);
        }
      }),
    );

    return results;
  }
};

// --- Vocabulary Extraction Only ---
export const generateVocabularyOnly = async (
  input: string,
): Promise<StudySheetData[]> => {
  const prompt = `
  אתה מומחה לבלשנות ארמית ולגמרא. זהה את המקור (מסכת ודף) וספק קישור לצורת הדף המקורית.
  חלץ אך ורק אוצר מילים ומושגים מהטקסט, בחלוקה לסוגיות.

  המקור: "${input}"
  `;

  const dictionaryItemSchema = {
    type: Type.OBJECT,
    properties: {
      term: { type: Type.STRING },
      definition: { type: Type.STRING },
    },
    required: ["term", "definition"],
  };

  const sheetSchema = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      masechet: { type: Type.STRING },
      perek: { type: Type.STRING },
      daf: { type: Type.STRING },
      originalDafLink: { type: Type.STRING },
      sourceText: { type: Type.STRING },
      vocabulary: { type: Type.ARRAY, items: dictionaryItemSchema },
      concepts: { type: Type.ARRAY, items: dictionaryItemSchema },
    },
    required: ["title", "sourceText", "vocabulary", "concepts", "daf"],
  };

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: { type: Type.ARRAY, items: sheetSchema },
      },
    });

    const rawData = JSON.parse(response.text);
    return rawData.map((d: any) => ({
      ...d,
      mermaidCode: "",
      questions: {
        comparison: {
          table: { headers: [], rows: [] },
          question: { question: "", options: [], correctAnswerIndex: 0 },
        },
        review: [],
      },
    }));
  } catch (error) {
    throw new Error("נכשל בחילוץ המילים.");
  }
};

export const generateMasterQuiz = async (
  sheets: StudySheetData[],
): Promise<MCQ[]> => {
  const context = sheets
    .map(
      (s, i) => `
      יחידה ${i + 1}: ${s.title}
      אוצר מילים: ${s.vocabulary?.map((v) => v.term + "=" + v.definition).join(", ") || "אין"}
      מושגים: ${s.concepts?.map((c) => c.term + "=" + c.definition).join(", ") || "אין"}
    `,
    )
    .join("\n\n");

  const prompt = `צור מבחן מסכם של 12 שאלות MCQ על בסיס: ${context}`;

  const mcqSchema = {
    type: Type.OBJECT,
    properties: {
      question: { type: Type.STRING },
      options: { type: Type.ARRAY, items: { type: Type.STRING } },
      correctAnswerIndex: { type: Type.NUMBER },
    },
    required: ["question", "options", "correctAnswerIndex"],
  };

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: { type: Type.ARRAY, items: mcqSchema },
    },
  });
  return JSON.parse(response.text);
};

export const generateVocabularyQuiz = async (
  sheets: StudySheetData[],
): Promise<MCQ[]> => {
  let allVocab: DictionaryItem[] = [];
  sheets.forEach((sheet) => {
    if (sheet.vocabulary) allVocab.push(...sheet.vocabulary);
  });

  const uniqueVocab = Array.from(new Set(allVocab.map((v) => v.term))).map(
    (term) => allVocab.find((v) => v.term === term)!,
  );

  if (uniqueVocab.length >= 4) {
    return uniqueVocab
      .map((targetItem) => {
        const correctAnswer = targetItem.definition;
        const potentialDistractors = uniqueVocab
          .filter(
            (item) =>
              item.term !== targetItem.term &&
              item.definition !== targetItem.definition,
          )
          .map((item) => item.definition);
        const shuffledDistractors = potentialDistractors
          .sort(() => 0.5 - Math.random())
          .slice(0, 3);
        const options = [correctAnswer, ...shuffledDistractors].sort(
          () => 0.5 - Math.random(),
        );
        return {
          question: `מה פירוש המילה: "${targetItem.term}"?`,
          options: options,
          correctAnswerIndex: options.indexOf(correctAnswer),
        };
      })
      .sort(() => 0.5 - Math.random());
  }

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `צור בוחן מילים על: ${JSON.stringify(uniqueVocab)}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctAnswerIndex: { type: Type.NUMBER },
          },
        },
      },
    },
  });
  return JSON.parse(response.text);
};
