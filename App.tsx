import React, { useState, useEffect, useRef } from "react";
import { generateStudySheets, generateVocabularyOnly } from "./geminiService";
import { StudySheetData, AppStatus, SavedSheet } from "./types";
import StudySheet from "./components/StudySheet";
import IndependentWorkSheet from "./components/IndependentWorkSheet";
import GoogleFormExporter from "./components/GoogleFormExporter";
import ClassroomManager from "./components/ClassroomManager";
import MasterQuiz from "./components/MasterQuiz";
import QuizSetupModal from "./components/QuizSetupModal";

type GenerationMode = "SHEETS" | "VOCAB" | null;
type DisplayView = "TEACHER" | "INDEPENDENT";

const App: React.FC = () => {
  const [mode, setMode] = useState<GenerationMode>(null);
  const [displayView, setDisplayView] = useState<DisplayView>("TEACHER");
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [sheets, setSheets] = useState<StudySheetData[]>([]);
  const [savedSheets, setSavedSheets] = useState<SavedSheet[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<"save" | null>(null);

  const [showFormExporter, setShowFormExporter] = useState(false);
  const [isClassroomMode, setIsClassroomMode] = useState(false);

  const [showMasterQuiz, setShowMasterQuiz] = useState(false);
  const [quizMode, setQuizMode] = useState<"general" | "vocabulary">("general");

  const [showQuizSetup, setShowQuizSetup] = useState(false);
  const [exportTarget, setExportTarget] = useState<
    StudySheetData | StudySheetData[] | null
  >(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const urlParams = new URLSearchParams(window.location.search);
  const isEmbed = urlParams.get("view") === "embed";

  useEffect(() => {
    const stored = localStorage.getItem("gemara_generator_saved");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        // Ensure all items have a valid string ID
        const sanitized = Array.isArray(parsed) ? parsed.map((item: any, index: number) => ({
            ...item,
            id: item.id ? String(item.id) : `generated-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 9)}`
        })) : [];
        setSavedSheets(sanitized);
      } catch (e) {
        console.error("Failed to parse saved sheets", e);
        // If parsing fails, clear storage to prevent persistent errors
        localStorage.removeItem("gemara_generator_saved");
      }
    }
  }, []);

  const updateSavedSheets = (newList: SavedSheet[]) => {
    try {
      localStorage.setItem("gemara_generator_saved", JSON.stringify(newList));
      setSavedSheets(newList);
    } catch (e) {
      console.error("LocalStorage error:", e);
      alert("שגיאה בשמירה: נפח האחסון מלא. נסה למחוק דפים ישנים מהספרייה.");
    }
  };

  const handleGenerate = async () => {
    if (!input.trim()) return;
    setStatus(AppStatus.LOADING);
    setError(null);
    setSheets([]);
    try {
      let results: StudySheetData[] = [];
      if (mode === "VOCAB") {
        results = await generateVocabularyOnly(input);
      } else {
        results = await generateStudySheets(input);
      }
      setSheets(results);
      setStatus(AppStatus.GENERATED);
      setDisplayView("TEACHER"); // Reset view to teacher on new gen
    } catch (err: any) {
      setError(
        "אופס! קרתה תקלה ביצירת התוכן. אנא ודאו שהזנתם מקור תקין ונסו שוב.",
      );
      setStatus(AppStatus.ERROR);
    }
  };

  const handleSaveToLibrary = () => {
    if (sheets.length === 0) return;
    
    // Create a single entry for the current session (grouping all sheets)
    const newEntry: SavedSheet = {
      id: `save-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      date: new Date().toLocaleDateString("he-IL", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      sheets: sheets,
      mainTitle: mode === "VOCAB" ? `(מילים) ${sheets[0].title}` : sheets[0].title + (sheets.length > 1 ? ` (+${sheets.length - 1})` : ''),
    };

    updateSavedSheets([newEntry, ...savedSheets]);
    setCopyFeedback("save");
    setTimeout(() => setCopyFeedback(null), 3000);
  };

  const handleDeleteAll = () => {
    if (window.confirm('האם אתה בטוח שברצונך למחוק את כל דפי העבודה מהספרייה? פעולה זו אינה הפיכה.')) {
      setSavedSheets([]);
      localStorage.removeItem('gemara_generator_saved');
    }
  };

  const handleDeleteSaved = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (window.confirm('מחיקת דף עבודה: האם להמשיך?')) {
      setSavedSheets((prev) => {
        // Convert both to strings for comparison to be safe
        const targetId = String(id);
        const index = prev.findIndex(s => String(s.id) === targetId);
        
        if (index === -1) {
            console.error("Could not find item to delete with id:", targetId);
            return prev;
        }

        const newList = [...prev];
        newList.splice(index, 1); // Remove exactly one item
        
        localStorage.setItem("gemara_generator_saved", JSON.stringify(newList));
        return newList;
      });
    }
  };

  const loadSaved = (entry: SavedSheet) => {
    setSheets(entry.sheets);
    const isVocab =
      entry.mainTitle.includes("(מילים)") ||
      !entry.sheets[0].questions?.review?.length;
    setMode(isVocab ? "VOCAB" : "SHEETS");
    setStatus(AppStatus.GENERATED);
    setDisplayView("TEACHER");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleStartQuizFromLibrary = (
    selectedIds: string[],
    qMode: "general" | "vocabulary",
  ) => {
    const selectedEntries = savedSheets.filter((s) =>
      selectedIds.includes(s.id),
    );
    const allSheets = selectedEntries.flatMap((entry) => entry.sheets);
    if (allSheets.length === 0) return;
    setSheets(allSheets);
    setQuizMode(qMode);
    setShowQuizSetup(false);
    setShowMasterQuiz(true);
  };

  const handleInstantMasterQuiz = () => {
    setQuizMode(mode === "VOCAB" ? "vocabulary" : "general");
    setShowMasterQuiz(true);
  };

  const resetHome = () => {
    setStatus(AppStatus.IDLE);
    setSheets([]);
    setInput("");
    setMode(null);
  };

  const handleExportLibrary = () => {
    const sessionData = localStorage.getItem("gemara_classroom_session");
    const backupObject = {
      version: 2,
      timestamp: new Date().toISOString(),
      library: savedSheets,
      classroomSession: sessionData ? JSON.parse(sessionData) : null,
    };
    const blob = new Blob([JSON.stringify(backupObject, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `gemara_backup_${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
  };

  const handleImportLibrary = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target?.result as string);
        const library = Array.isArray(parsed) ? parsed : parsed.library || [];
        updateSavedSheets([
          ...savedSheets,
          ...library.filter(
            (li: any) => !savedSheets.some((s) => s.id === li.id),
          ),
        ]);
        alert("✅ הספרייה עודכנה.");
      } catch (err) {
        alert("שגיאה בקריאת הקובץ.");
      }
    };
    reader.readAsText(file);
  };

  const handleExportHtml = () => {
    const content = document.getElementById("printable-content");
    if (!content) return;

    const htmlContent = `
<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${sheets[0]?.title || "דף עבודה"}</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Assistant:wght@300;400;600;700&family=Frank+Ruhl+Libre:wght@400;700&display=swap" rel="stylesheet">
    <style>
      body { font-family: 'Assistant', sans-serif; background-color: #f5f5f4; }
      .gemara-font { font-family: 'Frank Ruhl+Libre', serif; }
      @media print {
        .no-print { display: none !important; }
        body { background-color: white; }
      }
    </style>
</head>
<body class="p-8">
    <div class="max-w-5xl mx-auto space-y-12">
        ${content.innerHTML}
    </div>
    <script>
        // Restore flashcard interactivity
        document.querySelectorAll('.perspective').forEach(card => {
            card.addEventListener('click', () => {
                const inner = card.querySelector('.transform-style-3d');
                if(inner) {
                    inner.style.transform = inner.style.transform === 'rotateY(180deg)' ? 'rotateY(0deg)' : 'rotateY(180deg)';
                }
            });
        });
    </script>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `gemara_sheet_${new Date().toISOString().slice(0, 10)}.html`;
    link.click();
  };

  if (isEmbed && sheets.length > 0) {
    return (
      <div className="bg-white min-h-screen">
        <div id="printable-content" className="w-full py-6 space-y-12">
          {sheets.map((sheet, idx) =>
            displayView === "TEACHER" ? (
              <StudySheet key={idx} data={sheet} />
            ) : (
              <IndependentWorkSheet key={idx} data={sheet} />
            ),
          )}
        </div>
      </div>
    );
  }

  if (showMasterQuiz && sheets.length > 0) {
    return (
      <MasterQuiz
        sheets={sheets}
        mode={quizMode}
        onClose={() => {
          setShowMasterQuiz(false);
          if (status === AppStatus.IDLE) setSheets([]);
        }}
      />
    );
  }

  if (isClassroomMode && sheets.length > 0) {
    return (
      <ClassroomManager
        sheet={sheets[0]}
        onExit={() => setIsClassroomMode(false)}
      />
    );
  }

  if (status === AppStatus.ERROR) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center bg-stone-50 p-4"
        dir="rtl"
      >
        <div className="max-w-lg w-full bg-white p-8 rounded-2xl shadow-xl border border-red-100 text-center">
          <div className="text-5xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">משהו השתבש</h2>
          <p className="text-slate-600 mb-6">
            {error || "אירעה שגיאה לא צפויה."}
          </p>
          <button
            onClick={resetHome}
            className="bg-slate-800 text-white px-6 py-3 rounded-xl font-bold hover:bg-slate-900"
          >
            נסה שוב
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      id="app-root"
      className="min-h-screen flex flex-col items-center py-6 md:py-10 px-4 md:px-10 bg-stone-50 print:block print:h-auto print:bg-white print:p-0 print:m-0"
    >
      {showFormExporter && exportTarget && (
        <GoogleFormExporter
          data={exportTarget}
          onClose={() => {
            setShowFormExporter(false);
            setExportTarget(null);
          }}
        />
      )}

      {showQuizSetup && (
        <QuizSetupModal
          savedSheets={savedSheets}
          onClose={() => setShowQuizSetup(false)}
          onStart={handleStartQuizFromLibrary}
          onDelete={(id) =>
            updateSavedSheets(savedSheets.filter((s) => s.id !== id))
          }
        />
      )}

      {status === AppStatus.IDLE && (
        <div className="max-w-3xl w-full text-center mb-8 no-print">
          <div className="inline-block p-3 bg-amber-100 rounded-2xl mb-4 shadow-sm">
            <span className="text-4xl">🖋️</span>
          </div>
          <h1 className="text-4xl font-extrabold text-slate-800 mb-2">
            המחולל הפדגוגי לגמרא
          </h1>
        </div>
      )}

      {status === AppStatus.IDLE && mode === null && (
        <>
        <div className="w-full max-w-5xl mb-4 animate-in fade-in">
            <h2 className="text-xl font-bold text-slate-700 flex items-center gap-2">
                <span>✨</span> יצירת תוכן חדש
            </h2>
            <p className="text-slate-500 text-sm">בחרו כלי ליצירת דף עבודה או בוחן:</p>
        </div>
        <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-6 mb-12 animate-in slide-in-from-bottom-4 fade-in">
          <button
            onClick={() => setMode("SHEETS")}
            className="bg-white border-2 border-amber-100 hover:border-amber-400 p-8 rounded-2xl shadow-lg hover:shadow-xl transition-all flex flex-col items-center text-center group"
          >
            <div className="bg-amber-50 text-4xl p-4 rounded-full mb-4 group-hover:scale-110 transition-transform">
              📄
            </div>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">
              מחולל דפי עבודה
            </h2>
            <p className="text-slate-500">
              יצירת דפי לימוד מלאים: טקסט מנוקד, מילון, תרשים זרימה ושאלות חזרה.
            </p>
            <span className="mt-6 bg-amber-500 text-white px-6 py-2 rounded-full font-bold group-hover:bg-amber-600">
              בחר מסלול זה ←
            </span>
          </button>
          <button
            onClick={() => setMode("VOCAB")}
            className="bg-white border-2 border-blue-100 hover:border-blue-400 p-8 rounded-2xl shadow-lg hover:shadow-xl transition-all flex flex-col items-center text-center group"
          >
            <div className="bg-blue-50 text-4xl p-4 rounded-full mb-4 group-hover:scale-110 transition-transform">
              🔤
            </div>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">
              בוחן מילים ארמיות
            </h2>
            <p className="text-slate-500">
              חילוץ מילים ומושגים בלבד, בחלוקה לסוגיות. כולל יצירה אוטומטית של
              בוחן מילים.
            </p>
            <span className="mt-6 bg-blue-500 text-white px-6 py-2 rounded-full font-bold group-hover:bg-blue-600">
              בחר מסלול זה ←
            </span>
          </button>
        </div>
        </>
      )}

      {status === AppStatus.IDLE && mode !== null && (
        <div className="w-full max-w-4xl bg-white p-6 rounded-2xl shadow-xl border border-slate-200 mb-12 no-print animate-in zoom-in-95">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              {mode === "VOCAB" ? (
                <span className="bg-blue-100 p-1 rounded">🔤 מחולל מילים</span>
              ) : (
                <span className="bg-amber-100 p-1 rounded">
                  📄 מחולל דפי עבודה
                </span>
              )}
              <span className="text-slate-400 font-normal text-sm">
                | הזינו טקסט לניתוח
              </span>
            </h2>
            <button
              onClick={() => setMode(null)}
              className="text-slate-400 hover:text-slate-600"
            >
              ✕ ביטול
            </button>
          </div>
          <div className="flex flex-col gap-5">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="הזינו מסכת ודף, או הדביקו כאן טקסט מלא של סוגיה/עמוד..."
              className="w-full p-5 border-2 border-slate-100 rounded-xl focus:border-amber-400 outline-none text-right text-xl min-h-[120px]"
              disabled={status === AppStatus.LOADING}
            />
            <button
              onClick={handleGenerate}
              disabled={status === AppStatus.LOADING || !input.trim()}
              className={`font-bold py-4 px-12 rounded-xl shadow-lg transition-all text-lg text-white ${mode === "VOCAB" ? "bg-blue-600 hover:bg-blue-700" : "bg-amber-500 hover:bg-amber-600"}`}
            >
              {status === AppStatus.LOADING
                ? "מנתח סוגיות..."
                : mode === "VOCAB"
                  ? "חלץ מילים וצור בוחן ✨"
                  : "צור דפי עבודה ✨"}
            </button>
          </div>
        </div>
      )}

      {status === AppStatus.GENERATED && (
        <div className="w-full max-w-6xl mb-8 no-print sticky top-4 z-40">
          <div className="bg-white/95 backdrop-blur-md p-3 md:p-4 rounded-2xl shadow-xl border border-amber-100 flex flex-wrap justify-between items-center gap-3">
            <button
              onClick={resetHome}
              className="bg-slate-50 hover:bg-slate-100 text-slate-600 font-bold py-2 px-4 rounded-xl transition-all border border-slate-200"
            >
              🏠 חזרה לבית
            </button>

            {/* View Toggle */}
            {mode === "SHEETS" && (
              <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button
                  onClick={() => setDisplayView("TEACHER")}
                  className={`px-4 py-2 rounded-lg font-bold text-sm transition-all ${displayView === "TEACHER" ? "bg-white text-amber-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                >
                  👨‍🏫 תצוגת מלמד
                </button>
                <button
                  onClick={() => setDisplayView("INDEPENDENT")}
                  className={`px-4 py-2 rounded-lg font-bold text-sm transition-all ${displayView === "INDEPENDENT" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                >
                  ✍️ דף עבודה עצמית
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleSaveToLibrary}
                className={`py-2 px-4 rounded-xl font-bold transition-all border ${copyFeedback === "save" ? "bg-green-600 text-white" : "bg-white text-green-700 border-green-200 hover:bg-green-50"}`}
              >
                💾 {copyFeedback === "save" ? "נשמר!" : "שמור בספרייה"}
              </button>
              {mode === "SHEETS" && (
                <>
                  {sheets.length === 1 && (
                    <button
                      onClick={() => {
                        setExportTarget(sheets[0]);
                        setShowFormExporter(true);
                      }}
                      className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded-xl shadow-sm"
                    >
                      📝 Google Form
                    </button>
                  )}
                  <button
                    onClick={() => setIsClassroomMode(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-xl shadow-sm border border-blue-600"
                  >
                    👨‍🏫 מצב כיתה
                  </button>
                </>
              )}
              <button
                onClick={handleExportHtml}
                className="bg-teal-600 hover:bg-teal-700 text-white font-bold py-2 px-4 rounded-xl shadow-sm"
              >
                📥 שמור כ-HTML
              </button>
            </div>
          </div>
          {(sheets.length > 1 || mode === "VOCAB") && (
            <div
              className={`mt-2 p-2 rounded-xl border flex items-center justify-center gap-4 animate-in slide-in-from-top-2 ${mode === "VOCAB" ? "bg-blue-50 border-blue-200" : "bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200"}`}
            >
              {mode === "VOCAB" ? (
                <button
                  onClick={handleInstantMasterQuiz}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-lg font-bold py-3 px-8 rounded-xl shadow-lg transform hover:scale-105 transition-transform"
                >
                  🔤 התחל בוחן מילים על כל הסוגיות ({sheets.length})
                </button>
              ) : (
                <>
                  <span className="font-bold text-amber-900 text-sm hidden md:inline">
                    ✨ כלי ריכוז ל-{sheets.length} דפי עבודה:
                  </span>
                  <button
                    onClick={handleInstantMasterQuiz}
                    className="bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold py-2 px-4 rounded-lg shadow-sm"
                  >
                    🏆 בוחן מסכם
                  </button>
                  <button
                    onClick={() => {
                      setExportTarget(sheets);
                      setShowFormExporter(true);
                    }}
                    className="bg-purple-600 hover:bg-purple-700 text-white text-sm font-bold py-2 px-4 rounded-lg shadow-sm"
                  >
                    📑 Google Form מסכם
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {status === AppStatus.LOADING && (
        <div className="flex flex-col items-center mt-20 gap-6">
          <div
            className={`animate-spin rounded-full h-12 w-12 border-t-4 ${mode === "VOCAB" ? "border-blue-500" : "border-amber-500"}`}
          ></div>
          <p className="text-slate-500 text-xl font-medium">
            {mode === "VOCAB"
              ? "מחלץ מילים ומזהה מקור..."
              : "בונה את דפי העבודה והמשימות..."}
          </p>
        </div>
      )}

      {status === AppStatus.GENERATED && (
        <div className="w-full max-w-6xl mx-auto">
          {sheets.length > 1 && (
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 mb-8 no-print animate-in fade-in slide-in-from-top-4">
              <h3 className="text-xl font-bold mb-4 text-slate-800 border-b pb-2 flex items-center gap-2">
                <span>📑</span> תוכן העניינים
              </h3>
              <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {sheets.map((sheet, idx) => (
                  <li
                    key={idx}
                    className="flex items-center gap-2 hover:bg-slate-50 p-2 rounded transition-colors"
                  >
                    <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2 py-1 rounded-full shrink-0">
                      {idx + 1}
                    </span>
                    <a
                      href={`#sheet-${idx}`}
                      className="text-slate-700 hover:text-amber-600 font-medium truncate transition-colors"
                    >
                      {sheet.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div
            id="printable-content"
            className="w-full space-y-16 print:space-y-0 print:block"
          >
            {sheets.map((sheet, idx) => (
              <div
                key={idx}
                id={`sheet-${idx}`}
                className="relative scroll-mt-32"
              >
                {idx > 0 && (
                  <div className="no-print absolute -top-8 left-0 right-0 border-t-2 border-dashed border-slate-300 flex justify-center">
                    <span className="bg-stone-50 px-2 text-slate-400 text-xs -mt-2">
                      יחידה {idx + 1}
                    </span>
                  </div>
                )}
                <div className="print:break-before-page">
                  {displayView === "TEACHER" ? (
                    <StudySheet data={sheet} />
                  ) : (
                    <IndependentWorkSheet data={sheet} />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {status === AppStatus.IDLE && mode === null && (
        <div className="w-full max-w-4xl no-print mt-4 border-t pt-8">
          <div className="flex justify-between items-center mb-6 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-3">
              <span className="text-2xl">📚</span>
              <h2 className="text-2xl font-bold text-slate-800">הספרייה שלי</h2>
            </div>
            <div className="flex gap-2 items-center">
              {savedSheets.length > 0 && (
                <button
                  onClick={() => setShowQuizSetup(true)}
                  className="text-sm bg-amber-500 hover:bg-amber-600 text-white font-bold px-3 py-2 rounded-lg shadow-sm mx-2"
                >
                  🏆 יצירת מבחן מסכם
                </button>
              )}
              <input
                type="file"
                accept=".json"
                ref={fileInputRef}
                onChange={handleImportLibrary}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="text-sm bg-slate-200 hover:bg-slate-300 text-slate-700 px-3 py-2 rounded-lg transition-colors"
              >
                📥 ייבוא ושחזור
              </button>
              <button
                onClick={handleExportLibrary}
                className="text-sm bg-slate-200 hover:bg-slate-300 text-slate-700 px-3 py-2 rounded-lg transition-colors"
              >
                📤 גיבוי מלא
              </button>
              {savedSheets.length > 0 && (
                <button
                    onClick={handleDeleteAll}
                    className="text-sm bg-red-100 hover:bg-red-200 text-red-700 px-3 py-2 rounded-lg transition-colors"
                >
                    🗑️ מחק הכל
                </button>
              )}
              <button
                  onClick={() => {
                      if(window.confirm('פעולה זו תאפס את כל נתוני האפליקציה ותמחק את כל דפי העבודה שנשמרו בדפדפן זה. האם להמשיך?')) {
                          localStorage.clear();
                          window.location.reload();
                      }
                  }}
                  className="text-sm text-slate-400 hover:text-red-500 px-2 underline text-xs"
              >
                  איפוס נתונים מלא
              </button>
            </div>
          </div>
          {savedSheets.length === 0 ? (
            <div className="bg-slate-100/50 border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center text-slate-400">
              <p className="text-lg">עדיין לא שמרת דפי עבודה.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedSheets.map((entry, index) => {
                const isVocab =
                  entry.mainTitle.includes("(מילים)") ||
                  !entry.sheets[0].questions?.review?.length;
                return (
                  <div
                    key={`${entry.id}-${index}`}
                    className={`bg-white p-5 rounded-xl shadow-md border hover:shadow-lg transition-all group relative ${isVocab ? "border-blue-100 hover:border-blue-400" : "border-slate-200 hover:border-amber-400"}`}
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-300 text-xl">
                          #{index + 1}
                        </span>
                        <span className="text-xs font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded">
                          {entry.date}
                        </span>
                        {isVocab && (
                          <span className="text-xs font-bold text-blue-500 bg-blue-50 px-2 py-1 rounded">
                            מילים
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteSaved(entry.id, e)}
                        className="relative z-50 bg-white shadow-sm border border-slate-200 text-slate-400 hover:text-red-600 hover:bg-red-50 hover:border-red-200 transition-all p-2 rounded-full cursor-pointer"
                        title="מחק דף עבודה"
                      >
                        🗑️
                      </button>
                    </div>
                    <h3
                      onClick={() => loadSaved(entry)}
                      className={`text-lg font-bold transition-colors leading-tight cursor-pointer ${isVocab ? "text-slate-800 hover:text-blue-600" : "text-slate-800 hover:text-amber-600"}`}
                    >
                      {entry.mainTitle}
                    </h3>
                    <div className="mt-4 flex items-center justify-between">
                      <button 
                        onClick={() => loadSaved(entry)}
                        className={`font-bold text-sm hover:underline ${isVocab ? "text-blue-500" : "text-amber-500"}`}
                      >
                        {isVocab ? "פתח רשימה 📖" : "פתח דף עבודה 📖"}
                      </button>
                      {entry.sheets.length > 1 && (
                        <span className="text-xs bg-slate-100 text-slate-500 px-2 py-1 rounded-full">
                          {entry.sheets.length} יחידות
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default App;
