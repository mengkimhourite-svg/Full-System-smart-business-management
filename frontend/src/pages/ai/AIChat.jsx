import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Icon from '../../components/common/Icon.jsx';
import Button from '../../components/common/Button.jsx';
import Loading from '../../components/common/Loading.jsx';
import { chat as sendChat } from '../../services/aiApi.js';

const SUGGESTIONS = [
  'What is my sales forecast?',
  'What is my inventory status?',
  'Who are my top customers?',
  'What should I do to improve?',
];

export default function AIChat() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        "Hi! I'm your AI business assistant. Ask me about sales, inventory, customers, or recommendations.",
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const send = async (text) => {
    const message = (text ?? input).trim();
    if (!message || sending) return;

    const next = [...messages, { role: 'user', content: message }];
    setMessages(next);
    setInput('');
    setSending(true);

    try {
      const res = await sendChat(
        message,
        next.map((m) => ({ role: m.role, content: m.content }))
      );
      setMessages([...next, { role: 'assistant', content: res.reply }]);
    } catch {
      setMessages([
        ...next,
        { role: 'assistant', content: 'Sorry, I could not process that request. Please try again.' },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="AI Business Chatbot"
        
        actions={
          <Button variant="outline" leftIcon={<Icon name="arrow-right" size={18} />} onClick={() => navigate('/ai')}>
            AI Hub
          </Button>
        }
      />

      <Card className="chat-card">
        <div className="chat-messages" ref={scrollRef}>
          {messages.map((m, i) => (
            <div key={i} className={`chat-row chat-row-${m.role}`}>
              <span className="chat-avatar">
                <Icon name={m.role === 'user' ? 'customers' : 'ai'} size={18} />
              </span>
              <div className="chat-bubble">{m.content}</div>
            </div>
          ))}
          {sending && (
            <div className="chat-row chat-row-assistant">
              <span className="chat-avatar">
                <Icon name="ai" size={18} />
              </span>
              <div className="chat-bubble">
                <Loading size="sm" />
              </div>
            </div>
          )}
        </div>

        <div className="chat-suggestions">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              className="chat-chip"
              onClick={() => send(s)}
              disabled={sending}
            >
              {s}
            </button>
          ))}
        </div>

        <form
          className="chat-input-row"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <input
            className="chat-input"
            placeholder="Ask about sales, inventory, customers…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
            aria-label="Message"
          />
          <Button type="submit" loading={sending} leftIcon={<Icon name="send" size={18} />} aria-label="Send">
            Send
          </Button>
        </form>
      </Card>
    </div>
  );
}
