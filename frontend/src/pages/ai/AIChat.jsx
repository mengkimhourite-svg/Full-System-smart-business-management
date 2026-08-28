import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import PageHeader from '../../components/common/PageHeader.jsx';
import Button from '../../components/common/Button.jsx';
import Icon from '../../components/common/Icon.jsx';
import { chat as sendChat } from '../../services/aiApi.js';
import { ApiError } from '../../services/http.js';

const QUICK_SUGGESTIONS = [
  { label: "Show today's sales", icon: 'sales', category: 'Sales' },
  { label: 'Show revenue summary', icon: 'reports', category: 'Revenue' },
  { label: 'Which products are low in stock?', icon: 'inventory', category: 'Inventory' },
  { label: 'Who are my top customers?', icon: 'customers', category: 'Customers' },
  { label: "Predict next month's sales", icon: 'sparkles', category: 'Predictions' },
  { label: 'Generate a weekly KPI report', icon: 'reports', category: 'Reports' },
  { label: 'What should I restock?', icon: 'inventory', category: 'Inventory' },
  { label: 'Give me business recommendations', icon: 'ai', category: 'AI Insights' },
];

function formatTimestamp(date) {
  return new Date(date).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function parseMarkdown(text) {
  if (!text) return '';
  
  let html = text;
  
  html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
    return `<div class="chat-code-block"><div class="chat-code-header"><span class="chat-code-lang">${lang || 'code'}</span><button class="chat-code-copy" onclick="navigator.clipboard.writeText(this.parentElement.nextElementSibling.textContent)">Copy</button></div><pre><code>${code.trim()}</code></pre></div>`;
  });
  
  html = html.replace(/`([^`]+)`/g, '<code class="chat-inline-code">$1</code>');
  
  html = html.replace(/\n/g, '<br>');
  
  html = html.replace(/^### (.+)$/gm, '<h4 class="chat-md-h4">$1</h4>');
  html = html.replace(/^## (.+)$/gm, '<h3 class="chat-md-h3">$1</h3>');
  html = html.replace(/^# (.+)$/gm, '<h2 class="chat-md-h2">$1</h2>');
  
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
  
  html = html.replace(/^- (.+)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>');
  
  html = html.replace(/^\|(.+)\|$/gm, (match) => {
    const cells = match.split('|').filter(c => c.trim());
    if (cells.every(c => c.trim().match(/^-+$/))) return '';
    return '<tr>' + cells.map(c => `<td>${c.trim()}</td>`).join('') + '</tr>';
  });
  html = html.replace(/(<tr>.*<\/tr>)/gs, '<table class="chat-md-table">$1</table>');
  
  html = html.replace(/^- (.+)$/gm, '<li>$1</li>');
  
  return html;
}

function MessageBubble({ message, isUser, timestamp, isError, t }) {
  const [copied, setCopied] = useState(false);
  
  const handleCopy = () => {
    navigator.clipboard.writeText(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  
  return (
    <motion.div
      className={`chat-message ${isUser ? 'chat-message-user' : 'chat-message-ai'} ${isError ? 'chat-message-error' : ''}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className={`chat-avatar ${isUser ? 'chat-avatar-user' : 'chat-avatar-ai'}`}>
        <Icon name={isUser ? 'customers' : 'ai'} size={16} />
      </div>
      
      <div className="chat-message-content">
        <div className={`chat-bubble ${isUser ? 'chat-bubble-user' : 'chat-bubble-ai'}`}>
          {isUser ? (
            <span className="chat-text-plain">{message}</span>
          ) : (
            <div 
              className="chat-markdown"
              dangerouslySetInnerHTML={{ __html: parseMarkdown(message) }}
            />
          )}
        </div>
        
        <div className="chat-message-meta">
          <span className="chat-timestamp">{formatTimestamp(timestamp)}</span>
          {!isUser && (
            <button
              className="chat-copy-btn"
              onClick={handleCopy}
              title={t('ai.copyMessage')}
            >
              <Icon name={copied ? 'check' : 'copy'} size={12} />
              {copied && <span>Copied!</span>}
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function TypingIndicator() {
  return (
    <motion.div
      className="chat-message chat-message-ai"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
    >
      <div className="chat-avatar chat-avatar-ai">
        <Icon name="ai" size={16} />
      </div>
      <div className="chat-bubble chat-bubble-ai chat-typing">
        <div className="chat-typing-dots">
          <span></span>
          <span></span>
          <span></span>
        </div>
        <span className="chat-typing-text">Analyzing your request...</span>
      </div>
    </motion.div>
  );
}

function WelcomeScreen({ onSuggestionClick, t }) {
  return (
    <motion.div
      className="chat-welcome"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className="chat-welcome-icon">
        <Icon name="ai" size={40} />
      </div>
      <h2 className="chat-welcome-title">{t('ai.chatTitle')}</h2>
      <p className="chat-welcome-subtitle">
        {t('ai.chatSubtitle')}
      </p>
      
      <div className="chat-suggestions-grid">
        {QUICK_SUGGESTIONS.map((suggestion) => (
          <motion.button
            key={suggestion.label}
            className="chat-suggestion-card"
            onClick={() => onSuggestionClick(suggestion.label)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <div className="chat-suggestion-icon">
              <Icon name={suggestion.icon} size={16} />
            </div>
            <div className="chat-suggestion-content">
              <span className="chat-suggestion-label">{suggestion.label}</span>
              <span className="chat-suggestion-category">{suggestion.category}</span>
            </div>
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
}

export default function AIChat() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  
  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, []);
  
  useEffect(() => {
    scrollToBottom();
  }, [messages, sending, scrollToBottom]);
  
  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  
  const sendMessage = async (text) => {
    const message = (text ?? input).trim();
    if (!message || sending) return;
    
    setShowWelcome(false);
    
    const userMessage = { 
      role: 'user', 
      content: message, 
      timestamp: new Date().toISOString() 
    };
    const nextMessages = [...messages, userMessage];
    
    setMessages(nextMessages);
    setInput('');
    setSending(true);
    
    try {
      const res = await sendChat(
        message,
        nextMessages.map((m) => ({ role: m.role, content: m.content }))
      );
      
      const aiMessage = {
        role: 'assistant',
        content: res.reply,
        timestamp: res.timestamp || new Date().toISOString(),
      };
      
      setMessages([...nextMessages, aiMessage]);
    } catch (error) {
      let errorContent = 'Sorry, I encountered an error processing your request. Please try again.';
      
      if (error instanceof ApiError) {
        if (error.status === 401) {
          errorContent = 'Your session has expired. Please log in again.';
        } else if (error.status === 403) {
          errorContent = 'You do not have permission to use the AI assistant.';
        } else if (error.status === 422) {
          errorContent = 'Invalid message. Please try rephrasing your question.';
        } else if (error.status === 0 || error.message?.includes('Network error')) {
          errorContent = 'Unable to reach the server. Please check your connection and try again.';
        } else if (error.status >= 500) {
          errorContent = 'The server encountered an error. Please try again in a moment.';
        } else {
          errorContent = error.message || errorContent;
        }
      } else if (error.message?.includes('fetch')) {
        errorContent = 'Unable to reach the server. Please make sure the backend is running.';
      }

      const errorMessage = {
        role: 'assistant',
        content: errorContent,
        timestamp: new Date().toISOString(),
        isError: true,
      };
      setMessages([...nextMessages, errorMessage]);
    } finally {
      setSending(false);
    }
  };
  
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };
  
  const handleClearChat = () => {
    setMessages([]);
    setShowWelcome(true);
  };
  
  return (
    <div className="chat-page">
      <PageHeader
        title={t('ai.chatTitle')}
        subtitle={t('ai.chatSubtitle')}
        actions={
          <div className="chat-header-actions">
            {messages.length > 0 && (
              <Button
                variant="ghost"
                leftIcon={<Icon name="refresh" size={16} />}
                onClick={handleClearChat}
              >
                Clear Chat
              </Button>
            )}
            <Button
              variant="outline"
              leftIcon={<Icon name="sparkles" size={18} />}
              onClick={() => navigate('/ai')}
            >
              AI Hub
            </Button>
          </div>
        }
      />
      
      <div className="chat-container">
        <div className="chat-sidebar">
          <div className="chat-sidebar-header">
            <Icon name="ai" size={16} />
            <span>Quick Actions</span>
          </div>
          
          <div className="chat-sidebar-suggestions">
            {QUICK_SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion.label}
                className="chat-sidebar-suggestion"
                onClick={() => sendMessage(suggestion.label)}
                disabled={sending}
              >
                <Icon name={suggestion.icon} size={14} />
                <span>{suggestion.label}</span>
              </button>
            ))}
          </div>
          
          <div className="chat-sidebar-footer">
            <div className="chat-sidebar-info">
              <Icon name="ai" size={12} />
              <span>Powered by AI</span>
            </div>
            <p className="chat-sidebar-disclaimer">
              AI responses are generated based on your business data. Always verify critical information.
            </p>
          </div>
        </div>
        
        <div className="chat-main">
          <div className="chat-messages" ref={scrollRef}>
            {showWelcome ? (
              <WelcomeScreen onSuggestionClick={sendMessage} t={t} />
            ) : (
              <>
                {messages.map((msg, i) => (
                  <MessageBubble
                    key={i}
                    message={msg.content}
                    isUser={msg.role === 'user'}
                    timestamp={msg.timestamp}
                    isError={msg.isError}
                    t={t}
                  />
                ))}
                <AnimatePresence>
                  {sending && <TypingIndicator />}
                </AnimatePresence>
              </>
            )}
          </div>
          
          <div className="chat-input-area">
            <div className="chat-input-container">
              <textarea
                ref={inputRef}
                className="chat-input"
                placeholder={t('ai.chatPlaceholder')}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={sending}
                rows={1}
              />
              <Button
                className="chat-send-btn"
                onClick={() => sendMessage()}
                disabled={!input.trim() || sending}
                loading={sending}
              >
                <Icon name="send" size={16} />
              </Button>
            </div>
            
            {!showWelcome && messages.length === 0 && (
              <div className="chat-quick-actions">
                {QUICK_SUGGESTIONS.slice(0, 4).map((suggestion) => (
                  <button
                    key={suggestion.label}
                    className="chat-quick-action"
                    onClick={() => sendMessage(suggestion.label)}
                    disabled={sending}
                  >
                    <Icon name={suggestion.icon} size={12} />
                    <span>{suggestion.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
