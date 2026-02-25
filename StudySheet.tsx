import React, { useState } from "react";
import { StudySheetData } from "../types";
import MermaidRenderer from "./MermaidRenderer";
import InteractiveQuestions from "./InteractiveQuestions";

interface StudySheetProps {
  data: StudySheetData;
  isStudentMode?: boolean;
}

const Flashcard: React.FC<{ term: string; definition: string }> = ({
  term,
  definition,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);

  return (
    <div
      className="group h-32 w-full perspective cursor-pointer"
      onClick={() => setIsFlipped(!isFlipped)}
    >
      <div
        className={`relative w-full h-full duration-500 transform-style-3d transition-transform ${isFlipped ? "rotate-y-180" : ""}`}
        style={{
          transformStyle: "preserve-3d",
          transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
        }}
      >
        <div
          className="absolute inset-0 backface-hidden bg-amber-100 rounded-xl border-2 border-amber-300 shadow-md flex flex-col items-center justify-center p-3 text-center hover:bg-amber-200 transition-colors"
          style={{ backfaceVisibility: "hidden" }}
        >
          <span className="text-xl mb-1 opacity-50">🗂️</span>
          <h3 className="text-xl font-bold text-amber-900 gemara-font">
            {term}
          </h3>
        </div>
        <div
          className="absolute inset-0 backface-hidden bg-white rounded-xl border-2 border-blue-200 shadow-md flex items-center justify-center p-3 text-center rotate-y-180"
          style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
        >
          <p className="text-base font-medium text-slate-800 leading-snug">
            {definition}
          </p>
        </div>
      </div>
    </div>
  );
};

const StudySheet: React.FC<StudySheetProps> = ({
  data,
  isStudentMode = false,
}) => {
  const isEmbed =
    new URLSearchParams(window.location.search).get("view") === "embed";
  const vocabList = data.vocabulary || data.dictionary || [];
  const conceptList = data.concepts || [];
  const isVocabOnly =
    !data.questions?.review?.length &&
    (!data.mermaidCode || data.mermaidCode.length < 10);
  const [showExplanation, setShowExplanation] = useState(false);

  return (
    <div
      className={`study-sheet bg-white p-8 md:p-12 shadow-2xl border border-stone-200 max-w-5xl mx-auto rounded-lg mb-20 relative ${isEmbed ? "shadow-none border-none mb-0" : ""}`}
    >
      {!isEmbed && (
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-50 rounded-bl-full -z-10 opacity-50"></div>
      )}

      <header className="text-center mb-10 border-b-4 border-double border-slate-800 pb-6">
        {!isStudentMode && (
          <div
            className={`text-sm font-bold inline-block px-3 py-1 rounded-full mb-3 no-print ${isVocabOnly ? "bg-purple-50 text-purple-700" : "bg-amber-50 text-amber-700"}`}
          >
            {isVocabOnly ? "אוצר מילים בסוגיה" : "דף עבודה לימודי"}
          </div>
        )}
        {isStudentMode && (
          <div className="text-sm font-bold text-blue-700 bg-blue-50 inline-block px-3 py-1 rounded-full mb-3 no-print">
            מצב תלמיד - מבחן
          </div>
        )}
        <h1 className="text-3xl md:text-4xl font-bold gemara-font text-slate-900 leading-tight">
          {data.title}
        </h1>
        <div className="flex items-center justify-center gap-4 mt-2 text-slate-500 font-medium">
          <span>
            {data.masechet} •{" "}
            {data.daf ? `דף ${data.daf}` : `פרק ${data.perek}`}
          </span>
          {data.originalDafLink && (
            <a
              href={data.originalDafLink}
              target="_blank"
              rel="noopener noreferrer"
              className="no-print bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs px-3 py-1 rounded-full flex items-center gap-1 transition-colors border border-slate-300"
            >
              <span>🖼️</span>
              <span>לצורת הדף המקורית</span>
            </a>
          )}
        </div>
      </header>

      <section className="mb-12 relative">
        <h2 className="text-2xl font-bold bg-slate-800 text-white inline-block px-4 py-1 mb-6 rounded shadow-sm">
          הַמָּקוֹר
        </h2>
        <div
          className="gemara-font text-2xl md:text-3xl leading-loose text-right bg-stone-50 p-6 md:p-10 rounded-lg border-r-8 border-slate-800 shadow-inner whitespace-pre-wrap cursor-pointer hover:bg-stone-100 transition-colors relative"
          onClick={() => setShowExplanation(!showExplanation)}
          title="לחץ לביאור חופשי"
        >
          {data.sourceText}

          {showExplanation && data.freeExplanation && (
            <div
              className="absolute top-full right-0 mt-4 w-full md:w-3/4 bg-white p-6 rounded-xl shadow-2xl border-2 border-amber-200 z-50 text-lg md:text-xl text-slate-800 leading-relaxed font-sans cursor-default"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-3 border-b border-amber-100 pb-2">
                <h3 className="font-bold text-amber-800 flex items-center gap-2">
                  <span>💡</span> ביאור חופשי
                </h3>
                <button
                  onClick={() => setShowExplanation(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  ✕
                </button>
              </div>
              {data.freeExplanation}
            </div>
          )}
        </div>
        <p className="text-xs text-slate-400 mt-2 italic text-left">
          לחץ על הטקסט לקבלת ביאור חופשי
        </p>
      </section>

      {data.visualElement?.type === "slogan" && data.visualElement.content && (
        <section className="mb-12 flex justify-center no-print">
          <div className="max-w-3xl w-full bg-gradient-to-r from-amber-500 to-orange-500 p-6 rounded-2xl shadow-xl transform -rotate-1 hover:rotate-0 transition-transform duration-300 text-center">
            <h3 className="text-3xl md:text-4xl font-black text-white drop-shadow-md">
              "{data.visualElement.content}"
            </h3>
          </div>
        </section>
      )}

      {data.visualElement?.type === "timeline" &&
        data.visualElement.content && (
          <section className="mb-12 no-print">
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2 text-slate-800">
              <span>⏳</span> ציר זמן
            </h2>
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <MermaidRenderer chart={data.visualElement.content} />
            </div>
          </section>
        )}

      {data.imageUrl && (
        <section className="mb-12 flex justify-center no-print">
          <div className="max-w-xl w-full bg-white p-3 rounded-xl border border-slate-200 shadow-lg transform rotate-1 hover:rotate-0 transition-transform duration-300">
            <img
              src={data.imageUrl}
              alt="Illustration"
              className="w-full h-auto rounded-lg"
            />
            <p className="text-center text-slate-500 text-sm mt-2 italic">
              איור להמחשה (נוצר ע"י AI)
            </p>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-12">
        <section>
          <h2 className="text-xl font-bold mb-4 border-b-2 border-amber-200 pb-2 flex items-center gap-2 text-amber-800">
            <span>🃏</span> תרגום מילים (ארמית-עברית)
          </h2>
          {vocabList.length > 0 ? (
            <div className="grid grid-cols-2 gap-4">
              {vocabList.map((item, idx) => (
                <Flashcard
                  key={idx}
                  term={item.term}
                  definition={item.definition}
                />
              ))}
            </div>
          ) : (
            <p className="text-slate-400 italic text-sm">
              לא נמצאו מילים לתרגום בקטע זה.
            </p>
          )}
        </section>

        <section>
          <h2 className="text-xl font-bold mb-4 border-b-2 border-blue-200 pb-2 flex items-center gap-2 text-blue-800">
            <span>📖</span> מושגים והסברים
          </h2>
          {conceptList.length > 0 ? (
            <ul className="space-y-3 bg-blue-50/50 p-4 rounded-xl border border-blue-100">
              {conceptList.map((item, idx) => (
                <li
                  key={idx}
                  className="flex flex-col border-b border-blue-200 last:border-0 pb-2 last:pb-0"
                >
                  <span className="font-bold text-slate-800 gemara-font text-lg">
                    {item.term}
                  </span>
                  <span className="text-slate-600 text-sm leading-relaxed">
                    {item.definition}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-slate-400 text-center italic">
              לא נמצאו מושגים מיוחדים בקטע זה.
            </div>
          )}
        </section>
      </div>

      {!isVocabOnly && (
        <>
          <hr className="my-10 border-slate-200" />
          <section className="mb-12">
            <h2 className="text-2xl font-bold mb-2 flex items-center gap-2">
              <span>🧩</span> תַּרְשִׁים זְרִימָה
            </h2>
            <p className="text-slate-600 mb-6">
              ניתוח המהלך הלוגי של הסוגיה (שקלא וטריא):
            </p>
            <MermaidRenderer chart={data.mermaidCode} />
          </section>
        </>
      )}

      {!isVocabOnly && (
        <>
          <hr className="my-10 border-slate-200" />
          <div className="bg-slate-50 p-6 md:p-10 rounded-xl border border-slate-100">
            <h2 className="text-3xl font-bold mb-8 text-slate-800 text-center">
              מְשִׂימוֹת וַחֲשִׁיבָה
            </h2>
            <InteractiveQuestions
              questions={data.questions}
              isStudentMode={isStudentMode}
            />
          </div>
        </>
      )}

      <footer className="mt-20 pt-10 border-t border-slate-200 text-center">
        <div className="flex justify-center items-center gap-4 text-2xl font-bold text-amber-600">
          <span>🏁</span>
          <span>לִימוּד פּוֹרֶה!</span>
          <span>🏁</span>
        </div>
        <p className="text-xs text-slate-400 mt-4 no-print tracking-widest">
          הופק באמצעות המחולל הפדגוגי לגמרא • {new Date().getFullYear()}
        </p>
      </footer>
    </div>
  );
};

export default StudySheet;
