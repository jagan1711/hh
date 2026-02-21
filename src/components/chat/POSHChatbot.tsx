'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, X, Send, Bot, User, Sparkles } from 'lucide-react';

interface Message {
    role: 'user' | 'assistant';
    content: string;
}

export default function POSHChatbot() {
    const [open, setOpen] = useState(false);
    const [input, setInput] = useState('');
    const [messages, setMessages] = useState<Message[]>([
        { role: 'assistant', content: "Hi! I'm **Aasha**, your POSH Act assistant. 💜 Ask me anything about workplace safety, your rights, or the complaint process." },
    ]);
    const [streaming, setStreaming] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }, [messages, open]);

    const sendMessage = async () => {
        const msg = input.trim();
        if (!msg || streaming) return;
        setInput('');

        const userMsg: Message = { role: 'user', content: msg };
        setMessages((prev) => [...prev, userMsg]);
        setStreaming(true);

        // Add empty assistant message for streaming
        setMessages((prev) => [...prev, { role: 'assistant', content: '' }]);

        try {
            const res = await fetch('/api/ai/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: msg,
                    history: messages.slice(-10).map((m) => ({ role: m.role, content: m.content })),
                }),
            });

            if (!res.ok) throw new Error('Chat failed');

            const reader = res.body?.getReader();
            const decoder = new TextDecoder();

            if (reader) {
                let fullResponse = '';
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;

                    const text = decoder.decode(value);
                    const lines = text.split('\n').filter((l) => l.startsWith('data: '));

                    for (const line of lines) {
                        const data = line.slice(6);
                        if (data === '[DONE]') break;
                        try {
                            const parsed = JSON.parse(data);
                            fullResponse += parsed.token || '';
                            setMessages((prev) => {
                                const updated = [...prev];
                                updated[updated.length - 1] = { role: 'assistant', content: fullResponse };
                                return updated;
                            });
                        } catch {
                            // skip malformed chunks
                        }
                    }
                }
            }
        } catch (err) {
            console.error('Chat error:', err);
            setMessages((prev) => {
                const updated = [...prev];
                updated[updated.length - 1] = {
                    role: 'assistant',
                    content: "I'm sorry, I couldn't process that. Please try again or contact your HR directly.",
                };
                return updated;
            });
        } finally {
            setStreaming(false);
        }
    };

    return (
        <>
            {/* Floating Button */}
            <motion.button
                onClick={() => setOpen((p) => !p)}
                className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full flex items-center justify-center shadow-2xl"
                style={{ background: 'linear-gradient(135deg, #e855a0, #a855f7)' }}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                aria-label="Open POSH assistant"
            >
                <AnimatePresence mode="wait">
                    {open ? (
                        <motion.div key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
                            <X size={22} color="white" />
                        </motion.div>
                    ) : (
                        <motion.div key="chat" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}>
                            <MessageCircle size={22} color="white" />
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.button>

            {/* Chat Panel */}
            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
                        className="fixed bottom-24 right-6 z-50 w-[380px] max-h-[520px] rounded-2xl overflow-hidden flex flex-col"
                        style={{ background: '#0f0c1e', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 25px 50px rgba(0,0,0,0.5)' }}
                    >
                        {/* Header */}
                        <div className="p-4 flex items-center gap-3" style={{ background: 'linear-gradient(135deg, #e855a015, #a855f710)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                            <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #e855a0, #a855f7)' }}>
                                <Sparkles size={16} color="white" />
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-white">Aasha — POSH Assistant</p>
                                <p className="text-[10px] text-emerald-400 flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" /> Online • Powered by AI
                                </p>
                            </div>
                        </div>

                        {/* Messages */}
                        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[300px] max-h-[350px]">
                            {messages.map((msg, i) => (
                                <div key={i} className={`flex items-start gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                                    <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: msg.role === 'user' ? '#3b82f620' : '#e855a015' }}>
                                        {msg.role === 'user' ? <User size={13} className="text-blue-400" /> : <Bot size={13} className="text-[#e855a0]" />}
                                    </div>
                                    <div
                                        className="max-w-[80%] px-3 py-2 rounded-xl text-xs leading-relaxed"
                                        style={{
                                            background: msg.role === 'user' ? '#3b82f618' : 'rgba(255,255,255,0.04)',
                                            color: msg.role === 'user' ? '#93c5fd' : '#c4bdd6',
                                            border: `1px solid ${msg.role === 'user' ? '#3b82f620' : 'rgba(255,255,255,0.06)'}`,
                                        }}
                                    >
                                        {msg.content || (
                                            <span className="inline-flex gap-1">
                                                <span className="animate-bounce">·</span>
                                                <span className="animate-bounce" style={{ animationDelay: '0.1s' }}>·</span>
                                                <span className="animate-bounce" style={{ animationDelay: '0.2s' }}>·</span>
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Input */}
                        <div className="p-3" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                            <div className="flex gap-2">
                                <input
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                                    placeholder="Ask about POSH Act, your rights..."
                                    className="flex-1 bg-[#1a1533] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-[#e855a040] transition-colors"
                                    disabled={streaming}
                                />
                                <button
                                    onClick={sendMessage}
                                    disabled={streaming || !input.trim()}
                                    className="w-10 h-10 rounded-xl flex items-center justify-center transition-all disabled:opacity-30"
                                    style={{ background: 'linear-gradient(135deg, #e855a0, #a855f7)' }}
                                >
                                    <Send size={14} color="white" />
                                </button>
                            </div>
                            <p className="text-[9px] text-slate-600 text-center mt-2">
                                🔒 Your conversations are secure and anonymous
                            </p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
