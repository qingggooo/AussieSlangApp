import React, { useState, useEffect } from 'react';
import { 
  Search, Book, GraduationCap, Save, 
  Loader2, ArrowRight, Volume2, Sparkles, Trash2, X, MapPin
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell 
} from 'recharts';

import { Language, Setting, DictionaryEntry, StoryResponse } from './types';
import * as GeminiService from './services/geminiService';
import { playAudioBuffer } from './services/audioUtils';

// --- Global Constants ---
const LANG_OPTIONS = Object.values(Language);
const SETTING_OPTIONS = Object.values(Setting);

// --- Types ---
type View = 'search' | 'notebook' | 'study';

// --- Components ---

const Spinner = () => <Loader2 className="animate-spin text-pop-green w-6 h-6" />;

const AudioBtn = ({ text }: { text: string }) => {
  const [loading, setLoading] = useState(false);
  
  const handlePlay = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (loading) return;
    setLoading(true);
    try {
      const buffer = await GeminiService.generateSpeech(text);
      await playAudioBuffer(buffer);
    } catch (error) {
      console.error("Audio playback failed", error);
      alert("Could not play audio.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button 
      onClick={handlePlay}
      className="p-2 rounded-full bg-white border-2 border-pop-dark shadow-hard-sm hover:translate-y-0.5 hover:shadow-none transition-all active:scale-95 group"
      title="Hear Pronunciation"
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Volume2 className="w-4 h-4 group-hover:text-pop-green" />}
    </button>
  );
};

// --- Main App ---

export default function App() {
  // -- State --
  const [view, setView] = useState<View>('search');
  const [nativeLang, setNativeLang] = useState<Language>(Language.English);
  const [setting, setSetting] = useState<Setting>(Setting.DailyLife);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Dictionary Result State
  const [currentResult, setCurrentResult] = useState<DictionaryEntry | null>(null);
  const [resultLoading, setResultLoading] = useState(false);

  // Notebook State
  const [savedEntries, setSavedEntries] = useState<DictionaryEntry[]>(() => {
    const saved = localStorage.getItem('aussie_lingo_notebook');
    return saved ? JSON.parse(saved) : [];
  });
  const [storyLoading, setStoryLoading] = useState(false);
  const [generatedStory, setGeneratedStory] = useState<StoryResponse | null>(null);

  // Study State
  const [studyIndex, setStudyIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // -- Effects --
  useEffect(() => {
    localStorage.setItem('aussie_lingo_notebook', JSON.stringify(savedEntries));
  }, [savedEntries]);

  // -- Handlers --

  const handleSearch = async () => {
    if (!searchTerm.trim()) return;
    setResultLoading(true);
    setCurrentResult(null);
    setGeneratedStory(null); 
    
    try {
      // 1. Fetch Definition
      const defResponse = await GeminiService.lookupDefinition(searchTerm, nativeLang, setting);
      
      // 2. Fetch Image
      let imageUrl = '';
      try {
        imageUrl = await GeminiService.generateIllustration(searchTerm);
      } catch (e) {
        console.warn("Image generation failed", e);
        imageUrl = 'https://picsum.photos/400/400?blur=2'; 
      }

      const newEntry: DictionaryEntry = {
        id: Date.now().toString(),
        term: searchTerm,
        sourceLang: nativeLang,
        setting: setting,
        definition: defResponse.definition,
        examples: defResponse.examples,
        usageNote: defResponse.usageNote,
        imageUrl: imageUrl,
        createdAt: Date.now(),
      };

      setCurrentResult(newEntry);
    } catch (err) {
      console.error(err);
      alert("Crikey! The AI dingo ate my homework. Try again.");
    } finally {
      setResultLoading(false);
    }
  };

  const handleSave = () => {
    if (currentResult && !savedEntries.find(e => e.term === currentResult.term)) {
      setSavedEntries([currentResult, ...savedEntries]);
    }
  };

  const handleDelete = (id: string) => {
    setSavedEntries(savedEntries.filter(e => e.id !== id));
  };

  const handleGenerateStory = async () => {
    if (savedEntries.length < 3) {
      alert("Chuck at least 3 words in your notebook first!");
      return;
    }
    setStoryLoading(true);
    try {
      const words = savedEntries.slice(0, 10).map(e => e.term);
      const story = await GeminiService.generateStory(words, nativeLang);
      setGeneratedStory(story);
    } catch (e) {
      console.error(e);
      alert("Can't spin a yarn right now, mate.");
    } finally {
      setStoryLoading(false);
    }
  };

  const handleFlip = () => setIsFlipped(!isFlipped);
  const nextCard = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setStudyIndex((prev) => (prev + 1) % savedEntries.length);
    }, 200);
  };

  // -- Sub-Views --

  const renderSearchView = () => (
    <div className="max-w-2xl mx-auto w-full pb-20">
      {/* Header Inputs */}
      <div className="bg-white p-6 rounded-3xl border-2 border-pop-dark shadow-hard mb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-xs font-bold mb-1 uppercase tracking-wider text-gray-500">My Language</label>
            <select 
              className="w-full p-2 rounded-xl border-2 border-gray-200 font-bold bg-gray-50 focus:border-pop-green focus:outline-none cursor-pointer hover:bg-gray-100"
              value={nativeLang}
              onChange={(e) => setNativeLang(e.target.value as Language)}
            >
              {LANG_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1 uppercase tracking-wider text-gray-500">Setting / Context</label>
            <select 
              className="w-full p-2 rounded-xl border-2 border-gray-200 font-bold bg-pop-yellow/20 focus:border-pop-yellow focus:outline-none cursor-pointer hover:bg-pop-yellow/30"
              value={setting}
              onChange={(e) => setSetting(e.target.value as Setting)}
            >
              {SETTING_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        </div>

        <div className="relative flex items-center">
          <input
            type="text"
            placeholder="Enter Aussie slang (e.g. 'Arvo', 'Fair dinkum')..."
            className="w-full p-4 pr-14 text-lg font-bold rounded-2xl border-2 border-pop-dark focus:border-pop-green focus:ring-4 focus:ring-pop-green/20 outline-none transition-all placeholder:font-normal placeholder:text-gray-400"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          />
          <button 
            onClick={handleSearch}
            disabled={resultLoading}
            className="absolute right-2 p-2 bg-pop-green rounded-xl border-2 border-pop-dark hover:translate-y-1 hover:shadow-none shadow-[2px_2px_0px_0px_rgba(45,52,54,1)] transition-all active:scale-95 disabled:opacity-50"
          >
            {resultLoading ? <Spinner /> : <Search className="text-white" />}
          </button>
        </div>
      </div>

      {/* Results */}
      {resultLoading && (
        <div className="flex flex-col items-center justify-center py-10 space-y-4 animate-pulse">
          <div className="w-32 h-32 bg-gray-200 rounded-full"></div>
          <div className="h-4 w-48 bg-gray-200 rounded"></div>
          <div className="h-4 w-32 bg-gray-200 rounded"></div>
          <p className="text-pop-green font-display font-bold text-xl animate-bounce">Asking the locals...</p>
        </div>
      )}

      {!resultLoading && currentResult && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          
          {/* Main Card */}
          <div className="bg-white rounded-3xl border-2 border-pop-dark shadow-hard overflow-hidden">
            <div className="relative h-48 sm:h-64 bg-pop-yellow/10 overflow-hidden border-b-2 border-pop-dark">
              {currentResult.imageUrl ? (
                <img src={currentResult.imageUrl} alt={currentResult.term} className="w-full h-full object-cover" />
              ) : (
                 <div className="w-full h-full flex items-center justify-center text-pop-dark/20 font-display font-bold text-4xl">?</div>
              )}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-16">
                 <div className="flex justify-between items-end">
                    <div>
                      <h2 className="text-4xl font-display font-bold text-white drop-shadow-md">{currentResult.term}</h2>
                      <div className="flex items-center gap-2 text-pop-yellow font-bold">
                        <MapPin className="w-4 h-4" />
                        <span>{currentResult.setting}</span>
                      </div>
                    </div>
                    <AudioBtn text={currentResult.term} />
                 </div>
              </div>
            </div>

            <div className="p-6">
              <div className="mb-6">
                <h3 className="text-sm uppercase tracking-widest text-gray-400 font-bold mb-1">Definition</h3>
                <p className="text-xl font-medium text-pop-dark leading-relaxed">{currentResult.definition}</p>
              </div>

              <div className="mb-6 p-5 bg-pop-green/10 rounded-2xl border-2 border-pop-green border-dashed relative">
                 <div className="absolute -top-3 left-4 bg-pop-cream px-2 text-xs font-bold text-pop-green uppercase tracking-wider border border-pop-green rounded flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    The Vibe Check
                 </div>
                 <p className="text-pop-dark/90 italic leading-relaxed">"{currentResult.usageNote}"</p>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm uppercase tracking-widest text-gray-400 font-bold">Aussie Examples</h3>
                {currentResult.examples.map((ex, idx) => (
                  <div key={idx} className="bg-gray-50 p-4 rounded-xl border border-gray-200 hover:border-pop-yellow transition-colors group">
                    <div className="flex justify-between items-start gap-3">
                       <div>
                         <p className="font-medium text-lg text-pop-dark mb-1 text-[#00843D]">"{ex.sentence}"</p>
                         <p className="text-gray-500 text-sm">{ex.translation}</p>
                       </div>
                       <AudioBtn text={ex.sentence} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 bg-gray-50 border-t-2 border-pop-dark flex justify-end">
              <button 
                onClick={handleSave}
                className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold border-2 border-pop-dark transition-all 
                  ${savedEntries.find(e => e.term === currentResult.term) 
                    ? 'bg-gray-200 text-gray-500 cursor-default shadow-none translate-y-1' 
                    : 'bg-pop-yellow hover:-translate-y-1 hover:shadow-hard shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]'
                  }`}
              >
                <Save className="w-5 h-5" />
                {savedEntries.find(e => e.term === currentResult.term) ? 'Stashed' : 'Stash in Notebook'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderNotebookView = () => {
    const data = [
      { name: 'Items Saved', value: savedEntries.length },
      { name: 'Goal', value: 20 },
    ];

    return (
      <div className="max-w-2xl mx-auto pb-20 w-full">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-display font-bold text-pop-dark">My Notebook</h1>
          <span className="px-3 py-1 bg-pop-green text-white font-bold rounded-full text-sm border-2 border-pop-dark shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
            {savedEntries.length} items
          </span>
        </div>

        {savedEntries.length === 0 ? (
          <div className="text-center py-20 opacity-60">
            <Book className="w-16 h-16 mx-auto mb-4 text-gray-400" />
            <p className="text-xl font-bold text-gray-500">It's empty, mate!</p>
            <p>Go find some slang to add.</p>
          </div>
        ) : (
          <>
             {/* Stats Widget */}
             <div className="bg-white p-4 rounded-2xl border-2 border-pop-dark shadow-hard mb-6 flex items-center justify-between">
                <div className="w-1/2 pl-2">
                  <h3 className="font-bold text-lg mb-1">Slang Bank</h3>
                  <p className="text-sm text-gray-500">You're becoming a true blue Aussie!</p>
                </div>
                <div className="w-1/2 h-24">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data}>
                      <XAxis dataKey="name" hide />
                      <Tooltip cursor={{fill: 'transparent'}} contentStyle={{borderRadius: '8px', border: '2px solid #2D3436'}} />
                      <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                        {data.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={index === 0 ? '#FFD700' : '#E0E0E0'} stroke="#2D3436" strokeWidth={2} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
             </div>

             {/* Action Bar */}
             <div className="mb-8">
               <button 
                 onClick={handleGenerateStory}
                 disabled={storyLoading || savedEntries.length < 3}
                 className="w-full py-4 bg-pop-green text-white font-bold rounded-2xl border-2 border-pop-dark shadow-hard hover:-translate-y-1 hover:shadow-[6px_6px_0px_0px_rgba(45,52,54,1)] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:hover:translate-y-0 disabled:shadow-hard"
               >
                 {storyLoading ? <Loader2 className="animate-spin" /> : <Sparkles />}
                 Spin a Yarn (Make a Story)
               </button>
             </div>

             {/* Story Modal/Result */}
             {generatedStory && (
               <div className="mb-8 bg-pop-yellow/30 p-6 rounded-3xl border-2 border-pop-dark relative animate-in fade-in zoom-in-95">
                 <button onClick={() => setGeneratedStory(null)} className="absolute top-4 right-4 p-1 hover:bg-black/10 rounded-full"><X className="w-5 h-5"/></button>
                 <h2 className="text-2xl font-display font-bold mb-4 text-pop-dark">{generatedStory.title}</h2>
                 <div className="prose prose-lg leading-relaxed text-pop-dark whitespace-pre-wrap">
                   {generatedStory.content}
                 </div>
                 <div className="mt-4 flex justify-end">
                    <AudioBtn text={generatedStory.content} />
                 </div>
               </div>
             )}

             {/* List */}
             <div className="space-y-4">
               {savedEntries.map((entry) => (
                 <div key={entry.id} className="bg-white p-4 rounded-xl border-2 border-gray-200 flex gap-4 hover:border-pop-green transition-colors group relative">
                    {entry.imageUrl && (
                      <img src={entry.imageUrl} className="w-16 h-16 rounded-lg object-cover border border-gray-200 bg-gray-50" alt={entry.term}/>
                    )}
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <h3 className="font-display font-bold text-lg">{entry.term}</h3>
                        <button onClick={() => handleDelete(entry.id)} className="text-gray-300 hover:text-pop-pink transition-colors p-1"><Trash2 className="w-4 h-4"/></button>
                      </div>
                      <p className="text-sm text-gray-600 line-clamp-1">{entry.definition}</p>
                      <div className="flex gap-2 mt-2">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-pop-green border border-pop-green px-1 rounded bg-pop-green/10">{entry.setting}</span>
                      </div>
                    </div>
                 </div>
               ))}
             </div>
          </>
        )}
      </div>
    );
  };

  const renderStudyView = () => {
    if (savedEntries.length === 0) {
      return (
        <div className="text-center py-20">
          <p className="text-xl font-bold mb-4">No flashcards ready!</p>
          <button onClick={() => setView('search')} className="px-6 py-2 bg-pop-yellow rounded-xl border-2 border-pop-dark font-bold shadow-hard">
            Hunt for Slang
          </button>
        </div>
      );
    }

    const currentCard = savedEntries[studyIndex];

    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] w-full max-w-md mx-auto pb-20">
        <div className="w-full mb-6 flex justify-between items-center text-sm font-bold text-gray-400">
           <span>Card {studyIndex + 1} of {savedEntries.length}</span>
           <span className="uppercase tracking-wider text-pop-pink">Tap to flip</span>
        </div>

        {/* Flip Card Container */}
        <div 
          className="relative w-full aspect-[3/4] cursor-pointer perspective-1000 group"
          onClick={handleFlip}
        >
          <div className={`relative w-full h-full transition-transform duration-500 transform-style-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
            
            {/* Front */}
            <div className="absolute w-full h-full bg-white rounded-3xl border-2 border-pop-dark shadow-hard flex flex-col backface-hidden overflow-hidden">
               <div className="h-3/5 w-full bg-gray-50 flex items-center justify-center p-4 border-b-2 border-pop-dark relative">
                  <div className="absolute top-4 right-4 px-2 py-1 bg-pop-yellow border border-pop-dark rounded text-xs font-bold">{currentCard.setting}</div>
                  {currentCard.imageUrl ? (
                    <img src={currentCard.imageUrl} className="w-full h-full object-contain drop-shadow-md" alt="visual" />
                  ) : (
                    <span className="text-6xl">?</span>
                  )}
               </div>
               <div className="h-2/5 flex flex-col items-center justify-center p-6 bg-pop-cream">
                  <h2 className="text-4xl font-display font-bold text-pop-dark text-center">{currentCard.term}</h2>
               </div>
            </div>

            {/* Back */}
            <div className="absolute w-full h-full bg-pop-dark rounded-3xl border-2 border-pop-dark shadow-hard rotate-y-180 backface-hidden flex flex-col p-8 text-white justify-center">
               <h3 className="text-2xl font-bold text-pop-yellow mb-4">{currentCard.term}</h3>
               <p className="text-lg mb-6 leading-relaxed">{currentCard.definition}</p>
               
               <div className="bg-white/10 p-4 rounded-xl border border-white/20 mb-6">
                 <p className="italic text-pop-green text-sm mb-1">Example:</p>
                 <p className="font-medium">"{currentCard.examples[0].sentence}"</p>
                 <p className="text-sm text-gray-400 mt-1">{currentCard.examples[0].translation}</p>
               </div>

               <div className="flex justify-center mt-auto" onClick={(e) => e.stopPropagation()}>
                  <AudioBtn text={currentCard.term} />
               </div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="mt-10 flex gap-6">
          <button 
            onClick={nextCard}
            className="px-8 py-3 bg-white rounded-full border-2 border-pop-dark shadow-hard hover:bg-gray-50 font-bold flex items-center gap-2"
          >
            Next <ArrowRight className="w-5 h-5"/>
          </button>
        </div>
      </div>
    );
  };

  // -- Main Render --

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-pop-dark font-sans flex flex-col">
      
      {/* Header */}
      <header className="bg-white border-b-2 border-pop-dark sticky top-0 z-50">
        <div className="max-w-3xl mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('search')}>
             <div className="w-10 h-10 bg-pop-green rounded-xl border-2 border-pop-dark flex items-center justify-center shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] text-white">
               <span className="font-display font-bold text-xl">AL</span>
             </div>
             <span className="font-display font-bold text-xl tracking-tight">Aussie Lingo</span>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 w-full max-w-3xl mx-auto p-4 md:p-6">
        {view === 'search' && renderSearchView()}
        {view === 'notebook' && renderNotebookView()}
        {view === 'study' && renderStudyView()}
      </main>

      {/* Bottom Nav */}
      <nav className="fixed bottom-4 left-4 right-4 md:left-1/2 md:right-auto md:-translate-x-1/2 md:w-96 bg-pop-dark text-white rounded-2xl shadow-[0px_8px_20px_rgba(0,0,0,0.3)] p-2 flex justify-around items-center z-50 border-2 border-gray-800">
        <button 
          onClick={() => setView('search')}
          className={`p-3 rounded-xl transition-all flex flex-col items-center gap-1 w-20 ${view === 'search' ? 'bg-pop-yellow text-pop-dark font-bold translate-y-[-4px] shadow-[0px_4px_0px_rgba(0,0,0,0.5)]' : 'hover:bg-white/10'}`}
        >
          <Search className="w-5 h-5" />
          <span className="text-[10px]">Lookup</span>
        </button>
        
        <button 
          onClick={() => setView('notebook')}
          className={`p-3 rounded-xl transition-all flex flex-col items-center gap-1 w-20 ${view === 'notebook' ? 'bg-pop-pink text-white font-bold translate-y-[-4px] shadow-[0px_4px_0px_rgba(0,0,0,0.5)]' : 'hover:bg-white/10'}`}
        >
          <Book className="w-5 h-5" />
          <span className="text-[10px]">Notebook</span>
        </button>

        <button 
          onClick={() => setView('study')}
          className={`p-3 rounded-xl transition-all flex flex-col items-center gap-1 w-20 ${view === 'study' ? 'bg-pop-green text-white font-bold translate-y-[-4px] shadow-[0px_4px_0px_rgba(0,0,0,0.5)]' : 'hover:bg-white/10'}`}
        >
          <GraduationCap className="w-5 h-5" />
          <span className="text-[10px]">Study</span>
        </button>
      </nav>

    </div>
  );
}