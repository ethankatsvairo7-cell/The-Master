/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  BookOpen, 
  Send, 
  BrainCircuit, 
  Dna, 
  GraduationCap, 
  Layers, 
  Sparkles, 
  Quote, 
  Plus,
  ArrowRight,
  Loader2,
  Trash2,
  BarChart3,
  Search,
  Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ChatMessage, StudyNote, ConceptConfidence, ConfidenceScore } from './types';
import { processNotes, sendMessage, deepDive } from './services/geminiService';
import { MarkdownRenderer } from './components/MarkdownRenderer';

export default function App() {
  const [notes, setNotes] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [processedNote, setProcessedNote] = useState<string | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isSetupOpen, setIsSetupOpen] = useState(true);
  const [confidences, setConfidences] = useState<ConceptConfidence[]>([]);
  const [currentConceptRating, setCurrentConceptRating] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatHistory, isTyping]);

  const handleStartStudy = async () => {
    if (!notes.trim()) return;
    setIsProcessing(true);
    try {
      const result = await processNotes(notes);
      setProcessedNote(result);
      setIsSetupOpen(false);
    } catch (error) {
      console.error("Error processing notes:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isTyping) return;

    const userMessage = input.trim();
    setInput("");
    
    const newHistory: ChatMessage[] = [...chatHistory, { role: "user", text: userMessage }];
    setChatHistory(newHistory);
    setIsTyping(true);

    try {
      let aiResponse: string;
      if (userMessage.toLowerCase().startsWith("deep dive:")) {
        const concept = userMessage.split(":")[1].trim();
        aiResponse = await deepDive(notes, concept);
      } else {
        aiResponse = await sendMessage(notes, chatHistory, userMessage);
      }

      // Automatically identify if we should show a confidence prompt
      // We'll peek at the response for Socratic questions or explanations
      const showConfidence = aiResponse.includes("?") || aiResponse.length > 200;
      
      setChatHistory([...newHistory, { 
        role: "model", 
        text: aiResponse,
        showConfidencePrompt: showConfidence
      }]);
    } catch (error) {
      console.error("Error sending message:", error);
      setChatHistory([...newHistory, { role: "model", text: "I encountered an error. Please try again." }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleReset = () => {
    if (window.confirm("Start a new session? This will clear current progress.")) {
      setNotes("");
      setProcessedNote(null);
      setChatHistory([]);
      setIsSetupOpen(true);
      setConfidences([]);
      setCurrentConceptRating(null);
    }
  };

  const handleRateConfidence = (score: ConfidenceScore, msgIdx: number) => {
    const msg = chatHistory[msgIdx];
    if (!msg) return;

    // Simple heuristic to find the concept name (first bolded term or title-like string)
    const conceptNameMatch = msg.text.match(/\*\*(.*?)\*\*/) || msg.text.match(/^[1-9]\.\s(.*?):/m);
    const concept = conceptNameMatch ? conceptNameMatch[1] : `Topic ${confidences.length + 1}`;

    const newConfidence: ConceptConfidence = {
      concept,
      score,
      timestamp: new Date().toISOString()
    };

    setConfidences(prev => [...prev, newConfidence]);
    
    // Disable the prompt for this message after rating
    setChatHistory(prev => prev.map((m, i) => i === msgIdx ? { ...m, showConfidencePrompt: false } : m));
  };

  const triggerDeepDive = (concept: string) => {
    setInput(`Deep Dive: ${concept}`);
    // We can't call handleSendMessage directly easily here because of state updates, 
    // but the user can press send or we can trigger it in useEffect
  };

  // Trigger send when input starts with Deep Dive and was set via button
  useEffect(() => {
    if (input.startsWith("Deep Dive:")) {
      handleSendMessage();
    }
  }, [input.startsWith("Deep Dive:")]);

  return (
    <div className="flex h-screen bg-[#FBFBFA] selection:bg-[#E5E5E0]">
      {/* Sidebar - Note Dashboard */}
      <aside className="w-80 border-r border-[#E5E5E0] bg-[#F5F5F0] flex flex-col overflow-hidden">
        <div className="p-6 border-bottom border-[#E5E5E0] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BrainCircuit className="w-6 h-6 text-[#1A1A18]" />
            <h1 className="font-mono font-medium text-xs tracking-widest uppercase">Architect</h1>
          </div>
          <button 
            onClick={handleReset}
            className="p-1.5 hover:bg-[#E5E5E0] rounded-md transition-colors text-gray-500"
            title="Reset Session"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {!processedNote ? (
            <div className="space-y-4 opacity-50 italic text-sm">
              <p>Upload your notes to begin the grounding process.</p>
            </div>
          ) : (
            <AnimatePresence>
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-8"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-[#555]">
                    <Layers className="w-4 h-4" />
                    <span className="text-[10px] uppercase font-mono tracking-wider">Grounding Map</span>
                  </div>
                  <div className="text-xs prose prose-sm leading-relaxed">
                    <MarkdownRenderer content={processedNote} />
                  </div>
                </div>

                {confidences.length > 0 && (
                  <div className="space-y-3 pt-6 border-t border-[#E5E5E0]">
                    <div className="flex items-center gap-2 text-[#555]">
                      <BarChart3 className="w-4 h-4" />
                      <span className="text-[10px] uppercase font-mono tracking-wider">Confidence Matrix</span>
                    </div>
                    <div className="space-y-2">
                      {confidences.map((c, i) => (
                        <div key={i} className="flex items-center justify-between p-2 bg-white rounded border border-[#E5E5E0] text-[10px]">
                          <span className="font-medium truncate max-w-[120px]">{c.concept}</span>
                          <span className={`px-1.5 py-0.5 rounded-full text-[8px] font-bold uppercase ${
                            c.score === 'High' ? 'bg-green-100 text-green-700' :
                            c.score === 'Medium' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                            {c.score}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </div>

        <div className="p-4 border-t border-[#E5E5E0] bg-[#E5E5E0]/30">
          <div className="text-[10px] uppercase font-mono tracking-tighter text-[#888] flex justify-between">
            <span>Socratic Tutor v1.0</span>
            <span>Grounding Active</span>
          </div>
        </div>
      </aside>

      {/* Main Study Area */}
      <main className="flex-1 flex flex-col relative overflow-hidden bg-white">
        {/* Setup Overlay */}
        <AnimatePresence>
          {isSetupOpen && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 bg-white flex flex-col items-center justify-center p-8 text-center"
            >
              <div className="max-w-xl w-full space-y-8">
                <div className="space-y-3">
                  <GraduationCap className="w-12 h-12 mx-auto text-black" />
                  <h2 className="text-3xl font-medium tracking-tight">Prepare your syllabus</h2>
                  <p className="text-[#666] text-sm">Paste your lecture notes, textbook excerpts, or study material below. This will become the "Source of Truth" for our session.</p>
                </div>
                
                <div className="relative group">
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Enter your source material here..."
                    className="w-full h-64 p-6 bg-[#FBFBFA] border border-[#E5E5E0] rounded-2xl focus:ring-1 focus:ring-black focus:border-black outline-none resize-none font-mono text-sm transition-all"
                  />
                  <div className="absolute inset-x-0 -bottom-12 flex justify-center">
                    <button
                      onClick={handleStartStudy}
                      disabled={!notes.trim() || isProcessing}
                      className="px-8 py-3 bg-black text-white rounded-full font-medium flex items-center gap-2 hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:scale-100"
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Processing Notes...
                        </>
                      ) : (
                        <>
                          Begin Grounding
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Chat Header */}
        <header className="h-16 border-b border-[#E5E5E0] px-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs font-mono font-medium uppercase tracking-widest text-[#555]">Active Session</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4 text-xs font-mono">
            <button 
              onClick={() => { setInput("Quiz Mode"); setTimeout(() => handleSendMessage(), 10); }} 
              className="text-[#888] hover:text-black transition-colors"
            >
              [QUIZ MODE]
            </button>
            <button 
              onClick={() => { setInput("Flashcard Export"); setTimeout(() => handleSendMessage(), 10); }} 
              className="text-[#888] hover:text-black transition-colors"
            >
              [FLASHCARDS]
            </button>
            <button 
              onClick={() => { setInput("Analogy Engine"); setTimeout(() => handleSendMessage(), 10); }} 
              className="text-[#888] hover:text-black transition-colors"
            >
              [ANALOGIES]
            </button>
          </div>
        </header>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-8 py-12 scroll-smooth">
          <div className="max-w-3xl mx-auto space-y-12">
            {chatHistory.length === 0 && processedNote && (
              <div className="border border-[#E5E5E0] p-8 rounded-2xl bg-[#FBFBFA] space-y-4">
                <Sparkles className="w-6 h-6 text-yellow-500" />
                <h3 className="text-xl font-medium">Your Socratic Tutor is ready.</h3>
                <p className="text-[#666] text-sm leading-relaxed">
                  I have indexed your notes. How would you like to proceed? We can dive into a specific concept, start a **Quiz Mode**, or I can provide an **Analogy** for a complex term.
                </p>
                <div className="pt-4 flex flex-wrap gap-2">
                  {["Summarize the key formulas", "Explain the primary concept", "Start a Quiz", "Create Flashcards"].map((q) => (
                    <button 
                      key={q}
                      onClick={() => { setInput(q); handleSendMessage(); }}
                      className="text-xs px-3 py-1.5 bg-white border border-[#E5E5E0] rounded-full hover:border-black transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {chatHistory.map((msg, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-6 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                <div className={`mt-1 h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
                  msg.role === 'user' ? 'bg-[#1A1A18] text-white' : 'bg-[#F5F5F0] text-[#1A1A18]'
                }`}>
                  {msg.role === 'user' ? (
                    <span className="text-[10px] font-mono">ME</span>
                  ) : (
                    <GraduationCap className="w-4 h-4" />
                  )}
                </div>
                <div className={`max-w-[85%] ${msg.role === 'user' ? 'text-right' : ''}`}>
                  <div className={`inline-block text-sm leading-relaxed relative ${
                    msg.role === 'user' 
                      ? 'bg-black text-white p-4 rounded-2xl' 
                      : 'prose prose-sm text-[#1A1A18]'
                  }`}>
                    {msg.role === 'model' ? (
                      <div className="group/msg">
                        <MarkdownRenderer content={msg.text} />
                        {msg.showConfidencePrompt && (
                          <motion.div 
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mt-6 border-t border-[#E5E5E0] pt-4 animate-in fade-in slide-in-from-top-1 px-1"
                          >
                            <p className="text-[10px] uppercase tracking-widest text-[#888] mb-3 font-mono">Rate your confidence in this concept:</p>
                            <div className="flex gap-2">
                              {(['Low', 'Medium', 'High'] as ConfidenceScore[]).map(score => (
                                <button
                                  key={score}
                                  onClick={() => handleRateConfidence(score, idx)}
                                  className={`px-3 py-1 rounded-full text-[10px] font-medium border transition-all ${
                                    score === 'High' ? 'hover:bg-green-50 hover:border-green-200 border-[#E5E5E0]' :
                                    score === 'Medium' ? 'hover:bg-yellow-50 hover:border-yellow-200 border-[#E5E5E0]' :
                                    'hover:bg-red-50 hover:border-red-200 border-[#E5E5E0]'
                                  }`}
                                >
                                  {score}
                                </button>
                              ))}
                            </div>
                          </motion.div>
                        )}
                        
                        {/* Deep Dive Trigger Overlay for model messages containing bolded terms */}
                        <div className="absolute top-0 right-0 p-2 opacity-0 group-hover/msg:opacity-100 transition-opacity">
                          <button 
                            onClick={() => {
                              const match = msg.text.match(/\*\*(.*?)\*\*/);
                              if (match) triggerDeepDive(match[1]);
                              else triggerDeepDive("Current Concept");
                            }}
                            className="p-1 bg-[#F5F5F0] rounded border border-[#E5E5E0] text-[10px] flex items-center gap-1 hover:bg-[#E5E5E0] transition-colors"
                            title="Deep Dive into current topic"
                          >
                            <Zap className="w-3 h-3" />
                            Deep Dive
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p>{msg.text}</p>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}

            {isTyping && (
              <div className="flex gap-6">
                <div className="mt-1 h-8 w-8 rounded-full bg-[#F5F5F0] flex items-center justify-center animate-pulse">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <div className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <div className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce" />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Input Area */}
        <div className="px-8 pb-10">
          <div className="max-w-3xl mx-auto">
            <form 
              onSubmit={handleSendMessage}
              className="relative group h-14"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask your notes anything..."
                className="w-full h-full pl-6 pr-16 bg-[#FBFBFA] border border-[#E5E5E0] rounded-full focus:ring-1 focus:ring-black focus:border-black outline-none transition-all pr-24"
              />
              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                className="absolute right-2 top-2 h-10 w-10 bg-black text-white rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition-all disabled:opacity-30 disabled:scale-100"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
            <div className="mt-3 flex justify-center gap-6 text-[10px] text-[#888] font-mono">
              <span className="flex items-center gap-1"><BookOpen className="w-3 h-3" /> Notes Grounded</span>
              <span className="flex items-center gap-1"><Dna className="w-3 h-3" /> Socratic Mode</span>
              <span className="flex items-center gap-1"><Quote className="w-3 h-3" /> Exact Citations</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

