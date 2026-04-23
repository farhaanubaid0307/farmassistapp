import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { askChat, checkApiKeyStatus } from '../services/geminiClient';
import { getText } from '../data/translations';

/**
 * AIChatModal Component
 * Floating AI assistant for farming advice
 */
export default function AIChatModal({
  isOpen,
  onClose,
  farm,
  cropName = '',
  lang = 'english'
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [rateLimitWait, setRateLimitWait] = useState(0);
  const [apiKeyStatus, setApiKeyStatus] = useState(null);
  const messagesEndRef = useRef(null);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle rate limit countdown
  useEffect(() => {
    if (rateLimitWait > 0) {
      const interval = setInterval(() => {
        setRateLimitWait(prev => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        clearInterval(interval);
      };
    }
  }, [rateLimitWait]);

  // Initialize with welcome message
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([
        {
          role: 'assistant',
          text: getText(lang, 'aiChat.welcomeMessage') || 'Hello! I can help you with farming advice. Ask me about pest management, crop care, irrigation, or weather conditions.',
        },
      ]);
      
      // Check API key status on mount
      const keyStatus = checkApiKeyStatus();
      setApiKeyStatus(keyStatus);
    }
  }, [isOpen, lang]);

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading || rateLimitWait > 0 || !apiKeyStatus?.configured) {
      return;
    }

    const userMessage = { role: 'user', content: input };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);
    setError('');

    try {
      const response = await askChat(newMessages, { farm, cropName });

      if (response.success) {
        setMessages([...newMessages, { role: 'assistant', content: response.text }]);
      } else {
        setError(response.error || 'Failed to get response from AI');
        
        // Handle rate limiting
        if (response.rateLimited && response.waitSeconds) {
          setRateLimitWait(response.waitSeconds);
          const interval = setInterval(() => {
            setRateLimitWait(prev => {
              if (prev <= 1) {
                clearInterval(interval);
                return 0;
              }
              return prev - 1;
            });
          }, 1000);
        }
      }
    } catch (err) {
      console.error('[AIChatModal] Error:', err);
      setError(err.message || 'Failed to get response from AI');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-50 flex items-end sm:items-center justify-center z-50"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="bg-white w-full sm:w-96 h-screen sm:h-[600px] rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-primary-600 to-primary-700 px-4 sm:px-6 py-4 sm:py-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-white">🤖 Farm Assistant</h2>
                <p className="text-xs sm:text-sm text-primary-100 mt-1">Powered by Google Gemini</p>
              </div>
              <button
                onClick={onClose}
                className="text-white hover:bg-primary-600 rounded-full p-2 transition-colors"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3 sm:space-y-4">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-xs sm:max-w-sm px-3 sm:px-4 py-2 sm:py-3 rounded-lg text-xs sm:text-sm ${
                      msg.role === 'user'
                        ? 'bg-primary-600 text-white'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 px-4 py-3 rounded-lg">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Error Banner */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-50 border-b border-red-200 px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm"
              >
                <div className="space-y-2">
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex-1">
                      <p className="font-semibold text-red-800">Error</p>
                      <p className="mt-1 text-red-700">{error}</p>
                      {!apiKeyStatus?.configured && (
                        <p className="mt-1 text-red-600 font-medium">
                          💡 {apiKeyStatus?.message || 'API key not configured'}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => setError('')}
                      className="text-red-500 hover:text-red-700 font-semibold flex-shrink-0"
                      aria-label="Close error"
                    >
                      ✕
                    </button>
                  </div>
                  {rateLimitWait === 0 && error && (
                    <button
                      onClick={handleSendMessage}
                      className="w-full bg-red-600 hover:bg-red-700 text-white rounded py-1.5 px-3 text-xs font-semibold transition-colors"
                    >
                      🔄 Retry
                    </button>
                  )}
                </div>
              </motion.div>
            )}

            {/* Input Area */}
            <div className="border-t border-gray-200 bg-gray-50 p-3 sm:p-4 space-y-2">
              {/* API Key Status */}
              {apiKeyStatus && !apiKeyStatus.configured && (
                <div className="text-xs text-amber-600 flex items-center gap-1 bg-amber-50 px-2 py-1 rounded">
                  <span>⚠️</span>
                  <span>API key not configured</span>
                </div>
              )}

              {/* Rate Limit Indicator */}
              {rateLimitWait > 0 && (
                <div className="text-xs text-orange-600 flex items-center gap-1 bg-orange-50 px-2 py-1 rounded">
                  <span>⏱️</span>
                  <span>Wait {rateLimitWait}s before retrying (rate limited)</span>
                </div>
              )}

              {/* Disclaimer */}
              <p className="text-xs text-gray-500">
                {getText(lang, 'aiChat.disclaimer') || 'AI responses are helpful suggestions. Always verify with experts before making farm decisions.'}
              </p>

              {/* Input Field */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder={getText(lang, 'aiChat.inputPlaceholder') || 'Ask about crops, pests, farming...'}
                  disabled={isLoading || rateLimitWait > 0 || !apiKeyStatus?.configured}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-xs sm:text-sm disabled:bg-gray-100"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!input.trim() || isLoading || rateLimitWait > 0 || !apiKeyStatus?.configured}
                  className="bg-primary-600 hover:bg-primary-700 disabled:bg-gray-400 text-white rounded-lg px-3 py-2 font-semibold text-xs sm:text-sm transition-colors min-h-[44px]"
                  aria-label={getText(lang, 'aiChat.sendButton') || 'Send message'}
                >
                  {isLoading
                    ? getText(lang, 'aiChat.analyzing') || '...'
                    : !apiKeyStatus?.configured
                    ? '⚠️ API Key Required'
                    : getText(lang, 'aiChat.sendButton') || 'Send'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
