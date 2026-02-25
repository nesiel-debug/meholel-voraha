
import React, { useState, useEffect } from 'react';
import { StudySheetData, StudentResult, ClassroomSession } from '../types';
import StudySheet from './StudySheet';
import InteractiveQuestions from './InteractiveQuestions';

interface ClassroomManagerProps {
  sheet: StudySheetData;
  onExit: () => void;
}

type ViewState = 'SETUP' | 'LOGIN' | 'QUIZ' | 'REVIEW' | 'DASHBOARD';

const DEFAULT_ROSTER = [
  "אברמוביץ דניאל",
  "איוב איתן",
  "אלגרבלי בניה עוז",
  "אלמו נתנאל",
  "ארבל אליה אהרון",
  "בלוסטוצקי הלל ישי",
  "בן פורת נעם",
  "בן עטר נתאי יוסף",
  "גורדון בניה",
  "גלייזר שלום",
  "דהן יוסף חיים",
  "הירשנברגר בועז",
  "וויסמן יהונתן",
  "ולר נווה אהרן",
  "טמנה אביהו",
  "יושעי נעם",
  "יעקבי יהודה",
  "כהן ליאור",
  "כהן ניתאי",
  "מנצור הראל",
  "מרסיאנו אורי",
  "נדל נוה",
  "ניאזוב אביאל",
  "סמני שבח",
  "פורסט עמיחי",
  "פלומבו נריה",
  "פנקר שילה",
  "פרשל מלאכי",
  "קצב נעם",
  "רוזנצוויג בעז אשר"
].join('\n');

const ClassroomManager: React.FC<ClassroomManagerProps> = ({ sheet, onExit }) => {
  const [view, setView] = useState<ViewState>('SETUP');
  const [session, setSession] = useState<ClassroomSession | null>(null);
  
  // Setup State - Now defaults to the provided list
  const [rosterInput, setRosterInput] = useState(DEFAULT_ROSTER);
  
  // Login State
  const [selectedStudent, setSelectedStudent] = useState('');
  
  // Dashboard State
  const [showDashboardPassword, setShowDashboardPassword] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');

  // 1. Load active session on mount
  useEffect(() => {
    const saved = localStorage.getItem('gemara_classroom_session');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Only load if it matches the current sheet context (optional, but good for consistency)
        if (parsed.sheet.title === sheet.title) {
            setSession(parsed);
            setView('LOGIN'); // Skip setup if session exists
        }
      } catch (e) { console.error(e); }
    }
  }, [sheet.title]);

  // Save session whenever it changes
  useEffect(() => {
    if (session) {
      localStorage.setItem('gemara_classroom_session', JSON.stringify(session));
    }
  }, [session]);

  const handleStartSession = () => {
    const names = rosterInput.split('\n')
        .map(n => n.trim())
        .filter(n => n.length > 0);
    
    if (names.length === 0) {
        alert("נא להזין לפחות שם תלמיד אחד");
        return;
    }

    const newSession: ClassroomSession = {
        id: Date.now().toString(),
        sheet: sheet,
        roster: names, // Names are already sorted if using default, or user sorted
        results: {},
        isActive: true
    };

    setSession(newSession);
    setView('LOGIN');
  };

  const handleStudentLogin = (name: string) => {
    setSelectedStudent(name);
    
    if (session?.results[name]) {
        // Student already submitted
        setView('REVIEW');
    } else {
        // Student needs to take quiz
        setView('QUIZ');
    }
  };

  const handleQuizSubmit = (score: number, answers: any) => {
    if (!session || !selectedStudent) return;

    const result: StudentResult = {
        studentName: selectedStudent,
        score,
        answers,
        timestamp: new Date().toLocaleTimeString('he-IL')
    };

    const updatedSession = {
        ...session,
        results: {
            ...session.results,
            [selectedStudent]: result
        }
    };

    setSession(updatedSession);
    
    // Auto move to review after small delay
    setTimeout(() => {
        alert(`כל הכבוד ${selectedStudent}! ציונך: ${score}`);
        setView('LOGIN'); 
        setSelectedStudent('');
    }, 1000);
  };

  const handleTeacherAccess = () => {
    if (passwordInput === '1234') { // Simple protection
        setView('DASHBOARD');
        setPasswordInput('');
        setShowDashboardPassword(false);
    } else {
        alert("סיסמה שגויה (רמז: 1234)");
    }
  };

  const handleClearSession = () => {
      if(window.confirm("האם למחוק את כל נתוני הכיתה הנוכחית? פעולה זו אינה הפיכה.")) {
          localStorage.removeItem('gemara_classroom_session');
          setSession(null);
          setView('SETUP');
          setRosterInput(DEFAULT_ROSTER); // Reset roster to default
      }
  }

  // --- VIEWS ---

  if (view === 'SETUP') {
    return (
      <div className="max-w-2xl mx-auto bg-white p-8 rounded-2xl shadow-xl border-t-8 border-blue-600 mt-10">
        <h2 className="text-3xl font-bold mb-6 text-slate-800">🛠️ הקמת כיתה חדשה</h2>
        <p className="mb-4 text-slate-600">
            הדביקו כאן את רשימת התלמידים (כל שם בשורה נפרדת).
            <br/>
            המערכת תיצור "אזור כיתה" בו כל תלמיד יוכל לבחור את שמו ולהיבחן.
        </p>
        <textarea
            className="w-full h-48 p-4 border-2 border-slate-200 rounded-xl mb-6 text-lg focus:border-blue-500 outline-none"
            placeholder="דוד כהן&#10;יוסי לוי&#10;דניאל..."
            value={rosterInput}
            onChange={(e) => setRosterInput(e.target.value)}
        />
        <div className="flex gap-4">
            <button 
                onClick={handleStartSession}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl text-xl transition-all shadow-lg"
            >
                פתח כיתה והתחל מבחן
            </button>
            <button onClick={onExit} className="bg-slate-200 text-slate-700 px-6 rounded-xl font-bold">ביטול</button>
        </div>
      </div>
    );
  }

  if (view === 'LOGIN') {
      const completedCount = session ? Object.keys(session.results).length : 0;
      const totalStudents = session ? session.roster.length : 0;

      return (
        <div className="max-w-4xl mx-auto mt-10 p-4">
            <div className="bg-white p-8 rounded-2xl shadow-2xl border-t-8 border-amber-500 text-center">
                <div className="flex justify-between items-center mb-8">
                    <button onClick={onExit} className="text-slate-400 hover:text-slate-600 text-sm">יציאה</button>
                    <h1 className="text-3xl font-bold text-slate-800">🎓 בחירת תלמיד</h1>
                    <button onClick={() => setShowDashboardPassword(true)} className="text-blue-600 font-bold text-sm">🔒 למורה</button>
                </div>

                {showDashboardPassword && (
                    <div className="mb-6 p-4 bg-blue-50 rounded-xl flex items-center justify-center gap-2 animate-in fade-in slide-in-from-top-2">
                        <span>סיסמת מורה:</span>
                        <input 
                            type="password" 
                            className="border p-2 rounded" 
                            value={passwordInput}
                            onChange={e => setPasswordInput(e.target.value)}
                        />
                        <button onClick={handleTeacherAccess} className="bg-blue-600 text-white px-4 py-2 rounded font-bold">כניסה</button>
                    </div>
                )}

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {session?.roster.map((name) => {
                        const isDone = !!session.results[name];
                        return (
                            <button
                                key={name}
                                onClick={() => handleStudentLogin(name)}
                                className={`p-4 rounded-xl font-bold text-lg transition-all transform hover:scale-105 shadow-sm border-2 ${
                                    isDone 
                                    ? 'bg-green-50 border-green-200 text-green-700' 
                                    : 'bg-white border-slate-100 hover:border-amber-400 text-slate-700'
                                }`}
                            >
                                {name}
                                {isDone && <span className="block text-xs mt-1">✅ הושלם</span>}
                            </button>
                        );
                    })}
                </div>

                <div className="mt-8 text-slate-400 text-sm">
                    הוגשו: {completedCount} / {totalStudents}
                </div>
            </div>
        </div>
      );
  }

  if (view === 'DASHBOARD') {
      const sortedResults = (Object.values(session?.results || {}) as StudentResult[]).sort((a, b) => b.score - a.score);
      
      return (
          <div className="max-w-5xl mx-auto mt-10 bg-white p-8 rounded-2xl shadow-xl">
              <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-slate-800">📊 לוח בקרה למורה</h2>
                  <div className="flex gap-3">
                      <button onClick={() => setView('LOGIN')} className="bg-slate-200 px-4 py-2 rounded-lg font-bold">חזרה למבחן</button>
                      <button onClick={handleClearSession} className="bg-red-100 text-red-700 px-4 py-2 rounded-lg font-bold border border-red-200">איפוס כיתה</button>
                  </div>
              </div>

              <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse">
                      <thead>
                          <tr className="bg-slate-800 text-white">
                              <th className="p-4 rounded-tr-lg">שם התלמיד</th>
                              <th className="p-4">ציון</th>
                              <th className="p-4">שעת הגשה</th>
                              <th className="p-4 rounded-tl-lg">סטטוס</th>
                          </tr>
                      </thead>
                      <tbody>
                          {session?.roster.map((name, idx) => {
                              const res = session.results[name];
                              return (
                                  <tr key={name} className="border-b hover:bg-slate-50">
                                      <td className="p-4 font-bold">{name}</td>
                                      <td className="p-4">
                                          {res ? (
                                              <span className={`px-2 py-1 rounded font-bold ${res.score > 80 ? 'bg-green-100 text-green-800' : res.score > 60 ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'}`}>
                                                  {res.score}
                                              </span>
                                          ) : '-'}
                                      </td>
                                      <td className="p-4 text-slate-500">{res?.timestamp || '-'}</td>
                                      <td className="p-4">
                                          {res ? '✅ הגיש' : '⏳ טרם הגיש'}
                                      </td>
                                  </tr>
                              );
                          })}
                      </tbody>
                  </table>
              </div>
          </div>
      );
  }

  // QUIZ VIEW (Active) or REVIEW VIEW (Read Only)
  if (view === 'QUIZ' || view === 'REVIEW') {
      const isReview = view === 'REVIEW';
      const prevResult = session?.results[selectedStudent];

      return (
          <div className="max-w-6xl mx-auto pb-20">
              <div className="bg-slate-800 text-white p-4 sticky top-0 z-50 flex justify-between items-center shadow-md">
                  <div className="font-bold text-xl">
                      {isReview ? `🔍 סקירת מבחן: ${selectedStudent}` : `✍️ מבחן: ${selectedStudent}`}
                  </div>
                  <button 
                    onClick={() => setView('LOGIN')}
                    className="text-sm bg-slate-700 hover:bg-slate-600 px-3 py-1 rounded transition-colors"
                  >
                      יציאה
                  </button>
              </div>

              <div className="bg-white p-8 md:p-12 shadow-2xl rounded-b-2xl mb-8">
                  <h1 className="text-3xl font-bold gemara-font text-center mb-2">{sheet.title}</h1>
                  <p className="text-center text-slate-500 mb-8">פרק {sheet.perek}</p>
                  
                  {/* Source Text (Always visible for reference) */}
                  <div className="bg-stone-50 p-6 rounded-lg border-r-4 border-slate-300 mb-8 max-h-60 overflow-y-auto">
                      <h3 className="font-bold text-slate-700 mb-2 text-sm">טקסט לעיון:</h3>
                      <p className="gemara-font text-lg whitespace-pre-wrap">{sheet.sourceText}</p>
                  </div>

                  {/* The Questions */}
                  <InteractiveQuestions 
                      questions={sheet.questions}
                      isStudentMode={true}
                      readOnly={isReview}
                      initialAnswers={prevResult?.answers}
                      onSubmit={handleQuizSubmit}
                  />
              </div>
          </div>
      );
  }

  return null;
};

export default ClassroomManager;
