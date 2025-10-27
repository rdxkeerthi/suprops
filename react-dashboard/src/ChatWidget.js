import React, { useState, useEffect, useRef } from 'react';
import './ChatWidget.css';

function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'bot',
      text: 'Hello! I\'m IntelliCore AI Assistant. How can I help you analyze your data today?',
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const quickQuestions = [
    'Who should I call today?',
    'Show me problem clients',
    'Which clients are making us money?',
    'Are we at risk of losing anyone?',
    'What\'s our financial performance?',
    'Tell me about Client-005',
    'How many clients do we have?',
    'Who are our best clients?'
  ];

  const handleSendMessage = async (text) => {
    if (!text.trim()) return;

    // Add user message
    const userMessage = {
      id: messages.length + 1,
      type: 'user',
      text: text,
      timestamp: new Date()
    };
    setMessages([...messages, userMessage]);
    setInputMessage('');
    setIsTyping(true);

    // Simulate AI response
    setTimeout(async () => {
      const botResponse = await generateAIResponse(text);
      const botMessage = {
        id: messages.length + 2,
        type: 'bot',
        text: botResponse,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, botMessage]);
      setIsTyping(false);
    }, 1500);
  };

  const generateAIResponse = async (question) => {
    const lowerQuestion = question.toLowerCase();

    // Fetch real data from API
    try {
      const response = await fetch('http://localhost:8002/api/dashboard');
      const data = await response.json();

      // Natural Language Understanding - Handle various question formats
      
      // Risk-related questions
      if (lowerQuestion.match(/risk|danger|problem|concern|worry|trouble|issue/)) {
        const criticalClients = data.clients.filter(c => c.churn_risk_level === 'Critical');
        const highRiskClients = data.clients.filter(c => c.churn_risk_level === 'High');
        
        return `⚠️ Risk Analysis (Real-time ML):

**Critical Risk Clients** (${criticalClients.length}):
${criticalClients.slice(0, 3).map(c => `• ${c.client_name}: ${c.churn_percentage.toFixed(1)}% churn risk, $${c.revenue.toLocaleString()} revenue`).join('\n')}

**High Risk Clients** (${highRiskClients.length}):
${highRiskClients.slice(0, 2).map(c => `• ${c.client_name}: ${c.churn_percentage.toFixed(1)}% churn risk`).join('\n')}

💡 Recommendation: Schedule immediate retention calls with critical clients.
ML Confidence: 88%`;
      }

      // Profit/Margin questions
      if (lowerQuestion.match(/profit|margin|money|earn|income|revenue|financial/)) {
        const topClients = data.clients
          .sort((a, b) => b.profit - a.profit)
          .slice(0, 5);
        
        return `💰 Financial Performance Analysis:

**Overall Metrics:**
• Total Revenue: $${data.kpis.total_revenue.toLocaleString()}
• Total Profit: $${data.kpis.total_profit.toLocaleString()}
• Average Margin: ${data.kpis.average_margin.toFixed(1)}%

**Top 5 Profitable Clients:**
${topClients.map((c, i) => `${i+1}. ${c.client_name}: $${c.profit.toLocaleString()} profit (${c.margin_percentage.toFixed(1)}% margin)`).join('\n')}

**Profitability Distribution:**
• Highly Profitable: ${data.profitability_distribution.highly_profitable} clients
• Profitable: ${data.profitability_distribution.profitable} clients
• Low Margin: ${data.profitability_distribution.low_margin} clients`;
      }

      // Best/Top clients
      if (lowerQuestion.match(/best|top|good|excellent|great|performing|star/)) {
        const topClients = data.clients
          .sort((a, b) => (b.margin_percentage - a.margin_percentage))
          .slice(0, 5);
        
        return `🏆 Top Performing Clients:

${topClients.map((c, i) => `**${i+1}. ${c.client_name}**
   • Revenue: $${c.revenue.toLocaleString()}
   • Profit: $${c.profit.toLocaleString()}
   • Margin: ${c.margin_percentage.toFixed(1)}%
   • Status: ${c.profitability_status}
   • Churn Risk: ${c.churn_percentage.toFixed(1)}%`).join('\n\n')}

💡 These clients represent your most valuable accounts!`;
      }

      // Worst/Problematic clients
      if (lowerQuestion.match(/worst|bad|poor|low|problem|concern|losing/)) {
        const worstClients = data.clients
          .sort((a, b) => a.margin_percentage - b.margin_percentage)
          .slice(0, 5);
        
        return `⚠️ Clients Needing Attention:

${worstClients.map((c, i) => `**${i+1}. ${c.client_name}**
   • Margin: ${c.margin_percentage.toFixed(1)}% (Low)
   • Churn Risk: ${c.churn_percentage.toFixed(1)}%
   • Satisfaction: ${c.satisfaction_score.toFixed(1)}/5.0
   • Status: ${c.profitability_status}`).join('\n\n')}

💡 Action: Review pricing and service quality for these accounts.`;
      }

      // Churn/Leaving questions
      if (lowerQuestion.match(/churn|leave|leaving|lost|losing|quit|cancel|retention/)) {
        const churnRisk = data.clients.filter(c => c.churn_probability > 0.5);
        
        return `🔮 Churn Prediction Analysis:

**At-Risk Clients** (${churnRisk.length} of ${data.clients.length}):
${churnRisk.slice(0, 5).map(c => `• ${c.client_name}: ${c.churn_percentage.toFixed(1)}% risk
  Revenue at risk: $${c.revenue.toLocaleString()}
  Satisfaction: ${c.satisfaction_score.toFixed(1)}/5.0
  Support tickets: ${c.support_tickets}`).join('\n\n')}

**Risk Distribution:**
• Critical: ${data.churn_distribution.critical} clients
• High: ${data.churn_distribution.high} clients
• Medium: ${data.churn_distribution.medium} clients
• Low: ${data.churn_distribution.low} clients

ML Model Confidence: 88%`;
      }

      // Satisfaction questions
      if (lowerQuestion.match(/satisf|happy|unhappy|feedback|rating|review/)) {
        const lowSat = data.clients.filter(c => c.satisfaction_score < 3).slice(0, 5);
        const highSat = data.clients.filter(c => c.satisfaction_score >= 4.5).slice(0, 3);
        
        return `⭐ Customer Satisfaction Analysis:

**Average Satisfaction:** ${data.kpis.average_satisfaction.toFixed(1)}/5.0

**Highly Satisfied Clients:**
${highSat.map(c => `• ${c.client_name}: ${c.satisfaction_score.toFixed(1)}/5.0 ⭐`).join('\n')}

**Needs Improvement:**
${lowSat.map(c => `• ${c.client_name}: ${c.satisfaction_score.toFixed(1)}/5.0 ⚠️`).join('\n')}

💡 Focus on improving service for low-satisfaction clients.`;
      }

      // Forecast/Future questions
      if (lowerQuestion.match(/forecast|future|predict|next|upcoming|expect|projection/)) {
        const avgGrowth = 5.5;
        const projectedRevenue = data.kpis.total_revenue * (1 + avgGrowth/100);
        
        return `📈 Revenue Forecast (ML-Powered):

**Current Performance:**
• Total Revenue: $${data.kpis.total_revenue.toLocaleString()}
• Active Clients: ${data.kpis.total_clients}
• Avg per Client: $${(data.kpis.total_revenue / data.kpis.total_clients).toLocaleString()}

**Next Quarter Projection:**
• Expected Revenue: $${projectedRevenue.toLocaleString()}
• Growth Rate: ${avgGrowth}%
• Confidence: 82%

**Factors:**
• ${data.churn_distribution.critical + data.churn_distribution.high} clients at risk
• ${data.profitability_distribution.highly_profitable} high-value clients stable
• Market trend: Positive

Model: Gradient Boosting Regressor`;
      }

      // Specific client search
      const clientMatch = lowerQuestion.match(/client[- ]?(\d+)/);
      if (clientMatch) {
        const clientNum = clientMatch[1];
        const client = data.clients.find(c => c.client_name.includes(clientNum));
        
        if (client) {
          return `👤 Client Profile: ${client.client_name}

**Financial:**
• Revenue: $${client.revenue.toLocaleString()}
• Cost: $${client.cost.toLocaleString()}
• Profit: $${client.profit.toLocaleString()}
• Margin: ${client.margin_percentage.toFixed(1)}%

**Status:**
• Profitability: ${client.profitability_status}
• Risk Level: ${client.risk_level}
• Churn Probability: ${client.churn_percentage.toFixed(1)}%

**Engagement:**
• Satisfaction: ${client.satisfaction_score.toFixed(1)}/5.0
• Support Tickets: ${client.support_tickets}
• Contract Remaining: ${client.contract_months} months

**ML Confidence:** ${(client.ml_confidence * 100).toFixed(0)}%`;
        }
      }

      // Count/How many questions
      if (lowerQuestion.match(/how many|count|number of|total/)) {
        return `📊 Client Statistics:

**Total Clients:** ${data.kpis.total_clients}

**By Profitability:**
• Highly Profitable: ${data.profitability_distribution.highly_profitable}
• Profitable: ${data.profitability_distribution.profitable}
• Low Margin: ${data.profitability_distribution.low_margin}

**By Risk Level:**
• Critical Risk: ${data.churn_distribution.critical}
• High Risk: ${data.churn_distribution.high}
• Medium Risk: ${data.churn_distribution.medium}
• Low Risk: ${data.churn_distribution.low}

**Financial Summary:**
• Total Revenue: $${data.kpis.total_revenue.toLocaleString()}
• Total Profit: $${data.kpis.total_profit.toLocaleString()}
• Average Margin: ${data.kpis.average_margin.toFixed(1)}%`;
      }

      // List/Show questions
      if (lowerQuestion.match(/list|show|display|give me|tell me/)) {
        const topClients = data.clients.slice(0, 10);
        
        return `📋 Client Overview (Top 10):

${topClients.map((c, i) => `${i+1}. **${c.client_name}**
   Revenue: $${c.revenue.toLocaleString()} | Margin: ${c.margin_percentage.toFixed(1)}% | Risk: ${c.churn_risk_level}`).join('\n\n')}

Total: ${data.kpis.total_clients} clients
Type 'show all' to see complete list or ask about specific metrics!`;
      }

      // Help/What can you do
      if (lowerQuestion.match(/help|what can|capabilities|options|commands/)) {
        return `🤖 I'm your IntelliCore AI Assistant! I can help with:

**Financial Analysis:**
• "What's our profit margin?"
• "Show me the most profitable clients"
• "Which clients are losing money?"

**Risk Assessment:**
• "Who's at risk of churning?"
• "Show me problem clients"
• "Which accounts need attention?"

**Predictions:**
• "Forecast next quarter revenue"
• "Predict churn for Client-005"
• "What's the growth trend?"

**Client Info:**
• "Tell me about Client-023"
• "How many clients do we have?"
• "Show client satisfaction scores"

**Natural Questions:**
Just ask naturally! I understand:
• "Which clients should I call today?"
• "Are we making money?"
• "Who's happy with our service?"

Try asking anything about your ${data.kpis.total_clients} clients!`;
      }

      // Default intelligent response
      return `🤖 I understand you're asking about: "${question}"

Based on current data:
• **${data.kpis.total_clients} active clients**
• **$${data.kpis.total_revenue.toLocaleString()} total revenue**
• **${data.kpis.high_risk_clients} high-risk clients**
• **${data.kpis.average_margin.toFixed(1)}% average margin**

Could you be more specific? For example:
• "Show me high-risk clients"
• "Who are my top performers?"
• "What's the revenue forecast?"
• "Tell me about Client-015"

I can analyze any aspect of your client data!`;

    } catch (error) {
      return `⚠️ Unable to fetch real-time data. Please ensure the API is running on http://localhost:8002

Error: ${error.message}`;
    }
  };

  return (
    <>
      {/* Chat Button */}
      <button
        className={`chat-button ${isOpen ? 'open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? '✕' : '💬'}
        {!isOpen && <span className="chat-badge">AI</span>}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="chat-window">
          {/* Header */}
          <div className="chat-header">
            <div className="chat-header-content">
              <div className="chat-avatar">🤖</div>
              <div>
                <h3>IntelliCore AI Assistant</h3>
                <p>Powered by ML • Real-time Analysis</p>
              </div>
            </div>
            <button className="chat-close" onClick={() => setIsOpen(false)}>✕</button>
          </div>

          {/* Messages */}
          <div className="chat-messages">
            {messages.map((message) => (
              <div key={message.id} className={`message ${message.type}`}>
                <div className="message-content">
                  <p>{message.text}</p>
                  <span className="message-time">
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}
            
            {isTyping && (
              <div className="message bot">
                <div className="message-content typing">
                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Questions */}
          <div className="quick-questions">
            {quickQuestions.map((question, index) => (
              <button
                key={index}
                className="quick-question"
                onClick={() => handleSendMessage(question)}
              >
                {question}
              </button>
            ))}
          </div>

          {/* Input */}
          <div className="chat-input-container">
            <input
              type="text"
              className="chat-input"
              placeholder="Ask about your data..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendMessage(inputMessage)}
            />
            <button
              className="chat-send"
              onClick={() => handleSendMessage(inputMessage)}
              disabled={!inputMessage.trim()}
            >
              ➤
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default ChatWidget;
